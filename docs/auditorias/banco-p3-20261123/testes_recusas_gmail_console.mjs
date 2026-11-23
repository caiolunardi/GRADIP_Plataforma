import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./recusas_gmail_console_p3.js',import.meta.url),'utf8');
const email='usuario.ficticio@gmail.com',bilhete='b'.repeat(43);
const p={email,pessoa:'11111111-1111-4111-8111-111111111111',documento:'22222222-2222-4222-8222-222222222222',bilhete:'33333333-3333-4333-8333-333333333333',execucao:'44444444-4444-4444-8444-444444444444'};
const token=(e=email)=>'eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({email:e})).toString('base64url')+'.ASSINATURA_FICTICIA';
const casos=[['recusas-e-fechamento',{}],['sem-isolamento',{isolado:false}],['conta-errada',{email:'outra.ficticia@gmail.com'}],['abertura-desligada',{abertura:'ENVIO_DESLIGADO'}],['login-negado',{login:403}],['H53-aceito-indevidamente',{h53ok:true}],['H53-erro-diferente',{h53erro:'BILHETE_INVALIDO'}],['H53-documento-vazado',{h53doc:true}],['emissao-repetida',{repeticao:true}],['emissao-sem-segredo',{semBilhete:true}],['emissao-id-divergente',{idErrado:true}],['H55-aceito-indevidamente',{h55ok:true}],['H55-erro-diferente',{h55erro:'FALHA_TEMPORARIA'}],['H55-documento-divergente',{h55doc:true}],['H55-rede',{rede:true}],['logout-falhou',{logout:true}],['fechamento-antes-da-remocao',{naoFechou:true}],['fechamento-completo-divergente',{fechoCheio:true}],['H55-html',{html:true}],['erro-privado-omitido',{h55erro:email+' '+bilhete}]];
casos.push(['GSI-nao-inicializou',{gsiErro:true}],['biblioteca-nao-carregou',{libErro:true}]);
const linhas=[];
for(const [caso,v]of casos){
 const logs=[],chamadas=[],elementos=[],desconhecidos=[];let callback,fechando=false,aberto=true,dados=null;
 const el=tag=>{const e={tag,style:{},checked:v.isolado!==false,setAttribute(){},appendChild(){},remove(){},focus(){},select(){}};elementos.push(e);return e;};
 const google={accounts:{id:{initialize(o){if(v.gsiErro)throw Error('ERRO_GSI');callback=o.callback;},renderButton(){}}}};
 const fetch=async(url,o)=>{
  const b=JSON.parse(o.body??'null');
  if(url.startsWith('https://script.google.com/')){
   assert.equal(o.credentials,'omit');assert.equal(o.redirect,'follow');assert.deepEqual(Object.keys(o.headers),['content-type']);assert.equal(o.headers['content-type'],'text/plain;charset=utf-8');
   let j;
   if(!Object.keys(b).length){chamadas.push('VAZIO');j={ok:false,erro:fechando?(aberto?'PEDIDO_INVALIDO':'ENVIO_DESLIGADO'):(v.abertura??'PEDIDO_INVALIDO')};}
   else {
    assert.deepEqual(Object.keys(b).sort(),['bilhete','conteudo_base64']);const bytes=Buffer.from(b.conteudo_base64,'base64');assert.equal(bytes.length,709);assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
    const sha=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
    if(fechando){chamadas.push('FECHAMENTO_COMPLETO');assert.equal(b.bilhete,bilhete);assert.equal(sha,dados.sha256);assert.equal(aberto,false);j={ok:false,erro:v.fechoCheio?'BILHETE_RECUSADO':'ENVIO_DESLIGADO'};}
    else if(b.bilhete!==bilhete){
     chamadas.push('H53');desconhecidos.push(b.bilhete);assert.match(b.bilhete,/^[A-Za-z0-9_-]{43}$/);assert.equal(sha,'068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118');
     j={ok:v.h53ok??false,erro:v.h53erro??'BILHETE_INEXISTENTE',...(v.h53doc?{documento_id:p.documento}:{})};
    }else{
     chamadas.push('H55');assert.equal(bytes.length,dados.tamanho_bytes);assert.notEqual(sha,dados.sha256);assert.equal(bytes.at(-1),11);
     if(v.rede)throw Error('rede '+email+' '+bilhete);
     j={ok:v.h55ok??false,erro:v.h55erro??'CONTEUDO_DIVERGENTE',documento_id:v.h55doc?p.pessoa:p.documento};
    }
   }
   return {status:200,url:'https://script.googleusercontent.com/macros/echo',redirected:true,json:async()=>{if(v.html&&chamadas.at(-1)==='H55')throw Error('HTML '+email);return j;}};
  }
  assert.ok(url.startsWith('https://gradip-banco-homologacao.gradip-usp.workers.dev/'));assert.equal(o.credentials,'include');assert.equal(o.headers['x-gradip-requisicao'],'1');
  if(url.endsWith('/api/sessao')){
   chamadas.push(o.method);if(o.method==='POST'){assert.equal(b.credencial,token(v.email));return {status:v.login??200,json:async()=>({resposta:v.login?'NEGADO':'SUCESSO',portal:'ALUNO',vinculacao:'MANUAL',vinculada:true})};}
   return {status:v.logout?401:200,json:async()=>({resposta:v.logout?'NEGADO':'SUCESSO'})};
  }
  chamadas.push('EMITIR');assert.ok(url.endsWith('/DOC.BILHETE.EMITIR'));dados=b.dados;assert.equal(b.execucao_id,p.execucao);assert.equal(dados.id,p.documento);assert.equal(dados.bilhete_id,p.bilhete);assert.equal(dados.formato,'PDF');assert.equal(dados.tipo_codigo,'RG');assert.ok(!JSON.stringify(b).includes('%PDF'));
  return {status:200,json:async()=>({resposta:v.repeticao?'REPETICAO':'SUCESSO',resultado:{id:v.idErrado?p.pessoa:p.documento,bilhete_id:p.bilhete,estado:'AGUARDANDO_TRANSFERENCIA'},devolvido:v.semBilhete?{}:{bilhete}})};
 };
 const codigo=modelo.replace('__CLIENTE_JSON__',JSON.stringify('123-cliente.apps.googleusercontent.com')).replace('__WEBAPP_JSON__',JSON.stringify('https://script.google.com/macros/s/'+'FICTICIO'.repeat(4)+'/exec')).replace('__PLANO_JSON__',JSON.stringify(p));
 vm.runInNewContext(codigo,{location:{origin:'https://gradip-plataforma-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:el,createTextNode:t=>({textContent:t}),body:el('body'),head:el('head')},window:v.libErro?{}:{google},google,fetch,URL,TextEncoder,crypto,atob,btoa,AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 if(v.libErro)elementos.find(e=>e.tag==='script').onerror();
 if(callback){await callback(Object.freeze({credential:token(v.email)}));await callback({credential:token(v.email)});}
 if(v.isolado===false){assert.equal(logs.length,0);assert.equal(chamadas.length,0);}
 else {
  const antes=JSON.parse(logs.at(-1)),esperado=Object.keys(v).every(k=>['logout','naoFechou','fechoCheio'].includes(k))?'OK':'INTERROMPIDO';assert.equal(antes.recusas_gmail_p3,esperado,caso);
  const conferir=elementos.find(e=>e.textContent==='Conferir envio desligado');fechando=true;aberto=!!v.naoFechou;await conferir.onclick();
  if(v.naoFechou){assert.ok(!chamadas.includes('FECHAMENTO_COMPLETO'));assert.equal(JSON.parse(logs.at(-1)).fechamento_envio_p3,'DIVERGENTE');aberto=false;await conferir.onclick();}
  const fim=JSON.parse(logs.at(-1));assert.equal(fim.fechamento_envio_p3,v.fechoCheio?'DIVERGENTE':'OK');assert.equal(fim.conferencia_d1_drive,'PENDENTE');
  if(esperado==='OK'){assert.equal(fim.h53,'OK');assert.equal(fim.h55,'OK');assert.equal(fim.recusa_desligado_com_corpo_completo,!v.fechoCheio);}
  if(v.logout)assert.equal(fim.sessao_encerrada,false);
  if(v.h53ok||v.h53erro||v.h53doc)assert.ok(!chamadas.includes('EMITIR'));
  if(v.repeticao||v.semBilhete||v.idErrado)assert.ok(!chamadas.includes('H55'));
  if(caso==='recusas-e-fechamento'){assert.deepEqual(chamadas,['VAZIO','POST','H53','EMITIR','H55','DELETE','VAZIO','FECHAMENTO_COMPLETO']);const n=chamadas.length;await conferir.onclick();assert.equal(chamadas.length,n);}
 }
 assert.ok(!logs.join().includes(email));assert.ok(!logs.join().includes(bilhete));assert.ok(!logs.join().includes(token()));for(const b of desconhecidos)assert.ok(!logs.join().includes(b));
 const r={caso,ok:true,requisicoes:chamadas};linhas.push(r);console.log(JSON.stringify(r));
}
const resumo={controles:casos.length,ok:casos.length,falhos:0,DOM_GSI_HTTP:'SIMULADOS',operacoes_remotas:0};linhas.push(resumo);console.log(JSON.stringify(resumo));writeFileSync(new URL('./controles_recusas_gmail_console.jsonl',import.meta.url),linhas.map(r=>JSON.stringify(r)).join('\n')+'\n');
