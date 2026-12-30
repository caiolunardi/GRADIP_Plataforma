import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash,randomUUID} from 'node:crypto';
import {F,FIXTURES_JS,GUARDA_JS,MANIFESTO} from './formatos_p3.mjs';
const template=readFileSync(new URL('./formatos_gmail_console_p3.js',import.meta.url),'utf8');
const email='usuario.ficticio@gmail.com',ticket='b'.repeat(43),plano={email,pessoa:randomUUID(),casos:MANIFESTO.map(c=>({caso:c.caso,documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()}))};
const token=e=>'CABECALHO.'+Buffer.from(JSON.stringify({email:e??email})).toString('base64url')+'.ASSINATURA_FICTICIA';
const casos=[['bateria-completa',{}],['sem-isolamento',{isolado:false}],['conta-errada',{email:'outra.ficticia@gmail.com'}],['envio-fechado',{abertura:'ENVIO_DESLIGADO'}],['login-negado',{login:true}],['portal-incorreto',{portal:'EQUIPE'}],['repeticao-nao-reemite',{repeticao:true}],['ticket-invalido',{ticket:true}],['arquivo-nao-confirmado',{webErro:true}],['webapp-html',{html:true}],['host-divergente',{host:true}],['rede-privada-omitida',{rede:true}],['logout-nao-confirmado',{logout:true}],['envio-nao-desligado',{off:true}],['recusa-html-divergente',{htmlAceito:true}],['recusa-excesso-divergente',{grandeAceito:true}],['plano-incompleto',{plano:true}]];
const out=[];
for(const [caso,v] of casos){
 const logs=[],els=[],chamadas=[];let cb,fechando=false,emitidos=0,ultimo=null;
 const element=tag=>{const e={tag,style:{},checked:v.isolado!==false,setAttribute(){},appendChild(){},remove(){},focus(){},select(){}};els.push(e);return e;};
 const google={accounts:{id:{initialize:o=>{cb=o.callback;},renderButton(){}}}};
 const fetch=async(url,o)=>{
  const b=JSON.parse(o.body??'null');
  if(url.startsWith('https://script.google.com/')){
   assert.equal(o.credentials,'omit');assert.equal(o.redirect,'follow');assert.deepEqual(Object.keys(o.headers),['content-type']);assert.equal(o.headers['content-type'],'text/plain;charset=utf-8');
   let j;if(!Object.keys(b).length){chamadas.push('WEBAPP_VAZIO');j={ok:false,erro:fechando?(v.off?'PEDIDO_INVALIDO':'ENVIO_DESLIGADO'):(v.abertura??'PEDIDO_INVALIDO')};}
   else{
    const bytes=Buffer.from(b.conteudo_base64,'base64'),excesso=bytes.length>F.limite,c=excesso?MANIFESTO[6]:MANIFESTO[emitidos-1];
    chamadas.push('WEB_'+c.caso);assert.deepEqual(Object.keys(b).sort(),['bilhete','conteudo_base64']);assert.equal(bytes.length,c.tamanho_bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);assert.equal(b.bilhete,excesso?'F'.repeat(43):ticket);
    if(v.rede)throw Error(email+' '+ticket);
    j=excesso?{ok:v.grandeAceito===true,erro:v.grandeAceito?null:'ARQUIVO_GRANDE_DEMAIS'}:c.aceito?{ok:!v.webErro,erro:v.webErro?'FALHA_TEMPORARIA':null,documento_id:ultimo.id}:v.htmlAceito?{ok:true,documento_id:ultimo.id}:{ok:false,erro:'FORMATO_NAO_ACEITO'};
   }
   return {status:200,url:'https://'+(v.host?'errado.invalid':'script.googleusercontent.com')+'/echo',redirected:true,json:async()=>{if(v.html&&Object.keys(b).length)throw Error(email);return j;}};
  }
  assert.equal(o.credentials,'include');assert.equal(o.redirect,'error');assert.equal(o.headers['x-gradip-requisicao'],'1');
  if(url.endsWith('/api/sessao')){chamadas.push(o.method);return {status:o.method==='POST'&&v.login||o.method==='DELETE'&&v.logout?403:200,json:async()=>o.method==='POST'?{resposta:v.login?'NEGADO':'SUCESSO',portal:v.portal??'ALUNO',vinculacao:'MANUAL',vinculada:true}:{resposta:v.logout?'NEGADO':'SUCESSO'}};}
  chamadas.push('EMITIR');assert.ok(url.endsWith('/DOC.BILHETE.EMITIR'));emitidos++;ultimo=b.dados;const c=MANIFESTO[emitidos-1],p=plano.casos[emitidos-1];
  assert.equal(b.execucao_id,p.execucao);assert.equal(ultimo.id,p.documento);assert.equal(ultimo.sha256,c.sha256);assert.equal(ultimo.tamanho_bytes,c.tamanho_bytes);assert.ok(o.body.length<2000);
  return {status:200,json:async()=>({resposta:v.repeticao?'REPETICAO':'SUCESSO',resultado:{id:ultimo.id,bilhete_id:ultimo.bilhete_id,estado:'AGUARDANDO_TRANSFERENCIA'},devolvido:{bilhete:v.ticket?'INVÁLIDO':ticket}})};
 };
 let codigo=template;for(const [k,val] of Object.entries({__CLIENTE_JSON__:JSON.stringify('123-cliente.apps.googleusercontent.com'),__WEBAPP_JSON__:JSON.stringify('https://script.google.com/macros/s/'+'FICTICIO'.repeat(4)+'/exec'),__PLANO_JSON__:JSON.stringify(v.plano?{...plano,casos:[null]}:plano),__FIXTURES_JS__:FIXTURES_JS,__GUARDA_ORIGINAL_JS__:GUARDA_JS}))codigo=codigo.replace(k,()=>val);
 vm.runInNewContext(codigo,{location:{origin:'https://gradip-plataforma-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:element,createTextNode:t=>({textContent:t}),body:element('body'),head:element('head')},window:{google},google,fetch,URL,TextEncoder,crypto,atob,btoa,AbortSignal,performance,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 if(v.plano){assert.equal(cb,undefined);assert.equal(JSON.parse(logs.at(-1)).motivo,'PORTAL_OU_CONFIGURACAO_INVALIDOS');}
 else{await cb({credential:token(v.email)});await cb({credential:token(v.email)});
  if(v.isolado===false){assert.equal(chamadas.length,0);assert.equal(logs.length,0);}
  else{
   const r=JSON.parse(logs.at(-1)),sucesso=!Object.keys(v).some(k=>!['logout','off'].includes(k));assert.equal(r.formatos_gmail_p3,sucesso?'OK':'INTERROMPIDO',caso);
   if(chamadas.includes('POST'))assert.ok(chamadas.includes('DELETE'));
   if(v.email||v.abertura)assert.ok(!chamadas.includes('POST'));
   if(v.repeticao||v.ticket)assert.ok(!chamadas.some(x=>x.startsWith('WEB_')));
   if(v.logout)assert.equal(r.sessao_encerrada,false);
   if(caso==='bateria-completa'){assert.equal(r.casos.length,7);assert.ok(r.casos.every(c=>c.resultado==='OK'));assert.equal(emitidos,6);assert.equal(chamadas.filter(c=>c==='POST').length,1);assert.equal(r.casos[6].recusa_pagina,true);assert.equal(r.casos[6].bilhete_emitido,false);}
   fechando=true;await els.find(e=>e.textContent==='Conferir envio desligado').onclick();assert.equal(JSON.parse(logs.at(-1)).fechamento_envio_p3,v.host?'INTERROMPIDO':v.off?'DIVERGENTE':'OK',caso);
  }
 }
 assert.ok(!logs.join().includes(email));assert.ok(!logs.join().includes(ticket));assert.ok(!logs.join().includes(token()));
 out.push({caso,ok:true,requisicoes:chamadas.length});
}
out.push({controles:casos.length,ok:casos.length,falhos:0,DOM_GSI_HTTP:'SIMULADOS',fixtures_bytes_sha256:'REAIS_LOCAIS',operacoes_remotas:0});
writeFileSync(new URL('./controles_formatos_gmail_console.jsonl',import.meta.url),out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(out.at(-1)));
