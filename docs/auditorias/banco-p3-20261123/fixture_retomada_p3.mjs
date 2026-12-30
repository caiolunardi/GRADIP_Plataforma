// H-42/H-43: fixture sintetica auditada; nunca publicar plano/SQL/codigo gerados.
import {randomUUID,randomBytes,createHash} from 'node:crypto';
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const PNG_BASE64='iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNkCp7KwMDAxMDAwMDAAAAKjwDuQUzXoAAAAABJRU5ErkJggg==';
export const PNG_BYTES=79;
export const PNG_SHA='eb55a9be5f0aff1b89ad7272100e03c37f65d34b795321dadc4727fd6068b2db';
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
export function novoPlano(pessoa){
 const p={revisao:SHA,pessoa,ids:{evento:randomUUID()},casos:['H42','H43'].map(codigo=>{const documento=randomUUID(),bilhete_teste=randomBytes(32).toString('base64url');return {codigo,documento,bilhete:randomUUID(),evento:randomUUID(),bilhete_teste,token_hash:createHash('sha256').update(bilhete_teste).digest('hex'),nome:'GRADIP - Recuperacao '+codigo+' - '+documento.slice(0,8)+'.png'};})};return validar(p);
}
export function validar(p){
 if(!p||p.revisao!==SHA||!UUID.test(p.pessoa??'')||!UUID.test(p.ids?.evento??'')||!Array.isArray(p.casos)||p.casos.length!==2)throw Error('PLANO_RECUPERACAO_INVALIDO');
 const ids=[p.pessoa,p.ids.evento],hashes=[];
 p.casos.forEach((c,i)=>{if(c.codigo!==['H42','H43'][i]||!['documento','bilhete','evento'].every(k=>UUID.test(c[k]??''))||!/^[-_A-Za-z0-9]{43}$/.test(c.bilhete_teste??'')||c.token_hash!==createHash('sha256').update(c.bilhete_teste).digest('hex')||c.nome!=='GRADIP - Recuperacao '+c.codigo+' - '+c.documento.slice(0,8)+'.png')throw Error('CASO_RECUPERACAO_INVALIDO');ids.push(c.documento,c.bilhete,c.evento);hashes.push(c.token_hash);});
 if(new Set(ids).size!==8||new Set(hashes).size!==2)throw Error('IDS_RECUPERACAO_REPETIDOS');return p;
}
export function gerar(p){
 validar(p);
 const partes=p.casos.map(c=>{
  const seq=`(SELECT seq FROM aud_eventos WHERE execucao_id=${q(c.evento)})`;
  return `INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,armazenamento_temporario_ref,recebido_em) VALUES(${q(c.documento)},'RG',${q(p.pessoa)},'ENVIO_TITULAR',${q(c.nome)},'PNG',79,${q(PNG_SHA)},'AGUARDANDO_TRANSFERENCIA',${q('bilhete:'+c.bilhete)},${now});
INSERT INTO doc_bilhetes(id,documento_id,token_hash,emitido_em,expira_em) VALUES(${q(c.bilhete)},${q(c.documento)},${q(c.token_hash)},${now},strftime('%Y-%m-%dT%H:%M:%fZ','now','+10 minutes'));
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${q(c.evento)},${now},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','doc_documentos',${q(c.documento)},json_object('motivo',${q('Fixture sintetica '+c.codigo+' para falha controlada de resposta; nao e emissao por sessao')},'arquivo','fixture_retomada_p3.mjs','versao',1));
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_documentos',${q(c.documento)},'nome_arquivo','INCLUSAO',NULL,1);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_documentos',${q(c.documento)},'sha256','INCLUSAO',NULL,1);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_documentos',${q(c.documento)},'estado','INCLUSAO','AGUARDANDO_TRANSFERENCIA',0);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES(${seq},'doc_bilhetes',${q(c.bilhete)},'token_hash','INCLUSAO',NULL,1);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) SELECT ${seq},'doc_bilhetes',${q(c.bilhete)},'expira_em','INCLUSAO',expira_em,0 FROM doc_bilhetes WHERE id=${q(c.bilhete)};`;
 });
 const sql=partes.join('\n');if(p.casos.some(c=>sql.includes(c.bilhete_teste)))throw Error('BILHETE_BRUTO_NAO_PODE_IR_AO_SQL');return sql+'\n';
}
export function consultaEstado(p){
 validar(p);const docs=p.casos.map(c=>q(c.documento)).join(','),bils=p.casos.map(c=>q(c.bilhete)).join(','),eventos=p.casos.map(c=>q(c.evento)).join(',');
 const corretos=p.casos.map(c=>`(SELECT count(*) FROM doc_documentos WHERE id=${q(c.documento)} AND pessoa_id=${q(p.pessoa)} AND origem='ENVIO_TITULAR' AND tipo_codigo='RG' AND nome_arquivo=${q(c.nome)} AND formato='PNG' AND tamanho_bytes=79 AND sha256=${q(PNG_SHA)})`).join('+');
 const hashes=p.casos.map(c=>`(SELECT count(*) FROM doc_bilhetes WHERE id=${q(c.bilhete)} AND documento_id=${q(c.documento)} AND token_hash=${q(c.token_hash)} AND unixepoch(expira_em)-unixepoch(emitido_em)=600)`).join('+');
 return `SELECT (SELECT count(*) FROM pes_pessoas WHERE id=${q(p.pessoa)}) pessoa,
 (SELECT count(*) FROM doc_documentos WHERE id IN (${docs})) documentos,${corretos} documentos_corretos,
 (SELECT count(*) FROM doc_bilhetes WHERE id IN (${bils})) bilhetes,${hashes} bilhetes_corretos,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id IN (${eventos}) AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND resultado='SUCESSO' AND canal='MANUTENCAO') eventos,
 (SELECT count(*) FROM aud_alteracoes WHERE evento_seq IN (SELECT seq FROM aud_eventos WHERE execucao_id IN (${eventos}))) alteracoes,
 (SELECT cast(min((julianday(expira_em)-julianday('now'))*86400) AS INTEGER) FROM doc_bilhetes WHERE id IN (${bils})) segundos_restantes`;
}
export function avaliarEstado(r){
 if(!r||r.pessoa!==1)throw Error('PESSOA_FICTICIA_NAO_LOCALIZADA');
 if(['documentos','documentos_corretos','bilhetes','bilhetes_corretos','eventos','alteracoes'].every(k=>r[k]===0))return 'VAZIO';
 if(r.documentos===2&&r.documentos_corretos===2&&r.bilhetes===2&&r.bilhetes_corretos===2&&r.eventos===2&&r.alteracoes===10)return 'CONCLUIDA';
 throw Error('FIXTURE_RECUPERACAO_PARCIAL_OU_DIVERGENTE');
}
export function consultasFecho(p){
 validar(p);return p.casos.map(c=>{
  const d=q(c.documento),b=q(c.bilhete),bil=`FROM doc_bilhetes WHERE id=${b} AND documento_id=${d}`,doc=`FROM doc_documentos WHERE id=${d}`,usa=`FROM aud_eventos WHERE entidade_tabela='doc_bilhetes' AND entidade_id=${b} AND operacao_codigo='DOC.BILHETE.USAR' AND canal='ADAPTADOR'`,conclui=`FROM aud_eventos WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND operacao_codigo='DOC.BILHETE.CONCLUIR' AND canal='ADAPTADOR'`,mudanca=`FROM aud_alteracoes WHERE tabela='doc_documentos' AND registro_id=${d} AND campo='estado' AND valor_anterior='AGUARDANDO_TRANSFERENCIA' AND valor_omitido=0`;
  return `SELECT ${q(c.codigo)} caso,(SELECT estado ${doc}) documento_estado,
 (SELECT count(*) ${doc} AND pessoa_id=${q(p.pessoa)} AND nome_arquivo=${q(c.nome)} AND tipo_codigo='RG' AND origem='ENVIO_TITULAR' AND formato='PNG' AND tamanho_bytes=79 AND sha256=${q(PNG_SHA)}) documento_confere,
 (SELECT count(*) ${doc} AND drive_arquivo_id IS NOT NULL AND transferido_em IS NOT NULL AND armazenamento_temporario_ref IS NULL) drive_registrado,
 (SELECT count(*) ${doc} AND drive_arquivo_id IS NULL AND transferido_em IS NULL) sem_drive,
 (SELECT tentativas ${bil}) tentativas,(SELECT count(*) ${bil} AND usado_em IS NOT NULL AND concluido_em IS NULL AND transferencia_id IS NOT NULL AND transferencia_ate IS NOT NULL) aberta_sem_conclusao,
 (SELECT count(*) ${bil} AND usado_em IS NOT NULL AND concluido_em IS NOT NULL AND concluido_em<expira_em AND concluido_em<transferencia_ate) concluida_no_prazo,
 (SELECT count(*) ${bil} AND expira_em<=${now}) vencido,
 (SELECT count(*) ${usa}) usos,(SELECT count(*) ${usa} AND resultado='SUCESSO') usos_sucesso,
 (SELECT count(*) ${usa} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.concluido')=0) transferencias_abertas,
 (SELECT count(*) ${usa} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.concluido')=1) repeticoes_concluidas,
 (SELECT count(*) ${usa} AND resultado='CONFLITO' AND motivo_codigo='TRANSFERENCIA_EM_CURSO') recusas_em_curso,
 (SELECT count(*) ${usa} AND resultado='CONFLITO' AND motivo_codigo='BILHETE_VENCIDO') recusas_vencido,
 (SELECT count(*) ${conclui}) conclusoes,(SELECT count(*) ${conclui} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.sha256_confere')=1 AND json_extract(detalhe_json,'$.repeticao')=0) conclusoes_hash,
 (SELECT count(*) ${mudanca} AND valor_novo='NO_DRIVE') mudancas_no_drive,
 (SELECT count(*) ${mudanca} AND valor_novo='FALHA_TRANSFERENCIA') mudancas_falha,
 (SELECT count(*) ${mudanca} AND valor_novo='FALHA_TRANSFERENCIA' AND evento_seq IN (SELECT seq FROM aud_eventos WHERE operacao_codigo='DOC.BILHETES.ENCERRAR' AND canal='ROTINA_AGENDADA' AND resultado='SUCESSO')) mudancas_falha_rotina,
 (SELECT count(*) FROM int_divergencias WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND codigo='TRANSFERENCIA_NAO_CONCLUIDA') divergencias_transferencia,
 (SELECT count(*) FROM int_divergencias x WHERE x.entidade_tabela='doc_documentos' AND x.entidade_id=${d} AND x.codigo='TRANSFERENCIA_NAO_CONCLUIDA' AND EXISTS(SELECT 1 FROM aud_eventos e WHERE e.operacao_codigo='INT.RECONCILIACAO.EXECUTAR' AND e.canal='ROTINA_AGENDADA' AND e.resultado='SUCESSO' AND e.ocorrido_em=x.detectada_em)) divergencias_por_rotina,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(c.evento)} AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND canal='MANUTENCAO' AND resultado='SUCESSO') carga_auditada`;
 });
}
export function avaliarFecho(rows){
 if(!Array.isArray(rows)||rows.length!==2||rows[0].caso!=='H42'||rows[1].caso!=='H43')return {H42:'DIVERGENTE',H43:'DIVERGENTE',conferencia_retomada_p3:'DIVERGENTE'};
 if(rows.some(r=>Object.entries(r).some(([k,v])=>!['caso','documento_estado'].includes(k)&&(!Number.isSafeInteger(v)||v<0))||![0,1].includes(r.vencido)))return {H42:'DIVERGENTE',H43:'DIVERGENTE',conferencia_retomada_p3:'DIVERGENTE'};
 const [a,b]=rows,base={documento_confere:1,carga_auditada:1};
 const igual=(r,e)=>Object.entries({...base,...e}).every(([k,v])=>r[k]===v);
 const H42=a.documento_estado==='NO_DRIVE'&&igual(a,{drive_registrado:1,sem_drive:0,tentativas:2,aberta_sem_conclusao:0,concluida_no_prazo:1,usos:4,usos_sucesso:3,transferencias_abertas:2,repeticoes_concluidas:1,recusas_em_curso:1,recusas_vencido:0,conclusoes:1,conclusoes_hash:1,mudancas_no_drive:1,mudancas_falha:0,mudancas_falha_rotina:0,divergencias_transferencia:0,divergencias_por_rotina:0})?'OK':'DIVERGENTE';
 let H43='DIVERGENTE';
 if(igual(b,{drive_registrado:0,sem_drive:1,tentativas:1,aberta_sem_conclusao:1,concluida_no_prazo:0,usos_sucesso:1,transferencias_abertas:1,repeticoes_concluidas:0,recusas_em_curso:0,conclusoes:0,conclusoes_hash:0,mudancas_no_drive:0})){
  if(b.usos===1&&b.recusas_vencido===0&&b.documento_estado==='AGUARDANDO_TRANSFERENCIA'&&b.mudancas_falha===0&&b.mudancas_falha_rotina===0&&b.divergencias_transferencia===0&&b.divergencias_por_rotina===0)H43='AGUARDANDO_RECUSA_PRAZO';
  if(b.usos===2&&b.recusas_vencido===1&&b.vencido===1){
   if(b.documento_estado==='AGUARDANDO_TRANSFERENCIA'&&b.mudancas_falha===0&&b.mudancas_falha_rotina===0&&b.divergencias_transferencia===0&&b.divergencias_por_rotina===0)H43='AGUARDANDO_ROTINA_DIARIA';
   if(b.documento_estado==='FALHA_TRANSFERENCIA'&&b.mudancas_falha===1&&b.mudancas_falha_rotina===1&&b.divergencias_transferencia===1&&b.divergencias_por_rotina===1)H43='OK';
  }
 }
 return {H42,H43,conferencia_retomada_p3:H42==='DIVERGENTE'||H43==='DIVERGENTE'?'DIVERGENTE':H43==='OK'?'OK':H43};
}
