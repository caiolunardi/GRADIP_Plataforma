// Lote B4 — fila/Google (H-31 restantes, H-34, H-44, H-47, H-33; roteiros
// de H-30, H-32, H-41). Fixture sintética auditada no D1 (tarefas e
// mensagens que um módulo pediria), executada pelo adaptador ORIGINAL
// (Nucleo.js/Codigo.js) no Apps Script de homologação: o driver não chama o
// Google. O retorno no módulo dono é conferido por SQL; o efeito no Drive e
// nas caixas fica como passo externo com evidência própria.
import { randomUUID } from 'node:crypto';
import { q, AGORA, UUID, abortarSe } from '../nucleo/sql.mjs';
import { falhar } from '../nucleo/erros.mjs';
import { SHA_PRODUTO } from '../nucleo/config.mjs';
import { conferirDestinos } from '../nucleo/guardas.mjs';

export const id = 'B4';
export const criterios = ['H-31', 'H-34', 'H-44', 'H-47', 'H-33', 'H-30', 'H-32', 'H-41'];
const ARQ = 'laboratorio/p3-externo/lotes/b4.mjs';
// Destino fora da lista para H-34: domínio reservado (.invalid), nunca entregável.
export const SENTINELA_H34 = 'fora-da-lista-h34@exemplo.invalid';
const TAREFAS = ['envio', 'mover', 'docs', 'docs_falta', 'docs_vazio', 'h44', 'h34', 'h33'];
const DOCS = ['d_envio', 'd_mover', 'd_docs', 'd_docs_falta', 'd_docs_vazio'];
const MSGS = ['m_h44', 'm_h34', 'm_h33'];
const FASE1 = ['envio', 'mover', 'docs', 'docs_falta', 'docs_vazio', 'h44', 'h34'];
const TERMINAIS = "('CONCLUIDA','FALHA_DEFINITIVA','CANCELADA')";

export function novoPlano(config) {
  const ids = Object.fromEntries([...TAREFAS.map((k) => `t_${k}`), ...DOCS, ...MSGS, 'raiz', 'destino', 'carga', 'limpeza'].map((k) => [k, randomUUID()]));
  const g = config.recursos_google; const cx = config.caixas_permitidas;
  if (cx.length < 3) falhar('B4_EXIGE_TRES_CAIXAS_NA_ALLOWLIST');
  const destinatarios = {
    m_h44: [{ endereco: cx[0], papel: 'PARA' }, ...(cx[1] ? [{ endereco: cx[1], papel: 'CC' }] : []), ...(cx[2] ? [{ endereco: cx[2], papel: 'CCO' }] : [])],
    m_h34: [{ endereco: cx[0], papel: 'PARA' }, { endereco: SENTINELA_H34, papel: 'CCO' }],
    m_h33: [{ endereco: cx[0], papel: 'PARA' }],
  };
  const campos = Object.fromEntries(g.modelo_g10_campos.map((k, i) => [k, `Valor ficticio ${i + 1}`]));
  return validarPlano({ lote: id, revisao: SHA_PRODUTO, ids, pessoa_id: config.identidade_teste.pessoa_id, google: { ...g }, destinatarios, campos,
    envios_previstos: 2, nome: `GRADIP - Ensaio B4 - ${ids.carga.slice(0, 8)}` }, config);
}
export function validarPlano(p, config) {
  const nomes = [...TAREFAS.map((k) => `t_${k}`), ...DOCS, ...MSGS, 'raiz', 'destino', 'carga', 'limpeza'];
  if (!p || p.lote !== id || p.revisao !== SHA_PRODUTO || !nomes.every((k) => UUID.test(p.ids?.[k] ?? '')) || new Set(Object.values(p.ids)).size !== nomes.length || !UUID.test(p.pessoa_id ?? '')) falhar('PLANO_B4_INVALIDO');
  if (config) {
    if (JSON.stringify(p.google) !== JSON.stringify(config.recursos_google) || p.pessoa_id !== config.identidade_teste.pessoa_id) falhar('PLANO_B4_DE_OUTRA_CONFIG');
    // Toda caixa real (PARA, CC, CCO) na allowlist; só o sentinela .invalid do H-34 fica fora, por desenho.
    conferirDestinos([...p.destinatarios.m_h44, ...p.destinatarios.m_h33, ...p.destinatarios.m_h34.filter((d) => d.endereco !== SENTINELA_H34)], config);
    if (config.caixas_permitidas.includes(SENTINELA_H34)) falhar('SENTINELA_H34_NA_ALLOWLIST');
    if (p.envios_previstos > config.limites.envios_max) falhar('ENVIOS_ACIMA_DO_LIMITE');
  }
  return p;
}
const lista = (ks, p) => `(${ks.map((k) => q(p.ids[k])).join(',')})`;
const tarefas = (p) => lista(TAREFAS.map((k) => `t_${k}`), p);

