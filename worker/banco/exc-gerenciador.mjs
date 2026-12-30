// Leituras do gerenciador da Exclusão de disciplinas (B4): fila, linha do
// tempo do pedido, resumo da central de notificações e relatórios. Mesmo
// molde do gerenciador da Abertura de Habilitações (hab-gerenciador.mjs),
// com as disciplinas do pedido. Pendente é só o estado PENDENTE (EXC-R05);
// a fila de pendentes vai do mais antigo ao mais novo (EXC-R08).
import {seloPsiSql} from './selo-psi.mjs';
import {MARCA,INSTANTE} from './unidade.mjs';
import {nivelMenuSql} from './portal-politica.mjs';
import {validarPeriodoTrt,limitesPeriodoTrt} from '../../shared/trt-filtros.mjs';

export const ESTADOS_EXC=['PENDENTE','CONCLUIDO'];
const campos=new Set(['estado','pagina','resumo','termo','recebido_de','recebido_ate']);
export function validarFilaExc(d){
 const extra=Object.keys(d).find(k=>!campos.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if((d.estado!==undefined&&!ESTADOS_EXC.includes(d.estado))||
  !Number.isInteger(d.pagina===undefined?0:d.pagina)||(d.pagina??0)<0||(d.pagina??0)>10000||
  (d.resumo!==undefined&&typeof d.resumo!=='boolean')||
  (d.termo!==undefined&&(typeof d.termo!=='string'||d.termo.length>100||/[\u0000-\u001f\u007f]/.test(d.termo))))return {motivo:'CAMPO_INVALIDO',campo:'filtro'};
 const campo=validarPeriodoTrt(d.recebido_de===undefined?'':d.recebido_de,d.recebido_ate===undefined?'':d.recebido_ate);
 return campo?{motivo:'PERIODO_INVALIDO',campo}:null;
}

const escaparLike=s=>s.replace(/[\\%_]/g,x=>'\\'+x);
export function parametrosFilaExc(d){
 const termo=(d.termo??'').trim().toLowerCase();
 const nome=termo.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
 const limites=limitesPeriodoTrt(d.recebido_de??'',d.recebido_ate??'');
 return {estado:d.estado??'PENDENTE',offset:(d.pagina??0)*50,termo,padrao:'%'+escaparLike(termo)+'%',nome:'%'+escaparLike(nome)+'%',codigo:'%'+escaparLike(termo.toUpperCase().replace(/\s+/g,''))+'%',inicio:limites.inicio,fim:limites.fim};
}

let nomeInformado='lower(s.nome_informado)';
for(const grupo of ['aáàâã','eéê','ií','oóôõ','uú','cç']){
 for(const letra of grupo.slice(1))for(const forma of [letra,letra.toUpperCase()])nomeInformado=`replace(${nomeInformado},'${forma}','${grupo[0]}')`;
}
// Disciplinas do pedido, na ordem do envio, com a decisão de cada uma.
export const disciplinasDoPedido=id=>`json((SELECT json_group_array(json_object('ordem',ordem,'codigo',codigo_no_envio,'nome',nome_no_envio,'turma',turma,'situacao',situacao,'disciplina_id',disciplina_id,
 'decidida_em',decidida_em,'decidida_por',(SELECT nome FROM pes_pessoas WHERE id=decidida_por_pessoa_id),'motivo',motivo,'versao',versao)) FROM (SELECT * FROM exc_itens WHERE solicitacao_id=${id} ORDER BY ordem)))`;
const resumoDisciplinas=id=>`(SELECT group_concat(codigo_no_envio,', ') FROM (SELECT codigo_no_envio FROM exc_itens WHERE solicitacao_id=${id} ORDER BY ordem))`;
const origem='FROM sol_solicitacoes AS s JOIN exc_pedidos AS x ON x.solicitacao_id=s.id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id';
const filtro=`s.tipo_codigo='EXC' AND s.estado_codigo=$estado
 AND ($inicio IS NULL OR s.recebido_em >= $inicio) AND ($fim IS NULL OR s.recebido_em < $fim)
 AND ($termo='' OR coalesce(p.nome_normalizado,${nomeInformado}) LIKE $nome ESCAPE '\\'
 OR coalesce(p.numero_usp,s.numero_usp_informado) LIKE $padrao ESCAPE '\\'
 OR lower(coalesce(s.email_envio,'')) LIKE $padrao ESCAPE '\\'
 OR lower(s.id) LIKE $padrao ESCAPE '\\' OR lower(coalesce(s.protocolo,'')) LIKE $padrao ESCAPE '\\'
 OR EXISTS(SELECT 1 FROM exc_itens AS i WHERE i.solicitacao_id=s.id AND i.codigo_no_envio LIKE $codigo ESCAPE '\\'))`;

export function consultaFilaExc(real){
 return `SELECT json_object('pedidos',json((SELECT json_group_array(json_object('id',id,'protocolo',protocolo,'nome',nome,'numero_usp',numero_usp,'email',email,'recebido_em',recebido_em,'estado',estado_codigo,'versao',versao,'identificacao',identificacao_estado,'selo_psi',selo_psi,
   'disciplinas',disciplinas,'itens',itens,'pendentes',pendentes,'indeferidas',indeferidas,'concluido_em',encerrado_em,'origem_planilha',origem_planilha,'ensaio',ensaio)) FROM
   (SELECT s.id,s.protocolo,coalesce(p.nome,s.nome_informado) AS nome,coalesce(p.numero_usp,s.numero_usp_informado) AS numero_usp,s.email_envio AS email,s.recebido_em,s.estado_codigo,s.versao,s.identificacao_estado,${seloPsiSql('s.solicitante_pessoa_id')} AS selo_psi,${resumoDisciplinas('s.id')} AS disciplinas,
    (SELECT count(*) FROM exc_itens WHERE solicitacao_id=s.id) AS itens,(SELECT count(*) FROM exc_itens WHERE solicitacao_id=s.id AND situacao='PENDENTE') AS pendentes,(SELECT count(*) FROM exc_itens WHERE solicitacao_id=s.id AND situacao='INDEFERIDA') AS indeferidas,
    s.encerrado_em,x.origem_planilha,x.ensaio
    ${origem} WHERE ${filtro} ORDER BY CASE WHEN $estado='PENDENTE' THEN s.recebido_em END ASC,s.encerrado_em DESC,s.recebido_em DESC,s.id LIMIT 50 OFFSET $offset))),
   'editar',${real?nivelMenuSql('gerenciador-exclusao')+'>=2':'1'},'total',(SELECT count(*) ${origem} WHERE ${filtro})) AS dados WHERE ${MARCA}`;
}

const eventos=`x.solicitacao_id=s.id AND x.tipo_codigo='EXC' AND x.tipo_evento_codigo IN ('RECEBIDA','NOTA_ACRESCENTADA','ESTADO_ALTERADO','MIGRADA')`;
// Linha do tempo da equipe: recebimento, cada decisão e correção de
// disciplina (detalhe com o código, sem dado pessoal), conclusão e notas.
export const historicoEquipeExc=`'eventos_total',(SELECT count(*) FROM sol_eventos AS x WHERE ${eventos}),
 'eventos',json((SELECT json_group_array(json(evento)) FROM (SELECT json_object('ocorrido_em',x.ocorrido_em,
  'rotulo',CASE WHEN x.tipo_evento_codigo='RECEBIDA' THEN 'Pedido recebido' WHEN x.tipo_evento_codigo='MIGRADA' THEN 'Pedido trazido da planilha' WHEN x.tipo_evento_codigo='NOTA_ACRESCENTADA' THEN 'Nota da equipe'
   WHEN x.detalhe IS NOT NULL THEN x.detalhe WHEN x.estado_novo_codigo='CONCLUIDO' THEN 'Pedido concluído' ELSE 'Pedido reaberto' END,
  'responsavel',a.nome) AS evento FROM
   (SELECT x.* FROM sol_eventos AS x WHERE ${eventos} ORDER BY x.id DESC LIMIT 100) AS x
   LEFT JOIN pes_pessoas AS a ON a.id=x.ator_pessoa_id ORDER BY x.id ASC)))`;

const AVISOS="('AVISO','AVISO_CONCLUSAO')";
const ultimoAvisoFalhou=`n.finalidade IN ${AVISOS} AND (m.estado IN ('FALHOU','ENVIO_INCERTO') OR tk.estado='FALHA_DEFINITIVA')
  AND n.criada_em=(SELECT max(y.criada_em) FROM sol_notificacoes AS y WHERE y.solicitacao_id=n.solicitacao_id AND y.finalidade IN ${AVISOS})`;
const falhas=`FROM sol_notificacoes AS n JOIN sol_solicitacoes AS x ON x.id=n.solicitacao_id AND x.tipo_codigo='EXC' JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS tk ON tk.id=m.tarefa_id WHERE ${ultimoAvisoFalhou}`;
export function consultaResumoExc(ensaio){
 return `SELECT (SELECT json_object('servico','EXC','ensaio',${ensaio?1:0},'atualizado_em',${INSTANTE},'total',count(*),
  'pendentes',coalesce(sum(s.estado_codigo='PENDENTE'),0),'concluidos',coalesce(sum(s.estado_codigo='CONCLUIDO'),0),
  'pendente_mais_antigo_em',min(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendente_mais_recente_em',max(CASE WHEN s.estado_codigo='PENDENTE' THEN s.recebido_em END),
  'pendentes_sem_identificacao',coalesce(sum(s.estado_codigo='PENDENTE' AND s.identificacao_estado<>'CONFIRMADA'),0),
  'concluidos_sem_aviso',coalesce(sum(s.estado_codigo='CONCLUIDO' AND s.origem='PORTAL' AND coalesce(x.ensaio,0)=0
   AND s.estado_alterado_em>=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-30 days')
   AND NOT EXISTS(SELECT 1 FROM sol_notificacoes AS n WHERE n.solicitacao_id=s.id AND n.finalidade='AVISO_CONCLUSAO')),0),
  'avisos_nao_entregues',(SELECT count(DISTINCT n.solicitacao_id) ${falhas}),
  'avisos_nao_entregues_estado',(SELECT x.estado_codigo ${falhas} ORDER BY n.criada_em LIMIT 1)) AS dados
  FROM sol_solicitacoes AS s LEFT JOIN exc_pedidos AS x ON x.solicitacao_id=s.id WHERE s.tipo_codigo='EXC') AS dados WHERE ${MARCA}`;
}

// Relatórios: pedidos (total, pendentes, concluídos, origem), disciplinas
// por decisão, as disciplinas mais pedidas e pedidos por ano/mês (Brasília).
// Fora do ensaio, os pedidos de ensaio do mestre não entram.
export function consultaRelatorioExc(ensaio){
 const base=`SELECT s.id, s.estado_codigo AS estado, x.origem_planilha AS origem, strftime('%Y', s.recebido_em, '-3 hours') AS ano, strftime('%Y-%m', s.recebido_em, '-3 hours') AS mes
   FROM sol_solicitacoes AS s JOIN exc_pedidos AS x ON x.solicitacao_id=s.id WHERE s.tipo_codigo='EXC'${ensaio?'':' AND x.ensaio=0'}`;
 const itens=`SELECT i.* FROM exc_itens AS i JOIN (${base}) AS b ON b.id=i.solicitacao_id`;
 const grupo=campo=>`json((SELECT json_group_array(json_object('chave',chave,'total',total)) FROM (SELECT coalesce(CAST(${campo} AS TEXT),'Não informado') AS chave,count(*) AS total FROM (${base}) GROUP BY ${campo} ORDER BY ${campo} IS NULL, ${campo} DESC)))`;
 return `SELECT json_object('relatorio',json_object('ensaio',${ensaio?1:0},
   'total',(SELECT count(*) FROM (${base})),
   'pendentes',(SELECT count(*) FROM (${base}) WHERE estado='PENDENTE'),
   'concluidos',(SELECT count(*) FROM (${base}) WHERE estado='CONCLUIDO'),
   'origens',json_object('portal',(SELECT count(*) FROM (${base}) WHERE origem=0),'planilha',(SELECT count(*) FROM (${base}) WHERE origem=1)),
   'disciplinas',json_object('total',(SELECT count(*) FROM (${itens})),'pendentes',(SELECT count(*) FROM (${itens}) WHERE situacao='PENDENTE'),'excluidas',(SELECT count(*) FROM (${itens}) WHERE situacao='EXCLUIDA'),'indeferidas',(SELECT count(*) FROM (${itens}) WHERE situacao='INDEFERIDA')),
   'por_disciplina',json((SELECT json_group_array(json_object('chave',chave,'nome',nome,'total',total)) FROM (SELECT codigo_no_envio AS chave,max(nome_no_envio) AS nome,count(*) AS total FROM (${itens}) GROUP BY codigo_no_envio ORDER BY total DESC,codigo_no_envio LIMIT 30))),
   'por_ano',${grupo('ano')},'por_mes',${grupo('mes')})) AS dados WHERE ${MARCA}`;
}
