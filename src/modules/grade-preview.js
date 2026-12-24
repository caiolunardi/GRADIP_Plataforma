import {etiquetaVinculo} from '../ui/vinculo.js';
import { grade2027 } from "../../shared/grade-horaria/planilha-2027-1.js";
import { esc } from "../ui/escape.js";
import { renderToggleGroup } from "../ui/toggle-group.js";
import { renderEmptyState } from "../ui/empty-state.js";
// V1.7: prévia pública da Grade Horária; a grade publicada vem de grade-publicada.js.
// Campos inspirados no contrato de Codigo.gs do Apps Script legado.
const D=(codigo,nome,tipo,semestre,dia,inicio,fim,sala,aba,docentes,creditos=4)=>({codigo,nome,tipo,semestre,dia,inicio,fim,sala,aba,docentes,creditos});
const gradesPrevia={
 "2027/1":grade2027,
 "2026/2":[
 D("PSA-DEMO-21","Introdução à Pesquisa","Obrigatória",2,"Segunda","08:00","10:00","Sala ilustrativa 09","PSA","Docente Exemplo A"),
 D("PSC-DEMO-22","Cognição e Linguagem","Obrigatória",2,"Segunda","10:00","12:00","Sala ilustrativa 05","PSC","Docente Exemplo B"),
 D("PSE-DEMO-23","Didática e Aprendizagem","Eletiva",2,"Terça","14:00","16:00","Sala ilustrativa 02","PSE","Docente Exemplo C"),
 D("PST-DEMO-24","Práticas de Observação","Livre",2,"Quarta","08:00","10:00","Sala ilustrativa 11","PST","Docente Exemplo D"),
 D("EXT-DEMO-25","Estatística Aplicada","Obrigatória",2,"Quinta","13:30","15:30","Sala ilustrativa 07","Outras Unidades","Docente Exemplo E"),
 D("PSA-DEMO-26","Processos Grupais","Obrigatória",2,"Sexta","10:00","12:00","Sala ilustrativa 10","PSA","Docente Exemplo F"),
 D("PSA-DEMO-42","Avaliação Psicológica","Obrigatória",4,"Segunda","14:00","16:00","Sala ilustrativa 05","PSA","Docente Exemplo G"),
 D("PSC-DEMO-43","Aprendizagem e Memória","Eletiva",4,"Terça","09:00","11:00","Sala ilustrativa 01","PSC","Docente Exemplo H"),
 D("PSE-DEMO-44","Laboratório de Educação","Livre",4,"Quarta","13:30","15:30","Sala ilustrativa 12","PSE","Docente Exemplo I"),
 D("PST-DEMO-61","Políticas Públicas","Obrigatória",6,"Quinta","08:00","10:00","Sala ilustrativa 06","PST","Docente Exemplo J"),
 D("PSA-DEMO-81","Pesquisa Aplicada","Obrigatória",8,"Terça","13:30","15:30","Sala ilustrativa 03","PSA","Docente Exemplo K"),
 D("PSE-DEMO-10","Seminário de Conclusão","Eletiva",10,"Sexta","14:00","16:00","Sala ilustrativa 04","PSE","Docente Exemplo L")
 ]
};
const DIAS=["Segunda","Terça","Quarta","Quinta","Sexta"];
const TIPOS=["Obrigatória","Eletiva","Livre"];
// Com grade publicada (GH-R15), a página mostra só as publicadas; sem nenhuma, o
// portal conectado avisa que ela não foi publicada (a prévia fica só na demonstração). A mais nova vem primeiro.
let gradesDemo=gradesPrevia,publicadaEm={};
export let gradeReferences=["2027/1","2026/2"];
export function definirGradesPublicadas(grades){
 const tem=Boolean(grades?.length);
 gradesDemo=tem?Object.fromEntries(grades.map(g=>[g.ref,g.aulas])):gradesPrevia;
 publicadaEm=tem?Object.fromEntries(grades.map(g=>[g.ref,g.publicada_em])):{};
 gradeReferences=tem?grades.map(g=>g.ref):["2027/1","2026/2"];
}
export function semestreIdeais(ref){
 const base=String(ref).endsWith("/1")?[1,3,5,7,9]:[2,4,6,8,10];
 return [...new Set([...base,...(gradesDemo[ref]||[]).map(d=>d.semestre)])].sort((a,b)=>a-b);
}
export function gradeDefaults(mobile=false){return {ref:"2027/1",semestre:"1",tipo:"todos",dia:"todos",visual:mobile?"agenda":"semana",heatSlot:null};}
// O último semestre escolhido fica só neste navegador; sem armazenamento, vale o padrão.
const CHAVE_SEMESTRE="gradip-grade-semestre";
export function lerSemestreSalvo(armazem){
 try{const [ref,semestre]=String(armazem?.getItem(CHAVE_SEMESTRE)??"").split("|");return gradesDemo[ref]&&(semestre==="todos"||semestreIdeais(ref).map(String).includes(semestre))?{ref,semestre}:{};}catch{return {};}
}
export function salvarSemestre(armazem,{ref,semestre}){try{armazem?.setItem(CHAVE_SEMESTRE,ref+"|"+semestre);}catch{}}
/** Rola o card sob o ponteiro. Devolve true quando consumiu o rolinho; na ponta, a página rola normalmente. */
export function rolarCard(bloco,delta){
 const max=bloco.scrollHeight-bloco.clientHeight;
 if(max<=1||!delta||(delta<0&&bloco.scrollTop<=0)||(delta>0&&bloco.scrollTop>=max-1))return false;
 bloco.scrollTop+=delta;return true;
}
export function normalizarGradeState(input){
 const v={...gradeDefaults(),...input};
 if(!gradesDemo[v.ref])v.ref=gradeReferences[0];
 const permitidos=semestreIdeais(v.ref).map(String);
 if(v.semestre!=="todos"&&!permitidos.includes(v.semestre))v.semestre=permitidos[0];
 if(v.tipo!=="todos"&&!TIPOS.includes(v.tipo))v.tipo="todos";
 if(v.dia!=="todos"&&!DIAS.includes(v.dia))v.dia="todos";
 if(!["semana","agenda","calor"].includes(v.visual))v.visual="semana";
 return v;
}
export function gradeFiltrada(input){
 const v=normalizarGradeState(input);
 return gradesDemo[v.ref].filter(a=>(v.semestre==="todos"||a.semestre===Number(v.semestre))&&(v.tipo==="todos"||a.tipo===v.tipo)&&(v.dia==="todos"||a.dia===v.dia));
}
const chave=d=>[d.codigo,d.dia,d.inicio].join("|");
export function localizarDisciplina(ref,id){return gradesDemo[ref]?.find(d=>chave(d)===id)||null;}
const minutos=t=>{const [h,m]=t.split(":").map(Number);return h*60+m};
const altura=t=>{const m=minutos(t);return m<=720?(m-480)*0.9:272+(m-810)*0.9};
const ALTURA_TOTAL=altura("18:00");
function distribuir(disciplinas){
 const lista=[...disciplinas].sort((a,b)=>minutos(a.inicio)-minutos(b.inicio)||minutos(a.fim)-minutos(b.fim));
 const grupos=[];let grupo=[],limite=0;
 for(const d of lista){
  if(grupo.length&&minutos(d.inicio)>=limite){grupos.push(grupo);grupo=[];limite=0;}
  grupo.push(d);limite=Math.max(limite,minutos(d.fim));
 }
 if(grupo.length)grupos.push(grupo);
 return grupos.flatMap(g=>{
  const ends=[],mapped=[];
  for(const d of g){
   let lane=ends.findIndex(end=>end<=minutos(d.inicio));
   if(lane<0){lane=ends.length;ends.push(0);}
   ends[lane]=minutos(d.fim);mapped.push({d,lane});
  }
  return mapped.map(v=>({...v,cols:ends.length}));
 });
}
const tipoCss=t=>t==="Obrigatória"?"obrigatoria":t==="Eletiva"?"eletiva":"livre";
const horas=d=>d.inicio+"–"+d.fim;
const real=d=>d.fonte==="planilha-fornecida";
const pct=n=>(n/ALTURA_TOTAL*100).toFixed(3)+'%';
function aula(d,pos=null){
 const style=pos?' style="top:'+pct(altura(d.inicio))+';height:'+pct(altura(d.fim)-altura(d.inicio))+';left:'+(100*pos.lane/pos.cols).toFixed(3)+'%;width:'+(100/pos.cols).toFixed(3)+'%"':"";
 // P4/axe WCAG 2.5.3: o nome do botão vem dos textos visíveis do cartão.
 return '<button type="button" class="gt-aula gt-'+tipoCss(d.tipo)+'" data-cols="'+(pos?Math.min(pos.cols,3):1)+'" data-action="grade-detail" data-id="'+esc(chave(d))+'"'+style+'><span class="gt-bloco">'+
 '<span class="gt-topo"><span class="gt-hora">'+esc(horas(d))+'</span><span class="gt-tag">'+esc(d.tipo)+'</span></span>'+
 '<strong class="gt-nome">'+esc(d.nome)+'</strong><span class="gt-codigo">'+esc(d.codigo)+'</span><span class="gt-aba">'+esc(d.aba)+'</span></span></button>';
}
function semanal(lista,dias){
 const cheias=["08:00","09:00","10:00","11:00","12:00","13:30","14:30","15:30","16:30","17:30"];
 const meias=["08:30","09:30","10:30","11:30","14:00","15:00","16:00","17:00"];
 const head='<div class="gt-cab gt-cab-horas">Horários</div>'+dias.map(d=>'<div class="gt-cab">'+esc(d)+'-feira</div>').join("");
 const marcas=cheias.map(h=>'<span style="top:'+pct(altura(h))+'">'+h+'</span>').join("");
 const linhas=cheias.map(h=>'<i style="top:'+pct(altura(h))+'"></i>').join("")+meias.map(h=>'<i class="gt-meia" style="top:'+pct(altura(h))+'"></i>').join("");
 const almoco='<div class="gt-almoco" aria-hidden="true" style="top:'+pct(altura("12:00"))+';height:'+pct(altura("13:30")-altura("12:00"))+'">';
 // Com aulas simultâneas (visão "Todos"), o dia alarga e o quadro rola de lado
 // em vez de espremer os blocos até o texto sumir.
 const porDia=dias.map(d=>distribuir(lista.filter(x=>x.dia===d)));
 const faixas=porDia.map(p=>Math.max(1,...p.map(x=>x.cols)));
 const lanes=dias.map((d,i)=>'<div class="gt-coluna" aria-label="Aulas de '+esc(d)+'"><div class="gt-linhas" aria-hidden="true">'+linhas+'</div>'+almoco+'<span>Intervalo</span></div>'+porDia[i].map(p=>aula(p.d,p)).join("")+'</div>').join("");
 return '<div class="gt-quadro-scroll" role="region" tabindex="0" aria-label="Grade semanal; deslize se necessário"><div class="gt-quadro" style="grid-template-columns:84px '+faixas.map(n=>'minmax('+Math.max(170,n*152)+'px,1fr)').join(" ")+';min-width:'+(84+faixas.reduce((t,n)=>t+Math.max(170,n*152),0))+'px">'+head+'<div class="gt-relogio">'+marcas+'</div>'+lanes+'</div></div>';
}
function agenda(lista,dias){
 return '<div class="gt-agenda">'+dias.map(d=>{
 const itens=lista.filter(x=>x.dia===d).sort((a,b)=>minutos(a.inicio)-minutos(b.inicio)||a.nome.localeCompare(b.nome));
 return '<section class="gt-agenda-dia"><header><h3>'+esc(d)+'-feira</h3><span>'+itens.length+' '+(itens.length===1?"aula":"aulas")+'</span></header>'+ (itens.length?itens.map(x=>aula(x)).join(""):'<p class="gt-sem-aula">Nenhuma disciplina neste dia.</p>')+'</section>';
 }).join("")+'</div>';
}

