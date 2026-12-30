// Leituras do gerenciador da Abertura de Habilitações (B2): fila, histórico
// do pedido, resumo da central de notificações e relatórios. Mesmo molde do
// gerenciador do TT (trt-gerenciador.mjs), com os programas pedidos e a
// origem da planilha antiga. Pendente é só o estado PENDENTE (HAB-R11).
import {seloPsiSql} from './selo-psi.mjs';
import {MARCA,INSTANTE} from './unidade.mjs';
import {nivelMenuSql} from './portal-politica.mjs';
import {validarPeriodoTrt,limitesPeriodoTrt} from '../../shared/trt-filtros.mjs';

export const ESTADOS_HAB=['PENDENTE','CONCLUIDO','INDEFERIDO'];
export const PROGRAMAS_HAB=['BACHARELADO','LICENCIATURA'];
const campos=new Set(['estado','pagina','resumo','termo','recebido_de','recebido_ate','programa']);
export function validarFilaHab(d){
 const extra=Object.keys(d).find(k=>!campos.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if((d.estado!==undefined&&!ESTADOS_HAB.includes(d.estado))||
  !Number.isInteger(d.pagina===undefined?0:d.pagina)||(d.pagina??0)<0||(d.pagina??0)>10000||
  (d.resumo!==undefined&&typeof d.resumo!=='boolean')||
  (d.programa!==undefined&&d.programa!==''&&!PROGRAMAS_HAB.includes(d.programa))||
  (d.termo!==undefined&&(typeof d.termo!=='string'||d.termo.length>100||/[\u0000-\u001f\u007f]/.test(d.termo))))return {motivo:'CAMPO_INVALIDO',campo:'filtro'};
 const campo=validarPeriodoTrt(d.recebido_de===undefined?'':d.recebido_de,d.recebido_ate===undefined?'':d.recebido_ate);
 return campo?{motivo:'PERIODO_INVALIDO',campo}:null;
}

const escaparLike=s=>s.replace(/[\\%_]/g,x=>'\\'+x);
export function parametrosFilaHab(d){
 const termo=(d.termo??'').trim().toLowerCase();
 const nome=termo.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
 const limites=limitesPeriodoTrt(d.recebido_de??'',d.recebido_ate??'');
 return {estado:d.estado??'PENDENTE',programa:d.programa??'',offset:(d.pagina??0)*50,termo,padrao:'%'+escaparLike(termo)+'%',nome:'%'+escaparLike(nome)+'%',inicio:limites.inicio,fim:limites.fim};
}

// Nome informado sem acentos (pedidos ainda sem pessoa), como no TT.
let nomeInformado='lower(s.nome_informado)';
for(const grupo of ['aáàâã','eéê','ií','oóôõ','uú','cç']){
 for(const letra of grupo.slice(1))for(const forma of [letra,letra.toUpperCase()])nomeInformado=`replace(${nomeInformado},'${forma}','${grupo[0]}')`;
}
// Programas do pedido, na ordem do formulário (HAB-R04).
export const programasDoPedido=id=>`(SELECT group_concat(nome,', ') FROM (SELECT g.nome FROM hab_pedido_programas AS pp JOIN hab_programas AS g ON g.codigo=pp.programa_codigo WHERE pp.solicitacao_id=${id} ORDER BY g.ordem))`;
export const listaProgramasDoPedido=id=>`json((SELECT json_group_array(json_object('codigo',codigo,'nome',nome)) FROM (SELECT g.codigo,g.nome FROM hab_pedido_programas AS pp JOIN hab_programas AS g ON g.codigo=pp.programa_codigo WHERE pp.solicitacao_id=${id} ORDER BY g.ordem)))`;
const origem='FROM sol_solicitacoes AS s JOIN hab_pedidos AS h ON h.solicitacao_id=s.id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id';
const filtro=`s.tipo_codigo='HAB' AND s.estado_codigo=$estado
 AND ($programa='' OR EXISTS(SELECT 1 FROM hab_pedido_programas AS pp WHERE pp.solicitacao_id=s.id AND pp.programa_codigo=$programa))
 AND ($inicio IS NULL OR s.recebido_em >= $inicio) AND ($fim IS NULL OR s.recebido_em < $fim)
 AND ($termo='' OR coalesce(p.nome_normalizado,${nomeInformado}) LIKE $nome ESCAPE '\\'
 OR coalesce(p.numero_usp,s.numero_usp_informado) LIKE $padrao ESCAPE '\\'
 OR lower(coalesce(s.email_envio,'')) LIKE $padrao ESCAPE '\\'
 OR lower(s.id) LIKE $padrao ESCAPE '\\' OR lower(coalesce(s.protocolo,'')) LIKE $padrao ESCAPE '\\')`;

// O e-mail do pedido vai no cartão da fila, como no gerenciador do legado.
// Pendentes do mais antigo para o mais novo (ordem de atendimento);
// concluídos e indeferidos da decisão mais recente para a mais antiga.
export function consultaFilaHab(real){
 return `SELECT json_object('pedidos',json((SELECT json_group_array(json_object('id',id,'protocolo',protocolo,'nome',nome,'numero_usp',numero_usp,'email',email,'recebido_em',recebido_em,'estado',estado_codigo,'versao',versao,'identificacao',identificacao_estado,'selo_psi',selo_psi,'programas',programas,'concluido_em',encerrado_em,'origem',origem_planilha,'ensaio',ensaio)) FROM
   (SELECT s.id,s.protocolo,coalesce(p.nome,s.nome_informado) AS nome,coalesce(p.numero_usp,s.numero_usp_informado) AS numero_usp,s.email_envio AS email,s.recebido_em,s.estado_codigo,s.versao,s.identificacao_estado,${seloPsiSql('s.solicitante_pessoa_id')} AS selo_psi,${programasDoPedido('s.id')} AS programas,s.encerrado_em,h.origem_planilha,h.ensaio
    ${origem} WHERE ${filtro} ORDER BY CASE WHEN $estado='PENDENTE' THEN s.recebido_em END ASC,s.encerrado_em DESC,s.recebido_em DESC,s.id LIMIT 50 OFFSET $offset))),
   'editar',${real?nivelMenuSql('gerenciador-habilitacoes')+'>=2':'1'},'total',(SELECT count(*) ${origem} WHERE ${filtro})) AS dados WHERE ${MARCA}`;
}

const eventos=`x.solicitacao_id=s.id AND x.tipo_codigo='HAB' AND (x.tipo_evento_codigo IN ('RECEBIDA','NOTA_ACRESCENTADA') OR
 (x.tipo_evento_codigo='ESTADO_ALTERADO' AND x.estado_novo_codigo IN ('PENDENTE','CONCLUIDO','INDEFERIDO')))`;
// Linha do tempo da equipe: cada conclusão, reabertura e indeferimento,
// com quem registrou. A data de conclusão vigente é a última (HAB-R05).
export const historicoEquipeHab=`'eventos_total',(SELECT count(*) FROM sol_eventos AS x WHERE ${eventos}),
 'eventos',json((SELECT json_group_array(json(evento)) FROM (SELECT json_object('ocorrido_em',x.ocorrido_em,
  'rotulo',CASE WHEN x.tipo_evento_codigo='RECEBIDA' THEN 'Pedido recebido' WHEN x.tipo_evento_codigo='NOTA_ACRESCENTADA' THEN 'Nota da equipe' WHEN x.estado_novo_codigo='CONCLUIDO' THEN 'Conclusão registrada' WHEN x.estado_novo_codigo='INDEFERIDO' THEN 'Pedido indeferido' ELSE 'Pedido reaberto' END,
  'detalhe',x.detalhe,'responsavel',a.nome) AS evento FROM
   (SELECT x.* FROM sol_eventos AS x WHERE ${eventos} ORDER BY x.id DESC LIMIT 100) AS x
   LEFT JOIN pes_pessoas AS a ON a.id=x.ator_pessoa_id ORDER BY x.id ASC)))`;

// Resumo da central de notificações e do Painel: só contagens e instantes.
const AVISOS="('AVISO','AVISO_CONCLUSAO','AVISO_REJEICAO')";
const ultimoAvisoFalhou=`n.finalidade IN ${AVISOS} AND (m.estado IN ('FALHOU','ENVIO_INCERTO') OR tk.estado='FALHA_DEFINITIVA')
  AND n.criada_em=(SELECT max(y.criada_em) FROM sol_notificacoes AS y WHERE y.solicitacao_id=n.solicitacao_id AND y.finalidade IN ${AVISOS})`;
const falhas=`FROM sol_notificacoes AS n JOIN sol_solicitacoes AS x ON x.id=n.solicitacao_id AND x.tipo_codigo='HAB' JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS tk ON tk.id=m.tarefa_id WHERE ${ultimoAvisoFalhou}`;
export function consultaResumoHab(ensaio){
 return `SELECT (SELECT json_object('servico','HAB','ensaio',${ensaio?1:0},'atualizado_em',${INSTANTE},'total',count(*),
  'pendentes',coalesce(sum(s.estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(s.estado_codigo='CONCLUIDO'),0),'indeferidos',coalesce(sum(s.estado_codigo='INDEFERIDO'),0),
  'pendente_mais_antigo_em',min(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendente_mais_recente_em',max(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendentes_sem_identificacao',coalesce(sum(s.estado_codigo='PENDENTE' AND s.identificacao_estado<>'CONFIRMADA'),0),
  'concluidos_sem_aviso',coalesce(sum(s.estado_codigo='CONCLUIDO' AND s.origem='PORTAL' AND coalesce(h.ensaio,0)=0
   AND s.estado_alterado_em>=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-30 days')
   AND NOT EXISTS(SELECT 1 FROM sol_notificacoes AS n WHERE n.solicitacao_id=s.id AND n.finalidade='AVISO_CONCLUSAO')),0),
  'avisos_nao_entregues',(SELECT count(DISTINCT n.solicitacao_id) ${falhas}),
  'avisos_nao_entregues_estado',(SELECT x.estado_codigo ${falhas} ORDER BY n.criada_em LIMIT 1)) AS dados
  FROM sol_solicitacoes AS s LEFT JOIN hab_pedidos AS h ON h.solicitacao_id=s.id WHERE s.tipo_codigo='HAB') AS dados WHERE ${MARCA}`;
}

// Relatórios (paridade do gerenciador 2.1): total, por programa (um pedido
// com os dois conta nos dois, então a soma pode passar do total), por ano
// de ingresso e por ano/mês do pedido, com as duas planilhas antigas e o
// portal juntos. Datas em Brasília. Fora do ensaio, os pedidos de ensaio do
// mestre não entram.
export function consultaRelatorioHab(ensaio){
 const ingresso="coalesce(h.ingresso_ano_informado,(SELECT a.ingresso_ano FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=s.solicitante_pessoa_id AND v.tipo_codigo='ALUNO' ORDER BY v.encerrado_em IS NULL DESC LIMIT 1))";
 const base=`SELECT s.id, s.estado_codigo AS estado, h.origem_planilha AS origem, ${ingresso} AS ingresso, strftime('%Y', s.recebido_em, '-3 hours') AS ano, strftime('%Y-%m', s.recebido_em, '-3 hours') AS mes
   FROM sol_solicitacoes AS s JOIN hab_pedidos AS h ON h.solicitacao_id=s.id WHERE s.tipo_codigo='HAB'${ensaio?'':' AND h.ensaio=0'}`;
 const grupo=campo=>`json((SELECT json_group_array(json_object('chave',chave,'total',total)) FROM (SELECT coalesce(CAST(${campo} AS TEXT),'Não informado') AS chave,count(*) AS total FROM (${base}) GROUP BY ${campo} ORDER BY ${campo} IS NULL, ${campo} DESC)))`;
 const porPrograma=`json((SELECT json_group_array(json_object('codigo',codigo,'chave',chave,'total',total)) FROM (
   SELECT g.codigo,g.nome AS chave,count(b.id) AS total FROM hab_programas AS g LEFT JOIN hab_pedido_programas AS pp ON pp.programa_codigo=g.codigo LEFT JOIN (${base}) AS b ON b.id=pp.solicitacao_id GROUP BY g.codigo ORDER BY g.ordem)))`;
 return `SELECT json_object('relatorio',json_object('ensaio',${ensaio?1:0},
   'total',(SELECT count(*) FROM (${base})),
   'pendentes',(SELECT count(*) FROM (${base}) WHERE estado='PENDENTE'),
   'concluidos',(SELECT count(*) FROM (${base}) WHERE estado='CONCLUIDO'),
   'indeferidos',(SELECT count(*) FROM (${base}) WHERE estado='INDEFERIDO'),
   'origens',json_object('portal',(SELECT count(*) FROM (${base}) WHERE origem IS NULL),'planilha_atual',(SELECT count(*) FROM (${base}) WHERE origem='ATUAL'),'planilha_2021_2022',(SELECT count(*) FROM (${base}) WHERE origem='HISTORICO_2021_2022')),
   'por_programa',${porPrograma},'sem_programa',(SELECT count(*) FROM (${base}) AS b WHERE NOT EXISTS(SELECT 1 FROM hab_pedido_programas AS pp WHERE pp.solicitacao_id=b.id)),'por_ingresso',${grupo('ingresso')},'por_ano',${grupo('ano')},'por_mes',${grupo('mes')})) AS dados WHERE ${MARCA}`;
}
