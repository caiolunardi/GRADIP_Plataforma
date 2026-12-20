import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./login_console_p3.js',import.meta.url),'utf8');
const token='TOKEN_FICTICIO_QUE_NUNCA_APARECE_NA_SAIDA';
const origem='https://gradip-servidores-beta.gradip-usp.workers.dev';
const cliente='123-clienteFicticio.apps.googleusercontent.com';
const casos=[
 ['login-vinculo-cookie-e-saida',{},'OK'],
 ['gmail-nao-admitido',{loginStatus:403,login:{resposta:'NEGADO',motivo:'CONTA_NAO_ADMITIDA'}},'INTERROMPIDO'],
 ['google-sem-credencial',{semCredencial:true},'INTERROMPIDO'],
 ['vinculo-automatico',{login:{resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'AUTOMATICA',vinculada:true}},'INTERROMPIDO'],
 ['portal-divergente',{login:{resposta:'SUCESSO',portal:'ALUNO',vinculacao:'MANUAL',vinculada:true}},'INTERROMPIDO'],
 ['cookie-nao-enviado',{logoutStatus:401,logout:{erro:'SESSAO_AUSENTE'}},'LOGIN_CONFIRMADO_SAIDA_PENDENTE'],
 ['falha-de-rede',{rede:true},'INTERROMPIDO'],
 ['resposta-html',{html:true},'INTERROMPIDO'],
 ['falha-de-saida',{redeSaida:true},'LOGIN_CONFIRMADO_SAIDA_PENDENTE'],
 ['motivo-bruto-omitido',{loginStatus:500,login:{erro:'privado.nome@gmail.com '+token}},'INTERROMPIDO'],
 ['origem-divergente',{origem:'https://exemplo.invalid'},'INTERROMPIDO'],
 ['cliente-invalido',{cliente:'erro'},'INTERROMPIDO'],
];
for(const [caso,v,esperado] of casos){
 const nodes=[],logs=[],chamadas=[];let callback,loads=0,render=0;
 const element=tag=>({tag,style:{},children:[],setAttribute(){},appendChild(e){this.children.push(e);nodes.push(e);},remove(){},focus(){},select(){}});
 const google={accounts:{id:{initialize(o){callback=o.callback;assert.equal(o.client_id,cliente);assert.equal(o.auto_select,false);},renderButton(){render++;}}}};
 const document={getElementById:()=>null,createElement:element,body:element('body'),head:{appendChild(e){loads++;assert.equal(e.src,'https://accounts.google.com/gsi/client');e.onload();}}};
 const buscar=async(url,o)=>{
   assert.equal(url,'https://gradip-banco-homologacao.gradip-usp.workers.dev/api/sessao');assert.equal(o.credentials,'include');assert.equal(o.redirect,'error');assert.equal(o.headers['x-gradip-requisicao'],'1');chamadas.push(o.method);
   if(o.method==='POST'){
     assert.equal(JSON.parse(o.body).credencial,token);if(v.rede)throw Error('REDE');
     return {status:v.loginStatus??200,json:async()=>{if(v.html)throw Error('HTML '+token);return v.login??{resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'MANUAL',vinculada:true,expira_em:'2026-11-23T23:00:00.000Z'};}};
   }
   assert.equal(o.method,'DELETE');assert.equal(o.body,undefined);if(v.redeSaida)throw Error('SAIDA');
   return {status:v.logoutStatus??200,json:async()=>v.logout??{resposta:'SUCESSO'}};
 };
 vm.runInNewContext(modelo.replace('__CLIENTE_JSON__',JSON.stringify(v.cliente??cliente)),{location:{origin:v.origem??origem},document,window:{google},google,fetch:buscar,AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 if(callback){const entrada=Object.freeze(v.semCredencial?{}:{credential:token});await callback(entrada);await callback({credential:token});}
 const resultado=JSON.parse(logs.at(-1));assert.equal(resultado.login_p3,esperado,caso);assert.ok(!JSON.stringify(logs).includes(token));assert.ok(!JSON.stringify(logs).includes('privado.nome@gmail.com'));
 if(callback&&!v.semCredencial)assert.deepEqual(chamadas,['POST','DELETE']);else assert.equal(chamadas.length,0);
 if(esperado==='OK')assert.equal(resultado.cookie_de_sessao,'FUNCIONOU_NO_NAVEGADOR');
 console.log(JSON.stringify({caso,ok:true,resultado:resultado.login_p3,requisicoes:chamadas}));
}
assert.ok(!/localStorage|sessionStorage|document\.cookie|eval\(/.test(modelo));
console.log(JSON.stringify({controles:casos.length,ok:casos.length,falhos:0,navegador:'DOM/GSI/HTTP simulados',google_real:false,operacoes_remotas:0}));