export function consultaEstado(p) {
  const g = p.google;
  return `SELECT
 (SELECT count(*) FROM int_tarefas WHERE id IN ${tarefas(p)}) tarefas,
 (SELECT count(*) FROM doc_documentos WHERE id IN ${lista(DOCS, p)}) docs,
 (SELECT count(*) FROM int_mensagens WHERE id IN ${lista(MSGS, p)}) mensagens,
 (SELECT count(*) FROM int_mensagem_destinatarios WHERE mensagem_id IN ${lista(MSGS, p)}) destinatarios,
 (SELECT count(*) FROM int_mensagem_destinatarios WHERE mensagem_id IN ${lista(MSGS, p)} AND endereco NOT IN (${[...new Set(Object.values(p.destinatarios).flat().map((d) => d.endereco))].map(q).join(',')})) destinatarios_estranhos,
 (SELECT count(*) FROM doc_documentos WHERE drive_arquivo_id=${q(g.arquivo_mover_id)} AND id<>${q(p.ids.d_mover)}) arquivo_mover_ja_usado,
 (SELECT count(*) FROM doc_pastas WHERE drive_pasta_id IN (${q(g.pasta_raiz_teste_id)},${q(g.pasta_destino_teste_id)}) AND NOT ((drive_pasta_id=${q(g.pasta_raiz_teste_id)} AND finalidade='RAIZ') OR (drive_pasta_id=${q(g.pasta_destino_teste_id)} AND finalidade='PROVISORIA_PEDIDO')) ) pastas_divergentes,
 (SELECT count(*) FROM pes_pessoas WHERE id=${q(p.pessoa_id)}) pessoa,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.carga)}) evento_carga,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento_limpeza`;
}
export function avaliarEstado(r) {
  if (!r || Object.values(r).some((v) => !Number.isSafeInteger(v))) falhar('ESTADO_REMOTO_INVALIDO');
  if (r.pessoa !== 1) falhar('PESSOA_DE_TESTE_AUSENTE');
  if (r.pastas_divergentes) falhar('PASTA_DE_TESTE_COM_OUTRA_FINALIDADE');
  if (r.arquivo_mover_ja_usado) falhar('ARQUIVO_MOVER_JA_REGISTRADO_EM_OUTRO_DOCUMENTO');
  if (r.destinatarios_estranhos) falhar('DESTINATARIO_DIVERGENTE_DO_PLANO');
  if (r.tarefas === 0 && r.docs === 0 && r.mensagens === 0 && r.evento_carga === 0 && r.evento_limpeza === 0) return 'VAZIO';
  const cheia = r.tarefas === TAREFAS.length && r.docs === DOCS.length && r.mensagens === MSGS.length && r.evento_carga === 1;
  if (cheia && r.evento_limpeza === 0) return 'CARREGADA';
  if (cheia && r.evento_limpeza === 1) return 'ENCERRADA';
  falhar('ESTADO_DA_FIXTURE_DIVERGENTE_DIAGNOSTICAR');
}

