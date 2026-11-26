// LA: bloqueio, escopo de setor e revogação de admissão. Toda identidade,
// pessoa, atribuição, admissão e sessão deste lote é sintética e própria.
// Nenhuma conta Google é criada, consultada ou usada. Produto inalterado.
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { q, AGORA, UUID, abortarSe } from '../nucleo/sql.mjs';
import { SHA_PRODUTO } from '../nucleo/config.mjs';
import { falhar } from '../nucleo/erros.mjs';

export const id = 'LA';
export const criterios = ['H-12', 'H-23', 'H-24', 'H-04e'];
const ARQ = 'laboratorio/p3-externo/lotes/la.mjs';
const PESSOAS = ['admin', 'bloqueio', 'admissao', 'dentro', 'fora'];
const CONTAS = ['admin', 'bloqueio', 'admissao', 'setor'];
const SESSOES = ['admin', 'bloqueio1', 'bloqueio2', 'admissao', 'setor'];
const PERFIS = ['admin', 'bloqueio', 'admissao', 'setor_leitor', 'setor_admin'];
const PROVAS = ['controle_bloqueio', 'bloquear', 'negada_bloqueio', 'dentro', 'fora', 'escrita_setor', 'leitura_preservada', 'controle_admissao', 'revogar', 'negada_admissao'];
const IDS = ['lote', 'carga', 'limpeza', 'unidade', 'curso', 'vinculo', 'admissao', 'alvo_h24',
  ...PESSOAS.map((k) => `pessoa_${k}`), ...CONTAS.map((k) => `conta_${k}`),
  ...SESSOES.map((k) => `sessao_${k}`), ...PERFIS.map((k) => `perfil_${k}`), ...PROVAS.map((k) => `prova_${k}`)];
const sha = (v) => createHash('sha256').update(v).digest('hex');
const lista = (vs) => `(${vs.map(q).join(',')})`;
const idsDe = (p, prefixo, ks) => ks.map((k) => p.ids[`${prefixo}_${k}`]);
const email = (p, k) => k === 'admissao' ? `gradip-la-${p.ids.lote.replaceAll('-', '')}@gmail.com` : `${k}-${p.ids.lote}@exemplo.invalid`;
const sujeito = (p, k) => `gradip-la-${p.ids.lote}-${k}`;
const nome = (p, k) => `Pessoa Ficticia LA ${k} ${p.ids.lote.slice(0, 8)}`;
const tipo = (p) => `LA_${p.ids.lote.replaceAll('-', '').toUpperCase()}`;
const sigla = (p) => `LA-${p.ids.lote}`;
const hashPlano = (p) => sha(JSON.stringify([p.lote, p.revisao, IDS.map((k) => p.ids[k]), SESSOES.map((k) => p.hashes[k])]));
const valor = (v) => v === null ? 'NULL' : typeof v === 'number' ? String(v) : q(v);
const cond = (campos) => Object.entries(campos).map(([k, v]) => `${k} IS ${valor(v)}`).join(' AND ');
const contar = (t, w = '1') => `(SELECT count(*) FROM ${t} WHERE ${w})`;

export function novoPlano(config) {
  const tokens = Object.fromEntries(SESSOES.map((k) => [k, randomBytes(32).toString('base64url')]));
  return validarPlano({ lote: id, revisao: SHA_PRODUTO, ids: Object.fromEntries(IDS.map((k) => [k, randomUUID()])),
    tokens, hashes: Object.fromEntries(SESSOES.map((k) => [k, sha(tokens[k])])) }, config);
}
export function validarPlano(p, config) {
  const exatas = (o, ks) => o && Object.keys(o).length === ks.length && ks.every((k) => Object.hasOwn(o, k));
  if (!exatas(p, ['lote', 'revisao', 'ids', 'tokens', 'hashes']) || p.lote !== id || p.revisao !== SHA_PRODUTO
    || !exatas(p.ids, IDS) || IDS.some((k) => !UUID.test(p.ids[k])) || new Set(Object.values(p.ids)).size !== IDS.length
    || !exatas(p.tokens, SESSOES) || !exatas(p.hashes, SESSOES) || new Set(Object.values(p.tokens)).size !== SESSOES.length
    || SESSOES.some((k) => !/^[A-Za-z0-9_-]{43}$/.test(p.tokens[k]) || p.hashes[k] !== sha(p.tokens[k]))) falhar('PLANO_LA_INVALIDO');
  // A identidade configurada para B1 é apenas compatibilidade do schema.
  // LA nunca a usa como alvo nem como administradora.
  if (config && Object.values(p.ids).some((v) => [config.identidade_teste.identidade_id, config.identidade_teste.pessoa_id].includes(v))) falhar('PLANO_LA_COLIDE_COM_IDENTIDADE_EXTERNA');
  return p;
}

