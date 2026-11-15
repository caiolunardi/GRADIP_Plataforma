import test from "node:test";
import assert from "node:assert/strict";
import { renderTabs,nextTabId } from "../../src/ui/tabs.js";
import { renderDemoField,validateDemoForm,clearDemoFieldError,resetDemoFormValidation,showWorkflowFormErrors,clearWorkflowFieldError } from "../../src/ui/fields.js";
import { createDirtyGuard } from "../../src/ui/dirty-guard.js";
import { renderTable } from "../../src/ui/table.js";
import { renderToggleGroup } from "../../src/ui/toggle-group.js";
import { renderEmptyState } from "../../src/ui/empty-state.js";
import { tabDestination,createDialogController } from "../../src/ui/dialog.js";
import { createToastController } from "../../src/ui/toast.js";
import { makeGradeFlowState } from "../../src/modules/grade-workflow-preview.js";
import { gradeDefaults } from "../../src/modules/grade-preview.js";
import { makeAuditPreviewState } from "../../src/modules/auditoria-preview.js";
import { renderPage,renderModal,renderShell } from "../../src/pages/render.js";

const ITEMS=[{id:"a",label:"Pendente"},{id:"b",label:"Concluído"},{id:"c",label:"Relatório"}];
const state=view=>({
 view,audience:"servidor",fixedAudience:"servidor",navMode:"sidebar",rows:0,modal:null,tab:"",
 grade:gradeDefaults(false),workflow:makeGradeFlowState(),audit:makeAuditPreviewState()
});

