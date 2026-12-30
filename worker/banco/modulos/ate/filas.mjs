// Módulo ate (Atendimento), etapa 1B dos chamados: a virada das filas, com
// quem está cada pedido e por onde ele passou. Continua o módulo de ate.mjs e
// usa a mesma forma: autoridade no lugar de perfil e tudo no batch único.
//
// Além da autoridade da conta, cada operação declara o alcance (alcance): a
// decisão de alcance.mjs sobre os pedidos que ela toca. Sem a chave
// CHAMADOS_1B, as operações recusam com FUNCAO_DESLIGADA; com a chave e sem a
// virada em vigor, com FILAS_DESLIGADAS.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {emVigor,vinculoNoSetor} from '../../ate-regras.mjs';
import {primeira} from '../../d1.mjs';
import {chamados1bLigada,VIRADA_EM_VIGOR,CHAMADOS_LIGADOS,daDecisao,versaoDoItem} from './alcance.mjs';
import {comChefia} from './assuntos.mjs';
import {FILAS_LIGADAS,VERSOES_LIDAS,PEDIDOS_EXISTEM,PEDIDOS,todosOsPedidos,todosNaFila,recebeSql,recebeEmTodos,tipoPeloAto,mover,perdasDeAcesso} from './movimentos.mjs';
import {MODULO,invalido,exige,primeiro,lista,nomeDe,siglaDe,juntar,semDados,parse} from './pecas.mjs';

export {MODULO};
export const operacoes=[];
const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'ALTERACAO',ligada:chamados1bLigada,...def});

// ---- Entrada ----
export const ORIGENS=['SOL','DIP','CHA'];
const SERVICO=/^[A-Z][A-Z._]{1,39}$/;
export const pedidoValido=d=>primeiro(exige(ORIGENS.includes(d?.origem),'origem'),exige(ehUuid(d?.id),'id'),exige(typeof d?.servico==='string'&&SERVICO.test(d.servico),'servico'),exige(Number.isInteger(d?.versao)&&d.versao>=0&&d.versao<=1_000_000,'versao'));
const soAsChaves=(d,chaves)=>{const sobra=Object.keys(d??{}).find(k=>!chaves.includes(k));return sobra?invalido(sobra):null;};
const umPedido=d=>JSON.stringify([{origem:d.origem,id:d.id,servico:d.servico,versao:d.versao}]);
const doPedido=(d,modo,extra={})=>({grupos:[{servicos:[d.servico],objeto:{origem:d.origem,id:'$entidade'},modo}],...extra});
// Repetição (mesma execução): a versão que a primeira vez deixou.
const versaoSeguinte=(_db,id,l,{repetida,p}={})=>repetida?{id,versao:p.versao+1}:parse(_db,id,l);
const ITEM_GRAVADO=`SELECT json_object('id',i.origem_id,'versao',i.versao) AS dados FROM ate_itens AS i WHERE i.origem=$origem AND i.origem_id=$entidade AND i.servico_codigo=$servico AND ${MARCA}`;

