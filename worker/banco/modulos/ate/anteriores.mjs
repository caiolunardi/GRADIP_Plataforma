// Módulo ate (Atendimento), etapa 1B dos chamados: "Pedidos anteriores"
// (HIS-R01 a HIS-R14) e processos de diploma (DPL-R03 a DPL-R11).
//
// Nada recebe responsável por dedução. A chefia escolhe os pedidos, a pessoa e
// a finalidade, vê a prévia e confirma. A prévia devolve cada pedido com a
// versão dele e a da fila: é o resumo que a confirmação confere, um por um, no
// instante da gravação. Mudou qualquer um, nada é gravado.
//
// Nenhuma escrita daqui toca o pedido: situação, datas, decisão, autor,
// mensagens, anexos e versão continuam os mesmos (HIS-R06, DPL-R07).
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {aindaVale,emVigor,responsavelPrevistoSql} from '../../ate-regras.mjs';
import {limitesPeriodoTrt,validarPeriodoTrt} from '../../../../shared/trt-filtros.mjs';
import {alteracao} from '../aud.mjs';
import {chamados1bLigada} from './alcance.mjs';
import {FILAS_LIGADAS,VERSOES_LIDAS,PEDIDOS_EXISTEM,PEDIDOS,todosOsPedidos,todosNaFila,anteriorSql,mover,recebeEmTodos} from './movimentos.mjs';
import {LIMITE_DO_LOTE,UM_SETOR,SETOR_DOS_PEDIDOS,LOTE_GRAVADO,doLote,registrarLote,servicosDe,pedidoValido,RECEBE} from './filas.mjs';
import {SERVICOS,POR_PAGINA,ALCANCADOS,NA_EXECUCAO,ITEM_DA_FILA,VE_O_SETOR,COLUNAS,COMBINA,linhaDoPedido,etapaDe,soAsChaves,buscaValida,paginaValida,paramsDaBusca,paramsDoPeriodo,periodoValido} from './painel.mjs';
import {MODULO,invalido,exige,primeiro,lista,nomeDe,siglaDe,parse,juntar} from './pecas.mjs';

export {MODULO};
export const operacoes=[];
const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',ligada:chamados1bLigada,entidadeId:()=>null,autoridade:'EQUIPE',...def});
export const DIAS_DE_CONSULTA=30,LIMITE_DE_CONSULTA=366;

// ---- A seleção da chefia ----
const COLACAO=/^20\d{2}[12]$/,ETAPAS=['DADOS_PESSOAIS','HISTORICO_ESCOLAR','COLACAO_ENCERRAMENTO'];
const SITUACOES={PEDIDOS:['ABERTOS','CONCLUIDOS'],DIPLOMAS:['ANDAMENTO','EXPEDIDOS','TODOS']};
const CHAVES={PEDIDOS:['aba','servico','situacao','origem','de','ate','termo'],DIPLOMAS:['aba','colacao','situacao','etapa','termo']};
export function filtroValido(f){
 if(!CHAVES[f?.aba])return invalido('aba');
 return soAsChaves(f,CHAVES[f.aba])??exige(SITUACOES[f.aba].includes(f.situacao),'situacao')??(f.aba==='PEDIDOS'
  ?exige(f.servico!==undefined&&f.servico!=='DIP','servico')??exige(f.origem===undefined||['PORTAL','PLANILHA'].includes(f.origem),'origem')??periodoValido(f.de,f.ate)
  :exige(typeof f.colacao==='string'&&COLACAO.test(f.colacao),'colacao')??exige(f.etapa===undefined||ETAPAS.includes(f.etapa),'etapa'))??buscaValida(f.aba==='PEDIDOS'?f:{termo:f.termo});
}
const servicoDoFiltro=f=>f.aba==='DIPLOMAS'?'DIP':f.servico;
const paramsDoFiltro=(f,pagina)=>({...paramsDaBusca({servico:servicoDoFiltro(f),termo:f.termo,pagina}),...paramsDoPeriodo(f.de,f.ate),veio_de:f.origem==='PLANILHA'?1:f.origem==='PORTAL'?0:null,colacao:f.colacao??null,etapa:f.etapa??null});
const DA_LINHA='coalesce(i.versao,0) AS versao,i.desde_em AS desde_em,i.responsavel_pessoa_id AS responsavel,f.estado_codigo AS estado_codigo';
const ANTERIOR=anteriorSql('f.origem','f.origem_id','f.servico_codigo');
const SITUACAO={
 ABERTOS:`f.classe='ABERTA' AND f.situacao<>'CONCLUIDO' AND ${ANTERIOR}`,CONCLUIDOS:"f.situacao='CONCLUIDO'",
 ANDAMENTO:"f.classe='ABERTA'",EXPEDIDOS:"f.classe='ENCERRADA' AND f.estado_codigo='EXPEDIDO'",TODOS:"f.estado_codigo<>'CANCELADO'"};
