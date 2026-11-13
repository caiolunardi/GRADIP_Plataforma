import test from "node:test";
import assert from "node:assert/strict";
import { esc, safeHtml } from "../../src/ui/escape.js";
import { renderViewFeedback } from "../../src/ui/feedback.js";
import { captureFocus, restoreFocus, focusPageMain } from "../../src/ui/focus.js";
import { routeTitle, applyRouteLifecycle } from "../../src/ui/route-lifecycle.js";
import { makePreviewUiState } from "../../src/ui/view-state.js";
import { renderSafely } from "../../src/ui/render-guard.js";
import { modulos, perfilDoModulo, pessoasDemo } from "../../src/modules/catalog.js";
import { gradeDefaults } from "../../src/modules/grade-preview.js";
import { makeGradeFlowState, renderGradeFlowPreview } from "../../src/modules/grade-workflow-preview.js";
import { makeAuditPreviewState } from "../../src/modules/auditoria-preview.js";
import { renderPage, renderShell } from "../../src/pages/render.js";

function sampleState(view="inicio") {
 const state=makePreviewUiState({
  fixedAudience:null,navMode:"sidebar",grade:gradeDefaults(false),
  workflow:makeGradeFlowState(),audit:makeAuditPreviewState()
 });
 state.view=view;
 state.audience=perfilDoModulo(view);
 return state;
}

test("escape central cobre caracteres críticos de texto e atributos",()=>{
 assert.equal(esc(null),"");
 assert.equal(esc(0),"0");
 assert.equal(esc('<img src=x onerror="alert(1)">&\''),
  "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;&#39;");
});

test("20 rotas demonstrativas produzem marcação sem depender de DOM",()=>{
 for(const m of modulos){
  const state=sampleState(m.id);
  assert.equal(typeof renderPage(state),"string",m.id);
  assert.ok(renderPage(state).length>0,m.id);
 }
});

test("shell preserva a entrada acadêmica e o aviso de não persistência",()=>{
 const html=renderShell(sampleState("painel-solicitacoes"),renderPage(sampleState("painel-solicitacoes")));
 assert.match(html,/id="main-content"/);
 assert.match(html,/Nenhuma alteração acadêmica/);
 assert.match(html,/id="theme-control"/);
});

test("ID sintético hostil de pessoa não é inserido como HTML/atributo cru",()=>{
 const old=pessoasDemo[0].id;
 try {
  pessoasDemo[0].id='P"><img src=x onerror=alert(1)>';
  const html=renderPage(sampleState("pessoas"));
  assert.ok(!html.includes('<img src=x onerror'),"fragmento não escapado em Pessoas");
  assert.match(html,/&lt;img src=x onerror=/);
 } finally {pessoasDemo[0].id=old;}
});

test("ID hostil no catálogo transitório do fluxo da Grade é escapado",()=>{
 const state=makeGradeFlowState();
 const old=state.disciplines[0].id;
 try {
  state.disciplines[0].id='PSA"><img src=x onerror=alert(1)>';
  const html=renderGradeFlowPreview("fluxo-grade",state);
  assert.ok(!html.includes('<img src=x onerror'));
  assert.match(html,/&lt;img src=x onerror=/);
 } finally {state.disciplines[0].id=old;}
});

test("erro de render não expõe stack nem identifica dados internos",()=>{
 let notices=0;
 const r=renderSafely(()=>{throw new Error("segredo fictício");},()=>{notices++;});
 assert.equal(r.ok,false);
 assert.equal(notices,1);
 assert.match(r.html,/role="alert"/);
 assert.match(r.html,/Tentar novamente/);
 assert.ok(!r.html.includes("segredo fictício"));
 assert.equal(renderSafely(()=>"<p>ok</p>").ok,true);
 assert.equal(renderSafely(()=>null).ok,false);
});

test("estado efêmero mantém somente dependências injetadas e modo válido",()=>{
 const grade={ref:"2027/1"},workflow={value:1},audit={value:2};
 const state=makePreviewUiState({fixedAudience:"aluno",navMode:"inesperado",grade,workflow,audit});
 assert.equal(state.navMode,"sidebar");
 assert.equal(state.fixedAudience,"aluno");
 assert.strictEqual(state.grade,grade);
 assert.equal(state.modal,null);
});

test("título de rota identifica tela e público de maneira distinta",()=>{
 assert.match(routeTitle("Grade Horária","aluno"),/Grade Horária.*Portal do Aluno/);
 assert.match(routeTitle("Grade Horária","servidor"),/Grade Horária.*Portal dos Servidores/);
 assert.match(routeTitle("Início",null),/Laboratório Beta/);
});

test("foco reencontra equivalente recriado usando data-* e cursor",()=>{
 const doc={activeElement:null,getElementById(){return null;}};
 const makeInput=()=>{
  const attrs=new Map([["data-audit-filter","busca"]]);
  return {
   id:"",tagName:"INPUT",disabled:false,isConnected:true,
   selectionStart:3,selectionEnd:3,hasAttribute:k=>attrs.has(k),
   getAttribute:k=>attrs.get(k)??null,
   setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;},
   focus(){doc.activeElement=this;}
  };
 };
 const before=makeInput(),after=makeInput();
 let current=before;
 const root={
  contains:el=>el===before||el===after,
  querySelectorAll(selector){
   return selector==="input"||selector.startsWith("a[href]")?[current]:[];
  }
 };
 doc.activeElement=before;
 const snapshot=captureFocus(root,doc);
 current=after;
 assert.equal(restoreFocus(root,snapshot,doc),true);
 assert.strictEqual(doc.activeElement,after);
 assert.equal(after.selectionStart,3);
});

test("navegação pode mover foco para main sem depender de framework",()=>{
 const doc={title:"",activeElement:null};
 const main={focus(){doc.activeElement=this;}};
 doc.getElementById=id=>id==="main-content"?main:null;
 applyRouteLifecycle(doc,"Pessoas","servidor",{moveFocus:true});
 assert.match(doc.title,/Pessoas/);
 assert.strictEqual(doc.activeElement,main);
 assert.equal(focusPageMain(doc),true);
});

test("safeHtml interpola somente texto e não ativa markup arbitrário",()=>{
 const payload='<img src=x onerror=alert(1)>';
 const html=safeHtml`<span data-id="${payload}">${payload}</span>`;
 assert.ok(!html.includes('<img src=x'));
 assert.equal((html.match(/&lt;img/g)||[]).length,2);
});

test("estados de UI são semânticos, contextuais e escapam mensagens",()=>{
 const message='<script>alert(1)</script>';
 for(const kind of ["empty","loading","error","success"]){
  const html=renderViewFeedback(kind,message);
  assert.ok(!html.includes("<script"));
  assert.match(html,/&lt;script&gt;/);
  assert.match(html,kind==="error"?/role="alert"/:/role="status"/);
 }
 assert.throws(()=>renderViewFeedback("outro"),TypeError);
});
