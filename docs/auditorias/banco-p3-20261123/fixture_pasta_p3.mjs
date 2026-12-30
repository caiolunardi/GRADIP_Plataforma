// Fixture sintetica H-31; nenhum ID Google real e versionado.
import { randomUUID } from 'node:crypto';
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const q=s=>`'${String(s).replaceAll("'","''")}'`;
const agora="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
export function novoPlano(pai) {
 if(typeof pai!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(pai))throw Error('ID_DA_PASTA_DE_TESTE_INVALIDO');
 const ids={raiz:randomUUID(),pasta:randomUUID(),tarefa:randomUUID(),evento:randomUUID()};
 return {revisao:SHA,pai,ids,nome:'GRADIP - Ensaio P3 - '+ids.tarefa.slice(0,8)};
}
export function validar(p){
 if(!p||p.revisao!==SHA||!/^[A-Za-z0-9_-]{10,200}$/.test(p.pai??'')||!p.ids||!['raiz','pasta','tarefa','evento'].every(k=>UUID.test(p.ids[k]??''))||new Set(Object.values(p.ids)).size!==4||p.nome!=='GRADIP - Ensaio P3 - '+p.ids.tarefa.slice(0,8))throw Error('PLANO_DE_TAREFA_DIVERGENTE');
 return p;
}
export function gerar(p){
 validar(p);const {ids,nome,pai}=p;
 const raiz=`(SELECT id FROM doc_pastas WHERE drive_pasta_id=${q(pai)})`;
 const seq=`(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.evento)})`;
 return `-- Fixture sintetica H-31. ID operacional privado: nao versionar este SQL gerado.
SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(pai)} AND (finalidade<>'RAIZ' OR estado<>'NO_DRIVE' OR pessoa_id IS NOT NULL)) THEN 1 ELSE json_extract('RAIZ_DE_TESTE_DIVERGENTE','$') END;
INSERT INTO doc_pastas(id,finalidade,nome,drive_pasta_id,estado,criada_em) SELECT ${q(ids.raiz)},'RAIZ','Raiz do ensaio P3',${q(pai)},'NO_DRIVE',${agora} WHERE NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=${q(pai)});
INSERT INTO doc_pastas(id,finalidade,pasta_superior_id,nome,estado,criada_em) VALUES(${q(ids.pasta)},'PROVISORIA_PEDIDO',${raiz},${q(nome)},'AGUARDANDO_CRIACAO',${agora});
INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,payload_json,disponivel_em,criada_em) VALUES(${q(ids.tarefa)},'DRIVE.PASTA.CRIAR','doc','doc_pastas',${q(ids.pasta)},${q('p3-h31-pasta-'+ids.tarefa)},'PENDENTE',json_object('pasta_superior_drive_id',${q(pai)},'nome',${q(nome)}),${agora},${agora});
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${q(ids.evento)},${agora},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','int_tarefas',${q(ids.tarefa)},json_object('motivo','Carga sintetica H-31 para primeiro ciclo real do adaptador','arquivo','fixture_pasta_p3.mjs','versao',1));
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) SELECT ${seq},'doc_pastas',${q(ids.raiz)},'drive_pasta_id','INCLUSAO',NULL,1 WHERE EXISTS(SELECT 1 FROM doc_pastas WHERE id=${q(ids.raiz)});
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_pastas',${q(ids.pasta)},'nome','INCLUSAO',NULL,1);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_pastas',${q(ids.pasta)},'estado','INCLUSAO','AGUARDANDO_CRIACAO',0);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'int_tarefas',${q(ids.tarefa)},'estado','INCLUSAO','PENDENTE',0);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'int_tarefas',${q(ids.tarefa)},'payload_json','INCLUSAO',NULL,1);
`;
}
export function consultaEstado(p){
 validar(p);const {ids,pai,nome}=p;
 return `SELECT
 (SELECT count(*) FROM doc_pastas WHERE drive_pasta_id=${q(pai)}) raiz,
 (SELECT count(*) FROM doc_pastas WHERE drive_pasta_id=${q(pai)} AND finalidade='RAIZ' AND estado='NO_DRIVE' AND pessoa_id IS NULL) raiz_correta,
 (SELECT count(*) FROM doc_pastas WHERE id=${q(ids.pasta)}) pasta,
 (SELECT count(*) FROM doc_pastas WHERE id=${q(ids.pasta)} AND finalidade='PROVISORIA_PEDIDO' AND nome=${q(nome)} AND pasta_superior_id=(SELECT id FROM doc_pastas WHERE drive_pasta_id=${q(pai)})) pasta_correta,
 (SELECT count(*) FROM int_tarefas WHERE id=${q(ids.tarefa)}) tarefa,
 (SELECT count(*) FROM int_tarefas WHERE id=${q(ids.tarefa)} AND tipo_codigo='DRIVE.PASTA.CRIAR' AND modulo_codigo='doc' AND entidade_tabela='doc_pastas' AND entidade_id=${q(ids.pasta)} AND chave_deduplicacao=${q('p3-h31-pasta-'+ids.tarefa)} AND json_extract(payload_json,'$.pasta_superior_drive_id')=${q(pai)} AND json_extract(payload_json,'$.nome')=${q(nome)}) tarefa_correta,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(ids.evento)} AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND resultado='SUCESSO' AND canal='MANUTENCAO') evento,
 (SELECT count(*) FROM aud_alteracoes WHERE evento_seq=(SELECT seq FROM aud_eventos WHERE execucao_id=${q(ids.evento)})) alteracoes,
 (SELECT estado FROM int_tarefas WHERE id=${q(ids.tarefa)}) tarefa_estado,
 (SELECT estado FROM doc_pastas WHERE id=${q(ids.pasta)}) pasta_estado`;
}
export function avaliarEstado(r){
 const nums=['raiz','raiz_correta','pasta','pasta_correta','tarefa','tarefa_correta','evento','alteracoes'];
 if(!r||nums.some(k=>!Number.isSafeInteger(r[k])||r[k]<0))throw Error('ESTADO_REMOTO_INVALIDO');
 if(r.raiz>1||r.raiz!==r.raiz_correta)throw Error('RAIZ_DE_TESTE_DIVERGENTE');
 if(['pasta','pasta_correta','tarefa','tarefa_correta','evento','alteracoes'].every(k=>r[k]===0)&&r.tarefa_estado===null&&r.pasta_estado===null)return 'VAZIO';
 if(r.raiz===1&&r.pasta===1&&r.pasta_correta===1&&r.tarefa===1&&r.tarefa_correta===1&&r.evento===1&&[4,5].includes(r.alteracoes)&&['PENDENTE','EM_EXECUCAO','CONCLUIDA','FALHA_REPROCESSAVEL','FALHA_DEFINITIVA','CANCELADA'].includes(r.tarefa_estado)&&['AGUARDANDO_CRIACAO','NO_DRIVE','INDISPONIVEL'].includes(r.pasta_estado))return 'CONCLUIDA';
 throw Error('FIXTURE_PREEXISTENTE_OU_ESTADO_DIVERGENTE');
}