// ---------------------------------------------------------------------
// Virada (seção 18.4; G-27): só o mestre
// ---------------------------------------------------------------------
const ABERTOS="(SELECT json_group_object(g.servico_codigo,json_object('fazer',g.fazer,'espera',g.espera)) FROM (SELECT f.servico_codigo AS servico_codigo,sum(f.situacao='FAZER') AS fazer,sum(f.situacao='ESPERA') AS espera FROM ate_vw_fila AS f WHERE f.situacao<>'CONCLUIDO' GROUP BY f.servico_codigo) AS g)";
const VERSAO_DA_VIRADA='coalesce((SELECT max(versao) FROM ate_viradas),0)';
const abertoAgora='EXISTS(SELECT 1 FROM ate_destinos AS dd WHERE dd.unidade_id=v.unidade_id AND dd.servico_codigo=s.codigo AND dd.fim_em IS NULL AND dd.modo_codigo=\'EQUIPE_DO_SETOR\')';
// Serviço pronto: tem setor e alguém para distribuir ou uma equipe com a fila aberta.
const PRONTO=`(v.unidade_id IS NOT NULL AND (${abertoAgora} OR ${comChefia('v.unidade_id')}))`;
const SERVICOS='ate_servicos AS s JOIN ate_vw_servico_setor AS v ON v.servico_codigo=s.codigo';
// Setores que recebem pedido e ficaram sem ninguém para distribuir: o mestre é
// avisado e distribui enquanto não houver chefia (G-21).
export const SETORES_SEM_CHEFIA=`(SELECT json_group_array(g.sigla) FROM (SELECT DISTINCT ${siglaDe('v.unidade_id')} AS sigla FROM ${SERVICOS} WHERE v.unidade_id IS NOT NULL AND NOT ${PRONTO} ORDER BY 1) AS g)`;
registrar('ATE.VIRADA.CONSULTAR',{natureza:'LEITURA',entidade:'ate_viradas',entidadeId:()=>null,autoridade:'MESTRE',validar:semDados,
 montar:()=>({params:{},escritas:[],leituras:[
  `SELECT json_object('agora',${INSTANTE},'ligada',(${VIRADA_EM_VIGOR}),'versao',${VERSAO_DA_VIRADA},'historico',${lista(`json_object('versao',h.versao,'ligada',h.ligada,'quando',h.registrada_em,'autor',${nomeDe('h.autor_pessoa_id')},'contagem',json(h.contagem_json))`,'FROM ate_viradas AS h ORDER BY h.versao DESC LIMIT 20')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('servicos',${lista(`json_object('codigo',s.codigo,'nome',s.nome,'setor',${siglaDe('v.unidade_id')},'pronto',${PRONTO},'aberto_a_equipe',${abertoAgora})`,`FROM ${SERVICOS} ORDER BY s.ordem`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('abertos',${lista("json_object('servico',g.servico_codigo,'fazer',g.fazer,'espera',g.espera,'com_responsavel',g.com,'sem_responsavel',g.sem,'mais_antigo',g.antigo)","FROM (SELECT f.servico_codigo AS servico_codigo,sum(f.situacao='FAZER') AS fazer,sum(f.situacao='ESPERA') AS espera,sum(i.responsavel_pessoa_id IS NOT NULL) AS com,sum(i.responsavel_pessoa_id IS NULL) AS sem,min(f.recebido_em) AS antigo FROM ate_vw_fila AS f LEFT JOIN ate_itens AS i ON i.origem=f.origem AND i.origem_id=f.origem_id AND i.servico_codigo=f.servico_codigo WHERE f.situacao<>'CONCLUIDO' GROUP BY f.servico_codigo) AS g")}) AS dados WHERE ${MARCA}`,
 ]}),resultado:juntar});
// Liga ou volta. Ligar não dá responsável a ninguém (HIS-R01): os abertos ficam
// em "Sem responsável". Voltar guarda todas as atribuições.
registrar('ATE.VIRADA.GRAVAR',{entidade:'ate_viradas',entidadeId:()=>null,autoridade:'MESTRE',
 validar:d=>soAsChaves(d,['ligada','versao'])??primeiro(exige(typeof d.ligada==='boolean','ligada'),exige(Number.isInteger(d.versao)&&d.versao>=0,'versao')),
 montar:({dados:d})=>({params:{versao:d.versao,ligar:d.ligada?1:0},
  precondicao:[['versao','VERSAO_SUPERADA',`${VERSAO_DA_VIRADA}=$versao`],['muda','VIRADA_SEM_MUDANCA',`(${VIRADA_EM_VIGOR})<>$ligar`],
   ...(d.ligada?[['servicos_prontos','SERVICO_SEM_CHEFIA',`NOT EXISTS(SELECT 1 FROM ${SERVICOS} WHERE NOT ${PRONTO})`]]
    // Os chamados só existem com as filas: antes delas, a chave deles (18.4).
    :[['chamados_desligados','CHAMADOS_LIGADOS',`NOT (${CHAMADOS_LIGADOS})`]])],
  detalheSucesso:"json_object('papel','MESTRE','ligada',$ligar)",
  escritas:[`INSERT INTO ate_viradas(versao,ligada,registrada_em,contagem_json,autor_pessoa_id,execucao_id) SELECT $versao+1,$ligar,${INSTANTE},${ABERTOS},${ATOR},$exec WHERE ${MARCA}`],
  leituras:[`SELECT json_object('versao',versao,'ligada',ligada,'quando',registrada_em,'contagem',json(contagem_json)) AS dados FROM ate_viradas WHERE execucao_id=$exec AND ${MARCA}`]}),
 // Cada virada é uma linha que não muda: a repetição lê a mesma linha.
 async resultado(db,_id,l,{p}={}){
  if(l?.[0])return JSON.parse(l[0].dados);
  const r=await db.prepare('SELECT versao,ligada,registrada_em AS quando,contagem_json FROM ate_viradas WHERE execucao_id=?1').bind(p.exec).first();
  return r?{versao:r.versao,ligada:r.ligada,quando:r.quando,contagem:JSON.parse(r.contagem_json)}:null;
 }});