const CONSULTAS_DE=(y,extra='')=>`FROM ate_consultas AS k WHERE k.origem=${y}.origem AND k.origem_id=${y}.origem_id AND k.servico_codigo=${y}.servico_codigo AND ${aindaVale('k',INSTANTE)}${extra}`;
const ATRIBUICAO={SEM:'i.responsavel_pessoa_id IS NULL',COM:'i.responsavel_pessoa_id IS NOT NULL',CONSULTA:`EXISTS(SELECT 1 ${CONSULTAS_DE('f')})`,TODOS:'1'};
const doFiltro=(f,atribuicao)=>f.aba==='DIPLOMAS'
 ?`SELECT ${COLUNAS},${DA_LINHA} FROM ${ALCANCADOS} JOIN dip_processos AS dp ON dp.colacao_periodo_id=$colacao JOIN ate_vw_fila AS f ON f.origem='DIP' AND f.origem_id=dp.id AND f.servico_codigo='DIP' ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND al.servico_codigo='DIP' AND ${SITUACAO[f.situacao]} AND ($etapa IS NULL OR ${etapaDe('dp.id')}=$etapa) AND ${ATRIBUICAO[atribuicao]} AND ${COMBINA}`
 :`SELECT ${COLUNAS},${DA_LINHA} FROM ${ALCANCADOS} JOIN ate_vw_fila AS f ON f.servico_codigo=al.servico_codigo ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND f.servico_codigo=$servico_filtro AND ${SITUACAO[f.situacao]} AND ($veio_de IS NULL OR f.importado=$veio_de) AND ($de IS NULL OR f.recebido_em>=$de) AND ($ate IS NULL OR f.recebido_em<$ate) AND ${ATRIBUICAO[atribuicao]} AND ${COMBINA}`;
const daLista=()=>`SELECT ${COLUNAS},${DA_LINHA} FROM ${PEDIDOS} AS x CROSS JOIN ate_vw_fila AS f ON f.origem=x.origem AND f.origem_id=x.origem_id AND f.servico_codigo=x.servico_codigo JOIN ${ALCANCADOS} ON al.servico_codigo=f.servico_codigo ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR}`;
// O que fica guardado no lote (HIS-R08): o filtro, e da busca só que foi usada.
const filtroGuardado=f=>f?JSON.stringify({...f,...(f.termo===undefined?{}:{termo:undefined,busca:Boolean(f.termo.trim())})}):null;

// ---- Consultar ----
// Quem decidiu, só quando está registrado; sem registro, a tela diz "Não
// consta" (HIS-R13). Nunca vira responsável (HIS-R01).
const DECIDIU=y=>`CASE ${y}.servico_codigo WHEN 'DIP' THEN NULL WHEN 'BUSP.FINANCEIRO' THEN (SELECT confirmado_por_pessoa_id FROM busp_pedidos WHERE solicitacao_id=${y}.origem_id) WHEN 'SOL.IDENTIFICACAO' THEN (SELECT h.ator_pessoa_id FROM sol_eventos AS h WHERE h.solicitacao_id=${y}.origem_id AND +h.tipo_evento_codigo='IDENTIFICACAO_DECIDIDA' ORDER BY h.id DESC LIMIT 1) ELSE (SELECT h.ator_pessoa_id FROM sol_eventos AS h WHERE h.solicitacao_id=${y}.origem_id AND h.estado_novo_codigo=${y}.estado_codigo AND h.estado_anterior_codigo IS NOT h.estado_novo_codigo ORDER BY h.id DESC LIMIT 1) END`;
const EXTRA=`,'versao_pedido',y.versao_pedido,'decidido_por',CASE WHEN y.situacao='CONCLUIDO' THEN ${nomeDe(DECIDIU('y'))} END,'responsavel',CASE WHEN y.responsavel IS NOT NULL THEN json_object('id',y.responsavel,'nome',${nomeDe('y.responsavel')}) END,
 'etapa',CASE WHEN y.servico_codigo='DIP' THEN (SELECT nome FROM dip_etapas WHERE codigo=${etapaDe('y.origem_id')}) END,'processo_veio_de',CASE WHEN y.servico_codigo='DIP' THEN (SELECT origem FROM dip_processos WHERE id=y.origem_id) END,
 'consultas',${lista(`json_object('id',k.id,'pessoa',${nomeDe('k.pessoa_id')},'fim',k.fim_em)`,`${CONSULTAS_DE('y')} ORDER BY k.fim_em,k.id`)}`;
