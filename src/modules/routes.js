// Roteamento por perfil de apresentação, sem autenticação e SEM finalidade
// de segurança. Permissões de produção serão verificadas no backend.
import { byId, perfisDemo, podeVisualizar, rotaModulo } from "./catalog.js";
import { viewAtualDoAluno } from "./aluno-pedidos.js";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Endereços próprios do aluno (Chamados, etapa 2): o link do e-mail abre o
// pedido, e o de um assunto só abre a tela. Nada é enviado pelo endereço.
function rotaDoAluno(rest,busca){
 if(!rest.length)return {view:'pedidos',audience:'aluno',canonical:rotaModulo('pedidos')};
 if(rest.length>1)return null;
 const base={view:'pedidos',audience:'aluno'},q=new URLSearchParams(busca??'');
 if(UUID.test(rest[0]))return {...base,canonical:'#/pedidos/'+rest[0],sub:{tela:'pedido',id:rest[0]}};
 if(rest[0]!=='outros')return null;
 const [origem,id]=(q.get('sobre')??'').split('.'),assunto=q.get('assunto')??'';
 if(['SOL','CHA'].includes(origem)&&UUID.test(id??''))return {...base,canonical:`#/pedidos/outros?sobre=${origem}.${id}`,sub:{tela:'outros',sobre:{origem,id}}};
 if(/^CHA\.[A-Z][A-Z_]{1,33}$/.test(assunto))return {...base,canonical:'#/pedidos/outros?assunto='+assunto,sub:{tela:'outros',assunto}};
 return {...base,canonical:'#/pedidos/outros',sub:{tela:'outros'}};
}

export function resolveRoute(hash, fixedAudience=null){
 const perfilFixo=Object.hasOwn(perfisDemo,fixedAudience)?fixedAudience:null;
 const fallback=perfilFixo?{
  view:perfisDemo[perfilFixo].inicial,
  audience:perfilFixo,
  canonical:rotaModulo(perfisDemo[perfilFixo].inicial)
 }:{view:"inicio",audience:null,canonical:"#/inicio"};
 let path;
 try{path=decodeURIComponent(String(hash||"").replace(/^#\//,"").split(/[?]/)[0]);}
 catch{return {...fallback,invalid:true};}
 if(!path||path==="inicio"||path==="escolher")return fallback;
 const [audience,pedida,...rest]=path.split("/");
 if(audience==='pedidos'&&perfilFixo!=='servidor')return rotaDoAluno(pedida===undefined?[]:[pedida,...rest],String(hash).split('?')[1])??{...fallback,invalid:true};
 if(rest.length||!Object.hasOwn(perfisDemo,audience))return {...fallback,invalid:true};
 if(perfilFixo&&audience!==perfilFixo)return {...fallback,invalid:true};
 const view=audience==="aluno"?viewAtualDoAluno(pedida):pedida;
 const allowed=Boolean(byId[view]&&podeVisualizar(audience,view));
 const id=allowed?view:perfisDemo[audience].inicial;
 const estado=audience==='servidor'&&['gerenciador-trancamento','gerenciador-habilitacoes','gerenciador-exclusao','gerenciador-trancamento-parcial'].includes(id)?new URLSearchParams(String(hash).split('?')[1]??'').get('estado'):null;
 let filtro=['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(estado)?'?estado='+estado:'';
 // A Central de notificações abre um pedido específico no gerenciador.
 const pedido=estado!==null?new URLSearchParams(String(hash).split('?')[1]??'').get('pedido'):null;
 if(filtro&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(pedido??''))filtro+='&pedido='+pedido;
 // Janela separada da ficha do pedido (revisão de UX de 16/12/2026).
 if(filtro&&['gerenciador-habilitacoes','gerenciador-trancamento','gerenciador-exclusao','gerenciador-trancamento-parcial'].includes(id)&&new URLSearchParams(String(hash).split('?')[1]??'').get('janela')==='1')filtro+='&janela=1';
 // Intercambistas e BUSP (as duas etapas): pedido aberto pela janela separada ou
 // pela fila de cada pessoa.
 if(audience==='servidor'&&['gerenciador-intercambio','gerenciador-busp','painel-financeiro','gerenciador-chamados'].includes(id)){
  const q=new URLSearchParams(String(hash).split('?')[1]??''),saida=new URLSearchParams();
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(q.get('pedido')??''))saida.set('pedido',q.get('pedido'));
  if(q.get('janela')==='1')saida.set('janela','1');
  filtro=saida.size?'?'+saida.toString():'';
 }
 // Central de atendimento (etapa 1B): visão, serviço e pessoa pedidos no link.
 if(audience==='servidor'&&id==='central-notificacoes'){
  const q=new URLSearchParams(String(hash).split('?')[1]??''),saida=new URLSearchParams();
  if(['painel','minha','anteriores'].includes(q.get('ver')))saida.set('ver',q.get('ver'));
  if(q.get('servico')==='CHA.*'||/^[A-Z][A-Z._]{1,39}$/.test(q.get('servico')??''))saida.set('servico',q.get('servico'));
  if(['FAZER','ESPERA','CONCLUIDO','CONSULTA'].includes(q.get('situacao')))saida.set('situacao',q.get('situacao'));
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(q.get('identificacao')??''))saida.set('identificacao',q.get('identificacao'));
  filtro=saida.size?'?'+saida.toString():'';
 }
 // Do painel da chefia direto para a aba de afastamentos (J-11).
 if(audience==='servidor'&&id==='servicos-destinos'&&new URLSearchParams(String(hash).split('?')[1]??'').get('aba')==='afastamentos')filtro='?aba=afastamentos';
 if(audience==='servidor'&&id==='diplomas'){
  const entrada=new URLSearchParams(String(hash).split('?')[1]??''),saida=new URLSearchParams();
  if(entrada.get('aba')==='pedidos')saida.set('aba','pedidos');
  else if(/^\d{4}[12]$/.test(entrada.get('colacao')??''))saida.set('colacao',entrada.get('colacao'));
  if(['RECEBIDO','AGUARDANDO_IDENTIFICACAO','ENCAMINHADO','BLOQUEADO','REJEITADO_IDENTIFICACAO','CANCELADO','CONCLUIDO'].includes(entrada.get('estado')))saida.set('estado',entrada.get('estado'));
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(entrada.get('pedido')??''))saida.set('pedido',entrada.get('pedido'));
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(entrada.get('processo')??''))saida.set('processo',entrada.get('processo'));
  filtro=saida.size?'?'+saida.toString():'';
 }
 return {view:id,audience,canonical:rotaModulo(id)+filtro,...(allowed?{}:{invalid:true})};
}
