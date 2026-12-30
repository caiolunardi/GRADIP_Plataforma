// Leituras do acompanhamento. Não alteram pedidos nem acessos.
import {MARCA,INSTANTE} from './unidade.mjs';
import {podeSolicitarSql} from './trt-modo.mjs';
import {CONTAS_DA_PESSOA} from './pessoas-regras.mjs';
import {VIRADA_EM_VIGOR} from './modulos/ate/alcance.mjs';

// Pedidos da pessoa, por qualquer das contas de login dela: trancamento total
// e abertura de habilitações (B2). Na habilitação, o pedido importado da
// planilha vale pela pessoa, como no formulário (HAB-R03).
const CONTAS_HAB=`(s.identidade_id IN ${CONTAS_DA_PESSOA} OR s.solicitante_pessoa_id=(SELECT pessoa_id FROM ace_identidades WHERE id=$conta))`;
// Exclusão de disciplinas (B4), Trancamento parcial (B5), BUSP (B8) e
// intercambistas (B9): mesmo critério da habilitação.
const meus=`((s.tipo_codigo='TRT' AND s.identidade_id IN ${CONTAS_DA_PESSOA}) OR (s.tipo_codigo IN ('HAB','EXC','TRP','BUSP','MIX') AND ${CONTAS_HAB}) OR (s.tipo_codigo='COL' AND (s.identidade_id=$conta OR (s.identificacao_estado='CONFIRMADA' AND s.solicitante_pessoa_id=(SELECT pessoa_id FROM ace_identidades WHERE id=$conta)))))`;
// Disciplinas da exclusão, com a decisão de cada uma e o motivo das indeferidas (EXC-R12).
const DISCIPLINAS_TRP="json((SELECT json_group_array(json_object('codigo',codigo_no_envio,'nome',nome_no_envio,'situacao',situacao,'motivo',motivo)) FROM (SELECT * FROM trp_itens WHERE solicitacao_id=s.id ORDER BY ordem)))";
const DISCIPLINAS_EXC="json((SELECT json_group_array(json_object('codigo',codigo_no_envio,'nome',nome_no_envio,'turma',turma,'situacao',situacao,'motivo',motivo)) FROM (SELECT * FROM exc_itens WHERE solicitacao_id=s.id ORDER BY ordem)))";
const DISCIPLINAS_MIX="json((SELECT json_group_array(json_object('codigo',codigo_informado,'turma',turma,'situacao',situacao,'motivo',motivo)) FROM (SELECT * FROM mix_itens WHERE solicitacao_id=s.id ORDER BY ordem)))";
const PROGRAMAS="(SELECT group_concat(nome,', ') FROM (SELECT g.nome FROM hab_pedido_programas AS pp JOIN hab_programas AS g ON g.codigo=pp.programa_codigo WHERE pp.solicitacao_id=s.id ORDER BY g.ordem))";
const encaminhamentoCol=campo=>`(SELECT e.${campo} FROM dip_encaminhamentos e WHERE e.solicitacao_id=s.id AND e.versao=c.versao_conteudo_atual ORDER BY e.id DESC LIMIT 1)`;
// Etapa 1B dos chamados: desde quando alguém da equipe responde pelo pedido
// aberto. É a primeira atribuição, sem nome nem transferência: a troca de
// pessoa é assunto interno (ATE-R06). Só com as filas em vigor.
const COM_EQUIPE_DESDE=`CASE WHEN e.classe='ABERTA' AND ${VIRADA_EM_VIGOR} AND EXISTS(SELECT 1 FROM ate_itens AS ai WHERE ai.origem='SOL' AND ai.origem_id=s.id AND ai.responsavel_pessoa_id IS NOT NULL) THEN (SELECT min(am.ocorrido_em) FROM ate_movimentos AS am WHERE am.origem='SOL' AND am.origem_id=s.id AND am.para_pessoa_id IS NOT NULL) END`;
const propriedades=`'id',s.id,'com_equipe_desde',${COM_EQUIPE_DESDE},'servico',s.tipo_codigo,'tipo',CASE s.tipo_codigo WHEN 'COL' THEN 'Colação de grau' WHEN 'HAB' THEN 'Abertura de habilitação' WHEN 'EXC' THEN 'Exclusão de disciplinas' WHEN 'TRP' THEN 'Trancamento parcial de matrícula' WHEN 'BUSP' THEN '2ª via do BUSP' WHEN 'MIX' THEN CASE mx.modalidade WHEN 'EXCLUSAO' THEN 'Exclusão de disciplinas / Course removal' ELSE 'Matrícula em disciplinas / Course enrollment' END ELSE 'Trancamento total' END,'programas',CASE WHEN s.tipo_codigo='HAB' THEN ${PROGRAMAS} END,'disciplinas',CASE WHEN s.tipo_codigo='EXC' THEN ${DISCIPLINAS_EXC} WHEN s.tipo_codigo='TRP' THEN ${DISCIPLINAS_TRP} WHEN s.tipo_codigo='MIX' THEN ${DISCIPLINAS_MIX} END,'protocolo',s.protocolo,'situacao',CASE WHEN s.tipo_codigo='BUSP' AND s.estado_codigo='EMITIDO' AND bp.aviso_retirada_em IS NOT NULL THEN 'Disponível para retirada' ELSE e.rotulo_publico END,'estado',s.estado_codigo,'recebido_em',s.recebido_em,'alterado_em',s.estado_alterado_em,'ensaio',coalesce(t.ensaio,h.ensaio,x.ensaio,r.ensaio,c.ensaio,bp.ensaio,mx.ensaio),'motivo_identificacao',CASE WHEN s.tipo_codigo='COL' AND s.identificacao_estado='REJEITADA' THEN (SELECT motivo FROM sol_decisoes_identificacao WHERE solicitacao_id=s.id AND decisao='REJEITADA' ORDER BY decidida_em DESC LIMIT 1) END,'etapa_colacao',CASE WHEN s.tipo_codigo='COL' THEN (SELECT CASE WHEN p.cancelado_em IS NOT NULL THEN 'Processo cancelado pela equipe' WHEN p.diploma_expedido=1 THEN 'Diploma expedido' ELSE 'Conferência e emissão em andamento' END FROM dip_processos p WHERE p.solicitacao_id=s.id) END,'encaminhamento_colacao',CASE WHEN s.tipo_codigo='COL' THEN ${encaminhamentoCol('resultado')} END,'motivo_encaminhamento_colacao',CASE WHEN s.tipo_codigo='COL' THEN ${encaminhamentoCol('motivo_codigo')} END,'motivo_indeferimento',CASE WHEN s.estado_codigo='INDEFERIDO' THEN (SELECT texto FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=1 ORDER BY id DESC LIMIT 1) END`;
const origem="FROM sol_solicitacoes AS s LEFT JOIN trt_pedidos AS t ON t.solicitacao_id=s.id LEFT JOIN hab_pedidos AS h ON h.solicitacao_id=s.id LEFT JOIN exc_pedidos AS x ON x.solicitacao_id=s.id LEFT JOIN trp_pedidos AS r ON r.solicitacao_id=s.id LEFT JOIN col_pedidos AS c ON c.solicitacao_id=s.id LEFT JOIN busp_pedidos AS bp ON bp.solicitacao_id=s.id LEFT JOIN mix_pedidos AS mx ON mx.solicitacao_id=s.id JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo";
// Em andamento ou concluído, para o aluno (24/12/2026): vale a classe do estado,
// qualquer que seja o serviço. No BUSP, depois do aviso de retirada não há mais
// passo no sistema, então o pedido emitido sai de "em andamento".
const CLASSE="CASE WHEN s.tipo_codigo='BUSP' AND s.estado_codigo='EMITIDO' AND bp.aviso_retirada_em IS NOT NULL THEN 'ENCERRADA' ELSE e.classe END";
const NO_FILTRO=`($estado='' OR s.estado_codigo=$estado OR (s.tipo_codigo='COL' AND $estado='PENDENTE' AND e.classe='ABERTA') OR ($estado IN ('ABERTA','ENCERRADA') AND ${CLASSE}=$estado))`;
export const pedidoProprio=`($pedido_proprio IS NULL OR EXISTS(SELECT 1 FROM sol_solicitacoes AS s WHERE s.id=$pedido_proprio AND ${meus}))`;