// ---------------------------------------------------------------------
// Responsável de um pedido
// ---------------------------------------------------------------------
export const ABERTO=['aberto','PEDIDO_CONCLUIDO',todosNaFila("f.situacao IN ('FAZER','ESPERA')")];
export const RECEBE=recebeEmTodos('$pessoa');
// Dá um pedido aberto e sem responsável a alguém do setor (ATE-R02 a R04). Só
// a chefia em exercício ou o mestre. Quem perdeu o acesso já não responde por
// ele: o pedido conta como sem responsável (ATE-R09).
registrar('ATE.ITEM.ATRIBUIR',{entidade:'ate_itens',uuids:['id','pessoa_id'],entidadeId:d=>d.id,autoridade:'EQUIPE',alcance:d=>doPedido(d,'CHEFIA'),
 validar:d=>soAsChaves(d,['origem','id','servico','versao','pessoa_id','recado'])??pedidoValido(d)??exige(ehUuid(d.pessoa_id),'pessoa_id')??recadoValido(d.recado),
 montar:({dados:d})=>({params:{itens:umPedido(d),origem:d.origem,servico:d.servico,versao:d.versao,pessoa:d.pessoa_id,recado:textoOuNada(d.recado)},
  precondicao:[FILAS_LIGADAS,VERSOES_LIDAS,ABERTO,['sem_responsavel','PEDIDO_COM_RESPONSAVEL',todosOsPedidos(`(i.responsavel_pessoa_id IS NULL OR NOT ${recebeSql('i.responsavel_pessoa_id')})`)],RECEBE],
  escritas:mover({tipo:tipoPeloAto('$pessoa'),para:'$pessoa',recado:'$recado'}),leituras:[ITEM_GRAVADO]}),resultado:versaoSeguinte});
// Recado opcional a quem recebe (ATE-R06, ATE-R13): texto, sem HTML, até 1.000.
export const recadoValido=v=>v===undefined||v===null||(typeof v==='string'&&v.length<=1000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))?null:invalido('recado');
export const textoOuNada=v=>{const t=(v??'').trim();return t||null;};

