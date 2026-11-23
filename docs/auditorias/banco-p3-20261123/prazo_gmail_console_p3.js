// Ensaio H-54/preflight H-56 em homologacao. Configuracao privada substituida no PC.
// Credencial e bilhete somente em memoria; nenhum log de corpo ou dados pessoais.
(() => {
 'use strict';
 const CLIENTE=__CLIENTE_JSON__;
 const WEBAPP=__WEBAPP_JSON__;
 const PLANO=__PLANO_JSON__;
 const ORIGEM='https://gradip-plataforma-beta.gradip-usp.workers.dev';
 const WORKER='https://gradip-banco-homologacao.gradip-usp.workers.dev';
 const log=r=>console.log(JSON.stringify(r));
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
 const codigo=v=>typeof v==='string'&&/^[A-Z0-9_:-]{1,100}$/.test(v)?v:null;
 if(location.origin!==ORIGEM){log({prazo_gmail_p3:'INTERROMPIDO',motivo:'ABRA_O_PORTAL_DOS_ALUNOS'});return;}
 if(!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(CLIENTE)||!PLANO||!/^[^\s@]{1,64}@gmail\.com$/.test(PLANO.email)||!['pessoa','documento','bilhete','execucao'].every(k=>uuid(PLANO[k]))){log({prazo_gmail_p3:'INTERROMPIDO',motivo:'CONFIGURACAO_PRIVADA_INVALIDA'});return;}
 let alvo;
 try{alvo=new URL(WEBAPP);}catch{}
 if(!alvo||alvo.protocol!=='https:'||alvo.hostname!=='script.google.com'||alvo.port||alvo.username||alvo.password||alvo.search||alvo.hash||!/^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]{20,}\/exec$/.test(alvo.pathname)){log({prazo_gmail_p3:'INTERROMPIDO',motivo:'URL_WEBAPP_INVALIDA'});return;}
 const ID='gradip-ensaio-prazo-gmail-p3';if(document.getElementById(ID))return;
 const painel=document.createElement('section');painel.id=ID;painel.setAttribute('role','dialog');painel.setAttribute('aria-label','Ensaio de envio por Gmail');
 Object.assign(painel.style,{position:'fixed',inset:'20px 12px auto',margin:'auto',maxWidth:'650px',maxHeight:'90vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'22px',border:'3px solid #025395',borderRadius:'12px',boxShadow:'0 8px 40px #0006',font:'16px/1.5 sans-serif'});
 const criar=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;painel.appendChild(e);return e;};
 criar('h2','GRADIP: prazo e preflight');
 criar('p','Este ensaio emite um bilhete e aguarda 11 minutos reais antes de apresenta-lo. Mantenha esta guia aberta ate concluir. Nenhum arquivo pessoal e solicitado.');
 const rotulo=criar('label');const isolado=document.createElement('input');isolado.type='checkbox';rotulo.appendChild(isolado);rotulo.appendChild(document.createTextNode(' Confirmo: so o Gmail de teste esta conectado neste perfil e essa conta nao tem acesso ao Drive nem ao Apps Script institucional.'));
 const estado=criar('p','Marque a confirmacao e entre com o Gmail de TESTE. ENVIO_DIRETO precisa estar ABERTO durante o ensaio.');estado.setAttribute('aria-live','polite');
 const botao=criar('div');
 const saida=criar('textarea');saida.readOnly=true;saida.setAttribute('aria-label','Resultado resumido');Object.assign(saida.style,{width:'100%',height:'220px',font:'13px monospace',boxSizing:'border-box'});
 const testar=criar('button','Testar bilhete vencido');testar.disabled=true;
 const rotuloCors=criar('label');const corsVisto=document.createElement('input');corsVisto.type='checkbox';rotuloCors.appendChild(corsVisto);rotuloCors.appendChild(document.createTextNode(' Vi no Console ou Network a recusa explicita do OPTIONS/preflight por CORS nesta prova application/json.'));
 const conferir=criar('button','Conferir envio desligado');conferir.disabled=true;
 const copiar=criar('button','Copiar resultado');copiar.disabled=true;
 copiar.onclick=async()=>{try{await navigator.clipboard.writeText(saida.value);estado.textContent='Resultado copiado. Envie somente esse JSON.';}catch{saida.focus();saida.select();estado.textContent='Pressione Ctrl+C para copiar.';}};
 let payloadFechamento=null,esperaAte=null,timer=null;
 const fechar=criar('button','Fechar');fechar.onclick=()=>{payloadFechamento=null;if(timer!==null)clearInterval(timer);painel.remove();};document.body.appendChild(painel);
 let resumo=null,ocupado=false,finalizado=false;
 const mostrar=()=>{saida.value=JSON.stringify(resumo);copiar.disabled=false;log(resumo);};
 const pdfFicticio=()=>{
   const conteudo='BT /F1 18 Tf 50 780 Td (GRADIP - HOMOLOGACAO) Tj 0 -30 Td /F1 12 Tf (Documento ficticio - ensaio H-51) Tj 0 -24 Td (Sem dados pessoais. Sem valor documental.) Tj ET\n';
   const objetos=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+conteudo.length+' >>\nstream\n'+conteudo+'endstream'];
   let p='%PDF-1.4\n';const offsets=[0];
   objetos.forEach((o,i)=>{offsets.push(p.length);p+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
   const xref=p.length;p+='xref\n0 6\n0000000000 65535 f \n';
   offsets.slice(1).forEach(o=>{p+=String(o).padStart(10,'0')+' 00000 n \n';});
   p+='trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new TextEncoder().encode(p);
 };
 const aoWorker=async(method,path,body)=>{
   const r=await fetch(WORKER+path,{method,credentials:'include',redirect:'error',cache:'no-store',headers:{'x-gradip-requisicao':'1',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(45000)});
   let j;try{j=await r.json();}catch{throw Error('WORKER_NAO_JSON');}return {status:r.status,j};
 };
 const aoWebApp=async(body)=>{
   const r=await fetch(alvo.href,{method:'POST',credentials:'omit',redirect:'follow',cache:'no-store',headers:{'content-type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
   let host=null;try{host=new URL(r.url).hostname;}catch{}
   let j;try{j=await r.json();}catch{throw Error('WEBAPP_NAO_JSON');}
   if(!['script.google.com','script.googleusercontent.com'].includes(host))throw Error('WEBAPP_DESTINO_DIVERGENTE');
   return {status:r.status,j,host,redirecionado:r.redirected===true};
 };
 const emailDoToken=t=>{
   // Apenas evita escolha acidental da conta errada. Autenticacao e feita pelo Worker.
   try{const p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'='))).email;}catch{return null;}
 };


 const base64=bytes=>{let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);};
 const atualizar=()=>{
   if(ocupado||!payloadFechamento||esperaAte===null)return;
   const falta=Math.max(0,Math.ceil((esperaAte-performance.now())/1000));testar.disabled=falta>0;
   estado.textContent=falta>0?'Bilhete guardado somente nesta guia. Aguarde '+Math.floor(falta/60)+'min '+(falta%60)+'s. Mantenha ENVIO_DIRETO ABERTO ate testar o vencimento.':'Prazo de espera cumprido. Clique em Testar bilhete vencido; depois remova ENVIO_DIRETO e confira o fechamento.';
 };
 const anotarCors=()=>{resumo.h56_preflight=resumo.h56_json_nome_erro==='TypeError'&&corsVisto.checked?'CONFIRMADO_PELO_RESPONSAVEL':'PENDENTE';};
 const receber=async entrada=>{
  if(ocupado||finalizado)return;
  if(!isolado.checked){estado.textContent='Confirme primeiro o perfil isolado e a ausencia de acesso institucional.';return;}
  ocupado=true;fechar.disabled=true;isolado.disabled=true;
  let credencial=typeof entrada?.credential==='string'?entrada.credential:null;entrada=null;let tentarSair=false;
  resumo={prazo_gmail_p3:'PENDENTE',h54:'PENDENTE',h56_preflight:'PENDENTE',login_p3:'PENDENTE',sessao_encerrada:false,espera_minutos:11,fechamento_envio_p3:'PENDENTE',recusa_desligado_com_corpo_completo:false,conferencia_d1_drive:'PENDENTE',rotina_diaria:'PENDENTE'};
  try{
   if(!credencial||emailDoToken(credencial)!==PLANO.email)throw Error('ESCOLHA_O_GMAIL_DE_TESTE');
   resumo.gmail_teste_conferido=true;resumo.perfil_isolado_sem_acesso_institucional='DECLARADO_PELO_RESPONSAVEL';
   const a=await aoWebApp({});resumo.abertura_http=a.status;resumo.abertura_erro=codigo(a.j?.erro);
   if(a.status!==200||a.j?.ok!==false||a.j.erro!=='PEDIDO_INVALIDO')throw Error('ENVIO_NAO_ABERTO');
   tentarSair=true;const l=await aoWorker('POST','/api/sessao',{credencial});credencial=null;
   Object.assign(resumo,{login_http:l.status,login_erro:codigo(l.j?.erro??l.j?.motivo),vinculacao:codigo(l.j?.vinculacao),vinculada:l.j?.vinculada===true});
   if(l.status!==200||l.j?.resposta!=='SUCESSO'||l.j.portal!=='ALUNO'||l.j.vinculacao!=='MANUAL'||l.j.vinculada!==true)throw Error('LOGIN_NAO_CONFIRMADO');
   resumo.login_p3='LOGIN_CONFIRMADO';resumo.identidade_google='VALIDADA_PELO_WORKER';
   const bytes=pdfFicticio(),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   const e=await aoWorker('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:PLANO.execucao,dados:{id:PLANO.documento,bilhete_id:PLANO.bilhete,tipo_codigo:'RG',nome_arquivo:'GRADIP - Ensaio Prazo Gmail P3 - '+PLANO.documento.slice(0,8)+'.pdf',formato:'PDF',tamanho_bytes:bytes.length,sha256:sha}});
   Object.assign(resumo,{bilhete_http:e.status,bilhete_resposta:codigo(e.j?.resposta),bilhete_erro:codigo(e.j?.erro??e.j?.motivo)});
   if(e.status!==200||e.j?.resposta!=='SUCESSO'||e.j.resultado?.id!==PLANO.documento||e.j.resultado?.bilhete_id!==PLANO.bilhete||e.j.resultado?.estado!=='AGUARDANDO_TRANSFERENCIA')throw Error(e.j?.resposta==='REPETICAO'?'BILHETE_JA_EMITIDO_PRESERVE_O_PLANO':'BILHETE_NAO_CONFIRMADO');
   if(typeof e.j.devolvido?.bilhete!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(e.j.devolvido.bilhete)||typeof e.j.resultado.expira_em!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(e.j.resultado.expira_em)||!Number.isFinite(Date.parse(e.j.resultado.expira_em)))throw Error('BILHETE_OU_PRAZO_INVALIDO');
   resumo.expira_em=e.j.resultado.expira_em;
   payloadFechamento={bilhete:e.j.devolvido.bilhete,conteudo_base64:base64(bytes)};
   // Espera monotona de 11 min apos a emissao: nao depende de ajustes do relogio do PC.
   esperaAte=performance.now()+11*60*1000;
   estado.textContent='Bilhete guardado. Conferindo application/json; pode aparecer uma mensagem de preflight/CORS no Console.';
   try{
    const j=await fetch(alvo.href,{method:'POST',credentials:'omit',redirect:'follow',cache:'no-store',headers:{'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(30000)});
    resumo.h56_json_http=j.status;resumo.h56_json_resultado='RESPOSTA_OBTIDA';
    try{const b=await j.json();resumo.h56_json_erro=codigo(b?.erro);}catch{resumo.h56_json_erro='RESPOSTA_NAO_JSON';}
   }catch(e){resumo.h56_json_resultado='FALHA_DE_TRANSPORTE';resumo.h56_json_nome_erro=['TypeError','TimeoutError','AbortError'].includes(e?.name)?e.name:'ERRO_DE_REDE';}
   resumo.prazo_gmail_p3='BILHETE_GUARDADO_AGUARDANDO_PRAZO';
  }catch(e){resumo.prazo_gmail_p3='INTERROMPIDO';resumo.motivo=['ESCOLHA_O_GMAIL_DE_TESTE','ENVIO_NAO_ABERTO','LOGIN_NAO_CONFIRMADO','BILHETE_JA_EMITIDO_PRESERVE_O_PLANO','BILHETE_NAO_CONFIRMADO','BILHETE_OU_PRAZO_INVALIDO','WORKER_NAO_JSON','WEBAPP_NAO_JSON','WEBAPP_DESTINO_DIVERGENTE'].includes(e?.message)?e.message:'FALHA_DE_REDE_CORS_OU_RESPOSTA';}
  finally{
   credencial=null;
   if(tentarSair){try{const s=await aoWorker('DELETE','/api/sessao');Object.assign(resumo,{saida_http:s.status,sessao_encerrada:s.status===200&&s.j?.resposta==='SUCESSO',saida_erro:codigo(s.j?.erro??s.j?.motivo)});if(resumo.login_p3==='LOGIN_CONFIRMADO')resumo.login_p3=resumo.sessao_encerrada?'OK':'SAIDA_NAO_CONFIRMADA';}catch{resumo.saida_erro='FALHA_DE_REDE_CORS_OU_RESPOSTA';}}
   ocupado=false;finalizado=true;conferir.disabled=false;fechar.disabled=false;mostrar();
   if(payloadFechamento&&esperaAte!==null){atualizar();timer=setInterval(atualizar,1000);}else estado.textContent='Ensaio interrompido. Remova ENVIO_DIRETO, salve e confira o desligamento.';
  }
 };
 testar.onclick=async()=>{
  if(ocupado||testar.disabled||!payloadFechamento||esperaAte===null||performance.now()<esperaAte)return;
  ocupado=true;testar.disabled=true;conferir.disabled=true;fechar.disabled=true;
  try{
   const r=await aoWebApp(payloadFechamento);Object.assign(resumo,{h54_http:r.status,h54_erro:codigo(r.j?.erro),h54_documento_ausente:r.j?.documento_id==null,credenciais_webapp:'OMITIDAS',host_final:r.host});
   const ok=r.status===200&&r.j?.ok===false&&r.j.erro==='BILHETE_VENCIDO'&&r.j.documento_id==null;
   resumo.h54=ok?'RECUSA_OK_ROTINA_DIARIA_PENDENTE':'DIVERGENTE';resumo.prazo_gmail_p3=ok?'RECUSA_DE_PRAZO_OK':'INTERROMPIDO';anotarCors();
  }catch{resumo.h54='INTERROMPIDO';resumo.h54_motivo='FALHA_DE_REDE_CORS_OU_RESPOSTA';}
  finally{ocupado=false;testar.disabled=true;conferir.disabled=false;fechar.disabled=false;if(timer!==null){clearInterval(timer);timer=null;}mostrar();estado.textContent='Teste de prazo terminado. Agora remova ENVIO_DIRETO, salve e clique em Conferir envio desligado.';}
 };
 conferir.onclick=async()=>{
  if(ocupado||!finalizado||conferir.disabled)return;ocupado=true;conferir.disabled=true;fechar.disabled=true;
  try{
   const vazio=await aoWebApp({});Object.assign(resumo,{fechamento_http:vazio.status,fechamento_erro:codigo(vazio.j?.erro),fechamento_envio_p3:vazio.status===200&&vazio.j?.ok===false&&vazio.j.erro==='ENVIO_DESLIGADO'?'OK':'DIVERGENTE'});
   if(resumo.fechamento_envio_p3==='OK'&&payloadFechamento){const cheio=await aoWebApp(payloadFechamento);Object.assign(resumo,{fechamento_corpo_completo_http:cheio.status,fechamento_corpo_completo_erro:codigo(cheio.j?.erro),recusa_desligado_com_corpo_completo:cheio.status===200&&cheio.j?.ok===false&&cheio.j.erro==='ENVIO_DESLIGADO'});if(!resumo.recusa_desligado_com_corpo_completo)resumo.fechamento_envio_p3='DIVERGENTE';}
   if(resumo.fechamento_envio_p3==='OK'){payloadFechamento=null;testar.disabled=true;if(timer!==null){clearInterval(timer);timer=null;}if(resumo.h54==='PENDENTE')resumo.prazo_gmail_p3='ENCERRADO_SEM_TESTAR_PRAZO';}
   anotarCors();
  }catch{resumo.fechamento_envio_p3='INTERROMPIDO';resumo.fechamento_motivo='FALHA_DE_REDE_CORS_OU_RESPOSTA';}
  finally{ocupado=false;conferir.disabled=resumo.fechamento_envio_p3==='OK';fechar.disabled=false;mostrar();estado.textContent=resumo.fechamento_envio_p3==='OK'?'Envio desligado. Copie o JSON; estado D1/Drive e rotina diaria serao conferidos depois.':'Remova ENVIO_DIRETO e salve; depois tente conferir o desligamento novamente.';}
 };
 const falhaInicial=motivo=>{resumo={prazo_gmail_p3:'INTERROMPIDO',h54:'PENDENTE',h56_preflight:'PENDENTE',motivo,fechamento_envio_p3:'PENDENTE',conferencia_d1_drive:'PENDENTE'};finalizado=true;conferir.disabled=false;mostrar();};
 const iniciar=()=>{try{google.accounts.id.initialize({client_id:CLIENTE,login_hint:PLANO.email,ux_mode:'popup',auto_select:false,callback:receber});google.accounts.id.renderButton(botao,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});}catch{falhaInicial('BOTAO_GOOGLE_NAO_INICIALIZOU');}};
 if(window.google?.accounts?.id)iniciar();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=iniciar;s.onerror=()=>falhaInicial('BIBLIOTECA_GOOGLE_NAO_CARREGOU');document.head.appendChild(s);}
})();
