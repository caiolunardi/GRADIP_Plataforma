// Encaminhamento depois de confirmar recebimento/correção/identificação
// (DP-19), em batch próprio. A vinculação manual usa as mesmas escritas.
import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {UUID_SQL} from '../int.mjs';
import {anexoDoAlunoColacaoSql} from '../../col-titularidade.mjs';
import {documentosParaPessoa} from '../doc.mjs';
import {registrarEncaminhamento} from '../sol.mjs';

export const processoDoPedido="(SELECT id FROM dip_processos WHERE solicitacao_id=$entidade AND cancelado_em IS NULL)";
const PESSOA="(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade AND identificacao_estado='CONFIRMADA')";
const ULTIMA='(SELECT versao_conteudo_atual FROM col_pedidos WHERE solicitacao_id=$entidade)';
const elegivel=`EXISTS(SELECT 1 FROM col_pedidos c JOIN sol_solicitacoes s ON s.id=c.solicitacao_id JOIN pes_pessoas p ON p.id=s.solicitante_pessoa_id
 WHERE s.id=$entidade AND s.identificacao_estado='CONFIRMADA' AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND p.numero_usp IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM dip_encaminhamentos e WHERE e.solicitacao_id=s.id AND e.versao=c.versao_conteudo_atual AND e.resultado IN ('ENCAMINHADO','CORRECAO_APLICADA','CORRECAO_RETIDA')))`;