// Campos imutáveis de propriedade de cada linha. A limpeza só pode atuar
// se o marcador da carga tiver o hash deste plano e TODAS as linhas que
// existirem ainda corresponderem a estes campos (inclusive carga parcial).
function registros(p) {
  const linhas = [];
  const add = (tabela, campos, datas = {}) => linhas.push({ tabela, campos, datas });
  add('ins_tipos_unidade', { codigo: tipo(p), nome: `Tipo ficticio ${sigla(p)}` });
  add('ins_unidades', { id: p.ids.unidade, sigla: sigla(p), nome: `Unidade ficticia ${sigla(p)}`, ambito: 'EXTERNO', tipo_codigo: tipo(p) }, { criada_em: AGORA, atualizada_em: AGORA });
  add('ins_cursos', { id: p.ids.curso, codigo_jupiter: null, nome: `Curso ficticio ${sigla(p)}`, unidade_id: p.ids.unidade }, { criado_em: AGORA });
  for (const k of PESSOAS) add('pes_pessoas', { id: p.ids[`pessoa_${k}`], nome: nome(p, k), nome_normalizado: nome(p, k).toLowerCase(), numero_usp: null, origem: 'EQUIPE' }, { criada_em: AGORA, atualizada_em: AGORA });
  add('pes_vinculos', { id: p.ids.vinculo, pessoa_id: p.ids.pessoa_dentro, tipo_codigo: 'SERVIDOR', unidade_id: p.ids.unidade, origem: 'EQUIPE' }, { registrado_em: AGORA });
  for (const k of CONTAS) add('ace_identidades', { id: p.ids[`conta_${k}`], provedor: 'GOOGLE', sujeito: sujeito(p, k), email_login: email(p, k), dominio_hospedado: null,
    pessoa_id: k === 'setor' ? null : p.ids[`pessoa_${k}`], unidade_id: k === 'setor' ? p.ids.unidade : null, vinculacao: 'MANUAL' }, { primeiro_acesso_em: AGORA, ultimo_acesso_em: AGORA });
  for (const k of PERFIS) add('ace_atribuicoes', { id: p.ids[`perfil_${k}`], pessoa_id: k.startsWith('setor_') ? null : p.ids[`pessoa_${k}`], unidade_id: k.startsWith('setor_') ? p.ids.unidade : null,
    modulo_codigo: k === 'admin' ? 'ace' : k === 'setor_admin' ? 'ins' : 'pes', perfil_codigo: ['admin', 'setor_admin'].includes(k) ? 'ADMINISTRADOR' : 'LEITOR', observacao: `Fixture sintetica ${sigla(p)}` }, { inicio_em: AGORA, concedida_em: AGORA });
  for (const k of SESSOES) add('ace_sessoes', { id: p.ids[`sessao_${k}`], identidade_id: p.ids[`conta_${k.startsWith('bloqueio') ? 'bloqueio' : k}`], token_hash: p.hashes[k], portal: 'EQUIPE' },
    { criada_em: AGORA, expira_em: "strftime('%Y-%m-%dT%H:%M:%fZ','now','+30 minutes')", ultimo_uso_em: AGORA });
  add('ace_admissoes', { id: p.ids.admissao, email: email(p, 'admissao'), pessoa_id: p.ids.pessoa_admissao, unidade_id: null, admitida_por_pessoa_id: p.ids.pessoa_admin, identidade_id: p.ids.conta_admissao }, { admitida_em: AGORA, consumida_em: AGORA });
  return linhas;
}
const chave = (r) => Object.hasOwn(r.campos, 'id') ? { id: r.campos.id } : { codigo: r.campos.codigo };
const presentes = (p) => registros(p).map((r) => contar(r.tabela, cond(chave(r)))).join('+');
const corretos = (p) => registros(p).map((r) => contar(r.tabela, cond(r.campos))).join('+');
const divergentes = (p) => registros(p).map((r) => contar(r.tabela, `${cond(chave(r))} AND NOT (${cond(r.campos)})`)).join('+');
const marcador = (p, qual) => contar('aud_eventos', `execucao_id=${q(p.ids[qual])} AND canal='MANUTENCAO' AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND entidade_tabela='ace_identidades' AND entidade_id=${q(p.ids.conta_admin)} AND json_extract(detalhe_json,'$.plano_sha256')=${q(hashPlano(p))} AND json_extract(detalhe_json,'$.lote')='LA'`);
const sujeitos = (p) => lista(CONTAS.map((k) => sujeito(p, k)));
const ocupacoes = (p) => `${presentes(p)}+${contar('ins_habilitacoes', `id=${q(p.ids.alvo_h24)}`)}+${contar('aud_eventos', `execucao_id IN ${lista([p.ids.carga, p.ids.limpeza, ...idsDe(p, 'prova', PROVAS)])}`)}+${contar('ace_identidades', `sujeito IN ${sujeitos(p)} OR email_login IN ${lista(CONTAS.map((k) => email(p, k)))}`)}+${contar('ace_admissoes', `email=${q(email(p, 'admissao'))}`)}+${contar('ace_sessoes', `token_hash IN ${lista(Object.values(p.hashes))}`)}+${contar('ins_unidades', `sigla=${q(sigla(p))}`)}`;