export function consultaFecho(p){
 validar(p);
 return `SELECT t.estado tarefa_estado,p.estado pasta_estado,t.tentativas,
  (t.reservada_por IS NULL AND t.reservada_ate IS NULL AND t.reserva_id IS NULL) reserva_encerrada,
  (t.concluida_em IS NOT NULL AND t.erro_codigo IS NULL) conclusao_registrada,
  (p.drive_pasta_id IS NOT NULL AND p.drive_pasta_id=json_extract(t.resultado_json,'$.drive_pasta_id')) retorno_drive_confere,
  (SELECT count(*) FROM int_tentativas WHERE tarefa_id=t.id) tentativas_registradas,
  (SELECT count(*) FROM int_tentativas WHERE tarefa_id=t.id AND cliente_codigo='ADAPTADOR_WORKSPACE' AND resultado='SUCESSO' AND terminada_em IS NOT NULL) tentativas_sucesso,
  (SELECT count(*) FROM int_tentativas WHERE tarefa_id=t.id AND terminada_em IS NULL) tentativas_abertas,
  (SELECT count(*) FROM aud_eventos WHERE entidade_tabela='int_tarefas' AND entidade_id=t.id AND operacao_codigo='INT.TAREFA.CONCLUIR' AND canal='ADAPTADOR' AND resultado='SUCESSO') eventos_conclusao
 FROM int_tarefas t JOIN doc_pastas p ON p.id=t.entidade_id
 WHERE t.id=${q(p.ids.tarefa)} AND p.id=${q(p.ids.pasta)}`;
}
export function avaliarFecho(r){
 const nums=['tentativas','reserva_encerrada','conclusao_registrada','retorno_drive_confere','tentativas_registradas','tentativas_sucesso','tentativas_abertas','eventos_conclusao'];
 if(!r||nums.some(k=>!Number.isSafeInteger(r[k])||r[k]<0)||!['PENDENTE','EM_EXECUCAO','CONCLUIDA','FALHA_REPROCESSAVEL','FALHA_DEFINITIVA','CANCELADA'].includes(r.tarefa_estado)||!['AGUARDANDO_CRIACAO','NO_DRIVE','INDISPONIVEL'].includes(r.pasta_estado))throw Error('FECHO_REMOTO_INVALIDO');
 return r.tarefa_estado==='CONCLUIDA'&&r.pasta_estado==='NO_DRIVE'&&r.tentativas>=1&&r.tentativas===r.tentativas_registradas&&r.tentativas_sucesso===1&&r.tentativas_abertas===0&&r.eventos_conclusao===1&&r.reserva_encerrada===1&&r.conclusao_registrada===1&&r.retorno_drive_confere===1?'OK':'DIVERGENTE';
}