// Quem está com o pedido, ou a chefia, passa a outra pessoa do setor (TRA-R01 a
// R08). Vale também para pedido concluído, sem mexer em nada dele. Quem só
// atende numa fila aberta não escolhe por ninguém.
const PELO_DONO=['quem_move','SOMENTE_RESPONSAVEL_OU_CHEFIA',`${daDecisao('autoridade','$servico')} IN ('RESPONSAVEL','CHEFIA','MESTRE')`];
const COM_RESPONSAVEL=['com_responsavel','PEDIDO_SEM_RESPONSAVEL',todosOsPedidos('i.responsavel_pessoa_id IS NOT NULL')];
// Quem transfere ou devolve deixa de alcançar o pedido na mesma gravação: a
// repetição da mesma execução ainda responde com o resultado dela.
const doPedidoComRepeticao=d=>doPedido(d,'PEDIDO',{repeticao:true});
registrar('ATE.ITEM.TRANSFERIR',{entidade:'ate_itens',uuids:['id','pessoa_id'],entidadeId:d=>d.id,autoridade:'EQUIPE',alcance:doPedidoComRepeticao,
 validar:d=>soAsChaves(d,['origem','id','servico','versao','pessoa_id','recado'])??pedidoValido(d)??exige(ehUuid(d.pessoa_id),'pessoa_id')??recadoValido(d.recado),
 montar:({dados:d})=>({params:{itens:umPedido(d),origem:d.origem,servico:d.servico,versao:d.versao,pessoa:d.pessoa_id,recado:textoOuNada(d.recado)},
  precondicao:[FILAS_LIGADAS,VERSOES_LIDAS,PELO_DONO,COM_RESPONSAVEL,['outra_pessoa','MESMO_RESPONSAVEL',todosOsPedidos('i.responsavel_pessoa_id<>$pessoa')],RECEBE],
  escritas:mover({tipo:tipoPeloAto('$pessoa'),para:'$pessoa',recado:'$recado'}),leituras:[ITEM_GRAVADO]}),resultado:versaoSeguinte});
// Volta a "Sem responsável" (TRA-R10), para a chefia dar destino.
registrar('ATE.ITEM.DEVOLVER',{entidade:'ate_itens',uuids:['id'],entidadeId:d=>d.id,autoridade:'EQUIPE',alcance:doPedidoComRepeticao,
 validar:d=>soAsChaves(d,['origem','id','servico','versao','recado'])??pedidoValido(d)??recadoValido(d.recado),
 montar:({dados:d})=>({params:{itens:umPedido(d),origem:d.origem,servico:d.servico,versao:d.versao,recado:textoOuNada(d.recado)},
  precondicao:[FILAS_LIGADAS,VERSOES_LIDAS,PELO_DONO,COM_RESPONSAVEL,ABERTO],
  escritas:mover({tipo:"'DEVOLUCAO'",para:'NULL',recado:'$recado'}),leituras:[ITEM_GRAVADO]}),resultado:versaoSeguinte});

// Desfazer (TRA-R06): a tela oferece por oito segundos; o servidor aceita até
// trinta, para a rede. Volta tudo o que aquela gravação moveu, um pedido ou um
// lote, só para quem fez e só se ninguém mexeu depois.
export const SEGUNDOS_PARA_DESFAZER=30;
const FEITA='(SELECT md.id AS movimento,md.origem AS origem,md.origem_id AS origem_id,md.servico_codigo AS servico_codigo,md.versao AS versao,md.de_pessoa_id AS antes,md.unidade_origem_id AS setor_antes,md.tipo_codigo AS tipo,md.ocorrido_em AS quando,md.autor_pessoa_id AS autor FROM ate_movimentos AS md WHERE md.execucao_id=$feita)';
const naFeita=condicao=>`NOT EXISTS(SELECT 1 FROM ${FEITA} AS x LEFT JOIN ate_itens AS i ON i.origem=x.origem AND i.origem_id=x.origem_id AND i.servico_codigo=x.servico_codigo WHERE NOT (${condicao}))`;
registrar('ATE.ITEM.DESFAZER',{entidade:'ate_movimentos',uuids:['execucao'],entidadeId:d=>d.execucao,autoridade:'EQUIPE',alcance:()=>({grupos:[{modo:'DESFAZER'}]}),
 validar:d=>soAsChaves(d,['execucao'])??exige(ehUuid(d.execucao),'execucao'),
 montar:({dados:d})=>({params:{feita:d.execucao},
  precondicao:[FILAS_LIGADAS,['desfaz','PEDIDO_NAO_ENCONTRADO',naFeita(`x.autor=${ATOR} AND ${daDecisao('autoridade','x.servico_codigo')} IS NOT NULL AND x.tipo IN ('ATRIBUICAO','TRANSFERENCIA','DEVOLUCAO','REDISTRIBUICAO','FICOU_COM_CHEFIA','ANTERIOR_ATRIBUIDO','ANTERIOR_RETIRADO')`)],
   ['no_tempo','TEMPO_ESGOTADO',naFeita(`x.quando>=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-${SEGUNDOS_PARA_DESFAZER} seconds')`)],
   ['versao','VERSAO_SUPERADA',naFeita('i.versao=x.versao')]],
  detalheSucesso:`json_object('pedidos',(SELECT count(*) FROM ${FEITA}))`,
  // Quem estava com o pedido pode ter perdido o acesso nesse meio-tempo.
  escritas:mover({de:FEITA,tipo:"'DESFAZIMENTO'",para:`CASE WHEN x.antes IS NOT NULL AND ${recebeSql('x.antes')} THEN x.antes END`,setor:'coalesce(x.setor_antes,v.unidade_id)',desfaz:'x.movimento'}),
  leituras:[`SELECT json_object('pedidos',count(*)) AS dados FROM ate_movimentos AS m WHERE m.execucao_id=$exec AND ${MARCA}`]}),
 async resultado(db,_id,l,{p}={}){return l?.[0]?JSON.parse(l[0].dados):{pedidos:(await primeira(db,'SELECT count(*) AS n FROM ate_movimentos WHERE execucao_id=$exec',{exec:p.exec})).linha.n};}});

