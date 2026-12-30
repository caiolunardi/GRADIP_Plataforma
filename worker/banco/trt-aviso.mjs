// Aviso ao aluno (B1, TRT.ALUNO.AVISAR). Separado do Concluir, como no
// gerenciador do legado, mas sem o defeito G6 da v1.0 (o texto "matrícula
// trancada" saía mesmo sem concluir): o aviso de atendimento exige o pedido
// concluído, e o aviso livre leva o texto escrito pela equipe.
import {MARCA,INSTANTE} from './unidade.mjs';
import {instrucoesDeMensagem,responderParaDaMensagem,copiaDaMensagemPor} from './modulos/int.mjs';
import {notificacaoDoPedido} from './modulos/sol.mjs';
import {ehUuid} from './uuid.mjs';
import {pessoaDoEmailAtual} from './pessoas-regras.mjs';

export const MODELOS_AVISO=Object.freeze({ATENDIDO:'AVISO_CONCLUSAO',LIVRE:'AVISO'});
export const LIMITE_AVISO=2000;
const EMAIL=/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
// O remetente da operação é a equipe; o dono do contato é o solicitante.
// A consulta roda no batch, inclusive para pedido antigo com contato livre.
const CONTATO_DO_PEDIDO=`SELECT lower(t.email_contato) AS endereco FROM trt_pedidos AS t JOIN sol_solicitacoes AS s ON s.id=t.solicitacao_id
 WHERE t.solicitacao_id=$entidade AND lower(t.email_contato)<>lower(s.email_envio)
 AND ${pessoaDoEmailAtual('lower(t.email_contato)')}=s.solicitante_pessoa_id`;

