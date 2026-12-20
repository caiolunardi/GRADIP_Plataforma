// Lote B5 — auditoria/reconciliação (H-45, H-40, H-35, H-36, E-3; roteiro
// de H-38). Rotina diária REAL (cron 15 9 * * * = 06:15 em São Paulo) e
// adaptador original; o driver só carrega a fixture, libera a exportação
// sintética do H-36 depois da edição manual e lê o D1. Esperar não é prova:
// o fecho compara tarefas, cobertura e divergências registradas.
import { randomUUID } from 'node:crypto';
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { dentroDeGit } from '../nucleo/config.mjs';
import { q, AGORA, UUID, abortarSe } from '../nucleo/sql.mjs';
import { falhar } from '../nucleo/erros.mjs';
import { SHA_PRODUTO } from '../nucleo/config.mjs';

export const id = 'B5';
export const criterios = ['H-45', 'H-40', 'H-35', 'H-36', 'E-3', 'H-38'];
const ARQ = 'laboratorio/p3-externo/lotes/b5.mjs';
const NUNCA = '9999-12-31T00:00:00.000Z';
const SHA_FICTICIO = '0'.repeat(64);

// H-45 usa arquivos REAIS: item sem arquivo vira diferença. Achado GRA-2-A1:
// o retorno da conferência tem limite de 4000 caracteres, e uma página com
// >= 38 divergências (código mais longo; ~41 com códigos mistos) nunca conclui.
// Config fictícia gera IDs fictícios só para o plano.
export function arquivosH45(config) {
  const n = config.limites.b5_itens_no_drive; const l = config.recursos_google.h45_lista;
  if (!l) { if (config.ficticio) return Array.from({ length: n }, (_, i) => `arquivo-ficticio-h45-${String(i + 1).padStart(3, '0')}`); falhar('LISTA_H45_AUSENTE'); }
  if (!existsSync(l) || dentroDeGit(realpathSync(l))) falhar('LISTA_H45_AUSENTE_OU_DENTRO_DE_GIT');
  let ids; try { ids = JSON.parse(readFileSync(l, 'utf8')); } catch { falhar('LISTA_H45_ILEGIVEL'); }
  if (!Array.isArray(ids) || ids.length < n || !ids.every((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{10,200}$/.test(x)) || new Set(ids).size !== ids.length) falhar('LISTA_H45_INVALIDA');
  return ids.slice(0, n);
}
export function novoPlano(config) {
  const ids = Object.fromEntries(['raiz', 'carga', 'limpeza', 'liberar_h36', 't_h36', 'e3_fora', 'e3_lixeira', 'base_h45'].map((k) => [k, randomUUID()]));
  return validarPlano({ lote: id, revisao: SHA_PRODUTO, ids, itens: config.limites.b5_itens_no_drive, pessoa_id: config.identidade_teste.pessoa_id,
    pasta_raiz: config.recursos_google.pasta_raiz_teste_id, e3: config.recursos_google.e3 ?? null, arquivos_h45: arquivosH45(config) }, config);
}
export function validarPlano(p, config) {
  const nomes = ['raiz', 'carga', 'limpeza', 'liberar_h36', 't_h36', 'e3_fora', 'e3_lixeira', 'base_h45'];
  if (!p || p.lote !== id || p.revisao !== SHA_PRODUTO || !nomes.every((k) => UUID.test(p.ids?.[k] ?? '')) || new Set(Object.values(p.ids)).size !== nomes.length
    || !Number.isInteger(p.itens) || p.itens <= 100 || p.itens > 250 || !Array.isArray(p.arquivos_h45) || p.arquivos_h45.length !== p.itens || new Set(p.arquivos_h45).size !== p.itens) falhar('PLANO_B5_INVALIDO');
  if (config && (p.pasta_raiz !== config.recursos_google.pasta_raiz_teste_id || JSON.stringify(p.e3) !== JSON.stringify(config.recursos_google.e3 ?? null) || p.itens !== config.limites.b5_itens_no_drive)) falhar('PLANO_B5_DE_OUTRA_CONFIG');
  return p;
}
// IDs dos itens H-45: prefixo do plano + contador (forma de UUID conferida pelo CHECK).
const prefixo = (p) => p.ids.base_h45.slice(0, 24);
const itemId = (p, i) => `${prefixo(p)}${i.toString(16).padStart(12, '0')}`;
const itensSql = (p) => `(SELECT id FROM doc_documentos WHERE substr(id,1,24)=${q(prefixo(p))})`;
const e3Docs = (p) => p.e3 ? `(${q(p.ids.e3_fora)},${q(p.ids.e3_lixeira)})` : "('')";
const carga = (p) => `(SELECT ocorrido_em FROM aud_eventos WHERE execucao_id=${q(p.ids.carga)})`;

export function consultaEstado(p) {
  return `SELECT
 (SELECT count(*) FROM doc_documentos WHERE substr(id,1,24)=${q(prefixo(p))}) itens,
 (SELECT count(*) FROM doc_documentos WHERE id IN ${e3Docs(p)}) e3,
 (SELECT count(*) FROM int_tarefas WHERE id=${q(p.ids.t_h36)}) h36,
 (SELECT count(*) FROM doc_pastas WHERE drive_pasta_id=${q(p.pasta_raiz)} AND finalidade<>'RAIZ') raiz_divergente,
 (SELECT count(*) FROM doc_documentos WHERE ${p.e3 ? `drive_arquivo_id IN (${q(p.e3.fora_id)},${q(p.e3.lixeira_id)}) AND id NOT IN ${e3Docs(p)}` : '0'}) e3_ja_usado,
 (SELECT count(*) FROM aud_ancoras a JOIN int_tarefas t ON t.id=a.tarefa_id WHERE t.estado='CONCLUIDA') ancoras_exportadas,
 (SELECT count(*) FROM pes_pessoas WHERE id=${q(p.pessoa_id)}) pessoa,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.carga)}) evento_carga,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento_limpeza`;
}
export function avaliarEstado(r, plano) {
  if (!r || Object.values(r).some((v) => !Number.isSafeInteger(v))) falhar('ESTADO_REMOTO_INVALIDO');
  if (r.pessoa !== 1) falhar('PESSOA_DE_TESTE_AUSENTE');
  if (r.raiz_divergente) falhar('PASTA_DE_TESTE_COM_OUTRA_FINALIDADE');
  if (r.e3_ja_usado) falhar('ARQUIVO_E3_JA_REGISTRADO_EM_OUTRO_DOCUMENTO');
  const e3 = plano?.e3 ? 2 : 0; const n = plano?.itens;
  if (r.itens === 0 && r.e3 === 0 && r.h36 === 0 && r.evento_carga === 0 && r.evento_limpeza === 0) {
    if (r.ancoras_exportadas === 0) falhar('SEM_ANCORA_EXPORTADA_PARA_H36');
    return 'VAZIO';
  }
  const cheia = r.itens === n && r.e3 === e3 && r.h36 === 1 && r.evento_carga === 1;
  if (cheia && r.evento_limpeza === 0) return 'CARREGADA';
  if (cheia && r.evento_limpeza === 1) return 'ENCERRADA';
  falhar('ESTADO_DA_FIXTURE_DIVERGENTE_DIAGNOSTICAR');
}

export function fixture(p) {
  const { ids } = p;
  const raiz = `(SELECT id FROM doc_pastas WHERE drive_pasta_id=${q(p.pasta_raiz)})`;
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.carga)})`;
  const ultima = "(SELECT a.evento_seq FROM aud_ancoras a JOIN int_tarefas t ON t.id=a.tarefa_id WHERE t.estado='CONCLUIDA' ORDER BY a.evento_seq DESC LIMIT 1)";
  const doc = (docId, drive, tipo) => `INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,drive_arquivo_id,pasta_id,recebido_em,transferido_em) VALUES(${q(docId)},${q(tipo)},${q(p.pessoa_id)},'ENVIO_EQUIPE',${q(`gradip-ensaio-b5-${docId.slice(0, 8)}.pdf`)},'PDF',1,${q(SHA_FICTICIO)},'NO_DRIVE',${q(drive)},${raiz},${AGORA},${AGORA});\n`;
  return `-- Fixture sintetica B5. IDs operacionais privados: nao versionar este SQL gerado.
