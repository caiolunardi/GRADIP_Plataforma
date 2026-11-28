// Só roteamento da API no mesmo host e identificação BETA. O SDK Google é real.
const originalFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=(resource,options)=>{
 const u=new URL(typeof resource==='string'?resource:resource.url,location.href);
 return u.origin==='https://demonstracao.exemplo.invalid'?originalFetch(location.origin+u.pathname+u.search,options):originalFetch(resource,options);
};
const banner=document.createElement('aside');banner.setAttribute('aria-label','Piloto beta da Congregação');banner.className='demo-congregacao';
banner.innerHTML='<strong>GRADIP BETA · Piloto de trancamento</strong><span>Login Google · cadastro acadêmico de teste · sem efeito no Júpiter</span>';
document.body.prepend(banner);new ResizeObserver(()=>document.documentElement.style.setProperty('--demo-altura',banner.offsetHeight+'px')).observe(banner);
