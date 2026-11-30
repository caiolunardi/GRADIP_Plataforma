// Botões oficiais do Google, com um dispatcher para cada ponto de entrada.
let sdk,cliente,servico,sequencia=0;
const botoes=new Map(),documentos=new WeakSet();
async function carregar(doc){
 if(globalThis.google?.accounts?.id)return globalThis.google.accounts.id;
 if(!sdk)sdk=new Promise((ok,fail)=>{const s=doc.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>globalThis.google?.accounts?.id?ok(globalThis.google.accounts.id):fail(new Error());s.onerror=fail;doc.head.append(s);}).catch(e=>{sdk=null;throw e;});
 return sdk;
}
function limpar(){for(const [id,b] of botoes)if(!b.target.isConnected||!b.atual()){b.observer?.disconnect();botoes.delete(id);}}
function desenhar(b){
 const largura=Math.min(320,Math.max(200,Math.floor(b.target.clientWidth||240))),tema=b.target.ownerDocument.documentElement.getAttribute('data-theme')==='dark'?'filled_black':'outline';
 if(b.largura===largura&&b.tema===tema)return;b.largura=largura;b.tema=tema;
 b.target.replaceChildren();b.g.renderButton(b.target,{type:'standard',text:'continue_with',size:'large',theme:tema,shape:'pill',logo_alignment:'left',locale:'pt-BR',width:largura,state:b.id});
}
export async function montarLoginGoogle(target,client,onCredential,atual=()=>target.isConnected){
 if(!target)return;target.classList.add('google-login');
 if(!client){target.textContent='O login ainda não foi configurado neste ambiente.';return;}
 try{const g=await carregar(target.ownerDocument);if(!target.isConnected||!atual())return;
  limpar();for(const [id,b] of botoes)if(b.target===target){b.observer?.disconnect();botoes.delete(id);}
  if(cliente!==client||servico!==g){for(const b of botoes.values())b.observer?.disconnect();botoes.clear();g.initialize({client_id:client,auto_select:false,button_auto_select:false,ux_mode:'popup',callback:r=>{
   limpar();const b=botoes.get(r.state);if(!b||b.recebendo||typeof r.credential!=='string')return;b.recebendo=true;
   void Promise.resolve().then(()=>b.onCredential(r.credential)).catch(()=>{if(b.target.isConnected&&b.atual())b.target.textContent='Não foi possível concluir o login. Recarregue a página para tentar novamente.';}).finally(()=>{b.recebendo=false;});
  }});cliente=client;servico=g;}
  const b={id:'gradip-google-'+(++sequencia),target,atual,onCredential,g};botoes.set(b.id,b);desenhar(b);
  const doc=target.ownerDocument;if(!documentos.has(doc)){documentos.add(doc);doc.addEventListener('gradipthemechange',()=>{limpar();for(const b of botoes.values())if(b.target.ownerDocument===doc)desenhar(b);});}
  if(globalThis.ResizeObserver){b.observer=new ResizeObserver(()=>{limpar();if(botoes.has(b.id))desenhar(b);});b.observer.observe(target);}
 }catch{if(target.isConnected&&atual()){target.textContent='Não foi possível carregar o login Google. ';const retry=target.ownerDocument.createElement('button');retry.type='button';retry.className='btn btn-secondary';retry.textContent='Tentar carregar login';retry.addEventListener('click',()=>{void montarLoginGoogle(target,client,onCredential,atual);});target.append(retry);}}
}