${abortarSe(`EXISTS(SELECT 1 FROM pes_pessoas WHERE id=${q(p.pessoa_id)}) AND ${ultima} IS NOT NULL AND NOT EXISTS(SELECT 1 FROM doc_documentos WHERE substr(id,1,24)=${q(prefixo(p))}) AND NOT EXISTS(SELECT 1 FROM int_tarefas WHERE id=${q(ids.t_h36)}) AND NOT EXISTS(SELECT 1 FROM doc_documentos WHERE drive_arquivo_id IN (${p.arquivos_h45.map(q).join(',')})) AND NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(p.pasta_raiz)} AND finalidade<>'RAIZ')`, 'ESTADO_DE_TESTE_DIVERGENTE')};
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${q(ids.carga)},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(ids.t_h36)},json_object('motivo','Carga sintetica B5 (H-45 itens NO_DRIVE de arquivos reais de teste, H-36 exportacao retida, E-3)','arquivo',${q(ARQ)},'versao',1,'itens',${p.itens}));
INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) SELECT ${q(ids.raiz)},'RAIZ','Raiz do ensaio B5',${q(p.pasta_raiz)},'NO_DRIVE',${AGORA} WHERE NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(p.pasta_raiz)});
${p.arquivos_h45.map((drive, i) => doc(itemId(p, i + 1), drive, 'CERTIDAO')).join('')}${p.e3 ? doc(ids.e3_fora, p.e3.fora_id, 'RG') + doc(ids.e3_lixeira, p.e3.lixeira_id, 'RG') : ''}INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,payload_json,disponivel_em,criada_em) VALUES(${q(ids.t_h36)},'AUD.ANCORA.EXPORTAR','aud','aud_selos',CAST(${ultima} AS TEXT),${q(`p3-b5-h36-${ids.t_h36}`)},'PENDENTE',json_object('evento_seq',${ultima},'hash',(SELECT hash FROM aud_ancoras WHERE evento_seq=${ultima})),${q(NUNCA)},${AGORA});
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) SELECT ${seq},'doc_documentos',id,'estado','INCLUSAO','NO_DRIVE',0 FROM doc_documentos WHERE substr(id,1,24)=${q(prefixo(p))} OR id IN ${e3Docs(p)};
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'int_tarefas',${q(ids.t_h36)},'estado','INCLUSAO','PENDENTE',0);
`;
}
const liberarH36 = (p) => `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${q(p.ids.liberar_h36)},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(p.ids.t_h36)},json_object('motivo','Libera a exportacao sintetica H-36 depois da edicao manual da celula de teste','arquivo',${q(ARQ)}) WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${q(p.ids.liberar_h36)}) AND EXISTS(SELECT 1 FROM int_tarefas WHERE id=${q(p.ids.t_h36)} AND estado='PENDENTE' AND disponivel_em=${q(NUNCA)});
UPDATE int_tarefas SET disponivel_em=${AGORA},versao=versao+1 WHERE id=${q(p.ids.t_h36)} AND estado='PENDENTE' AND disponivel_em=${q(NUNCA)} AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${q(p.ids.liberar_h36)});
`;

// Limpeza: itens sintéticos ainda NO_DRIVE ficam INDISPONIVEL (auditado),
// a exportação retida é cancelada. Divergências abertas pela conferência
// NÃO são resolvidas aqui (exigem pessoa da equipe): ficam para
// INT.DIVERGENCIA.RESOLVER, declarado no relatório.
export function limpeza(p) {
  const l = q(p.ids.limpeza);
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id=${l})`;
  const alvo = `(substr(id,1,24)=${q(prefixo(p))} OR id IN ${e3Docs(p)}) AND estado='NO_DRIVE'`;
  return `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${l},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(p.ids.t_h36)},json_object('motivo','Encerramento dirigido da fixture B5','arquivo',${q(ARQ)},'itens_no_drive',(SELECT count(*) FROM doc_documentos WHERE ${alvo})) WHERE NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_anterior,valor_novo,valor_omitido) SELECT ${seq},'doc_documentos',id,'estado','ALTERACAO','NO_DRIVE','INDISPONIVEL',0 FROM doc_documentos WHERE ${alvo};
UPDATE doc_documentos SET estado='INDISPONIVEL',versao=versao+1 WHERE ${alvo} AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_anterior,valor_novo,valor_omitido) SELECT ${seq},'int_tarefas',id,'estado','ALTERACAO',estado,'CANCELADA',0 FROM int_tarefas WHERE id=${q(p.ids.t_h36)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL');
UPDATE int_tarefas SET estado='CANCELADA',concluida_em=${AGORA},versao=versao+1 WHERE id=${q(p.ids.t_h36)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL') AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${l});
`;
}
export const consultaLimpeza = (p) => `SELECT (SELECT count(*) FROM doc_documentos WHERE (substr(id,1,24)=${q(prefixo(p))} OR id IN ${e3Docs(p)}) AND estado='NO_DRIVE') no_drive, (SELECT count(*) FROM int_tarefas WHERE id=${q(p.ids.t_h36)} AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL','EM_EXECUCAO')) h36_aberta, (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.limpeza)}) evento`;
export const avaliarLimpeza = (r) => r?.no_drive === 0 && r.h36_aberta === 0 && r.evento === 1;