// Lote da chefia (DIS-R06): até cem pedidos abertos de um setor, tudo ou nada,
// com uma linha de histórico para cada um. Sem pessoa, vão para "Sem
// responsável". O lote leva o número da execução.
export const LIMITE_DO_LOTE=100;
export const itensValidos=(itens,{minimo=1}={})=>{
 if(!Array.isArray(itens)||itens.length<minimo)return invalido('itens');
 if(itens.length>LIMITE_DO_LOTE)return {motivo:'LOTE_GRANDE_DEMAIS',campo:'itens'};
 for(const x of itens){const erro=soAsChaves(x,['origem','id','servico','versao'])??pedidoValido(x);if(erro)return invalido('itens');}
 return new Set(itens.map(x=>`${x.origem}|${x.id}|${x.servico}`)).size===itens.length?null:invalido('itens');
};
export const itensJson=itens=>JSON.stringify(itens.map(({origem,id,servico,versao})=>({origem,id,servico,versao})));
export const servicosDe=itens=>[...new Set(itens.map(x=>x.servico))].sort();
export const UM_SETOR=['um_setor','SETORES_DIFERENTES',`(SELECT count(DISTINCT v.unidade_id) FROM ${PEDIDOS} AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo)=1`];
export const registrarLote=({finalidade,quantidade,setor,filtro='NULL',autor=ATOR})=>`INSERT INTO ate_lotes(id,unidade_id,finalidade,quantidade,filtro_json,autor_pessoa_id,registrado_em,execucao_id) SELECT $exec,${setor},'${finalidade}',${quantidade},${filtro},${autor},${INSTANTE},$exec WHERE ${quantidade}>0 AND ${MARCA}`;
export const SETOR_DOS_PEDIDOS=`(SELECT v.unidade_id FROM ${PEDIDOS} AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo LIMIT 1)`;
export const LOTE_GRAVADO=`SELECT json_object('lote',l.id,'pedidos',l.quantidade) AS dados FROM ate_lotes AS l WHERE l.execucao_id=$exec AND ${MARCA}`;
export const doLote=async(db,_id,l,{p}={})=>{
 if(l?.[0])return JSON.parse(l[0].dados);
 const r=(await primeira(db,'SELECT id,quantidade FROM ate_lotes WHERE execucao_id=$exec',{exec:p.exec})).linha;return r?{lote:r.id,pedidos:r.quantidade}:null;
};
registrar('ATE.LOTE.MOVER',{entidade:'ate_lotes',uuids:['pessoa_id'],entidadeId:()=>null,autoridade:'EQUIPE',alcance:d=>({grupos:[{servicos:servicosDe(d.itens),modo:'CHEFIA'}],todos:true}),
 validar:d=>soAsChaves(d,['itens','pessoa_id','recado'])??itensValidos(d.itens)??exige(d.pessoa_id===null||ehUuid(d.pessoa_id),'pessoa_id')??recadoValido(d.recado),
 montar:({dados:d})=>({params:{itens:itensJson(d.itens),pessoa:d.pessoa_id,recado:textoOuNada(d.recado)},
  precondicao:[FILAS_LIGADAS,PEDIDOS_EXISTEM,VERSOES_LIDAS,ABERTO,UM_SETOR,['muda','MESMO_RESPONSAVEL',todosOsPedidos('i.responsavel_pessoa_id IS NOT $pessoa')],...(d.pessoa_id?[RECEBE]:[])],
  detalheSucesso:"json_object('pedidos',json_array_length($itens))",
  escritas:[registrarLote({finalidade:'MOVER',quantidade:'json_array_length($itens)',setor:SETOR_DOS_PEDIDOS}),...mover({tipo:tipoPeloAto('$pessoa'),para:'$pessoa',recado:'$recado',lote:'$exec'})],
  leituras:[LOTE_GRAVADO]}),resultado:doLote});