const RESUMO=[
 // Abertos antes da virada, por formulário, ainda sem ninguém (HIS-R03).
 `SELECT json_object('dias_de_consulta',${DIAS_DE_CONSULTA},'formularios',${lista(`json_object('servico',g.servico,'nome',s.nome,'sigla',${siglaDe('g.setor')},'abertos',g.quantos,'mais_antigo',g.antigo,'recebe',(SELECT json_object('id',p.id,'nome',p.nome) FROM pes_pessoas AS p WHERE p.id=${responsavelPrevistoSql({servico:'g.servico',menu:'s.menu_id',setor:'g.setor',t:INSTANTE})}))`,
  `FROM (SELECT z.servico AS servico,z.setor AS setor,count(*) AS quantos,min(z.recebido_em) AS antigo FROM (SELECT f.servico_codigo AS servico,al.unidade_id AS setor,f.recebido_em AS recebido_em FROM ${ALCANCADOS} JOIN ate_vw_fila AS f ON f.servico_codigo=al.servico_codigo ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND f.servico_codigo<>'DIP' AND ${SITUACAO.ABERTOS} AND ${ATRIBUICAO.SEM}) AS z GROUP BY z.servico,z.setor) AS g JOIN ate_servicos AS s ON s.codigo=g.servico ORDER BY s.ordem`)}) AS dados WHERE ${MARCA}`,
 // Diplomas por colação. Com quem estão os pedidos de colação da turma é só
 // informação: o processo não herda ninguém (DPL-R01, DPL-R04).
 `SELECT json_object('colacoes',${lista(`json_object('colacao',g.colacao,'em_andamento',g.andamento,'expedidos',g.expedidos,'sem_responsavel',g.sem,'pedidos_com',${lista("json_object('nome',q.nome,'pedidos',q.quantos)","FROM (SELECT pq.nome AS nome,count(*) AS quantos FROM col_pedidos AS cq JOIN ate_itens AS iq ON iq.origem='SOL' AND iq.origem_id=cq.solicitacao_id AND iq.servico_codigo='COL' JOIN pes_pessoas AS pq ON pq.id=iq.responsavel_pessoa_id WHERE cq.colacao_periodo_id=g.colacao GROUP BY pq.id ORDER BY 2 DESC,1) AS q")})`,
  `FROM (SELECT dp.colacao_periodo_id AS colacao,sum(dp.diploma_expedido=0) AS andamento,sum(dp.diploma_expedido=1) AS expedidos,sum(i.responsavel_pessoa_id IS NULL AND dp.diploma_expedido=0) AS sem FROM dip_processos AS dp LEFT JOIN ate_itens AS i ON i.origem='DIP' AND i.origem_id=dp.id AND i.servico_codigo='DIP' WHERE dp.cancelado_em IS NULL AND EXISTS(SELECT 1 FROM ${ALCANCADOS} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND al.servico_codigo='DIP') GROUP BY dp.colacao_periodo_id) AS g ORDER BY g.colacao DESC`)},
  'servicos',${lista("json_object('codigo',s.codigo,'nome',s.nome,'setor',al.unidade_id)",`FROM ${ALCANCADOS} JOIN ate_servicos AS s ON s.codigo=al.servico_codigo WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} ORDER BY s.ordem`)}) AS dados WHERE ${MARCA}`];
