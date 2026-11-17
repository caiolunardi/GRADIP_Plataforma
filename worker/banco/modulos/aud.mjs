// Módulo aud (Auditoria). O evento de cada alteração é gravado pela própria
// unidade de trabalho (unidade.mjs), no mesmo batch (AUD-R01). Aqui ficam a
// instrução de "antes e depois" (aud_alteracoes), o selo e a âncora, a
// navegação e as leituras. As tabelas de auditoria só aceitam inclusão
// (AUD-R02, gatilhos da migration 0006); aud_navegacao é a exceção, com o
// prazo próprio de 30 dias (DP-10).
// Decisões da D-045 (pacote P3):
//   DP-21  na trilha de alterações ficam sempre o registro, o campo, a
//          operação, o ator e o horário; antes e depois só nos campos
//          estruturados habilitados (classe COPIA de campos.mjs, gerado do
//          DDL); identificação do aluno, N2 pessoal (até a DP-11), N3, N4 e
//          texto livre ficam com valor_omitido = 1;
//   DP-09  selo SHA-256 encadeado em ordem de seq (formato aud-selo/1) por
//          rotina agendada, e âncora diária fora do D1 pela tarefa
//          AUD.ANCORA.EXPORTAR (planilha de edição restrita);
//   DP-10  navegação selecionada por 30 dias contados de recebido_em, só com
//          módulo, código, tela e sessão; termos, parâmetros de URL e tokens
//          nunca entram (nem no log do Worker).
import { MARCA, INSTANTE, SEQ_DO_EVENTO } from '../unidade.mjs';
import { todas, primeira } from '../d1.mjs';
import { sha256Hex } from '../impressao.mjs';
import { CAMPOS } from '../campos.mjs';
import { instrucoesDeTarefa } from './int.mjs';

export const MODULO = 'aud';
export const FORMATO_SELO = 'aud-selo/1';
export const ZEROS = '0'.repeat(64);
export const NAVEGACAO_DIAS = 30;
export const LOTE_SELO = 50;

// DP-21: só COPIA grava os valores. Campo sem classe no DDL é erro de
// programação, recusado ao montar a instrução (nunca uma cópia por engano).
export function copiavel(tabela, campo) {
  const c = CAMPOS[`${tabela}.${campo}`];
  if (!c) throw new Error(`DP-21: ${tabela}.${campo} sem classe no DDL anotado (campos.mjs)`);
  return c === 'COPIA';
}
export const CAMPOS_OMITIDOS = new Set(Object.entries(CAMPOS).filter(([, c]) => c !== 'COPIA').map(([k]) => k));

// Uma linha de aud_alteracoes do evento desta execução. anterior e novo são
// SQL (coluna, parâmetro ou literal); nos campos omitidos, ficam NULL e
// valor_omitido = 1, e o evento continua registrado.
export function alteracao({ tabela, registro, campo, operacao = 'ALTERACAO', anterior = 'NULL', novo = 'NULL', de = '', condicao = '' }) {
  const omitido = !copiavel(tabela, campo);
  return `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo, valor_omitido)
      SELECT ${SEQ_DO_EVENTO}, '${tabela}', ${registro}, '${campo}', '${operacao}', ${omitido ? 'NULL' : anterior}, ${omitido ? 'NULL' : novo}, ${omitido ? 1 : 0}${de ? ` FROM ${de}` : ''}
      WHERE ${MARCA}${condicao ? ` AND ${condicao}` : ''}`;
}

export async function eventosDe(db, tabela, id) {
  return (await todas(db, 'SELECT seq, execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo FROM aud_eventos WHERE entidade_tabela = $tabela AND entidade_id = $id ORDER BY seq', { tabela, id })).linhas;
}

