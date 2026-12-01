// Roteamento por perfil de apresentação, sem autenticação e SEM finalidade
// de segurança. Permissões de produção serão verificadas no backend.
import { byId, perfisDemo, podeVisualizar, rotaModulo } from "./catalog.js";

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
 const [audience,view,...rest]=path.split("/");
 if(rest.length||!Object.hasOwn(perfisDemo,audience))return {...fallback,invalid:true};
 if(perfilFixo&&audience!==perfilFixo)return {...fallback,invalid:true};
 const allowed=Boolean(byId[view]&&podeVisualizar(audience,view));
 const id=allowed?view:perfisDemo[audience].inicial;
 const estado=audience==='servidor'&&['gerenciador-trancamento','gerenciador-habilitacoes','gerenciador-exclusao','gerenciador-trancamento-parcial'].includes(id)?new URLSearchParams(String(hash).split('?')[1]??'').get('estado'):null;
 const filtro=['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(estado)?'?estado='+estado:'';
 return {view:id,audience,canonical:rotaModulo(id)+filtro,...(allowed?{}:{invalid:true})};
}