const daChefia=servicos=>({grupos:[{servicos,modo:'CHEFIA'}],todos:true});
registrar('ATE.ANTERIORES.CONSULTAR',{natureza:'LEITURA',entidade:'ate_itens',
 alcance:d=>d.aba==='RESUMO'?{grupos:[{servicos:SERVICOS,modo:'CHEFIA'}],leitura:true}:{...daChefia([servicoDoFiltro(d)]),leitura:true},
 validar:d=>{if(d?.aba==='RESUMO')return soAsChaves(d,['aba']);const {pagina,atribuicao,...f}=d??{};return exige(paginaValida(pagina),'pagina')??exige(Object.hasOwn(ATRIBUICAO,atribuicao??''),'atribuicao')??filtroValido(f);},
 montar:({dados:d})=>{
  if(d.aba==='RESUMO')return {params:{},escritas:[],precondicao:[FILAS_LIGADAS],leituras:RESUMO};
  const {pagina,atribuicao,...f}=d,de=doFiltro(f,atribuicao),ordem=f.situacao==='CONCLUIDOS'||f.situacao==='EXPEDIDOS'?'encerrado_em DESC,recebido_em DESC,origem_id':'recebido_em,origem_id';
  return {params:paramsDoFiltro(f,pagina),escritas:[],precondicao:[FILAS_LIGADAS],
   detalheSucesso:"json_object('servico',$servico_filtro,'busca',$termo<>'','limite',30)",
   leituras:[`SELECT json_object('pedidos',json((SELECT json_group_array(json(t.linha)) FROM (SELECT ${linhaDoPedido('y',EXTRA)} AS linha FROM (SELECT * FROM (${de}) ORDER BY ${ordem} LIMIT ${POR_PAGINA} OFFSET $offset) AS y) AS t))) AS dados WHERE ${MARCA}`,
    `SELECT json_object('total',(SELECT count(*) FROM (${de}))) AS dados WHERE ${MARCA}`]};
 },resultado:juntar});

// ---- Para quem e para quê ----
export const FINALIDADES=['CUIDAR','CONSULTAR'];
const fimDaConsulta=ate=>limitesPeriodoTrt('',ate).fim;
const destinoValido=d=>primeiro(exige(ehUuid(d.pessoa_id),'pessoa_id'),exige(FINALIDADES.includes(d.finalidade),'finalidade'),
 d.finalidade==='CONSULTAR'?exige(typeof d.consulta_ate==='string'&&d.consulta_ate!==''&&!validarPeriodoTrt('',d.consulta_ate),'consulta_ate'):exige(d.consulta_ate===undefined,'consulta_ate'));
// Consulta termina sozinha, na data; e nenhuma vale por mais de um ano.
const PRAZO=['prazo','DATA_FORA_DO_PRAZO',`$fim>${INSTANTE} AND $fim<=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'+${LIMITE_DE_CONSULTA+1} days')`];
const paramsDoDestino=d=>({pessoa:d.pessoa_id,fim:d.finalidade==='CONSULTAR'?fimDaConsulta(d.consulta_ate):null});
const itensValidos=(itens,extras,origens)=>{
 if(!Array.isArray(itens)||!itens.length)return invalido('itens');
 if(itens.length>LIMITE_DO_LOTE)return {motivo:'LOTE_GRANDE_DEMAIS',campo:'itens'};
 for(const x of itens)if(soAsChaves(x,['origem','id','servico','versao',...extras])||pedidoValido({...x,versao:x?.versao??0})||!SERVICOS.includes(x.servico)||!origens(x))return invalido('itens');
 return new Set(itens.map(x=>`${x.origem}|${x.id}|${x.servico}`)).size===itens.length?null:invalido('itens');
};
const DE_PEDIDO=x=>x.origem==='SOL'&&x.servico!=='DIP',DE_DIPLOMA=com=>x=>(x.origem==='DIP'&&x.servico==='DIP')||(com&&x.origem==='SOL'&&x.servico==='COL');
const comVersoes=itens=>itens.every(x=>Number.isInteger(x.versao)&&Number.isInteger(x.versao_pedido)&&x.versao_pedido>=1);

