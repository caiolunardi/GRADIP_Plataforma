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
import {emVigor,impedimentoDoCargo} from '../../ate-regras.mjs';
import {chamados1bLigada,VIRADA_EM_VIGOR,daDecisao,versaoDoItem} from './alcance.mjs';
import {FILAS_LIGADAS,VERSOES_LIDAS,todosOsPedidos,recebeSql,tipoPeloAto,mover} from './movimentos.mjs';
import {MODULO,invalido,exige,primeiro,lista,nomeDe,siglaDe,juntar,semDados,parse} from '../ate.mjs';

export {MODULO};
export const operacoes=[];
const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'ALTERACAO',ligada:chamados1bLigada,...def});

// ---- Entrada ----
export const ORIGENS=['SOL','DIP'];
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
const comChefia=u=>`EXISTS(SELECT 1 FROM ate_chefias AS cc WHERE cc.unidade_id=${u} AND ${emVigor('cc',INSTANTE)} AND ${impedimentoDoCargo('cc',INSTANTE)} IS NULL)`;
const abertoAgora='EXISTS(SELECT 1 FROM ate_destinos AS dd WHERE dd.unidade_id=v.unidade_id AND dd.servico_codigo=s.codigo AND dd.fim_em IS NULL AND dd.modo_codigo=\'EQUIPE_DO_SETOR\')';
// Serviço pronto: tem setor e alguém para distribuir ou uma equipe com a fila aberta.
const PRONTO=`(v.unidade_id IS NOT NULL AND (${abertoAgora} OR ${comChefia('v.unidade_id')}))`;
const SERVICOS='ate_servicos AS s JOIN ate_vw_servico_setor AS v ON v.servico_codigo=s.codigo';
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
   ...(d.ligada?[['servicos_prontos','SERVICO_SEM_CHEFIA',`NOT EXISTS(SELECT 1 FROM ${SERVICOS} WHERE NOT ${PRONTO})`]]:[])],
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
export const ABERTO=['aberto','PEDIDO_CONCLUIDO',todosOsPedidos("f.situacao IN ('FAZER','ESPERA')",{fila:true})];
export const RECEBE=['pessoa_atende','PESSOA_SEM_ACESSO',todosOsPedidos(recebeSql('$pessoa'))];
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

// Por onde o pedido passou. Os nomes são os do setor de quem lê: de outro
// setor aparece só a sigla (DIS-R08); o mestre vê todos.
const nomeSeDoSetor=(p,u)=>`CASE WHEN ${daDecisao('autoridade','$servico')}='MESTRE' OR ${u} IS ${daDecisao('unidade_id','$servico')} THEN ${nomeDe(p)} END`;
registrar('ATE.ITEM.HISTORICO',{natureza:'LEITURA',entidade:'ate_itens',uuids:['id'],entidadeId:d=>d.id,autoridade:'EQUIPE',alcance:d=>doPedido(d,'PEDIDO',{leitura:true}),
 validar:d=>soAsChaves(d,['origem','id','servico'])??pedidoValido({...d,versao:0}),
 montar:({dados:d})=>({params:{origem:d.origem,servico:d.servico},escritas:[],precondicao:[FILAS_LIGADAS],leituras:[
  `SELECT json_object('id',$entidade,'servico',$servico,'autoridade',${daDecisao('autoridade','$servico')},'versao',${versaoDoItem('$origem','$entidade','$servico')},'atual',(SELECT json_object('setor',${siglaDe('i.unidade_id')},'responsavel',${nomeDe('i.responsavel_pessoa_id')},'desde',i.desde_em) FROM ate_itens AS i WHERE i.origem=$origem AND i.origem_id=$entidade AND i.servico_codigo=$servico),'movimentos',${lista(`json_object('id',m.id,'quando',m.ocorrido_em,'tipo',m.tipo_codigo,'texto',t.nome,'de',${nomeSeDoSetor('m.de_pessoa_id','m.unidade_origem_id')},'para',${nomeSeDoSetor('m.para_pessoa_id','m.unidade_destino_id')},'setor_origem',${siglaDe('m.unidade_origem_id')},'setor_destino',${siglaDe('m.unidade_destino_id')},'autor',${nomeSeDoSetor('m.autor_pessoa_id','m.unidade_destino_id')},'cargo',m.cargo,'autoridade',m.autoridade,'recado',CASE WHEN m.unidade_destino_id IS ${daDecisao('unidade_id','$servico')} OR ${daDecisao('autoridade','$servico')}='MESTRE' THEN m.recado END)`,'FROM ate_movimentos AS m JOIN ate_movimentos_tipos AS t ON t.codigo=m.tipo_codigo WHERE m.origem=$origem AND m.origem_id=$entidade AND m.servico_codigo=$servico ORDER BY m.evento_seq DESC,m.id DESC LIMIT 200')}) AS dados WHERE ${MARCA}`,
 ]}),resultado:parse});