// ---- Selo aud-selo/1 (INTEGRIDADE_E_CONCORRENCIA.md, seção 7.3) ----
// Forma canônica do evento: lista JSON com o formato e as colunas na ordem
// abaixo (valores como o D1 os devolve: texto, inteiro ou null). As
// alterações do evento, em ordem de id, sem expurgado_em (o resumo é o do
// valor gravado, calculado antes de qualquer expurgo). hash = SHA-256 do
// evento canônico, de hash_alteracoes e de hash_anterior, separados por
// quebra de linha; o primeiro anterior são 64 zeros.
export const COLUNAS_EVENTO = ['seq', 'execucao_id', 'ocorrido_em', 'operacao_codigo', 'resultado', 'motivo_codigo', 'ator_identidade_id', 'ator_pessoa_id', 'perfil_codigo', 'sessao_id', 'canal', 'causa_execucao_id', 'entidade_tabela', 'entidade_id', 'impressao_conteudo', 'detalhe_json'];
export const COLUNAS_ALTERACAO = ['id', 'tabela', 'registro_id', 'campo', 'operacao_registro', 'valor_anterior', 'valor_novo', 'valor_omitido'];
const texto = (s) => new TextEncoder().encode(s);
export const canonicoDoEvento = (e) => JSON.stringify([FORMATO_SELO, ...COLUNAS_EVENTO.map((c) => e[c] ?? null)]);
export const resumoDasAlteracoes = (alts) => sha256Hex(texto(JSON.stringify(alts.map((a) => COLUNAS_ALTERACAO.map((c) => a[c] ?? null)))));
export async function hashDoSelo(evento, alteracoes, anterior) {
  const hashAlteracoes = await resumoDasAlteracoes(alteracoes);
  return { hash_alteracoes: hashAlteracoes, hash: await sha256Hex(texto(`${canonicoDoEvento(evento)}\n${hashAlteracoes}\n${anterior}`)) };
}
async function alteracoesPorEvento(db, de, ate) {
  const m = new Map();
  for (const a of (await todas(db, `SELECT evento_seq, ${COLUNAS_ALTERACAO.join(', ')} FROM aud_alteracoes WHERE evento_seq > $de AND evento_seq <= $ate ORDER BY id`, { de, ate })).linhas) {
    if (!m.has(a.evento_seq)) m.set(a.evento_seq, []);
    m.get(a.evento_seq).push(a);
  }
  return m;
}
// O próximo lote a selar: os eventos depois do último selo, em ordem de seq.
// Vazio quando só restam eventos do próprio selo (senão cada rodada criaria
// trabalho para a seguinte).
export async function loteParaSelar(db, limite = LOTE_SELO) {
  const ultimo = (await primeira(db, 'SELECT evento_seq, hash FROM aud_selos ORDER BY evento_seq DESC LIMIT 1')).linha;
  const de = ultimo?.evento_seq ?? 0; const anteriorHash = ultimo?.hash ?? ZEROS;
  const pendentes = (await primeira(db, "SELECT count(*) AS n FROM aud_eventos WHERE seq > $de AND operacao_codigo <> 'AUD.SELO.GERAR'", { de })).linha.n;
  if (!pendentes) return null;
  const eventos = (await todas(db, `SELECT ${COLUNAS_EVENTO.join(', ')} FROM aud_eventos WHERE seq > $de ORDER BY seq LIMIT $limite`, { de, limite })).linhas;
  const alts = await alteracoesPorEvento(db, de, eventos.at(-1).seq);
  const selos = []; let anterior = anteriorHash;
  for (const e of eventos) { const h = await hashDoSelo(e, alts.get(e.seq) ?? [], anterior); selos.push({ evento_seq: e.seq, hash_anterior: anterior, ...h }); anterior = h.hash; }
  return { ultimo: ultimo?.evento_seq ?? null, selos };
}
// Refaz a corrente inteira a partir dos eventos e compara com os selos
// gravados; depois confere as âncoras externas (DP-09): CONFERE, DIVERGE ou
// INALCANCADA (o banco, restaurado de antes, já não chega àquele seq).
export async function conferirCorrente(db, ancoras = []) {
  const selos = new Map((await todas(db, 'SELECT evento_seq, hash_anterior, hash_alteracoes, hash, formato FROM aud_selos ORDER BY evento_seq')).linhas.map((s) => [s.evento_seq, s]));
  const recalculado = new Map(); let anterior = ZEROS; let primeiroDivergente = null; let ultimoSelado = null; let de = 0;
  for (;;) {
    const eventos = (await todas(db, `SELECT ${COLUNAS_EVENTO.join(', ')} FROM aud_eventos WHERE seq > $de ORDER BY seq LIMIT 500`, { de })).linhas;
    if (!eventos.length) break;
    const alts = await alteracoesPorEvento(db, de, eventos.at(-1).seq);
    for (const e of eventos) {
      const s = selos.get(e.seq);
      if (!s) { de = Number.MAX_SAFE_INTEGER; break; }
      const h = await hashDoSelo(e, alts.get(e.seq) ?? [], anterior);
      if (primeiroDivergente === null && (s.hash !== h.hash || s.hash_anterior !== anterior || s.hash_alteracoes !== h.hash_alteracoes || s.formato !== FORMATO_SELO)) primeiroDivergente = e.seq;
      recalculado.set(e.seq, h.hash); anterior = h.hash; ultimoSelado = e.seq;
    }
    if (de === Number.MAX_SAFE_INTEGER) break;
    de = eventos.at(-1).seq;
  }
  const selosSemEvento = [...selos.keys()].filter((k) => !recalculado.has(k)).length;
  const resultado = ancoras.map((a) => ({ evento_seq: a.evento_seq, situacao: ultimoSelado === null || a.evento_seq > ultimoSelado ? 'INALCANCADA' : recalculado.get(a.evento_seq) === a.hash ? 'CONFERE' : 'DIVERGE' }));
  const conta = (s) => resultado.filter((r) => r.situacao === s).length;
  return { eventos_conferidos: recalculado.size, ultimo_selado: ultimoSelado, primeiro_divergente: primeiroDivergente, selos_sem_evento: selosSemEvento, ancoras: resultado,
    resumo: { confere: conta('CONFERE'), diverge: conta('DIVERGE'), inalcancada: conta('INALCANCADA') } };
}

