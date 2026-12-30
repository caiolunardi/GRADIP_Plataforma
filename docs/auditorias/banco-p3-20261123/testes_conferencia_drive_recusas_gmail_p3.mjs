import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const pdf=readFileSync(process.argv[2]??'/tmp/gradip-envio-ficticio.pdf');
assert.equal(pdf.length,709);assert.equal(createHash('sha256').update(pdf).digest('hex'),'068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118');
const modelo=readFileSync(new URL('./ConferirRecusasGmailP3.js',import.meta.url),'utf8');
const doc='11111111-1111-4111-8111-111111111111',id='ARQUIVO_FICTICIO_PRIVADO',pasta='PASTA_FICTICIA_PRIVADA';
const casos=[['marca-nome-hash-corretos',{}],['ambiente-producao',{ambiente:'producao'}],['cliente-errado',{cliente:'OUTRO'}],['worker-errado',{worker:'https://outro.invalid'}],['envio-aberto',{envio:'ABERTO'}],['envio-fechado-mas-propriedade-presente',{envio:'FECHADO'}],['pasta-invalida',{pasta:"'invalida"}],['documento-injetado',{documento:"' OR 1=1"}],['marca-ausente',{quantidade:0}],['marca-duplicada',{quantidade:2}],['paginacao-marca',{pagina:true}],['propriedade-errada',{propriedade:true}],['nome-errado',{nome:true}],['tamanho-metadata-errado',{size:710}],['nome-duplicado',{nomes:2}],['nome-outro-id',{outroId:true}],['hash-divergente',{hash:true}],['leitura-falha-privada',{erro:true}]];
const recusa='22222222-2222-4222-8222-222222222222';
casos.push(['total-arquivos-zero',{total:0}],['total-arquivos-dois',{total:2}],['paginacao-total',{paginaTotal:true}],['marca-recusa-existente',{recusaMarca:1}],['nome-recusa-existente',{recusaNome:1}],['paginacao-recusa',{paginaRecusa:true}],['uuid-recusa-invalido',{recusaInvalida:true}],['arquivo-unico-outro-id',{outroGeral:true}]);
const linhas=[];
for(const [caso,v]of casos){
 const logs=[],chamadas=[];
 const props={AMBIENTE:v.ambiente??'homologacao',CLIENTE:v.cliente??'ADAPTADOR_WORKSPACE',WORKER_URL:v.worker??'https://gradip-banco-homologacao.gradip-usp.workers.dev',ENVIO_DIRETO:v.envio??null,PASTA_RECEBIDOS_ID:v.pasta??pasta};
 const ctx={PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null})},Drive:{Files:{list:o=>{
  chamadas.push('list');assert.equal(o.pageSize,2);assert.equal(o.supportsAllDrives,true);assert.ok(o.q.startsWith("'"+pasta+"' in parents and trashed = false"));
  if(v.erro)throw Error(doc+' '+id+' '+pasta);
  if(!o.q.includes('appProperties has')&&!o.q.includes(' and name='))return {files:Array.from({length:v.total??1},()=>({id:v.outroGeral?'OUTRO_ARQUIVO_PRIVADO':id})),...(v.paginaTotal?{nextPageToken:'PAGINA_PRIVADA'}:{})};
  if(o.q.includes('appProperties has')&&o.q.includes(recusa))return {files:Array.from({length:v.recusaMarca??0},()=>({id:'ARQUIVO_INESPERADO_PRIVADO'})),...(v.paginaRecusa?{nextPageToken:'PAGINA_PRIVADA'}:{})};
  if(o.q.includes("name='GRADIP - Ensaio Recusa Gmail P3 - "))return {files:Array.from({length:v.recusaNome??0},()=>({id:'ARQUIVO_INESPERADO_PRIVADO'}))};
  if(o.q.includes('appProperties has')){assert.ok(o.q.includes(doc));return {files:Array.from({length:v.quantidade??1},()=>({id,name:v.nome?'OUTRO.pdf':'GRADIP - Ensaio Gmail P3 - '+doc.slice(0,8)+'.pdf',size:String(v.size??709),appProperties:{gradipDocumento:v.propriedade?'OUTRO':doc}})),...(v.pagina?{nextPageToken:'PAGINA_PRIVADA'}:{})};}
  assert.ok(o.q.includes("name='GRADIP - Ensaio Gmail P3 - "));return {files:Array.from({length:v.nomes??1},()=>({id:v.outroId?'OUTRO_ARQUIVO_FICTICIO':id}))};
 }}},DriveApp:{getFileById:x=>{chamadas.push('bytes');assert.equal(x,id);return {getBlob:()=>({getBytes:()=>{const b=Buffer.from(pdf);if(v.hash)b[b.length-1]^=1;return [...b].map(n=>n>127?n-256:n);}})};}},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(alg,b)=>{assert.equal(alg,'sha256');return [...createHash('sha256').update(Buffer.from(b.map(x=>x&255))).digest()].map(n=>n>127?n-256:n);}},console:{log:s=>logs.push(s)}};
 vm.createContext(ctx);vm.runInContext(modelo.replace('__POSITIVO_JSON__',JSON.stringify(v.documento??doc)).replace('__RECUSA_JSON__',JSON.stringify(v.recusaInvalida?'invalido':recusa)),ctx);const r=ctx.diagnosticarRecusasGmailP3();
 assert.equal(r.conferencia_drive_recusas_p3,Object.keys(v).length?'INTERROMPIDA':'OK',caso);assert.equal(r.somente_leitura,true);
 assert.ok(!logs.join().includes(doc));assert.ok(!logs.join().includes(recusa));assert.ok(!logs.join().includes(id));assert.ok(!logs.join().includes(pasta));
 if(!Object.keys(v).length){assert.deepEqual(chamadas,['list','list','list','list','list','bytes']);assert.equal(r.sha256_confere,true);}
 if(v.envio||v.ambiente||v.cliente||v.worker||v.pasta||v.documento||v.recusaInvalida)assert.equal(chamadas.length,0);
 if(v.quantidade!==undefined||v.pagina||v.propriedade||v.nome||v.size||v.nomes||v.outroId)assert.ok(!chamadas.includes('bytes'));
 const s={caso,ok:true,chamadas_leitura:chamadas,mutacoes:0};linhas.push(s);console.log(JSON.stringify(s));
}
const r={controles:casos.length,ok:casos.length,falhos:0,Google_Drive:'SIMULADOS',sha256:'REAL_LOCAL',operacoes_remotas:0};linhas.push(r);console.log(JSON.stringify(r));writeFileSync(new URL('./controles_conferencia_drive_recusas.jsonl',import.meta.url),linhas.map(x=>JSON.stringify(x)).join('\n')+'\n');