export function consultaEstado(p) {
  return `SELECT (${presentes(p)}) presentes, (${corretos(p)}) corretos, (${divergentes(p)}) divergentes, (${ocupacoes(p)}) ocupacoes,
 ${marcador(p, 'carga')} carga, ${marcador(p, 'limpeza')} limpeza,
 ${contar('ace_identidades', `id IN ${lista(idsDe(p, 'conta', CONTAS))} AND bloqueada_em IS NULL`)} identidades_ativas,
 ${contar('ace_atribuicoes', `id IN ${lista(idsDe(p, 'perfil', PERFIS))} AND revogada_em IS NULL`)} perfis_ativos,
 ${contar('ace_sessoes', `id IN ${lista(idsDe(p, 'sessao', SESSOES))} AND encerrada_em IS NULL`)} sessoes_abertas,
 ${contar('ace_admissoes', `id=${q(p.ids.admissao)} AND revogada_em IS NULL`)} admissoes_ativas,
 (${contar('ins_tipos_unidade', `codigo=${q(tipo(p))} AND ativo=1`)}+${contar('ins_unidades', `id=${q(p.ids.unidade)} AND encerrada_em IS NULL`)}+${contar('ins_cursos', `id=${q(p.ids.curso)} AND ativo=1`)}+${contar('pes_vinculos', `id=${q(p.ids.vinculo)} AND encerrado_em IS NULL`)}) recursos_ativos`;
}
export function avaliarEstado(r, p) {
  if (!r || Object.values(r).some((v) => !Number.isSafeInteger(v) || v < 0)) falhar('ESTADO_LA_INVALIDO');
  if (r.ocupacoes === 0) return 'VAZIO';
  if (r.carga !== 1 || r.divergentes !== 0 || r.corretos !== r.presentes) falhar('FIXTURE_LA_DIVERGENTE_NAO_REPETIR');
  if (r.limpeza === 1 && r.identidades_ativas === 0 && r.perfis_ativos === 0 && r.sessoes_abertas === 0 && r.admissoes_ativas === 0 && r.recursos_ativos === 0) return 'ENCERRADA';
  // Carga parcial reconhecida também vai à execução, que recusa HTTP e
  // deixa o finally fazer somente a limpeza dirigida; nunca completa carga.
  if (r.limpeza === 0) return 'CARREGADA';
  falhar('LIMPEZA_LA_DIVERGENTE');
}

