// Anexos do aluno na página (DOC-R05 a DOC-R10): conferência local do
// arquivo, bilhete pelo portal e envio direto ao adaptador, com repetição
// do mesmo bilhete numa falha de transporte.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {formatoDoConteudo,nomeDoArquivo,enviarAnexo,renderDocumentos,LIMITE_BYTES} from '../../src/modules/anexos.js';

const URL_WEBAPP='https://script.google.com/macros/s/AKfycbFicticioFicticioFicticio123/exec';
const arquivo=(conteudo,name='comprovante.pdf')=>{const b=Buffer.from(conteudo);return {name,size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
const PDF='%PDF-1.4\nanexo ficticio';
function apiFalsa(){const chamadas=[];return {chamadas,operacao:async(codigo,dados)=>{chamadas.push({codigo,dados});return {resposta:'SUCESSO',devolvido:{bilhete:'b'.repeat(43)}};}};}
let n=0;const novoId=()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`;

test('Anexos: formato pelo conteúdo e nome seguro com a extensão do formato',()=>{
 assert.equal(formatoDoConteudo(Buffer.from(PDF)),'PDF');
 assert.equal(formatoDoConteudo(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1])),'PNG');
 assert.equal(formatoDoConteudo(Buffer.from([0xff,0xd8,0xff,0xe0])),'JPEG');
 assert.equal(formatoDoConteudo(Buffer.from('GIF89a')),null);
 assert.equal(nomeDoArquivo('C:\\Users\\x\\Recibo  de pagamento.PDF','PDF'),'Recibo de pagamento.pdf');
 assert.equal(nomeDoArquivo('foto.jpeg','JPEG'),'foto.jpg');
 assert.equal(nomeDoArquivo('','PNG'),'documento.png');
 assert.equal(nomeDoArquivo('a'.repeat(300)+'.pdf','PDF').length,114);
});

test('Anexos: o bilhete leva formato, tamanho e SHA-256; o arquivo vai ao Web App em text/plain, sem cookie',async()=>{
 const api=apiFalsa(),pedidos=[];
 const r=await enviarAnexo({api,arquivo:arquivo(PDF,'recibo.pdf'),envioUrl:URL_WEBAPP,novoId,fetchImpl:async(url,o)=>{pedidos.push({url,o});return {json:async()=>({ok:true,erro:null})};}});
 assert.equal(api.chamadas.length,1);const d=api.chamadas[0].dados;
 assert.equal(api.chamadas[0].codigo,'DOC.BILHETE.EMITIR');assert.equal(r.documento_id,d.id);
 assert.deepEqual({tipo:d.tipo_codigo,nome:d.nome_arquivo,formato:d.formato,tamanho:d.tamanho_bytes,sha:d.sha256},{tipo:'DOCUMENTO_ALUNO',nome:'recibo.pdf',formato:'PDF',tamanho:Buffer.byteLength(PDF),sha:createHash('sha256').update(PDF).digest('hex')});
 assert.equal(pedidos[0].url,URL_WEBAPP);assert.equal(pedidos[0].o.credentials,'omit');assert.match(pedidos[0].o.headers['content-type'],/^text\/plain/);
 assert.deepEqual(Object.keys(JSON.parse(pedidos[0].o.body)).sort(),['bilhete','conteudo_base64']);
 assert.equal(Buffer.from(JSON.parse(pedidos[0].o.body).conteudo_base64,'base64').toString(),PDF);
});

test('Anexos: recusa local sem pedir bilhete (vazio, grande, formato) e repete o mesmo bilhete numa falha de transporte',async()=>{
 const api=apiFalsa(),semRede=async()=>{throw new Error('não deveria chamar');};
 await assert.rejects(enviarAnexo({api,arquivo:arquivo(''),envioUrl:URL_WEBAPP,fetchImpl:semRede}),{codigo:'ARQUIVO_VAZIO'});
 await assert.rejects(enviarAnexo({api,arquivo:{name:'x.pdf',size:LIMITE_BYTES+1,arrayBuffer:async()=>new ArrayBuffer(0)},envioUrl:URL_WEBAPP,fetchImpl:semRede}),{codigo:'ARQUIVO_GRANDE_DEMAIS'});
 await assert.rejects(enviarAnexo({api,arquivo:arquivo('GIF89a....','x.pdf'),envioUrl:URL_WEBAPP,fetchImpl:semRede}),{codigo:'FORMATO_NAO_ACEITO'});
 await assert.rejects(enviarAnexo({api,arquivo:arquivo(PDF),envioUrl:null,fetchImpl:semRede}),{codigo:'ENVIO_DESLIGADO'});
 assert.equal(api.chamadas.length,0);
 const corpos=[];let i=0;
 const r=await enviarAnexo({api,arquivo:arquivo(PDF),envioUrl:URL_WEBAPP,novoId,esperar:async()=>{},fetchImpl:async(_u,o)=>{corpos.push(o.body);if(i++===0)throw new Error('rede');return {json:async()=>({ok:true})};}});
 assert.ok(r.documento_id);assert.equal(api.chamadas.length,1);assert.equal(corpos.length,2);assert.equal(corpos[0],corpos[1]);
 await assert.rejects(enviarAnexo({api,arquivo:arquivo(PDF),envioUrl:URL_WEBAPP,novoId,esperar:async()=>{},fetchImpl:async()=>({json:async()=>({ok:false,erro:'PASTA_DO_ALUNO_AMBIGUA'})})}),{codigo:'PASTA_DO_ALUNO_AMBIGUA'});
});

test('Meus documentos: nome e situação, sem ID do Drive; envio só com o Web App e a pasta em ordem',()=>{
 const dados={pasta:'PRONTA',documentos:[{id:'d1',tipo:'Documento enviado pelo aluno',nome_arquivo:'recibo.pdf',formato:'PDF',tamanho_bytes:2048,estado:'NO_DRIVE',recebido_em:'2027-03-01T12:00:00.000Z',protocolo:null}]};
 const html=renderDocumentos({dados,envioUrl:URL_WEBAPP});
 assert.match(html,/recibo\.pdf/);assert.match(html,/Recebido/);assert.match(html,/data-anexos-form/);assert.ok(!/drive\.google/.test(html));
 assert.ok(!renderDocumentos({dados,envioUrl:null}).includes('data-anexos-form'));
 const escolher=renderDocumentos({dados:{...dados,pasta:'A_ESCOLHER'},envioUrl:URL_WEBAPP});
 assert.ok(!escolher.includes('data-anexos-form'));assert.match(escolher,/Procure o Serviço de Graduação/);
 assert.equal(renderDocumentos({}),'');
 assert.match(renderDocumentos({dados:{pasta:'SERA_CRIADA',documentos:[]},envioUrl:URL_WEBAPP}),/ainda não enviou/);
 assert.match(renderDocumentos({dados:{pasta:'PRONTA',documentos:[{...dados.documentos[0],nome_arquivo:'<img src=x>'}]}}),/&lt;img/);
});
