// A conta remetente acompanha o protocolo. Para escrever, vale a pessoa
// confirmada; enquanto a identificação está pendente, vale só o remetente.
// Predicado comum à correção e à emissão de bilhete, revalidado no batch.
import {ATOR} from './unidade.mjs';
import {CAMPOS_COLACAO,CAMPOS_DOCUMENTOS_DIPLOMAS} from '../../shared/colacao.mjs';
export const anexoDoAlunoColacaoSql=(alias='d')=>`${alias}.tipo_codigo IN (${Object.keys(CAMPOS_COLACAO).map(t=>"'"+t+"'").join(',')})`;
export const historicoDaEquipeSql=(alias='d')=>`${alias}.tipo_codigo IN (${Object.keys(CAMPOS_DOCUMENTOS_DIPLOMAS).filter(t=>!Object.hasOwn(CAMPOS_COLACAO,t)).map(t=>"'"+t+"'").join(',')})`;
export const podeAlterarColacao=(pedido='$entidade')=>`EXISTS(SELECT 1 FROM sol_solicitacoes titular_col WHERE titular_col.id=${pedido} AND titular_col.tipo_codigo='COL' AND (
 (titular_col.identificacao_estado='PENDENTE' AND titular_col.identidade_id=$conta)
 OR (titular_col.identificacao_estado='CONFIRMADA' AND titular_col.solicitante_pessoa_id=${ATOR} AND ${ATOR} IS NOT NULL)))`;