const pasta = (driveId) => `(SELECT id FROM doc_pastas WHERE drive_pasta_id=${q(driveId)})`;
export function fixture(p) {
  const { ids, google: g, pessoa_id: pes } = p;
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.carga)})`;
  const tarefa = (k, tipo, tabela, ent, payload, extra = {}) => `INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,payload_json,tentativas,erro_codigo,erro_mensagem,disponivel_em,criada_em,concluida_em) VALUES(${q(ids[`t_${k}`])},${q(tipo)},${q(tabela === 'int_mensagens' ? 'int' : 'doc')},${q(tabela)},${q(ent)},${q(`p3-b4-${k}-${ids[`t_${k}`]}`)},${q(extra.estado ?? 'PENDENTE')},${payload ? `json(${q(JSON.stringify(payload))})` : 'NULL'},${extra.tentativas ?? 0},${extra.erro ? q(extra.erro) : 'NULL'},${extra.erro ? q('Desfecho incerto sintetico (fixture B4, H-33).') : 'NULL'},${AGORA},${AGORA},${extra.estado === 'FALHA_DEFINITIVA' ? AGORA : 'NULL'});\n`;
  const msg = (k, t, estado) => `INSERT INTO int_mensagens(id,modulo_codigo,finalidade,estado,assunto,corpo_texto,tarefa_id,criada_em) VALUES(${q(ids[k])},'int','INT.ENSAIO.B4',${q(estado)},${q(`${p.nome} ${k.slice(2).toUpperCase()}`)},${q('Mensagem de teste da homologacao GRADIP. Pode ser apagada.')},${q(ids[`t_${t}`])},${AGORA});\n`
    + p.destinatarios[k].map((d) => `INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel) VALUES(${q(ids[k])},${q(d.endereco)},${q(d.papel)});\n`).join('');
  const doc = (k, extra) => `INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,armazenamento_temporario_ref,drive_arquivo_id,pasta_id,recebido_em,transferido_em) VALUES(${q(ids[k])},${extra}, ${AGORA}, ${k === 'd_mover' ? AGORA : 'NULL'});\n`;
  const alt = (tabela, k, campo, valor) => `INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},${q(tabela)},${q(ids[k])},${q(campo)},'INCLUSAO',${valor === null ? 'NULL' : q(valor)},${valor === null ? 1 : 0});\n`;
  const nomeDoc = (k) => `${p.nome} ${k}`;
  const docs = (k) => ({ modelo: g.modelo_g10_id, pasta_drive_id: g.pasta_raiz_teste_id, nome: nomeDoc(k), campos: k === 'docs' ? p.campos : k === 'docs_falta' ? Object.fromEntries(Object.entries(p.campos).slice(0, -1)) : {} });
  return `-- Fixture sintetica B4. IDs operacionais privados: nao versionar este SQL gerado.
