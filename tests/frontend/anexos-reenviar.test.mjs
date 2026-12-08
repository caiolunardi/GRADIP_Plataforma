// "Enviar de novo" em Meus documentos (08/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDocumentos} from '../../src/modules/anexos.js';
test('só o anexo que pode ser reenviado ganha o campo',()=>{
 const doc=(id,extra)=>({id,tipo:'Boletim de ocorrência',nome_arquivo:id+'.pdf',estado:'AGUARDANDO_TRANSFERENCIA',tamanho_bytes:1000,recebido_em:'2026-12-08T02:44:44.000Z',...extra});
 const html=renderDocumentos({dados:{pasta:'NO_DRIVE',documentos:[doc('a',{pode_reenviar:1}),doc('b',{pode_reenviar:0}),doc('c',{estado:'NO_DRIVE'})]}});
 assert.equal((html.match(/data-anexo-reenviar=/g)??[]).length,1);assert.ok(html.includes('data-anexo-reenviar="a"'));
 assert.ok(renderDocumentos({dados:{pasta:'NO_DRIVE',documentos:[]}, msg:'x', msgErro:true}).includes('role="alert"'));
});
test('com um pedido aberto, só os anexos dele aparecem',()=>{
 const doc=(id,sol,tipo)=>({id,solicitacao_id:sol,tipo,nome_arquivo:id+'.pdf',estado:'NO_DRIVE',tamanho_bytes:1000,recebido_em:'2026-12-08T02:44:44.000Z'});
 const dados={pasta:'NO_DRIVE',documentos:[doc('bo','p1','Boletim de ocorrência'),doc('certidao','p2','Certidão de nascimento')]};
 const html=renderDocumentos({dados,pedidoId:'p1'});
 assert.ok(html.includes('Anexos deste pedido'));assert.ok(html.includes('bo.pdf'));assert.ok(!html.includes('certidao.pdf'));
 assert.equal(renderDocumentos({dados,pedidoId:'p3'}),'','pedido sem anexo não mostra o quadro');
 const todos=renderDocumentos({dados});assert.ok(todos.includes('Meus documentos')&&todos.includes('bo.pdf')&&todos.includes('certidao.pdf'));
});

