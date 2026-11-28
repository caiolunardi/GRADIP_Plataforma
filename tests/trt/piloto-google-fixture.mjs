// Só do teste local: não é importado pelo Worker ou pelo build do portal.
import {googleFicticio,claims} from '../banco/apoio/p3.mjs';
export const CADASTRO_LOCAL={google_client_id:'cliente-ficticio-local.apps.googleusercontent.com',email:'conta.apenas.fixture@usp.br',nome:'Nome do cadastro acadêmico de teste',numero_usp:'9900003',ingresso_ano:2024,ingresso_semestre:1,sujeito_google:'sub-ficticio-piloto-google'};
export async function fixtureGoogle(){
 const g=await googleFicticio();
 const token=extra=>g.token(claims(new Date().toISOString(),{sub:CADASTRO_LOCAL.sujeito_google,email:CADASTRO_LOCAL.email,hd:'usp.br',aud:CADASTRO_LOCAL.google_client_id,name:'NOME_DO_PERFIL_GOOGLE_NAO_E_CADASTRO',...extra}));
 return {g,token,cadastro:CADASTRO_LOCAL};
}
export async function instalarGoogleLocal(context,token){
 await context.addInitScript(credential=>{let callback;globalThis.google={accounts:{id:{initialize:o=>{callback=o.callback;},disableAutoSelect(){},renderButton:e=>{const b=document.createElement('button');b.type='button';b.textContent='Entrar com Google (ensaio local)';b.className='btn btn-primary';b.onclick=()=>callback({credential});e.replaceChildren(b);}}}};},token);
}