${abortarSe(`EXISTS(SELECT 1 FROM pes_pessoas WHERE id=${q(pes)}) AND NOT EXISTS(SELECT 1 FROM int_tarefas WHERE id IN ${tarefas(p)}) AND NOT EXISTS(SELECT 1 FROM doc_documentos WHERE drive_arquivo_id=${q(g.arquivo_mover_id)}) AND NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(g.pasta_raiz_teste_id)} AND finalidade<>'RAIZ') AND NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(g.pasta_destino_teste_id)} AND finalidade<>'PROVISORIA_PEDIDO')`, 'ESTADO_DE_TESTE_DIVERGENTE')};
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${q(ids.carga)},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(ids.t_envio)},json_object('motivo','Carga sintetica B4 (H-31, H-33, H-34, H-44, H-47) para o adaptador de homologacao','arquivo',${q(ARQ)},'versao',1,'tarefas',${TAREFAS.length}));
INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) SELECT ${q(ids.raiz)},'RAIZ','Raiz do ensaio B4',${q(g.pasta_raiz_teste_id)},'NO_DRIVE',${AGORA} WHERE NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(g.pasta_raiz_teste_id)});
INSERT INTO doc_pastas(id,finalidade,pasta_superior_id,nome,drive_pasta_id,estado,criada_em) SELECT ${q(ids.destino)},'PROVISORIA_PEDIDO',${pasta(g.pasta_raiz_teste_id)},'Destino do ensaio B4',${q(g.pasta_destino_teste_id)},'NO_DRIVE',${AGORA} WHERE NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(g.pasta_destino_teste_id)});
${doc('d_envio', `'RG',${q(pes)},'ENVIO_EQUIPE',${q(`${nomeDoc('envio')}.pdf`)},'PDF',${g.temporario_bytes},${q(g.temporario_sha256)},'AGUARDANDO_TRANSFERENCIA',${q(g.temporario_ref)},NULL,NULL`)}${doc('d_mover', `'CERTIDAO',${q(pes)},'ENVIO_EQUIPE',${q(`${nomeDoc('mover')}.pdf`)},'PDF',${g.temporario_bytes},${q(g.temporario_sha256)},'NO_DRIVE',NULL,${q(g.arquivo_mover_id)},${pasta(g.pasta_raiz_teste_id)}`)}${['d_docs', 'd_docs_falta', 'd_docs_vazio'].map((k) => doc(k, `'HISTORICO_ESCOLAR',${q(pes)},'GERADO',${q(nomeDoc(k.slice(2)))},'GDOC',NULL,NULL,'AGUARDANDO_TRANSFERENCIA',NULL,NULL,NULL`)).join('')}${tarefa('envio', 'DRIVE.ARQUIVO.ENVIAR', 'doc_documentos', ids.d_envio, { pasta_drive_id: g.pasta_raiz_teste_id, temporario: g.temporario_ref, nome_arquivo: `${nomeDoc('envio')}.pdf` })}${tarefa('mover', 'DRIVE.ARQUIVO.MOVER', 'doc_documentos', ids.d_mover, { drive_arquivo_id: g.arquivo_mover_id, drive_pasta_id: g.pasta_destino_teste_id, pasta_id: null })}${['docs', 'docs_falta', 'docs_vazio'].map((k) => tarefa(k, 'DOCS.DOCUMENTO.GERAR', 'doc_documentos', ids[`d_${k}`], docs(k))).join('')}${tarefa('h44', 'GMAIL.MENSAGEM.ENVIAR', 'int_mensagens', ids.m_h44, null)}${tarefa('h34', 'GMAIL.MENSAGEM.ENVIAR', 'int_mensagens', ids.m_h34, null)}${tarefa('h33', 'GMAIL.MENSAGEM.ENVIAR', 'int_mensagens', ids.m_h33, null, { estado: 'FALHA_DEFINITIVA', tentativas: 1, erro: 'ENVIO_INCERTO' })}UPDATE int_tarefas SET payload_json=json_set(payload_json,'$.pasta_id',${pasta(g.pasta_destino_teste_id)}) WHERE id=${q(ids.t_mover)};
${msg('m_h44', 'h44', 'PRONTA')}${msg('m_h34', 'h34', 'PRONTA')}${msg('m_h33', 'h33', 'ENVIO_INCERTO')}${TAREFAS.map((k) => alt('int_tarefas', `t_${k}`, 'estado', k === 'h33' ? 'FALHA_DEFINITIVA' : 'PENDENTE')).join('')}${TAREFAS.map((k) => alt('int_tarefas', `t_${k}`, 'payload_json', null)).join('')}${DOCS.map((k) => alt('doc_documentos', k, 'estado', k === 'd_mover' ? 'NO_DRIVE' : 'AGUARDANDO_TRANSFERENCIA')).join('')}${MSGS.map((k) => alt('int_mensagens', k, 'estado', k === 'm_h33' ? 'ENVIO_INCERTO' : 'PRONTA')).join('')}${MSGS.map((k) => alt('int_mensagens', k, 'destinatarios', null)).join('')}`;
}

// Limpeza: cancela (auditado) o que ainda está na fila e a mensagem pronta;
// nada é apagado. Tarefa EM_EXECUCAO não é tocada (reserva vigente):
// a limpeza falha e manda diagnosticar.
export function limpeza(p) {
  const l = q(p.ids.limpeza);
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id=${l})`;
  return `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${l},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(p.ids.t_envio)},json_object('motivo','Encerramento dirigido da fixture B4: cancela o que ficou na fila','arquivo',${q(ARQ)},'pendentes',(SELECT count(*) FROM int_tarefas WHERE id IN ${tarefas(p)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL'))) WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_anterior,valor_novo,valor_omitido) SELECT ${seq},'int_tarefas',id,'estado','ALTERACAO',estado,'CANCELADA',0 FROM int_tarefas WHERE id IN ${tarefas(p)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL');
UPDATE int_mensagens SET estado='CANCELADA',versao=versao+1 WHERE tarefa_id IN ${tarefas(p)} AND estado IN ('RASCUNHO','PRONTA') AND tarefa_id IN (SELECT id FROM int_tarefas WHERE estado IN ('PENDENTE','FALHA_REPROCESSAVEL'));
UPDATE int_tarefas SET estado='CANCELADA',concluida_em=${AGORA},versao=versao+1 WHERE id IN ${tarefas(p)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL') AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
`;
}
export const consultaLimpeza = (p) => `SELECT (SELECT count(*) FROM int_tarefas WHERE id IN ${tarefas(p)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL','EM_EXECUCAO')) abertas, (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento`;
export const avaliarLimpeza = (r) => r?.abertas === 0 && r.evento === 1;

