// Lote B1 — tempo e sessões (H-11, H-13). Sessões sintéticas auditadas
// numa identidade de teste SEM perfis; Worker e SQL originais; relógio do
// D1; encerramento pela rotina real (cron */5). Não altera o Worker nem a
// configuração global: a sessão de 5 min é só desta fixture (equivalência
// declarada; a variável SESSAO_EQUIPE_MINUTOS continua 480).
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { q, AGORA, UUID, abortarSe } from '../nucleo/sql.mjs';
import { falhar } from '../nucleo/erros.mjs';
import { SHA_PRODUTO } from '../nucleo/config.mjs';

export const id = 'B1';
export const criterios = ['H-11', 'H-13'];
const COOKIE = '__Host-gradip_sessao';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const ARQ = 'laboratorio/p3-externo/lotes/b1.mjs';
const resumoDoToken = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
const novoToken = () => randomBytes(32).toString('base64url');
const IDS = ['sessao_h11', 'sessao_h13', 'evento_h11', 'evento_h13', 'limpeza', 'sonda_h11'];

export function novoPlano(config) {
  const tokens = { h11: novoToken(), h13: novoToken() };
  return validarPlano({ lote: id, revisao: SHA_PRODUTO, identidade: { ...config.identidade_teste },
    ids: Object.fromEntries(IDS.map((k) => [k, randomUUID()])), tokens, hashes: { h11: resumoDoToken(tokens.h11), h13: resumoDoToken(tokens.h13) },
    minutos: { h11: config.limites.b1_sessao_minutos, h13: config.limites.b1_h13_minutos }, intervalo_s: config.limites.intervalo_s, espera_max_min: config.limites.espera_max_min }, config);
}
export function validarPlano(p, config) {
  const ok = p && p.lote === id && p.revisao === SHA_PRODUTO && IDS.every((k) => UUID.test(p.ids?.[k] ?? '')) && new Set(Object.values(p.ids)).size === IDS.length
    && ['h11', 'h13'].every((k) => TOKEN.test(p.tokens?.[k] ?? '') && p.hashes?.[k] === resumoDoToken(p.tokens[k])) && p.tokens.h11 !== p.tokens.h13
    && p.minutos?.h11 === 5 && Number.isInteger(p.minutos?.h13) && p.minutos.h13 >= 15
    && UUID.test(p.identidade?.identidade_id ?? '') && UUID.test(p.identidade?.pessoa_id ?? '') && typeof p.identidade?.email_login === 'string';
  if (!ok) falhar('PLANO_B1_INVALIDO');
  if (config && JSON.stringify(p.identidade) !== JSON.stringify(config.identidade_teste)) falhar('PLANO_B1_DE_OUTRA_IDENTIDADE');
  return p;
}
const sess = (p) => `(${q(p.ids.sessao_h11)},${q(p.ids.sessao_h13)})`;
const identidadeOk = (p) => `(SELECT count(*) FROM ace_identidades WHERE id=${q(p.identidade.identidade_id)} AND email_login=${q(p.identidade.email_login)} AND pessoa_id=${q(p.identidade.pessoa_id)} AND bloqueada_em IS NULL)`;
const perfis = (p) => `(SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.identidade.pessoa_id)} AND revogada_em IS NULL)`;

