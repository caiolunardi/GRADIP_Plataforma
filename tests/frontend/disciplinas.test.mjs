import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderDisciplinas,dadosDaFicha,novaDisciplina,rascunhoDaFicha,textoRequisitos,textoCargaHoraria} from '../../src/modules/disciplinas.js';
import {filtroIngresso,csvPessoas,paginaImpressao,descricaoFiltros,nomeArquivo} from '../../src/ui/pessoas-exportacao.js';
import {resolveRoute} from '../../src/modules/routes.js';
import {RECURSOS_PORTAL} from '../../shared/portal-acessos.mjs';
import {podeAbrirEquipe} from '../../src/modules/pessoas.js';

const lista=(extra={})=>({termo:'',universo:'',situacao:'',pagina:0,context:{total:1,editar:1,contagens:{total:1,situacao:{ATIVA:1}},ultima_carga:{importada_em:'2026-12-01T12:00:00.000Z',novas:217,alteradas:0,iguais:0},disciplinas:[{id:'disc_1',codigo:'PSA0001',nome:'<img src=x>',universo:'IP',departamento:'PSA',creditos_aula:4,creditos_trabalho:1,situacao:'ATIVA',anteriores:['<b>OLD</b>']}],...extra}});
const ficha=(extra={})=>({id:'disc_00000000-0000-4000-8000-000000000001',versao:3,codigo:'PSA0001',nome:'Introdução',universo:'IP',departamento:'PSA',creditos_aula:4,creditos_trabalho:0,situacao:'ATIVA',link_jupiter:null,codigos_anteriores:['PSA0100'],origem_registro:'Planilha DISCIPLINAS',editar:1,historico:[{operacao:'ALTERADA',campo:'nome',antes:'<script>a</script>',depois:'Introdução',origem:'FICHA',responsavel:'<svg onload=1>',registrado_em:'2026-12-01T12:00:00.000Z'},{operacao:'CRIADA',campo:null,origem:'IMPORTACAO',registrado_em:'2026-12-01T11:00:00.000Z'}],...extra});

