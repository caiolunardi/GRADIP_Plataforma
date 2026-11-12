// V1.7: prévia pública da Grade Horária. Apenas dados sintéticos, sem serviços externos.
// Campos inspirados no contrato de Codigo.gs do Apps Script legado.
const D=(codigo,nome,tipo,semestre,dia,inicio,fim,sala,aba,docentes,creditos=4)=>({codigo,nome,tipo,semestre,dia,inicio,fim,sala,aba,docentes,creditos});
const gradesDemo={
 "2027/1":[
 D("PSA-DEMO-01","Fundamentos de Psicologia","Obrigatória",1,"Segunda","08:00","10:00","Sala ilustrativa 01","PSA","Docente Exemplo A"),
 D("PSC-DEMO-02","Processos Cognitivos","Obrigatória",1,"Segunda","10:00","12:00","Sala ilustrativa 03","PSC","Docente Exemplo B"),
 D("PSE-DEMO-03","Psicologia e Educação","Eletiva",1,"Terça","08:00","10:00","Sala ilustrativa 12","PSE","Docente Exemplo C"),
 D("PST-DEMO-04","Temas Contemporâneos","Livre",1,"Terça","09:00","11:00","Sala ilustrativa 08","PST","Docente Exemplo D"),
 D("PSC-DEMO-05","Pesquisa em Psicologia","Obrigatória",1,"Quarta","13:30","15:30","Sala ilustrativa 05","PSC","Docente Exemplo E"),
 D("PSA-DEMO-06","Desenvolvimento Humano","Obrigatória",1,"Quinta","08:00","10:00","Sala ilustrativa 02","PSA","Docente Exemplo F"),
 D("EXT-DEMO-07","Métodos Quantitativos","Eletiva",1,"Sexta","14:00","16:00","Sala ilustrativa 07","Outras Unidades","Docente Exemplo G"),
 D("PSA-DEMO-31","Teorias da Personalidade","Obrigatória",3,"Segunda","13:30","15:30","Sala ilustrativa 11","PSA","Docente Exemplo H"),
 D("PSC-DEMO-32","Processos de Aprendizagem","Obrigatória",3,"Terça","10:00","12:00","Sala ilustrativa 09","PSC","Docente Exemplo I"),
 D("PSE-DEMO-33","Educação e Sociedade","Eletiva",3,"Quarta","08:00","10:00","Sala ilustrativa 04","PSE","Docente Exemplo J"),
 D("PSA-DEMO-34","Métodos de Pesquisa","Livre",3,"Quinta","14:00","16:00","Sala ilustrativa 03","PSA","Docente Exemplo K"),
 D("PSC-DEMO-51","Psicologia Social","Obrigatória",5,"Segunda","10:00","12:00","Sala ilustrativa 02","PSC","Docente Exemplo L"),
 D("PST-DEMO-52","Projetos em Psicologia","Eletiva",5,"Terça","13:30","15:30","Sala ilustrativa 08","PST","Docente Exemplo M"),
 D("PSE-DEMO-53","Psicologia Institucional","Livre",5,"Sexta","08:00","10:00","Sala ilustrativa 06","PSE","Docente Exemplo N"),
 D("PST-DEMO-71","Seminários Profissionais","Obrigatória",7,"Quarta","14:00","17:00","Sala ilustrativa 06","PST","Docente Exemplo O"),
 D("PSA-DEMO-91","Tópicos Especiais","Livre",9,"Quinta","15:30","17:30","Sala ilustrativa 12","PSA","Docente Exemplo P"),
 D("EXT-DEMO-41","Estudos Interdisciplinares","Eletiva",4,"Sexta","10:00","12:00","Sala ilustrativa 01","Interdepartamentais","Docente Exemplo Q")
 ],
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
export const gradeReferences=["2027/1","2026/2"];
export function semestreIdeais(ref){
 const base=String(ref).endsWith("/1")?[1,3,5,7,9]:[2,4,6,8,10];
 return [...new Set([...base,...(gradesDemo[ref]||[]).map(d=>d.semestre)])].sort((a,b)=>a-b);
}
export function gradeDefaults(mobile=false){return {ref:"2027/1",semestre:"1",tipo:"todos",dia:"todos",visual:mobile?"agenda":"semana",heatSlot:null};}
export function normalizarGradeState(input){
 const v={...gradeDefaults(),...input};
 if(!gradesDemo[v.ref])v.ref="2027/1";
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
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const chave=d=>[d.codigo,d.dia,d.inicio].join("|");
export function localizarDisciplina(ref,id){return gradesDemo[ref]?.find(d=>chave(d)===id)||null;}
const minutos=t=>{const [h,m]=t.split(":").map(Number);return h*60+m};
const altura=t=>{const m=minutos(t);return m<=720?(m-480)*0.9:272+(m-810)*0.9};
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
function aula(d,pos=null){
 const style=pos?' style="top:'+altura(d.inicio).toFixed(1)+'px;height:'+(altura(d.fim)-altura(d.inicio)-3).toFixed(1)+'px;left:'+(100*pos.lane/pos.cols).toFixed(3)+'%;width:'+(100/pos.cols).toFixed(3)+'%"':"";
 return '<button type="button" class="gp-aula gp-'+tipoCss(d.tipo)+'" data-action="grade-detail" data-id="'+esc(chave(d))+'" aria-label="'+esc(d.nome+", "+d.dia+", "+horas(d)+", abrir detalhes")+'"'+style+'><span class="gp-aula-hora">'+esc(horas(d))+'</span><strong>'+esc(d.nome)+'</strong><span class="gp-aula-codigo">'+esc(d.codigo)+'</span><span class="gp-aula-sala">'+esc(d.sala)+'</span></button>';
}
function semanal(lista,dias){
 const head='<div class="gp-cab gp-cab-horas">Horários</div>'+dias.map(d=>'<div class="gp-cab">'+esc(d)+'-feira</div>').join("");
 const marcas=["08:00","09:00","10:00","11:00","12:00","13:30","14:30","15:30","16:30","17:30"].map(h=>'<span style="top:'+altura(h).toFixed(1)+'px">'+h+'</span>').join("");
 const axis='<div class="gp-relogio" style="height:515px">'+marcas+'</div>';
 const lanes=dias.map(d=>'<div class="gp-coluna" style="height:515px" aria-label="Aulas de '+esc(d)+'"><div class="gp-almoco" aria-hidden="true">Intervalo</div>'+distribuir(lista.filter(x=>x.dia===d)).map(p=>aula(p.d,p)).join("")+'</div>').join("");
 return '<div class="gp-quadro-scroll" role="region" tabindex="0" aria-label="Grade semanal; deslize horizontalmente se necessário"><div class="gp-quadro" style="grid-template-columns:76px repeat('+dias.length+',minmax(180px,1fr))">'+head+axis+lanes+'</div></div>';
}
function agenda(lista,dias){
 return '<div class="gp-agenda">'+dias.map(d=>{
 const itens=lista.filter(x=>x.dia===d).sort((a,b)=>minutos(a.inicio)-minutos(b.inicio)||a.nome.localeCompare(b.nome));
 return '<section class="gp-agenda-dia"><header><h3>'+esc(d)+'-feira</h3><span>'+itens.length+' '+(itens.length===1?"aula":"aulas")+'</span></header>'+ (itens.length?itens.map(x=>aula(x)).join(""):'<p class="gp-sem-aula">Nenhuma disciplina neste dia.</p>')+'</section>';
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
 const refOptions=gradeReferences.map(r=>opcao(r,"Cenário "+r+" (fictício)",v.ref)).join("");
 const semesterTabs=[{id:"todos",label:"Todos"},...semestreIdeais(v.ref).map(s=>({id:String(s),label:s+"º"}))].map(t=>'<button type="button" class="gp-semestre-tab" data-grade-semester="'+esc(t.id)+'" aria-pressed="'+(v.semestre===t.id)+'">'+esc(t.label)+'</button>').join("");
 const tipoOptions=opcao("todos","Todas as naturezas",v.tipo)+TIPOS.map(t=>opcao(t,t,v.tipo)).join("");
 const dayButtons=[{id:"todos",label:"Todos"},...DIAS.map(d=>({id:d,label:d.slice(0,3)}))].map(x=>'<button type="button" class="gp-dia-botao" data-grade-day="'+esc(x.id)+'" aria-pressed="'+(v.dia===x.id)+'">'+esc(x.label)+'</button>').join("");
 const legend=TIPOS.map(t=>'<span class="gp-legend-chip gp-'+tipoCss(t)+'">'+esc(t)+'</span>').join("");
 const staff=state.audience==="servidor"?'<section class="gp-futuro"><h3>Planejamento e publicação — próxima etapa</h3><p>Na versão funcional, a Estrutura Curricular fornecerá as disciplinas; as secretarias preencherão os horários; o GRADIP validará conflitos e publicará a grade aprovada. Esta tela ainda é somente de consulta.</p><div class="gp-etapas"><span>Estrutura curricular</span><span>Secretarias</span><span>Auditoria</span><span>Publicação</span></div></section>':"";
 return '<section class="gp-preview" aria-label="Prévia interativa da grade horária" data-visual="'+esc(v.visual)+'">'+
 '<div class="gp-alerta"><strong>Prévia demonstrativa.</strong> Os cursos, códigos, docentes, salas e horários abaixo são fictícios. Nenhuma planilha ou grade real foi consultada.</div>'+
 '<div class="gp-intro"><div><span class="gp-eyebrow">GRADIP / CONSULTA ACADÊMICA</span><h2>Minha grade horária</h2><p>Explore a semana de aulas, selecione um semestre e visualize os detalhes de cada disciplina.</p></div><span class="gp-selo">CENÁRIO FICTÍCIO</span></div>'+
 '<div class="gp-filtros"><label>Semestre de referência<select data-grade-filter="ref">'+refOptions+'</select></label><label>Natureza da disciplina<select data-grade-filter="tipo">'+tipoOptions+'</select></label></div><div class="gp-semestre-grupo"><div class="gp-semestre-titulo"><strong>Semestre ideal</strong><span>Selecione o período do curso ou visualize todos</span></div><div class="gp-semestre-tabs" role="group" aria-label="Escolher semestre ideal">'+semesterTabs+'</div></div>'+
 '<div class="gp-painel-linha"><div class="gp-dias" aria-label="Filtrar dia da semana">'+dayButtons+'</div><div class="gp-visual" role="group" aria-label="Modo de visualização"><button type="button" data-grade-view="semana" aria-pressed="'+(v.visual==="semana")+'">Semana</button><button type="button" data-grade-view="agenda" aria-pressed="'+(v.visual==="agenda")+'">Agenda</button><button type="button" data-grade-view="calor" aria-pressed="'+(v.visual==="calor")+'">Mapa de calor</button></div></div>'+
 '<div class="gp-resumo"><strong>'+lista.length+' '+(lista.length===1?"disciplina":"disciplinas")+'</strong><span>'+(v.semestre==="todos"?"Todos os semestres ideais":esc(v.semestre)+"º semestre ideal")+' · '+esc(v.ref)+' · Dados fictícios</span></div><div class="gp-legenda">'+legend+'</div>'+
 (lista.length?'<div class="gp-semanal">'+semanal(lista,dias)+'</div><div class="gp-agenda-conteudo">'+agenda(lista,dias)+'</div><div class="gp-calor-conteudo">'+mapaCalor(lista,dias,v.heatSlot)+'</div>':'<p class="gp-vazio">Não há disciplinas fictícias para esses filtros.</p>')+
 '<div class="gp-rodape"><span>Toque em uma disciplina para ver código, docente, horário, sala e departamento.</span><span>PDF e acesso à grade real: indisponíveis nesta prévia.</span></div>'+staff+'</section>';
}
export function renderGradeModal(modal){
 const d=localizarDisciplina(modal.gradeRef,modal.id);
 if(!d)return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-label="Disciplina não encontrada"><header><h2>Disciplina não encontrada</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar">×</button></header></section></div>';
 const fields=[["Código",d.codigo],["Natureza",d.tipo],["Semestre ideal",d.semestre+"º"],["Créditos-aula",d.creditos],["Departamento / unidade",d.aba],["Dia",d.dia+"-feira"],["Horário",horas(d)],["Docente(s)",d.docentes],["Sala",d.sala]].map(v=>'<div><dt>'+esc(v[0])+'</dt><dd>'+esc(v[1])+'</dd></div>').join("");
 return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="grade-modal-title"><header><div><small>FICHA DE DISCIPLINA — DADOS FICTÍCIOS</small><h2 id="grade-modal-title">'+esc(d.nome)+'</h2></div><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar">×</button></header><div class="modal-body"><p>Exemplo visual inspirado na ficha da Grade Horária existente.</p><dl class="detail-list gp-detalhe">'+fields+'</dl></div><footer><button type="button" class="btn btn-primary" data-action="close-modal">Fechar</button></footer></section></div>';
}