// ---- Prévia (não grava) ----
// O pedido de colação só vai junto com a marca expressa (DPL-R06), e é o da
// mesma pessoa na mesma colação.
const COLACAO_DOS_PROCESSOS=base=>`SELECT ${COLUNAS},${DA_LINHA} FROM (${base}) AS b JOIN dip_processos AS dp ON dp.id=b.origem_id JOIN col_pedidos AS cp ON cp.colacao_periodo_id=dp.colacao_periodo_id JOIN sol_solicitacoes AS sc ON sc.id=cp.solicitacao_id AND sc.solicitante_pessoa_id=dp.pessoa_id CROSS JOIN ate_vw_fila AS f ON f.origem='SOL' AND f.origem_id=sc.id AND f.servico_codigo='COL' ${ITEM_DA_FILA}`;
const JA_CONSULTA=y=>`EXISTS(SELECT 1 ${CONSULTAS_DE(y,' AND k.pessoa_id=$pessoa')})`;
registrar('ATE.ANTERIORES.PREVER',{natureza:'LEITURA',entidade:'ate_itens',
 alcance:d=>daChefia([...new Set([...(d.filtro?[servicoDoFiltro(d.filtro)]:servicosDe(d.itens)),...(d.com_colacao?['COL']:[])])].sort()),
 validar:d=>soAsChaves(d,['itens','filtro','pessoa_id','finalidade','consulta_ate','com_colacao'])??exige((d.itens===undefined)!==(d.filtro===undefined),'itens')??exige(d.com_colacao===undefined||typeof d.com_colacao==='boolean','com_colacao')??(d.filtro?filtroValido(d.filtro):itensValidos(d.itens,[],x=>DE_PEDIDO(x)||DE_DIPLOMA(false)(x)))??exige(!d.com_colacao||(d.filtro?d.filtro.aba==='DIPLOMAS':d.itens.every(DE_DIPLOMA(false))),'com_colacao')??destinoValido(d),
 montar:({dados:d})=>{
  const base=d.filtro?doFiltro(d.filtro,'TODOS'):daLista(),consulta=d.finalidade==='CONSULTAR';
  // Com os pedidos de colação, cada processo traz até dois: cinquenta por vez.
  const parte=d.com_colacao?LIMITE_DO_LOTE/2:LIMITE_DO_LOTE;
  const servicos=JSON.stringify(d.filtro?[servicoDoFiltro(d.filtro),...(d.com_colacao?['COL']:[])]:[...servicosDe(d.itens),...(d.com_colacao?['COL']:[])]);
  const fora=`CASE WHEN b.responsavel IS NOT NULL THEN 'COM_RESPONSAVEL'${consulta?` WHEN ${JA_CONSULTA('b')} THEN 'JA_CONSULTA'`:''} END`;
  return {params:{itens:d.itens?JSON.stringify(d.itens):null,servicos,...(d.filtro?paramsDoFiltro(d.filtro,0):{}),...paramsDoDestino(d)},escritas:[],
   precondicao:[FILAS_LIGADAS,...(consulta?[PRAZO]:[]),['pessoa_atende','PESSOA_SEM_ACESSO',recebeEmServicos()]],
   leituras:[`SELECT * FROM (WITH base AS MATERIALIZED (${base}),olhados AS MATERIALIZED (SELECT b.*,${fora} AS fora FROM base AS b),cabem AS MATERIALIZED (SELECT * FROM olhados WHERE fora IS NULL ORDER BY recebido_em,origem_id LIMIT ${parte})${d.com_colacao?`,turma AS MATERIALIZED (SELECT b.*,${fora} AS fora FROM (${COLACAO_DOS_PROCESSOS('SELECT * FROM cabem')}) AS b)`:''},
    vai AS MATERIALIZED (SELECT * FROM cabem${d.com_colacao?' UNION ALL SELECT * FROM turma WHERE fora IS NULL':''})
    SELECT json_object('pessoa',json_object('id',$pessoa,'nome',${nomeDe('$pessoa')}),'finalidade','${d.finalidade}','fim',$fim,'quantidade',(SELECT count(*) FROM vai),'total',(SELECT count(*) FROM olhados WHERE fora IS NULL),'parte',${parte},
    'por_servico',${lista("json_object('servico',g.servico,'pedidos',g.quantos,'abertos',g.abertos)","FROM (SELECT servico_codigo AS servico,count(*) AS quantos,sum(situacao<>'CONCLUIDO') AS abertos FROM vai GROUP BY servico_codigo ORDER BY 1) AS g")},
    'itens',${lista("json_object('origem',v.origem,'id',v.origem_id,'servico',v.servico_codigo,'versao',v.versao,'versao_pedido',v.versao_pedido)",'FROM vai AS v')},
    'fora',${lista("json_object('motivo',g.fora,'pedidos',g.quantos)",`FROM (SELECT fora,count(*) AS quantos FROM (SELECT fora FROM olhados WHERE fora IS NOT NULL${d.com_colacao?" UNION ALL SELECT 'COLACAO_'||fora FROM turma WHERE fora IS NOT NULL":''}${d.itens?" UNION ALL SELECT 'NAO_ENCONTRADO' FROM json_each($itens) AS j WHERE NOT EXISTS(SELECT 1 FROM base AS bb WHERE bb.origem_id=json_extract(j.value,'$.id') AND bb.servico_codigo=json_extract(j.value,'$.servico'))":''}) GROUP BY fora) AS g`)}) AS dados) AS previa WHERE ${MARCA}`]};
 },resultado:parse});