/** Réplica conceitual do mapaSemana() da auditoria 1.11.3: cada célula conta aulas
 * que cruzam o intervalo [hora cheia, hora seguinte). Isso não é detecção de conflito.
 * Usa somente as disciplinas já filtradas pelo usuário na prévia fictícia.
 */
export function calcularMapaCalor(lista, dias=DIAS){
 const horas=Array.from({length:10},(_,i)=>i+8);
 const celulas={},diasTotais=Object.fromEntries(dias.map(d=>[d,0]));
 let max=0,pico=null,celulasAtivas=0;
 for(const dia of dias){
  const aulas=lista.filter(a=>a.dia===dia);
  diasTotais[dia]=aulas.length;
  for(const hora of horas){
   const itens=aulas.filter(a=>minutos(a.inicio)<(hora+1)*60 && minutos(a.fim)>hora*60);
   const key=dia+"|"+hora;
   celulas[key]=itens;
   if(itens.length)celulasAtivas++;
   if(itens.length>max){max=itens.length;pico={dia,hora,quantidade:max};}
  }
 }
 return {horas,dias,celulas,diasTotais,celulasAtivas,max,pico};
}
function mapaCalor(lista,dias,selecionada){
 const m=calcularMapaCalor(lista,dias);
 const table='<div class="gp-mapa-scroll" role="region" tabindex="0" aria-label="Mapa de concentração de disciplinas por dia e hora, role horizontalmente se necessário"><table class="gp-mapa"><caption>Concentração de disciplinas por dia da semana e hora</caption><thead><tr><th scope="col">Horário</th>'+dias.map(d=>'<th scope="col">'+esc(d)+'-feira</th>').join("")+'</tr></thead><tbody>'+m.horas.map(h=>{
  return '<tr><th scope="row">'+String(h).padStart(2,"0")+':00</th>'+dias.map(d=>{
   const key=d+"|"+h,items=m.celulas[key],n=items.length;
   if(!n)return '<td><span class="gp-calor-vazio" aria-label="'+esc(d)+' às '+h+' horas: nenhuma disciplina">·</span></td>';
   const nivel=Math.min(4,Math.max(1,Math.ceil(n/m.max*4)));
   return '<td><button type="button" class="gp-calor-celula gp-calor-n'+nivel+'" data-grade-heat="'+esc(key)+'" aria-pressed="'+(selecionada===key)+'" aria-label="'+esc(d)+' às '+h+' horas: '+n+' '+(n===1?"disciplina":"disciplinas")+'">'+n+'</button></td>';
  }).join("")+'</tr>';
 }).join("")+'</tbody></table></div>';
 const selecionadas=m.celulas[selecionada]||[];
 const detalhe=selecionadas.length?'<section class="gp-calor-detalhe" aria-label="Disciplinas no horário selecionado" id="gp-calor-detalhe"><h4>'+esc(selecionada.split("|")[0])+'-feira, '+String(selecionada.split("|")[1]).padStart(2,"0")+'h · '+selecionadas.length+' '+(selecionadas.length===1?"disciplina":"disciplinas")+'</h4><ul>'+selecionadas.map(d=>'<li><strong>'+esc(d.nome)+'</strong><span>'+esc(d.codigo)+' · '+esc(d.inicio)+'–'+esc(d.fim)+' · '+esc(d.aba)+' · '+esc(d.semestre)+'º semestre ideal</span></li>').join("")+'</ul></section>':"";
 const resumo=m.pico?'<strong>Pico: '+esc(m.pico.dia)+'-feira às '+m.pico.hora+'h</strong> · '+m.max+' '+(m.max===1?"disciplina":"disciplinas")+' simultâneas':"Nenhuma aula neste filtro.";
 const barras='<div class="gp-ocupacao-dias" aria-label="Disciplinas por dia">'+dias.map(d=>{
  const n=m.diasTotais[d];
  const width=Math.round(n/Math.max(1,...Object.values(m.diasTotais))*100);
  return '<div class="gp-ocupacao-dia"><span>'+esc(d)+'</span><div class="gp-ocupacao-trilho" aria-hidden="true"><span style="width:'+width+'%"></span></div><strong>'+n+'</strong></div>';
 }).join("")+'</div>';
 return '<div class="gp-calor"><div class="gp-calor-cabecalho"><div><h3>Concentração de aulas por dia e horário</h3><p>Quantidade de disciplinas que ocupam cada hora. Quanto mais intenso o azul, maior a concentração. Clique numa célula para ver as aulas.</p></div><span class="gp-calor-pico">'+resumo+'</span></div>'+
 '<div class="gp-calor-layout"><div>'+table+'<p class="gp-calor-ajuda">Cada número representa disciplinas simultâneas naquele intervalo, não um conflito confirmado de grade.</p></div><aside class="gp-calor-aside"><h4>Disciplinas por dia</h4><p>Contagem de disciplinas no filtro atual.</p>'+barras+'</aside></div>'+detalhe+'</div>';
}

