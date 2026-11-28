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
    const label=document.createElement('label');label.className='field';label.textContent='Código da demonstração';
    const input=document.createElement('input');input.type='password';input.autocomplete='off';input.maxLength=128;input.setAttribute('aria-label','Código da demonstração');label.append(input);
    const status=document.createElement('p');status.setAttribute('role','status');
    const button=document.createElement('button');button.className='btn btn-primary';button.type='button';
    button.textContent=portal==='ALUNO'?'Entrar como aluna fictícia':'Entrar como equipe fictícia';
    button.onclick=async()=>{
      button.disabled=true;status.textContent='';
      try{const r=await originalFetch('/__demo/liberar',{method:'POST',credentials:'include',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({codigo:input.value})});
        input.value='';if(!r.ok){status.textContent='Confira o código da demonstração.';return;}await callback?.({credential:'DEMONSTRACAO_'+portal});
      }catch{status.textContent='Não foi possível conectar. Tente novamente.';}finally{button.disabled=false;}
    };element.replaceChildren(label,button,status);
  },
}}};
const banner=document.createElement('aside');banner.setAttribute('aria-label','Demonstração para a Congregação');banner.className='demo-congregacao';
banner.innerHTML='<strong>GRADIP BETA · Piloto de trancamento</strong><span>Dados fictícios · acesso demonstrativo · nenhum pedido ou e-mail real</span>';
document.body.prepend(banner);
new ResizeObserver(()=>document.documentElement.style.setProperty('--demo-altura',banner.offsetHeight+'px')).observe(banner);