const evento = (p, qual, motivo) => `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${q(p.ids[qual])},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','ace_identidades',${q(p.ids.conta_admin)},json_object('lote','LA','motivo',${q(motivo)},'arquivo',${q(ARQ)},'plano_sha256',${q(hashPlano(p))},'novo_login_google',0,'contas_google_criadas',0) WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${q(p.ids[qual])})`;
const alteracao = (p, qual, r, campo, operacao = 'INCLUSAO', quando) => {
  const vs = `(SELECT seq FROM aud_eventos WHERE execucao_id=${q(p.ids[qual])}),${q(r.tabela)},${q(Object.values(chave(r))[0])},${q(campo)},${q(operacao)},1`;
  return `INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_omitido) ${quando ? `SELECT ${vs} FROM ${r.tabela} WHERE ${cond(r.campos)} AND ${quando}` : `VALUES(${vs})`}`;
};
export function fixture(p) {
  const rs = registros(p);
  return `${abortarSe(`(${ocupacoes(p)})=0`, 'COLISAO_LA_NAO_CARREGAR')};
${evento(p, 'carga', 'Carga sintetica LA; sem login Google; tokens somente no plano privado')};
${rs.map((r) => {
    const fs = { ...Object.fromEntries(Object.entries(r.campos).map(([k, v]) => [k, valor(v)])), ...r.datas };
    return `INSERT INTO ${r.tabela}(${Object.keys(fs).join(',')}) VALUES(${Object.values(fs).join(',')});\n${alteracao(p, 'carga', r, r.tabela === 'ace_sessoes' ? 'token_hash' : Object.keys(chave(r))[0])};`;
  }).join('\n')}
`;
}

export function limpeza(p) {
  const rs = registros(p);
  const mudancas = [
    ['ace_sessoes', `encerrada_em=${AGORA},motivo_encerramento='SAIDA'`, 'encerrada_em IS NULL', 'encerrada_em'],
    ['ace_atribuicoes', `revogada_em=${AGORA},revogada_por_pessoa_id=${q(p.ids.pessoa_admin)},motivo_revogacao='Limpeza da fixture LA',versao=versao+1`, 'revogada_em IS NULL', 'revogada_em'],
    ['ace_admissoes', `revogada_em=${AGORA},revogada_por_pessoa_id=${q(p.ids.pessoa_admin)},motivo_revogacao='Limpeza da fixture LA',versao=versao+1`, 'revogada_em IS NULL', 'revogada_em'],
    ['ace_identidades', `bloqueada_em=${AGORA},bloqueio_motivo='Limpeza da fixture LA',versao=versao+1`, 'bloqueada_em IS NULL', 'bloqueada_em'],
    ['pes_vinculos', `encerrado_em=date('now'),motivo_encerramento='Limpeza da fixture LA',versao=versao+1`, 'encerrado_em IS NULL', 'encerrado_em'],
    ['ins_cursos', 'ativo=0,versao=versao+1', 'ativo=1', 'ativo'],
    ['ins_unidades', `encerrada_em=date('now'),atualizada_em=${AGORA},versao=versao+1`, 'encerrada_em IS NULL', 'encerrada_em'],
    ['ins_tipos_unidade', 'ativo=0', 'ativo=1', 'ativo'],
  ];
  return `${abortarSe(`${marcador(p, 'carga')}=1 AND (${divergentes(p)})=0`, 'LIMPEZA_LA_SEM_PROPRIEDADE_RECUSADA')};
${evento(p, 'limpeza', 'Retirada dirigida de privilegios e sessoes da fixture LA; cadastros preservados para auditoria')};
${mudancas.map(([t, set, quando, campo]) => rs.filter((r) => r.tabela === t).map((r) => `${alteracao(p, 'limpeza', r, campo, 'ALTERACAO', quando)};\nUPDATE ${t} SET ${set} WHERE ${cond(r.campos)} AND ${quando};`).join('\n')).join('\n')}
`;
}

export const consultaLimpeza = consultaEstado;
export const avaliarLimpeza = (r) => r?.carga === 1 && r?.limpeza === 1 && r.divergentes === 0 && r.identidades_ativas === 0 && r.perfis_ativos === 0 && r.sessoes_abertas === 0 && r.admissoes_ativas === 0 && r.recursos_ativos === 0;
export const casos = () => criterios.map((criterio) => ({ criterio, metodo_prova: 'API_ORIGINAL+SQL; IDENTIDADES_E_SESSOES_SINTETICAS', passo_externo: criterio === 'H-12' ? 'Novo login Google real apos bloqueio permanece separado' : null }));
export const passosExternos = () => ['H-12: o lote nao produz novo login Google real; a recusa de login e coberta apenas no teste local com JWKS ficticio.'];