export const casos = () => [
  ...['DRIVE.ARQUIVO.ENVIAR', 'DRIVE.ARQUIVO.MOVER', 'DOCS.DOCUMENTO.GERAR', 'GMAIL.MENSAGEM.ENVIAR'].map((t) => ({ criterio: 'H-31', tipo: t, metodo_prova: 'ADAPTADOR_ORIGINAL_HOMOLOGACAO+SQL_REMOTO_LEITURA', passo_externo: 'CICLO_ADAPTADOR + EVIDENCIA_DRIVE_OU_CAIXA' })),
  { criterio: 'H-34', metodo_prova: 'ADAPTADOR_ORIGINAL_HOMOLOGACAO+SQL_REMOTO_LEITURA', passo_externo: 'CICLO_ADAPTADOR' },
  { criterio: 'H-44', metodo_prova: 'ADAPTADOR_ORIGINAL_HOMOLOGACAO+SQL_REMOTO_LEITURA+CAIXAS_DE_TESTE', passo_externo: 'CICLO_ADAPTADOR + CONFERENCIA_DAS_CAIXAS' },
  { criterio: 'H-47', metodo_prova: 'ADAPTADOR_ORIGINAL_HOMOLOGACAO+SQL_REMOTO_LEITURA+DRIVE', passo_externo: 'CICLO_ADAPTADOR + EVIDENCIA_DRIVE (COPIA intacta)' },
  { criterio: 'H-33', metodo_prova: 'PORTAL_EQUIPE+SQL_REMOTO_LEITURA+CAIXA', passo_externo: 'DECISAO_EQUIPE_H33 + CICLO_ADAPTADOR' },
  { criterio: 'H-30', metodo_prova: 'ROTEIRO', passo_externo: 'SEGUNDA_CONTA_OU_OUTRO_PROJETO (nao automatizado aqui)' },
  { criterio: 'H-32', metodo_prova: 'ROTEIRO', passo_externo: 'ensaioConclusaoPerdida NO EDITOR (nao automatizado aqui)' },
  { criterio: 'H-41', metodo_prova: 'ROTEIRO', passo_externo: 'INTERROMPER NO EDITOR DEPOIS DA COPIA (nao automatizado aqui)' },
];
export const passosExternos = () => [
  { passo: 'CICLO_ADAPTADOR', quem: 'responsavel', onde: 'editor do Apps Script de homologacao (projeto conferido pela prova) ou gatilho', o_que: 'rodar um ciclo do adaptador original; depois retomar o driver com --executar' },
  { passo: 'DECISAO_EQUIPE_H33', quem: 'equipe (conta com INT.TAREFA.REPROCESSAR)', onde: 'portal da equipe', o_que: 'reprocessar a tarefa H-33 sem confirmar (espera REENVIO_NAO_CONFIRMADO) e depois com confirmar_reenvio' },
  { passo: 'CONFERENCIA_DAS_CAIXAS', quem: 'responsavel', onde: 'caixas da allowlist', o_que: 'H-44: CC visivel e CCO ausente dos cabecalhos na caixa PARA; mensagem presente na caixa CCO' },
  { passo: 'EVIDENCIA_DRIVE', quem: 'responsavel', onde: 'pasta de teste', o_que: 'H-31/H-47: um objeto por tarefa (gradipTarefa), copias H-47 com gradipEstado=COPIA e texto do modelo intacto' },
];