function recebeEmServicos(){return recebeEmTodos('$pessoa')[2].replace(`(SELECT DISTINCT servico_codigo FROM ${PEDIDOS})`,'(SELECT value AS servico_codigo FROM json_each($servicos))');}

// ---- Atribuir ----
const PREVIA_VALE=['previa','PREVIA_SUPERADA',todosNaFila('f.versao_pedido=x.versao_pedido')];
const SEM_RESPONSAVEL=['sem_responsavel','PEDIDO_COM_RESPONSAVEL',todosOsPedidos('i.responsavel_pessoa_id IS NULL')];
const SEM_CONSULTA=['sem_consulta','CONSULTA_JA_LIBERADA',`NOT EXISTS(SELECT 1 FROM ${PEDIDOS} AS x WHERE ${JA_CONSULTA('x')})`];
// Cada pedido de colação precisa vir com o processo da mesma pessoa.
const SO_DA_TURMA=['da_turma','PEDIDO_NAO_ENCONTRADO',`NOT EXISTS(SELECT 1 FROM ${PEDIDOS} AS x WHERE x.servico_codigo='COL' AND NOT EXISTS(SELECT 1 FROM col_pedidos AS cp JOIN sol_solicitacoes AS sc ON sc.id=cp.solicitacao_id JOIN dip_processos AS dp ON dp.pessoa_id=sc.solicitante_pessoa_id AND dp.colacao_periodo_id=cp.colacao_periodo_id WHERE cp.solicitacao_id=x.origem_id AND dp.id IN (SELECT xd.origem_id FROM ${PEDIDOS} AS xd WHERE xd.servico_codigo='DIP')))`];
const LIBERAR=`INSERT INTO ate_consultas(id,origem,origem_id,servico_codigo,pessoa_id,inicio_em,fim_em,liberada_por_pessoa_id,lote_id) SELECT x.consulta,x.origem,x.origem_id,x.servico_codigo,$pessoa,${INSTANTE},$fim,${ATOR},$exec FROM ${PEDIDOS} AS x WHERE ${MARCA}`;
const QUANTOS='json_array_length($itens)';
function atribuir({dados:d,lote,extra=[]}){
 const consulta=d.finalidade==='CONSULTAR',itens=d.itens.map(({origem,id,servico,versao,versao_pedido})=>({origem,id,servico,versao,versao_pedido,...(consulta?{consulta:crypto.randomUUID()}:{})}));
 return {params:{itens:JSON.stringify(itens),filtro:filtroGuardado(d.filtro),...paramsDoDestino(d)},
  precondicao:[FILAS_LIGADAS,PEDIDOS_EXISTEM,...extra,SEM_RESPONSAVEL,VERSOES_LIDAS,PREVIA_VALE,UM_SETOR,RECEBE,...(consulta?[PRAZO,SEM_CONSULTA]:[])],
  detalheSucesso:`json_object('pedidos',${QUANTOS},'finalidade','${d.finalidade}','fim',$fim)`,
  escritas:[registrarLote({finalidade:lote,quantidade:QUANTOS,setor:SETOR_DOS_PEDIDOS,filtro:'$filtro'}),...(consulta
   ?[LIBERAR,...mover({tipo:"'CONSULTA_LIBERADA'",para:'i.responsavel_pessoa_id',consulta:'x.consulta',lote:'$exec'})]
   :mover({tipo:`CASE WHEN ${anteriorSql('x.origem','x.origem_id','x.servico_codigo')} THEN 'ANTERIOR_ATRIBUIDO' ELSE 'ATRIBUICAO' END`,para:'$pessoa',lote:'$exec'}))],
  leituras:[LOTE_GRAVADO]};
}
const atribuirValido=(d,extras,origens)=>soAsChaves(d,['itens','pessoa_id','finalidade','consulta_ate','filtro',...extras])??itensValidos(d.itens,['versao_pedido'],origens)??exige(comVersoes(d.itens),'itens')??(d.filtro===undefined?null:filtroValido(d.filtro))??destinoValido(d);
registrar('ATE.ANTERIORES.ATRIBUIR',{natureza:'ALTERACAO',entidade:'ate_lotes',alcance:d=>daChefia(servicosDe(d.itens)),
 validar:d=>atribuirValido(d,[],DE_PEDIDO),
 montar:({dados:d})=>atribuir({dados:d,lote:d.finalidade==='CUIDAR'?'ANTERIORES_CUIDAR':'ANTERIORES_CONSULTAR'}),resultado:doLote});
