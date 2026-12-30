// Aviso ao aluno do Trancamento parcial (B5, TRP-R09), no molde da
// Exclusão de disciplinas: ação separada da decisão. O de resultado
// exige o pedido concluído (todas as disciplinas decididas) e lista cada
// disciplina com a decisão e, nas indeferidas, o motivo. A mensagem livre
// vale a qualquer momento. Saudação e assinatura são as aprovadas para o TT
// em 30/11/2026.
import {INSTANTE} from './unidade.mjs';
import {instrucoesDeMensagem,responderParaDaMensagem} from './modulos/int.mjs';
import {notificacaoDoPedido} from './modulos/sol.mjs';
import {MODELOS_AVISO,validarAviso,PRIMEIRO_NOME,ASSINATURA,DATA_DO_PEDIDO,CORPO_LIVRE} from './trt-aviso.mjs';

export {MODELOS_AVISO,validarAviso};
const EMAIL=/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
export const ASSUNTO_TRP="'Trancamento parcial de matrícula'";

// Uma linha por disciplina, na ordem do pedido: "• PSA0001 - Nome: trancada."
const LINHAS=`(SELECT group_concat(linha,char(10)) FROM (SELECT '• '||codigo_no_envio||' - '||nome_no_envio||': '||
 CASE situacao WHEN 'TRANCADA' THEN 'trancada.' ELSE 'não trancada (indeferida). Motivo: '||motivo END AS linha FROM trp_itens WHERE solicitacao_id=$entidade ORDER BY ordem))`;
const TODAS_TRANCADAS="NOT EXISTS(SELECT 1 FROM trp_itens WHERE solicitacao_id=$entidade AND situacao<>'TRANCADA')";
export const CORPO_RESULTADO_TRP=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||'Seu pedido de trancamento parcial de matrícula, enviado em '||${DATA_DO_PEDIDO}||', foi analisado pelo Serviço de Graduação. Resultado:'||char(10)||char(10)||${LINHAS}||char(10)||char(10)||
 CASE WHEN ${TODAS_TRANCADAS} THEN 'Por favor, confira no seu histórico escolar, no sistema Jupiterweb (https://uspdigital.usp.br/jupiterweb/), as disciplinas em que permanece matriculado(a).' ELSE 'Por favor, confira no seu histórico escolar, no sistema Jupiterweb (https://uspdigital.usp.br/jupiterweb/), as disciplinas em que permanece matriculado(a). Em caso de dúvida sobre o indeferimento, responda a este e-mail.' END||${ASSINATURA}`;

const DESTINO='SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade';
const responderPara=env=>EMAIL.test(env.RESPONDER_PARA_GRADUACAO??'')?env.RESPONDER_PARA_GRADUACAO.toLowerCase():null;
const COM_DESTINATARIO=['destinatario','SEM_EMAIL',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND nullif(trim(email_envio),'') IS NOT NULL)"];

// Aviso com o resultado no mesmo batch das decisões (revisão de UX de
// 16/12/2026), quando a equipe marca "Avisar o aluno por e-mail".
export function mensagemDoResultadoTrp({env}){
 return {
  params:{tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),finalidade:MODELOS_AVISO.ATENDIDO,texto:null,responder:responderPara(env)},
  precondicao:[COM_DESTINATARIO],
  escritas:[...instrucoesDeMensagem({modulo:'trp',finalidade:'TRP.AVISO',destinatario:DESTINO,assunto:ASSUNTO_TRP,corpo:CORPO_RESULTADO_TRP}),...responderParaDaMensagem(),...notificacaoDoPedido()],
 };
}

export function montarAvisoTrp({dados:d,env}){
 const finalidade=MODELOS_AVISO[d.modelo];
 const params={tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),versao:d.versao,finalidade,reenviar:d.reenviar===true?1:0,texto:d.modelo==='LIVRE'?d.texto.trim():null,responder:responderPara(env)};
 const precondicao=[
  ['pedido_exc','PEDIDO_INEXISTENTE','EXISTS(SELECT 1 FROM trp_pedidos WHERE solicitacao_id=$entidade)'],
  ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND versao=$versao)'],
  ['fora_do_ensaio','AVISO_EM_ENSAIO','EXISTS(SELECT 1 FROM trp_pedidos WHERE solicitacao_id=$entidade AND ensaio=0)'],
  COM_DESTINATARIO,
  ...(d.modelo==='ATENDIDO'?[['pedido_concluido','PEDIDO_NAO_CONCLUIDO',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND estado_codigo='CONCLUIDO')"]]:[]),
  ['sem_aviso_recente','AVISO_RECENTE',`NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade IN ('AVISO','AVISO_CONCLUSAO') AND criada_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-2 minutes'))`],
  ['reenvio_confirmado','AVISO_JA_ENVIADO','($reenviar=1 OR NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade=$finalidade))'],
 ];
 const escritas=[
  ...instrucoesDeMensagem({modulo:'trp',finalidade:'TRP.AVISO',destinatario:DESTINO,assunto:ASSUNTO_TRP,corpo:d.modelo==='LIVRE'?CORPO_LIVRE:CORPO_RESULTADO_TRP}),
  ...responderParaDaMensagem(),...notificacaoDoPedido(),
 ];
 return {params,precondicao,escritas,detalheSucesso:"json_object('finalidade',$finalidade,'reenvio',$reenviar)"};
}

export const avisosEquipeTrp=`'avisos',json((SELECT json_group_array(json_object('finalidade',n.finalidade,'criado_em',n.criada_em,'estado',t.estado)) FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.solicitacao_id=s.id AND n.finalidade IN ('AVISO','AVISO_CONCLUSAO') ORDER BY n.criada_em))`;
