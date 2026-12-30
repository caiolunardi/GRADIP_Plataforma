import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./prazo_gmail_console_p3.js',import.meta.url),'utf8');
const email='usuario.ficticio@gmail.com',bilhete='b'.repeat(43),token='eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({email})).toString('base64url')+'.FICTICIO';
const plano={email,pessoa:'11111111-1111-4111-8111-111111111111',documento:'22222222-2222-4222-8222-222222222222',bilhete:'33333333-3333-4333-8333-333333333333',execucao:'44444444-4444-4444-8444-444444444444'};
const casos=[['prazo-monotono-e-preflight',{}],['CORS-sem-confirmacao',{cors:false}],['JSON-obteve-resposta',{jsonResposta:true}],['JSON-timeout',{jsonTimeout:true}],['envio-nao-aberto',{abertura:'ENVIO_DESLIGADO'}],['login-negado',{login:403}],['emissao-repetida',{repeticao:true}],['bilhete-ausente',{semBilhete:true}],['prazo-invalido',{prazo:'invalido'}],['vencimento-retorno-divergente',{h54erro:'ENVIO_DESLIGADO'}],['vencimento-aceito-indevidamente',{h54ok:true}],['fechamento-antes-de-vencer',{cancelar:true}],['fechamento-prematuro',{naoFechou:true}],['logout-falhou',{logout:true}],['rede-na-apresentacao',{rede:true}]];
const linhas=[];
for(const [caso,v]of casos){
 const logs=[],chamadas=[],els=[];let callback,tempo=0,intervalo=null,fechando=false,aberto=true;
 const el=tag=>{const e={tag,style:{},checked:true,setAttribute(){},appendChild(){},remove(){},focus(){},select(){}};els.push(e);return e;};
 const google={accounts:{id:{initialize(o){callback=o.callback;},renderButton(){}}}};
 const fetch=async(url,o)=>{
  const b=JSON.parse(o.body??'null');
  if(url.startsWith('https://script.google.com/')){
   assert.equal(o.credentials,'omit');assert.equal(o.redirect,'follow');
   if(o.headers['content-type']==='application/json'){
    chamadas.push('JSON_PREFLIGHT');assert.deepEqual(b,{});if(v.jsonResposta)return {status:200,json:async()=>({ok:false,erro:'TIPO_DE_CONTEUDO'})};if(v.jsonTimeout)throw Object.assign(Error('privado '+email),{name:'TimeoutError'});throw new TypeError('CORS '+email);
   }
   assert.equal(o.headers['content-type'],'text/plain;charset=utf-8');let j;
   if(!Object.keys(b).length){chamadas.push('VAZIO');j={ok:false,erro:fechando?(aberto?'PEDIDO_INVALIDO':'ENVIO_DESLIGADO'):(v.abertura??'PEDIDO_INVALIDO')};}
   else {
    assert.equal(b.bilhete,bilhete);assert.equal(Buffer.from(b.conteudo_base64,'base64').length,709);
    if(fechando){assert.equal(aberto,false);chamadas.push('DESLIGADO_COMPLETO');j={ok:false,erro:'ENVIO_DESLIGADO'};}
    else {assert.ok(tempo>=11*60*1000);chamadas.push('VENCIDO');if(v.rede)throw Error(bilhete);j={ok:v.h54ok??false,erro:v.h54erro??'BILHETE_VENCIDO'};}
   }
   return {status:200,url:'https://script.googleusercontent.com/macros/echo',redirected:true,json:async()=>j};
  }
  assert.ok(url.startsWith('https://gradip-banco-homologacao.gradip-usp.workers.dev/'));assert.equal(o.credentials,'include');
  if(url.endsWith('/api/sessao')){chamadas.push(o.method);if(o.method==='POST')return {status:v.login??200,json:async()=>({resposta:v.login?'NEGADO':'SUCESSO',portal:'ALUNO',vinculacao:'MANUAL',vinculada:true})};return {status:v.logout?401:200,json:async()=>({resposta:v.logout?'NEGADO':'SUCESSO'})};}
  chamadas.push('EMITIR');assert.equal(b.execucao_id,plano.execucao);assert.equal(b.dados.id,plano.documento);assert.equal(b.dados.bilhete_id,plano.bilhete);
  return {status:200,json:async()=>({resposta:v.repeticao?'REPETICAO':'SUCESSO',resultado:{id:plano.documento,bilhete_id:plano.bilhete,estado:'AGUARDANDO_TRANSFERENCIA',expira_em:v.prazo??'2026-11-23T20:00:00.000Z'},devolvido:v.semBilhete?{}:{bilhete}})};
 };
 const codigo=modelo.replace('__CLIENTE_JSON__',JSON.stringify('123-cliente.apps.googleusercontent.com')).replace('__WEBAPP_JSON__',JSON.stringify('https://script.google.com/macros/s/'+'FICTICIO'.repeat(4)+'/exec')).replace('__PLANO_JSON__',JSON.stringify(plano));
 vm.runInNewContext(codigo,{location:{origin:'https://gradip-plataforma-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:el,createTextNode:t=>({textContent:t}),body:el('body'),head:el('head')},window:{google},google,fetch,URL,TextEncoder,crypto,atob,btoa,Date,performance:{now:()=>tempo},setInterval:fn=>{intervalo=fn;return 1;},clearInterval:()=>{intervalo=null;},AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 const inputs=els.filter(e=>e.tag==='input');inputs[1].checked=v.cors!==false;
 await callback(Object.freeze({credential:token}));await callback({credential:token});
 const testar=els.find(e=>e.textContent==='Testar bilhete vencido'),conferir=els.find(e=>e.textContent==='Conferir envio desligado');
 const emitido=!v.abertura&&!v.login&&!v.repeticao&&!v.semBilhete&&!v.prazo;
 if(emitido){
  await testar.onclick();assert.ok(!chamadas.includes('VENCIDO'));
  if(!v.cancelar){tempo=11*60*1000-1;intervalo();await testar.onclick();assert.ok(!chamadas.includes('VENCIDO'));tempo++;intervalo();await testar.onclick();const n=chamadas.length;await testar.onclick();assert.equal(chamadas.length,n);}
 }
 fechando=true;aberto=!!v.naoFechou;await conferir.onclick();
 if(v.naoFechou){assert.equal(chamadas.at(-1),'VAZIO');assert.equal(JSON.parse(logs.at(-1)).fechamento_envio_p3,'DIVERGENTE');aberto=false;await conferir.onclick();}
 const r=JSON.parse(logs.at(-1));assert.equal(r.fechamento_envio_p3,'OK');
 if(emitido&&!v.cancelar&&!v.rede){assert.equal(r.h54,v.h54erro||v.h54ok?'DIVERGENTE':'RECUSA_OK_ROTINA_DIARIA_PENDENTE');assert.equal(r.h56_preflight,v.cors===false||v.jsonResposta||v.jsonTimeout?'PENDENTE':'CONFIRMADO_PELO_RESPONSAVEL');assert.equal(r.rotina_diaria,'PENDENTE');}
 if(v.cancelar){assert.equal(r.prazo_gmail_p3,'ENCERRADO_SEM_TESTAR_PRAZO');assert.ok(!chamadas.includes('VENCIDO'));}
 if(v.logout)assert.equal(r.sessao_encerrada,false);
 assert.ok(!logs.join().includes(token));assert.ok(!logs.join().includes(bilhete));assert.ok(!logs.join().includes(email));
 const out={caso,ok:true,requisicoes:chamadas};linhas.push(out);console.log(JSON.stringify(out));
}
const r={controles:casos.length,ok:casos.length,falhos:0,tempo:'SIMULADO_SO_NO_TESTE',DOM_GSI_HTTP:'SIMULADOS',operacoes_remotas:0};linhas.push(r);console.log(JSON.stringify(r));writeFileSync(new URL('./controles_prazo_gmail_console.jsonl',import.meta.url),linhas.map(r=>JSON.stringify(r)).join('\n')+'\n');