// O aluno abre o anexo que mandou (08/12/2026): bilhete de leitura ao
// adaptador, conteúdo conferido antes de mostrar; nada de ID do Drive.
import {lerAnexoProprio} from '../../src/modules/anexos.js';
import {createHash} from 'node:crypto';
const PDF=new TextEncoder().encode('%PDF-1.4\nBoletim fictício'),SHA=createHash('sha256').update(PDF).digest('hex');
const DOC={documento_id:'d1',formato:'PDF',tamanho_bytes:PDF.length,sha256:SHA,nome_arquivo:'bo.pdf'};
const api=()=>({chamadas:[],async operacao(codigo,dados){this.chamadas.push({codigo,dados});return {resultado:DOC,devolvido:{leitura:'x'.repeat(43)}};}});
const resposta=corpo=>async(url,init)=>{resposta.ultimo={url,init};return {json:async()=>corpo};};
test('Visualizar aparece só no anexo já recebido e ligado a um pedido',()=>{
 const doc=(id,estado,sol)=>({id,solicitacao_id:sol,tipo:'BO',nome_arquivo:id+'.pdf',estado,tamanho_bytes:1,recebido_em:'2026-12-08T02:44:44.000Z'});
 const html=renderDocumentos({dados:{pasta:'PRONTA',documentos:[doc('a','NO_DRIVE','p1'),doc('b','AGUARDANDO_TRANSFERENCIA','p1'),doc('c','NO_DRIVE',null)]}});
 assert.equal((html.match(/data-anexo-abrir=/g)??[]).length,1);assert.ok(html.includes('data-anexo-abrir="a"'));
});
test('lerAnexoProprio: leva o bilhete ao adaptador sem cookie e confere o conteúdo',async()=>{
 const a=api(),f=resposta({ok:true,documento_id:'d1',tamanho_bytes:PDF.length,conteudo_base64:Buffer.from(PDF).toString('base64')});
 const r=await lerAnexoProprio({api:a,documento_id:'d1',envioUrl:'https://adaptador.exemplo.invalid/exec',fetchImpl:f});
 assert.deepEqual(a.chamadas,[{codigo:'DOC.DOCUMENTO.ABRIR',dados:{documento_id:'d1'}}]);assert.deepEqual([...r.bytes],[...PDF]);
 assert.equal(resposta.ultimo.init.credentials,'omit');assert.deepEqual(JSON.parse(resposta.ultimo.init.body),{leitura:'x'.repeat(43)});
});
test('lerAnexoProprio: recusa conteúdo trocado, resposta de outro documento e envio desligado',async()=>{
 const outro=new TextEncoder().encode('%PDF-1.4\nBoletim trocado!');
 await assert.rejects(lerAnexoProprio({api:api(),documento_id:'d1',envioUrl:'u',fetchImpl:resposta({ok:true,documento_id:'d1',conteudo_base64:Buffer.from(outro).toString('base64')})}),{codigo:'CONTEUDO_DIVERGENTE'});
 await assert.rejects(lerAnexoProprio({api:api(),documento_id:'d1',envioUrl:'u',fetchImpl:resposta({ok:true,documento_id:'d2',conteudo_base64:Buffer.from(PDF).toString('base64')})}),{codigo:'LEITURA_INDISPONIVEL'});
 await assert.rejects(lerAnexoProprio({api:api(),documento_id:'d1',envioUrl:'u',fetchImpl:resposta({ok:false,erro:'CONTEUDO_DIVERGENTE'})}),{codigo:'CONTEUDO_DIVERGENTE'});
 await assert.rejects(lerAnexoProprio({api:api(),documento_id:'d1',envioUrl:null}),{codigo:'ENVIO_DESLIGADO'});
});
import {renderAnexosDoPedido} from '../../src/modules/anexos.js';
test('Troca: o aluno vê "Trocar arquivo" só onde pode; o antigo aparece como substituído, para ele e para a equipe',()=>{
 const doc=(id,extra)=>({id,solicitacao_id:'p1',tipo:'Boletim de ocorrência',tipo_codigo:'BUSP_BO',nome_arquivo:id+'.pdf',estado:'NO_DRIVE',tamanho_bytes:1,recebido_em:'2026-12-08T02:44:44.000Z',...extra});
 const html=renderDocumentos({dados:{pasta:'PRONTA',documentos:[doc('velho',{substituido:1,pode_trocar:0}),doc('novo',{troca:1,pode_trocar:1})]},pedidoId:'p1'});
 assert.equal((html.match(/data-anexo-trocar=/g)??[]).length,1);assert.ok(html.includes('data-anexo-trocar="novo"'));
 assert.ok(html.includes('>Substituído</span>'));assert.ok(html.includes('Enviado no lugar do anterior'));
 const equipe=renderAnexosDoPedido([{id:'velho',campo:'Boletim',nome_arquivo:'velho.pdf',estado:'NO_DRIVE',substituido:1},{id:'novo',campo:'Boletim',nome_arquivo:'novo.pdf',estado:'NO_DRIVE',troca:1}]);
 assert.ok(equipe.includes('class="anexos-antigo"'));assert.ok(equipe.includes('Substituído pelo aluno'));
});
import {lerAnexoPorBilhete} from '../../src/modules/anexos.js';
test('Equipe: o Visualizar leva o pedido e o documento à operação do gerenciador e confere o conteúdo',async()=>{
 const a=api(),f=resposta({ok:true,documento_id:'d1',conteudo_base64:Buffer.from(PDF).toString('base64')});
 const r=await lerAnexoPorBilhete({api:a,operacao:'BUSP.DOCUMENTO.ABRIR',dados:{id:'p1',documento_id:'d1'},documento_id:'d1',envioUrl:'u',fetchImpl:f});
 assert.deepEqual(a.chamadas,[{codigo:'BUSP.DOCUMENTO.ABRIR',dados:{id:'p1',documento_id:'d1'}}]);assert.equal(r.bytes.length,PDF.length);
 const html=renderAnexosDoPedido([{id:'d1',campo:'B.O.',nome_arquivo:'bo.pdf',estado:'NO_DRIVE',drive_arquivo_id:'abcdefghijklmn'}]);
 assert.ok(html.includes('data-anexo-visualizar data-id="d1"'));
});
