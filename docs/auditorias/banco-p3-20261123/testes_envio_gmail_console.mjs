import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./envio_gmail_console_p3.js',import.meta.url),'utf8');
const email='usuario.ficticio@gmail.com',bilhete='b'.repeat(43);
const plano={email,pessoa:'11111111-1111-4111-8111-111111111111',documento:'22222222-2222-4222-8222-222222222222',bilhete:'33333333-3333-4333-8333-333333333333',execucao:'44444444-4444-4444-8444-444444444444'};
const token=(e=email)=>'eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({email:e})).toString('base64url')+'.ASSINATURA_FICTICIA';
const casos=[
 ['envio-repeticao-fechamento',{}],['sem-isolamento',{isolado:false}],['conta-errada',{email:'outra.ficticia@gmail.com'}],
 ['envio-desligado',{abertura:'ENVIO_DESLIGADO'}],['login-negado',{login:403}],['portal-divergente',{portal:'EQUIPE'}],
 ['bilhete-repetido',{bilheteResposta:'REPETICAO'}],['bilhete-id-divergente',{idErrado:true}],['bilhete-ausente',{semBilhete:true}],
 ['webapp-erro',{envioErro:'FALHA_TEMPORARIA'}],['webapp-html',{html:true}],['webapp-host-errado',{host:'outro.invalid'}],
 ['envio-documento-errado',{docErrado:true}],['envio-ja-concluido',{envioJaConcluido:true}],
 ['repeticao-divergente',{repeticao:false}],['logout-negado',{logout:401}],['rede-no-envio',{rede:true}],
 ['envio-ainda-aberto',{fechado:false}],['erro-privado-omitido',{envioErro:email+' '+bilhete}],
];
const saidas=[];
for(const [caso,v]of casos){
 const logs=[],chamadas=[],elementos=[];let callback,web=0,arquivo=null,fechando=false;
 const element=(tag)=>{const e={tag,style:{},checked:v.isolado!==false,setAttribute(){},appendChild(){},remove(){},focus(){},select(){}};elementos.push(e);return e;};
 const google={accounts:{id:{initialize(o){callback=o.callback;assert.equal(o.login_hint,email);},renderButton(){}}}};
 const fetch=async(url,o)=>{
   const b=JSON.parse(o.body??'null');
   if(url.startsWith('https://script.google.com/')){
     chamadas.push(Object.keys(b).length?'WEBAPP_ARQUIVO':'WEBAPP_VAZIO');assert.equal(o.credentials,'omit');assert.equal(o.redirect,'follow');assert.deepEqual(Object.keys(o.headers),['content-type']);assert.equal(o.headers['content-type'],'text/plain;charset=utf-8');
     let j;
     if(!Object.keys(b).length){j={ok:false,erro:!fechando?(v.abertura??'PEDIDO_INVALIDO'):(v.fechado===false?'PEDIDO_INVALIDO':'ENVIO_DESLIGADO')};}
     else {
       assert.equal(b.bilhete,bilhete);assert.deepEqual(Object.keys(b).sort(),['bilhete','conteudo_base64']);
       const bytes=Buffer.from(b.conteudo_base64,'base64');assert.ok(bytes.subarray(0,8).equals(Buffer.from('%PDF-1.4')));
       assert.equal(bytes.length,arquivo.tamanho_bytes);assert.equal(Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex'),arquivo.sha256);
       if(caso==='envio-repeticao-fechamento')writeFileSync('/tmp/gradip-envio-ficticio.pdf',bytes);
       if(v.rede)throw Error('rede '+bilhete);
       j={ok:!v.envioErro,erro:v.envioErro??null,documento_id:v.docErrado?plano.pessoa:plano.documento};
       if(web>=2){j.ja_concluido=v.repeticao!==false;}else if(v.envioJaConcluido)j.ja_concluido=true;
     }
     web++;return {status:200,url:'https://'+(Object.keys(b).length?(v.host??'script.googleusercontent.com'):'script.googleusercontent.com')+'/macros/echo',redirected:true,json:async()=>{if(v.html&&Object.keys(b).length)throw Error('HTML '+bilhete);return j;}};
   }
   assert.ok(url.startsWith('https://gradip-banco-homologacao.gradip-usp.workers.dev/'));assert.equal(o.credentials,'include');assert.equal(o.redirect,'error');assert.equal(o.headers['x-gradip-requisicao'],'1');
   if(url.endsWith('/api/sessao')){
     chamadas.push(o.method);if(o.method==='POST'){assert.equal(b.credencial,token(v.email));return {status:v.login??200,json:async()=>({resposta:v.login?'NEGADO':'SUCESSO',portal:v.portal??'ALUNO',vinculacao:'MANUAL',vinculada:true})};}
     return {status:v.logout??200,json:async()=>({resposta:v.logout?'NEGADO':'SUCESSO'})};
   }
   chamadas.push('EMITIR');assert.ok(url.endsWith('/DOC.BILHETE.EMITIR'));assert.equal(b.execucao_id,plano.execucao);arquivo=b.dados;
   assert.equal(arquivo.id,plano.documento);assert.equal(arquivo.bilhete_id,plano.bilhete);assert.equal(arquivo.tipo_codigo,'RG');assert.equal(arquivo.formato,'PDF');assert.ok(!JSON.stringify(b).includes('%PDF'));
   return {status:200,json:async()=>({resposta:v.bilheteResposta??'SUCESSO',resultado:{id:v.idErrado?plano.pessoa:plano.documento,bilhete_id:plano.bilhete,estado:'AGUARDANDO_TRANSFERENCIA'},devolvido:v.semBilhete?{}:{bilhete}})};
 };
 const codigo=modelo.replace('__CLIENTE_JSON__',JSON.stringify('123-cliente.apps.googleusercontent.com')).replace('__WEBAPP_JSON__',JSON.stringify('https://script.google.com/macros/s/'+'FICTICIO'.repeat(4)+'/exec')).replace('__PLANO_JSON__',JSON.stringify(plano));
 vm.runInNewContext(codigo,{location:{origin:'https://gradip-plataforma-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:element,createTextNode:t=>({textContent:t}),body:element('body'),head:element('head')},window:{google},google,fetch,URL,TextEncoder,crypto,atob,btoa,AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 await callback(Object.freeze({credential:token(v.email)}));await callback({credential:token(v.email)});
 if(v.isolado===false){assert.equal(logs.length,0);assert.equal(chamadas.length,0);}
 else {
   const antes=JSON.parse(logs.at(-1));const sucesso=!Object.keys(v).some(k=>!['logout','fechado'].includes(k));
   assert.equal(antes.envio_gmail_p3,sucesso?'OK':'INTERROMPIDO',caso);
   const botao=elementos.find(e=>e.textContent==='Conferir envio desligado');fechando=true;await botao.onclick();
   const fim=JSON.parse(logs.at(-1));assert.equal(fim.fechamento_envio_p3,v.fechado===false?'DIVERGENTE':'OK');
   assert.equal(fim.conferencia_d1_drive,'PENDENTE');
   if(v.email||v.abertura){assert.ok(!chamadas.includes('POST'));assert.ok(!chamadas.includes('EMITIR'));}
   if(v.login||v.portal||v.bilheteResposta||v.idErrado||v.semBilhete)assert.ok(!chamadas.includes('WEBAPP_ARQUIVO'));
   if(chamadas.includes('POST'))assert.ok(chamadas.includes('DELETE'));
   if(v.logout)assert.equal(fim.sessao_encerrada,false);
   if(caso==='envio-repeticao-fechamento')assert.deepEqual(chamadas,['WEBAPP_VAZIO','POST','EMITIR','WEBAPP_ARQUIVO','WEBAPP_ARQUIVO','DELETE','WEBAPP_VAZIO']);
 }
 assert.ok(!logs.join().includes(email));assert.ok(!logs.join().includes(bilhete));assert.ok(!logs.join().includes(token()));
 const r={caso,ok:true,requisicoes:chamadas};saidas.push(r);console.log(JSON.stringify(r));
}
const resumo={controles:casos.length,ok:casos.length,falhos:0,DOM_GSI_HTTP:'simulados',operacoes_remotas:0};saidas.push(resumo);console.log(JSON.stringify(resumo));
writeFileSync(new URL('./controles_envio_gmail.jsonl',import.meta.url),saidas.map(r=>JSON.stringify(r)).join('\n')+'\n');