// Só um digest agregado sai para o resultado. Dados de outras pessoas não
// são impressos; a comparação ignora sessões externas e seus cron naturais.
export function consultaPreservacao(p) {
  return `SELECT
 (SELECT json_group_array(json_array(id,pessoa_id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,fim_em,revogada_em,versao)) FROM (SELECT * FROM ace_atribuicoes WHERE id NOT IN ${lista(idsDe(p, 'perfil', PERFIS))} ORDER BY id)) perfis,
 (SELECT json_group_array(json_array(id,pessoa_id,unidade_id,vinculacao,bloqueada_em,bloqueio_motivo,versao)) FROM (SELECT * FROM ace_identidades WHERE id NOT IN ${lista(idsDe(p, 'conta', CONTAS))} ORDER BY id)) identidades,
 (SELECT json_group_array(json_array(id,pessoa_id,unidade_id,identidade_id,consumida_em,revogada_em,versao)) FROM (SELECT * FROM ace_admissoes WHERE id<>${q(p.ids.admissao)} ORDER BY id)) admissoes`;
}
const resumir = (r) => ({ http: r.status, resposta: r.corpo?.resposta ?? null, motivo: r.corpo?.motivo ?? r.corpo?.erro ?? null });
export async function executar({ plano: p, d1, http, informar = () => {}, loginLocal }) {
  if (typeof http !== 'function') falhar('HTTP_LA_AUSENTE');
  if ((await d1.consultar(consultaEstado(p)))[0].presentes !== registros(p).length) falhar('FIXTURE_LA_INCOMPLETA_SOMENTE_LIMPEZA');
  if ((await d1.consultar(`SELECT ${contar('aud_eventos', `execucao_id IN ${lista(idsDe(p, 'prova', PROVAS))}`)} n`))[0].n !== 0) falhar('RODADA_LA_INICIADA_CONFERIR_NAO_REPETIR');
  const antes = sha(JSON.stringify((await d1.consultar(consultaPreservacao(p)))[0]));
  const provas = {}; let etapaAtual;
  const op = async (etapa, sessao, codigo, dados) => {
    etapaAtual = etapa;
    const r = await http('POST', `/api/operacoes/${codigo}`, { cookie: `__Host-gradip_sessao=${p.tokens[sessao]}`, corpo: { execucao_id: p.ids[`prova_${etapa}`], dados } });
    provas[etapa] = resumir(r);
    informar(`LA ${etapa}: HTTP ${r.status}; ${provas[etapa].motivo ?? provas[etapa].resposta ?? 'SEM_JSON'}`);
    return r;
  };
  const exigir = (r, status, motivo = null) => {
    if (r.status !== status || (r.corpo?.motivo ?? r.corpo?.erro ?? null) !== motivo || r.corpo?.resposta !== (status === 200 ? 'SUCESSO' : 'NEGADO') || (status === 403 && r.corpo?.resultado !== undefined)) falhar(`RESPOSTA_LA_DIVERGENTE_${etapaAtual.toUpperCase()}`);
  };
  informar('LA: controles positivos e escopo da conta de setor...');
  exigir(await op('controle_bloqueio', 'bloqueio1', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_bloqueio }), 200);
  exigir(await op('controle_admissao', 'admissao', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_admissao }), 200);
  const dentro = await op('dentro', 'setor', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_dentro }); exigir(dentro, 200);
  if (dentro.corpo.resultado?.id !== p.ids.pessoa_dentro) falhar('CONTROLE_LA_DA_UNIDADE_DIVERGENTE');
  exigir(await op('fora', 'setor', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_fora }), 403, 'FORA_DO_ESCOPO');
  exigir(await op('escrita_setor', 'setor', 'INS.HABILITACAO.SALVAR', { id: p.ids.alvo_h24, curso_id: p.ids.curso, codigo_jupiter: null, nome: 'Habilitacao Ficticia LA', nome_curto: 'Ficticia' }), 403, 'CONTA_DE_SETOR');
  exigir(await op('leitura_preservada', 'setor', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_dentro }), 200);
  informar('LA: bloqueio por API e revogacao da admissao sintetica...');
  exigir(await op('bloquear', 'admin', 'ACE.IDENTIDADE.BLOQUEAR', { id: p.ids.conta_bloqueio, versao: 1, bloquear: true, motivo: 'Ensaio sintetico LA H12' }), 200);
  exigir(await op('negada_bloqueio', 'bloqueio1', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_bloqueio }), 403, 'CONTA_BLOQUEADA');
  exigir(await op('revogar', 'admin', 'ACE.ADMISSAO.REVOGAR', { id: p.ids.admissao, versao: 1, motivo: 'Ensaio sintetico LA H04e' }), 200);
  exigir(await op('negada_admissao', 'admissao', 'PES.PESSOA.ABRIR', { id: p.ids.pessoa_admissao }), 403, 'CONTA_BLOQUEADA');
  // Exclusivamente no laboratório: token/JWKS fictícios assinados pelas
  // chaves do próprio teste. O ambiente host não fornece esta função.
  let login = null;
  if (d1.metodo === 'D1_LOCAL_MINIFLARE' && typeof loginLocal === 'function') login = resumir(await loginLocal({ sujeito: sujeito(p, 'bloqueio'), email: email(p, 'bloqueio') }));
  const preservados = antes === sha(JSON.stringify((await d1.consultar(consultaPreservacao(p)))[0]));
  return { resumo: { provas, novo_login_google_real: false, login_local: login, perfis_contas_admissoes_externos_preservados: preservados }, provas, login, preservados };
}

