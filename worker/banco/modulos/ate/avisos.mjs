// E-mails e filas (Chamados, etapa 1B; AVI-R11, AUD-A01-02, seção 13.6).
// O aviso à equipe diz a uma pessoa que há um pedido com ela. A ligação entre
// a mensagem, o pedido e a pessoa fica em ate_avisos, na mesma gravação que
// cria a mensagem. Quem escreve esses avisos chega com a etapa 2; aqui está o
// que impede o aviso de sair depois que o pedido mudou de mãos, e o que mostra
// na Central quando os e-mails pararam ou não saíram.
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {PESSOA_DA_CONTA} from '../../ate-regras.mjs';
import {mestreDaConta} from '../../portal-politica.mjs';
import {VIRADA_EM_VIGOR,responsavelDe,podeAtender,cargoNoServico,abertoAEquipe,servicoDoPedido} from './alcance.mjs';

const GMAIL="'GMAIL.MENSAGEM.ENVIAR'",NA_FILA="('PENDENTE','FALHA_REPROCESSAVEL')";
const antes=quanto=>`strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-${quanto}')`;

// ---- O pedido mudou de mãos (AVI-R11) ----
// Tarefas dos avisos que ainda não saíram e deixaram de fazer sentido com as
// movimentações desta execução. A tarefa que o adaptador já reservou fica de
// fora: ela sai e é registrada como enviada (AT-14B).
export const AVISOS_DE_QUEM_PERDEU=`SELECT t.id FROM ate_movimentos AS m JOIN ate_avisos AS av ON av.origem=m.origem AND av.origem_id=m.origem_id AND av.servico_codigo=m.servico_codigo AND av.pessoa_id IS NOT m.para_pessoa_id JOIN int_mensagens AS g ON g.id=av.mensagem_id JOIN int_tarefas AS t ON t.id=g.tarefa_id WHERE m.execucao_id=$exec AND t.estado IN ${NA_FILA}`;
// Segunda defesa, no lote que reserva: antes de entregar a tarefa ao adaptador,
// confere de novo se a pessoa ainda responde pelo pedido e ainda pode atender.
// Pega o que não passou por uma movimentação, como a perda de acesso de hoje,
// que só a rotina do dia registra.
export const avisosSemAlcance=tarefas=>`SELECT t.id FROM int_tarefas AS t JOIN int_mensagens AS g ON g.tarefa_id=t.id JOIN ate_avisos AS av ON av.mensagem_id=g.id JOIN ate_vw_servico_setor AS v ON v.servico_codigo=av.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=av.servico_codigo WHERE t.id IN (${tarefas}) AND t.estado IN ${NA_FILA} AND ${VIRADA_EM_VIGOR} AND NOT (${responsavelDe('av.origem','av.origem_id','av.servico_codigo')} IS av.pessoa_id AND coalesce(${podeAtender('av.pessoa_id','v.unidade_id','sv.menu_id',cargoNoServico('av.pessoa_id','v.unidade_id','sv.menu_id',INSTANTE),'sv.codigo')},0))`;

// ---- E-mail parado (AUD-A01-02) ----
// Na fila e disponível há tempo demais, ou reservado por um adaptador que não
// voltou. É um sinal sobre a fila inteira: não diz de qual pedido se trata.
const PARADO_ANTES=antes('30 minutes');
const parados=estado=>`SELECT min(tk.${estado}) AS desde FROM int_tarefas AS tk WHERE tk.tipo_codigo=${GMAIL}`;
export const PARADO_DESDE=`(SELECT min(px.desde) FROM (${parados('disponivel_em')} AND tk.estado IN ${NA_FILA} AND tk.disponivel_em<=${PARADO_ANTES} UNION ALL ${parados('reservada_ate')} AND tk.estado='EM_EXECUCAO' AND tk.reservada_ate<=${PARADO_ANTES}) AS px)`;
// Entra na marca que a tela confere de dois em dois minutos: o aviso aparece e
// some sem ninguém recarregar a página.
export const MARCA_DO_ENVIO=`(CASE WHEN ${PARADO_DESDE} IS NULL THEN '0' ELSE '1' END)`;
// Uma divergência por e-mail, na conferência diária do banco.
export const EMAIL_PARADO_HA_UM_DIA=`SELECT id AS ref,modulo_codigo AS modulo FROM int_tarefas WHERE tipo_codigo=${GMAIL} AND estado IN ${NA_FILA} AND disponivel_em<${antes('1 day')}`;