// A quem dá para passar (TRA-R04, TRA-R09, ATE-R08): quem atende todos os
// serviços pedidos, com a ausência e quem cobre. Quantos pedidos cada pessoa
// tem é informação da chefia (ESC-R05).
const DECIDIDO=c=>`(SELECT al.${c} FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec ORDER BY al.servico_codigo LIMIT 1)`;
const VE_TUDO="NOT EXISTS(SELECT 1 FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec AND coalesce(al.autoridade,'') NOT IN ('CHEFIA','MESTRE'))";
const AFASTADA=p=>`FROM ate_afastamentos AS af WHERE af.pessoa_id=${p} AND ${emVigor('af',INSTANTE)} ORDER BY af.inicio_em DESC LIMIT 1`;
registrar('ATE.DESTINO.LISTAR',{natureza:'LEITURA',entidade:'ate_itens',entidadeId:()=>null,autoridade:'EQUIPE',alcance:d=>({grupos:[{servicos:[...d.servicos].sort(),modo:'CONJUNTO'}],leitura:true}),
 validar:d=>soAsChaves(d,['servicos'])??exige(Array.isArray(d.servicos)&&d.servicos.length>0&&d.servicos.length<=30&&new Set(d.servicos).size===d.servicos.length&&d.servicos.every(s=>typeof s==='string'&&SERVICO.test(s)),'servicos'),
 montar:({dados:d})=>({params:{servicos:JSON.stringify(d.servicos)},escritas:[],
  precondicao:[FILAS_LIGADAS,['alcanca','EXIGE_CHEFIA',`(SELECT count(*) FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec AND al.autoridade IS NOT NULL)=json_array_length($servicos)`],['um_setor','SETORES_DIFERENTES','(SELECT count(DISTINCT al.unidade_id) FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec)=1']],
  leituras:[`SELECT json_object('setor',${siglaDe(DECIDIDO('unidade_id'))},'pessoas',${lista(`json_object('id',p.id,'nome',p.nome,'eu',p.id=${ATOR},'ausente_ate',(SELECT af.fim_em ${AFASTADA('p.id')}),'cobre',${nomeDe(`(SELECT af.cobertura_pessoa_id ${AFASTADA('p.id')})`)},'para_fazer',CASE WHEN ${VE_TUDO} THEN (SELECT count(*) FROM ate_itens AS i JOIN ate_vw_fila AS f ON f.origem=i.origem AND f.origem_id=i.origem_id AND f.servico_codigo=i.servico_codigo WHERE i.responsavel_pessoa_id=p.id AND i.unidade_id=${DECIDIDO('unidade_id')} AND f.situacao='FAZER') END)`,
   `FROM pes_pessoas AS p WHERE p.id IN (SELECT vp.pessoa_id FROM pes_vinculos AS vp WHERE vp.unidade_id=${DECIDIDO('unidade_id')} AND vp.encerrado_em IS NULL) AND ${vinculoNoSetor('p.id',DECIDIDO('unidade_id'))} AND NOT EXISTS(SELECT 1 FROM json_each($servicos) AS js JOIN ate_servicos AS sv ON sv.codigo=js.value JOIN ate_vw_servico_setor AS v ON v.servico_codigo=sv.codigo WHERE NOT ${recebeSql('p.id')}) ORDER BY p.nome COLLATE NOCASE,p.id`)}) AS dados WHERE ${MARCA}`]}),resultado:parse});

