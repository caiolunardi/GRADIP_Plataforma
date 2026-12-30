// Ensaio H-51/H-52 em homologacao. Configuracao privada substituida no PC.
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
 if(location.origin!==ORIGEM){log({envio_gmail_p3:'INTERROMPIDO',motivo:'ABRA_O_PORTAL_DOS_ALUNOS'});return;}
 if(!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(CLIENTE)||!PLANO||!/^[^\s@]{1,64}@gmail\.com$/.test(PLANO.email)||!['pessoa','documento','bilhete','execucao'].every(k=>uuid(PLANO[k]))){log({envio_gmail_p3:'INTERROMPIDO',motivo:'CONFIGURACAO_PRIVADA_INVALIDA'});return;}
 let alvo;
 try{alvo=new URL(WEBAPP);}catch{}
 if(!alvo||alvo.protocol!=='https:'||alvo.hostname!=='script.google.com'||alvo.port||alvo.username||alvo.password||alvo.search||alvo.hash||!/^\/(?:macros\/s|a\/macros\/[a-z0-9.-]+\/s)\/[A-Za-z0-9_-]{20,}\/exec$/.test(alvo.pathname)){log({envio_gmail_p3:'INTERROMPIDO',motivo:'URL_WEBAPP_INVALIDA'});return;}
 const ID='gradip-ensaio-envio-gmail-p3';if(document.getElementById(ID))return;
 const painel=document.createElement('section');painel.id=ID;painel.setAttribute('role','dialog');painel.setAttribute('aria-label','Ensaio de envio por Gmail');
 Object.assign(painel.style,{position:'fixed',inset:'20px 12px auto',margin:'auto',maxWidth:'650px',maxHeight:'90vh',overflow:'auto',zIndex:'2147483647',background:'#fff',color:'#172b4d',padding:'22px',border:'3px solid #025395',borderRadius:'12px',boxShadow:'0 8px 40px #0006',font:'16px/1.5 sans-serif'});
 const criar=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;painel.appendChild(e);return e;};
 criar('h2','GRADIP: envio por Gmail de teste');
 criar('p','Um PDF ficticio sera criado aqui, enviado e reapresentado com o mesmo bilhete. Nenhum arquivo pessoal e solicitado.');
 const rotulo=criar('label');const isolado=document.createElement('input');isolado.type='checkbox';rotulo.appendChild(isolado);rotulo.appendChild(document.createTextNode(' Confirmo: so o Gmail de teste esta conectado neste perfil e essa conta nao tem acesso ao Drive nem ao Apps Script institucional.'));
 const estado=criar('p','Marque a confirmacao e entre com o Gmail de TESTE. ENVIO_DIRETO precisa estar ABERTO durante o ensaio.');estado.setAttribute('aria-live','polite');
 const botao=criar('div');
 const saida=criar('textarea');saida.readOnly=true;saida.setAttribute('aria-label','Resultado resumido');Object.assign(saida.style,{width:'100%',height:'220px',font:'13px monospace',boxSizing:'border-box'});
 const conferir=criar('button','Conferir envio desligado');conferir.disabled=true;
 const copiar=criar('button','Copiar resultado');copiar.disabled=true;
 copiar.onclick=async()=>{try{await navigator.clipboard.writeText(saida.value);estado.textContent='Resultado copiado. Envie somente esse JSON.';}catch{saida.focus();saida.select();estado.textContent='Pressione Ctrl+C para copiar.';}};
 const fechar=criar('button','Fechar');fechar.onclick=()=>painel.remove();document.body.appendChild(painel);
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
 const receber=async entrada=>{
   if(ocupado||finalizado)return;
   if(!isolado.checked){estado.textContent='Confirme primeiro o perfil isolado e a ausencia de acesso institucional.';return;}
   ocupado=true;fechar.disabled=true;isolado.disabled=true;
   let credencial=typeof entrada?.credential==='string'?entrada.credential:null;entrada=null;
   let bilhete=null,bytes=null,tentarSair=false;
   resumo={envio_gmail_p3:'INTERROMPIDO',gmail_teste_conferido:false,perfil_isolado_sem_acesso_institucional:'DECLARADO_PELO_RESPONSAVEL',login_http:null,login_p3:'PENDENTE',bilhete_http:null,envio_http:null,repeticao_http:null,sessao_encerrada:false,fechamento_envio_p3:'PENDENTE',conferencia_d1_drive:'PENDENTE'};
   try{
     if(!credencial||emailDoToken(credencial)!==PLANO.email)throw Error('ESCOLHA_O_GMAIL_DE_TESTE');
     resumo.gmail_teste_conferido=true;
     estado.textContent='Conferindo se o interruptor de envio foi aberto...';
     const a=await aoWebApp({});resumo.abertura_http=a.status;resumo.abertura_erro=codigo(a.j?.erro);
     if(a.status!==200||a.j?.ok!==false||a.j.erro!=='PEDIDO_INVALIDO')throw Error('ENVIO_NAO_ABERTO_OU_RESPOSTA_DIVERGENTE');
     tentarSair=true;estado.textContent='Conferindo o login do Gmail de teste...';
     const l=await aoWorker('POST','/api/sessao',{credencial});credencial=null;
     Object.assign(resumo,{login_http:l.status,login_erro:codigo(l.j?.erro??l.j?.motivo),vinculacao:codigo(l.j?.vinculacao),vinculada:l.j?.vinculada===true});
     if(l.status!==200||l.j?.resposta!=='SUCESSO'||l.j.portal!=='ALUNO'||l.j.vinculacao!=='MANUAL'||l.j.vinculada!==true)throw Error('LOGIN_OU_VINCULO_NAO_CONFIRMADO');
     resumo.login_p3='LOGIN_CONFIRMADO';resumo.identidade_google='VALIDADA_PELO_WORKER';
     bytes=pdfFicticio();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
     const nome='GRADIP - Ensaio Gmail P3 - '+PLANO.documento.slice(0,8)+'.pdf';
     Object.assign(resumo,{arquivo:'PDF_SINTETICO',nome_arquivo:nome,tamanho_bytes:bytes.length,sha256:sha});
     estado.textContent='Emitindo o bilhete para o PDF ficticio...';
     const e=await aoWorker('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:PLANO.execucao,dados:{id:PLANO.documento,bilhete_id:PLANO.bilhete,tipo_codigo:'RG',nome_arquivo:nome,formato:'PDF',tamanho_bytes:bytes.length,sha256:sha}});
     Object.assign(resumo,{bilhete_http:e.status,bilhete_resposta:codigo(e.j?.resposta),bilhete_erro:codigo(e.j?.erro??e.j?.motivo)});
     if(e.status!==200||e.j?.resposta!=='SUCESSO'||e.j.resultado?.id!==PLANO.documento||e.j.resultado?.bilhete_id!==PLANO.bilhete||e.j.resultado?.estado!=='AGUARDANDO_TRANSFERENCIA')throw Error(e.j?.resposta==='REPETICAO'?'BILHETE_JA_EMITIDO_PRESERVE_O_PLANO':'BILHETE_NAO_CONFIRMADO');
     bilhete=e.j.devolvido?.bilhete;
     if(typeof bilhete!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(bilhete))throw Error('BILHETE_AUSENTE_OU_INVALIDO');
     let binario='';for(const b of bytes)binario+=String.fromCharCode(b);
     const conteudo_base64=btoa(binario);binario=null;
     estado.textContent='Enviando o PDF ao Web App, sem cookies Google...';
     const v=await aoWebApp({bilhete,conteudo_base64});
     Object.assign(resumo,{envio_http:v.status,envio_ok:v.j?.ok===true,envio_erro:codigo(v.j?.erro),documento_confere:v.j?.documento_id===PLANO.documento,envio_ja_concluido:v.j?.ja_concluido===true,credenciais_webapp:'OMITIDAS',redirecionado:v.redirecionado,host_final:v.host});
     if(v.status!==200||v.j?.ok!==true||v.j?.erro!=null||v.j.documento_id!==PLANO.documento||v.j.ja_concluido===true)throw Error('ENVIO_NAO_CONFIRMADO');
     estado.textContent='Reapresentando o mesmo bilhete e PDF...';
     const r=await aoWebApp({bilhete,conteudo_base64});
     Object.assign(resumo,{repeticao_http:r.status,repeticao_ok:r.j?.ok===true,repeticao_erro:codigo(r.j?.erro),repeticao_documento_confere:r.j?.documento_id===PLANO.documento,repeticao_ja_concluido:r.j?.ja_concluido===true});
     if(r.status!==200||r.j?.ok!==true||r.j?.erro!=null||r.j.documento_id!==PLANO.documento||r.j.ja_concluido!==true)throw Error('REPETICAO_NAO_CONFIRMADA');
     resumo.envio_gmail_p3='OK';
   }catch(e){const permitidos=['ESCOLHA_O_GMAIL_DE_TESTE','ENVIO_NAO_ABERTO_OU_RESPOSTA_DIVERGENTE','LOGIN_OU_VINCULO_NAO_CONFIRMADO','WORKER_NAO_JSON','WEBAPP_NAO_JSON','WEBAPP_DESTINO_DIVERGENTE','BILHETE_JA_EMITIDO_PRESERVE_O_PLANO','BILHETE_NAO_CONFIRMADO','BILHETE_AUSENTE_OU_INVALIDO','ENVIO_NAO_CONFIRMADO','REPETICAO_NAO_CONFIRMADA'];resumo.motivo=permitidos.includes(e?.message)?e.message:'FALHA_DE_REDE_CORS_OU_RESPOSTA';}
   finally{
     credencial=null;bilhete=null;bytes=null;
     if(tentarSair){try{const s=await aoWorker('DELETE','/api/sessao');Object.assign(resumo,{saida_http:s.status,sessao_encerrada:s.status===200&&s.j?.resposta==='SUCESSO',saida_erro:codigo(s.j?.erro??s.j?.motivo)});if(resumo.login_p3==='LOGIN_CONFIRMADO')resumo.login_p3=resumo.sessao_encerrada?'OK':'SAIDA_NAO_CONFIRMADA';}catch{resumo.saida_erro='FALHA_DE_REDE_CORS_OU_RESPOSTA';}}
     ocupado=false;finalizado=true;conferir.disabled=false;fechar.disabled=false;mostrar();
     estado.textContent='Agora remova ENVIO_DIRETO nas propriedades do Apps Script institucional e salve. Depois clique em Conferir envio desligado.';
   }
 };
 conferir.onclick=async()=>{
   if(ocupado||!finalizado)return;ocupado=true;conferir.disabled=true;fechar.disabled=true;
   try{const r=await aoWebApp({});Object.assign(resumo,{fechamento_http:r.status,fechamento_erro:codigo(r.j?.erro),fechamento_envio_p3:r.status===200&&r.j?.ok===false&&r.j.erro==='ENVIO_DESLIGADO'?'OK':'DIVERGENTE'});}catch{resumo.fechamento_envio_p3='INTERROMPIDO';resumo.fechamento_motivo='FALHA_DE_REDE_CORS_OU_RESPOSTA';}
   finally{ocupado=false;conferir.disabled=false;fechar.disabled=false;mostrar();estado.textContent=resumo.fechamento_envio_p3==='OK'?'Envio desligado confirmado. Copie o resultado para a conferencia final.':'Envio desligado ainda nao confirmado. Confira a remocao da propriedade e salve; tente este botao novamente.';}
 };
 const iniciar=()=>{try{google.accounts.id.initialize({client_id:CLIENTE,login_hint:PLANO.email,ux_mode:'popup',auto_select:false,callback:receber});google.accounts.id.renderButton(botao,{type:'standard',text:'signin_with',locale:'pt-BR',size:'large'});}catch{resumo={envio_gmail_p3:'INTERROMPIDO',motivo:'BOTAO_GOOGLE_NAO_INICIALIZOU'};mostrar();}};
 if(window.google?.accounts?.id)iniciar();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=iniciar;s.onerror=()=>{resumo={envio_gmail_p3:'INTERROMPIDO',motivo:'BIBLIOTECA_GOOGLE_NAO_CARREGOU'};mostrar();};document.head.appendChild(s);}
})();