const estados = async (d1, p) => Object.fromEntries((await d1.consultar(`SELECT id, estado, erro_codigo FROM int_tarefas WHERE id IN ${tarefas(p)}`, 'tarefas')).map((r) => [TAREFAS.find((k) => p.ids[`t_${k}`] === r.id), r]));
const reprocessada = async (d1, p) => (await d1.consultar(`SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='INT.TAREFA.REPROCESSAR' AND entidade_id=${q(p.ids.t_h33)} AND resultado='SUCESSO'`, 'h33'))[0].n;

// Máquina de estados pelo D1: cada passo externo pendente devolve
// `pendente` (o fluxo não limpa); a próxima execução retoma daqui.
export async function executar({ plano: p, d1, passoExterno, informar }) {
  const passo = async (nome) => {
    if (!passoExterno) return { pendente: { passo: nome, ...passosExternos().find((x) => x.passo === nome) } };
    informar(`Passo externo simulado: ${nome}`); await passoExterno(nome, p); return null;
  };
  let e = await estados(d1, p);
  if (FASE1.some((k) => !['CONCLUIDA', 'FALHA_DEFINITIVA'].includes(e[k].estado))) { const r = await passo('CICLO_ADAPTADOR'); if (r) return r; e = await estados(d1, p); }
  if (FASE1.some((k) => !['CONCLUIDA', 'FALHA_DEFINITIVA'].includes(e[k].estado))) return { pendente: { passo: 'CICLO_ADAPTADOR', motivo: 'TAREFAS_AINDA_NA_FILA' } };
  if (!(await reprocessada(d1, p))) { const r = await passo('DECISAO_EQUIPE_H33'); if (r) return r; }
  e = await estados(d1, p);
  if (!['CONCLUIDA', 'FALHA_DEFINITIVA'].includes(e.h33.estado)) { const r = await passo('CICLO_ADAPTADOR'); if (r) return r; e = await estados(d1, p); }
  return { resumo: Object.fromEntries(Object.entries(e).map(([k, v]) => [k, `${v.estado}${v.erro_codigo ? `:${v.erro_codigo}` : ''}`])) };
}