const ANCORA_FORMA = (a) => Number.isInteger(a?.evento_seq) && a.evento_seq > 0 && typeof a.hash === 'string' && /^[0-9a-f]{64}$/.test(a.hash);

export const operacoes = [
  {
    codigo: 'AUD.SELO.GERAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: null,
    validar(d) {
      if (!(d.ultimo === null || Number.isInteger(d.ultimo))) return { motivo: 'CAMPO_INVALIDO', campo: 'ultimo' };
      if (!Array.isArray(d.selos) || !d.selos.length || d.selos.length > LOTE_SELO) return { motivo: 'CAMPO_INVALIDO', campo: 'selos' };
      return null;
    },
    montar: ({ dados }) => {
      const params = { ultimo: dados.ultimo, formato: FORMATO_SELO, primeiro: dados.selos[0].evento_seq, ultimo_novo: dados.selos.at(-1).evento_seq };
      const escritas = dados.selos.map((s, i) => {
        Object.assign(params, { [`s${i}`]: s.evento_seq, [`a${i}`]: s.hash_anterior, [`l${i}`]: s.hash_alteracoes, [`h${i}`]: s.hash });
        return `INSERT INTO aud_selos (evento_seq, hash_anterior, hash_alteracoes, hash, formato, selado_em) SELECT $s${i}, $a${i}, $l${i}, $h${i}, $formato, ${INSTANTE} WHERE ${MARCA}`;
      });
      // Outra rodada que selou antes muda o último selo: CONFLITO, e nada é gravado.
      return { params, escritas, precondicao: [['ultimo_selo_inalterado', 'SELO_CONCORRENTE', '(SELECT max(evento_seq) FROM aud_selos) IS $ultimo'], ['eventos_em_sequencia', 'EVENTO_FORA_DE_ORDEM', '$primeiro = (SELECT min(seq) FROM aud_eventos WHERE seq > coalesce($ultimo, 0))']],
        detalheSucesso: "json_object('selados', 1 + $ultimo_novo - $primeiro, 'ate_seq', $ultimo_novo)" };
    },
  },
  {
    // Âncora diária (DP-09): copia o último seq selado e o hash para fora do
    // D1, pela tarefa do adaptador. Uma âncora por seq (repetir a rotina no
    // mesmo seq não cria outra tarefa nem outra linha).
    codigo: 'AUD.ANCORA.CRIAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: 'aud_selos', entidadeId: (d) => String(d.evento_seq),
    uuids: ['tarefa'],
    validar: (d) => (ANCORA_FORMA(d) ? null : { motivo: 'CAMPO_INVALIDO', campo: 'evento_seq' }),
    montar: ({ dados }) => ({
      params: { seq: dados.evento_seq, hash: dados.hash, tarefa: dados.tarefa },
      precondicao: [
        ['selo_igual', 'SELO_DIFERENTE', 'EXISTS (SELECT 1 FROM aud_selos WHERE evento_seq = $seq AND hash = $hash)'],
        ['ancora_nova', 'ANCORA_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM aud_ancoras WHERE evento_seq = $seq)'],
      ],
      escritas: [
        // O D1 liga número do JavaScript como REAL: o seq vai com CAST, senão a chave vira "ancora-3.0".
        instrucoesDeTarefa({ tipo: 'AUD.ANCORA.EXPORTAR', modulo: 'aud', entidadeTabela: 'aud_selos', entidadeId: 'CAST(CAST($seq AS INTEGER) AS TEXT)', chave: "'ancora-' || CAST($seq AS INTEGER)", payload: "json_object('evento_seq', CAST($seq AS INTEGER), 'hash', $hash)" }),
        `INSERT INTO aud_ancoras (evento_seq, hash, tarefa_id, criada_em) SELECT CAST($seq AS INTEGER), $hash, $tarefa, ${INSTANTE} WHERE ${MARCA}`,
      ],
    }),
  },
  {
    // Conferência da corrente contra as âncoras lidas da planilha externa. O
    // Worker refaz a corrente; o evento guarda só as contagens.
    codigo: 'AUD.SELO.CONFERIR', natureza: 'MANUTENCAO', exige: 'PERFIL', entidade: null,
    validar: (d) => (Array.isArray(d.ancoras) && d.ancoras.length <= 1000 && d.ancoras.every(ANCORA_FORMA) ? null : { motivo: 'CAMPO_INVALIDO', campo: 'ancoras' }),
    montar: async ({ dados, db }) => {
      const r = await conferirCorrente(db, dados.ancoras);
      return { params: { detalhe: JSON.stringify({ eventos_conferidos: r.eventos_conferidos, ultimo_selado: r.ultimo_selado, primeiro_divergente: r.primeiro_divergente, selos_sem_evento: r.selos_sem_evento, ...r.resumo }) },
        escritas: [], detalheSucesso: 'json($detalhe)', devolver: r };
    },
  },
  {
    // DP-10: apaga a navegação recebida há mais de 30 dias (no instante exato
    // dos 30 dias, a linha ainda fica), em lotes de até 5.000 linhas.
    codigo: 'AUD.NAVEGACAO.EXPURGAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: null,
    montar: () => {
      const limite = `strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '-${NAVEGACAO_DIAS} days')`;
      const lote = `SELECT id FROM aud_navegacao WHERE recebido_em < ${limite} ORDER BY id LIMIT 5000`;
      return { escritas: [`DELETE FROM aud_navegacao WHERE id IN (${lote}) AND ${MARCA}`], detalheSucesso: `json_object('removidos', (SELECT count(*) FROM (${lote})), 'prazo_dias', ${NAVEGACAO_DIAS})` };
    },
  },
];