// Processos de diploma, com os pedidos de colação só se a chefia marcar.
registrar('ATE.DIPLOMAS.ATRIBUIR',{natureza:'ALTERACAO',entidade:'ate_lotes',alcance:d=>daChefia(servicosDe(d.itens)),
 validar:d=>exige(d?.com_colacao===undefined||typeof d.com_colacao==='boolean','com_colacao')??atribuirValido(d,['com_colacao'],DE_DIPLOMA(d.com_colacao===true)),
 montar:({dados:d})=>atribuir({dados:d,lote:'DIPLOMAS',extra:[SO_DA_TURMA]}),resultado:doLote});

// ---- Retirar (HIS-R10) ----
// Encerra a responsabilidade ou a consulta; o histórico guarda as duas pontas,
// e o acesso termina na operação seguinte.
const CONSULTA_VALE=['consulta','CONSULTA_ENCERRADA',`NOT EXISTS(SELECT 1 FROM ${PEDIDOS} AS x WHERE NOT EXISTS(SELECT 1 ${CONSULTAS_DE('x',' AND k.id=x.consulta')}))`];
const DA_LISTA=`id IN (SELECT x.consulta FROM ${PEDIDOS} AS x)`,FIM_AGORA=`max(inicio_em,min(fim_em,${INSTANTE}))`;
registrar('ATE.ANTERIORES.RETIRAR',{natureza:'ALTERACAO',entidade:'ate_lotes',alcance:d=>daChefia(servicosDe(d.itens)),
 validar:d=>soAsChaves(d,['itens','o_que'])??exige(['RESPONSAVEL','CONSULTA'].includes(d.o_que),'o_que')??itensValidos(d.itens,d.o_que==='CONSULTA'?['consulta']:[],()=>true)??exige(d.itens.every(x=>Number.isInteger(x.versao)&&(d.o_que==='RESPONSAVEL'||ehUuid(x.consulta))),'itens'),
 montar:({dados:d})=>{const consulta=d.o_que==='CONSULTA';return {params:{itens:JSON.stringify(d.itens)},
  precondicao:[FILAS_LIGADAS,PEDIDOS_EXISTEM,VERSOES_LIDAS,UM_SETOR,consulta?CONSULTA_VALE:['com_responsavel','PEDIDO_SEM_RESPONSAVEL',todosOsPedidos('i.responsavel_pessoa_id IS NOT NULL')]],
  detalheSucesso:`json_object('pedidos',${QUANTOS},'o_que','${d.o_que}')`,
  escritas:[registrarLote({finalidade:'ANTERIORES_RETIRAR',quantidade:QUANTOS,setor:SETOR_DOS_PEDIDOS}),...(consulta
   ?[alteracao({tabela:'ate_consultas',registro:'id',campo:'fim_em',anterior:'fim_em',novo:FIM_AGORA,de:'ate_consultas',condicao:DA_LISTA}),
     `UPDATE ate_consultas SET fim_em=${FIM_AGORA},encerrada_em=${INSTANTE},encerrada_por_pessoa_id=${ATOR},versao=versao+1 WHERE ${DA_LISTA} AND ${MARCA}`,
     ...mover({tipo:"'CONSULTA_ENCERRADA'",para:'i.responsavel_pessoa_id',consulta:'x.consulta',lote:'$exec'})]
   :mover({tipo:"'ANTERIOR_RETIRADO'",para:'NULL',lote:'$exec'}))],
  leituras:[LOTE_GRAVADO]};},resultado:doLote});