// Rotina do dia: registra a volta a "Sem responsável" dos pedidos abertos de
// quem perdeu o acesso (ATE-R09). Depende só da virada, gravada no banco; sem
// perda nenhuma, nem é chamada.
operacoes.push({codigo:'ATE.ROTINA.ACESSOS',exige:'SISTEMA',natureza:'ALTERACAO',entidade:'ate_itens',entidadeId:()=>null,validar:semDados,
 montar:()=>({precondicao:[FILAS_LIGADAS],escritas:mover({de:perdasDeAcesso(),tipo:"'PERDA_DE_ACESSO'",para:'NULL',autor:'NULL',cargo:'NULL',autoridade:"'SISTEMA'"}),
  leituras:[`SELECT json_object('pedidos',count(*)) AS dados FROM ate_movimentos AS m WHERE m.execucao_id=$exec AND ${MARCA}`]}),resultado:parse});
export const haPerdasDeAcesso=async(db,agora)=>(await primeira(db,`SELECT (${VIRADA_EM_VIGOR}) AND EXISTS(SELECT 1 FROM ${perdasDeAcesso('$agora')}) AS ha`,{agora})).linha?.ha===1;

// Por onde o pedido passou. Os nomes são os do setor de quem lê: de outro
// setor aparece só a sigla (DIS-R08); o mestre vê todos.
const nomeSeDoSetor=(p,u)=>`CASE WHEN ${daDecisao('autoridade','$servico')}='MESTRE' OR ${u} IS ${daDecisao('unidade_id','$servico')} THEN ${nomeDe(p)} END`;
registrar('ATE.ITEM.HISTORICO',{natureza:'LEITURA',entidade:'ate_itens',uuids:['id'],entidadeId:d=>d.id,autoridade:'EQUIPE',alcance:d=>doPedido(d,'PEDIDO',{leitura:true}),
 validar:d=>soAsChaves(d,['origem','id','servico'])??pedidoValido({...d,versao:0}),
 montar:({dados:d})=>({params:{origem:d.origem,servico:d.servico},escritas:[],precondicao:[FILAS_LIGADAS],leituras:[
  `SELECT json_object('id',$entidade,'servico',$servico,'autoridade',${daDecisao('autoridade','$servico')},'versao',${versaoDoItem('$origem','$entidade','$servico')},'atual',(SELECT json_object('setor',${siglaDe('i.unidade_id')},'responsavel',${nomeDe('i.responsavel_pessoa_id')},'desde',i.desde_em) FROM ate_itens AS i WHERE i.origem=$origem AND i.origem_id=$entidade AND i.servico_codigo=$servico),'movimentos',${lista(`json_object('id',m.id,'quando',m.ocorrido_em,'tipo',m.tipo_codigo,'texto',t.nome,'de',${nomeSeDoSetor('m.de_pessoa_id','m.unidade_origem_id')},'para',${nomeSeDoSetor('m.para_pessoa_id','m.unidade_destino_id')},'setor_origem',${siglaDe('m.unidade_origem_id')},'setor_destino',${siglaDe('m.unidade_destino_id')},'autor',${nomeSeDoSetor('m.autor_pessoa_id','m.unidade_destino_id')},'cargo',m.cargo,'autoridade',m.autoridade,'recado',CASE WHEN m.unidade_destino_id IS ${daDecisao('unidade_id','$servico')} OR ${daDecisao('autoridade','$servico')}='MESTRE' THEN m.recado END)`,'FROM ate_movimentos AS m JOIN ate_movimentos_tipos AS t ON t.codigo=m.tipo_codigo WHERE m.origem=$origem AND m.origem_id=$entidade AND m.servico_codigo=$servico ORDER BY m.evento_seq DESC,m.id DESC LIMIT 200')}) AS dados WHERE ${MARCA}`,
 ]}),resultado:parse});