export const casos = (p) => [
  { criterio: 'H-45', metodo_prova: 'ROTINA_DIARIA_REAL+ADAPTADOR_ORIGINAL+SQL_REMOTO_LEITURA', passo_externo: 'AGUARDAR_ROTINA_DIARIA x3' },
  { criterio: 'H-40', metodo_prova: 'ROTINA_DIARIA_REAL+SQL_REMOTO_LEITURA', passo_externo: 'AGUARDAR_ROTINA_DIARIA' },
  { criterio: 'H-35', metodo_prova: 'ROTINA_DIARIA_REAL+SQL_REMOTO_LEITURA+PLANILHA_G7', passo_externo: 'AGUARDAR_ROTINA_DIARIA + EVIDENCIA_PLANILHA' },
  { criterio: 'H-36', metodo_prova: 'EDICAO_MANUAL_PLANILHA+ADAPTADOR_ORIGINAL+SQL_REMOTO_LEITURA', passo_externo: 'EDITAR_CELULA_H36 + CICLO_ADAPTADOR + RESTAURAR_CELULA_H36' },
  { criterio: 'E-3', metodo_prova: p?.e3 === null ? 'SEM_RECURSO_CONFIGURADO' : 'MOVIMENTO_MANUAL+ROTINA_DIARIA_REAL+SQL_REMOTO_LEITURA', passo_externo: 'MOVER_E_LIXEIRA_E3' },
  { criterio: 'H-38', metodo_prova: 'ROTEIRO', passo_externo: 'UI REAL DO PORTAL DA EQUIPE (nao automatizado aqui)' },
];
export const passosExternos = (p) => [
  ...(p?.e3 === null ? [] : [{ passo: 'MOVER_E_LIXEIRA_E3', confirmar: true, quem: 'responsavel', onde: 'Drive de teste', o_que: 'mover o arquivo e3.fora_id para fora da pasta raiz de teste e mandar e3.lixeira_id para a lixeira; confirmar com --confirmar MOVER_E_LIXEIRA_E3' }]),
  { passo: 'AGUARDAR_ROTINA_DIARIA', confirmar: false, quem: 'tempo', onde: 'cron 15 9 * * * (06:15 America/Sao_Paulo) + gatilho do adaptador', o_que: 'tres rotinas diarias naturais com as conferencias concluidas; o driver so le o D1 (nao chama a rotina)' },
  { passo: 'EDITAR_CELULA_H36', confirmar: true, quem: 'responsavel', onde: 'planilha G-7 de homologacao', o_que: 'trocar a mao o hash da linha do evento_seq retido na tarefa H-36 (anotar o valor original); confirmar com --confirmar EDITAR_CELULA_H36' },
  { passo: 'CICLO_ADAPTADOR', confirmar: false, quem: 'responsavel ou gatilho', onde: 'Apps Script de homologacao', o_que: 'rodar o ciclo depois da liberacao da tarefa H-36' },
  { passo: 'RESTAURAR_CELULA_H36', confirmar: true, quem: 'responsavel', onde: 'planilha G-7', o_que: 'devolver o hash original SO na celula editada; confirmar com --confirmar RESTAURAR_CELULA_H36' },
];