export function consultasFecho(p) {
  const t = (k) => q(p.ids[`t_${k}`]);
  const ok = (k) => `(SELECT count(*) FROM int_tarefas WHERE id=${t(k)} AND estado='CONCLUIDA' AND reservada_por IS NULL AND (SELECT count(*) FROM int_tentativas WHERE tarefa_id=${t(k)} AND resultado='SUCESSO' AND terminada_em IS NOT NULL)=1 AND (SELECT count(*) FROM int_tentativas WHERE tarefa_id=${t(k)} AND terminada_em IS NULL)=0)`;
  const falhou = (k, cod) => `(SELECT count(*) FROM int_tarefas WHERE id=${t(k)} AND estado='FALHA_DEFINITIVA' AND erro_codigo=${q(cod)})`;
  const ultimo = Object.keys(p.campos).at(-1);
  return [`SELECT
 ${ok('envio')} envio_ok, (SELECT count(*) FROM doc_documentos d JOIN int_tarefas x ON x.id=${t('envio')} WHERE d.id=${q(p.ids.d_envio)} AND d.estado='NO_DRIVE' AND d.drive_arquivo_id=json_extract(x.resultado_json,'$.drive_arquivo_id') AND d.sha256=${q(p.google.temporario_sha256)}) envio_retorno,
 ${ok('mover')} mover_ok, (SELECT count(*) FROM doc_documentos WHERE id=${q(p.ids.d_mover)} AND pasta_id=(SELECT id FROM doc_pastas WHERE drive_pasta_id=${q(p.google.pasta_destino_teste_id)})) mover_retorno,
 ${ok('docs')} docs_ok, (SELECT count(*) FROM doc_documentos d JOIN int_tarefas x ON x.id=${t('docs')} WHERE d.id=${q(p.ids.d_docs)} AND d.estado='NO_DRIVE' AND d.drive_arquivo_id=json_extract(x.resultado_json,'$.drive_arquivo_id')) docs_retorno,
 ${ok('h44')} h44_ok, (SELECT count(*) FROM int_mensagens WHERE id=${q(p.ids.m_h44)} AND estado='ENVIADA' AND gmail_mensagem_id IS NOT NULL) h44_enviada,
 (SELECT group_concat(papel, ',') FROM (SELECT papel FROM int_mensagem_destinatarios WHERE mensagem_id=${q(p.ids.m_h44)} ORDER BY papel)) h44_papeis,
 ${falhou('h34', 'DESTINO_NAO_PERMITIDO')} h34_recusada, (SELECT count(*) FROM int_mensagens WHERE id=${q(p.ids.m_h34)} AND estado<>'ENVIADA' AND gmail_mensagem_id IS NULL) h34_sem_envio,
 ${falhou('docs_falta', 'CAMPOS_AUSENTES')} h47_falta, (SELECT count(*) FROM int_tarefas WHERE id=${t('docs_falta')} AND instr(erro_mensagem, ${q(ultimo)})>0) h47_falta_nomeia,
 ${falhou('docs_vazio', 'CAMPOS_AUSENTES')} h47_vazio, (SELECT count(*) FROM doc_documentos WHERE id IN (${q(p.ids.d_docs_falta)},${q(p.ids.d_docs_vazio)}) AND drive_arquivo_id IS NULL AND estado<>'NO_DRIVE') h47_docs_sem_retorno, (SELECT group_concat(estado) FROM doc_documentos WHERE id IN (${q(p.ids.d_docs_falta)},${q(p.ids.d_docs_vazio)})) h47_estados_docs,
 (SELECT count(*) FROM aud_eventos WHERE operacao_codigo='INT.TAREFA.REPROCESSAR' AND entidade_id=${t('h33')} AND motivo_codigo='REENVIO_NAO_CONFIRMADO') h33_sem_confirmar,
 (SELECT count(*) FROM aud_eventos WHERE operacao_codigo='INT.TAREFA.REPROCESSAR' AND entidade_id=${t('h33')} AND resultado='SUCESSO') h33_confirmado,
 ${ok('h33')} h33_ok, (SELECT count(*) FROM int_mensagens WHERE id=${q(p.ids.m_h33)} AND estado='ENVIADA') h33_enviada,
 (SELECT seq FROM aud_eventos WHERE operacao_codigo='INT.TAREFA.REPROCESSAR' AND entidade_id=${t('h33')} AND motivo_codigo='REENVIO_NAO_CONFIRMADO' ORDER BY seq LIMIT 1) h33_seq_recusa,
 (SELECT seq FROM aud_eventos WHERE operacao_codigo='INT.TAREFA.REPROCESSAR' AND entidade_id=${t('h33')} AND resultado='SUCESSO' ORDER BY seq LIMIT 1) h33_seq_ok`];
}

