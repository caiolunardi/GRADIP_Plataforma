import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resolve } from 'node:path';
const codigo=readFileSync(new URL('./DiagnosticoCicloP3.js',import.meta.url),'utf8');
const nucleo=readFileSync(resolve(process.argv[2],'adaptador/apps-script/Nucleo.js'),'utf8');
const tarefa={id:'TAREFA_PRIVADA',reserva_id:'RESERVA_PRIVADA',tipo_codigo:'DRIVE.PASTA.CRIAR',payload:{pasta_superior_drive_id:'PAI_PRIVADO',nome:'Ficticia'}};
const casos=[
 ['fila-vazia',{},'CONEXAO_OK_FILA_VAZIA'],['uma-tarefa',{tarefa:true},'CICLO_OK_COM_TAREFA'],
 ['token-recusado',{status:401,body:{erro:'CLIENTE_INCORRETO'}},'INTERROMPIDO'],['conta-recusada',{status:403,body:{resposta:'NEGADO',motivo:'CLIENTE_NAO_AUTORIZADO'}},'INTERROMPIDO'],
 ['html',{html:true},'INTERROMPIDO'],['rede',{rede:true},'INTERROMPIDO'],['configuracao-local',{config:true},'INTERROMPIDO'],
 ['trava-ocupada',{trava:true},'INTERROMPIDO'],['conclusao-recusada',{tarefa:true,conclusao:true},'INTERROMPIDO'],
 ['efeito-google-falha',{tarefa:true,googleFalha:true},'CICLO_COM_FALHA_DE_TAREFA'],
 ['lista-ausente',{body:{resposta:'SUCESSO'}},'INTERROMPIDO'],['lista-excessiva',{body:{resposta:'SUCESSO',tarefas:[tarefa,tarefa]}},'INTERROMPIDO'],
 ['erro-privado-omitido',{status:500,body:{erro:'email.privado@institucional.invalid TOKEN_PRIVADO'}},'INTERROMPIDO'],
];
for(const [caso,v,esperado]of casos){
 let chamadas=0,escritas=0,liberacoes=0;const logs=[];
 const contexto={console:{log:s=>logs.push(s)},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({AMBIENTE:v.config?'producao':'homologacao',CLIENTE:'ADAPTADOR_WORKSPACE',WORKER_URL:'https://gradip-banco-homologacao.gradip-usp.workers.dev'})[k]})},LockService:{getScriptLock:()=>({tryLock:()=>!v.trava,releaseLock:()=>liberacoes++})},Utilities:{getUuid:()=> 'UUID_FICTICIO'},ScriptApp:{getIdentityToken:()=> 'TOKEN_PRIVADO'},UrlFetchApp:{fetch:(url,o)=>{
   chamadas++;assert.equal(o.headers.Authorization,'Bearer TOKEN_PRIVADO');assert.equal(o.followRedirects,false);
   const body=JSON.parse(o.payload),reserva=url.endsWith('/reservar');if(reserva)assert.equal(body.limite,1);else assert.ok(url.endsWith('/concluir'));
   if(v.rede)throw Error('email.privado@institucional.invalid TOKEN_PRIVADO');
   const status=reserva?(v.status??200):(v.conclusao?403:200);
   const resposta=reserva?(v.body??{resposta:'SUCESSO',tarefas:v.tarefa?[tarefa]:[]}):(v.conclusao?{resposta:'NEGADO',motivo:'RESERVA_VENCIDA'}:{resposta:'SUCESSO'});
   return {getResponseCode:()=>status,getContentText:()=>v.html?'HTML TOKEN_PRIVADO':JSON.stringify(resposta)};
 }},fachada_:()=>({ambiente:'homologacao',drive:{acharPorPropriedade:()=>null,criarPasta:()=>{if(v.googleFalha)throw Error('Cota email.privado@institucional.invalid');escritas++;return 'ARQUIVO_PRIVADO';}}})};
 vm.createContext(contexto);vm.runInContext(nucleo,contexto);vm.runInContext(codigo,contexto);const r=contexto.diagnosticarCicloP3();
 assert.equal(r.diagnostico_ciclo_p3,esperado,caso);assert.equal(liberacoes,v.trava||v.config?0:1);
 for(const proibido of ['TOKEN_PRIVADO','TAREFA_PRIVADA','RESERVA_PRIVADA','ARQUIVO_PRIVADO','email.privado@institucional.invalid'])assert.ok(!logs.join().includes(proibido));
 if(v.conclusao){assert.equal(escritas,1);assert.equal(r.efeito_pode_ter_ocorrido,true);}
 if(v.status||v.config||v.trava||v.rede)assert.equal(escritas,0);
 console.log(JSON.stringify({caso,ok:true,diagnostico:r.diagnostico_ciclo_p3,chamadas,efeitos_ficticios:escritas}));
}
console.log(JSON.stringify({controles:casos.length,ok:casos.length,falhos:0,nucleo:'original 5c8376c',Google_e_HTTP:'simulados',operacoes_remotas:0}));