// ---- O que não chegou a quem pediu ----
// Por serviço, só do que a pessoa atende ou chefia: o último aviso do pedido
// falhou ou ficou sem confirmação (em Diplomas, também o documento que não foi
// gerado); e concluídos há até 30 dias, no portal e fora
// do ensaio, sem aviso (as mesmas regras do resumo de cada gerenciador).
const COM_PROBLEMA="m.modulo_codigo IN (SELECT codigo FROM sis_modulos) AND m.estado IN ('FALHOU','ENVIO_INCERTO')";
const AVISO="('AVISO','AVISO_CONCLUSAO','AVISO_REJEICAO')";
const FALHOU_SOL=`SELECT DISTINCT 'SOL' AS origem,s.id AS origem_id,${servicoDoPedido('s')} AS servico,s.recebido_em AS recebido_em,s.estado_codigo AS estado,'FALHA' AS caso FROM int_mensagens AS m JOIN sol_notificacoes AS n ON n.mensagem_id=m.id AND n.finalidade IN ${AVISO} JOIN sol_solicitacoes AS s ON s.id=n.solicitacao_id WHERE ${COM_PROBLEMA} AND n.criada_em=(SELECT max(y.criada_em) FROM sol_notificacoes AS y WHERE y.solicitacao_id=n.solicitacao_id AND y.finalidade IN ${AVISO})`;
const FALHOU_DIP=`SELECT DISTINCT 'DIP',p.id,'DIP',p.criado_em,'EM_ANDAMENTO','FALHA' FROM int_mensagens AS m JOIN dip_comunicacoes AS c ON c.mensagem_id=m.id JOIN dip_processos AS p ON p.id=c.processo_id WHERE ${COM_PROBLEMA} AND c.id=(SELECT max(y.id) FROM dip_comunicacoes AS y WHERE y.processo_id=c.processo_id AND y.finalidade=c.finalidade)`;
const FALHOU_DOCUMENTO="SELECT 'DIP',p.id,'DIP',p.criado_em,'EM_ANDAMENTO','FALHA' FROM int_tarefas AS t JOIN dip_processo_documentos AS l ON l.documento_id=t.entidade_id JOIN dip_processos AS p ON p.id=l.processo_id WHERE t.modulo_codigo='dip' AND t.entidade_tabela='doc_documentos' AND t.estado='FALHA_DEFINITIVA'";
const FALHOU_CHA=`SELECT DISTINCT 'CHA',c.id,c.assunto_codigo,c.recebido_em,c.situacao,'FALHA' FROM int_mensagens AS m JOIN cha_notificacoes AS n ON n.mensagem_id=m.id JOIN cha_chamados AS c ON c.id=n.chamado_id WHERE ${COM_PROBLEMA} AND n.criada_em=(SELECT max(y.criada_em) FROM cha_notificacoes AS y WHERE y.chamado_id=n.chamado_id)`;
const ENSAIO=[['TRT','trt_pedidos'],['TRP','trp_pedidos'],['EXC','exc_pedidos'],['HAB','hab_pedidos']].map(([s,t])=>`WHEN '${s}' THEN (SELECT e.ensaio FROM ${t} AS e WHERE e.solicitacao_id=s.id)`).join(' ');
const SEM_AVISO=`SELECT 'SOL',s.id,s.tipo_codigo,s.recebido_em,s.estado_codigo,'SEM_AVISO' FROM sol_solicitacoes AS s WHERE s.tipo_codigo IN ('TRT','TRP','EXC','HAB') AND s.estado_codigo='CONCLUIDO' AND s.origem='PORTAL' AND s.estado_alterado_em>=${antes('30 days')} AND coalesce(CASE s.tipo_codigo ${ENSAIO} END,0)=0 AND NOT EXISTS(SELECT 1 FROM sol_notificacoes AS n WHERE n.solicitacao_id=s.id AND n.finalidade='AVISO_CONCLUSAO')`;
const SEM_RETIRADA="SELECT 'SOL',s.id,'BUSP',s.recebido_em,s.estado_codigo,'SEM_AVISO' FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id WHERE s.tipo_codigo='BUSP' AND s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NULL";
// O mestre recebe, além do que atende ou chefia, só quantos e-mails do portal
// não saíram nos últimos sete dias, sem dizer de quem (seção 13.6).
export const MESTRE_OLHANDO=`(${mestreDaConta} AND EXISTS(SELECT 1 FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec AND al.pessoa_id=${PESSOA_DA_CONTA}))`;
export const LER_ENVIOS=`SELECT json_object('envios',json_object('parado_desde',${PARADO_DESDE},
 'servicos',json((SELECT json_group_array(json_object('servico',g.servico,'falhas',g.falhas,'falhas_estado',g.falhas_estado,'sem_aviso',g.sem_aviso)) FROM (SELECT z.servico AS servico,count(DISTINCT CASE WHEN z.caso='FALHA' THEN z.origem_id END) AS falhas,max(CASE WHEN z.caso='FALHA' THEN z.estado END) AS falhas_estado,sum(z.caso='SEM_AVISO') AS sem_aviso FROM (${[FALHOU_SOL,FALHOU_DIP,FALHOU_DOCUMENTO,SEM_AVISO,`SELECT * FROM (${[SEM_RETIRADA,FALHOU_CHA].join(' UNION ALL ')})`].join(' UNION ALL ')}) AS z JOIN ate_alcances_em_curso AS al ON al.execucao_id=$exec AND al.servico_codigo=z.servico WHERE al.autoridade='CHEFIA' OR (al.autoridade IN ('RESPONSAVEL','EQUIPE') AND (${responsavelDe('z.origem','z.origem_id','z.servico')}=al.pessoa_id OR ${abertoAEquipe('z.servico','al.unidade_id','z.recebido_em')})) GROUP BY z.servico ORDER BY z.servico) AS g)),
 'portal',CASE WHEN ${MESTRE_OLHANDO} THEN (SELECT count(*) FROM int_mensagens AS m WHERE ${COM_PROBLEMA} AND m.criada_em>=${antes('7 days')}) END)) AS dados WHERE ${MARCA}`;