const conferencias = async (d1, p) => (await d1.consultar(`SELECT id, estado, json_extract(payload_json,'$.cobertura.fim') fim, json_extract(payload_json,'$.cobertura.inicio_do_ciclo') inicio FROM int_tarefas WHERE tipo_codigo='DRIVE.CONFERENCIA.EXECUTAR' AND criada_em>=${carga(p)} ORDER BY criada_em, id`, 'conferencias'));
const pronto45 = (cs) => { const i = cs.findIndex((c) => c.estado === 'CONCLUIDA' && c.fim === 1); return cs.filter((c) => c.estado === 'CONCLUIDA').length >= 3 && i >= 0 && cs.slice(i + 1).some((c) => c.estado === 'CONCLUIDA' && c.inicio === 1); };

export async function executar({ plano: p, d1, passoExterno, confirmados = new Set(), informar }) {
  const passo = async (nome) => {
    if (passoExterno) { informar(`Passo externo simulado: ${nome}`); await passoExterno(nome, p); return null; }
    const def = passosExternos(p).find((x) => x.passo === nome);
    if (def.confirmar && confirmados.has(nome)) return null;
    return { pendente: { ...def } };
  };
  if (p.e3) { const r = await passo('MOVER_E_LIXEIRA_E3'); if (r) return r; }
  for (let i = 0; i < 6 && !pronto45(await conferencias(d1, p)); i++) { const r = await passo('AGUARDAR_ROTINA_DIARIA'); if (r) return r; }
  if (!pronto45(await conferencias(d1, p))) return { pendente: { passo: 'AGUARDAR_ROTINA_DIARIA', motivo: 'CICLO_AINDA_NAO_RECOMECOU' } };
  const h36 = async () => (await d1.consultar(`SELECT estado, disponivel_em FROM int_tarefas WHERE id=${q(p.ids.t_h36)}`, 'h36'))[0];
  if ((await h36()).disponivel_em === NUNCA) {
    const r = await passo('EDITAR_CELULA_H36'); if (r) return r;
    await d1.aplicar(liberarH36(p), 'liberar-h36');
  }
  if (!['CONCLUIDA', 'FALHA_DEFINITIVA'].includes((await h36()).estado)) { const r = await passo('CICLO_ADAPTADOR'); if (r) return r; }
  if (!['CONCLUIDA', 'FALHA_DEFINITIVA'].includes((await h36()).estado)) return { pendente: { passo: 'CICLO_ADAPTADOR', motivo: 'H36_AINDA_NA_FILA' } };
  const r = await passo('RESTAURAR_CELULA_H36'); if (r) return r;
  return { resumo: { conferencias: (await conferencias(d1, p)).length, h36: (await h36()).estado } };
}