const eventoProva = (p, k, op, resultado, motivo = null) => {
  const sessao = ['controle_bloqueio', 'negada_bloqueio'].includes(k) ? 'bloqueio1' : ['controle_admissao', 'negada_admissao'].includes(k) ? 'admissao' : ['bloquear', 'revogar'].includes(k) ? 'admin' : 'setor';
  const conta = sessao === 'bloqueio1' ? 'bloqueio' : sessao;
  return contar('aud_eventos', `execucao_id=${q(p.ids[`prova_${k}`])} AND canal='API' AND operacao_codigo=${q(op)} AND resultado=${q(resultado)} AND motivo_codigo IS ${valor(motivo)} AND ator_identidade_id=${q(p.ids[`conta_${conta}`])} AND sessao_id=${q(p.ids[`sessao_${sessao}`])}`);
};
export function consultasFecho(p) {
  const neg = (k, m) => eventoProva(p, k, 'ACE.ACESSO.NEGAR', 'NEGADO', m);
  return [`SELECT
 ${eventoProva(p, 'controle_bloqueio', 'PES.PESSOA.ABRIR', 'SUCESSO')} controle_bloqueio,
 ${eventoProva(p, 'bloquear', 'ACE.IDENTIDADE.BLOQUEAR', 'SUCESSO')} bloquear,
 ${neg('negada_bloqueio', 'CONTA_BLOQUEADA')} negada_bloqueio,
 ${contar('aud_eventos', `ator_identidade_id=${q(p.ids.conta_bloqueio)} AND operacao_codigo='ACE.ACESSO.NEGAR' AND json_extract(detalhe_json,'$.operacao')='ACE.SESSAO.INICIAR' AND resultado='NEGADO' AND motivo_codigo='CONTA_BLOQUEADA' AND canal='API'`)} logins_bloqueados,
 ${contar('ace_sessoes s JOIN ace_identidades i ON i.id=s.identidade_id', `s.id IN ${lista([p.ids.sessao_bloqueio1, p.ids.sessao_bloqueio2])} AND i.id=${q(p.ids.conta_bloqueio)} AND s.motivo_encerramento='BLOQUEIO' AND s.encerrada_em=i.bloqueada_em`)} sessoes_bloqueio,
 ${eventoProva(p, 'dentro', 'PES.PESSOA.ABRIR', 'SUCESSO')} dentro,
 ${neg('fora', 'FORA_DO_ESCOPO')} fora,
 ${neg('escrita_setor', 'CONTA_DE_SETOR')} escrita_setor,
 ${eventoProva(p, 'leitura_preservada', 'PES.PESSOA.ABRIR', 'SUCESSO')} leitura_preservada,
 ${contar('ins_habilitacoes', `id=${q(p.ids.alvo_h24)}`)} alvos_criados,
 ${contar('aud_alteracoes a JOIN aud_eventos e ON e.seq=a.evento_seq', `e.execucao_id IN ${lista([p.ids.prova_fora, p.ids.prova_escrita_setor, p.ids.prova_negada_bloqueio, p.ids.prova_negada_admissao])}`)} alteracoes_em_negativas,
 ${eventoProva(p, 'controle_admissao', 'PES.PESSOA.ABRIR', 'SUCESSO')} controle_admissao,
 ${eventoProva(p, 'revogar', 'ACE.ADMISSAO.REVOGAR', 'SUCESSO')} revogar,
 ${neg('negada_admissao', 'CONTA_BLOQUEADA')} negada_admissao,
 ${contar(`ace_admissoes a JOIN ace_identidades i ON i.id=a.identidade_id JOIN ace_sessoes s ON s.identidade_id=i.id JOIN aud_eventos e ON e.execucao_id=${q(p.ids.prova_revogar)}`, `a.id=${q(p.ids.admissao)} AND i.id=${q(p.ids.conta_admissao)} AND s.id=${q(p.ids.sessao_admissao)} AND a.revogada_em=e.ocorrido_em AND i.bloqueada_em=e.ocorrido_em AND s.encerrada_em=e.ocorrido_em AND s.motivo_encerramento='BLOQUEIO' AND a.revogada_por_pessoa_id=${q(p.ids.pessoa_admin)}`)} revogacao_atomica,
 ${contar('aud_alteracoes a JOIN aud_eventos e ON e.seq=a.evento_seq', `e.execucao_id=${q(p.ids.prova_revogar)} AND a.tabela='ace_identidades' AND a.registro_id=${q(p.ids.conta_admissao)} AND a.campo='bloqueada_em'`)} bloqueio_auditado`];
}