test('Disciplinas: rota exclusiva do portal da equipe e menu do módulo ec',()=>{
 assert.equal(resolveRoute('#/servidor/disciplinas','servidor').view,'disciplinas');
 assert.equal(resolveRoute('#/servidor/disciplinas','aluno').invalid,true);
 assert.ok(RECURSOS_PORTAL.has('disciplinas'));
 assert.equal(podeAbrirEquipe({confirmada:true,acessos:[{modulo:'ec',perfil:'LEITOR'}]},'disciplinas'),true);
 assert.equal(podeAbrirEquipe({confirmada:true,acessos:[{modulo:'pes',perfil:'ADMINISTRADOR'}]},'disciplinas'),false);
 assert.equal(podeAbrirEquipe({portal_acl:true,confirmada:true,menus:{disciplinas:1}},'disciplinas'),true);
});
test('Disciplinas: lista escapa os dados, mostra a última carga e só oferece cadastro a quem edita',()=>{
 const h=renderDisciplinas(lista());
 assert.ok(!h.includes('<img src=x>'));assert.ok(!h.includes('<b>OLD</b>'));
 assert.match(h,/217 nova\(s\)/);assert.match(h,/Nova disciplina/);assert.match(h,/4 \+ 1/);
 const leitura=renderDisciplinas(lista({editar:0}));
 assert.ok(!leitura.includes('Nova disciplina'));
 assert.match(renderDisciplinas({...lista(),buscando:true}),/Buscando disciplinas/);
 assert.match(renderDisciplinas({carregando:true}),/Carregando/);
 assert.match(renderDisciplinas({erro:'Falhou'}),/Entre com sua conta/);
});
test('Disciplinas: ficha mostra histórico escapado, total de créditos e respeita o perfil de leitura',()=>{
 const f=ficha(),s={...lista(),ficha:f,draft:rascunhoDaFicha(f)};
 const h=renderDisciplinas(s);
 assert.ok(!h.includes('<script>a</script>'));assert.ok(!h.includes('<svg onload=1>'));
 assert.match(h,/Carga da planilha/);assert.match(h,/Total: 4 crédito\(s\) · 60 h/);assert.match(h,/Salvar ficha/);
 assert.match(h,/value="PSA0100"/);
 const l={...lista(),ficha:ficha({editar:0}),draft:rascunhoDaFicha(ficha())};
 const hl=renderDisciplinas(l);assert.ok(!hl.includes('Salvar ficha'));assert.match(hl,/<fieldset class="pes-fields" disabled>/);
 const sub=ficha({situacao:'SUBSTITUIDA',substituida_por:'PSA0002'});
 const hs=renderDisciplinas({...lista(),ficha:sub,draft:rascunhoDaFicha(sub)});
 assert.match(hs,/substituída por PSA0002/);assert.ok(!hs.includes('Salvar ficha'));
 const inc=renderDisciplinas({...s,incerto:true});assert.match(inc,/Confirmar a mesma gravação/);assert.match(inc,/<fieldset class="pes-fields" disabled>/);
});
test('Disciplinas: ficha mostra os dados da planilha, a oferta por habilitação e os requisitos',()=>{
 const f=ficha({completo:{departamento_tipo:'DEPARTAMENTO',ce_estagio:30,cp_praticas:null,ext_extensao:15,atpa:null,modalidade:'PRATICA',na_estrutura_atual:1,selecionada_para_grade:0,observacao_interna:'<i>só equipe</i>',ativacao_jupiter:'01/01/2020'},
  ofertas:[{curriculo:'470120000271',habilitacao:'Psicólogo',tipo:'OBRIGATORIA',periodo_ideal:3,semestre:'PRIMEIRO',requisitos:[{codigo:'PSA0001',grupo:1,relacao:'OU',nome:'A'},{codigo:'PSA0002',grupo:1,relacao:'OU',nome:null},{codigo:'PSA0003',grupo:2,relacao:'E',nome:'C'}]},{curriculo:'470120100271',habilitacao:'Bacharelado',tipo:'ELETIVA',periodo_ideal:null,semestre:null,requisitos:[]}],
  historico:[{operacao:'ALTERADA',campo:'modalidade',antes:'TEORICA',depois:'PRATICA',origem:'IMPORTACAO',registrado_em:'2026-12-01T12:00:00.000Z'}]});
 const h=renderDisciplinas({...lista(),ficha:f,draft:rascunhoDaFicha(f)});
 assert.match(h,/Dados da planilha/);assert.match(h,/Estágio<\/dt><dd>30 h/);assert.match(h,/Extensão<\/dt><dd>15 h/);assert.ok(!h.includes('Práticas</dt>'));
 assert.match(h,/Modalidade<\/dt><dd>Prática/);assert.match(h,/Na estrutura atual do Júpiter<\/dt><dd>Sim/);assert.match(h,/Adicionada à grade horária<\/dt><dd>Não/);
 assert.ok(!h.includes('<i>só equipe</i>'));assert.match(h,/Psicólogo/);assert.match(h,/3º período/);assert.match(h,/1º semestre/);assert.match(h,/Optativa eletiva/);assert.match(h,/Sem requisitos/);
 assert.match(h,/\(PSA0001 \(A\) ou PSA0002\) e PSA0003 \(C\)/);
 assert.match(h,/<strong>Modalidade<\/strong><span>Teórica → Prática/);
 assert.equal(textoRequisitos([{codigo:'X1',grupo:1}]),'X1');
 assert.match(renderDisciplinas({...lista(),ficha:ficha(),draft:rascunhoDaFicha(ficha())}),/Nenhuma oferta por habilitação registrada/);
});
test('Disciplinas: dados da ficha normalizam código, créditos e códigos anteriores',()=>{
 const d=novaDisciplina(()=>'00000000-0000-4000-8000-000000000002');
 Object.assign(d,{codigo:' psa 0002 ',nome:' Nova ',creditos_aula:'2',creditos_trabalho:'',departamento:' ',codigos_anteriores:'psa0200; PSA0200, psa0201'});
 const r=dadosDaFicha(d);
 assert.deepEqual(r.dados,{id:'disc_00000000-0000-4000-8000-000000000002',versao:0,codigo:'PSA0002',nome:'Nova',universo:'IP',departamento:null,creditos_aula:2,creditos_trabalho:null,situacao:'ATIVA',link_jupiter:null,codigos_anteriores:['PSA0200','PSA0201']});
 assert.match(dadosDaFicha({...d,creditos_aula:'2,5'}).erro,/inteiros/);
 assert.match(dadosDaFicha({...d,codigo:'P-1'}).erro,/código/);
 assert.match(dadosDaFicha({...d,codigos_anteriores:'PSA0002'}).erro,/código atual/);
 assert.match(dadosDaFicha({...d,link_jupiter:'javascript:alert(1)'}).erro,/https/);
 assert.match(dadosDaFicha({...d,nome:''}).erro,/Nome/);
});
test('Disciplinas: a ficha mostra a carga gravada e um crédito legado não bloqueia o nome',()=>{
 const f=ficha({creditos_aula:4,creditos_trabalho:0,ch_total:47});
 const h=renderDisciplinas({...lista(),ficha:f,draft:rascunhoDaFicha(f)});
 assert.match(h,/47 h gravadas/);
 assert.match(h,/seriam 60 h/);
 assert.equal(textoCargaHoraria(rascunhoDaFicha(ficha()),ficha()),'Total: 4 crédito(s) · 60 h (15 h por crédito-aula e 30 h por crédito-trabalho).');
 const legado=ficha({creditos_aula:100,creditos_trabalho:0,ch_total:47});
 const draft=rascunhoDaFicha(legado);
 assert.match(renderDisciplinas({...lista(),ficha:legado,draft}),/value="100"/);
 assert.match(renderDisciplinas({...lista(),ficha:legado,draft}),/maxlength="4"/);
 const salvo=dadosDaFicha({...draft,nome:'Nome novo'},{creditos_aula:100,creditos_trabalho:0});
 assert.equal(salvo.dados.nome,'Nome novo');
 assert.equal(salvo.dados.creditos_aula,100);
 assert.match(dadosDaFicha({...draft,creditos_aula:'101'},{creditos_aula:100,creditos_trabalho:0}).erro,/0 a 99/);
 assert.match(dadosDaFicha({...draft,creditos_aula:'100'}).erro,/0 a 99/);
});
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