export function consultaEstado(p) {
  return `SELECT ${identidadeOk(p)} identidade_ok, ${perfis(p)} perfis_pessoa,
 (SELECT count(*) FROM ace_sessoes WHERE id IN ${sess(p)}) sessoes,
 (SELECT count(*) FROM ace_sessoes WHERE id IN ${sess(p)} AND identidade_id=${q(p.identidade.identidade_id)} AND portal='EQUIPE' AND token_hash IN (${q(p.hashes.h11)},${q(p.hashes.h13)})) sessoes_corretas,
 (SELECT count(*) FROM ace_sessoes WHERE id IN ${sess(p)} AND encerrada_em IS NULL) sessoes_abertas,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id IN (${q(p.ids.evento_h11)},${q(p.ids.evento_h13)}) AND canal='MANUTENCAO' AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR') eventos_carga,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento_limpeza,
 (SELECT count(*) FROM ace_atribuicoes) atribuicoes_total, (SELECT count(*) FROM ace_atribuicoes WHERE revogada_em IS NULL) atribuicoes_ativas`;
}
export function avaliarEstado(r) {
  const n = ['identidade_ok', 'perfis_pessoa', 'sessoes', 'sessoes_corretas', 'sessoes_abertas', 'eventos_carga', 'evento_limpeza'];
  if (!r || n.some((k) => !Number.isSafeInteger(r[k]))) falhar('ESTADO_REMOTO_INVALIDO');
  if (r.identidade_ok !== 1) falhar('IDENTIDADE_DE_TESTE_NAO_CONFERE');
  if (r.perfis_pessoa !== 0) falhar('IDENTIDADE_DE_TESTE_TEM_PERFIS_NAO_USAR');
  if (r.sessoes === 0 && r.eventos_carga === 0 && r.evento_limpeza === 0) return 'VAZIO';
  if (r.sessoes === 2 && r.sessoes_corretas === 2 && r.eventos_carga === 2 && r.evento_limpeza === 0) return 'CARREGADA';
  if (r.sessoes === 2 && r.sessoes_corretas === 2 && r.eventos_carga === 2 && r.evento_limpeza === 1 && r.sessoes_abertas === 0) return 'ENCERRADA';
  falhar('ESTADO_DA_FIXTURE_DIVERGENTE_DIAGNOSTICAR');
}

const carga = (p, k) => {
  const s = q(p.ids[`sessao_${k}`]), e = q(p.ids[`evento_${k}`]);
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id=${e})`;
  return `INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) VALUES(${s},${q(p.identidade.identidade_id)},${q(p.hashes[k])},${AGORA},strftime('%Y-%m-%dT%H:%M:%fZ','now','+${p.minutos[k]} minutes'),${AGORA},'EQUIPE');
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${e},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','ace_sessoes',${s},json_object('motivo',${q(`Sessao sintetica B1 ${k === 'h11' ? 'H-11' : 'H-13'}; prazo de ${p.minutos[k]} min so nesta sessao; configuracao global inalterada`)},'arquivo',${q(ARQ)},'versao',1,'novo_login_google',0));
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'ace_sessoes',${s},'portal','INCLUSAO','EQUIPE',0);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'ace_sessoes',${s},'token_hash','INCLUSAO',NULL,1);
`;
};
export function fixture(p) {
  return `-- Fixture sintetica B1. SQL gerado com IDs operacionais: nao versionar.
${abortarSe(`${identidadeOk(p)}=1 AND ${perfis(p)}=0 AND NOT EXISTS(SELECT 1 FROM ace_sessoes WHERE id IN ${sess(p)} OR token_hash IN (${q(p.hashes.h11)},${q(p.hashes.h13)})) AND NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id IN (${q(p.ids.evento_h11)},${q(p.ids.evento_h13)},${q(p.ids.limpeza)}))`, 'ESTADO_DE_TESTE_DIVERGENTE')};
${carga(p, 'h11')}${carga(p, 'h13')}`;
}
export function limpeza(p) {
  const l = q(p.ids.limpeza);
  return `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${l},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','pes_pessoas',${q(p.identidade.pessoa_id)},json_object('motivo','Encerramento dirigido das sessoes sinteticas B1','arquivo',${q(ARQ)},'sessoes_abertas',(SELECT count(*) FROM ace_sessoes WHERE id IN ${sess(p)} AND encerrada_em IS NULL)) WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
