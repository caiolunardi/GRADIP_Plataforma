// Carregado exclusivamente nos builds do laboratório. Sem OAuth externo.
const portal=document.documentElement.dataset.demoPortal;
const originalFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=(resource,options)=>{
  const u=new URL(typeof resource==='string'?resource:resource.url,location.href);
  if(u.origin==='https://demonstracao.exemplo.invalid')return originalFetch(location.origin+u.pathname+u.search,options);
  return originalFetch(resource,options);
};
let callback;
globalThis.google={accounts:{id:{
  initialize:op=>{callback=op.callback;},disableAutoSelect(){},
  renderButton:element=>{
    const intro=element.previousElementSibling;
    if(intro?.tagName==='P')intro.textContent='Use a conta fictícia desta demonstração.';
    const button=document.createElement('button');button.className='btn btn-primary';button.type='button';
    button.textContent=portal==='ALUNO'?'Entrar como aluna fictícia':'Entrar como equipe fictícia';
    button.onclick=()=>callback?.({credential:'DEMONSTRACAO_'+portal});element.replaceChildren(button);
  },
}}};
const banner=document.createElement('aside');banner.setAttribute('aria-label','Demonstração para a Congregação');banner.className='demo-congregacao';
banner.innerHTML='<strong>GRADIP · Piloto demonstrativo</strong><span>Dados fictícios · acesso simulado · nenhum pedido ou e-mail real</span>';
document.body.prepend(banner);
new ResizeObserver(()=>document.documentElement.style.setProperty('--demo-altura',banner.offsetHeight+'px')).observe(banner);
