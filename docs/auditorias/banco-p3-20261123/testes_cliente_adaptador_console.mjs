import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./cliente_adaptador_console_p3.js',import.meta.url),'utf8');
const token='TOKEN_FICTICIO_NUNCA_IMPRIMIR',email='execucao.ficticia@institucional.invalid';
const plano={execucao_id:'11111111-1111-4111-8111-111111111111',conta_execucao:email};
const sucesso={resposta:'SUCESSO',resultado:{codigo:'ADAPTADOR_WORKSPACE',ativo:1,configurado:1}};
const casos=[
 ['cadastro-autorizado',{},'OK'],['retomada-repeticao',{op:{...sucesso,resposta:'REPETICAO'}},'OK'],
 ['perfil-recusado',{opStatus:403,op:{resposta:'NEGADO',motivo:'PERFIL_SEM_OPERACAO'}},'INTERROMPIDO'],
 ['negado-com-http200',{op:{resposta:'NEGADO'}},'INTERROMPIDO'],['erro-bruto-omitido',{opStatus:500,op:{erro:email+' '+token}},'INTERROMPIDO'],
 ['operacao-html',{opHTML:true},'INTERROMPIDO'],['operacao-sem-resposta',{opRede:true},'INTERROMPIDO'],
 ['conta-nao-configurada',{op:{...sucesso,resultado:{...sucesso.resultado,configurado:0}}},'INTERROMPIDO'],
 ['cliente-divergente',{op:{...sucesso,resultado:{...sucesso.resultado,codigo:'OUTRO'}}},'INTERROMPIDO'],
 ['cliente-inativo',{op:{...sucesso,resultado:{...sucesso.resultado,ativo:0}}},'INTERROMPIDO'],
 ['gmail-executor-recusado',{plano:{...plano,conta_execucao:'pessoal@gmail.com'}},'INTERROMPIDO'],
 ['uuid-invalido',{plano:{...plano,execucao_id:'invalido'}},'INTERROMPIDO'],
 ['login-recusado',{loginStatus:403,login:{resposta:'NEGADO'}},'INTERROMPIDO'],
 ['vinculo-divergente',{login:{resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'AUTOMATICA',vinculada:true}},'INTERROMPIDO'],
 ['cadastro-ok-saida-falha',{saidaStatus:401,saida:{erro:'SESSAO_AUSENTE'}},'OK'],
 ['rede-no-login',{loginRede:true},'INTERROMPIDO'],
];
for(const [caso,v,esperado] of casos){
 const logs=[],chamadas=[];let callback;
 const element=()=>({style:{},setAttribute(){},appendChild(){},remove(){},focus(){},select(){}});
 const google={accounts:{id:{initialize(o){callback=o.callback;},renderButton(){}}}};
 const buscar=async(url,o)=>{
   assert.equal(o.credentials,'include');assert.equal(o.redirect,'error');assert.equal(o.headers['x-gradip-requisicao'],'1');
   if(url.endsWith('/api/operacoes/INT.CLIENTE.SALVAR')){
     chamadas.push('OPERACAO');assert.equal(url,'https://gradip-banco-homologacao.gradip-usp.workers.dev/api/operacoes/INT.CLIENTE.SALVAR');
     assert.deepEqual(JSON.parse(o.body),{execucao_id:plano.execucao_id,dados:{codigo:'ADAPTADOR_WORKSPACE',conta_execucao:email,ativo:true}});
     if(v.opRede)throw Error('REDE');return {status:v.opStatus??200,json:async()=>{if(v.opHTML)throw Error('HTML');return v.op??sucesso;}};
   }
   assert.equal(url,'https://gradip-banco-homologacao.gradip-usp.workers.dev/api/sessao');chamadas.push(o.method);
   if(o.method==='POST'){
     assert.equal(JSON.parse(o.body).credencial,token);if(v.loginRede)throw Error('REDE');
     return {status:v.loginStatus??200,json:async()=>v.login??{resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'MANUAL',vinculada:true,expira_em:'2026-11-23T23:00:00.000Z'}};
   }
   assert.equal(o.method,'DELETE');return {status:v.saidaStatus??200,json:async()=>v.saida??{resposta:'SUCESSO'}};
 };
 const codigo=modelo.replace('__CLIENTE_JSON__',JSON.stringify('123-cliente.apps.googleusercontent.com')).replace('__PLANO_JSON__',JSON.stringify(v.plano??plano));
 vm.runInNewContext(codigo,{location:{origin:'https://gradip-servidores-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:element,body:element(),head:element()},window:{google},google,fetch:buscar,AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 if(callback){await callback(Object.freeze({credential:token}));await callback({credential:token});}
 const r=JSON.parse(logs.at(-1));assert.equal(r.cliente_adaptador_p3,esperado,caso);assert.ok(!logs.join().includes(token));assert.ok(!logs.join().includes(email));
 assert.ok(chamadas.filter(c=>c==='OPERACAO').length<=1);
 if(esperado==='OK'){assert.equal(chamadas.filter(c=>c==='OPERACAO').length,1);assert.equal(r.conta_configurada,true);assert.equal(r.sessao_encerrada,!v.saidaStatus);}
 if(v.loginStatus||v.loginRede||v.login)assert.ok(!chamadas.includes('OPERACAO'));
 console.log(JSON.stringify({caso,ok:true,cliente_adaptador_p3:r.cliente_adaptador_p3,requisicoes:chamadas}));
}
console.log(JSON.stringify({controles:casos.length,ok:casos.length,falhos:0,DOM_GSI_HTTP:'simulados',google_real:false,operacoes_remotas:0}));
