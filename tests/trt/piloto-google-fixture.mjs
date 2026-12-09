// Só do teste local: não é importado pelo Worker ou pelo build do portal.
import {googleFicticio,claims} from '../banco/apoio/p3.mjs';
export const CADASTRO_LOCAL={google_client_id:'cliente-ficticio-local.apps.googleusercontent.com',email:'conta.apenas.fixture@usp.br',nome:'Nome do cadastro acadêmico de teste',numero_usp:'9900003',ingresso_ano:2024,ingresso_semestre:1,sujeito_google:'sub-ficticio-piloto-google'};
// Instante dentro do piloto de demonstração, antes de ENCERRA_EM
// (laboratorio/trt-demo/worker.mjs). Testes do modo demonstração usam este
// relógio no Worker e nos tokens: com o relógio real, depois de 02/12/2026 o
// piloto responde 410 e o teste deixa de exercitar o portal.
export const INSTANTE_PILOTO='2026-12-01T15:00:00.000Z';
export async function fixtureGoogle({agora}={}){
 const g=await googleFicticio();
 const token=extra=>g.token(claims(agora?agora():new Date().toISOString(),{sub:CADASTRO_LOCAL.sujeito_google,email:CADASTRO_LOCAL.email,hd:'usp.br',aud:CADASTRO_LOCAL.google_client_id,name:'NOME_DO_PERFIL_GOOGLE_NAO_E_CADASTRO',...extra}));
 return {g,token,cadastro:CADASTRO_LOCAL};
}
export async function instalarGoogleLocal(context,token,{agora}={}){
 // Relógio do navegador no mesmo instante do Worker (testes do modo demonstração).
 if(agora)await context.clock.setFixedTime(agora);
 await context.addInitScript(credential=>{let callback;globalThis.google={accounts:{id:{initialize:o=>{callback=o.callback;globalThis.__googleConfiguracaoLocal={ux_mode:o.ux_mode,auto_select:o.auto_select};},disableAutoSelect(){},renderButton:(e,o)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Entrar com Google (ensaio local)');b.dataset.googleTheme=o.theme;b.dataset.googleState=o.state;b.style.cssText='height:40px;display:flex;align-items:center;justify-content:center;gap:12px;padding:0 16px;font:500 14px Arial;border:1px solid '+(o.theme==='filled_black'?'#8e918f':'#747775')+';border-radius:24px;width:'+o.width+'px;max-width:100%;cursor:pointer;background:'+(o.theme==='filled_black'?'#131314':'#fff')+';color:'+(o.theme==='filled_black'?'#e3e3e3':'#1f1f1f');b.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#4285F4" d="M43.6 24.5c0-1.3-.1-2.6-.4-3.8H24v7.4h11a9.4 9.4 0 0 1-4.1 6.2v5h6.7c3.9-3.6 6-8.7 6-14.8Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5a12.3 12.3 0 0 1-18.2-6.5H5.8v5.1A20.4 20.4 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.7 27.6a12.1 12.1 0 0 1 0-7.2v-5.1H5.8a20 20 0 0 0 0 17.4l6.9-5.1Z"/><path fill="#EA4335" d="M24 11.7c3 0 5.6 1 7.7 3L37.4 9A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.8 15.3l6.9 5.1A12.2 12.2 0 0 1 24 11.7Z"/></svg><span>Continuar com Google</span>';b.onclick=()=>callback({credential,state:o.state});e.replaceChildren(b);}}}};},token);
}
