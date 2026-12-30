// O que acontece sem ninguém clicar (Chamados, etapa 2): a volta de "Outra
// área" e as reações do módulo a fatos dos outros.
import {INSTANTE,MARCA,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {primeira} from '../../d1.mjs';
import {alteracao} from '../aud.mjs';
import {diaDe} from '../../ate-prazos.mjs';
import {POSICAO,semDados,parse} from './pecas.mjs';

export const operacoes=[];
// ---- Lembrete de outra área (4.4; PRZ-R09) ----
// Volta no dia do lembrete, ou quando o prazo vence durante a espera. Quem foi
// posto em espera já vencido só volta pelo lembrete: senão voltaria em minutos.
const NA_VEZ=t=>`cha_chamados AS c WHERE c.situacao='AGUARDANDO_AREA' AND (c.lembrete_em<=${diaDe(t)} OR EXISTS(SELECT 1 FROM ate_ciclos AS k WHERE k.origem='CHA' AND k.origem_id=c.id AND k.numero=c.ciclo AND k.prazo_em<${diaDe(t)} AND k.prazo_em>=${diaDe('c.aguardando_desde')}))`;
const DA_VEZ=`id IN (SELECT c.id FROM ${NA_VEZ(INSTANTE)})`;
operacoes.push({codigo:'CHA.ROTINA.LEMBRAR',exige:'SISTEMA',natureza:'ALTERACAO',entidade:'cha_chamados',entidadeId:()=>null,validar:semDados,
 montar:()=>({params:{},escritas:[
  `INSERT INTO cha_eventos(chamado_id,tipo_codigo,situacao_anterior,situacao_nova,assunto_codigo,ciclo,versao,detalhe,autoridade,ocorrido_em,execucao_id,evento_seq) SELECT c.id,'LEMBRETE',c.situacao,'ABERTO',c.assunto_codigo,c.ciclo,c.versao+1,c.area_aguardada,'SISTEMA',${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${NA_VEZ(INSTANTE)} AND ${MARCA}`,
  alteracao({tabela:'cha_chamados',registro:'id',campo:'situacao',anterior:'situacao',novo:"'ABERTO'",de:'cha_chamados',condicao:DA_VEZ}),
  `UPDATE cha_chamados SET versao=versao+1,situacao='ABERTO',situacao_alterada_em=${INSTANTE},aguardando_desde=NULL,area_aguardada=NULL,lembrete_em=NULL WHERE ${DA_VEZ} AND ${MARCA}`,
 ],leituras:[`SELECT json_object('pedidos',count(*)) AS dados FROM cha_eventos AS e WHERE e.evento_seq=${SEQ_DO_EVENTO} AND ${MARCA}`]}),resultado:parse});
export const haLembretes=async(db,agora)=>(await primeira(db,`SELECT ${POSICAO}<>'DESLIGADA' AND EXISTS(SELECT 1 FROM ${NA_VEZ('$agora')}) AS ha`,{agora})).linha?.ha===1;

// ---- Reações ----
// O histórico do pedido diz se o e-mail saiu (AVI, 10.8). Só o fim da conta:
// a falha que ainda vai ser tentada de novo não entra. $entidade é a tarefa.
const DO_EMAIL="cha_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id JOIN int_tarefas AS t ON t.id=m.tarefa_id JOIN cha_chamados AS c ON c.id=n.chamado_id";
export const reacoes=[
 {fato:'int.TAREFA_CONCLUIDA',conflitos:[],instrucoes:()=>[
  `INSERT INTO cha_eventos(chamado_id,tipo_codigo,situacao_anterior,situacao_nova,assunto_codigo,ciclo,versao,detalhe,autoridade,ocorrido_em,execucao_id,evento_seq) SELECT c.id,CASE WHEN t.estado='CONCLUIDA' THEN 'EMAIL_ENVIADO' ELSE 'EMAIL_FALHOU' END,c.situacao,c.situacao,c.assunto_codigo,c.ciclo,c.versao,n.finalidade,'SISTEMA',${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${DO_EMAIL} WHERE t.id=$entidade AND t.estado IN ('CONCLUIDA','FALHA_DEFINITIVA') AND ${MARCA}`]},
 // Dois cadastros da mesma pessoa: os pedidos e as listas de assunto restrito
 // seguem para quem fica. O passado, com autor e data, não muda.
 {fato:'pes.PESSOA_INCORPORADA',conflitos:[],instrucoes:()=>[
  alteracao({tabela:'cha_chamados',registro:'id',campo:'solicitante_pessoa_id',anterior:'solicitante_pessoa_id',novo:'$fica',de:'cha_chamados',condicao:'solicitante_pessoa_id=$entidade'}),
  `UPDATE cha_chamados SET solicitante_pessoa_id=$fica,versao=versao+1 WHERE solicitante_pessoa_id=$entidade AND ${MARCA}`,
  `UPDATE cha_assunto_pessoas SET fim_em=${INSTANTE},retirada_por_pessoa_id=$fica WHERE pessoa_id=$entidade AND fim_em IS NULL AND EXISTS(SELECT 1 FROM cha_assunto_pessoas AS o WHERE o.assunto_codigo=cha_assunto_pessoas.assunto_codigo AND o.pessoa_id=$fica AND o.fim_em IS NULL) AND ${MARCA}`,
  alteracao({tabela:'cha_assunto_pessoas',registro:'id',campo:'pessoa_id',anterior:'pessoa_id',novo:'$fica',de:'cha_assunto_pessoas',condicao:'pessoa_id=$entidade AND fim_em IS NULL'}),
  `UPDATE cha_assunto_pessoas SET pessoa_id=$fica WHERE pessoa_id=$entidade AND fim_em IS NULL AND ${MARCA}`,
 ]},
];