export function consultaMeusPedidos(modo){
 const evento=`CASE x.tipo_evento_codigo
  WHEN 'CORRIGIDA' THEN 'Nova versão recebida' WHEN 'CORRECAO_RETIDA' THEN 'Nova versão recebida, mas não aplicada à ficha; aguarda conferência da equipe' WHEN 'ENCAMINHADA' THEN CASE WHEN x.estado_novo_codigo='BLOQUEADO' THEN 'Encaminhamento aguarda conferência da equipe' ELSE 'Encaminhado à conferência de colação' END WHEN 'RECEBIDA' THEN 'Pedido recebido'
  WHEN 'ESTADO_ALTERADO' THEN CASE x.estado_novo_codigo WHEN 'CONCLUIDO' THEN 'Atendimento concluído' WHEN 'INDEFERIDO' THEN 'Pedido indeferido' WHEN 'PENDENTE' THEN 'Pedido reaberto' ELSE 'Situação atualizada' END
  WHEN 'IDENTIFICACAO_DECIDIDA' THEN 'Identificação atualizada'
  WHEN 'RECIBO_ENVIADO' THEN 'Confirmação enviada por e-mail'
  WHEN 'AVISO_ENVIADO' THEN 'Aviso enviado por e-mail' END`;
 return `SELECT json_object('atualizado_em',${INSTANTE},'ensaio',${modo==='ENSAIO'?1:0},'pode_solicitar',${podeSolicitarSql(modo)},
  'resumo',json((SELECT json_object('total',count(*),'pendentes',coalesce(sum(s.estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(s.estado_codigo='CONCLUIDO'),0),'indeferidos',coalesce(sum(s.estado_codigo='INDEFERIDO'),0),'abertos',coalesce(sum(${CLASSE}='ABERTA'),0),'encerrados',coalesce(sum(${CLASSE}='ENCERRADA'),0)) ${origem} WHERE ${meus})),
  'total',(SELECT count(*) ${origem} WHERE ${meus} AND ${NO_FILTRO}),
  'pedidos',json((SELECT json_group_array(json(pedido)) FROM (SELECT json_object(${propriedades}) AS pedido ${origem} WHERE ${meus} AND ${NO_FILTRO} ORDER BY s.recebido_em DESC,s.id DESC LIMIT 20 OFFSET $offset))),
  'detalhe',json((SELECT json_object(${propriedades},'eventos',json((SELECT json_group_array(json(evento)) FROM (
   SELECT json_object('ocorrido_em',x.ocorrido_em,'rotulo',${evento}) AS evento FROM
    (SELECT * FROM sol_eventos WHERE solicitacao_id=$pedido_proprio AND tipo_codigo IN ('TRT','HAB','EXC','TRP','COL','BUSP','MIX') AND visivel_titular=1
     AND tipo_evento_codigo IN ('CORRIGIDA','CORRECAO_RETIDA','ENCAMINHADA','RECEBIDA','ESTADO_ALTERADO','IDENTIFICACAO_DECIDIDA','RECIBO_ENVIADO','AVISO_ENVIADO') ORDER BY id DESC LIMIT 50) AS x ORDER BY x.id ASC))))
   ${origem} WHERE ${meus} AND s.id=$pedido_proprio))) AS dados WHERE ${MARCA}`;
}

