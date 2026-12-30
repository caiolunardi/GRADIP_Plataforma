import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filtroIngresso,csvPessoas,paginaImpressao,descricaoFiltros,nomeArquivo} from '../../src/ui/pessoas-exportacao.js';

test('Pessoas: filtro de ingresso exige ano válido e semestre só com ano',()=>{
 assert.deepEqual(filtroIngresso('',''),{dados:{}});
 assert.deepEqual(filtroIngresso('2025',''),{dados:{ingresso_ano:2025}});
 assert.deepEqual(filtroIngresso(' 2025 ','2'),{dados:{ingresso_ano:2025,ingresso_semestre:2}});
 assert.ok(filtroIngresso('','1').erro);assert.ok(filtroIngresso('25','').erro);assert.ok(filtroIngresso('2025','3').erro);
 assert.equal(descricaoFiltros({tipo:'ALUNO',ingresso_ano:2025,ingresso_semestre:1}),'Filtros: vínculo aluno, ingresso em 2025/1.');
 assert.match(descricaoFiltros({}),/todas as pessoas/);
});
test('Pessoas: CSV abre no Excel, neutraliza fórmulas e a impressão escapa os dados',()=>{
 const r={total:2,gerado_em:'2026-12-01T15:00:00.000Z',pessoas:[{nome:'=HYPERLINK("x")',numero_usp:'0012345',email_usp:'a@usp.br',vinculos:'ALUNO, SERVIDOR',ingresso:'2025/1'},{nome:'Ana; "Bia"',numero_usp:'1',email_usp:null,vinculos:'DOCENTE',ingresso:null}]};
 const csv=csvPessoas(r);
 assert.ok(csv.startsWith('﻿Nome;Número USP;E-mail USP;Vínculos;Ingresso\r\n'));
 assert.match(csv,/"'=HYPERLINK\(""x""\)";0012345;a@usp\.br;Aluno, Servidor;2025\/1/);
 assert.match(csv,/"Ana; ""Bia""";1;;Docente;\r\n$/);
 assert.equal(nomeArquivo(r.gerado_em,'csv'),'pessoas-2026-12-01.csv');
 const h=paginaImpressao({...r,pessoas:[{nome:'<img src=x>',numero_usp:'1',vinculos:'ALUNO'}]},{tipo:'ALUNO'});
 assert.ok(!h.includes('<img src=x>'));assert.match(h,/Instituto de Psicologia/);assert.match(h,/vínculo aluno/);
});
