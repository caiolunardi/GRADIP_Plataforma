// Escritor de doc_* compartilhado com os domínios. Os seletores são SQL
// fixo do código; nenhum identificador de pessoa é aceito do navegador.
import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {novoBilhete,resumoDoBilhete} from '../doc.mjs';
export const conferirDocumentos=()=>`UPDATE doc_documentos SET conferido_em=${INSTANTE},conferido_por_pessoa_id=${ATOR},versao=versao+1 WHERE id IN(SELECT value FROM json_each($documentos)) AND ${MARCA}`;
export async function arquivoDaEquipe(a,{pessoa,pasta,nome,substitui=null}){
 const token=novoBilhete();
 return {params:{doc:a.id,d_tipo:a.tipo_codigo,d_formato:a.formato,d_tamanho:a.tamanho_bytes,d_sha:a.sha256,d_nome:nome,d_substitui:substitui,bilhete_id:crypto.randomUUID(),bilhete_hash:await resumoDoBilhete(token)},devolver:{bilhete:token},
  precondicao:[['documento_novo','DOCUMENTO_EXISTENTE','NOT EXISTS(SELECT 1 FROM doc_documentos WHERE id=$doc)'],['formato_do_tipo','FORMATO_NAO_ACEITO_PELO_TIPO','EXISTS(SELECT 1 FROM doc_tipo_formatos WHERE tipo_codigo=$d_tipo AND formato_codigo=$d_formato)']],
  escritas:[`INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,armazenamento_temporario_ref,recebido_em,substitui_documento_id)
   SELECT $doc,$d_tipo,${pessoa},'ENVIO_EQUIPE',$d_nome,$d_formato,$d_tamanho,$d_sha,'AGUARDANDO_TRANSFERENCIA','bilhete:'||$bilhete_id,${INSTANTE},$d_substitui WHERE ${MARCA}`,
   `INSERT INTO doc_bilhetes(id,documento_id,token_hash,emitido_em,expira_em) SELECT $bilhete_id,$doc,$bilhete_hash,${INSTANTE},strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'+10 minutes') WHERE ${MARCA}`]};
}
export function documentoGerado({pessoa,pasta}){return `INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,estado,pasta_id,recebido_em)
 SELECT $doc,$d_tipo,${pessoa},'GERADO',$d_nome,'PDF','AGUARDANDO_TRANSFERENCIA',${pasta},${INSTANTE} WHERE ${MARCA}`;}

export const cancelarGerados=documentos=>`UPDATE doc_documentos SET estado='INDISPONIVEL',versao=versao+1 WHERE id IN(${documentos}) AND origem='GERADO' AND estado='AGUARDANDO_TRANSFERENCIA' AND ${MARCA}`;

// Retoma arquivo já registrado sem criar outra versão nem trocar os bytes.
export async function retomarArquivo(documento){
 const token=novoBilhete();return {params:{bilhete_id:crypto.randomUUID(),bilhete_hash:await resumoDoBilhete(token)},devolver:{bilhete:token},precondicao:[
 ['aguarda_envio','DOCUMENTO_NAO_AGUARDA',`EXISTS(SELECT 1 FROM doc_documentos WHERE id=${documento} AND estado='AGUARDANDO_TRANSFERENCIA' AND origem<>'GERADO')`],
 ['sem_transferencia','TRANSFERENCIA_EM_CURSO',`NOT EXISTS(SELECT 1 FROM doc_bilhetes WHERE documento_id=${documento} AND concluido_em IS NULL AND transferencia_ate>${INSTANTE})`],
 ['limite_de_tentativas','BILHETE_TENTATIVAS_ESGOTADAS',`NOT EXISTS(SELECT 1 FROM doc_bilhetes WHERE documento_id=${documento} AND tentativas>=5)`]],escritas:[
 `UPDATE doc_bilhetes SET token_hash=$bilhete_hash,emitido_em=${INSTANTE},expira_em=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'+10 minutes') WHERE documento_id=${documento} AND concluido_em IS NULL AND ${MARCA}`,
 `INSERT INTO doc_bilhetes(id,documento_id,token_hash,emitido_em,expira_em) SELECT $bilhete_id,${documento},$bilhete_hash,${INSTANTE},strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'+10 minutes') WHERE NOT EXISTS(SELECT 1 FROM doc_bilhetes WHERE documento_id=${documento}) AND ${MARCA}`,
 ]};
}