const sucesso="EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=$entidade AND versao="+ULTIMA+" AND execucao_id=$exec AND resultado IN ('ENCAMINHADO','CORRECAO_APLICADA'))";
const divergenciaDaCorrecao="EXISTS(SELECT 1 FROM col_versoes v WHERE v.solicitacao_id=c.solicitacao_id AND v.versao=c.versao_conteudo_atual AND v.divergencia=1 AND EXISTS(SELECT 1 FROM dip_encaminhamentos anterior WHERE anterior.solicitacao_id=v.solicitacao_id AND anterior.versao<v.versao AND anterior.resultado IN ('ENCAMINHADO','CORRECAO_APLICADA')))";
const registro="EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=$entidade AND versao="+ULTIMA+" AND execucao_id=$exec)";
export function encaminharPedido(){return [
 `INSERT INTO dip_processos(id,pessoa_id,colacao_periodo_id,solicitacao_id,ensaio,origem,criado_em,criado_por_pessoa_id,atualizado_em)
 SELECT ${UUID_SQL},s.solicitante_pessoa_id,c.colacao_periodo_id,s.id,c.ensaio,'ENCAMINHAMENTO',${INSTANTE},${ATOR},${INSTANTE}
 FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE s.id=$entidade AND ${elegivel}
 AND NOT EXISTS(SELECT 1 FROM dip_processos p WHERE p.pessoa_id=s.solicitante_pessoa_id AND p.colacao_periodo_id=c.colacao_periodo_id AND p.cancelado_em IS NULL) AND NOT EXISTS(SELECT 1 FROM dip_processos WHERE solicitacao_id=$entidade) AND ${MARCA}`,
 `INSERT INTO dip_encaminhamentos(solicitacao_id,versao,resultado,motivo_codigo,processo_id,origem,ocorrido_em,execucao_id)
 SELECT c.solicitacao_id,c.versao_conteudo_atual,
 CASE WHEN ${processoDoPedido} IS NULL THEN 'BLOQUEADO' WHEN c.conferencia_iniciada_em IS NOT NULL OR ${divergenciaDaCorrecao} THEN 'CORRECAO_RETIDA'
 WHEN EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=c.solicitacao_id AND resultado IN ('ENCAMINHADO','CORRECAO_APLICADA')) THEN 'CORRECAO_APLICADA' ELSE 'ENCAMINHADO' END,
 CASE WHEN ${processoDoPedido} IS NULL THEN 'PROCESSO_DA_PESSOA_JA_EXISTENTE' WHEN c.conferencia_iniciada_em IS NOT NULL THEN 'CONFERENCIA_INICIADA' WHEN ${divergenciaDaCorrecao} THEN 'DIVERGENCIA_APONTADA' END,
 ${processoDoPedido},CASE WHEN (SELECT operacao_codigo FROM aud_eventos WHERE execucao_id=$exec) IN ('DIP.ENCAMINHAMENTO.EXECUTAR','DIP.PEDIDO.VINCULAR') THEN 'ADMINISTRADOR' ELSE 'AUTOMATICO' END,${INSTANTE},$exec
 FROM col_pedidos c WHERE c.solicitacao_id=$entidade AND ${elegivel} AND ${MARCA}`,
 `UPDATE dip_processos SET rg_numero=v.rg_numero,telefone_celular=v.telefone_celular,email_alternativo=v.email_alternativo,por_procuracao=v.por_procuracao,
 procurador_nome=v.procurador_nome,procurador_documento=v.procurador_documento,colacao_antecipada=v.colacao_antecipada,permanecera_matriculado=v.permanecera_matriculado,atualizado_em=${INSTANTE},
 versao=dip_processos.versao+CASE WHEN EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=$entidade AND execucao_id=$exec AND resultado='CORRECAO_APLICADA') THEN 1 ELSE 0 END
 FROM col_versoes v WHERE dip_processos.id=${processoDoPedido} AND v.solicitacao_id=$entidade AND v.versao=${ULTIMA} AND ${sucesso} AND ${MARCA}`,
 `UPDATE dip_habilitacoes SET ativa=0 WHERE processo_id=${processoDoPedido} AND ${sucesso} AND ${MARCA}`,
 `INSERT INTO dip_habilitacoes(processo_id,habilitacao_id,situacao_declarada,ano_conclusao,atualizada_em)
 SELECT ${processoDoPedido},habilitacao_id,situacao_declarada,ano_conclusao,${INSTANTE} FROM col_versao_habilitacoes WHERE solicitacao_id=$entidade AND versao=${ULTIMA} AND ${sucesso} AND ${MARCA}
 ON CONFLICT(processo_id,habilitacao_id) DO UPDATE SET ativa=1,situacao_declarada=excluded.situacao_declarada,ano_conclusao=excluded.ano_conclusao,atualizada_em=excluded.atualizada_em,versao=dip_habilitacoes.versao+1`,
 `UPDATE dip_processo_documentos SET retirado_em=${INSTANTE} WHERE processo_id=${processoDoPedido} AND origem='PEDIDO' AND EXISTS(SELECT 1 FROM doc_documentos d WHERE d.id=dip_processo_documentos.documento_id AND ${anexoDoAlunoColacaoSql()}) AND documento_id NOT IN(SELECT documento_id FROM col_documentos WHERE solicitacao_id=$entidade AND versao=${ULTIMA}) AND ${sucesso} AND ${MARCA}`,
 `INSERT INTO dip_processo_documentos(processo_id,documento_id,origem,vinculado_em,vinculado_por_pessoa_id)
 SELECT ${processoDoPedido},documento_id,'PEDIDO',${INSTANTE},${ATOR} FROM col_documentos WHERE solicitacao_id=$entidade AND versao=${ULTIMA} AND ${sucesso} AND ${MARCA}
 ON CONFLICT(processo_id,documento_id) DO UPDATE SET retirado_em=NULL`,
 ...documentosParaPessoa('$entidade',PESSOA),
 ...registrarEncaminhamento(`CASE WHEN ${processoDoPedido} IS NULL THEN 'BLOQUEADO' ELSE 'ENCAMINHADO' END`,`${registro} AND NOT EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=$entidade AND execucao_id=$exec AND resultado='CORRECAO_RETIDA')`),
 ...registrarEncaminhamento(`'ENCAMINHADO'`,`${registro} AND EXISTS(SELECT 1 FROM dip_encaminhamentos WHERE solicitacao_id=$entidade AND execucao_id=$exec AND resultado='CORRECAO_RETIDA')`,'CORRECAO_RETIDA'),
 ];}
