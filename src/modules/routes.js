// Roteamento por perfil de apresentação, sem autenticação e SEM finalidade
// de segurança. Permissões de produção serão verificadas no backend.
import { byId, perfisDemo, podeVisualizar, rotaModulo } from "./catalog.js";
import { viewAtualDoAluno } from "./aluno-pedidos.js";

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
 // Intercambistas e BUSP: pedido aberto pela janela separada.
 if(audience==='servidor'&&['gerenciador-intercambio','gerenciador-busp'].includes(id)){
  const q=new URLSearchParams(String(hash).split('?')[1]??''),saida=new URLSearchParams();
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(q.get('pedido')??''))saida.set('pedido',q.get('pedido'));
  if(q.get('janela')==='1')saida.set('janela','1');
  filtro=saida.size?'?'+saida.toString():'';
 }
 if(audience==='servidor'&&id==='diplomas'){
  const entrada=new URLSearchParams(String(hash).split('?')[1]??''),saida=new URLSearchParams();
  if(entrada.get('aba')==='pedidos')saida.set('aba','pedidos');
  else if(/^\d{4}[12]$/.test(entrada.get('colacao')??''))saida.set('colacao',entrada.get('colacao'));
  if(['RECEBIDO','AGUARDANDO_IDENTIFICACAO','ENCAMINHADO','BLOQUEADO','REJEITADO_IDENTIFICACAO','CANCELADO','CONCLUIDO'].includes(entrada.get('estado')))saida.set('estado',entrada.get('estado'));
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(entrada.get('pedido')??''))saida.set('pedido',entrada.get('pedido'));
  filtro=saida.size?'?'+saida.toString():'';
 }
 return {view:id,audience,canonical:rotaModulo(id)+filtro,...(allowed?{}:{invalid:true})};
}