export function consultasFecho(p) {
  return [`SELECT
 (SELECT json_group_array(json_object('id',id,'estado',estado,'dia',substr(criada_em,1,10),'cob',json_extract(payload_json,'$.cobertura'),'ids',(SELECT json_group_array(json_extract(v.value,'$.id')) FROM json_each(json_extract(payload_json,'$.itens')) v))) FROM (SELECT * FROM int_tarefas WHERE tipo_codigo='DRIVE.CONFERENCIA.EXECUTAR' AND criada_em>=${carga(p)} ORDER BY criada_em, id)) conferencias,
 (SELECT json_group_array(json_object('dia',dia,'n',n)) FROM (SELECT substr(ocorrido_em,1,10) dia, count(*) n FROM aud_eventos WHERE operacao_codigo='INT.RECONCILIACAO.EXECUTAR' AND resultado='SUCESSO' AND ocorrido_em>=${carga(p)} GROUP BY 1)) reconciliacoes_por_dia,
 (SELECT count(*) FROM (SELECT codigo, entidade_tabela, entidade_id FROM int_divergencias WHERE estado='ABERTA' GROUP BY 1,2,3 HAVING count(*)>1)) divergencias_repetidas,
 (SELECT count(*) FROM int_divergencias WHERE detectada_em>=${carga(p)} AND codigo='ARQUIVO_AUSENTE' AND entidade_id IN ${itensSql(p)}) h45_ausentes,
 (SELECT count(*) FROM aud_ancoras WHERE criada_em>=${carga(p)}) ancoras_novas,
 (SELECT count(*) FROM (SELECT evento_seq FROM aud_ancoras GROUP BY evento_seq HAVING count(*)>1)) ancoras_duplicadas,
 (SELECT count(*) FROM aud_ancoras a JOIN int_tarefas t ON t.id=a.tarefa_id WHERE a.criada_em>=${carga(p)} AND t.estado='CONCLUIDA') ancoras_exportadas,
 (SELECT estado FROM int_tarefas WHERE id=${q(p.ids.t_h36)}) h36_estado, (SELECT erro_codigo FROM int_tarefas WHERE id=${q(p.ids.t_h36)}) h36_erro,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.liberar_h36)}) h36_liberada,
 (SELECT count(*) FROM int_divergencias WHERE entidade_id=${q(p.ids.e3_fora)} AND codigo='ARQUIVO_FORA_DO_LUGAR') e3_fora,
 (SELECT count(*) FROM int_divergencias WHERE entidade_id=${q(p.ids.e3_lixeira)} AND codigo='ARQUIVO_NA_LIXEIRA') e3_lixeira`];
}

