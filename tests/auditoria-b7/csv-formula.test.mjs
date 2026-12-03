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
