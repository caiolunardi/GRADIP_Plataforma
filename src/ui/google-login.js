// Um só dispatcher do SDK, compartilhado pelos serviços da mesma página.
let sdk,cliente,callback;
async function carregar(doc){
 if(globalThis.google?.accounts?.id)return globalThis.google.accounts.id;
 if(!sdk)sdk=new Promise((ok,fail)=>{const s=doc.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>globalThis.google?.accounts?.id?ok(globalThis.google.accounts.id):fail(new Error());s.onerror=fail;doc.head.append(s);}).catch(e=>{sdk=null;throw e;});
 return sdk;
}
export async function montarLoginGoogle(target,client,onCredential,atual=()=>target.isConnected){
 if(!target)return;
 if(!client){target.textContent='O login ainda não foi configurado neste ambiente.';return;}
 try{const g=await carregar(target.ownerDocument);if(!target.isConnected||!atual())return;
  callback=r=>{if(target.isConnected&&atual())void onCredential(r.credential);};
  if(cliente!==client){g.initialize({client_id:client,auto_select:false,callback:r=>callback?.(r)});cliente=client;}
  g.renderButton(target,{type:'standard',text:'signin_with',size:'large',width:240});
 }catch{if(target.isConnected)target.textContent='Não foi possível carregar o login Google. Confira a conexão e tente novamente.';}
}
