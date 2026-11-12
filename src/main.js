import "./design/legacy-theme.js";
import "./design/legacy-theme.css";
import "./styles.css";
import "./design/legacy-look.css";
import { byId, perfisDemo, podeVisualizar, rotaModulo } from "./modules/catalog.js";
import { renderPage, renderShell, renderModal } from "./pages/render.js";

const root=document.getElementById("app");
const storeKey="gradip-beta-nav-mode";
function loadMode(){
 try{return localStorage.getItem(storeKey)==="tabs"?"tabs":"sidebar";}catch{return "sidebar";}
}
const state={view:"inicio",audience:null,tab:"",modal:null,navMode:loadMode(),rows:0};
let lastModalFocus=null;
function route(){
 let text;
 try{text=decodeURIComponent(location.hash.replace(/^#\//,"").split(/[?]/)[0]);}
 catch{return {view:"inicio",audience:null,canonical:"#/inicio"};}
 if(!text||text==="inicio"||text==="escolher")return {view:"inicio",audience:null,canonical:"#/inicio"};
 const [audience,view,...rest]=text.split("/");
 if(!perfisDemo[audience]||rest.length)return {view:"inicio",audience:null,canonical:"#/inicio"};
 const id=byId[view]&&podeVisualizar(audience,view)?view:perfisDemo[audience].inicial;
 return {view:id,audience,canonical:rotaModulo(id)};
}
function initShell(){
 root.innerHTML=renderShell(state,renderPage(state));
 const select=document.getElementById("theme-control");
 if(select&&window.GradipTheme)select.value=window.GradipTheme.getPreference();
}
function paintPage(){
 const m=byId[state.view]||byId.inicio;
 const content=document.querySelector(".content-body");
 if(content)content.innerHTML=renderPage(state);
 const heading=document.querySelector(".page-heading");
 if(heading){
  const perfil=perfisDemo[state.audience];
  heading.querySelector("h1").textContent=perfil&&state.view===perfil.inicial?perfil.titulo:m.title;
  heading.querySelector("p").textContent=m.subtitle;
  heading.querySelector(".eyebrow").textContent="SERVIÇO DE GRADUAÇÃO / "+(state.audience==="aluno"?"ÁREA DO ALUNO":state.audience==="servidor"?"ÁREA DOS SERVIDORES":"LABORATÓRIO VISUAL");
 }
 document.querySelectorAll(".nav-item").forEach(a=>{
  const active=a.getAttribute("href")===rotaModulo(state.view);
  a.classList.toggle("active",active);
  if(active)a.setAttribute("aria-current","page");
  else a.removeAttribute("aria-current");
 });
}
function navigate(){
 const next=route();
 if(location.hash!==next.canonical)history.replaceState(null,"",next.canonical);
 const changed=state.audience!==next.audience;
 if(changed||state.view!==next.view){closeModal();state.tab="";state.rows=0;}
 state.audience=next.audience;state.view=next.view;
 if(changed)initShell();else paintPage();
 window.scrollTo({top:0,left:0,behavior:"instant"});
}
function closeModal(){
 const overlay=document.querySelector(".modal-backdrop");
 if(overlay)overlay.remove();
 state.modal=null;
 if(lastModalFocus?.isConnected)lastModalFocus.focus();
 lastModalFocus=null;
}
function openModal(kind,id){
 closeModal();
 lastModalFocus=document.activeElement;
 state.modal={kind,id};
 root.insertAdjacentHTML("beforeend",renderModal(state.modal));
 document.querySelector(".modal-dialog .icon-btn")?.focus();
}
function toast(message){
 const el=document.getElementById("toast");if(!el)return;
 el.textContent=message;
 el.hidden=false;
 clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>{if(el.isConnected)el.hidden=true;},4500);
}
function filterCurrentPage(){
 const input=document.querySelector("[data-filter]");
 const choose=document.querySelector("[data-filter-select]");
 const term=(input?.value||"").trim().toLocaleLowerCase("pt-BR");
 const choice=(choose?.value||"").trim().toLocaleLowerCase("pt-BR");
 let visible=0;
 document.querySelectorAll(".content-body [data-searchable]").forEach(el=>{
  const hay=el.dataset.searchable||"";
  const ok=hay.includes(term)&&hay.includes(choice);
  el.hidden=!ok;
  if(ok)visible++;
 });
 const no=document.getElementById("no-filter-results");
 if(no)no.hidden=visible>0;
}
function addDemoDiscipline(){
 const container=document.querySelector("#repeat-rows-"+state.view);
 if(!container)return;
 const next=++state.rows;
 const row=document.createElement("div");
 row.className="repeatable-row";
 const label=document.createElement("label");
 label.textContent="Disciplina "+next+" (fictícia)";
 const input=document.createElement("input");
 input.type="text";
 input.placeholder="Código ou nome fictício";
 input.setAttribute("aria-label","Disciplina "+next);
 label.appendChild(input);
 const remove=document.createElement("button");
 remove.type="button";remove.className="btn btn-outline";
 remove.textContent="Remover";remove.dataset.action="remove-row";
 row.append(label,remove);
 container.appendChild(row);
 input.focus();
}
document.addEventListener("click",event=>{
 const backdrop=event.target.closest("[data-dismiss='modal']");
 if(backdrop&&event.target===backdrop){closeModal();return;}
 const action=event.target.closest("[data-action]");
 if(!action)return;
 event.preventDefault();
 const name=action.dataset.action;
 if(name==="skip-main"){document.getElementById("main-content")?.focus();return;}
 if(name==="toggle-layout"){
  state.navMode=state.navMode==="sidebar"?"tabs":"sidebar";
  try{localStorage.setItem(storeKey,state.navMode);}catch{}
  document.querySelector(".app-shell").dataset.navMode=state.navMode;
  const label=action.querySelector(".hide-small");
  if(label)label.textContent=state.navMode==="sidebar"?"Abas":"Menu";
  return;
 }
 if(name==="open-help"){openModal("help");return;}
 if(name==="close-modal"){closeModal();return;}
 if(name==="person"){openModal("person",action.dataset.id);return;}
 if(name==="demo"||name==="demo-detail"){openModal("demo");return;}
 if(name==="demo-submit"){toast("Prévia concluída: nenhum pedido foi enviado ou registrado.");return;}
 if(name==="reset-form"){
  document.getElementById("demo-form")?.reset();
  const rows=document.getElementById("repeat-rows-"+state.view);
  if(rows)rows.replaceChildren();
  state.rows=0;toast("Campos demonstrativos limpos.");return;
 }
 if(name==="add-discipline"){addDemoDiscipline();return;}
 if(name==="remove-row"){action.closest(".repeatable-row")?.remove();return;}
 if(name==="navigate"){
  const to=action.dataset.targetView;
  if(byId[to]&&podeVisualizar(state.audience,to))location.hash=rotaModulo(to);
  return;
 }
 if(name==="scroll-section"){
  document.getElementById(action.dataset.section)?.scrollIntoView({behavior:"smooth",block:"start"});
  return;
 }
});
document.addEventListener("click",event=>{
 const tab=event.target.closest("[data-tab]");
 if(!tab)return;
 state.tab=tab.dataset.tab;
 paintPage();
});
document.addEventListener("input",event=>{
 if(event.target.matches("[data-filter]"))filterCurrentPage();
});
document.addEventListener("change",event=>{
 if(event.target.matches("[data-filter-select]"))filterCurrentPage();
 if(event.target.id==="theme-control"&&window.GradipTheme)window.GradipTheme.setPreference(event.target.value);
});
document.addEventListener("submit",event=>{
 if(event.target.id==="demo-form"){event.preventDefault();toast("Este formulário não envia dados. É apenas uma prévia visual.");}
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&state.modal)closeModal();
});
window.addEventListener("hashchange",navigate);
const initial=route();
if(location.hash!==initial.canonical)history.replaceState(null,"",initial.canonical);
state.view=initial.view;
state.audience=initial.audience;
initShell();
