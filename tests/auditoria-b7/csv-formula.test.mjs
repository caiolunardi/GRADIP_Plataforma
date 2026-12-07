// Auditoria B7: exportação da lista não entrega célula que uma planilha executaria.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {csvDiplomas} from '../../src/modules/b7-documentos.js';

test('auditoria: nome e número iniciados por sinal de fórmula saem neutralizados e entre aspas',()=>{
 const csv=csvDiplomas([{nome:'=SOMA(1)',numero_usp:'+5511999999999',periodo:'-20271',etapa:'@etapa',habilitacoes:[{nome:'Bacharelado',ano:2027}],diploma_expedido:false}]);
 const linhas=csv.replace(/^\uFEFF/,'').split('\r\n');
 assert.equal(linhas.length,2);
 const celulas=linhas[1].split(';');
 for(const c of celulas){
  assert.equal(c[0],'"');
  assert.equal(c.at(-1),'"');
  const miolo=c.slice(1,-1);
  assert.equal(/^[=+@-]/.test(miolo),false,c);
 }
 assert.match(celulas[0],/'=SOMA/);
 assert.equal(csv.includes('<'),false);
});

test('auditoria: tabulação e retorno no início da célula também saem neutralizados',()=>{
 const csv=csvDiplomas([{nome:'\t=SOMA(1)',numero_usp:'\r=1',periodo:'20271',etapa:'x',habilitacoes:[],diploma_expedido:false}]);
 const celulas=csv.replace(/^﻿/,'').split('\r\n')[1].split(';');
 assert.equal(celulas[0],'"\'\t=SOMA(1)"');
 assert.equal(celulas[1].startsWith('"\'\r'),true);
});
