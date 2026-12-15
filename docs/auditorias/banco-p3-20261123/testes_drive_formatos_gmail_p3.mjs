import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {F,MANIFESTO} from './formatos_p3.mjs';
const modelo=readFileSync(new URL('./ConferirFormatosGmailP3.js',import.meta.url),'utf8');
const positiveBytes=Buffer.from('JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiA+PiA+PiAvQ29udGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iago1IDAgb2JqCjw8IC9MZW5ndGggMTY1ID4+CnN0cmVhbQpCVCAvRjEgMTggVGYgNTAgNzgwIFRkIChHUkFESVAgLSBIT01PTE9HQUNBTykgVGogMCAtMzAgVGQgL0YxIDEyIFRmIChEb2N1bWVudG8gZmljdGljaW8gLSBlbnNhaW8gSC01MSkgVGogMCAtMjQgVGQgKFNlbSBkYWRvcyBwZXNzb2Fpcy4gU2VtIHZhbG9yIGRvY3VtZW50YWwuKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0MSAwMDAwMCBuIAowMDAwMDAwMzExIDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNTI2CiUlRU9GCg==','base64'),id= randomUUID();
const docs=MANIFESTO.map(c=>{const documento=randomUUID();return {...c,documento,nome:F.nome(c,documento)};});
docs.push({caso:'POSITIVO_ANTERIOR',documento:id,nome:'GRADIP - Ensaio Gmail P3 - '+id.slice(0,8)+'.pdf',formato:'PDF',aceito:true,tamanho_bytes:709,sha256:'068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118'});
const casuistica=[['completo',{}],['envio-aberto',{envio:true}],['ambiente-errado',{ambiente:true}],['worker-errado',{worker:true}],['total-divergente',{total:true}],['paginacao-global',{pagina:true}],['png-ausente',{ausente:true}],['jpeg-duplicado',{duplicado:true}],['html-no-drive',{html:true}],['grande-no-drive',{grande:true}],['marca-divergente',{marca:true}],['nome-divergente',{nome:true}],['tamanho-metadata',{metadata:true}],['conteudo-divergente',{bytes:true}],['assinatura-invalida',{assinatura:true}],['positivo-anterior-alterado',{positivo:true}],['erro-google-privado',{rede:true}]];
const out=[];
for(const [caso,v] of casuistica){
 const registros=docs.filter(d=>d.aceito).map((d,i)=>({id:'ARQ_FICTICIO_'+i,name:d.nome,size:String(d.tamanho_bytes),appProperties:{gradipDocumento:d.documento},bytes:d.caso==='POSITIVO_ANTERIOR'?Buffer.from(positiveBytes):Buffer.from(F.gerar(d))}));
 if(v.ausente)registros.shift();if(v.duplicado)registros.push({...registros[1],id:'DUPLICADO'});
 if(v.html||v.grande){const d=docs.find(d=>d.caso===(v.html?'HTML_PDF':'EXCESSO_101M'));registros.push({id:'INDEVIDO',name:d.nome,size:'1',appProperties:{gradipDocumento:d.documento},bytes:Buffer.from('x')});}
 if(v.marca)registros[0].appProperties.gradipDocumento=randomUUID();if(v.nome)registros[0].name='ALTERADO';if(v.metadata)registros[0].size='1';
 if(v.bytes)registros[0].bytes[registros[0].bytes.length-1]^=1;if(v.assinatura)registros[0].bytes[0]^=1;if(v.positivo)registros.at(-1).bytes[20]^=1;
 let leu=0;const logs=[];
 const context={PropertiesService:{getScriptProperties:()=>({getProperty:k=>({AMBIENTE:v.ambiente?'producao':'homologacao',CLIENTE:'ADAPTADOR_WORKSPACE',WORKER_URL:v.worker?'https://errado.invalid':'https://gradip-banco-homologacao.gradip-usp.workers.dev',ENVIO_DIRETO:v.envio?'ABERTO':null,PASTA_RECEBIDOS_ID:'PASTA_FICTICIA_123456789'})[k]})},Drive:{Files:{list:o=>{
  assert.ok(o.q.includes("'PASTA_FICTICIA_123456789' in parents"));if(v.rede)throw Error('URL_PRIVADA_TOKEN');
  const mark=o.q.match(/value='([^']+)'/),name=o.q.match(/and name='([^']+)'/);
  const results=registros.filter(f=>(!mark||f.appProperties.gradipDocumento===mark[1])&&(!name||f.name===name[1]));
  return {files:v.total?results.slice(0,1):results,...(v.pagina?{nextPageToken:'PAGINA_PRIVADA'}:{})};
 }}},DriveApp:{getFileById:id=>({getBlob:()=>({getBytes:()=>{leu++;return Array.from(registros.find(f=>f.id===id).bytes,b=>b>127?b-256:b);}})})},Utilities:{DigestAlgorithm:{SHA_256:'SHA256'},computeDigest:(_a,b)=>Array.from(createHash('sha256').update(Buffer.from(b.map(x=>x&255))).digest(),x=>x>127?x-256:x)},console:{log:s=>logs.push(s)}};
 vm.createContext(context);vm.runInContext(modelo.replace('__DOCUMENTOS_JSON__',()=>JSON.stringify(docs)),context);
 const r=context.diagnosticarFormatosGmailP3();assert.equal(r.conferencia_drive_formatos_p3,Object.keys(v).length?'INTERROMPIDA':'OK',caso);
 if(!Object.keys(v).length){assert.equal(leu,6);assert.equal(r.casos.length,8);assert.equal(r.positivo_anterior_preservado,true);}
 assert.ok(!logs.join().includes(id));assert.ok(!logs.join().includes('URL_PRIVADA_TOKEN'));
 out.push({caso,ok:true,leituras_bytes:leu});
}
out.push({controles:casuistica.length,ok:casuistica.length,falhos:0,Drive:'SIMULADO',hash_bytes:'REAIS_LOCAIS',operacoes_remotas:0});writeFileSync(new URL('./controles_drive_formatos_gmail.jsonl',import.meta.url),out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(out.at(-1)));
