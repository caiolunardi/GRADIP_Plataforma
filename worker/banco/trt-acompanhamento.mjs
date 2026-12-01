// Leituras do acompanhamento. Não alteram pedidos nem acessos.
import {MARCA,INSTANTE} from './unidade.mjs';
import {podeSolicitarSql} from './trt-modo.mjs';
import {CONTAS_DA_PESSOA} from './pessoas-regras.mjs';

// Pedidos da pessoa, por qualquer das contas de login dela.
const meus=`s.tipo_codigo='TRT' AND s.identidade_id IN ${CONTAS_DA_PESSOA}`;
const propriedades="'id',s.id,'tipo','Trancamento total','protocolo',s.protocolo,'situacao',e.rotulo_publico,'estado',s.estado_codigo,'recebido_em',s.recebido_em,'alterado_em',s.estado_alterado_em,'ensaio',t.ensaio,'motivo_indeferimento',CASE WHEN s.estado_codigo='INDEFERIDO' THEN (SELECT texto FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=1 ORDER BY id DESC LIMIT 1) END";
const origem="FROM sol_solicitacoes AS s JOIN trt_pedidos AS t ON t.solicitacao_id=s.id JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo";
export const pedidoProprio=`($pedido_proprio IS NULL OR EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$pedido_proprio AND tipo_codigo='TRT' AND identidade_id IN ${CONTAS_DA_PESSOA}))`;

export function consultaMeusPedidos(modo){
 const evento=`CASE x.tipo_evento_codigo
  WHEN 'RECEBIDA' THEN 'Pedido recebido'
  WHEN 'ESTADO_ALTERADO' THEN CASE x.estado_novo_codigo WHEN 'CONCLUIDO' THEN 'Atendimento concluído' WHEN 'INDEFERIDO' THEN 'Pedido indeferido' WHEN 'PENDENTE' THEN 'Pedido reaberto' ELSE 'Situação atualizada' END
  WHEN 'IDENTIFICACAO_DECIDIDA' THEN 'Identificação atualizada'
  WHEN 'RECIBO_ENVIADO' THEN 'Confirmação enviada por e-mail'
  WHEN 'AVISO_ENVIADO' THEN 'Aviso enviado por e-mail' END`;
 return `SELECT json_object('atualizado_em',${INSTANTE},'ensaio',${modo==='ENSAIO'?1:0},'pode_solicitar',${podeSolicitarSql(modo)},
  'resumo',json((SELECT json_object('total',count(*),'pendentes',coalesce(sum(s.estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(s.estado_codigo='CONCLUIDO'),0),'indeferidos',coalesce(sum(s.estado_codigo='INDEFERIDO'),0)) FROM sol_solicitacoes AS s WHERE ${meus})),
  'total',(SELECT count(*) ${origem} WHERE ${meus} AND ($estado='' OR s.estado_codigo=$estado)),
  'pedidos',json((SELECT json_group_array(json(pedido)) FROM (SELECT json_object(${propriedades}) AS pedido ${origem} WHERE ${meus} AND ($estado='' OR s.estado_codigo=$estado) ORDER BY s.recebido_em DESC,s.id DESC LIMIT 20 OFFSET $offset))),
  'detalhe',json((SELECT json_object(${propriedades},'eventos',json((SELECT json_group_array(json(evento)) FROM (
   SELECT json_object('ocorrido_em',x.ocorrido_em,'rotulo',${evento}) AS evento FROM
    (SELECT * FROM sol_eventos WHERE solicitacao_id=$pedido_proprio AND tipo_codigo='TRT' AND visivel_titular=1
     AND tipo_evento_codigo IN ('RECEBIDA','ESTADO_ALTERADO','IDENTIFICACAO_DECIDIDA','RECIBO_ENVIADO','AVISO_ENVIADO') ORDER BY id DESC LIMIT 50) AS x ORDER BY x.id ASC))))
   ${origem} WHERE ${meus} AND s.id=$pedido_proprio))) AS dados WHERE ${MARCA}`;
}

export function consultaResumoAtendimento(ensaio){
 return `SELECT (SELECT json_object('ensaio',${ensaio?1:0},'atualizado_em',${INSTANTE},'total',count(*),
  'pendentes',coalesce(sum(estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(estado_codigo='CONCLUIDO'),0),'indeferidos',coalesce(sum(estado_codigo='INDEFERIDO'),0)) AS dados
  FROM sol_solicitacoes WHERE tipo_codigo='TRT') AS dados WHERE ${MARCA}`;
}
