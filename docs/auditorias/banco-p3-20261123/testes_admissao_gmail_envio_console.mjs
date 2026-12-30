import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const modelo=readFileSync(new URL('./admitir_gmail_envio_console_p3.js',import.meta.url),'utf8');
const token='TOKEN_FICTICIO_PRIVADO',email='usuario.ficticio@gmail.com';
const plano={email,pessoa:'11111111-1111-4111-8111-111111111111',admissao:'22222222-2222-4222-8222-222222222222',exec_pessoa:'33333333-3333-4333-8333-333333333333',exec_admissao:'44444444-4444-4444-8444-444444444444'};
const casos=[
 ['admissao-normal',{},'OK'],['retomada-repeticao',{rep:true},'OK'],
 ['pessoa-negada',{pstatus:403,pbody:{resposta:'NEGADO',motivo:'PERFIL_SEM_OPERACAO'}},'INTERROMPIDO'],
 ['pessoa-id-divergente',{pbody:{resposta:'SUCESSO',resultado:{id:plano.admissao}}},'INTERROMPIDO'],
 ['admissao-negada',{astatus:409,abody:{resposta:'CONFLITO',motivo:'ADMISSAO_VIGENTE_EXISTENTE'}},'INTERROMPIDO'],
 ['admissao-revogada',{revogada:true},'INTERROMPIDO'],['admissao-outro-destino',{destino:true},'INTERROMPIDO'],
 ['pessoa-html',{phtml:true},'INTERROMPIDO'],['admissao-rede',{arede:true},'INTERROMPIDO'],
 ['login-recusado',{login:false},'INTERROMPIDO'],['saida-falha',{saida:false},'OK'],
 ['email-institucional',{plano:{...plano,email:'usuario@institucional.invalid'}},'INTERROMPIDO'],
 ['plano-uuid-invalido',{plano:{...plano,pessoa:'invalido'}},'INTERROMPIDO'],
 ['erro-privado-omitido',{astatus:500,abody:{erro:email+' '+token}},'INTERROMPIDO'],
];
for(const [caso,v,esperado]of casos){
 const logs=[],chamadas=[];let callback;
 const element=()=>({style:{},setAttribute(){},appendChild(){},remove(){},focus(){},select(){}});
 const google={accounts:{id:{initialize(o){callback=o.callback;},renderButton(){}}}};
 const fetch=async(url,o)=>{
   assert.equal(o.credentials,'include');assert.equal(o.redirect,'error');assert.equal(o.headers['x-gradip-requisicao'],'1');
   if(url.endsWith('/api/sessao')){
     chamadas.push(o.method);if(o.method==='POST')return {status:v.login===false?403:200,json:async()=>v.login===false?{resposta:'NEGADO'}:{resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'MANUAL',vinculada:true}};
     return {status:v.saida===false?401:200,json:async()=>v.saida===false?{erro:'SESSAO_AUSENTE'}:{resposta:'SUCESSO'}};
   }
   const b=JSON.parse(o.body);assert.ok(url.startsWith('https://gradip-banco-homologacao.gradip-usp.workers.dev/api/operacoes/'));
   if(url.endsWith('/PES.PESSOA.SALVAR')){
     chamadas.push('PESSOA');assert.deepEqual(b,{execucao_id:plano.exec_pessoa,dados:{id:plano.pessoa,nome:'Pessoa Ficticia do Envio por Gmail'}});
     return {status:v.pstatus??200,json:async()=>{if(v.phtml)throw Error('HTML');return v.pbody??{resposta:v.rep?'REPETICAO':'SUCESSO',resultado:{id:plano.pessoa,versao:1}};}};
   }
   assert.ok(url.endsWith('/ACE.ADMISSAO.CONCEDER'));chamadas.push('ADMISSAO');assert.deepEqual(b,{execucao_id:plano.exec_admissao,dados:{id:plano.admissao,email,pessoa_id:plano.pessoa}});
   if(v.arede)throw Error('REDE '+token);
   return {status:v.astatus??200,json:async()=>v.abody??{resposta:v.rep?'REPETICAO':'SUCESSO',resultado:{id:plano.admissao,pessoa_id:v.destino?plano.admissao:plano.pessoa,unidade_id:null,identidade_id:null,revogada_em:v.revogada?'2026-11-23T00:00:00.000Z':null,versao:1}}};
 };
 vm.runInNewContext(modelo.replace('__CLIENTE_JSON__',JSON.stringify('123-cliente.apps.googleusercontent.com')).replace('__PLANO_JSON__',JSON.stringify(v.plano??plano)),{location:{origin:'https://gradip-servidores-beta.gradip-usp.workers.dev'},document:{getElementById:()=>null,createElement:element,body:element(),head:element()},window:{google},google,fetch,AbortSignal,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}}});
 if(callback){await callback(Object.freeze({credential:token}));await callback({credential:token});}
 const r=JSON.parse(logs.at(-1));assert.equal(r.admissao_gmail_envio_p3,esperado,caso);assert.ok(!logs.join().includes(token));assert.ok(!logs.join().includes(email));
 if(esperado==='OK'){assert.deepEqual(chamadas,['POST','PESSOA','ADMISSAO','DELETE']);assert.equal(r.perfis_concedidos_neste_passo,0);}
 if(v.pstatus||v.pbody||v.phtml||v.login===false)assert.ok(!chamadas.includes('ADMISSAO'));
 console.log(JSON.stringify({caso,ok:true,admissao:r.admissao_gmail_envio_p3,requisicoes:chamadas}));
}
console.log(JSON.stringify({controles:casos.length,ok:casos.length,falhos:0,DOM_GSI_HTTP:'simulados',operacoes_remotas:0}));