UPDATE ace_sessoes SET encerrada_em=${AGORA},motivo_encerramento='SAIDA' WHERE id IN ${sess(p)} AND encerrada_em IS NULL AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
`;
}
export const consultaLimpeza = (p) => `SELECT (SELECT count(*) FROM ace_sessoes WHERE id IN ${sess(p)} AND encerrada_em IS NULL) abertas, (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento, ${perfis(p)} perfis_pessoa`;
export const avaliarLimpeza = (r) => r?.abertas === 0 && r.evento === 1 && r.perfis_pessoa === 0;

export const casos = () => [
  { criterio: 'H-11', metodo_prova: 'API_HOSPEDADA+SQL_REMOTO_LEITURA+CRON_REAL_OBSERVADO' },
  { criterio: 'H-13', metodo_prova: 'API_HOSPEDADA+SQL_REMOTO_LEITURA (amostragem de ultimo_uso_em)' },
];
export const passosExternos = () => [];

// Execução: sondas HTTP com o cookie sintético, relógio do D1, espera da
// rotina real. `http`, `agora` e `dormir` vêm do ambiente (host ou teste).
export async function executar({ plano: p, d1, http, agora, dormir, informar }) {
  if (!http || !agora || !dormir) falhar('AMBIENTE_B1_INCOMPLETO');
  const ck = (k) => `${COOKIE}=${p.tokens[k]}`;
  const ler = async () => Object.fromEntries((await d1.consultar(`SELECT id, criada_em, expira_em, ultimo_uso_em, encerrada_em, motivo_encerramento FROM ace_sessoes WHERE id IN ${sess(p)}`, 'sessoes')).map((r) => [r.id === p.ids.sessao_h11 ? 'h11' : 'h13', r]));
  const perfisAntes = (await d1.consultar(`SELECT (SELECT count(*) FROM ace_atribuicoes) total, (SELECT count(*) FROM ace_atribuicoes WHERE revogada_em IS NULL) ativas`, 'perfis-antes'))[0];
  const s0 = await ler();
  const inicio = await agora();
  const fimH13 = Math.min(Date.parse(inicio) + p.minutos.h13 * 60000, Date.parse(s0.h13.expira_em) - 60000);
  const navegar = (k) => http('POST', '/api/navegacao', { cookie: ck(k), corpo: { eventos: [] } });
  const antes = await navegar('h11');
  const usos = []; let depois = null;
  for (;;) {
    const t = Date.parse(await agora());
    if (t < fimH13) { const r = await navegar('h13'); usos.push({ t: new Date(t).toISOString(), status: r.status, ultimo_uso_em: (await ler()).h13.ultimo_uso_em }); }
    if (!depois && t > Date.parse(s0.h11.expira_em) + 15000) {
      // Operação de conta institucional (sem perfil): a identidade de teste
      // não tem perfis, então PERFIL_SEM_OPERACAO não mascara a sessão.
      const r = await http('POST', '/api/operacoes/ACE.SESSAO.ENCERRAR', { cookie: ck('h11'), corpo: { execucao_id: p.ids.sonda_h11, dados: { sessao: p.ids.sessao_h11 } } });
      const n = await navegar('h11');
      depois = { status: r.status, resposta: r.corpo?.resposta ?? null, motivo: r.corpo?.motivo ?? null, navegacao: [n.status, n.corpo?.erro ?? n.corpo?.motivo ?? null], t: new Date(t).toISOString() };
      informar('H-11: sonda depois do prazo enviada.');
    }
    if (t >= fimH13 && depois) break;
    await dormir(p.intervalo_s * 1000);
  }
  // Encerramento pela rotina (cron real no host). Esperar não é prova: o fecho lê o D1.
  const limite = Date.parse(s0.h11.expira_em) + p.espera_max_min * 60000;
  let s = await ler();
  while (!s.h11.encerrada_em && Date.parse(await agora()) < limite) { informar('Aguardando a rotina de expiracao...'); await dormir(60000); s = await ler(); }
  const escritas = new Set(usos.map((u) => u.ultimo_uso_em).filter((v) => v !== s0.h13.ultimo_uso_em)).size;
  return { resumo: { h11_antes: antes.status, h11_depois: depois, h11_encerrada: !!s.h11.encerrada_em, h13_sondas: usos.length, h13_escritas: escritas }, usos, antes, depois, perfisAntes, inicio, s0 };
}

export function consultasFecho(p) {
  const h11 = q(p.ids.sessao_h11), h13 = q(p.ids.sessao_h13);
  return [`SELECT
 (SELECT motivo_encerramento FROM ace_sessoes WHERE id=${h11}) h11_motivo,
 (SELECT CAST(round((julianday(expira_em)-julianday(criada_em))*1440) AS INTEGER) FROM ace_sessoes WHERE id=${h11}) h11_prazo_min,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.sonda_h11)} AND operacao_codigo='ACE.ACESSO.NEGAR' AND resultado='NEGADO' AND motivo_codigo='SESSAO_INVALIDA' AND sessao_id=${h11}) h11_negado_auditado,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.sonda_h11)} AND ator_identidade_id=${q(p.identidade.identidade_id)}) h11_negado_por_sessao,
 (SELECT count(*) FROM aud_eventos e, ace_sessoes s WHERE s.id=${h11} AND e.operacao_codigo='ACE.SESSOES.EXPIRAR' AND e.canal='ROTINA_AGENDADA' AND e.resultado='SUCESSO' AND s.encerrada_em IS NOT NULL AND e.ocorrido_em>=s.expira_em AND abs(julianday(e.ocorrido_em)-julianday(s.encerrada_em))*86400<=2) h11_rotina,
 (SELECT CAST(round((julianday(expira_em)-julianday(criada_em))*1440) AS INTEGER) FROM ace_sessoes WHERE id=${h13}) h13_prazo_min,
 (SELECT count(*) FROM ace_atribuicoes) atribuicoes_total, (SELECT count(*) FROM ace_atribuicoes WHERE revogada_em IS NULL) atribuicoes_ativas, ${perfis(p)} perfis_pessoa`];
}

export function avaliarFecho([r], { observacoes: o, local }) {
  if (!r || !o) falhar('FECHO_B1_SEM_DADOS');
  const nivel = local ? 'LOCAL' : 'HOST_SERVICO_REAL';
  const st = (ok, pendente) => local ? (ok ? 'LOCAL_OK' : 'LOCAL_FALHA') : (ok ? 'PROPOSTA_DE_FECHO' : pendente ? 'PENDENTE' : 'DIVERGENTE');
  const perfisPreservados = r.atribuicoes_total === o.perfisAntes.total && r.atribuicoes_ativas === o.perfisAntes.ativas && r.perfis_pessoa === 0;
  const h11ok = r.h11_prazo_min === 5 && o.antes.status === 202 && o.depois?.status === 403 && o.depois?.motivo === 'SESSAO_INVALIDA' && o.depois.navegacao[0] === 401 && o.depois.navegacao[1] === 'SESSAO_INVALIDA' && r.h11_negado_auditado === 1 && r.h11_motivo === 'EXPIRACAO' && r.h11_negado_por_sessao === 1 && r.h11_rotina >= 1 && perfisPreservados;
  const ts = [...new Set(o.usos.map((u) => u.ultimo_uso_em))].map(Date.parse).sort((a, b) => a - b);
  const intervalos = ts.slice(1).map((v, i) => (v - ts[i]) / 60000);
  const duracao = o.usos.length ? (Date.parse(o.usos.at(-1).t) - Date.parse(o.usos[0].t)) / 60000 : 0;
  const escritas = o.resumo.h13_escritas;
  const h13ok = o.usos.length >= 3 && o.usos.every((u) => u.status === 202) && intervalos.every((m) => m >= 5) && escritas <= Math.floor(duracao / 5) + 1 && escritas >= 1 && perfisPreservados;
  const limit = local ? 'Relogio e rotina simulados no teste (rotina original chamada pelo teste, nao cron); nao e prova remota.' : null;
  return [
    { criterio: 'H-11', nivel, status: st(h11ok, r.h11_motivo === null), esperado: 'depois de 5 min, NEGADO SESSAO_INVALIDA; rotina */5 encerra com EXPIRACAO',
      obtido: { antes: o.antes.status, depois: o.depois, negado_auditado: r.h11_negado_auditado, motivo_encerramento: r.h11_motivo, rotina_agendada: r.h11_rotina, prazo_min: r.h11_prazo_min, perfis_preservados: perfisPreservados },
      metodo_prova: local ? 'API_ORIGINAL_EM_MINIFLARE+ROTINA_ORIGINAL_CHAMADA_PELO_TESTE' : 'API_HOSPEDADA+SQL_REMOTO_LEITURA+CRON_REAL_OBSERVADO',
      limitacao: limit ?? 'Prazo de 5 min so na sessao sintetica; SESSAO_EQUIPE_MINUTOS global permanece 480 (o passo "voltar a 480" nao se aplica e fica declarado).' },
    { criterio: 'H-13', nivel, status: st(h13ok, false), esperado: 'no maximo uma escrita de ultimo_uso_em por sessao a cada 5 min; linhas por hora anotadas',
      obtido: { sondas: o.usos.length, escritas, duracao_min: Math.round(duracao * 10) / 10, intervalos_min: intervalos.map((m) => Math.round(m * 100) / 100), linhas_por_hora: duracao ? Math.round((escritas * 60 / duracao) * 10) / 10 : null, perfis_preservados: perfisPreservados },
      metodo_prova: local ? 'API_ORIGINAL_EM_MINIFLARE+RELOGIO_SIMULADO' : 'API_HOSPEDADA+SQL_REMOTO_LEITURA (amostragem de ultimo_uso_em)',
      limitacao: limit ?? 'Contagem por amostragem de ultimo_uso_em; nao mede linhas escritas pelo painel da Cloudflare.' },
  ];
}