// ---- Navegação (DP-10; AUD.NAVEGACAO.REGISTRAR) ----
// Contrato do evento de página: só estes campos; o resto é descartado e
// contado, nunca gravado nem registrado no log.
export const NAVEGACAO_CAMPOS = ['modulo', 'codigo', 'tela', 'ocorrido_em', 'detalhe'];
export const NAVEGACAO_DETALHE = { resultados: (v) => Number.isInteger(v) && v >= 0 && v <= 100000, largura: (v) => Number.isInteger(v) && v > 0 && v <= 10000, aparencia: (v) => ['CLARA', 'ESCURA', 'SISTEMA'].includes(v) };
const CODIGO_PAGINA = /^[A-Z][A-Z0-9_]*(\.[A-Z0-9_]+)+$/;
const TELA = /^[a-z0-9][a-z0-9_.-]{0,79}$/;
const ISO = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/;
export function limparEventoDeNavegacao(e) {
  let descartados = 0;
  if (!e || typeof e !== 'object' || Array.isArray(e)) return { evento: null, descartados: 1 };
  descartados += Object.keys(e).filter((k) => !NAVEGACAO_CAMPOS.includes(k)).length;
  if (typeof e.modulo !== 'string' || !/^[a-z]{3}$/.test(e.modulo) || typeof e.codigo !== 'string' || e.codigo.length > 60 || !CODIGO_PAGINA.test(e.codigo)) return { evento: null, descartados: descartados + 1 };
  const tela = typeof e.tela === 'string' && TELA.test(e.tela) ? e.tela : null;
  if (e.tela !== undefined && tela === null) descartados++;
  const ocorrido = typeof e.ocorrido_em === 'string' && ISO.test(e.ocorrido_em) ? e.ocorrido_em : null;
  if (e.ocorrido_em !== undefined && ocorrido === null) descartados++;
  const detalhe = {};
  if (e.detalhe && typeof e.detalhe === 'object' && !Array.isArray(e.detalhe)) {
    for (const [k, v] of Object.entries(e.detalhe)) { if (NAVEGACAO_DETALHE[k]?.(v)) detalhe[k] = v; else descartados++; }
  } else if (e.detalhe !== undefined) descartados++;
  return { evento: { modulo: e.modulo, codigo: e.codigo, tela, ocorrido, detalhe: Object.keys(detalhe).length ? JSON.stringify(detalhe) : null }, descartados };
}
// Uma instrução por evento. A sessão e a conta são conferidas na mesma
// instrução, com o relógio do banco (AUD-R09: a identidade vem da sessão).
export function instrucoesDeNavegacao(eventos, { conta, sessao }) {
  return eventos.map((e) => [`INSERT INTO aud_navegacao (recebido_em, ocorrido_em, sessao_id, modulo_codigo, codigo, tela, detalhe_json)
      SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), $ocorrido, s.id, $modulo, $codigo, $tela, $detalhe
      FROM ace_sessoes AS s JOIN ace_identidades AS i ON i.id = s.identidade_id
      WHERE s.id = $sessao AND s.identidade_id = $conta AND s.encerrada_em IS NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', 'now') < s.expira_em AND i.bloqueada_em IS NULL
        AND EXISTS (SELECT 1 FROM sis_modulos WHERE codigo = $modulo) AND EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = 'AUD.NAVEGACAO.REGISTRAR' AND ativa = 1)`,
  { ocorrido: e.ocorrido, modulo: e.modulo, codigo: e.codigo, tela: e.tela, detalhe: e.detalhe, sessao, conta }]);
}