export function validarAviso(d){
 if(Object.keys(d).some(k=>!['id','versao','modelo','texto','reenviar'].includes(k)))return{motivo:'CAMPO_INVALIDO'};
 if(!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return{motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(!(d.modelo in MODELOS_AVISO))return{motivo:'CAMPO_INVALIDO',campo:'modelo'};
 if(d.reenviar!==undefined&&typeof d.reenviar!=='boolean')return{motivo:'CAMPO_INVALIDO',campo:'reenviar'};
 if(d.modelo==='LIVRE'){if(typeof d.texto!=='string'||d.texto.trim().length<10)return{motivo:'CAMPO_INVALIDO',campo:'texto'};if(d.texto.length>LIMITE_AVISO)return{motivo:'TEXTO_LONGO_DEMAIS',campo:'texto'};}
 else if(d.texto!==undefined)return{motivo:'CAMPO_INVALIDO',campo:'texto'};
 return null;
}

export const NOME="coalesce((SELECT p.nome FROM pes_pessoas AS p WHERE p.id=(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade)),(SELECT nome_informado FROM sol_solicitacoes WHERE id=$entidade))";
export const PRIMEIRO_NOME=`CASE WHEN instr(trim(${NOME}),' ')>0 THEN substr(trim(${NOME}),1,instr(trim(${NOME}),' ')-1) ELSE trim(${NOME}) END`;
export const ASSINATURA="char(10)||char(10)||'Atenciosamente,'||char(10)||'Equipe do Serviço de Graduação'||char(10)||'Instituto de Psicologia da USP'";
// Texto aprovado pelo responsável em 30/11/2026; a data do pedido (Brasília)
// no lugar do identificador interno, já que o TT não tem protocolo.
export const DATA_DO_PEDIDO="strftime('%d/%m/%Y',(SELECT recebido_em FROM sol_solicitacoes WHERE id=$entidade),'-3 hours')";
export const CORPO_ATENDIDO=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||'Seu pedido de trancamento total de matrícula, enviado em '||${DATA_DO_PEDIDO}||', foi atendido pelo Serviço de Graduação.'||char(10)||'Por favor, confira a situação da sua matrícula no sistema Jupiterweb (https://uspdigital.usp.br/jupiterweb/).'||${ASSINATURA}`;
export const CORPO_LIVRE=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||$texto||${ASSINATURA}`;

// Indeferimento (TRT-R10, decisão de 30/11/2026): o motivo é obrigatório e
// vai ao aluno no mesmo batch da mudança de estado.
export const CORPO_INDEFERIDO=`'Olá, '||${PRIMEIRO_NOME}||'.'||char(10)||char(10)||'Seu pedido de trancamento total de matrícula, enviado em '||${DATA_DO_PEDIDO}||', foi indeferido pelo Serviço de Graduação.'||char(10)||char(10)||'Motivo: '||$texto||${ASSINATURA}`;
export function validarIndeferimento(d){
 if(Object.keys(d).some(k=>!['id','versao','motivo'].includes(k)))return{motivo:'CAMPO_INVALIDO'};
 if(!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return{motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(typeof d.motivo!=='string'||d.motivo.trim().length<10)return{motivo:'CAMPO_INVALIDO',campo:'motivo'};
 if(d.motivo.length>LIMITE_AVISO)return{motivo:'TEXTO_LONGO_DEMAIS',campo:'motivo'};
 return null;
}
// "avisar" é opcional no indeferimento (padrão: avisa, como antes) e na
// conclusão (padrão: não avisa, como antes); revisão de UX de 16/12/2026.
export function validarIndeferimentoComAviso(d){
 if(d&&d.avisar!==undefined&&typeof d.avisar!=='boolean')return{motivo:'CAMPO_INVALIDO',campo:'avisar'};
 const {avisar,...resto}=d??{};return validarIndeferimento(resto);
}
const COM_DESTINATARIO=['destinatario','SEM_EMAIL','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND nullif(trim(email_envio),\'\') IS NOT NULL)'];
const DESTINO='SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade';
const responderPara=env=>EMAIL.test(env.RESPONDER_PARA_GRADUACAO??'')?env.RESPONDER_PARA_GRADUACAO.toLowerCase():null;

// Fechamento numa operação (revisão de UX de 16/12/2026, como no gerenciador
// do legado): o aviso de atendimento vai no mesmo batch da conclusão quando a
// equipe marca "Avisar o aluno por e-mail", com a cópia ao contato informado.
export function mensagemDoAtendimento({env}){
 return {
  params:{tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),finalidade:MODELOS_AVISO.ATENDIDO,texto:null,responder:responderPara(env)},
  precondicao:[COM_DESTINATARIO],
  escritas:[
   ...instrucoesDeMensagem({modulo:'trt',finalidade:'TRT.AVISO',destinatario:DESTINO,assunto:"'Trancamento Total de Matrícula'",corpo:CORPO_ATENDIDO}),
   ...responderParaDaMensagem(),
   ...copiaDaMensagemPor(CONTATO_DO_PEDIDO),
   ...notificacaoDoPedido(),
  ],
 };
}

// Mensagem do indeferimento; o pedido de ensaio muda de estado sem e-mail.
export function mensagemDoIndeferimento({dados:d,env}){
 const responder=EMAIL.test(env.RESPONDER_PARA_GRADUACAO??'')?env.RESPONDER_PARA_GRADUACAO.toLowerCase():null;
 return {
  params:{tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),finalidade:'AVISO_REJEICAO',texto:d.motivo.trim(),responder},
  precondicao:[['destinatario','SEM_EMAIL','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND nullif(trim(email_envio),\'\') IS NOT NULL)']],
  escritas:[
   ...instrucoesDeMensagem({modulo:'trt',finalidade:'TRT.AVISO',destinatario:'SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade',
    assunto:"'Trancamento Total de Matrícula'",corpo:CORPO_INDEFERIDO}),
   ...responderParaDaMensagem(),
   ...copiaDaMensagemPor(CONTATO_DO_PEDIDO),
   ...notificacaoDoPedido(),
  ],
 };
}

export function montarAviso({dados:d,env}){
 const finalidade=MODELOS_AVISO[d.modelo];
 const responder=EMAIL.test(env.RESPONDER_PARA_GRADUACAO??'')?env.RESPONDER_PARA_GRADUACAO.toLowerCase():null;
 const params={tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID(),versao:d.versao,finalidade,reenviar:d.reenviar===true?1:0,texto:d.modelo==='LIVRE'?d.texto.trim():null,responder};
 const precondicao=[
  ['pedido_trt','PEDIDO_INEXISTENTE','EXISTS(SELECT 1 FROM trt_pedidos WHERE solicitacao_id=$entidade)'],
  ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND versao=$versao)'],
  ['fora_do_ensaio','AVISO_EM_ENSAIO','EXISTS(SELECT 1 FROM trt_pedidos WHERE solicitacao_id=$entidade AND ensaio=0)'],
  ['destinatario','SEM_EMAIL','EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND nullif(trim(email_envio),\'\') IS NOT NULL)'],
  ...(d.modelo==='ATENDIDO'?[['pedido_concluido','PEDIDO_NAO_CONCLUIDO',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND estado_codigo='CONCLUIDO')"]]:[]),
  ['sem_aviso_recente','AVISO_RECENTE',`NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade IN ('AVISO','AVISO_CONCLUSAO') AND criada_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-2 minutes'))`],
  ['reenvio_confirmado','AVISO_JA_ENVIADO','($reenviar=1 OR NOT EXISTS(SELECT 1 FROM sol_notificacoes WHERE solicitacao_id=$entidade AND finalidade=$finalidade))'],
 ];
 const escritas=[
  ...instrucoesDeMensagem({modulo:'trt',finalidade:'TRT.AVISO',destinatario:'SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade',
   assunto:"'Trancamento Total de Matrícula'",corpo:d.modelo==='LIVRE'?CORPO_LIVRE:CORPO_ATENDIDO}),
  ...responderParaDaMensagem(),
  ...copiaDaMensagemPor(CONTATO_DO_PEDIDO),
  ...notificacaoDoPedido(),
 ];
 return {params,precondicao,escritas,detalheSucesso:"json_object('finalidade',$finalidade,'reenvio',$reenviar)"};
}

// Estado do aviso para o detalhe da equipe: última mensagem e seu resultado.
export const avisosEquipeTrt=`'avisos',json((SELECT json_group_array(json_object('finalidade',n.finalidade,'criado_em',n.criada_em,'estado',t.estado)) FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.solicitacao_id=s.id AND n.finalidade IN ('AVISO','AVISO_CONCLUSAO','AVISO_REJEICAO') ORDER BY n.criada_em))`;