export function avaliarFecho([r], { observacoes: o, local }) {
  if (!r) falhar('FECHO_LA_SEM_DADOS');
  const base = o?.preservados === true && r.alteracoes_em_negativas === 0;
  const ok = {
    'H-12': base && r.controle_bloqueio === 1 && r.bloquear === 1 && r.negada_bloqueio === 1 && r.sessoes_bloqueio === 2,
    'H-23': base && r.dentro === 1 && r.fora === 1,
    'H-24': base && r.escrita_setor === 1 && r.alvos_criados === 0 && r.leitura_preservada === 1,
    'H-04e': base && r.controle_admissao === 1 && r.revogar === 1 && r.negada_admissao === 1 && r.revogacao_atomica === 1 && r.bloqueio_auditado === 1,
  };
  const loginLocal = o?.login?.http === 403 && o.login.motivo === 'CONTA_BLOQUEADA' && r.logins_bloqueados === 1;
  return criterios.map((criterio) => ({ criterio, nivel: local ? 'LOCAL' : 'HOST_IDENTIDADES_SINTETICAS',
    status: !ok[criterio] ? (!o ? 'PARCIAL' : local ? 'LOCAL_FALHA' : 'DIVERGENTE') : criterio === 'H-12' ? (local && loginLocal ? 'LOCAL_OK' : 'PARCIAL') : local ? 'LOCAL_OK' : 'PROPOSTA_DE_FECHO',
    metodo_prova: local ? 'API_ORIGINAL_MINIFLARE+SQL_LOCAL; JWKS_FICTICIO_NO_LOGIN' : 'API_HOSPEDADA+SQL_REMOTO; CARGA_SINTETICA_AUDITADA',
    obtido: { controles_d1: r, prova_http_presente: !!o, preservacao_externa: o?.preservados ?? null, novo_login_google_real: false, login_local_conferido: local && loginLocal },
    limitacao: criterio === 'H-12' ? 'O novo login Google real apos bloqueio nao e produzido por este lote; PASS local nao fecha H-12 remoto.' : criterio === 'H-04e' ? 'Admissao consumida e sessao carregadas como fixture; nao representa concessao, primeiro acesso nem novo login Google real.' : local ? 'Execucao local sem efeito remoto; nao fecha criterio hospedado.' : 'Identidade e sessao sinteticas; revisao deve aceitar esta equivalencia explicitamente.' }));
}
