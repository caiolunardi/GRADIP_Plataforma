// Janela flutuante sobre a página. Roda na aba do Júpiter ou do portal, mas só
// cuida da moldura: abrir, mover, minimizar e fechar. O conteúdo mora no quadro
// (painel.html), que a página não consegue ler. Da página, lê só o tema (claro ou escuro)
// do portal, para acompanhá-lo.
(()=>{
 if(globalThis.gradipJanela)return;
 const NOME='gradip-bridge-janela',MARGEM=12;
 let host=null,caixa=null,quadro=null,posicao=null,mini=false;
 const avisar=m=>{try{chrome.runtime.sendMessage(m)?.catch?.(()=>{});}catch{/* extensão recarregada */}};
 const pintar=t=>{if(caixa&&(t==='light'||t==='dark'))caixa.style.colorScheme=t;};
 const temaDaPagina=()=>location.hostname==='uspdigital.usp.br'?null:document.documentElement.dataset.theme;
 // Trocou o tema no portal: pinta já e avisa as outras janelas.
 const olho=new MutationObserver(()=>{const t=temaDaPagina();if(t){pintar(t);avisar({tipo:'tema',tema:t});}});
 const limitar=()=>{
  if(!caixa)return;
  if(mini||!posicao){caixa.style.left=caixa.style.top='';return;}
  const l=caixa.offsetWidth,a=caixa.offsetHeight;
  caixa.style.left=Math.max(MARGEM,Math.min(posicao.x,innerWidth-l-MARGEM))+'px';caixa.style.top=Math.max(MARGEM,Math.min(posicao.y,innerHeight-Math.min(a,120)-MARGEM))+'px';
  caixa.style.maxHeight=`calc(100vh - ${caixa.offsetTop+MARGEM}px)`;
 };
 function abrir(inicial,tema){
  if(host)return;
  // Sobra de uma versão anterior da extensão, recarregada com a aba aberta.
  document.querySelectorAll(NOME).forEach(e=>e.remove());
  posicao=inicial??null;mini=false;host=document.createElement(NOME);const raiz=host.attachShadow({mode:'closed'}),estilo=new CSSStyleSheet();
  estilo.replaceSync(`
   .janela{all:initial;position:fixed;z-index:2147483647;top:${MARGEM}px;right:20px;width:min(384px,calc(100vw - ${2*MARGEM}px));height:220px;max-height:calc(100vh - ${2*MARGEM}px);border-radius:18px;overflow:hidden;box-sizing:border-box;
    color-scheme:light dark;background:light-dark(rgba(247,250,253,.84),rgba(9,20,29,.82));border:1px solid light-dark(rgba(15,40,70,.18),rgba(255,255,255,.16));backdrop-filter:blur(22px) saturate(150%);box-shadow:0 24px 60px rgba(8,20,32,.38),0 2px 8px rgba(8,20,32,.22)}
   .janela[style*="left"]{right:auto}
   .janela.mini{top:auto;right:22px;bottom:22px;border-radius:99px;max-width:calc(100vw - 44px)}
   iframe{all:initial;display:block;width:100%;height:100%;border:0;background:transparent;color-scheme:inherit}
   .alca{all:initial;position:absolute;inset:0 92px auto 0;height:58px;cursor:grab;touch-action:none}.alca:active{cursor:grabbing}.mini .alca{display:none}
   @media(prefers-reduced-transparency:reduce){.janela{background:light-dark(#f5f6f7,#081219);backdrop-filter:none}}
   @media(prefers-reduced-motion:no-preference){.janela{animation:surgir .17s ease-out;transform-origin:top right}.janela.mini{transform-origin:bottom right}@keyframes surgir{from{opacity:0;transform:scale(.94) translateY(-8px)}}}
   @media print{.janela{display:none}}`);
  raiz.adoptedStyleSheets=[estilo];
  caixa=document.createElement('div');caixa.className='janela';
  quadro=document.createElement('iframe');quadro.title='GRADIP Bridge';quadro.src=chrome.runtime.getURL('painel.html');
  caixa.append(quadro,alca());raiz.append(caixa);document.documentElement.append(host);limitar();
  pintar(temaDaPagina()??tema);if(temaDaPagina()!==null)olho.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  addEventListener('message',ouvir);addEventListener('keydown',tecla);addEventListener('resize',limitar);
 }
 function fechar(){
  if(!host)return;
  olho.disconnect();host.remove();host=caixa=quadro=null;removeEventListener('message',ouvir);removeEventListener('keydown',tecla);removeEventListener('resize',limitar);
  avisar({tipo:'fechou'});
 }
 // Esc fecha a janela, menos quando a própria página está com um diálogo aberto.
 function tecla(e){
  if(e.key!=='Escape'||e.defaultPrevented)return;
  if([...document.querySelectorAll('dialog[open],[aria-modal="true"],.ui-dialog')].some(d=>d.getClientRects().length))return;
  fechar();
 }
 // Faixa transparente sobre o topo da janela, sem cobrir os botões. Fica fora do
 // quadro para o movimento não depender dele, que se mexe junto.
 function alca(){
  const a=document.createElement('div');a.className='alca';let de=null;
  const passo=e=>{posicao={x:de.left+e.clientX-de.x,y:de.top+e.clientY-de.y};limitar();};
  const fim=e=>{if(!de)return;if(e.type==='pointerup')passo(e);de=null;if(posicao){posicao={x:caixa.offsetLeft,y:caixa.offsetTop};avisar({tipo:'posicao',...posicao});}};
  a.addEventListener('pointerdown',e=>{if(e.button)return;const r=caixa.getBoundingClientRect();de={x:e.clientX,y:e.clientY,left:r.left,top:r.top};a.setPointerCapture(e.pointerId);e.preventDefault();});
  a.addEventListener('pointermove',e=>{if(de)passo(e);});a.addEventListener('pointerup',fim);a.addEventListener('pointercancel',fim);
  return a;
 }
 const numero=(v,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):min;
 function ouvir(e){
  // Só o quadro da própria extensão manda na janela; a página, não.
  if(!quadro||e.source!==quadro.contentWindow||e.origin!==new URL(chrome.runtime.getURL('')).origin)return;
  const m=e.data;
  if(m?.tipo==='fechar')fechar();
  else if(m?.tipo==='tema')pintar(m.tema);
  else if(m?.tipo==='tamanho'){
   mini=m.mini===true;caixa.classList.toggle('mini',mini);caixa.style.maxHeight='';
   caixa.style.width=mini?numero(m.largura,60,380)+2+'px':'';caixa.style.height=numero(m.altura,40,4000)+2+'px';limitar();
  }
 }
 globalThis.gradipJanela={abrir,alternar(p,t){if(host){fechar();return false;}abrir(p,t);return true;}};
})();
