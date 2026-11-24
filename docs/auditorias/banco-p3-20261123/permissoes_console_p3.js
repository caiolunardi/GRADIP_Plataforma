// Painel privado e temporario. Google valida a conta; segredos ficam em memoria.
(() => {
 'use strict';
 const CLIENTE=__CLIENTE_JSON__,PLANO=__PLANO_JSON__,ADMIN=__ADMIN_JSON__;
 const ORIGEM=ADMIN?'https://gradip-servidores-beta.gradip-usp.workers.dev':'https://gradip-plataforma-beta.gradip-usp.workers.dev';
 const API='https://gradip-banco-homologacao.gradip-usp.workers.dev/api/';
 const ID='gradip-permissoes-p3';
 if(location.origin!==ORIGEM){console.log(JSON.stringify({permissoes_p3:'INTERROMPIDO',motivo:'PORTAL_DIVERGENTE'}));return;}
 if(document.getElementById(ID)){console.log('O painel ja esta aberto; continue nele.');return;}
 const panel=document.createElement('section');panel.id=ID;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','GRADIP permissoes P3');
 Object.assign(panel.style,{position:'fixed',inset:'16px 12px auto',margin:'auto',maxWidth:'650px',maxHeight:'90vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'20px',border:'3px solid #025395',borderRadius:'12px',font:'16px/1.5 sans-serif'});
 const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text??'';e.style.color='#172b4d';panel.appendChild(e);return e;};
 add('h2',ADMIN?'GRADIP: administrador':'GRADIP: Gmail de teste');
 add('p',ADMIN?'Use o perfil Chrome do administrador. Conceda apenas depois da recusa inicial; revogue depois de conferir a leitura no outro perfil.':'Use o perfil Chrome isolado do Gmail de teste. Mantenha este painel aberto durante a concessao e a revogacao.');
 const state=add('p','Carregando Google...');state.setAttribute('aria-live','polite');state.style.fontWeight='bold';const googleButton=add('div');
 const out=add('textarea');out.readOnly=true;out.setAttribute('aria-label','Resultado');Object.assign(out.style,{width:'100%',height:'190px',boxSizing:'border-box',color:'#172b4d',background:'#f4f7fa'});
 const buttons=[];const button=(text,fn)=>{const b=add('button',text);b.disabled=true;Object.assign(b.style,{margin:'4px',color:'#172b4d',background:'#f4f7fa',border:'1px solid #8ea2b8',padding:'8px'});b.onclick=()=>run(fn);buttons.push(b);return b;};
 let phase=0,busy=false,session=false,version=null;
 const confirmLabel=add('label');confirmLabel.hidden=!ADMIN;
 const confirm=document.createElement('input');confirm.type='checkbox';confirm.checked=false;confirmLabel.appendChild(confirm);
 const confirmText=document.createElement('span');confirmText.textContent=' Confirmo: no perfil TESTE, Testar leitor terminou com leitura 200 e escrita 403. So entao revogar.';confirmLabel.appendChild(confirmText);
 confirm.onchange=()=>sync();
 const result={permissoes_p3:'EM_ANDAMENTO',painel:ADMIN?'ADMINISTRADOR':'GMAIL_TESTE',provas:[],sessao_encerrada:false};
 const code=v=>typeof v==='string'&&/^[A-Z0-9_:-]{1,90}$/.test(v)?v:null;
 const show=()=>{out.value=JSON.stringify(result);console.log(out.value);};
 const request=async(route,method,body)=>{const r=await fetch(API+route,{method,credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});let j;try{j=await r.json();}catch{throw Error('RESPOSTA_NAO_JSON');}return {status:r.status,j};};
 const op=(k,operation,data)=>request('operacoes/'+operation,'POST',{execucao_id:PLANO.exec[k],dados:data});
 const check=(label,r,status,motive)=>{const ok=r.status===status&&(motive?(r.j.motivo??r.j.erro)===motive:['SUCESSO','REPETICAO'].includes(r.j.resposta));result.provas.push({etapa:label,http:r.status,resposta:code(r.j.resposta),motivo:code(r.j.motivo??r.j.erro),ok});if(!ok)throw Error('RESPOSTA_DIVERGENTE');};
 const read=(k)=>op(k,'PES.PESSOA.ABRIR',{id:PLANO.pessoa});
 const write=(k,i)=>op(k,'PES.PESSOA.SALVAR',{id:PLANO.alvos[i],nome:'Pessoa Ficticia do Ensaio de Permissoes P3'});
 const logout=async()=>{const s=await request('sessao','DELETE');check('saida',s,200);session=false;result.sessao_encerrada=true;};
 const sync=()=>{for(const b of buttons)b.disabled=true;if(ADMIN){grant.disabled=busy||phase!==1;revoke.disabled=busy||![2,90].includes(phase)||(phase===2&&!confirm.checked);}else{reader.disabled=busy||phase!==1;revoked.disabled=busy||phase!==2;}cleanup.disabled=busy||!session||(ADMIN&&[2,90].includes(phase));close.disabled=busy||session||(ADMIN&&[2,90].includes(phase));};
 async function run(fn){if(busy)return;busy=true;sync();try{await fn();}catch(e){result.permissoes_p3='INTERROMPIDO';result.motivo=['RESPOSTA_DIVERGENTE','RESPOSTA_NAO_JSON','CONTA_DIVERGENTE','CREDENCIAL_AUSENTE','ATRIBUICAO_DIVERGENTE','REVOGACAO_DIVERGENTE','PESSOA_DIVERGENTE','VINCULO_DIVERGENTE'].includes(e?.message)?e.message:'FALHA_DE_TRANSPORTE';if(ADMIN&&phase===2)phase=90;else if(!ADMIN)phase=90;state.textContent=ADMIN&&[2,90].includes(phase)?'Interrompido. Use Revogar para retirar o perfil temporario. Se falhar, preserve o painel e envie o JSON.':'Interrompido. Copie o JSON; use Encerrar sessao se disponivel. Nao repita as provas.';}finally{busy=false;sync();show();}}
 const grant=button('2. Conceder leitor',async()=>{phase=90;version=1;const r=await op('conceder','ACE.ATRIBUICAO.CONCEDER',{id:PLANO.atribuicao,pessoa_id:PLANO.pessoa,modulo:'pes',perfil:'LEITOR',observacao:'Ensaio sintetico P3; revogar nesta rodada'});check('conceder_leitor',r,200);if(r.j.resultado?.id!==PLANO.atribuicao||r.j.resultado?.pessoa_id!==PLANO.pessoa||r.j.resultado?.perfil_codigo!=='LEITOR'||r.j.resultado?.versao!==1)throw Error('ATRIBUICAO_DIVERGENTE');version=1;phase=2;state.textContent='PARE neste perfil. Volte ao perfil TESTE e clique 3. Testar leitor. Quando leitura 200 e escrita 403 passarem, volte aqui, marque a confirmacao e revogue.';});
 const revoke=button('4. Revogar leitor',async()=>{const r=await op('revogar','ACE.ATRIBUICAO.REVOGAR',{id:PLANO.atribuicao,versao:version??1,motivo:'Encerramento do ensaio sintetico P3 de permissoes'});check('revogar_leitor',r,200);if(r.j.resultado?.id!==PLANO.atribuicao||r.j.resultado?.versao!==2||!r.j.resultado?.revogada_em)throw Error('REVOGACAO_DIVERGENTE');phase=3;await logout();result.permissoes_p3=result.motivo?'RETIRADA_CONFIRMADA_APOS_INTERRUPCAO':'OK';state.textContent='Perfil removido e administrador saiu. No perfil TESTE, clique Conferir revogacao e entre novamente pelo Google.';});
 const reader=button('3. Testar leitor',async()=>{const r=await read('com_leitura');check('leitura_com_perfil',r,200);if(r.j.resultado?.id!==PLANO.pessoa)throw Error('PESSOA_DIVERGENTE');check('escrita_com_leitor',await write('com_escrita',1),403,'PERFIL_SEM_OPERACAO');phase=2;state.textContent='Leitura permitida e escrita recusada. No perfil ADMINISTRADOR, revogue o leitor; depois volte aqui.';});
 const revoked=button('5. Conferir revogacao',async()=>{check('leitura_cookie_antigo',await read('revogada_leitura'),403,'PERFIL_SEM_OPERACAO');check('sessao_cookie_antigo',await request('navegacao','POST',{eventos:[]}),401,'SESSAO_INVALIDA');phase=3;state.textContent='Sessao antiga recusada. Clique novamente no botao Google com o mesmo Gmail de teste para concluir.';});
 const cleanup=button('Encerrar sessao',async()=>{await logout();phase=99;result.permissoes_p3='INTERROMPIDO';state.textContent='Sessao encerrada. Se houve concessao, o administrador ainda deve revogar o leitor.';});
 const copy=add('button','Copiar resultado');copy.onclick=async()=>{try{await navigator.clipboard.writeText(out.value);}catch{out.focus();out.select();}};
 const close=add('button','Fechar');close.onclick=()=>panel.remove();document.body.appendChild(panel);
 // Mostra apenas controles apropriados a cada perfil.
 grant.hidden=!ADMIN;revoke.hidden=!ADMIN;reader.hidden=ADMIN;revoked.hidden=ADMIN;
 const receive=async entry=>{let credential=entry?.credential;entry=null;if(busy||(!ADMIN&&![0,3].includes(phase))||(ADMIN&&phase!==0)){credential=null;return;}
 await run(async()=>{try{
  if(typeof credential!=='string')throw Error('CREDENCIAL_AUSENTE');
  // Conferencia local evita escolher outra conta; o Worker valida assinatura e claims.
  const payload=JSON.parse(atob(credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(payload.email!==(ADMIN?PLANO.admin_email:PLANO.email))throw Error('CONTA_DIVERGENTE');
  const r=await request('sessao','POST',{credencial:credential});credential=null;check(phase===3?'novo_login':'login',r,200);
  session=true;result.sessao_encerrada=false;
  if(r.j.portal!==(ADMIN?'EQUIPE':'ALUNO')||r.j.vinculacao!=='MANUAL'||r.j.vinculada!==true)throw Error('VINCULO_DIVERGENTE');
  if(ADMIN){phase=1;state.textContent='Administrador conectado. Aguarde as recusas no perfil TESTE e clique Conceder leitor.';}
  else if(phase===0){check('leitura_sem_perfil',await read('sem_leitura'),403,'PERFIL_SEM_OPERACAO');check('escrita_sem_perfil',await write('sem_escrita',0),403,'PERFIL_SEM_OPERACAO');phase=1;state.textContent='Recusas iniciais OK. No outro perfil Chrome, abra o painel ADMINISTRADOR e conceda leitor. Depois clique Testar leitor aqui.';}
  else{check('leitura_novo_login_sem_perfil',await read('novo_login_leitura'),403,'PERFIL_SEM_OPERACAO');await logout();phase=4;result.permissoes_p3='OK';state.textContent='Bloco concluido. Copie este JSON e o do administrador; depois execute a conferencia PowerShell.';}
 }finally{credential=null;}});};
 const init=()=>{try{google.accounts.id.initialize({client_id:CLIENTE,ux_mode:'popup',auto_select:false,login_hint:ADMIN?PLANO.admin_email:PLANO.email,callback:receive});google.accounts.id.renderButton(googleButton,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});state.textContent='Entre com a conta deste painel pelo botao Google.';}catch{result.permissoes_p3='INTERROMPIDO';state.textContent='Google nao iniciou. Copie o JSON.';show();}};
 sync();if(window.google?.accounts?.id)init();else{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=init;script.onerror=()=>{result.permissoes_p3='INTERROMPIDO';show();};document.head.appendChild(script);}
})();