// Com o produto original publicado (GRA-2-A1 aberto), H-45, H-40 e E-3 não
// recebem PROPOSTA_DE_FECHO no host: o cenário limpo não demonstra o
// comportamento com páginas de >= 38 divergências, que trava. O defeito fica
// registrado no caso e o resultado geral não vira PASS por contorno.
// H-35 e H-36 não dependem do tamanho do retorno.
export const AFETADOS_GRA_2_A1 = Object.freeze(['H-45', 'H-40', 'E-3']);
export const LIMITE_GRA_2_A1 = 'GRA-2-A1 aberto no produto original: pagina de conferencia com >= 38 divergencias (codigo mais longo; ~41 com codigos mistos) nunca conclui. Sem fecho por contorno; correcao candidata em PR separado.';
function comGra2A1(caso, local) {
  if (local || !AFETADOS_GRA_2_A1.includes(caso.criterio)) return caso;
  const status = caso.status === 'PROPOSTA_DE_FECHO' ? 'PARCIAL_BLOQUEADO_GRA-2-A1' : caso.status;
  return { ...caso, status, limitacao: [caso.limitacao, LIMITE_GRA_2_A1].filter(Boolean).join(' ') };
}

export function avaliarFecho(linhas, opcoes) {
  return avaliarFechoBase(linhas, opcoes).map((c) => comGra2A1(c, opcoes.local));
}

