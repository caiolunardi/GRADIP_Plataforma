// Executar no ALUNO, no MESMO perfil Chrome que fez o login EQUIPE de teste.
(async()=>{
 'use strict';
 if(location.origin!=='https://gradip-plataforma-beta.gradip-usp.workers.dev'){console.log(JSON.stringify({isolamento_portais_p3:'INTERROMPIDO',motivo:'ABRA_PORTAL_ALUNO_NO_MESMO_PERFIL'}));return;}
 const id='gradip-h09-p3';if(document.getElementById(id)){console.log('O resultado H09 ja esta nesta guia.');return;}
 const p=document.createElement('section');p.id=id;Object.assign(p.style,{position:'fixed',inset:'24px 12px auto',margin:'auto',maxWidth:'650px',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'24px',border:'3px solid #025395',font:'16px/1.5 sans-serif'});
 const h=document.createElement('h2');h.textContent='GRADIP: isolamento dos portais';h.style.color='#172b4d';p.appendChild(h);
 const out=document.createElement('textarea');out.readOnly=true;Object.assign(out.style,{width:'100%',height:'160px',color:'#172b4d',background:'#f4f7fa'});p.appendChild(out);const aviso=document.createElement('p');aviso.style.color='#172b4d';p.appendChild(aviso);
 const copiar=document.createElement('button');copiar.textContent='Copiar resultado H09';copiar.onclick=async()=>{try{await navigator.clipboard.writeText(out.value);}catch{out.focus();out.select();}};p.appendChild(copiar);document.body.appendChild(p);
 const r={isolamento_portais_p3:'INTERROMPIDO',h09:'PENDENTE',http:null,erro:null,credenciais:'COOKIE_HTTPONLY_DO_NAVEGADOR'};
 try{const resposta=await fetch('https://gradip-banco-homologacao.gradip-usp.workers.dev/api/navegacao',{method:'POST',credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1','content-type':'application/json'},body:JSON.stringify({eventos:[]}),signal:AbortSignal.timeout(30000)});const j=await resposta.json();r.http=resposta.status;r.erro=typeof j.erro==='string'&&/^[A-Z0-9_]{1,80}$/.test(j.erro)?j.erro:null;if(resposta.status===403&&r.erro==='PORTAL_DIVERGENTE'){r.isolamento_portais_p3='OK';r.h09='OK';}}catch{r.erro='FALHA_DE_TRANSPORTE_OU_JSON';}
 out.value=JSON.stringify(r);console.log(out.value);aviso.textContent=r.h09==='OK'?'H09 passou. Copie este JSON. Volte a guia EQUIPE, marque a confirmacao H09 e encerre a sessao.':'Copie o JSON. Volte a EQUIPE e use Interromper e sair para encerrar a sessao.';
})();