// Resumo da equipe: só contagens e instantes, nunca nome ou ficha. Alimenta a
// central de notificações (popup do perfil, menu lateral e Painel).
// - pendentes_sem_identificacao: pendentes que não podem ser concluídos ainda;
// - concluidos_sem_aviso: concluídos no portal nos últimos 30 dias, fora do
//   ensaio, sem o aviso de atendimento ao aluno;
// - avisos_nao_entregues: pedidos cujo último e-mail ao aluno falhou ou ficou
//   sem confirmação; o estado do mais antigo orienta o link da central.
const AVISOS="('AVISO','AVISO_CONCLUSAO','AVISO_REJEICAO')";
const ultimoAvisoFalhou=`n.finalidade IN ${AVISOS} AND (m.estado IN ('FALHOU','ENVIO_INCERTO') OR tk.estado='FALHA_DEFINITIVA')
  AND n.criada_em=(SELECT max(y.criada_em) FROM sol_notificacoes AS y WHERE y.solicitacao_id=n.solicitacao_id AND y.finalidade IN ${AVISOS})`;
const falhas=`FROM sol_notificacoes AS n JOIN sol_solicitacoes AS x ON x.id=n.solicitacao_id AND x.tipo_codigo='TRT' JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS tk ON tk.id=m.tarefa_id WHERE ${ultimoAvisoFalhou}`;
export function consultaResumoAtendimento(ensaio){
 return `SELECT (SELECT json_object('ensaio',${ensaio?1:0},'atualizado_em',${INSTANTE},'total',count(*),
  'pendentes',coalesce(sum(s.estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(s.estado_codigo='CONCLUIDO'),0),'indeferidos',coalesce(sum(s.estado_codigo='INDEFERIDO'),0),
  'pendente_mais_antigo_em',min(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendente_mais_recente_em',max(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendentes_sem_identificacao',coalesce(sum(s.estado_codigo='PENDENTE' AND s.identificacao_estado<>'CONFIRMADA'),0),
  'concluidos_sem_aviso',coalesce(sum(s.estado_codigo='CONCLUIDO' AND s.origem='PORTAL' AND coalesce(t.ensaio,0)=0
   AND s.estado_alterado_em>=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-30 days')
   AND NOT EXISTS(SELECT 1 FROM sol_notificacoes AS n WHERE n.solicitacao_id=s.id AND n.finalidade='AVISO_CONCLUSAO')),0),
  'avisos_nao_entregues',(SELECT count(DISTINCT n.solicitacao_id) ${falhas}),
  'avisos_nao_entregues_estado',(SELECT x.estado_codigo ${falhas} ORDER BY n.criada_em LIMIT 1)) AS dados
  FROM sol_solicitacoes AS s LEFT JOIN trt_pedidos AS t ON t.solicitacao_id=s.id WHERE s.tipo_codigo='TRT') AS dados WHERE ${MARCA}`;
}
