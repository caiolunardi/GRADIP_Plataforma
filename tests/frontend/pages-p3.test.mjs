import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeQuery,matchesPreviewFilters,applyPageFilters } from "../../src/ui/page-filters.js";
import { sourceLabel } from "../../src/ui/source-label.js";
import { chooseGradeVisual } from "../../src/ui/responsive-grade.js";
import { resolveRoute } from "../../src/modules/routes.js";
import { modulos,perfilDoModulo,rotaModulo } from "../../src/modules/catalog.js";
import { gradeDefaults } from "../../src/modules/grade-preview.js";
import { makeGradeFlowState } from "../../src/modules/grade-workflow-preview.js";
import { makeAuditPreviewState } from "../../src/modules/auditoria-preview.js";
import { renderPage,renderShell } from "../../src/pages/render.js";
import { icon } from "../../src/ui/icons.js";

const state=(view,tab="")=>({view,audience:perfilDoModulo(view),fixedAudience:null,
 navMode:"sidebar",grade:gradeDefaults(false),workflow:makeGradeFlowState(),
 audit:makeAuditPreviewState(),tab,modal:null,rows:0});

test("P3: acentos e facetas buscam sem confundir valor parcial",()=>{
 assert.equal(normalizeQuery(" EDUCAÇÃO "),"educacao");
 assert.equal(normalizeQuery(null),"");
 assert.equal(matchesPreviewFilters("Psicologia da Educação",{natureza:"Optativa"},"educacao",{natureza:"Optativa"}),true);
 assert.equal(matchesPreviewFilters("Psicologia da Educação",{natureza:"Optativa"},"educacao",{natureza:"Obrigatória"}),false);
 assert.equal(matchesPreviewFilters("Psicologia da Educação",{natureza:"Optativa"},"inexistente",{}),false);
});
test("P3: pesquisa aplica filtro somente ao escopo, com contagem e vazio",()=>{
 const field={value:"Ana"},facet={value:"Docente",getAttribute:()=>"vinculo"};
 const data=[
 {hidden:false,getAttribute:k=>({"data-searchable":"Ana Exemplo","data-filter-vinculo":"Aluna"})[k]??null},
 {hidden:false,getAttribute:k=>({"data-searchable":"Ana Professora","data-filter-vinculo":"Docente"})[k]??null},
 {hidden:false,getAttribute:k=>({"data-searchable":"Bruno","data-filter-vinculo":"Docente"})[k]??null}
 ];
 const counter={textContent:""},empty={hidden:true};
 const scope={
  querySelector:s=>({"[data-filter-text]":field,"[data-filter-count]":counter,"[data-filter-empty]":empty})[s]??null,
  querySelectorAll:s=>({"[data-filter-facet]":[facet],"[data-filter-item]":data})[s]??[]
 };
 assert.deepEqual(applyPageFilters(scope),{total:3,visible:1});
 assert.deepEqual(data.map(x=>x.hidden),[true,false,true]);
 assert.match(counter.textContent,/1 de 3/);
 field.value="ninguém";
 assert.equal(applyPageFilters(scope).visible,0);
 assert.equal(empty.hidden,false);
 facet.value="";field.value="";
 assert.equal(applyPageFilters(scope).visible,3);
 assert.equal(empty.hidden,true);
 assert.deepEqual(applyPageFilters(null),{total:0,visible:0});
});
test("P3: origem de dados depende da Grade e da referência atual",()=>{
 const s=state("grade");
 assert.equal(sourceLabel(s),"Prévia 2027/1 — não oficial");
 s.grade.ref="2026/2";
 assert.equal(sourceLabel(s),"Dados fictícios");
 s.view="pessoas";
 assert.equal(sourceLabel(s),"Dados fictícios");
});
test("P3: viewport respeita seleção explícita de visão da Grade",()=>{
 assert.equal(chooseGradeVisual("semana",true,false),"agenda");
 assert.equal(chooseGradeVisual("agenda",false,false),"semana");
 assert.equal(chooseGradeVisual("calor",false,true),"calor");
});
test("P3: URL inválida dá fallback identificável e rota canônica",()=>{
 const invalid=resolveRoute("#/servidor/inexistente","servidor");
 assert.equal(invalid.invalid,true);
 assert.equal(invalid.view,"painel-servidores");
 assert.equal(invalid.canonical,rotaModulo("painel-servidores"));
 assert.equal(resolveRoute("#/aluno/abertura-form","aluno").invalid,undefined);
 assert.equal(resolveRoute("#/%E0%A4%A","aluno").invalid,true);
});
test("P3: catálogo preserva 20 rotas e todas renderizam sem exceção",()=>{
 assert.equal(modulos.length,20);
 for(const m of modulos){
  const s=state(m.id);
  assert.ok(renderPage(s).length>0,m.id);
  assert.match(renderShell(s,renderPage(s)),/id="main-content"/,m.id);
 }
});
test("P3: Pessoas têm faceta real, cinco itens e ação identificável",()=>{
 const html=renderPage(state("pessoas"));
 assert.match(html,/data-filter-facet="vinculo"/);
 assert.match(html,/data-filter-vinculo="Docente"/);
 assert.equal((html.match(/data-filter-item/g)||[]).length,5);
 // P6: rótulo visível curto ("Abrir ficha"); nome acessível inclui a pessoa e contém o rótulo visível.
 assert.match(html,/aria-label="Abrir ficha de Ana Exemplo">Abrir ficha<\/button>/);
});
test("P3: gerenciadores filtram sem linha fabricada na aba concluídos",()=>{
 const html=renderPage(state("gerenciador-trancamento","concluidos"));
 assert.match(html,/data-filter-scope/);
 assert.match(html,/data-filter-text/);
 assert.ok(!html.includes("DEMO-006"));
 assert.match(html,/Nenhum registro disponível nesta prévia/);
});
test("P3: Estrutura só oferece filtro com dado real na amostra",()=>{
 const html=renderPage(state("estrutura"));
 assert.match(html,/data-filter-facet="natureza"/);
 assert.match(html,/data-filter-natureza="Optativa"/);
 assert.ok(!html.includes('data-filter-facet="habilitacao"'));
 assert.match(html,/não identifica a habilitação/);
 const historico=renderPage(state("estrutura","curriculos"));
 assert.ok(!historico.includes('class="module-tile"'));
});
test("P3: Painel dos Servidores inclui 7 tiles pesquisáveis",()=>{
 const html=renderPage(state("painel-servidores"));
 assert.match(html,/data-filter-scope/);
 assert.equal((html.match(/data-filter-item/g)||[]).length,7);
 assert.match(html,/data-filter-empty hidden/);
});
test("P3: título da Grade é neutro e aviso 2027/1 permanece",()=>{
 const html=renderPage(state("grade"));
 assert.match(html,/Horários por dia e semestre/);
 assert.ok(!html.includes("<h2>Minha grade horária</h2>"));
 assert.match(html,/Prévia da planilha 2027\/1 — não oficial/);
});
test("P3: Auditoria e Fluxo evitam duplicação de títulos",()=>{
 assert.match(renderPage(state("auditoria")),/Eventos demonstrativos e rastreabilidade/);
 assert.match(renderPage(state("fluxo-grade")),/Ofertas sob acompanhamento/);
});
test("P3: Workflow tem contagem e ausência de resultados anunciáveis",()=>{
 const html=renderPage(state("fluxo-grade"));
 assert.match(html,/data-wf-search/);
 assert.match(html,/data-wf-count/);
 assert.match(html,/data-wf-empty/);
});
test("P3: quatro ícones institucionais funcionais não são o fallback info",()=>{
 for(const name of ["shield-check","building-2","book-user","layers-3"]){
  assert.notEqual(icon(name,19),icon("info",19),name);
 }
});
test("P3: favicon e regra de leitura de cartões estão versionados",()=>{
 const html=readFileSync("index.html","utf8");
 const favicon=readFileSync("public/favicon.svg","utf8");
 const css=readFileSync("src/design/pages-p3.css","utf8");
 assert.match(html,/rel="icon" href="\/favicon.svg"/);
 assert.match(favicon,/<title>GRADIP<\/title>/);
 assert.match(css,/\.gp-preview \.gp-agenda-dia \.gp-aula strong/);
 assert.match(css,/text-overflow:clip/);
});
test("P3: o shell identifica prévia e dados fictícios após alterar período",()=>{
 const s=state("grade-aluno");
 assert.match(renderShell(s,renderPage(s)),/Prévia 2027\/1 — não oficial/);
 s.grade.ref="2026/2";
 assert.match(renderShell(s,renderPage(s)),/Dados fictícios/);
});
