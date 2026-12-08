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