test("tabs: rótulos, relação 1:1 aria-controls/tabpanel e roving tabindex",()=>{
 const html=renderTabs(ITEMS,"b","gerenciador","<p>Conteúdo B</p>","Situações");
 assert.equal((html.match(/role="tab"/g)||[]).length,3);
 assert.equal((html.match(/role="tabpanel"/g)||[]).length,3);
 assert.equal((html.match(/aria-controls="tabpanel-gerenciador-/g)||[]).length,3);
 assert.equal((html.match(/tabindex="0" data-tab=/g)||[]).length,1);
 assert.match(html,/aria-selected="true" tabindex="0" data-tab="b"/);
 assert.equal((html.match(/<p>Conteúdo B<\/p>/g)||[]).length,1);
 assert.equal((html.match(/tabpanel-gerenciador-[02]"[^>]* hidden/g)||[]).length,2);
});

test("tabs: teclado segue setas, Home/End e dá volta",()=>{
 assert.equal(nextTabId(ITEMS,"c","ArrowRight"),"a");
 assert.equal(nextTabId(ITEMS,"a","ArrowLeft"),"c");
 assert.equal(nextTabId(ITEMS,"b","Home"),"a");
 assert.equal(nextTabId(ITEMS,"b","End"),"c");
 assert.equal(nextTabId(ITEMS,"a","F2"),null);
 assert.equal(nextTabId([{id:"a"},{id:"b",disabled:true},{id:"c"}],"a","ArrowRight"),"c");
});

test("tabs: scope hostil e label de conteúdo são escapados",()=>{
 const html=renderTabs([{id:'"><img src=x>',label:'<script>teste</script>'}],'"><img src=x>',"pessoas/i","Texto");
 assert.ok(!html.includes("<script>"));
 assert.ok(!html.includes("<img src=x>"));
 assert.match(html,/tabpanel-pessoas-i-0/);
});

test("as três telas de gestão expõem tablist e tabpanel",()=>{
 for(const view of ["gerenciador-habilitacoes","gerenciador-trancamento","diplomas","estrutura"]){
  const page=renderPage(state(view));
  assert.match(page,/role="tablist"/,view);
  assert.match(page,/role="tabpanel"/,view);
  assert.match(page,/aria-labelledby="tab-/);
 }
});

test("campos obrigatórios trazem required, label e associação de erro",()=>{
 const html=renderDemoField({label:"Nome completo *",type:"text",hint:"Exemplo fictício"},"demo/1",0);
 assert.match(html,/required aria-required="true"/);
 assert.match(html,/label for="campo-demo-1-0"/);
 assert.match(html,/aria-describedby="campo-demo-1-0-hint campo-demo-1-0-error"/);
 assert.match(html,/id="campo-demo-1-0-error" hidden/);
});

test("checkbox exige ciência e não interpreta HTML do rótulo",()=>{
 const html=renderDemoField({label:'<img src=x onerror=1> *',type:"checkbox"},"escopo",0);
 assert.match(html,/type="checkbox"/);
 assert.match(html,/required aria-required="true"/);
 assert.ok(!html.includes("<img src=x"));
 assert.match(html,/&lt;img src=x/);
});

test("formulário demonstra erro, foco no primeiro campo e recuperação",()=>{
 let valid=false,focused=false,invalidAttr=false,summary={hidden:true,textContent:""},error={hidden:true,textContent:""};
 const control={
  willValidate:true,validity:{valueMissing:true},
  checkValidity:()=>valid,
  setAttribute:(k,v)=>{if(k==="aria-invalid")invalidAttr=true;},
  removeAttribute:k=>{if(k==="aria-invalid")invalidAttr=false;},
  focus:()=>{focused=true;},
  closest:sel=>sel===".field"?{querySelector:()=>error}:sel==="#demo-form"?form:sel==="form"?form:null
 };
 const form={
  querySelectorAll:sel=>sel==="input,select,textarea"?[control]:sel==='[aria-invalid="true"]'?(invalidAttr?[control]:[]):[],
  querySelector:sel=>sel==="#demo-errors"?summary:null
 };
 assert.equal(validateDemoForm(form),false);
 assert.equal(invalidAttr,true);
 assert.equal(error.hidden,false);
 assert.equal(summary.hidden,false);
 assert.equal(focused,true);
 valid=true;
 clearDemoFieldError(control);
 assert.equal(invalidAttr,false);
 assert.equal(summary.hidden,true);
 assert.equal(validateDemoForm(form),true);
 resetDemoFormValidation(form);
 assert.equal(error.hidden,true);
});

test("table: caption, scope col e região rolável acessível",()=>{
 const html=renderTable(["Pessoa","<script>x</script>"],"<tr><td>A</td><td>B</td></tr>","Pessoas");
 assert.match(html,/role="region" tabindex="0" aria-label="Pessoas"/);
 assert.match(html,/<caption class="visually-hidden">Pessoas<\/caption>/);
 assert.equal((html.match(/scope="col"/g)||[]).length,2);
 assert.ok(!html.includes("<script>"));
});

test("table: vazio real não inventa linhas de dados",()=>{
 const html=renderTable(["Código","Nome"],"");
 assert.match(html,/Nenhum registro disponível nesta prévia/);
 assert.match(html,/colspan="2"/);
 assert.throws(()=>renderTable([],""),TypeError);
});

test("diálogo: focus trap calcula wrap sem capturar Tab intermediário",()=>{
 const items=["primeiro","meio","último"];
 assert.equal(tabDestination(items,"último","Tab",false),"primeiro");
 assert.equal(tabDestination(items,"primeiro","Tab",true),"último");
 assert.equal(tabDestination(items,"meio","Tab",false),null);
 assert.equal(tabDestination(items,"fora","Tab",true),"último");
 assert.equal(tabDestination(items,"último","Escape",false),null);
});

test("diálogo: inércia do fundo, scroll lock, Escape e retorno de foco",()=>{
 const handlers=new Map();
 const doc={activeElement:null,body:{style:{overflow:"auto"}},
  addEventListener:(k,f)=>handlers.set(k,f),
  removeEventListener:(k,f)=>{if(handlers.get(k)===f)handlers.delete(k);}
 };
 const trigger={isConnected:true,closest:()=>null,focus(){doc.activeElement=this;}};
 doc.activeElement=trigger;
 const shell={inert:false},toast={inert:false};
 const closeButton={
  hidden:false,disabled:false,isConnected:true,
  closest:()=>null,getClientRects:()=>[{}],
  focus(){doc.activeElement=this;}
 };
 const dialog={
  attrs:new Map(),querySelector:sel=>sel==="[data-dialog-initial]"?null:null,
  querySelectorAll:()=>[closeButton],
  hasAttribute:k=>dialog.attrs.has(k),
  setAttribute:(k,v)=>dialog.attrs.set(k,v),
  contains:el=>el===closeButton||el===dialog,
  focus(){doc.activeElement=this;}
 };
 const root={children:[shell,toast],overlay:null,
  insertAdjacentHTML(){const overlay={
   querySelector:sel=>sel==='[role="dialog"]'?dialog:null,
   remove(){root.children.splice(root.children.indexOf(overlay),1);root.overlay=null;}
  };root.overlay=overlay;root.children.push(overlay);},
  querySelector:()=>root.overlay
 };
 let ctl;ctl=createDialogController(root,doc,()=>ctl.close());
 assert.equal(ctl.open('<div role="dialog">Teste</div>'),true);
 assert.equal(doc.activeElement,closeButton);
 assert.equal(shell.inert,true);
 assert.equal(toast.inert,true);
 assert.equal(doc.body.style.overflow,"hidden");
 let blocked=false;
 handlers.get("keydown")({key:"Tab",shiftKey:false,preventDefault(){blocked=true;},stopPropagation(){}});
 assert.equal(blocked,true);
 assert.equal(ctl.isOpen(),true);
 let escapePrevented=false;
 handlers.get("keydown")({key:"Escape",preventDefault(){escapePrevented=true;},stopPropagation(){}});
 assert.equal(escapePrevented,true);
 assert.equal(ctl.isOpen(),false);
 assert.equal(doc.activeElement,trigger);
 assert.equal(shell.inert,false);
 assert.equal(toast.inert,false);
 assert.equal(doc.body.style.overflow,"auto");
});

test("toast: mensagem textual sem markup e papel semântico apropriado",()=>{
 let task;
 const timers={setTimeout(fn){task=fn;return 1;},clearTimeout(){}};
 const el={isConnected:true,textContent:"",dataset:{empty:"true"},attrs:{},
  setAttribute(k,v){this.attrs[k]=v;}
 };
 const toast=createToastController(()=>el,timers);
 toast.show("<img src=x>",{kind:"status"});
 assert.equal(el.textContent,"<img src=x>");
 assert.equal(el.attrs.role,"status");
 assert.equal(el.attrs["aria-live"],"polite");
 assert.equal(el.dataset.empty,"false");
 task();
 assert.equal(el.dataset.empty,"true");
 toast.show("Falha",{kind:"alert",duration:0});
 assert.equal(el.attrs.role,"alert");
 assert.equal(el.dataset.empty,"false");
 toast.clear();
 assert.equal(el.dataset.empty,"true");
});

test("modal de ajuda e ficha de aluno preservam nome acessível",()=>{
 const a=renderModal({kind:"help",audience:"aluno"});
 const b=renderModal({kind:"person",id:"P-001"});
 assert.match(a,/aria-modal="true"/);
 assert.match(a,/aria-labelledby="modal-title"/);
 assert.match(b,/aria-label="Ficha de pessoa"/);
});

test("relatório e auditoria identificam regiões tabulares e ação de linha",()=>{
 const a=renderPage(state("auditoria"));
 const b=renderPage(state("fluxo-grade"));
 assert.match(a,/aria-label="Eventos demonstrativos de auditoria"/);
 assert.match(a,/>Ações<\/span><\/th>/);
 assert.match(b,/aria-label="Tabela do fluxo demonstrativo da Grade"/);
});

test("visual de mapa tem contraste textual mínimo calculado",()=>{
 const luma=hex=>{
  const h=hex.replace("#",""),parts=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
  return parts.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
   .reduce((acc,v,i)=>acc+v*[.2126,.7152,.0722][i],0);
 };
 const contrast=(a,b)=>{const A=luma(a),B=luma(b);return (Math.max(A,B)+.05)/(Math.min(A,B)+.05);};
 assert.ok(contrast("#2563eb","#ffffff")>=4.5);
 assert.ok(contrast("#286db4","#ffffff")>=4.5);
});

test("ToggleGroup expõe seleção aria-pressed e atributo da ação",()=>{
 const html=renderToggleGroup([{id:"todos",label:"Todos"},{id:"1",label:"1º semestre"}],"1",{
  className:"gp-semestre-tabs",buttonClass:"gp-semestre-tab",dataAttribute:"data-grade-semester",label:"Semestre ideal"
 });
 assert.match(html,/role="group" aria-label="Semestre ideal"/);
 assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
 assert.match(html,/data-grade-semester="1" aria-pressed="true"/);
 assert.throws(()=>renderToggleGroup([{id:"x",label:"x"}],"x",{dataAttribute:"onclick"}),TypeError);
});

test("EmptyState diferencia erro, permissão e filtro sem inventar registros",()=>{
 const empty=renderEmptyState("no-results","Nenhuma disciplina <script>");
 const error=renderEmptyState("error");
 const deny=renderEmptyState("permission");
 assert.match(empty,/role="status"/);
 assert.ok(!empty.includes("<script>"));
 assert.match(error,/role="alert"/);
 assert.match(deny,/Acesso a estes registros não autorizado/);
 assert.throws(()=>renderEmptyState("unknown"),TypeError);
});

test("Grade e Auditoria usam ToggleGroup e estado sem resultados",()=>{
 const g=renderPage(state("grade"));
 const a=renderPage(state("auditoria"));
 assert.match(g,/role="group" aria-label="Escolher semestre ideal"/);
 assert.match(g,/role="group" aria-label="Filtrar dia da semana"/);
 assert.match(g,/role="group" aria-label="Modo de visualização"/);
 assert.match(a,/role="group" aria-label="Origem dos eventos"/);
 assert.match(g,/data-grade-view="semana"/);
});

test("gerenciadores não fabricam linha DEMO-006 quando fixture é vazia",()=>{
 const screen=state("gerenciador-habilitacoes");
 screen.tab="concluidos";
 const html=renderPage(screen);
 assert.ok(!html.includes("DEMO-006"));
 assert.match(html,/Nenhum registro disponível nesta prévia/);
});

test("dirty guard exige confirmação para descartar campos alterados",()=>{
 let allowed=false,consulted=0;
 const guard=createDirtyGuard(()=>{consulted++;return allowed;});
 assert.equal(guard.confirmLeave(),true);
 guard.mark();
 assert.equal(guard.hasChanges(),true);
 assert.equal(guard.confirmLeave(),false);
 assert.equal(consulted,1);
 assert.equal(guard.hasChanges(),true);
 allowed=true;
 assert.equal(guard.confirmLeave(),true);
 assert.equal(guard.hasChanges(),false);
});

test("ID de pessoa inexistente nunca exibe a ficha de outro exemplo",()=>{
 const html=renderModal({kind:"person",id:"P-404"});
 assert.match(html,/Pessoa não encontrada nesta prévia/);
 assert.ok(!html.includes("Ana Exemplo"));
 assert.match(html,/aria-modal="true"/);
});

test("falta de catálogo no docente gera estado vazio sem exceção",()=>{
 const s=makeGradeFlowState();
 s.disciplines=[];
 const html=renderPage({...state("fluxo-grade-docente"),workflow:s});
 assert.match(html,/Ainda não há registros nesta prévia|Não há disciplinas atribuídas/);
});

test("falha docente associa erro a controles e foco",()=>{
 const err={textContent:"",hidden:true},summary={textContent:"",hidden:true};
 let focused=null;
 const makeField=name=>({
  name,attrs:{},setAttribute(k,v){this.attrs[k]=v;},
  removeAttribute(k){delete this.attrs[k];},
  focus(){focused=this;},
  closest(sel){
   if(sel===".wf-field")return {querySelector:()=>err};
   if(sel==="#wf-docente-form"||sel==="form")return form;
   return null;
  }
 });
 const doc=makeField("docente"),room=makeField("sala");
 const form={
  querySelectorAll(sel){
   if(sel==="input,select,textarea")return [doc,room];
   if(sel==='[aria-invalid="true"]')return [doc,room].filter(x=>x.attrs["aria-invalid"]);
   return [];
  },
  querySelector:sel=>sel==="#wf-errors"?summary:null
 };
 showWorkflowFormErrors(form,["docente"],"Docente inválido");
 assert.strictEqual(focused,doc);
 assert.equal(doc.attrs["aria-invalid"],"true");
 assert.equal(summary.hidden,false);
 clearWorkflowFieldError(doc);
 assert.equal(summary.hidden,true);
});

test("chip de fonte é coerente e o alternador tem nome acessível",()=>{
 const s=state("grade");
 const html=renderShell(s,renderPage(s));
 assert.match(html,/Prévia 2027\/1 — não oficial/);
 // P6: alternador com rótulo visível estável; o estado vem só de aria-pressed.
 assert.match(html,/<summary[^>]*aria-label="Preferências de exibição"/);
 assert.match(html,/data-action="toggle-layout" aria-pressed="false">[\s\S]*?Navegação em abas<\/button>/);
 s.navMode="tabs";s.grade.ref="2026/2";
 const other=renderShell(s,renderPage(s));
 assert.match(other,/Dados fictícios/);
 assert.match(other,/data-action="toggle-layout" aria-pressed="true">[\s\S]*?Navegação em abas<\/button>/);
});
