import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./webapp_desligado_console_p3.js',import.meta.url),'utf8');
const url='https://script.google.com/macros/s/IDENTIFICADOR_FICTICIO_PRIVADO_DO_ENSAIO/exec';
const casos=[
 ['desligado-legivel',{},'OK'],['acesso-Workspace',{status:403,html:true},'INTERROMPIDO'],
 ['html-login',{html:true},'INTERROMPIDO'],['envio-aberto',{body:{ok:false,erro:'PEDIDO_INVALIDO'}},'INTERROMPIDO'],
 ['rede-CORS',{rede:true},'INTERROMPIDO'],['timeout',{timeout:true},'INTERROMPIDO'],
 ['origem-errada',{origem:'https://exemplo.invalid'},'INTERROMPIDO'],['url-dev',{url:url.replace('/exec','/dev')},'INTERROMPIDO'],
 ['host-errado',{url:url.replace('script.google.com','script.google.com.exemplo.invalid')},'INTERROMPIDO'],
 ['erro-bruto-omitido',{body:{ok:false,erro:'TOKEN_PRIVADO email@ficticio.invalid'}},'INTERROMPIDO'],
];
for(const [caso,v,esperado]of casos){
 const logs=[],elements=[];let chamadas=0;
 const criar=tag=>{const e={tag,style:{},setAttribute(){},appendChild(){},remove(){},focus(){},select(){}};elements.push(e);return e;};
 const codigo=modelo.replace('__WEBAPP_JSON__',JSON.stringify(v.url??url));
 vm.runInNewContext(codigo,{URL,location:{origin:v.origem??'https://gradip-servidores-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:criar,body:{appendChild(){}}},navigator:{clipboard:{writeText:async()=>{}}},AbortSignal,console:{log:s=>logs.push(s)},fetch:async(target,o)=>{
   chamadas++;assert.equal(target,url);assert.equal(o.credentials,'omit');assert.equal(o.method,'POST');assert.equal(o.headers['content-type'],'text/plain;charset=utf-8');assert.equal(o.body,'{}');assert.equal(Object.keys(o.headers).length,1);
   if(v.rede)throw Error('URL_PRIVADA');if(v.timeout)throw {name:'TimeoutError'};
   return {status:v.status??200,redirected:true,url:'https://script.googleusercontent.com/macros/echo?user_content_key=CHAVE_PRIVADA',json:async()=>{if(v.html)throw Error('HTML_PRIVADO');return v.body??{ok:false,erro:'ENVIO_DESLIGADO'};}};
 }});
 const b=elements.find(e=>e.tag==='button'&&e.textContent==='Testar acesso');if(b){await b.onclick();await b.onclick();assert.equal(chamadas,1);}
 const r=JSON.parse(logs.at(-1));assert.equal(r.webapp_desligado_p3,esperado,caso);
 for(const privado of ['IDENTIFICADOR_FICTICIO_PRIVADO_DO_ENSAIO','CHAVE_PRIVADA','TOKEN_PRIVADO','email@ficticio.invalid'])assert.ok(!logs.join().includes(privado));
 console.log(JSON.stringify({caso,ok:true,resultado:r.webapp_desligado_p3,chamadas}));
}
console.log(JSON.stringify({controles:casos.length,ok:casos.length,falhos:0,navegador_e_HTTP:'simulados',Google_real:false,operacoes_remotas:0}));
