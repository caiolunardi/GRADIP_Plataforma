// Aviso ao aluno e indeferimento da Abertura de Habilitações (B2), no molde
// do TT (trt-aviso.mjs). O aviso é ação separada do Concluir e não muda a
// data de conclusão (HAB-R05, HAB-R06); o de atendimento exige o pedido
// concluído. O texto de atendimento segue o do gerenciador do legado ("sua
// habilitação de ... foi aberta conforme solicitado"), com o padrão de
// saudação e assinatura aprovado para o TT em 30/11/2026.
import {INSTANTE} from './unidade.mjs';
import {instrucoesDeMensagem,responderParaDaMensagem} from './modulos/int.mjs';
import {notificacaoDoPedido} from './modulos/sol.mjs';
import {MODELOS_AVISO,validarAviso,validarIndeferimento,PRIMEIRO_NOME,ASSINATURA,DATA_DO_PEDIDO,CORPO_LIVRE} from './trt-aviso.mjs';

export {MODELOS_AVISO,validarAviso,validarIndeferimento};
const EMAIL=/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
export const ASSUNTO_HAB="'Abertura de Habilitação'";

const NOMES=`(SELECT group_concat(nome,' e ') FROM (SELECT g.nome FROM hab_pedido_programas AS pp JOIN hab_programas AS g ON g.codigo=pp.programa_codigo WHERE pp.solicitacao_id=$entidade ORDER BY g.ordem))`;
const QUANTOS='(SELECT count(*) FROM hab_pedido_programas WHERE solicitacao_id=$entidade)';
const ABERTURA=`CASE WHEN ${QUANTOS}=0 THEN 'a habilitação solicitada foi aberta' WHEN ${QUANTOS}=1 THEN 'a habilitação de '||${NOMES}||' foi aberta' ELSE 'as habilitações de '||${NOMES}||' foram abertas' END`;
export const CORPO_ATENDIDO_HAB=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||'Seu pedido de abertura de habilitação, enviado em '||${DATA_DO_PEDIDO}||', foi atendido pelo Serviço de Graduação: '||${ABERTURA}||' conforme solicitado.'||char(10)||'Por favor, confira no sistema Jupiterweb (https://uspdigital.usp.br/jupiterweb/).'||${ASSINATURA}`;
export const CORPO_INDEFERIDO_HAB=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||'Seu pedido de abertura de habilitação'||coalesce(' ('||${NOMES}||')','')||', enviado em '||${DATA_DO_PEDIDO}||', foi indeferido pelo Serviço de Graduação.'||char(10)||char(10)||'Motivo: '||$texto||${ASSINATURA}`;

const DESTINO='SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade';
const responderPara=env=>EMAIL.test(env.RESPONDER_PARA_GRADUACAO??'')?env.RESPONDER_PARA_GRADUACAO.toLowerCase():null;
const COM_DESTINATARIO=['destinatario','SEM_EMAIL',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND nullif(trim(email_envio),'') IS NOT NULL)"];
export const SOMENTE_LEITURA=['pedido_editavel','PEDIDO_SOMENTE_LEITURA',"NOT EXISTS(SELECT 1 FROM hab_pedidos WHERE solicitacao_id=$entidade AND origem_planilha='HISTORICO_2021_2022')"];

export function mensagemDoIndeferimentoHab({dados:d,env}){
 return {
  params:{tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),finalidade:'AVISO_REJEICAO',texto:d.motivo.trim(),responder:responderPara(env)},
  precondicao:[COM_DESTINATARIO],
  escritas:[...instrucoesDeMensagem({modulo:'hab',finalidade:'HAB.AVISO',destinatario:DESTINO,assunto:ASSUNTO_HAB,corpo:CORPO_INDEFERIDO_HAB}),...responderParaDaMensagem(),...notificacaoDoPedido()],
 };
}

// Fechamento do pedido numa operação (revisão de UX de 16/12/2026, como no
// gerenciador do legado: "Concluir solicitação" e "Avisar aluno por e-mail"
// independentes, gravados juntos). O aviso de atendimento vai no mesmo batch
// da conclusão, quando a equipe marca "Avisar o aluno por e-mail".
export function mensagemDoAtendimentoHab({env}){
 return {
  params:{tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),finalidade:MODELOS_AVISO.ATENDIDO,texto:null,responder:responderPara(env)},
  precondicao:[COM_DESTINATARIO],
  escritas:[...instrucoesDeMensagem({modulo:'hab',finalidade:'HAB.AVISO',destinatario:DESTINO,assunto:ASSUNTO_HAB,corpo:CORPO_ATENDIDO_HAB}),...responderParaDaMensagem(),...notificacaoDoPedido()],
 };
}
// "avisar" é opcional no indeferimento (padrão: avisa, como antes) e na
// conclusão (padrão: não avisa, como antes).
export function validarIndeferimentoHab(d){
 if(d&&d.avisar!==undefined&&typeof d.avisar!=='boolean')return{motivo:'CAMPO_INVALIDO',campo:'avisar'};
 const {avisar,...resto}=d??{};return validarIndeferimento(resto);
}

export function montarAvisoHab({dados:d,env}){
 const finalidade=MODELOS_AVISO[d.modelo];
 const params={tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),versao:d.versao,finalidade,reenviar:d.reenviar===true?1:0,texto:d.modelo==='LIVRE'?d.texto.trim():null,responder:responderPara(env)};
 const precondicao=[
  ['pedido_hab','PEDIDO_INEXISTENTE','EXISTS(SELECT 1 FROM hab_pedidos WHERE solicitacao_id=$entidade)'],
  ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND versao=$versao)'],
  ['fora_do_ensaio','AVISO_EM_ENSAIO','EXISTS(SELECT 1 FROM hab_pedidos WHERE solicitacao_id=$entidade AND ensaio=0)'],
  SOMENTE_LEITURA,COM_DESTINATARIO,
  ...(d.modelo==='ATENDIDO'?[['pedido_concluido','PEDIDO_NAO_CONCLUIDO',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND estado_codigo='CONCLUIDO')"]]:[]),
  ['sem_aviso_recente','AVISO_RECENTE',`NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade IN ('AVISO','AVISO_CONCLUSAO') AND criada_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-2 minutes'))`],
  ['reenvio_confirmado','AVISO_JA_ENVIADO','($reenviar=1 OR NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade=$finalidade))'],
 ];
 const escritas=[
  ...instrucoesDeMensagem({modulo:'hab',finalidade:'HAB.AVISO',destinatario:DESTINO,assunto:ASSUNTO_HAB,corpo:d.modelo==='LIVRE'?CORPO_LIVRE:CORPO_ATENDIDO_HAB}),
  ...responderParaDaMensagem(),...notificacaoDoPedido(),
 ];
 return {params,precondicao,escritas,detalheSucesso:"json_object('finalidade',$finalidade,'reenvio',$reenviar)"};
}

export const avisosEquipeHab=`'avisos',json((SELECT json_group_array(json_object('finalidade',n.finalidade,'criado_em',n.criada_em,'estado',t.estado)) FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.solicitacao_id=s.id AND n.finalidade IN ('AVISO','AVISO_CONCLUSAO','AVISO_REJEICAO') ORDER BY n.criada_em))`;