const opcao=(value,label,selected)=>'<option value="'+esc(value)+'"'+(String(value)===selected?" selected":"")+'>'+esc(label)+'</option>';
export function renderGradePreview(state){
 const v=normalizarGradeState(state.grade);
 const lista=gradeFiltrada(v);
 const dias=v.dia==="todos"?DIAS:[v.dia];
 const publicada=publicadaEm[v.ref],snapshot=v.ref==="2027/1",servidor=state.audience==="servidor";
 const refOptions=gradeReferences.map(r=>opcao(r,publicadaEm[r]||r==="2027/1"?r:"2026/2 · fictício",v.ref)).join("");
 const grupo=(rotulo,html)=>'<div class="gt-grupo"><span class="gt-rotulo" aria-hidden="true">'+rotulo+'</span>'+html+'</div>';
 const semestres=renderToggleGroup([...semestreIdeais(v.ref).map(s=>({id:String(s),label:s+"º"})),{id:"todos",label:"Todos"}],v.semestre,{className:"gt-seg gt-semestres",dataAttribute:"data-grade-semester",label:"Escolher semestre ideal"});
 const diasBotoes=renderToggleGroup([...DIAS.map(d=>({id:d,label:d.slice(0,3)})),{id:"todos",label:"Todos"}],v.dia,{className:"gt-seg",dataAttribute:"data-grade-day",label:"Filtrar dia da semana"});
 const modos=renderToggleGroup([{id:"semana",label:"Semana"},{id:"agenda",label:"Agenda"},{id:"calor",label:"Mapa de calor"}],v.visual,{className:"gt-seg",dataAttribute:"data-grade-view",label:"Modo de visualização"});
 const legenda=TIPOS.map(t=>'<span class="gt-legenda gt-'+tipoCss(t)+'">'+esc(t)+'</span>').join("");
 const tipoOptions=opcao("todos","Todas as naturezas",v.tipo)+TIPOS.map(t=>opcao(t,t,v.tipo)).join("");
 const n=new Set(lista.map(d=>d.codigo)).size;
 // Portal conectado (tem carga) sem grade publicada: nada da prévia aparece.
 const semGrade=Boolean(state.grade?.carga)&&!publicada;
 const corpo=state.grade?.carga==="carregando"?'<p class="gt-vazio" role="status">Carregando a grade…</p>':state.grade?.carga==="erro"?'<div class="gt-vazio" role="alert"><p>Não foi possível carregar a grade. Confira sua conexão.</p><button type="button" class="btn" data-action="grade-recarregar">Tentar novamente</button></div>':semGrade?'<div class="gt-vazio" role="status"><p><strong>A grade horária ainda não foi publicada.</strong></p><p>Quando o Serviço de Graduação publicar a grade do semestre, ela aparece aqui.</p></div>':!lista.length?'<div class="gt-vazio">'+renderEmptyState("no-results","Não há disciplinas para esses filtros.")+'</div>':v.visual==="agenda"?agenda(lista,dias):v.visual==="calor"?'<div class="gt-calor">'+mapaCalor(lista,dias,v.heatSlot)+'</div>':semanal(lista,dias);
 return '<section class="gt-tela" aria-label="Grade horária" data-visual="'+esc(v.visual)+'">'+
 '<header class="gt-barra"><a class="gt-voltar" data-grade-voltar href="'+(servidor?"#/servidor/grade-horaria":"#/aluno/painel-solicitacoes")+'"><span aria-hidden="true">←</span>Voltar<b> ao portal</b></a>'+
 '<div class="gt-titulo"><h1>Grade horária</h1>'+(semGrade?'':'<select data-grade-filter="ref" aria-label="Semestre de referência">'+refOptions+'</select>')+'</div>'+
 (semGrade?'':'<div class="gt-controles">'+grupo("Semestre",semestres)+grupo("Dia",diasBotoes)+modos+'</div>')+'</header>'+
 '<div class="gt-corpo">'+corpo+'</div>'+
 (semGrade?'':'<footer class="gt-rodape"><span class="gt-legendas">'+legenda+'</span><select data-grade-filter="tipo" aria-label="Natureza da disciplina">'+tipoOptions+'</select><span><strong>'+n+' '+(n===1?"disciplina":"disciplinas")+'</strong></span><span class="gt-dica">Clique numa disciplina para ver docente, sala e créditos</span><span class="gt-aviso">'+(publicada?"Publicada pelo Serviço de Graduação em "+new Date(publicada).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})+". Só disciplinas teóricas; horários podem mudar.":snapshot?"Prévia da planilha 2027/1, não oficial. Horários e ofertas podem mudar.":"Cenário fictício")+'</span></footer>')+'</section>';
}
export function renderGradeModal(modal){
 const d=localizarDisciplina(modal.gradeRef,modal.id);
 if(!d)return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-label="Disciplina não encontrada"><header><h2>Disciplina não encontrada</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar">×</button></header></section></div>';
 const snapshot=real(d),publicada=d.fonte==="publicada";
 const status=publicada?"Publicada pela Graduação":snapshot?"Prévia da planilha · Não oficial":"Cenário fictício";
 const dados=[["Código",d.codigo,"code"],["Semestre ideal",d.semestre+"º","semester"],["Créditos-aula",d.creditos,"credits"],["Departamento / unidade",d.aba,"dept"],["Docente(s)",d.docentes||(publicada?"A definir":"Não informado na planilha"),"teachers"],["Sala",d.sala||(publicada?"A definir":"Não informada na planilha"),"room"]];
 const campos=dados.map(([titulo,valor,key])=>'<div class="gp-ficha-item gp-ficha-'+key+'"><dt>'+(key==='teachers'?etiquetaVinculo('DOCENTE'):esc(titulo))+'</dt><dd>'+esc(valor)+'</dd></div>').join("");
 return '<div class="modal-backdrop gp-modal-backdrop" data-dismiss="modal"><section class="modal-dialog gp-detalhe-modal gp-'+tipoCss(d.tipo)+'" role="dialog" aria-modal="true" aria-labelledby="grade-modal-title">'+
 '<header class="gp-modal-header"><div><small>GRADIP · FICHA ACADÊMICA · '+esc(modal.gradeRef)+'</small><h2 id="grade-modal-title">'+esc(d.nome)+'</h2><p class="gp-modal-subtitle">'+esc(d.codigo)+' · '+esc(d.aba)+'</p></div><button type="button" class="icon-btn gp-modal-close" data-action="close-modal" aria-label="Fechar ficha">×</button></header>'+
 '<div class="modal-body gp-modal-body"><div class="gp-detalhe-hero"><div class="gp-hero-selos"><span class="gp-detalhe-badge"><span class="gp-detalhe-ponto" aria-hidden="true"></span>'+esc(d.tipo)+'</span><span class="gp-fonte-selo">'+esc(status)+'</span></div><div class="gp-horario-main"><span>Horário da aula</span><strong>'+esc(horas(d))+'</strong><small>'+esc(d.dia)+'-feira</small></div></div>'+
 '<dl class="gp-ficha-grid">'+campos+'</dl><p class="gp-ficha-nota">'+(publicada?"Horários podem mudar até a matrícula. Na dúvida, consulte o Serviço de Graduação.":snapshot?"Campos acadêmicos selecionados do arquivo fornecido para esta prévia. Não é publicação institucional e os dados podem mudar. Ausências não foram preenchidas artificialmente.":"Todos os dados deste cenário são ilustrativos, sem correspondência com ofertas reais.")+'</p></div>'+
 '<footer class="gp-modal-footer"><span>Consulta apenas · sem alterações</span><button type="button" class="btn btn-primary gp-modal-action" data-action="close-modal">Fechar ficha</button></footer></section></div>';
}
