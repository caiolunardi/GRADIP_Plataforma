// Token Google somente em memoria; a continuacao vem do checkpoint D1 privado.
(()=>{
 'use strict';
 const CLIENTE=__CLIENTE_JSON__,PLANO=__PLANO_JSON__,ALTERAR=__ALTERAR_ASSINATURA_JS__,ALUNO_SCRIPT=__ALUNO_SCRIPT_JSON__;
 const ORIGEM='https://gradip-servidores-beta.gradip-usp.workers.dev',API='https://gradip-banco-homologacao.gradip-usp.workers.dev/api/',ID='gradip-autenticacao-p3',KEY='__gradip_autenticacao_'+PLANO.lote;
 if(location.origin!==ORIGEM){console.log(JSON.stringify({assinatura_login_p3:'INTERROMPIDO',motivo:'ABRA_PORTAL_EQUIPE'}));return;}
 if(document.getElementById(ID)){console.log('O painel ja esta aberto. Continue nele; nao repita o login.');return;}
 const panel=document.createElement('section');panel.id=ID;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','GRADIP autenticacao P3');Object.assign(panel.style,{position:'fixed',inset:'16px 12px auto',margin:'auto',maxWidth:'680px',maxHeight:'90vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'22px',border:'3px solid #025395',borderRadius:'12px',font:'16px/1.5 sans-serif'});
 const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text??'';e.style.color='#172b4d';panel.appendChild(e);return e;};
 add('h2','GRADIP: H07 e login de controle');add('p','Use somente o Gmail de teste neste perfil Chrome. Mantenha esta guia aberta durante o checkpoint e a prova do portal ALUNO.');
 const state=add('p','Carregando Google...');state.setAttribute('aria-live','polite');state.style.fontWeight='bold';const googleButton=add('div');const out=add('textarea');out.readOnly=true;Object.assign(out.style,{width:'100%',height:'190px',color:'#172b4d',background:'#f4f7fa'});
 let phase=0,busy=false,credential=null,badAt=0,session=false,validade=0;
 const result={assinatura_login_p3:'EM_ANDAMENTO',h07:'PENDENTE',assinatura_alterada_bytes:1,checkpoint_d1:'PENDENTE',provas:[],sessao_encerrada:false};
 const code=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v)?v:null;
 const show=()=>{out.value=JSON.stringify(result);console.log(out.value);};
 const request=async(route,method,body,omit=false)=>{const r=await fetch(API+route,{method,credentials:omit?'omit':'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});const j=await r.json();return {status:r.status,j};};
 const expect=(etapa,r,status,motivo)=>{const ok=r.status===status&&(motivo?(r.j.erro??r.j.motivo)===motivo:status===202?r.j.aceitos===0:r.j.resposta==='SUCESSO');result.provas.push({etapa,http:r.status,resposta:code(r.j.resposta),erro:code(r.j.erro??r.j.motivo),ok});if(!ok)throw Error('RESPOSTA_DIVERGENTE');};
 const button=(text,fn)=>{const b=add('button',text);Object.assign(b.style,{margin:'4px',padding:'8px',color:'#172b4d',background:'#f4f7fa'});b.onclick=()=>run(fn);return b;};
 const confirmLabel=add('label');const confirm=document.createElement('input');confirm.type='checkbox';confirm.checked=false;confirmLabel.appendChild(confirm);const confirmText=document.createElement('span');confirmText.textContent=' Conferi no ALUNO: HTTP403 / PORTAL_DIVERGENTE. Agora posso sair da EQUIPE.';confirmText.style.color='#172b4d';confirmLabel.appendChild(confirmText);
 const sync=()=>{copyAluno.disabled=busy||phase!==2;logoutButton.disabled=busy||phase!==2||!confirm.checked;emergency.disabled=busy||!session;close.disabled=busy||session;};confirm.onchange=sync;
 async function run(fn){if(busy)return;busy=true;sync();try{await fn();}catch(e){credential=null;result.assinatura_login_p3='INTERROMPIDO';result.motivo=['RESPOSTA_DIVERGENTE','CONTA_DIVERGENTE','CREDENCIAL_AUSENTE','CHECKPOINT_NAO_POSTERIOR_A_PROVA','VINCULO_DIVERGENTE','TOKEN_PROXIMO_DO_VENCIMENTO'].includes(e?.message)?e.message:'FALHA_DE_TRANSPORTE_OU_RESPOSTA';phase=90;state.textContent=session?'Interrompido. Use Interromper e sair e copie o JSON.':'Interrompido. Copie o JSON para diagnostico; a credencial em memoria foi descartada.';}finally{busy=false;sync();show();}}
 const copyAluno=button('3. Copiar teste do ALUNO',async()=>{await navigator.clipboard.writeText(ALUNO_SCRIPT);state.textContent='Abra o portal ALUNO em OUTRA GUIA deste MESMO perfil Chrome e cole no Console. Mantenha a EQUIPE aberta. Nao entre pelo Google no ALUNO.';});
 const sair=async()=>{const r=await request('sessao','DELETE');expect('saida',r,200);session=false;credential=null;result.sessao_encerrada=true;};
 const logoutButton=button('5. Encerrar sessao e concluir',async()=>{await sair();phase=3;result.assinatura_login_p3='OK';state.textContent='Sessao encerrada. Copie este JSON e o H09 do ALUNO. Execute -Conferir no PowerShell.';});
 const emergency=button('Interromper e sair',async()=>{await sair();phase=90;result.assinatura_login_p3='INTERROMPIDO';state.textContent='Sessao encerrada. Envie os resultados para diagnostico.';});
 const copy=add('button','Copiar resultado EQUIPE');copy.onclick=async()=>{try{await navigator.clipboard.writeText(out.value);}catch{out.focus();out.select();}};const close=add('button','Descartar credencial e fechar');close.onclick=()=>{credential=null;delete globalThis[KEY];panel.remove();};document.body.appendChild(panel);
 globalThis[KEY]={continuar:async c=>{if(busy||phase!==1){console.log(JSON.stringify({continuacao_autenticacao_p3:'INTERROMPIDA',motivo:'PAINEL_NAO_AGUARDA_CHECKPOINT'}));return;}
  await run(async()=>{if(c?.lote!==PLANO.lote||c.h07_sem_mudanca!==true||!Number.isSafeInteger(c.confirmado_em_ms)||c.confirmado_em_ms<badAt||Date.now()-c.confirmado_em_ms>600000)throw Error('CHECKPOINT_NAO_POSTERIOR_A_PROVA');if(Date.now()>=validade-60000)throw Error('TOKEN_PROXIMO_DO_VENCIMENTO');
   result.checkpoint_d1='OK';let r;try{r=await request('sessao','POST',{credencial:credential});}finally{credential=null;}
   // Se o servidor respondeu login200, manter saida de emergencia disponivel.
   if(r.status===200)session=true;expect('login_valido',r,200);if(r.j.portal!=='EQUIPE'||r.j.vinculacao!=='MANUAL'||r.j.vinculada!==true)throw Error('VINCULO_DIVERGENTE');
   expect('cookie_na_equipe',await request('navegacao','POST',{eventos:[]}),202);phase=2;state.textContent='Login de controle OK. Clique 3. Copiar teste do ALUNO. Abra o ALUNO em outra guia do MESMO perfil e cole; depois volte aqui.';
  });
 }};
 const receive=async entry=>{if(busy||phase!==0)return;credential=entry?.credential;entry=null;await run(async()=>{
  if(typeof credential!=='string')throw Error('CREDENCIAL_AUSENTE');const payload=JSON.parse(atob(credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.email!==PLANO.email)throw Error('CONTA_DIVERGENTE');validade=payload.exp*1000;
  let forged=ALTERAR(credential);let r;try{r=await request('sessao','POST',{credencial:forged},true);}finally{forged=null;}
  expect('assinatura_alterada',r,401,'ASSINATURA_INVALIDA');result.h07='OK';badAt=Date.now();phase=1;state.textContent='H07 recusou a assinatura alterada. Mantenha esta guia aberta. No PowerShell execute -Continuar; cole o codigo copiado AQUI neste mesmo Console. O token original fica apenas na memoria desta guia.';
 });};
 const init=()=>{try{google.accounts.id.initialize({client_id:CLIENTE,ux_mode:'popup',auto_select:false,login_hint:PLANO.email,callback:receive});google.accounts.id.renderButton(googleButton,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});state.textContent='1. Entre pelo Google com o Gmail de teste. Primeiro sera enviada apenas a assinatura alterada.';}catch{result.assinatura_login_p3='INTERROMPIDO';state.textContent='Google nao iniciou. Copie o resultado.';show();}};
 sync();if(window.google?.accounts?.id)init();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=init;s.onerror=()=>{result.assinatura_login_p3='INTERROMPIDO';show();};document.head.appendChild(s);}
})();
