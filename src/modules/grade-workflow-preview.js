import {etiquetaVinculo} from '../ui/vinculo.js';
import { esc as escapeHtml } from "../ui/escape.js";
import { renderEmptyState } from "../ui/empty-state.js";
// Fluxo de elaboração da grade — protótipo visual em memória.
// Não autentica, não persiste, não comunica com Júpiter, D1, Sheets ou e-mail.
// Todos os nomes, números, responsáveis e estados são exemplos inventados.
export const fluxoViews=["fluxo-grade","fluxo-grade-docente","fluxo-grade-consolidacao"];
const typeCss=t=>t==="Obrigatória"?"obrigatoria":t==="Eletiva"?"eletiva":"livre";
const D=(id,nome,tipo,semestre,dia,inicio,fim,creditos,docente,estado,grupo="teoricas",vagas=70,sala="")=>({id,nome,tipo,semestre,dia,inicio,fim,creditos,docente,estado,grupo,vagas,sala,vagasLivres:10,vagasIntercambio:5,oferta:"sim",comentario:""});
const fixtures=[
 D("PSA1200","Psicologia da Aprendizagem","Obrigatória",1,"Terça-feira","14:30","17:30",3,"Docente Exemplo A","pendente"),
 D("PSA1301","Psicologia do Desenvolvimento I","Obrigatória",3,"Terça-feira","10:00","12:00",2,"Docente Exemplo B","enviado"),
 D("PSA1302","Psicologia da Personalidade","Obrigatória",3,"Segunda-feira","09:00","12:00",3,"Docente Exemplo C","em_conferencia"),
 D("PSA1505","Avaliação da Inteligência","Obrigatória",5,"Terça-feira","08:00","10:00",2,"Docente Exemplo D","conferida"),
 D("PSA1709","Aconselhamento Psicológico — Teoria","Obrigatória",7,"Terça-feira","08:00","10:00",2,"Docente Exemplo E","ajustes"),
 D("PSA2811","Psicologia Escolar e Práticas Institucionais","Eletiva",5,"Segunda-feira","13:30","17:30",4,"Docente Exemplo F","enviado"),
 D("PSA3311","Cinema e Psicologia","Livre",5,"Quinta-feira","14:00","16:00",2,"Docente Exemplo G","rascunho"),
 D("PSA2411","Prática de Pesquisa em Psicologia I","Obrigatória",5,"Quarta-feira","10:00","12:00",2,"Docente Exemplo H","enviado","praticas",8)
];
const deptData=[
 {id:"PSA",nome:"Departamento PSA (exemplo)",estado:"recebida",qtd:8,praticas:2},
 {id:"PSC",nome:"Departamento PSC (exemplo)",estado:"aguardando",qtd:0,praticas:0},
 {id:"PSE",nome:"Departamento PSE (exemplo)",estado:"pendencias",qtd:6,praticas:1},
 {id:"PST",nome:"Departamento PST (exemplo)",estado:"pronta",qtd:9,praticas:3}
];
export function makeGradeFlowState(){
 return {selected:"PSA1200",review:"PSA2811",department:"PSA",group:"teoricas",
         disciplines:fixtures.map(d=>({...d})),departments:deptData.map(d=>({...d}))};
}
const find=(s,id)=>s.disciplines.find(d=>d.id===id);
const states={pendente:"Pendente",rascunho:"Rascunho",enviado:"Enviada à secretaria",em_conferencia:"Em conferência",conferida:"Conferida",ajustes:"Ajustes solicitados",ratificada:"Ratificada (simulação)"};
const deptStates={recebida:"Recebida",aguardando:"Aguardando departamento",pendencias:"Com pendências",pronta:"Pronta para Júpiter (simulação)"};
const statusStyle=e=>e==="conferida"||e==="ratificada"||e==="pronta"?"ok":e==="pendente"||e==="ajustes"||e==="pendencias"?"warning":e==="enviado"||e==="recebida"?"info":"neutral";
const chip=(t,kind="neutral")=>'<span class="wf-chip wf-chip-'+kind+'">'+escapeHtml(t)+'</span>';
const chipState=e=>chip(states[e]||deptStates[e]||e,statusStyle(e));
const tag=d=>'<span class="wf-type wf-'+typeCss(d.tipo)+'">'+escapeHtml(d.tipo)+'</span>';
const button=(label,action,extra="",cls="secondary")=>{const found=extra.match(/\sclass="([^"]+)"/);const attrs=found?extra.replace(found[0],""):extra;return '<button type="button" class="wf-button wf-button-'+cls+(found?" "+found[1]:"")+'" data-wf-action="'+escapeHtml(action)+'" '+attrs+'>'+escapeHtml(label)+'</button>';};
const card=(title,body,extra="")=>'<section class="wf-card '+extra+'"><h3>'+title+'</h3>'+body+'</section>';
const stat=(name,value,desc,tone)=>'<div class="wf-stat wf-tone-'+tone+'"><span>'+escapeHtml(name)+'</span><strong>'+escapeHtml(value)+'</strong><small>'+escapeHtml(desc||"")+'</small></div>';
const link=(id,text)=>'<a href="#/servidor/'+id+'" class="wf-step-link">'+escapeHtml(text)+'</a>';
// A conferência e o aval ficam na tela do departamento (07/12/2026); a
// rota separada saiu do menu em 10/12/2026.
const labels=[["fluxo-grade-docente","1. Docentes"],["fluxo-grade","2. Departamento"],["fluxo-grade-consolidacao","3. Serviço de Graduação"]];
function header(view,desc){
 return '<div class="wf-head"><span class="wf-kicker">GRADIP · FLUXO DE ELABORAÇÃO · 2027/1</span><div class="wf-head-main"><h2>'+escapeHtml(({"fluxo-grade":"Ofertas sob acompanhamento","fluxo-grade-docente":"Propostas de oferta de disciplinas","fluxo-grade-revisao":"Verificações antes da ratificação","fluxo-grade-consolidacao":"Recebimento departamental"}[view])||desc)+'</h2>'+chip("PRÉVIA CONCEITUAL","concept")+'</div><p>Simulação interativa com dados inventados. Sem login, persistência, envio, alterações acadêmicas ou integração com Júpiter.</p></div>'+
 '<nav class="wf-steps" aria-label="Etapas da demonstração">'+labels.map(([id,label])=>'<a href="#/servidor/'+id+'" class="'+(view===id?"active":"")+'" '+(view===id?'aria-current="page"':"")+'>'+escapeHtml(label)+'</a>').join("")+'</nav>';
}
const getDay=d=>({"Segunda-feira":"Seg","Terça-feira":"Ter","Quarta-feira":"Qua","Quinta-feira":"Qui","Sexta-feira":"Sex"}[d]||"—");
function miniGrade(list){
 const dias=["Seg","Ter","Qua","Qui","Sex"],horas=["08:00","10:00","12:00","14:00","16:00"];
 const mm=t=>{const [h,m]=String(t||"00:00").split(":").map(Number);return h*60+m};
 let head='<div class="wf-mini-time">Hora</div>'+dias.map(d=>'<div class="wf-mini-day">'+d+'</div>').join("");
 const cells=horas.map(h=>{
  const start=mm(h),end=start+120;
  return '<div class="wf-mini-time">'+h+'</div>'+dias.map(d=>{
   const matching=list.filter(a=>a.oferta==="sim"&&getDay(a.dia)===d&&mm(a.inicio)<end&&mm(a.fim)>start);
   return '<div class="wf-mini-cell" title="'+escapeHtml(matching.map(x=>x.nome).join(" • ")||"Sem aulas na amostra")+'">'+matching.slice(0,2).map(x=>'<span class="wf-mini-lesson wf-'+typeCss(x.tipo)+'">'+escapeHtml(x.id)+'</span>').join("")+(matching.length>2?'<small>+'+(matching.length-2)+'</small>':"")+'</div>';
  }).join("");
 }).join("");
 return '<div class="wf-mini"><div class="wf-mini-grid">'+head+cells+'</div><div class="wf-legend"><span><i class="wf-dot wf-obrigatoria"></i> Obrigatória</span><span><i class="wf-dot wf-eletiva"></i> Eletiva</span><span><i class="wf-dot wf-livre"></i> Livre</span></div><p>Distribuição apenas dos registros ilustrativos desta demonstração.</p></div>';
}
function heatmap(list){
 const dias=["Seg","Ter","Qua","Qui","Sex"],times=[[8,10],[10,12],[12,14],[14,16],[16,18]];
 const mm=t=>{const [h,m]=String(t||"00:00").split(":").map(Number);return h*60+m};
 const all=times.map(([a,b])=>dias.map(d=>list.filter(x=>x.oferta==="sim"&&getDay(x.dia)===d&&mm(x.inicio)<b*60&&mm(x.fim)>a*60).length));
 const peak=Math.max(1,...all.flat());
 return '<div class="wf-heat"><div class="wf-heat-empty"></div>'+dias.map(d=>'<strong>'+d+'</strong>').join("")+
 all.map((row,i)=>'<span>'+times[i].join("–")+'h</span>'+row.map(n=>'<div class="wf-heatcell" title="'+n+' disciplina(s) no intervalo" style="--wf-alpha:'+(n===0?0.055:(0.17+0.67*n/peak).toFixed(2))+'">'+n+'</div>').join("")).join("")+'</div><p class="wf-small">Concentração = número de aulas simultâneas, não conflito nem estimativa de pessoas.</p>';
}
function flowSteps(){
 return '<ol class="wf-flow-list"><li><strong>Docentes preenchem</strong><span>Suas disciplinas atribuídas</span></li><li><strong>Secretaria confere</strong><span>Revisa dados e solicita ajustes</span></li><li><strong>Departamento ratifica</strong><span>Conforme governança aplicável</span></li><li><strong>GRADIP consolida</strong><span>Prepara para lançamento no Júpiter</span></li></ol>';
}
function secretaria(s){
 const list=s.disciplines.filter(x=>x.grupo===s.group),pends=s.disciplines.filter(x=>["pendente","ajustes","rascunho"].includes(x.estado)).length;
 const approved=s.disciplines.filter(x=>["conferida","ratificada"].includes(x.estado)).length;
 const rows=list.map(d=>'<tr class="wf-'+typeCss(d.tipo)+'" data-wf-searchable="'+escapeHtml((d.id+" "+d.nome+" "+d.docente).toLowerCase())+'"><td><strong>'+escapeHtml(d.id)+'</strong></td><td>'+escapeHtml(d.nome)+'</td><td>'+tag(d)+'</td><td>'+escapeHtml(d.semestre)+'º</td><td>'+escapeHtml(d.docente)+'</td><td>'+escapeHtml(getDay(d.dia))+'</td><td>'+escapeHtml(d.inicio)+'–'+escapeHtml(d.fim)+'</td><td>'+chipState(d.estado)+'</td></tr>').join("");
 return '<div class="wf-summary">'+
 stat("Disciplinas sob responsabilidade",s.disciplines.length,"Teóricas e práticas","green")+
 stat("Pendentes de atenção",pends,"Situações ilustrativas","yellow")+
 stat("Enviadas pela equipe docente",s.disciplines.filter(d=>["enviado","em_conferencia","conferida","ratificada"].includes(d.estado)).length,"Propostas recebidas","blue")+
 stat("Conferidas",approved,"Amostra de homologação visual","green")+'</div>'+
 '<div class="wf-columns"><div class="wf-maincol">'+card("Elaboração da Grade Horária",'<div class="wf-toolbar"><div class="wf-segments" role="group" aria-label="Grupo de disciplinas">'+button("Disciplinas teóricas","group",'data-id="teoricas" '+(s.group==="teoricas"?'aria-pressed="true"':'aria-pressed="false"'))+button("Turmas práticas","group",'data-id="praticas" '+(s.group==="praticas"?'aria-pressed="true"':'aria-pressed="false"'))+'</div><label class="wf-search-label">Buscar<input type="search" data-wf-search placeholder="Código, disciplina ou docente" aria-label="Pesquisar disciplinas"></label></div>'+
 '<p class="wf-small" role="status" aria-live="polite" data-wf-count>'+list.length+' de '+list.length+' disciplina(s) demonstrativa(s)</p><div class="wf-table-scroll" role="region" tabindex="0" aria-label="Tabela do fluxo demonstrativo da Grade"><table class="wf-table"><thead><tr><th scope="col">Código</th><th scope="col">Disciplina</th><th scope="col">Tipo</th><th scope="col">Sem.</th><th scope="col">'+etiquetaVinculo('DOCENTE')+'</th><th scope="col">Dia</th><th scope="col">Horário</th><th scope="col">Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="filter-empty" data-wf-empty role="status" hidden>Nenhuma disciplina corresponde à busca.</p><p class="wf-small">Uma fonte de dados, sem cópia de planilhas por departamento. Status fictícios e não oficiais.</p>'+
 '<div class="wf-actions">'+link("fluxo-grade-docente","Ver preenchimento docente →")+'</div>')+'</div>'+
 '<aside class="wf-sidecol">'+card("Etapas do fluxo",flowSteps())+card("Prévia departamental (em elaboração)",miniGrade(s.disciplines))+'</aside></div>';
}
function select(name,label,value,options){
 return '<label class="wf-field"><span>'+escapeHtml(label)+'</span><select name="'+escapeHtml(name)+'" aria-describedby="wf-error-'+escapeHtml(name)+'">'+options.map(([v,l])=>'<option value="'+escapeHtml(v)+'" '+(String(v)===String(value)?"selected":"")+'>'+escapeHtml(l)+'</option>').join("")+'</select><small class="field-error" id="wf-error-'+escapeHtml(name)+'" hidden>Confira este campo.</small></label>';
}
function input(name,label,value,type="text",extra=""){
 return '<label class="wf-field"><span>'+escapeHtml(label)+'</span><input name="'+escapeHtml(name)+'" aria-describedby="wf-error-'+escapeHtml(name)+'" type="'+type+'" value="'+escapeHtml(value)+'" '+extra+'><small class="field-error" id="wf-error-'+escapeHtml(name)+'" hidden>Confira este campo.</small></label>';
}
function docente(s){
 const d=find(s,s.selected)||s.disciplines[0],days=["Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira"];
 const list=["PSA1200","PSA2811","PSA2411"].map(id=>find(s,id)).filter(Boolean);
 if(!d)return renderEmptyState("no-data","Não há disciplinas atribuídas neste cenário.");
 const items=list.map(x=>button(x.id+" · "+x.nome,"select-course",'data-id="'+escapeHtml(x.id)+'" class="wf-course wf-'+typeCss(x.tipo)+'" aria-pressed="'+(d.id===x.id)+'"')+'<div class="wf-course-meta">'+tag(x)+chipState(x.estado)+'</div>').join("");
 const mini=miniGrade([d]);
 return '<div class="wf-summary">'+stat("Disciplinas atribuídas",list.length,"Perfis simulados","green")+stat("Pendentes",list.filter(x=>["pendente","rascunho","ajustes"].includes(x.estado)).length,"Aguardando finalização","yellow")+stat("Em revisão",list.filter(x=>["enviado","em_conferencia"].includes(x.estado)).length,"Secretaria departamental","blue")+'</div>'+
 '<div class="wf-columns wf-doc-layout"><aside class="wf-sidecol">'+card("Minhas disciplinas",'<div class="wf-course-list">'+items+'</div><p class="wf-small">O professor acessaria somente suas atribuições reais. Aqui os perfis são simulados.</p>')+'</aside>'+
 '<div class="wf-maincol">'+card("Ficha de preenchimento da disciplina",'<div class="wf-course-head wf-'+typeCss(d.tipo)+'"><strong>'+escapeHtml(d.id)+' · '+escapeHtml(d.nome)+'</strong>'+tag(d)+'<span>'+escapeHtml(d.semestre)+'º semestre ideal · '+escapeHtml(d.creditos)+' créditos-aula (dados curriculares fixos)</span></div>'+
 '<form id="wf-docente-form" class="wf-form" data-course-id="'+escapeHtml(d.id)+'" novalidate><p id="wf-errors" class="notice notice-warning" role="alert" hidden></p>'+
 '<div class="wf-fields">'+
 select("oferta","Será oferecida?",d.oferta,[["sim","Sim"],["nao","Não"]])+
 select("dia","Dia da semana",d.dia,days.map(v=>[v,v]))+
 input("inicio","Início",d.inicio,"time")+
 input("fim","Término",d.fim,"time")+
 input("docente","Docente(s) ministrante(s)",d.docente)+
 input("vagas","Vagas (alunos do IP)",d.vagas,"number",'min="0" max="2000" step="1"')+
 input("vagasLivres","Vagas livres USP / outras unidades",d.vagasLivres,"number",'min="0" max="2000" step="1"')+
 input("vagasIntercambio","Vagas para intercambistas",d.vagasIntercambio,"number",'min="0" max="2000" step="1"')+
 input("sala","Sala / observação de alocação",d.sala)+
 '<label class="wf-field wf-field-wide"><span>Observação acadêmica (fictícia)</span><textarea name="comentario" rows="3" maxlength="300" placeholder="Detalhes relevantes para conferência, sem dados pessoais">'+escapeHtml(d.comentario)+'</textarea></label>'+
 '</div><div class="wf-actions">'+button("Salvar rascunho (simular)","save-draft",'data-id="'+escapeHtml(d.id)+'"',"secondary")+button("Enviar à secretaria (simular)","submit-teacher",'data-id="'+escapeHtml(d.id)+'"',"primary")+'</div></form>')+
 card("Prévia de horário da disciplina",mini)+'</div></div>';
}
function review(s){
 const d=find(s,s.review)||s.disciplines[0];
 const options=s.disciplines.map(x=>button(x.id+" — "+x.nome,"select-review",'data-id="'+escapeHtml(x.id)+'" class="wf-review-pick" aria-pressed="'+(x.id===d.id)+'"')+'<div class="wf-review-meta">'+chipState(x.estado)+'</div>').join("");
 const warnings=[
 {good:Boolean(d.docente.trim()),text:"Docente informado"},
 {good:d.oferta==="nao"||Boolean(d.dia&&d.inicio&&d.fim&&d.fim>d.inicio),text:"Dia e horário preenchidos"},
 {good:d.creditos>0,text:"Créditos da estrutura curricular disponíveis"},
 {good:Number.isFinite(Number(d.vagas))&&Number(d.vagas)>=0,text:"Vagas com valor numérico válido"}
 ];
 return '<div class="wf-summary">'+stat("Propostas da amostra",s.disciplines.length,"Todas as situações simuladas","green")+stat("Em conferência",s.disciplines.filter(x=>["enviado","em_conferencia"].includes(x.estado)).length,"Aguardando revisão","blue")+stat("Ajustes solicitados",s.disciplines.filter(x=>x.estado==="ajustes").length,"Devolvidas ao docente","yellow")+stat("Conferidas",s.disciplines.filter(x=>["conferida","ratificada"].includes(x.estado)).length,"Não equivalem à ratificação do departamento","green")+'</div>'+
 '<div class="wf-columns wf-review-layout"><aside class="wf-sidecol">'+card("Submissões / disciplinas",'<div class="wf-review-list">'+options+'</div>')+'</aside>'+
 '<div class="wf-maincol">'+card("Conferência e ratificação",'<div class="wf-course-head wf-'+typeCss(d.tipo)+'"><strong>'+escapeHtml(d.id)+' · '+escapeHtml(d.nome)+'</strong>'+tag(d)+'<span>'+escapeHtml(d.semestre)+'º semestre ideal · '+chipState(d.estado)+'</span></div><div class="wf-review-details">'+
 [['Docente',d.docente],["Dia",d.dia],["Horário",d.inicio+"–"+d.fim],["Créditos-aula",String(d.creditos)],["Vagas IP",String(d.vagas)],["Vagas livres USP",String(d.vagasLivres)],["Vagas intercambistas",String(d.vagasIntercambio)],["Sala",d.sala||"Não informada"]].map(([k,v])=>'<div><span>'+(k==='Docente'?etiquetaVinculo('DOCENTE'):escapeHtml(k))+'</span><strong>'+escapeHtml(v)+'</strong></div>').join("")+'</div>'+
 '<div class="wf-checks"><h4>Checklist preliminar</h4>'+warnings.map(w=>'<p class="'+(w.good?"ok":"pending")+'">'+(w.good?"✓":"!")+' '+escapeHtml(w.text)+'</p>').join("")+'</div>'+
 '<p class="wf-small">Ratificação departamental é um ato distinto da conferência técnica. Exigências de aprovação e registro serão definidas administrativamente.</p>'+
 '<div class="wf-actions">'+button("Solicitar ajuste (simular)","request-changes",'data-id="'+escapeHtml(d.id)+'"')+button("Marcar conferida (simular)","mark-reviewed",'data-id="'+escapeHtml(d.id)+'"',"primary")+link("fluxo-grade-consolidacao","Ver consolidação →")+'</div>')+'</div>'+
 '<aside class="wf-sidecol">'+card("Prévia da grade",miniGrade(s.disciplines))+card("Concentração de aulas",heatmap(s.disciplines))+'</aside></div>';
}
function consolidacao(s){
 const d=s.departments.find(x=>x.id===s.department)||s.departments[0];
 const countReceived=s.departments.filter(x=>["recebida","pronta"].includes(x.estado)).length;
 const list=s.departments.map(item=>'<tr class="'+(d.id===item.id?"selected":"")+'"><td>'+button(item.id+" · "+item.nome,"select-dept",'data-id="'+item.id+'" class="wf-dept-selector"')+'</td><td>'+chipState(item.estado)+'</td><td>'+item.qtd+'</td><td>'+item.praticas+'</td></tr>').join("");
 return '<div class="wf-summary">'+stat("Departamentos da amostra",s.departments.length,"Apenas departamentos de ensino","green")+stat("Propostas recebidas",countReceived,"Fluxo visual fictício","blue")+stat("Com pendências",s.departments.filter(x=>x.estado==="pendencias").length,"Aguardando correção","yellow")+stat("Disciplinas consolidadas",s.departments.filter(x=>["recebida","pronta"].includes(x.estado)).reduce((a,x)=>a+x.qtd,0),"Totais ilustrativos","green")+'</div>'+
 card("Fluxo institucional",'<div class="wf-chain"><span>Docente</span><i>→</i><span>Secretaria</span><i>→</i><span>Ratificação</span><i>→</i><span>GRADIP</span><i>→</i><span>Júpiter (manual)</span></div>')+
 '<div class="wf-columns"><div class="wf-maincol">'+card("Submissões departamentais",'<div class="wf-table-scroll" role="region" tabindex="0" aria-label="Tabela do fluxo demonstrativo da Grade"><table class="wf-table"><thead><tr><th scope="col">Departamento</th><th scope="col">Situação</th><th scope="col">Disciplinas</th><th scope="col">Turmas práticas</th></tr></thead><tbody>'+list+'</tbody></table></div>')+
 card("Departamento selecionado: "+escapeHtml(d.id),'<div class="wf-dept-detail"><div><span>Unidade</span><strong>'+escapeHtml(d.nome)+'</strong></div><div><span>Estado da amostra</span>'+chipState(d.estado)+'</div><div><span>Disciplinas</span><strong>'+d.qtd+'</strong></div><div><span>Turmas práticas</span><strong>'+d.praticas+'</strong></div></div>'+
 '<p class="wf-small">O Júpiter continua exigindo lançamento pelo Serviço de Graduação. Nenhuma integração automática está sendo sugerida como funcional.</p><div class="wf-actions">'+button("Devolver (simular)","return-dept",'data-id="'+escapeHtml(d.id)+'"')+button("Marcar pronta p/ Júpiter (simular)","ready-dept",'data-id="'+escapeHtml(d.id)+'"',"primary")+'</div>')+
 '</div><aside class="wf-sidecol">'+card("Grade consolidada — amostra",miniGrade(s.disciplines))+card("Mapa de concentração",heatmap(s.disciplines))+'</aside></div>';
}
export function renderGradeFlowPreview(view,s){
 const state=s||makeGradeFlowState();
 const titles={"fluxo-grade":"Painel da Secretaria Departamental","fluxo-grade-docente":"Preenchimento pelo Docente",
 "fluxo-grade-revisao":"Conferência e Ratificação","fluxo-grade-consolidacao":"Consolidação da Grade Horária"};
 const section=view==="fluxo-grade-docente"?docente(state):view==="fluxo-grade-revisao"?review(state):view==="fluxo-grade-consolidacao"?consolidacao(state):secretaria(state);
 return '<div class="wf-page">'+header(view,titles[view]||titles["fluxo-grade"])+section+'<div class="wf-footer">Laboratório de UX · Dados, permissões, status, responsáveis e prazos fictícios · Sem operações reais</div></div>';
}
// Manipulação apenas do objeto em memória; recarregar a página descarta as mudanças.
export function runGradeFlowAction(s,action,id,form){
 if(!s||!action)return {message:"Ação demonstrativa indisponível."};
 const selectMap={"select-course":"selected","select-review":"review","select-dept":"department"};
 if(selectMap[action]){
  const valid=action==="select-dept"?s.departments.some(x=>x.id===id):Boolean(find(s,id));
  if(!valid)return {message:"Registro ilustrativo não encontrado."};
  s[selectMap[action]]=id;return {refresh:true};
 }
 if(action==="group"){
  if(!["teoricas","praticas"].includes(id))return {};
  s.group=id;return {refresh:true};
 }
 const d=find(s,id);
 if(["save-draft","submit-teacher"].includes(action)){
  if(!d||!form||form.id!=="wf-docente-form"||form.dataset.courseId!==d.id)return {message:"Selecione uma disciplina para simular."};
  const data=new FormData(form);
  const oferta=String(data.get("oferta")||"sim"),dia=String(data.get("dia")||""),
       inicio=String(data.get("inicio")||""),fim=String(data.get("fim")||""),
       docente=String(data.get("docente")||"").trim(),sala=String(data.get("sala")||"").trim(),
       vagas=Number(data.get("vagas")),vagasLivres=Number(data.get("vagasLivres")),vagasIntercambio=Number(data.get("vagasIntercambio")),comentario=String(data.get("comentario")||"").trim();
  if(![vagas,vagasLivres,vagasIntercambio].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2000))return {message:"Informe quantidades válidas de vagas (0 a 2000 em cada categoria).",invalidFields:["vagas","vagasLivres","vagasIntercambio"]};
  if(oferta==="sim"&&(!dia||!inicio||!fim||fim<=inicio||!docente))return {message:"Preencha docente, dia e horário válido antes de concluir a simulação.",invalidFields:[!dia&&"dia",!inicio&&"inicio",(!fim||fim<=inicio)&&"fim",!docente&&"docente"].filter(Boolean)};
  Object.assign(d,{oferta,dia,inicio,fim,docente,sala,vagas,vagasLivres,vagasIntercambio,comentario});
  d.estado=action==="save-draft"?"rascunho":"enviado";
  if(action==="submit-teacher")s.review=d.id;
  return {refresh:true,message:action==="save-draft"?"Rascunho apenas nesta sessão de demonstração — sem gravação.":"Encaminhamento simulado em memória — nenhuma secretaria foi notificada."};
 }
 if(!d&&["request-changes","mark-reviewed"].includes(action))return {message:"Disciplina não encontrada."};
 if(action==="request-changes"){d.estado="ajustes";return {refresh:true,message:"Pedido de ajustes simulado. Nenhuma mensagem foi enviada."};}
 if(action==="mark-reviewed"){
  if(d.oferta==="sim"&&(!d.docente||!d.dia||!d.inicio||!d.fim))return {message:"Esta ficha ilustrativa ainda está incompleta."};
  d.estado="conferida";return {refresh:true,message:"Conferência demonstrativa concluída, sem ratificação institucional."};
 }
 const dep=s.departments.find(x=>x.id===id);
 if(!dep)return {message:"Departamento ilustrativo não encontrado."};
 if(action==="return-dept"){dep.estado="pendencias";return {refresh:true,message:"Devolução simulada em memória; nenhum departamento foi notificado."};}
 if(action==="ready-dept"){dep.estado="pronta";return {refresh:true,message:"Marcado como pronto apenas no protótipo. Nada foi lançado no Júpiter."};}
 return {message:"Ação não implementada no protótipo."};
}