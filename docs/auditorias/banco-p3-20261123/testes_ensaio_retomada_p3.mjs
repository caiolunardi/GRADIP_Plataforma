import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {novoPlano,PNG_BASE64,PNG_SHA} from './fixture_retomada_p3.mjs';
const raiz=resolve(process.argv[2]),modelo=readFileSync(new URL('./EnsaioRetomadaP3.js',import.meta.url),'utf8'),driveModelo=readFileSync(new URL('./ConferirRetomadaP3.js',import.meta.url),'utf8');
const casos=[['completo-e-reexecucao',{}],['envio-aberto',{aberto:true}],['ambiente-divergente',{ambiente:true}],['worker-divergente',{worker:true}],['trava-ocupada',{trava:true}],['token-recusado',{auth:true}],['google-falha',{google:true}],['reserva-longa',{longa:true}],['retomada-falha-rede',{redeRetoma:true}],['estado-parcial-preservado',{estado:true}]];
const saidas=[];
for(const [caso,v] of casos){
 const p=novoPlano(randomUUID()),properties=new Map(Object.entries({AMBIENTE:v.ambiente?'producao':'homologacao',CLIENTE:'ADAPTADOR_WORKSPACE',WORKER_URL:v.worker?'https://errado.invalid':'https://gradip-banco-homologacao.gradip-usp.workers.dev',PASTA_RECEBIDOS_ID:'PASTA_FICTICIA_PRIVADA_123'}));if(v.aberto)properties.set('ENVIO_DIRETO','ABERTO');
 if(v.estado)properties.set('GRADIP_H42_H43_'+p.ids.evento,JSON.stringify({fase:'INTERROMPIDA',resumo:{retomada_p3:'INTERROMPIDA',H42:'PENDENTE',H43:'PENDENTE',provas:[]}}));
 let clock=Date.now(),calls=0,creates=0,locked=0;const inicio=clock,logs=[],files=new Map(),tickets=p.casos.map(c=>({c,tentativas:0,ate:null,concluido:false,expires:inicio+600000}));
 class Relogio extends Date{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}
 const response=(status,j)=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(j)});
 const fetch=(url,o)=>{
  calls++;assert.equal(o.headers.Authorization,'Bearer IDENTIDADE_PRIVADA_NAO_PUBLICAR');assert.equal(o.headers['X-Gradip-Cliente'],'ADAPTADOR_WORKSPACE');
  if(v.auth)return response(403,{resposta:'NEGADO',motivo:'CLIENTE_NAO_AUTORIZADO'});
  const b=JSON.parse(o.payload),usar=url.endsWith('bilhetes/usar'),t=usar?tickets.find(t=>t.c.bilhete_teste===b.bilhete):tickets.find(t=>t.c.documento===b.documento_id);assert.ok(t);
  if(v.redeRetoma&&t.c.codigo==='H42'&&clock>inicio+120000)throw Error('TEXTO_PRIVADO '+p.casos[0].bilhete_teste);
  if(usar){
   if(clock>=t.expires)return response(409,{resposta:'CONFLITO',motivo:'BILHETE_VENCIDO'});
   if(!t.concluido&&t.ate&&clock<t.ate)return response(409,{resposta:'CONFLITO',motivo:'TRANSFERENCIA_EM_CURSO'});
   if(!t.concluido){t.tentativas++;t.ate=clock+(v.longa?600000:120000);t.transf=randomUUID();}
   return response(200,{resposta:'SUCESSO',instante:new Date(clock).toISOString(),resultado:{documento_id:t.c.documento,nome_arquivo:t.c.nome,formato:'PNG',tamanho_bytes:79,sha256:PNG_SHA,concluido:t.concluido,estado:t.concluido?'NO_DRIVE':'AGUARDANDO_TRANSFERENCIA',transferencia_id:t.transf,transferencia_ate:new Date(t.ate).toISOString()}});
  }
  assert.equal(b.sha256,PNG_SHA);assert.ok(files.has(b.drive_arquivo_id));t.concluido=true;return response(200,{resposta:'SUCESSO'});
 };
 const signed=b=>Array.from(b,x=>x>127?x-256:x);
 const context={Date:Relogio,console:{log:s=>logs.push(s)},PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k)??null,setProperty:(k,v)=>properties.set(k,v)})},LockService:{getScriptLock:()=>({tryLock:()=>{if(v.trava)return false;locked++;return true;},releaseLock:()=>locked--})},ScriptApp:{getIdentityToken:()=> 'IDENTIDADE_PRIVADA_NAO_PUBLICAR'},UrlFetchApp:{fetch},Utilities:{getUuid:()=>randomUUID(),sleep:n=>{assert.ok(n>0&&n<=30000);clock+=n;},DigestAlgorithm:{SHA_256:'SHA256'},computeDigest:(_a,b)=>signed(createHash('sha256').update(Buffer.from(b.map(x=>x&255))).digest()),base64Decode:s=>signed(Buffer.from(s,'base64')),newBlob:b=>({bytes:b})},Drive:{Files:{list:o=>{
  const mark=o.q.match(/value='([^']+)'/),nome=o.q.match(/and name='([^']+)'/);const f=[...files.values()].filter(f=>(!mark||f.appProperties.gradipDocumento===mark[1])&&(!nome||f.name===nome[1]));return {files:f.map(({bytes,...f})=>f),...(f.length>2?{nextPageToken:'FICTICIA'}:{})};
 },create:(meta,blob)=>{if(v.google)throw Error('TEXTO_PRIVADO_GOOGLE');creates++;const id='ARQUIVO_FICTICIO_'+creates;files.set(id,{id,name:meta.name,size:String(blob.bytes.length),appProperties:meta.appProperties,bytes:blob.bytes});return {id};}}},DriveApp:{getFileById:id=>({getBlob:()=>({getBytes:()=>files.get(id).bytes})})}};
 vm.createContext(context);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Nucleo.js'),'utf8'),context);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Codigo.js'),'utf8'),context);
 vm.runInContext(modelo.replace('__PLANO_JSON__',()=>JSON.stringify(p)).replace('__PNG_BASE64_JSON__',()=>JSON.stringify(PNG_BASE64)),context);
 let r=context.diagnosticarRetomadaP3();assert.equal(locked,0);
 if(!Object.keys(v).length){
  assert.equal(r.H42,'OK');assert.equal(r.retomada_mesmo_arquivo,true);assert.equal(r.novas_criacoes_na_retomada,0);assert.equal(r.repeticao_ja_concluido,true);assert.equal(creates,1);assert.equal(tickets[0].tentativas,2);assert.equal(tickets[1].tentativas,1);
  let antes=calls;const precoce=context.diagnosticarRetomadaP3();assert.equal(precoce.H42,'OK');assert.equal(calls,antes);
  clock=inicio+11*60*1000+1000;r=context.diagnosticarRetomadaP3();assert.equal(r.H43,'RECUSA_PRAZO_OK_ROTINA_DIARIA_PENDENTE');assert.equal(creates,1);
  antes=calls;context.diagnosticarRetomadaP3();assert.equal(calls,antes);
  vm.runInContext(driveModelo.replace('__DOCS_JSON__',()=>JSON.stringify(p.casos.map(c=>({codigo:c.codigo,documento:c.documento,nome:c.nome})))),context);
  assert.equal(context.conferirRetomadaDriveP3().conferencia_drive_retomada_p3,'OK');assert.equal(calls,antes);assert.equal(creates,1);
  const f=files.values().next().value;f.bytes[0]^=1;assert.equal(context.conferirRetomadaDriveP3().conferencia_drive_retomada_p3,'INTERROMPIDA');f.bytes[0]^=1;
  files.set('DUPLICADO',{...f,id:'DUPLICADO'});assert.equal(context.conferirRetomadaDriveP3().conferencia_drive_retomada_p3,'INTERROMPIDA');files.delete('DUPLICADO');
  files.set('H43_INDEVIDO',{...f,id:'H43_INDEVIDO',name:p.casos[1].nome,appProperties:{gradipDocumento:p.casos[1].documento}});assert.equal(context.conferirRetomadaDriveP3().conferencia_drive_retomada_p3,'INTERROMPIDA');
 }else{assert.equal(r.retomada_p3,'INTERROMPIDA',caso);if(v.aberto||v.ambiente||v.worker||v.trava||v.estado)assert.equal(calls,0);}
 assert.ok(!logs.join().includes('IDENTIDADE_PRIVADA_NAO_PUBLICAR'));assert.ok(!logs.join().includes('TEXTO_PRIVADO'));for(const c of p.casos)assert.ok(!logs.join().includes(c.bilhete_teste));
 saidas.push({caso,ok:true,arquivos_criados:creates,operações_remotas:0});
}
saidas.push({controles:casos.length,ok:casos.length,falhos:0,Nucleo_Codigo:'ORIGINAIS',HTTP_Google_tempo:'SIMULADOS',operacoes_remotas:0});writeFileSync(new URL('./controles_ensaio_retomada.jsonl',import.meta.url),saidas.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(saidas.at(-1)));
