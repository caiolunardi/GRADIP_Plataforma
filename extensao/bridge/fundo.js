// O ícone da barra abre e fecha a janela flutuante no Júpiter e no portal. Ela é
// refeita quando a página muda, porque a navegação apaga tudo o que há na aba.
// Quais abas estão com ela aberta fica em chrome.storage.session: só na memória
// do navegador, longe das páginas e apagado quando ele fecha.
import {PORTAL,consultarConta,consultarRegras} from './portal.js';
import {TELA_DO_HISTORICO,ehLogin,podeLer} from './captura.js';
const cabe=url=>podeLer(url)||!!url?.startsWith(PORTAL+'/');
const chave=id=>'janela-'+id,esquecer=id=>chrome.storage.session.remove([chave(id),'dados-'+id]);
const lembrar=(id,v={})=>chrome.storage.session.set({[chave(id)]:v});

// A janela tem o tema do portal, também no Júpiter. Sem aba do portal, vale o
// último visto; sem nenhum, o do computador.
const TEMAS=['light','dark'];
async function temaDoPortal(){
 for(const a of await chrome.tabs.query({url:PORTAL+'/*'})){
  const [r]=await chrome.scripting.executeScript({target:{tabId:a.id},func:()=>document.documentElement.dataset.theme}).catch(()=>[]);
  if(TEMAS.includes(r?.result)){await chrome.storage.session.set({tema:r.result});return r.result;}
 }
 return (await chrome.storage.session.get('tema')).tema??null;
}
async function naAba(id,alternar,posicao){
 const tema=await temaDoPortal().catch(()=>null);
 await chrome.scripting.executeScript({target:{tabId:id},files:['janela.js']});
 const [r]=await chrome.scripting.executeScript({target:{tabId:id},args:[alternar,posicao??null,tema],func:(a,p,t)=>a?globalThis.gradipJanela.alternar(p,t):(globalThis.gradipJanela.abrir(p,t),true)});
 return r?.result;
}
chrome.action.onClicked.addListener(async aba=>{
 if(cabe(aba.url)){if(await naAba(aba.id,true).catch(()=>false))await lembrar(aba.id);return;}
 if(ehLogin(aba.url)){await avisoNoLogin(aba.id);await chrome.action.openPopup?.().catch(()=>{});return;}
 // Em outro site, leva ao Júpiter e abre lá.
 const [j]=(await chrome.tabs.query({url:'https://uspdigital.usp.br/jupiterweb/*',windowId:aba.windowId})).filter(a=>podeLer(a.url));
 if(j){await chrome.tabs.update(j.id,{active:true});await lembrar(j.id);await naAba(j.id,false).catch(()=>{});}
 else{const nova=await chrome.tabs.create({url:TELA_DO_HISTORICO});await lembrar(nova.id);}
});
// Na tela de login do Júpiter a extensão não entra: o ícone mostra só um aviso.
const avisoNoLogin=id=>chrome.action.setPopup({tabId:id,popup:'aviso.html'}).catch(()=>{});
chrome.tabs.onUpdated.addListener(async(id,mudou,aba)=>{
 if(ehLogin(aba.url)){await avisoNoLogin(id);return;}
 if(mudou.status!=='complete')return;
 if(!cabe(aba.url)){await esquecer(id);return;}
 await chrome.action.setPopup({tabId:id,popup:''}).catch(()=>{});
 const v=(await chrome.storage.session.get(chave(id)))[chave(id)];
 if(v)await naAba(id,false,v.x===undefined?null:v).catch(()=>{});
});
chrome.tabs.onRemoved.addListener(esquecer);
const PEDIDOS={conta:consultarConta,regras:consultarRegras};
chrome.runtime.onMessage.addListener((m,de,responder)=>{
 if(de.id!==chrome.runtime.id||!de.tab)return;
 if(m?.tipo==='portal'){
  // Só a janela da extensão pede; o script que roda na página, não.
  if(!de.url?.startsWith(chrome.runtime.getURL('painel.html'))||!Object.hasOwn(PEDIDOS,m.pedido))return;
  PEDIDOS[m.pedido]().then(resultado=>responder({resultado}),e=>responder({codigo:e.codigo??'FALHA'}));return true;
 }
 if(m?.tipo==='tema'){if(TEMAS.includes(m.tema)&&de.tab.url?.startsWith(PORTAL+'/'))chrome.storage.session.set({tema:m.tema});return;}
 if(m?.tipo==='fechou')esquecer(de.tab.id);
 else if(m?.tipo==='posicao'&&Number.isFinite(m.x)&&Number.isFinite(m.y))lembrar(de.tab.id,{x:m.x,y:m.y});
});
