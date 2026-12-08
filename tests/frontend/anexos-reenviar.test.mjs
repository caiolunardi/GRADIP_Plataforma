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
