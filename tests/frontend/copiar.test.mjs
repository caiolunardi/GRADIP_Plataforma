// Nº USP e código de disciplina copiáveis só no portal dos servidores.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {copiavel,nuspCopiavel,codigoCopiavel,codigosCopiaveis} from '../../src/ui/copiar.js';
import {renderFilaTrt,renderFichaTrt} from '../../src/ui/trt-gerenciador.js';

test('rótulo copiável escapa o valor e diz o que copia',()=>{
 const h=nuspCopiavel('12345678');
 assert.match(h,/^<button type="button" class="copiavel mono" data-copiar="12345678" data-copiar-tipo="nusp" title="Copiar número USP"/);
 assert.ok(codigoCopiavel('PSA0101').includes('title="Copiar código da disciplina"'));
 assert.ok(!copiavel('<x>"').includes('<x>'));
 assert.equal(nuspCopiavel(''),'');assert.equal(nuspCopiavel(null),'');
});

test('códigos dentro de texto livre viram rótulos e o resto é escapado',()=>{
 const h=codigosCopiaveis('PSA0101 — turma A; <b>PSE0202</b>');
 assert.equal((h.match(/data-copiar="/g)??[]).length,2);
 assert.ok(h.includes('data-copiar="PSE0202"'));assert.ok(h.includes('&lt;b&gt;'));
 assert.equal(codigosCopiaveis('sem código'),'sem código');
});

// Fila em cartões (16/12/2026): o cartão inteiro abre o pedido; o Nº USP
// para copiar fica dentro da ficha.
test('gerenciador TRT: Nº USP no cartão da fila e copiável na ficha',()=>{
 const p={id:'p1',protocolo:'TT-1',nome:'Fulano',numero_usp:'7654321',recebido_em:'2026-12-01T12:00:00Z',identificacao:'CONFIRMADA',estado:'PENDENTE'};
 const fila=renderFilaTrt({filtro:'PENDENTE',context:{total:1,pedidos:[p]}});
 assert.ok(fila.includes('Nº USP 7654321'));assert.ok(!fila.includes('data-copiar'));
 assert.ok(renderFichaTrt({context:{editar:1},ficha:{...p,avisos:[]}}).includes('data-copiar="7654321"'));
});

test('portal do aluno não usa os rótulos copiáveis',()=>{
 const dir=new URL('../../src/',import.meta.url);
 const todos=[...readdirSync(new URL('ui/',dir)).map(f=>'src/ui/'+f),...readdirSync(new URL('modules/',dir)).map(f=>'src/modules/'+f)];
 for(const f of todos.filter(f=>/aluno|formulario|meus-pedidos|acompanhamento/.test(f)&&f.endsWith('.js'))){
  assert.ok(!readFileSync(new URL('../../'+f,import.meta.url),'utf8').includes('copiar.js'),f);
 }
});
