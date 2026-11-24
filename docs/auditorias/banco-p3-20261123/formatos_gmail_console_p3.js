// H-46/E-4 agrupados. Configuracao privada preenchida no PC; nao publicar gerado.
(() => {
 'use strict';
 const CLIENTE=__CLIENTE_JSON__,WEBAPP=__WEBAPP_JSON__,PLANO=__PLANO_JSON__;
 const F=__FIXTURES_JS__;
 const guardaPaginaOriginal=__GUARDA_ORIGINAL_JS__;
 const ORIGEM='https://gradip-plataforma-beta.gradip-usp.workers.dev',WORKER='https://gradip-banco-homologacao.gradip-usp.workers.dev';
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
 const seguro=v=>typeof v==='string'&&/^[A-Z0-9_:-]{1,100}$/.test(v)?v:null;
 const configOk=PLANO&&uuid(PLANO.pessoa)&&/^[^\s@]{1,64}@gmail\.com$/.test(PLANO.email)&&Array.isArray(PLANO.casos)&&PLANO.casos.length===7&&F.casos.every((c,i)=>PLANO.casos[i]&&PLANO.casos[i].caso===c.caso&&['documento','bilhete','execucao'].every(k=>uuid(PLANO.casos[i][k])))&&new Set(PLANO.casos.flatMap(c=>[c.documento,c.bilhete,c.execucao])).size===21;
 let alvo;try{alvo=new URL(WEBAPP);}catch{}
 if(location.origin!==ORIGEM||!configOk||!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(CLIENTE)||!alvo||alvo.protocol!=='https:'||alvo.hostname!=='script.google.com'||alvo.port||alvo.username||alvo.password||alvo.search||alvo.hash||!/^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]{20,}\/exec$/.test(alvo.pathname)){console.log(JSON.stringify({formatos_gmail_p3:'INTERROMPIDO',motivo:'PORTAL_OU_CONFIGURACAO_INVALIDOS'}));return;}
 const ID='gradip-formatos-p3';if(document.getElementById(ID))return;
 const painel=document.createElement('section');painel.id=ID;painel.setAttribute('role','dialog');painel.setAttribute('aria-label','Bateria de formatos e tamanhos');Object.assign(painel.style,{position:'fixed',inset:'16px 10px auto',margin:'auto',maxWidth:'680px',maxHeight:'92vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'20px',border:'3px solid #025395',borderRadius:'12px',font:'16px/1.5 sans-serif'});
 const criar=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;painel.appendChild(e);return e;};
 criar('h2','GRADIP: formatos e tamanhos em uma bateria');
 criar('p','Serão gerados arquivos fictícios: PNG, JPEG, HTML com nome PDF, PDFs de 1/5/9,9 MiB e recusa de 10,1 MiB. Cinco novos arquivos válidos serão criados no Drive de homologação. Não selecione arquivos pessoais.');
 const label=criar('label'),isolado=document.createElement('input');isolado.type='checkbox';label.appendChild(isolado);label.appendChild(document.createTextNode(' Confirmo: apenas o Gmail de teste está neste perfil, sem acesso ao Drive ou Apps Script institucional.'));
 const estado=criar('p','Abra ENVIO_DIRETO = ABERTO no Apps Script institucional, salve, marque a confirmação e entre com o Gmail de teste.');estado.setAttribute('aria-live','polite');
 const googleBotao=criar('div'),saida=criar('textarea');saida.readOnly=true;saida.setAttribute('aria-label','Resultado da bateria');Object.assign(saida.style,{width:'100%',height:'260px',font:'12px monospace',boxSizing:'border-box'});
 const off=criar('button','Conferir envio desligado');off.disabled=true;
 const copiar=criar('button','Copiar resultado');copiar.disabled=true;copiar.onclick=async()=>{try{await navigator.clipboard.writeText(saida.value);}catch{saida.focus();saida.select();}};
 const fechar=criar('button','Fechar');fechar.onclick=()=>painel.remove();document.body.appendChild(painel);
 let ocupado=false,finalizado=false,resumo=null;
 const mostrar=()=>{saida.value=JSON.stringify(resumo);copiar.disabled=false;console.log(saida.value);};
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const worker=async(method,path,body)=>{
  const r=await fetch(WORKER+path,{method,credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(45000)});
  let j;try{j=await r.json();}catch{throw Error('WORKER_NAO_JSON');}return {status:r.status,j};
 };
 const web=async body=>{
  const inicio=performance.now();const r=await fetch(alvo.href,{method:'POST',credentials:'omit',redirect:'follow',cache:'no-store',headers:{'content-type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:AbortSignal.timeout(180000)});
  let host=null;try{host=new URL(r.url).hostname;}catch{}
  if(!['script.google.com','script.googleusercontent.com'].includes(host))throw Error('WEBAPP_DESTINO_DIVERGENTE');
  let j;try{j=await r.json();}catch{throw Error('WEBAPP_NAO_JSON');}return {status:r.status,j,tempo_ms:Math.round(performance.now()-inicio),host,redirecionado:r.redirected===true};
 };
 const emailToken=t=>{try{let p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'='))).email;}catch{return null;}};
 const erro=e=>['ESCOLHA_O_GMAIL_DE_TESTE','ENVIO_NAO_ABERTO','LOGIN_NAO_CONFIRMADO','BILHETE_JA_EMITIDO_PRESERVE_PLANO','BILHETE_NAO_CONFIRMADO','RESPOSTA_DE_CASO_DIVERGENTE','WEBAPP_DESTINO_DIVERGENTE','WEBAPP_NAO_JSON','WORKER_NAO_JSON'].includes(e?.message)?e.message:'FALHA_DE_TRANSPORTE_OU_RESPOSTA';
 const receber=async entrada=>{
  if(ocupado||finalizado)return;if(!isolado.checked){estado.textContent='Confirme o perfil isolado antes do login.';return;}
  ocupado=true;fechar.disabled=true;isolado.disabled=true;
  let credencial=typeof entrada?.credential==='string'?entrada.credential:null;entrada=null;let sair=false;
  resumo={formatos_gmail_p3:'INTERROMPIDO',login_p3:'PENDENTE',gmail_teste_conferido:false,perfil_isolado_sem_acesso_institucional:'DECLARADO_PELO_RESPONSAVEL',unidade_tamanhos:'MiB_1048576_BYTES',casos:[],sessao_encerrada:false,fechamento_envio_p3:'PENDENTE',conferencia_d1_drive:'PENDENTE'};
  try{
   if(!credencial||emailToken(credencial)!==PLANO.email)throw Error('ESCOLHA_O_GMAIL_DE_TESTE');resumo.gmail_teste_conferido=true;
   const aberto=await web({});Object.assign(resumo,{abertura_http:aberto.status,abertura_erro:seguro(aberto.j?.erro)});
   if(aberto.status!==200||aberto.j?.ok!==false||aberto.j.erro!=='PEDIDO_INVALIDO')throw Error('ENVIO_NAO_ABERTO');
   sair=true;const login=await worker('POST','/api/sessao',{credencial});credencial=null;
   Object.assign(resumo,{login_http:login.status,login_erro:seguro(login.j?.erro??login.j?.motivo),vinculacao:seguro(login.j?.vinculacao)});
   if(login.status!==200||login.j?.resposta!=='SUCESSO'||login.j.portal!=='ALUNO'||login.j.vinculacao!=='MANUAL'||login.j.vinculada!==true)throw Error('LOGIN_NAO_CONFIRMADO');
   resumo.login_p3='LOGIN_CONFIRMADO';resumo.identidade_google='VALIDADA_PELO_WORKER';
   for(let i=0;i<F.casos.length;i++){
    const c=F.casos[i],p=PLANO.casos[i],r={caso:c.caso,resultado:'PENDENTE',formato_declarado:c.formato};resumo.casos.push(r);
    let bytes=null,b64=null,bilhete=null;
    try{
     estado.textContent='Caso '+(i+1)+'/7: '+c.caso+'. Aguarde; não feche esta guia.';
     bytes=F.gerar(c);Object.assign(r,{tamanho_bytes:bytes.length,sha256:await hash(bytes)});
     const pagina=await guardaPaginaOriginal(bytes);r.pagina_original_aceitou=pagina.aceito;
     if(pagina.aceito!==c.aceito)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');
     if(c.caso==='HTML_PDF')r.prova_servidor='BYPASS_CONTROLADO_DA_GUARDA_DE_FORMATO';
     const guarda=F.validarTamanho(bytes);
     if(c.caso==='EXCESSO_101M'){
      r.recusa_pagina=guarda==='ARQUIVO_GRANDE_DEMAIS'&&pagina.aceito===false&&pagina.mensagens.some(m=>m.erro==='PDF, PNG ou JPEG de até 10 MiB');if(!r.recusa_pagina)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');
      r.bilhete_emitido=false;r.prova_servidor='BYPASS_CONTROLADO_DA_GUARDA_DA_PAGINA';b64=F.base64(bytes);bytes=null;
      const a=await web({bilhete:'F'.repeat(43),conteudo_base64:b64});Object.assign(r,{webapp_http:a.status,erro:seguro(a.j?.erro),tempo_ms:a.tempo_ms,redirecionado:a.redirecionado,host_final:a.host});
      if(a.status!==200||a.j?.ok!==false||a.j.erro!=='ARQUIVO_GRANDE_DEMAIS'||a.j.documento_id!=null)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');
     }else{
      if(guarda)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');
      const e=await worker('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:p.execucao,dados:{id:p.documento,bilhete_id:p.bilhete,tipo_codigo:'RG',nome_arquivo:F.nome(c,p.documento),formato:c.formato,tamanho_bytes:bytes.length,sha256:r.sha256}});
      Object.assign(r,{bilhete_http:e.status,bilhete_resposta:seguro(e.j?.resposta),bilhete_erro:seguro(e.j?.erro??e.j?.motivo)});
      if(e.j?.resposta==='REPETICAO')throw Error('BILHETE_JA_EMITIDO_PRESERVE_PLANO');
      if(e.status!==200||e.j?.resposta!=='SUCESSO'||e.j.resultado?.id!==p.documento||e.j.resultado?.bilhete_id!==p.bilhete||e.j.resultado?.estado!=='AGUARDANDO_TRANSFERENCIA'||typeof e.j.devolvido?.bilhete!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(e.j.devolvido.bilhete))throw Error('BILHETE_NAO_CONFIRMADO');
      bilhete=e.j.devolvido.bilhete;b64=F.base64(bytes);bytes=null;
      const a=await web({bilhete,conteudo_base64:b64});Object.assign(r,{webapp_http:a.status,erro:seguro(a.j?.erro),tempo_ms:a.tempo_ms,redirecionado:a.redirecionado,host_final:a.host});
      if(c.aceito){r.documento_confere=a.j?.documento_id===p.documento;if(a.status!==200||a.j?.ok!==true||a.j.erro!=null||!r.documento_confere||a.j.ja_concluido===true)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');}
      else{r.documento_ausente=a.j?.documento_id==null;if(a.status!==200||a.j?.ok!==false||a.j.erro!==c.erro||!r.documento_ausente)throw Error('RESPOSTA_DE_CASO_DIVERGENTE');}
     }
     r.resultado='OK';
    }catch(e){r.resultado='INTERROMPIDO';r.motivo=erro(e);throw e;}finally{bytes=null;b64=null;bilhete=null;}
   }
   resumo.formatos_gmail_p3='OK';
  }catch(e){resumo.motivo=erro(e);}
  finally{
   credencial=null;
   if(sair){try{const s=await worker('DELETE','/api/sessao');resumo.saida_http=s.status;resumo.sessao_encerrada=s.status===200&&s.j?.resposta==='SUCESSO';if(resumo.login_p3==='LOGIN_CONFIRMADO')resumo.login_p3=resumo.sessao_encerrada?'OK':'SAIDA_NAO_CONFIRMADA';}catch{resumo.saida_erro='FALHA_DE_TRANSPORTE_OU_RESPOSTA';}}
   ocupado=false;finalizado=true;off.disabled=false;fechar.disabled=false;mostrar();estado.textContent='Remova ENVIO_DIRETO nas propriedades do Apps Script e salve, inclusive se algum caso falhou. Depois clique em Conferir envio desligado. Preserve o plano e não repita a bateria se foi interrompida.';
  }
 };
 off.onclick=async()=>{if(ocupado||!finalizado)return;ocupado=true;off.disabled=true;fechar.disabled=true;try{const a=await web({});Object.assign(resumo,{fechamento_http:a.status,fechamento_erro:seguro(a.j?.erro),fechamento_envio_p3:a.status===200&&a.j?.ok===false&&a.j.erro==='ENVIO_DESLIGADO'?'OK':'DIVERGENTE'});}catch{resumo.fechamento_envio_p3='INTERROMPIDO';}finally{ocupado=false;off.disabled=false;fechar.disabled=false;mostrar();estado.textContent=resumo.fechamento_envio_p3==='OK'?'Envio desligado. Copie este JSON. A conferência conjunta D1/Drive usa o mesmo preparo.':'Envio desligado ainda não confirmado. Remova a propriedade, salve e confira novamente.';}};
 const iniciar=()=>{try{google.accounts.id.initialize({client_id:CLIENTE,login_hint:PLANO.email,ux_mode:'popup',auto_select:false,callback:receber});google.accounts.id.renderButton(googleBotao,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});}catch{resumo={formatos_gmail_p3:'INTERROMPIDO',motivo:'BOTAO_GOOGLE_NAO_INICIALIZOU'};mostrar();}};
 if(window.google?.accounts?.id)iniciar();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=iniciar;s.onerror=()=>{resumo={formatos_gmail_p3:'INTERROMPIDO',motivo:'BIBLIOTECA_GOOGLE_NAO_CARREGOU'};mostrar();};document.head.appendChild(s);}
})();
