// O alcance da 1B aplicado às operações que o portal já tinha (ARQ 13.3).
// Nenhuma delas muda por dentro: o que cada uma alcança vem da declaração em
// alcance-declaracoes.mjs, e é daqui que servico.mjs tira a condição da
// guarda, o recorte das listas e o registro de quem atendeu. Operação sem
// declaração não passa: um formulário novo nasce protegido ou não entra.
import {ALCANCE} from '../../alcance-declaracoes.mjs';
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {FECHAR_ALCANCE,VIRADA_EM_VIGOR,abrirAlcance,cargoNoServico,comAlcance,decisaoSql,foraDaLista,servicoDoPedido} from './alcance.mjs';
import {PESSOA_DA_CONTA} from '../../ate-regras.mjs';
import {atendimentoNaFila} from './movimentos.mjs';

const ORIGEM={SOLICITACAO:'SOL',PROCESSO:'DIP'};
// Só o cargo e o pedido decidem nestas; as demais ou não tocam pedido, ou são
// do próprio solicitante, ou já conferem a autoridade em outro lugar.
const PELO_PEDIDO=new Set(['PEDIDO','CONJUNTO','CONFIGURACAO']);
// Anotar não é responder: o pedido sem responsável continua sem (ATE-R11).
const SO_REGISTRA=new Set(['TRP.NOTA.ACRESCENTAR','EXC.NOTA.ACRESCENTAR','HAB.NOTA.ACRESCENTAR','DIP.NOTA.ACRESCENTAR']);
export const semDeclaracao=codigo=>!ALCANCE.has(codigo);

// O alcance de uma operação, no formato que condicaoDoAlcance e abrirAlcance
// entendem, mais o que servico.mjs precisa para a leitura e para a fila.
export function alcanceDaOperacao(def,dados){
 if(def.alcance)return def.alcance(dados);
 const d=ALCANCE.get(def.codigo);if(!d||!PELO_PEDIDO.has(d.tipo))return null;
 const leitura=def.natureza==='LEITURA';
 if(d.tipo==='CONFIGURACAO'||d.relatorio)return {grupos:[{servicos:d.servicos,modo:'CHEFIA'}],leitura,abrePeloCargo:true};
 if(d.tipo==='CONJUNTO')return {grupos:[{servicos:d.servicos,modo:'CONJUNTO'}],leitura,abrePeloCargo:true,recortar:{servico:servicoDaLista(d.servicos)}};
 const params={pedido_alcance:dados?.[d.localizar.campo]??null};
 const objetos=[];
 const grupos=(d.servicoPelaModalidade?[null]:d.servicos).map(servico=>{
  if(servico&&d.cria===servico)return {servicos:[servico],modo:'CRIACAO'};
  let local=d.localizar,parametro='$pedido_alcance';
  if(servico&&d.outroPedido?.servico===servico){local=d.outroPedido;parametro='$outro_alcance';params.outro_alcance=dados?.[local.campo]??null;}
  const origem=ORIGEM[local.objeto];if(!origem)throw new Error(def.codigo+': objeto sem origem: '+local.objeto);
  const servicoSql=servico?null:`(SELECT mo.servico_codigo FROM mix_pedidos AS mo WHERE mo.solicitacao_id=${parametro})`;
  objetos.push(`SELECT '${origem}' AS origem,${parametro} AS origem_id,${servico?`'${servico}'`:servicoSql} AS servico_codigo`);
  return {...(servico?{servicos:[servico]}:{servicoSql}),modo:'PEDIDO',objeto:{origem,id:parametro}};
 });
 // Processos que a ficha oferece para vincular: só os que a pessoa alcança.
 if(d.oferece)grupos.push({servicos:d.oferece,modo:'CONJUNTO'});
 return {grupos,leitura,params,abrePeloCargo:true,repeticao:!leitura,
  // A ficha diz com quem está o pedido; o bilhete de arquivo, não precisa.
  ...(leitura&&!(def.uuids??[]).includes('documento_id')?{ficha:true}:{}),
  // Quem decide pela chefia ou pela equipe um pedido sem responsável fica com ele.
  ...(!leitura&&objetos.length&&!SO_REGISTRA.has(def.codigo)?{atende:`(${objetos.join(' UNION ALL ')})`}:{})};
}
// A mesma leitura, vista como outra pessoa: lista, fila, painel e ficha. O
// arquivo não entra (o bilhete é de quem abre), nem nada que grave.
export const alcanceVendoComo=(def,alcance)=>alcance&&def.natureza==='LEITURA'&&!(def.uuids??[]).includes('documento_id')?{...alcance,verComo:true}:null;
// As etapas que são outra fila do mesmo pedido são recortadas por ela; nas
// demais listas, vale o serviço de cada pedido.
const servicoDaLista=servicos=>servicos.length===1&&servicos[0].includes('.')?`'${servicos[0]}'`:servicoDoPedido('e');

