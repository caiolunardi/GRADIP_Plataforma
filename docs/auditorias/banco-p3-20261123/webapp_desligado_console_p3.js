// Preflight de transporte do Web App com ENVIO_DIRETO ausente/desligado.
// Um POST vazio, sem cookie/token/bilhete/arquivo. URL substituida localmente.
(() => {
 'use strict';
 const WEBAPP=__WEBAPP_JSON__;
 const ORIGEM='https://gradip-servidores-beta.gradip-usp.workers.dev';
 const logs=r=>console.log(JSON.stringify(r));
 if(location.origin!==ORIGEM){logs({webapp_desligado_p3:'INTERROMPIDO',motivo:'ABRA_O_PORTAL_DOS_SERVIDORES'});return;}
 let alvo;
 try{alvo=new URL(WEBAPP);}catch{logs({webapp_desligado_p3:'INTERROMPIDO',motivo:'URL_INVALIDA'});return;}
 if(alvo.protocol!=='https:'||alvo.hostname!=='script.google.com'||alvo.port||alvo.username||alvo.password||alvo.search||alvo.hash||!/^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]{20,}\/exec$/.test(alvo.pathname)){
   logs({webapp_desligado_p3:'INTERROMPIDO',motivo:'USE_A_URL_GOOGLE_TERMINADA_EM_EXEC'});return;
 }
 const ID='gradip-ensaio-webapp-desligado-p3';if(document.getElementById(ID))return;
 const painel=document.createElement('section');painel.id=ID;painel.setAttribute('role','dialog');painel.setAttribute('aria-label','Teste do Web App de homologacao');
 Object.assign(painel.style,{position:'fixed',inset:'24px 16px auto',margin:'auto',maxWidth:'620px',maxHeight:'85vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'24px',border:'3px solid #025395',borderRadius:'12px',boxShadow:'0 8px 40px #0006',font:'16px/1.5 sans-serif'});
 const criar=(tag,texto)=>{const e=document.createElement(tag);if(texto)e.textContent=texto;painel.appendChild(e);return e;};
 criar('h2','GRADIP: teste do Web App');
 criar('p','Este teste envia uma requisicao vazia. O retorno esperado e ENVIO_DESLIGADO.');
 const estado=criar('p','Clique em Testar acesso.');estado.setAttribute('aria-live','polite');
 const testar=criar('button','Testar acesso');
 const saida=criar('textarea');saida.readOnly=true;saida.setAttribute('aria-label','Resultado resumido');Object.assign(saida.style,{width:'100%',height:'190px',font:'13px monospace',boxSizing:'border-box'});
 const copiar=criar('button','Copiar resultado');copiar.disabled=true;
 copiar.onclick=async()=>{try{await navigator.clipboard.writeText(saida.value);estado.textContent='Resultado copiado.';}catch{saida.focus();saida.select();estado.textContent='Pressione Ctrl+C para copiar.';}};
 const fechar=criar('button','Fechar');fechar.style.marginLeft='12px';fechar.onclick=()=>painel.remove();document.body.appendChild(painel);
 testar.onclick=async()=>{
   if(testar.disabled)return;testar.disabled=true;fechar.disabled=true;estado.textContent='Conferindo acesso e resposta do Web App...';
   const resumo={webapp_desligado_p3:'INTERROMPIDO',http:null,resposta_json:false,erro:null,credenciais:'OMITIDAS',conteudo_enviado:'JSON_VAZIO',arquivo_enviado:false};
   try{
     const r=await fetch(alvo.href,{method:'POST',credentials:'omit',redirect:'follow',cache:'no-store',headers:{'content-type':'text/plain;charset=utf-8'},body:'{}',signal:AbortSignal.timeout(30000)});
     resumo.http=r.status;resumo.redirecionado=r.redirected===true;
     let host=null;try{host=new URL(r.url).hostname;}catch{}
     resumo.host_final=['script.google.com','script.googleusercontent.com'].includes(host)?host:null;
     let b;try{b=await r.json();resumo.resposta_json=b!==null&&typeof b==='object'&&!Array.isArray(b);}catch{resumo.motivo='RESPOSTA_NAO_JSON';}
     resumo.erro=typeof b?.erro==='string'&&/^[A-Z0-9_:-]{1,100}$/.test(b.erro)?b.erro:null;
     if(r.status===200&&resumo.host_final&&b?.ok===false&&b.erro==='ENVIO_DESLIGADO')resumo.webapp_desligado_p3='OK';
     else if(!resumo.motivo)resumo.motivo='RESPOSTA_DIVERGENTE';
   }catch(e){resumo.motivo=e?.name==='TimeoutError'?'TEMPO_ESGOTADO':'FALHA_DE_REDE_OU_CORS';}
   finally{fechar.disabled=false;saida.value=JSON.stringify(resumo);copiar.disabled=false;estado.textContent=resumo.webapp_desligado_p3==='OK'?'Acesso conferido; envio permanece desligado.':'Copie o resultado para diagnostico.';logs(resumo);}
 };
})();