export function avaliarFecho([r], { local }) {
  if (!r) falhar('FECHO_B4_SEM_DADOS');
  const nivel = local ? 'LOCAL' : 'HOST_SERVICO_REAL';
  // Remoto: o lado D1 confere, mas o efeito no Google é passo externo; o
  // status máximo é PARCIAL_D1_CONFERIDO até a evidência externa ser anexada.
  const st = (ok, externo) => local ? (ok ? 'LOCAL_OK' : 'LOCAL_FALHA') : (!ok ? 'DIVERGENTE' : externo ? 'PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA' : 'PROPOSTA_DE_FECHO');
  const lim = local ? 'Google simulado (fachada em memoria) com Nucleo.js original; nao e prova remota.' : null;
  const caso = (criterio, ok, obtido, externo, extra = {}) => ({ criterio, nivel, status: st(ok, externo), obtido, limitacao: lim ?? extra.limitacao ?? null, ...extra });
  return [
    caso('H-31', r.envio_ok === 1 && r.envio_retorno === 1, { tipo: 'DRIVE.ARQUIVO.ENVIAR', concluida: r.envio_ok, retorno_no_dono: r.envio_retorno }, true, { tipo: 'DRIVE.ARQUIVO.ENVIAR' }),
    caso('H-31', r.mover_ok === 1 && r.mover_retorno === 1, { tipo: 'DRIVE.ARQUIVO.MOVER', concluida: r.mover_ok, retorno_no_dono: r.mover_retorno }, true, { tipo: 'DRIVE.ARQUIVO.MOVER' }),
    caso('H-31', r.docs_ok === 1 && r.docs_retorno === 1, { tipo: 'DOCS.DOCUMENTO.GERAR', concluida: r.docs_ok, retorno_no_dono: r.docs_retorno }, true, { tipo: 'DOCS.DOCUMENTO.GERAR' }),
    caso('H-31', r.h44_ok === 1 && r.h44_enviada === 1, { tipo: 'GMAIL.MENSAGEM.ENVIAR', concluida: r.h44_ok, mensagem_enviada: r.h44_enviada }, true, { tipo: 'GMAIL.MENSAGEM.ENVIAR' }),
    caso('H-34', r.h34_recusada === 1 && r.h34_sem_envio === 1, { falha_destino: r.h34_recusada, sem_envio: r.h34_sem_envio }, false),
    caso('H-44', r.h44_enviada === 1 && r.h44_papeis === 'CC,CCO,PARA' && r.h34_recusada === 1, { papeis: r.h44_papeis, enviada: r.h44_enviada, cco_fora: r.h34_recusada }, true,
      { limitacao: lim ?? 'Cabecalhos nas caixas sao evidencia externa (CONFERENCIA_DAS_CAIXAS).' }),
    caso('H-47', r.h47_falta === 1 && r.h47_falta_nomeia === 1 && r.h47_vazio === 1 && r.h47_docs_sem_retorno === 2, { falta: r.h47_falta, nomeia_campo: r.h47_falta_nomeia, vazio: r.h47_vazio, docs_sem_retorno: r.h47_docs_sem_retorno, estados_docs: r.h47_estados_docs }, true,
      { limitacao: lim ?? 'COPIA intacta e getText() real sao evidencia externa (EVIDENCIA_DRIVE).' }),
    caso('H-33', r.h33_sem_confirmar >= 1 && r.h33_confirmado === 1 && r.h33_seq_recusa < r.h33_seq_ok && r.h33_ok === 1 && r.h33_enviada === 1, { recusa_sem_confirmar: r.h33_sem_confirmar, confirmado: r.h33_confirmado, concluida: r.h33_ok, enviada: r.h33_enviada }, true,
      { limitacao: lim ?? 'ENVIO_INCERTO sintetico (fixture); o primeiro envio nao existiu. Decisao da equipe e caixa sao evidencia externa.' }),
    ...['H-30', 'H-32', 'H-41'].map((c) => ({ criterio: c, nivel, status: 'NAO_EXECUTADO_ROTEIRO', obtido: null, limitacao: 'Sem driver nesta rodada: depende de segunda conta/projeto (H-30) ou de interromper no editor (H-32, H-41).' })),
  ];
}