// ---- A leitura que sai ----
const EM_CURSO='ate_alcances_em_curso AS al WHERE al.execucao_id=$exec';
// Com quem está e desde quando, para a ficha: o mesmo que a decisão usou.
const atendimentoSql=alcance=>`(SELECT json_object('servico',al.servico_codigo,'setor',al.unidade_id,'autoridade',al.autoridade,'cargo',al.cargo,'versao',coalesce(it.versao,0),'desde',it.desde_em,'responsavel',CASE WHEN it.responsavel_pessoa_id IS NOT NULL THEN json_object('id',it.responsavel_pessoa_id,'nome',(SELECT nome FROM pes_pessoas WHERE id=it.responsavel_pessoa_id),'eu',CASE WHEN it.responsavel_pessoa_id=al.pessoa_id THEN 1 ELSE 0 END) END) FROM ate_alcances_em_curso AS al LEFT JOIN ate_itens AS it ON it.origem=$origem_alcance AND it.origem_id=$pedido_alcance AND it.servico_codigo=al.servico_codigo WHERE al.execucao_id=$exec AND al.autoridade IS NOT NULL${foraDaLista(alcance)} LIMIT 1)`;
// "editar" vem do menu. Quem exerce o cargo edita sem o menu (CAR-R02), e quem
// só tem consulta liberada não edita nem com ele.
const EDITAR=`CASE WHEN json_type(lida.dados,'$.editar') IS NULL THEN lida.dados WHEN EXISTS(SELECT 1 FROM ${EM_CURSO} AND al.autoridade='CONSULTA') THEN json_set(lida.dados,'$.editar',0) WHEN EXISTS(SELECT 1 FROM ${EM_CURSO} AND al.cargo IS NOT NULL) THEN json_set(lida.dados,'$.editar',1) ELSE lida.dados END`;
const so=alcance=>alcance.verComo?`(SELECT json_set(ed.dados,'$.editar',0) FROM (SELECT ${EDITAR} AS dados) AS ed)`:EDITAR;
export function leituraComAlcance(leitura,alcance){
 const dentro=alcance.recortar?comAlcance(leitura,alcance.recortar):leitura;
 if(!alcance.recortar&&!alcance.ficha&&!alcance.grupos.every(g=>g.modo==='CHEFIA'))return leitura;
 return `SELECT ${alcance.ficha?`json_set(${so(alcance)},'$.atendimento',json(${atendimentoSql(alcance)}))`:so(alcance)} AS dados FROM (${dentro}) AS lida WHERE ${MARCA}`;
}
export const paramsDoAlcance=alcance=>({...(alcance.params??{}),...(alcance.ficha?{origem_alcance:alcance.grupos.find(g=>g.objeto)?.objeto.origem??null}:{})});
export const escritasDoAlcance=alcance=>alcance.atende?atendimentoNaFila(alcance.atende):[];

// ---- O menu de quem exerce o cargo ----
// O cargo abre os serviços do setor na navegação, com edição (CAR-R02), e a
// regra pessoal 0 continua valendo (CAR-R05). Fora disso, o nível é o de hoje.
export const menusDoCargoSql=(t=INSTANTE)=>`SELECT DISTINCT sm.menu_id AS menu FROM ate_servicos AS sm JOIN ate_vw_servico_setor AS vm ON vm.servico_codigo=sm.codigo WHERE sm.menu_id IS NOT NULL AND ${VIRADA_EM_VIGOR} AND ${cargoNoServico(PESSOA_DA_CONTA,'vm.unidade_id','sm.menu_id',t)} IS NOT NULL`;
// Numa linha só: a leitura de uma operação devolve a primeira linha.
export const listaDeMenusDoCargo=()=>`SELECT json_group_array(mc.menu) AS menus FROM (${menusDoCargoSql()}) AS mc WHERE ${MARCA}`;
export const comMenusDoCargo=(conta,menus)=>{if(conta?.menus)for(const menu of menus)conta.menus[menu]=2;return conta;};

// ---- O arquivo, na hora do uso (ESC-R06) ----
// O bilhete saiu para quem alcançava o pedido. Entre a emissão e a entrega, o
// pedido pode ter mudado de mãos: a decisão é refeita no instante do banco,
// para a conta que recebeu o bilhete.
export function alcanceNoUso(operacao,{conta,pedido}){
 const d=ALCANCE.get(operacao);if(d?.tipo!=='PEDIDO'&&operacao!=='CHA.ANEXO.ABRIR')throw new Error(operacao+': bilhete sem pedido declarado');
 // No chamado, o serviço é o assunto que ele tem agora.
 const grupos=operacao==='CHA.ANEXO.ABRIR'?[{servicoSql:`(SELECT assunto_codigo FROM cha_chamados WHERE id=${pedido})`,modo:'PEDIDO',objeto:{origem:'CHA',id:pedido}}]:d.servicos.map(s=>({servicos:[s],modo:'PEDIDO',objeto:{origem:ORIGEM[d.localizar.objeto],id:pedido}}));
 const alcance={grupos,leitura:true},trocar=x=>x.replaceAll('$conta',conta);
 // Só os pedidos do arquivo e a conta do bilhete: não há sessão nesta chamada.
 return {previa:t=>`(SELECT count(*) FROM (${trocar(decisaoSql(alcance,t))}) AS d WHERE d.autoridade IS NOT NULL)=${grupos.length}`,
  abrir:trocar(abrirAlcance(alcance)),fechar:FECHAR_ALCANCE,
  alcanca:`(NOT (${VIRADA_EM_VIGOR}) OR (SELECT count(*) FROM ${EM_CURSO} AND al.autoridade IS NOT NULL)=${grupos.length})`,cargo:`EXISTS(SELECT 1 FROM ${EM_CURSO} AND al.cargo IS NOT NULL)`};
}
