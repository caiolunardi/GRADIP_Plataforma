import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {modulos,byId,perfilDoModulo} from "../../src/modules/catalog.js";
import {pageKindFor} from "../../src/ui/page-kind.js";
import {focusFormSection,focusAfterRemovingRow} from "../../src/ui/interaction-recovery.js";

test("P4: 26 rotas de público, 27 incluindo laboratório e arquétipos válidos",()=>{
 assert.equal(modulos.length,27);
 const routes=modulos.filter(m=>m.id!=="inicio");
 assert.equal(routes.length,26);
 assert.equal(routes.filter(m=>perfilDoModulo(m.id)==="aluno").length,14);
 assert.equal(routes.filter(m=>perfilDoModulo(m.id)==="servidor").length,12);
 for(const m of routes)assert.equal(pageKindFor(m.id,byId),m.type);
});
test("P4: rota desconhecida ou catálogo incompleto recebe arquétipo neutro",()=>{
 assert.equal(pageKindFor("nao-existe",byId),"home");
 assert.equal(pageKindFor("x",{x:{type:""}}),"home");
 assert.equal(pageKindFor("x",{}),"home");
 assert.equal(pageKindFor("x",null),"home");
});
test("P4: repaint da SPA atualiza o arquétipo a partir da fonte única",()=>{
 const main=readFileSync("src/main.js","utf8");
 const render=readFileSync("src/pages/render.js","utf8");
 assert.match(main,/shell\.dataset\.pageKind=pageKindFor\(state\.view,byId\)/);
 assert.match(render,/data-page-kind=/);
 assert.match(render,/pageKindFor\(state\.view,byId\)/);
});
test("P4: etapa de formulário move o foco para o título e respeita movimento reduzido",()=>{
 const events=[],heading={
  setAttribute:(k,v)=>events.push(["attribute",k,v]),
  focus:opts=>events.push(["focus",opts.preventScroll])
 };
 const section={
  querySelector:q=>q==="h2"?heading:null,
  scrollIntoView:opts=>events.push(["scroll",opts.behavior,opts.block])
 };
 assert.equal(focusFormSection({getElementById:id=>id==="sec-2"?section:null},"sec-2",true),true);
 assert.deepEqual(events,[["attribute","tabindex","-1"],["focus",true],["scroll","instant","start"]]);
});
test("P4: etapa com movimento permitido mantém rolagem suave e destino válido",()=>{
 let scroll;
 const section={querySelector:()=>null,setAttribute(){},focus(){},scrollIntoView:o=>scroll=o.behavior};
 assert.equal(focusFormSection({getElementById:()=>section},"sec-1"),true);
 assert.equal(scroll,"smooth");
});
test("P4: etapa inexistente não altera foco",()=>{
 assert.equal(focusFormSection({getElementById:()=>null},"sec-x"),false);
 assert.equal(focusFormSection(null,"sec-2"),false);
});
test("P4: remover linha recupera foco no próximo campo conectado",()=>{
 let removed=false,focused=false;
 const input={isConnected:true,disabled:false,focus:({preventScroll})=>{focused=preventScroll;}};
 const row={
  nextElementSibling:{querySelector:()=>input},
  previousElementSibling:null,
  closest:()=>null,
  remove:()=>{removed=true;}
 };
 assert.equal(focusAfterRemovingRow(row),true);
 assert.equal(removed,true);assert.equal(focused,true);
});
test("P4: última linha removida retorna o foco ao botão Adicionar",()=>{
 let focused=false;
 const add={isConnected:true,disabled:false,focus:()=>{focused=true;}};
 const row={nextElementSibling:null,previousElementSibling:null,
  closest:s=>s===".repeatable-controls"?{querySelector:()=>add}:null,
  remove(){}};
 assert.equal(focusAfterRemovingRow(row),true);
 assert.equal(focused,true);
});
test("P4: linha inexistente não é removida",()=>{
 assert.equal(focusAfterRemovingRow(null),false);
});
test("P4: contratos de foco conectados sem nova lógica acadêmica",()=>{
 const main=readFileSync("src/main.js","utf8");
 assert.match(main,/focusAfterRemovingRow\(action\.closest\("\.repeatable-row"\)\)/);
 assert.match(main,/focusFormSection\(document,action\.dataset\.section,Boolean\(reduce\)\)/);
 assert.match(main,/if\(validateDemoForm\(form\)\)/);
 assert.match(main,/const reduce=window\.matchMedia/);
});
test("P4: testes de browser só usam localhost nas portas fixas",()=>{
 const s=readFileSync("playwright.p4.config.mjs","utf8");
 assert.ok(s.includes("127.0.0.1:5187"));
 assert.ok(s.includes("127.0.0.1:5188"));
 assert.ok(s.includes("reuseExistingServer:false"));
 assert.ok(!/workers\.dev/.test(s));
});
test("P4: navegador e axe possuem versões fixas e scripts separados do npm test",()=>{
 const pkg=JSON.parse(readFileSync("package.json","utf8"));
 assert.equal(pkg.devDependencies["@playwright/test"],"1.65.0");
 assert.equal(pkg.devDependencies["@axe-core/playwright"],"4.14.0");
 assert.equal(pkg.scripts.test,"node --test tests/frontend/*.test.mjs");
 assert.match(pkg.scripts["test:p4:matrix"],/playwright test/);
 assert.match(pkg.scripts["test:p4:smoke"],/--grep @smoke/);
});
