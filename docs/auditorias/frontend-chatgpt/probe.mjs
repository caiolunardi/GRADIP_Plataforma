/**
 * Diagnóstico read-only de módulos puros do GRADIP.
 * Requer checkout do produto, Node.js ESM, dados embutidos no próprio repo.
 * NÃO faz HTTP, não altera arquivos e não se conecta a Worker ou banco.
 * Ambiente do auditor original: isolate V8 com imports ESM transformados.
 * Este script para Node é o REPRODUTOR, não alegação de que foi executado.
 */
import assert from "node:assert/strict";
import { modulos, perfisDemo, pessoasDemo, perfilDoModulo } from "../../../src/modules/catalog.js";
import { resolveRoute } from "../../../src/modules/routes.js";
import { renderPage, renderModal } from "../../../src/pages/render.js";
import { gradeDefaults, gradeFiltrada, calcularMapaCalor } from "../../../src/modules/grade-preview.js";
import { makeGradeFlowState, runGradeFlowAction, renderGradeFlowPreview } from "../../../src/modules/grade-workflow-preview.js";
import { makeAuditPreviewState, acaoAuditoriaDemo, filtrarAuditoriaDemo, renderAuditPreview } from "../../../src/modules/auditoria-preview.js";

const report=[];
function test(id, fn) {
  try {
    const info=fn();
    report.push({id, status:"PASS", detail:String(info??"")});
  } catch(e) {
    report.push({id,status:"FAIL",detail:String(e?.stack??e)});
  }
}
const fakeState=(m)=>({
  view:m.id,
  audience:perfilDoModulo(m.id),
  tab:"",
  modal:null,
  fixedAudience:null,
  navMode:"sidebar",
  grade:gradeDefaults(),
  workflow:makeGradeFlowState(),
  audit:makeAuditPreviewState(),
  rows:0
});
test("T-01", ()=>{
  assert.equal(modulos.length,20);
  assert.equal(new Set(modulos.map(x=>x.id)).size,20);
  assert.equal(perfisDemo.aluno.menus.flatMap(x=>x.ids).length,7);
  assert.equal(perfisDemo.servidor.menus.flatMap(x=>x.ids).length,12);
  return "20 routes; 7 aluno; 12 servidor";
});
test("T-02", ()=>{
  const r=resolveRoute("#/servidor/pessoas","aluno");
  assert.equal(r.view,"painel-solicitacoes");return r.canonical;
});
test("T-03", ()=>{
  const r=resolveRoute("#/%ZZ","servidor");
  assert.equal(r.view,"painel-servidores");return r.canonical;
});
test("T-04", ()=>{
  for(const m of modulos) assert.match(renderPage(fakeState(m)),/<[a-z]/i);
  return "20 HTML strings generated";
});
test("T-05", ()=>{
  for(const m of modulos.filter(x=>x.type==="form")) {
    const html=renderPage(fakeState(m));
    assert.match(html,/\*/);
    assert.equal((html.match(/\srequired(?:\s|>|=)/g)||[]).length,0);
  }
  return "five preview forms have no required attr (diagnostic)";
});
test("T-06", ()=>{
  const m=modulos.find(x=>x.id==="diplomas");
  const html=renderPage(fakeState(m));
  assert.equal((html.match(/role="tab"/g)||[]).length,4);
  assert.equal((html.match(/aria-controls=/g)||[]).length,0);
  return "ARIA tab/panel linking absent (diagnostic)";
});
test("T-07", ()=>{
  assert.equal(gradeFiltrada(gradeDefaults()).length,8);
  return "grade default: 8 records";
});
test("T-08", ()=>{
  const list=gradeFiltrada({...gradeDefaults(),semestre:"todos"});
  assert.equal(list.length,52);
  const cells=calcularMapaCalor(list);
  assert.equal(Object.keys(cells.celulas).length,50);
  return "52 records; 50 heat cells; max "+cells.max;
});
test("T-09", ()=>{
  const s=makeAuditPreviewState();
  acaoAuditoriaDemo(s,"filtro",{key:"busca",value:"XYZ-no-such-event"});
  assert.equal(filtrarAuditoriaDemo(s).length,0);
  assert.match(renderAuditPreview(s),/Nenhum evento para os filtros/);
  return "auditoria empty state";
});
// FormData does not accept a synthetic DOM form in Node.
// Controlled test doubles match the only FormData methods used by action.
const nativeFormData=globalThis.FormData;
globalThis.FormData=class FakeFormData {
  constructor(form){this.fields=form?.fields||{};}
  get(name){return this.fields[name]??null;}
};
const mkForm=(id,values)=>({
 id:"wf-docente-form",
 dataset:{courseId:id},
 fields:{oferta:"sim",dia:"Segunda-feira",inicio:"09:00",fim:"11:00",
  docente:"Docente Fictício",sala:"Sala A",vagas:"20",vagasLivres:"0",
  vagasIntercambio:"0",comentario:"Somente teste",...values}
});
test("T-10", ()=>{
  const s=makeGradeFlowState();
  const r=runGradeFlowAction(s,"submit-teacher",s.selected,mkForm(s.selected,{vagas:"-1"}));
  assert.equal(r.refresh,undefined);assert.match(r.message,/quantidades válidas/);
  return r.message;
});
test("T-11", ()=>{
  const s=makeGradeFlowState();
  const r=runGradeFlowAction(s,"save-draft",s.selected,mkForm(s.selected,{}));
  assert.equal(r.refresh,true);
  assert.equal(s.disciplines[0].estado,"rascunho");
  return r.message;
});
globalThis.FormData=nativeFormData;
test("T-12", ()=>{
  const m=modulos.find(x=>x.id==="pessoas");
  const original=pessoasDemo[0].nome;
  try{
    pessoasDemo[0].nome="<img src=x onerror=alert(1)>";
    const html=renderPage(fakeState(m));
    assert.ok(!html.includes("<img src=x onerror=alert(1)>"));
    assert.match(html,/&lt;img/);
    return "unsafe text escaped (diagnostic)";
  }finally{pessoasDemo[0].nome=original;}
});
test("T-13-R", ()=>{
  const s=makeGradeFlowState();
  s.disciplines[0].id='DEMO"><img src=x onerror=alert(1)>';
  const html=renderGradeFlowPreview("fluxo-grade",s);
  assert.match(html,/<strong>DEMO"><img src=x onerror=alert\(1\)>/);
  return "unescaped synthetic ID sink reproduced IN STRING, not XSS execution";
});
test("T-14", ()=>{
  const html=renderModal({kind:"person",id:"P-9999"});
  assert.match(html,/Ana Exemplo/);
  return "unknown ID rendered first person (diagnostic)";
});
test("T-15", ()=>{
  const s=makeAuditPreviewState();
  s.busca='"><img src=x onerror=alert(1)>';
  const html=renderAuditPreview(s);
  assert.ok(!html.includes('value="'+s.busca+'"'));
  assert.match(html,/&quot;&gt;&lt;img/);
  return "audit attribute escaped";
});
process.stdout.write(JSON.stringify({
  baseline:"4ed21cf52095328140bd15440bcf4f613a2c1de6",
  method:"Node ESM source imports, no browser/DOM",
  summary:{pass:report.filter(x=>x.status==="PASS").length,fail:report.filter(x=>x.status==="FAIL").length},
  report
},null,2)+"\n");
if(report.some(x=>x.status==="FAIL"))process.exitCode=1;
