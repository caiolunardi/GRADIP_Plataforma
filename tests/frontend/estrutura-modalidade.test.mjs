// Marcação de modalidade em lote na Estrutura (09/12/2026): mensagem com o
// que mudou na Estrutura e na grade em preparação. Dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mensagemModalidade} from '../../src/modules/estrutura.js';

test('Estrutura: mensagem da modalidade em lote',()=>{
 assert.equal(mensagemModalidade('TEORICA',{alteradas:3}),'3 disciplina(s) marcada(s) como teórica. A grade em preparação acompanha esta marcação.');
 assert.equal(mensagemModalidade('PRATICA',{alteradas:1}),'1 disciplina(s) marcada(s) como prática. A grade em preparação acompanha esta marcação.');
});