function avaliarFechoBase([r], { local, plano: p }) {
  if (!r) falhar('FECHO_B5_SEM_DADOS');
  const nivel = local ? 'LOCAL' : 'HOST_SERVICO_REAL';
  const st = (ok, externo) => local ? (ok ? 'LOCAL_OK' : 'LOCAL_FALHA') : (!ok ? 'DIVERGENTE' : externo ? 'PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA' : 'PROPOSTA_DE_FECHO');
  const lim = local ? 'Rotina diaria original chamada pelo teste com relogio simulado (nao cron) e Google em memoria; nao e prova remota.' : null;
  const cs = JSON.parse(r.conferencias).map((c) => ({ ...c, cob: typeof c.cob === 'string' ? JSON.parse(c.cob) : c.cob, ids: typeof c.ids === 'string' ? JSON.parse(c.ids) : c.ids }));
  const feitas = cs.filter((c) => c.estado === 'CONCLUIDA');
  // H-45: cada página começa depois da anterior; a que fecha (fim=1) é seguida por um novo ciclo.
  const encadeia = feitas.slice(1).every((c, i) => feitas[i].cob.fim === 1 ? c.cob.inicio_do_ciclo === 1 && c.cob.ciclo === feitas[i].cob.ciclo + 1 : JSON.stringify(c.cob.desde) === JSON.stringify(feitas[i].cob.ate));
  const iFim = feitas.findIndex((c) => c.cob.fim === 1);
  const ciclo1 = feitas.slice(0, iFim + 1).flatMap((c) => c.ids);
  const todosItens = Array.from({ length: p.itens }, (_, i) => `${p.ids.base_h45.slice(0, 24)}${(i + 1).toString(16).padStart(12, '0')}`);
  const cobertos = todosItens.every((x) => ciclo1.includes(x));
  const h45 = feitas.length >= 3 && feitas[0].cob.universo > 100 && feitas[0].ids.length === 100 && encadeia && iFim >= 1 && iFim < feitas.length - 1 && cobertos && r.h45_ausentes === 0;
  const dias = JSON.parse(r.reconciliacoes_por_dia);
  const porDia = cs.reduce((m, c) => ({ ...m, [c.dia]: (m[c.dia] ?? 0) + 1 }), {});
  const h40 = dias.length >= 2 && dias.every((d) => d.n === 1) && Object.values(porDia).every((n) => n === 1) && r.divergencias_repetidas === 0;
  const h35 = r.ancoras_novas >= 2 && r.ancoras_duplicadas === 0 && r.ancoras_exportadas === r.ancoras_novas;
  const h36 = r.h36_liberada === 1 && r.h36_estado === 'FALHA_DEFINITIVA' && r.h36_erro === 'ANCORA_DIVERGENTE';
  const e3 = r.e3_fora === 1 && r.e3_lixeira === 1;
  return [
    { criterio: 'H-45', nivel, status: st(h45, false), obtido: { paginas: feitas.length, primeira_pagina: feitas[0]?.ids.length ?? 0, universo_inicial: feitas[0]?.cob.universo ?? null, encadeia, fecha_e_recomeca: iFim >= 1 && iFim < feitas.length - 1, itens_cobertos_no_ciclo: cobertos, itens_ausentes: r.h45_ausentes },
      limitacao: lim ?? 'Registros sinteticos sobre arquivos reais de teste (lista privada); a limpeza os tira do rodizio como INDISPONIVEL, auditado.' },
    { criterio: 'H-40', nivel, status: st(h40, false), obtido: { reconciliacoes_por_dia: dias, conferencias_por_dia: porDia, divergencias_repetidas: r.divergencias_repetidas }, limitacao: lim },
    { criterio: 'H-35', nivel, status: st(h35, true), obtido: { ancoras_novas: r.ancoras_novas, duplicadas: r.ancoras_duplicadas, exportadas: r.ancoras_exportadas }, limitacao: lim ?? 'Uma linha por seq na planilha G-7 e evidencia externa.' },
    { criterio: 'H-36', nivel, status: st(h36, true), obtido: { liberada: r.h36_liberada, estado: r.h36_estado, erro: r.h36_erro }, limitacao: lim ?? 'Edicao e restauracao da celula sao evidencia externa (confirmadas pelo responsavel).' },
    p.e3 ? { criterio: 'E-3', nivel, status: st(e3, true), obtido: { fora_do_lugar: r.e3_fora, lixeira: r.e3_lixeira }, limitacao: lim ?? 'Movimento manual e devolucao dos arquivos sao passos externos.' }
      : { criterio: 'E-3', nivel, status: 'NAO_EXECUTADO_SEM_RECURSO', obtido: null, limitacao: 'recursos_google.e3 ausente na config.' },
    { criterio: 'H-38', nivel, status: 'NAO_EXECUTADO_ROTEIRO', obtido: null, limitacao: 'Exige UI real do portal da equipe; sem driver nesta rodada.' },
  ];
}
