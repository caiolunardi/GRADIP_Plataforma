import {estruturaHost} from '../modules/estrutura.js';
import { modulos, byId, pessoasDemo, processosDemo, disciplinasDemo, perfisDemo, rotaModulo, itemDoMenu, ehTelaChamados1a } from "../modules/catalog.js";
import {SUBSISTEMAS_GRADE} from '../../shared/portal-acessos.mjs';
import { renderAuditPreview } from "../modules/auditoria-preview.js";
import { icon } from "../ui/icons.js";
import { renderGradePreview, renderGradeModal } from "../modules/grade-preview.js";
import { renderGradeFlowPreview } from "../modules/grade-workflow-preview.js";
import { esc } from "../ui/escape.js";
import {codigoVinculo,etiquetaVinculo} from '../ui/vinculo.js';
import { renderTabs } from "../ui/tabs.js";
import { renderDemoField } from "../ui/fields.js";
import { renderTable } from "../ui/table.js";
import { renderEmptyState } from "../ui/empty-state.js";
import { sourceLabel } from "../ui/source-label.js";
import { pageKindFor } from "../ui/page-kind.js";
import { trtAtivo, trtHost } from '../modules/trancamento-total.js';
import { habHost } from '../modules/abertura-habilitacoes.js';
import { excHost } from '../modules/exclusao-disciplinas.js';
import { mixHost, renderMixEstatico } from '../modules/intercambio.js';
import { ghHost, PAPEL_DA_ROTA } from '../modules/grade-horaria.js';
import {colacaoHost} from '../modules/colacao.js';
import {diplomasHost} from '../modules/diplomas.js';
import { trpHost } from '../modules/trancamento-parcial.js';
import {buspHost} from '../modules/busp.js';
import {meusPedidosHost} from '../modules/meus-pedidos.js';
import {documentosHost} from '../modules/anexos.js';
import {formulariosHost} from '../modules/formularios.js';
import {setoresHost} from '../modules/setores.js';
import {regrasHost} from '../modules/regras-curriculares.js';
import {contagemHost} from '../modules/contagem-creditos.js';
import {pessoasAtivo,pessoasHost,podeAbrirEquipe} from '../modules/pessoas.js';
import {identificacaoHost} from '../modules/identificacao.js';
import {centralHost} from '../modules/central-notificacoes.js';
import {VIEW_PEDIDOS,tiposDePedido,ehTipoDePedido,itemAtivoAluno,tituloDoSub,SUBTITULO_DO_SUB} from '../modules/aluno-pedidos.js';
import {chamadoHost,ROTA_OUTROS} from '../ui/pedido-chamado.js';
import {chamadosHost} from '../ui/chamado-equipe.js';
import {renderAtendimento} from '../modules/atendimento.js';
import {contaHost} from '../ui/account.js';
import {cargosHost} from '../modules/cargos.js';
import {servicosDestinosHost} from '../modules/servicos-destinos.js';
export { esc };

const link=rotaModulo;
const button=(label,action="demo",type="secondary",extra="")=>'<button type="button" class="btn btn-'+type+'" data-action="'+action+'" '+extra+'>'+label+'</button>';
const note=(text,kind="info")=>'<div class="notice notice-'+kind+'">'+text+'</div>';
const panel=(title,subtitle,body,actions="")=>'<section class="panel"><header class="panel-head"><div><h2>'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':"")+'</div>'+actions+'</header>'+body+'</section>';
const tag=(status)=>{
 if(codigoVinculo(status))return etiquetaVinculo(status);
 const s=String(status).toLocaleLowerCase("pt-BR");
 const t=s.includes("conclu")||s==="ativo"||s==="ativa"?"ok":s.includes("pendente")||s.includes("aguard")||s.includes("inativo")?"warning":"info";
 return '<span class="state state-'+t+'">'+esc(status)+'</span>';
};
const metrics=(values)=>'<div class="metrics">'+values.map(v=>'<div class="metric"><span>'+esc(v[0])+'</span><strong>'+esc(v[1])+'</strong><small>'+esc(v[2])+'</small></div>').join("")+'</div>';
const table=renderTable;

export function renderNavigation(state,groupName="gradip-servidor-menu"){
 const perfil=perfisDemo[state.audience];
 // Alunos têm poucas entradas, sempre à vista. Nos servidores, cada
 // categoria é um accordion nativo, com a rota atual aberta por padrão.
 // Rotas internas (subsistemas da Grade horária) acendem o item do menu.
 const itemAtual=state.audience==='servidor'?itemDoMenu('servidor',state.view):state.view;
 // Chamados, etapa 1A: as telas de cargo entram em Configurações só com a
 // chave ligada no servidor e para quem tem cargo (state.chamados1a).
 const grupos=(perfil?.menus||[]).map(g=>g.id==='configuracoes'&&state.chamados1a?.telas?.length?{...g,ids:[...g.ids,...state.chamados1a.telas]}:g);
 // Com as filas por pessoa ligadas (etapa 1B), a Central vira o primeiro item.
 const central=state.audience==='servidor'&&state.filas?'<a class="nav-item nav-item-central '+(itemAtual==='central-notificacoes'||state.view==='central-notificacoes'?'active':'')+'" href="'+link('central-notificacoes')+'" '+(state.view==='central-notificacoes'?'aria-current="page"':'')+'><span class="nav-icon">'+icon('inbox',19)+'</span><span>Central de atendimento</span></a>':'';
 return central+grupos.map(group=>{
  const entries=group.ids.map(id=>{
   const item=byId[id];if(!item)return "";
   const active=(state.audience==='aluno'?itemAtivoAluno(state.view):itemAtual)===id;
   return '<a class="nav-item '+(active?"active":"")+'" href="'+link(id)+'" '+(active?'aria-current="page"':"")+'><span class="nav-icon">'+icon(item.icon,19)+'</span><span>'+esc(item.short)+'</span></a>';
  }).join("");
  if(state.audience!=="servidor")
   return group.title?'<div class="nav-group" role="group" aria-label="'+esc(group.title)+'"><p class="nav-group-label">'+esc(group.title)+'</p>'+entries+'</div>':'<div class="nav-group">'+entries+'</div>';
  const current=group.ids.includes(itemAtual);
  return '<details class="nav-section'+(current?' nav-section--active':'')+'" name="'+esc(groupName)+'" data-nav-section="'+esc(group.id)+'"'+(current?' open':'')+'>'+
   '<summary class="nav-section-trigger"><span class="nav-section-symbol">'+icon(group.icon||"layers",19)+'</span>'+
   '<span class="nav-section-label">'+esc(group.title)+'</span>'+
   '<span class="nav-section-total" aria-label="'+group.ids.length+' módulos">'+group.ids.length+'</span>'+
   '<span class="nav-section-chevron">'+icon("chevron-down",16)+'</span></summary>'+
   '<div class="nav-section-items">'+entries+'</div></details>';
 }).join("");
}

// Com as filas por pessoa (etapa 1B), a Central mostra só o que cabe a cada um.
export const subtituloDa=(state,m)=>state.filas&&m.id==='central-notificacoes'?'Os pedidos que estão com você e, para a chefia, os do setor inteiro.':state.sub?SUBTITULO_DO_SUB[state.sub.tela]:m.subtitle;
// A grade final e a contagem de créditos ocupam a janela inteira e trazem o próprio título e a volta ao portal.
export const telaDaGrade=view=>['grade','grade-aluno'].includes(view);
export const telaCheia=view=>telaDaGrade(view)||(view==='contagem-creditos'&&trtAtivo());
// Telas ligadas ao banco: uma lista só para a moldura montada aqui e para a
// troca de tela sem recarregar (main.js).
const TELAS_CONECTADAS=new Set(['trancamento-total','gerenciador-trancamento','abertura-form','gerenciador-habilitacoes','exclusao-form','gerenciador-exclusao','trancamento-parcial','gerenciador-trancamento-parcial','busp-form','gerenciador-busp','painel-financeiro','colacao-form','diplomas','central-notificacoes','grade-horaria','intercambio-form','gerenciador-intercambio','pessoas','pedidos','painel-servidores','formularios','setores','estrutura','regras-curriculares','contagem-creditos','fluxo-grade','fluxo-grade-docente','fluxo-grade-consolidacao','cargos','servicos-destinos','gerenciador-chamados']);
export const telaConectada=view=>trtAtivo()&&TELAS_CONECTADAS.has(view);
export const rodapeCatalogo=()=>trtAtivo()?'GRADIP · Serviço de Graduação · Portal do aluno':'GRADIP · Serviço de Graduação · Prévia · Nenhuma alteração acadêmica';
export function renderShell(state,body){
 const m=byId[state.view]||byId.inicio;
 const perfil=perfisDemo[state.audience];
 const conectado=telaConectada(state.view);
 const catalogoAluno=state.audience==='aluno'&&['pedidos','atendimento','service-preview'].includes(m.type);
 // O aluno não precisa saber se a tela está ligada ao banco: no portal
 // conectado os selos técnicos saem e o rodapé é um só (24/12/2026).
 const semSelos=state.audience==='aluno'&&trtAtivo();
 const side=renderNavigation(state);
 return '<button type="button" class="skip-link" data-action="skip-main">Pular para o conteúdo</button>'+
 '<div class="app-shell" data-design-system="v3" data-page-kind="'+esc(pageKindFor(state.view,byId))+'" data-nav-mode="sidebar"'+(telaCheia(state.view)?' data-tela-cheia':'')+' data-audience="'+esc(state.audience||"escolha")+'">'+
 '<aside class="sidebar" aria-label="Navegação principal"><a href="'+(perfil?link(perfil.inicial):"#/inicio")+'" class="platform-brand"><span class="platform-mark">'+icon("layout-grid",21)+'</span><span><strong>GRADIP</strong><small>Serviço de Graduação</small></span></a><nav class="sidebar-nav">'+side+'</nav>'+(semSelos?'':'<div class="side-foot"><span class="status-dot"></span> '+(conectado?'Serviço conectado<br><small>Cadastros e serviços acadêmicos</small>':catalogoAluno?'Portal do aluno<br><small>Formulários e consultas</small>':'Protótipo visual<br><small>Sem conexão com a produção</small>')+'</div>')+'</aside>'+
 '<div class="app-main"><header class="topbar"><div class="institution">'+
 '<span class="institution-logo"><img class="logo-light" src="/assets/ipusp-azul.svg" alt="Instituto de Psicologia da USP"><img class="logo-dark" src="/assets/ipusp-branco.svg" alt="Instituto de Psicologia da USP"></span>'+
 '<div class="institution-title"><strong>'+(perfil?esc(perfil.titulo):"GRADIP · Plataforma integrada")+'</strong><small>Serviço de Graduação — Instituto de Psicologia</small></div></div>'+
 '<div class="top-actions">'+(semSelos?'':'<span class="chip chip-test">'+esc(conectado?'Serviço conectado':catalogoAluno?'Serviços acadêmicos':sourceLabel(state))+'</span>')+(perfil&&!state.fixedAudience?'<a class="role-switch" href="#/inicio">Trocar visualização beta</a>':"")+''+
 (perfil?'<button type="button" class="btn btn-outline btn-compact portal-menu-button" data-action="open-navigation" aria-haspopup="dialog" aria-label="Abrir menu de navegação">'+icon('menu',18)+'</button>':'')+
 '<button type="button" class="btn btn-outline btn-compact" data-action="open-help" aria-label="Ajuda">'+icon("circle-help",17)+' <span class="hide-small">Ajuda</span></button>'+
 '<span class="usp-brand"><img class="logo-light" src="/assets/usp-preto.svg" alt="Universidade de São Paulo"><img class="logo-dark" src="/assets/usp-branco.svg" alt="Universidade de São Paulo"></span>'+contaHost()+'</div></header>'+
 '<div class="institution-bar" aria-hidden="true"></div>'+
 '<main id="main-content" class="content" tabindex="-1">'+
 '<div class="page-heading"><div><div class="eyebrow">SERVIÇO DE GRADUAÇÃO / '+(state.audience==="aluno"?"ÁREA DO ALUNO":state.audience==="servidor"?"ÁREA DOS SERVIDORES":"LABORATÓRIO VISUAL")+'</div><h1>'+(state.filas&&state.view==='central-notificacoes'?'Central de atendimento':state.audience==='servidor'&&state.view===perfil.inicial?esc(perfil.titulo):esc(tituloDoSub(state.sub)??m.title))+'</h1><p>'+esc(subtituloDa(state,m))+'</p></div>'+(semSelos?'':'<span class="beta-label">'+(conectado?'SERVIÇO CONECTADO':catalogoAluno?'CATÁLOGO DE SERVIÇOS':'PRÉVIA VISUAL')+'</span>')+'</div>'+
 '<div class="content-body">'+body+'</div></main>'+
 '<footer class="footer">'+(semSelos?rodapeCatalogo():conectado?'GRADIP · Serviço de Graduação · Cadastros e serviços acadêmicos':catalogoAluno?rodapeCatalogo():'GRADIP · Laboratório V2.0 · Navegação simulada · Nenhuma alteração acadêmica')+'</footer></div></div>'+
 (state.modal?renderModal(state.modal):"")+
 '<div id="toast" role="status" aria-live="polite" aria-atomic="true" class="toast" data-empty="true"></div>';
}
function modulesGrid(ids){
 return '<div class="module-grid">'+ids.map(id=>{
 const m=byId[id];
 return '<a class="module-tile" href="'+link(id)+'"><span class="tile-icon">'+icon(m.icon,22)+'</span><strong>'+esc(m.short)+'</strong><small>'+esc(m.subtitle)+'</small><span class="go">'+(id==='intercambio-form'?(trtAtivo()?'Abrir formulário / Open form':'Abrir prévia / Open preview'):(telaConectada(id)?'Abrir formulário':'Abrir prévia'))+' '+icon("arrow-right",16)+'</span></a>';
 }).join("")+'</div>';
}
function renderHome(){
 return '<section class="audience-intro"><h2>Qual painel você quer experimentar?</h2><p>Os formulários de alunos e os gerenciadores dos servidores são áreas separadas, como nos aplicativos atuais.</p></section>'+
 '<div class="audience-grid">'+
 '<a class="audience-card" href="'+link(VIEW_PEDIDOS)+'"><span class="audience-icon">'+icon("graduation-cap",30)+'</span><span class="audience-name">Painel do Aluno</span><span>Solicitações acadêmicas e formulários de estudantes.</span><strong>Visualizar como aluno '+icon("arrow-right",18)+'</strong></a>'+
 '<a class="audience-card" href="'+link("painel-servidores")+'"><span class="audience-icon">'+icon("briefcase-business",30)+'</span><span class="audience-name">Painel dos Servidores</span><span>Gerenciadores, pessoas, diplomas, estrutura e grade horária.</span><strong>Visualizar como servidor '+icon("arrow-right",18)+'</strong></a>'+
 '</div>'+note("<strong>Perfis simulados.</strong> A escolha não é login nem controle de acesso. Na versão funcional, as permissões serão conferidas no backend.");
}
function alunoBack(id){return ehTipoDePedido(id)?`<a class="aluno-back" href="${link(VIEW_PEDIDOS)}">${icon('chevron-right',16)}Voltar aos pedidos</a>`:'';}
// Entrada única do aluno (24/12/2026): o que a pessoa já pediu, em cima; os
// formulários para um pedido novo, embaixo. O período de cada um vem do
// catálogo público (catalogo-formularios.js), que distribui os cartões.
// Chamados, etapa 2: aparece quando o catálogo diz que o canal recebe pedidos.
const outrosAssuntos=()=>`<section class="aluno-group" data-outros-assuntos hidden aria-label="Outros assuntos"><ul class="aluno-servicos"><li><a class="aluno-service" href="${ROTA_OUTROS}"><span class="aluno-service-icon">${icon('message-circle-more',21)}</span><span class="aluno-service-main"><strong>Outros assuntos</strong><small>Para o que não tem formulário: escreva para o Serviço de Graduação e acompanhe a resposta aqui.</small></span></a></li></ul></section>`;
function renderPedidos(state){
 const conectado=trtAtivo();
 if(state.sub&&conectado)return chamadoHost();
 const cartao=(t,ordem)=>`<li data-ordem="${ordem}"><a class="aluno-service" data-aluno-servico data-id="${esc(t.id)}" data-href="${link(t.id)}" ${conectado?'role="link" aria-disabled="true"':`href="${link(t.id)}"`}><span class="aluno-service-icon">${icon(byId[t.id].icon,21)}</span><span class="aluno-service-main"><strong>${esc(t.titulo)}${t.tituloEn?` / <span lang="en">${esc(t.tituloEn)}</span>`:''}</strong><small>${esc(t.descricao)}${t.descricaoEn?` <span lang="en">${esc(t.descricaoEn)}</span>`:''}</small></span><span class="aluno-service-prazo"><span class="aluno-service-status">${conectado?'Consultando…':'Prévia'}</span><span data-servico-periodo></span></span></a></li>`;
 const grupo=(id,titulo,tipos)=>`<section class="aluno-group" data-aluno-grupo="${id}" ${titulo?`aria-labelledby="novo-pedido-${id}"`:'aria-label="Formulários"'} ${tipos.length?'':'hidden'}>${titulo?`<h3 id="novo-pedido-${id}">${titulo}</h3>`:''}<ul class="aluno-servicos" data-aluno-lista>${tipos.map(t=>cartao(t,tiposDePedido.indexOf(t))).join('')}</ul></section>`;
 const meus=conectado?meusPedidosHost():'<section class="panel"><h2>Meus pedidos</h2><p>O acompanhamento dos próprios pedidos fica disponível na versão conectada do portal.</p></section>';
 return `<div class="pedidos-pagina" data-pedidos-pagina>${meus}<section class="aluno-portal" data-aluno-portal aria-labelledby="novo-pedido-titulo"><header class="aluno-portal-titulo"><h2 id="novo-pedido-titulo">Novo pedido</h2><p>${conectado?'Escolha o tipo para abrir o formulário. Depois de enviar, o andamento aparece em Meus pedidos e o resultado chega por e-mail.':'Esta é uma prévia dos serviços. Os formulários ainda não recebem pedidos.'}</p></header><p class="aluno-catalogo-status" data-catalogo-status role="status"></p><p data-catalogo-falha hidden><button type="button" class="btn btn-secondary" data-catalogo-atualizar>Tentar novamente</button></p>${grupo('consultando','',tiposDePedido.filter(t=>!t.intercambio))}${grupo('abertos','Disponíveis agora',[])}${conectado?outrosAssuntos():''}${grupo('fechados','Fora do período',[])}${grupo('intercambistas','Intercambistas / <span lang="en">Exchange students</span>',tiposDePedido.filter(t=>t.intercambio))}<p class="aluno-atendimento">Não achou o que precisa? <a href="${link('atendimento-online')}">Fale com o atendimento</a>.</p></section>${conectado?documentosHost():''}</div>`;
}
function renderServicePreview(m){
 return alunoBack(m.id)+note('<strong>Serviço em preparação.</strong> Esta prévia apresenta a organização do serviço e ainda não recebe solicitações.','info')+panel('Como o serviço será organizado','',`<ol class="aluno-preview-steps">${m.previewSteps.map(([title,text])=>`<li><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join('')}</ol>`);
}
const renderField=renderDemoField;
function renderForm(m){
 if(m.id==='trancamento-total'&&trtAtivo())return alunoBack(m.id)+trtHost();
 if(m.id==='abertura-form'&&trtAtivo())return alunoBack(m.id)+habHost();
 if(m.id==='exclusao-form'&&trtAtivo())return alunoBack(m.id)+excHost();
 if(m.id==='colacao-form'&&trtAtivo())return alunoBack(m.id)+colacaoHost();
 if(m.id==='trancamento-parcial'&&trtAtivo())return alunoBack(m.id)+trpHost();
 if(m.id==='intercambio-form')return alunoBack(m.id)+(trtAtivo()?mixHost('aluno'):renderMixEstatico());
 return alunoBack(m.id)+'<div class="form-layout"><div class="form-main">'+
 note("<strong>Formulário demonstrativo.</strong> Campos inspirados no sistema original. Não use para pedidos reais.","warning")+
 '<div class="form-progress" aria-label="Etapas do formulário">'+m.sections.map((s,i)=>'<button type="button" data-action="scroll-section" data-section="sec-'+i+'"><span>'+(i+1)+'</span>'+esc(s.title.replace(/^\d+\.\s*/,""))+'</button>').join("")+'</div>'+
 '<form id="demo-form" novalidate><div id="demo-errors" class="notice notice-warning" role="alert" hidden></div>'+m.sections.map((s,i)=>'<section id="sec-'+i+'" class="panel form-section"><h2>'+esc(s.title)+'</h2>'+
 (s.text?'<p class="section-description">'+esc(s.text)+'</p>':"")+
 (s.fields?'<div class="field-grid">'+s.fields.map((f,j)=>renderField(f,m.id+"-"+i,j)).join("")+'</div>':"")+
 (s.repeatable?'<div class="repeatable-controls" data-repeat-target="'+m.id+'"><div class="repeatable-rows" id="repeat-rows-'+m.id+'"></div>'+button(icon("plus",17)+" Adicionar disciplina","add-discipline","secondary",'data-target="'+m.id+'"')+'</div>':"")+
 '</section>').join("")+
 '<div class="form-footer">'+button("Limpar prévia","reset-form","secondary")+button(icon("check",17)+" Simular envio","demo-submit","primary")+'</div></form></div>'+
 '<aside class="context-sidebar"><div class="panel context-card"><h3>Sobre esta prévia</h3><p>As etapas e os principais campos foram adaptados do formulário existente. O fluxo de validação e o envio verdadeiro continuam exclusivamente no sistema legado.</p><button type="button" class="text-action" data-action="open-help">'+icon("circle-help",16)+' Ajuda contextual</button></div><div class="panel context-card"><h3>Componentes compartilhados</h3><p>Inputs, selects, declaração de ciência, upload ilustrativo, avisos, botões e ajuda usam a mesma folha de estilos em todos os módulos.</p></div></aside></div>';
}
function renderPeople(){
 const rows=pessoasDemo.map(p=>'<tr data-filter-item data-filter-vinculo="'+esc(p.vinculo)+'" data-searchable="'+esc([p.nome,p.usp,p.vinculo,p.email].join(" "))+'"><td><button class="text-action" type="button" data-action="person" data-id="'+esc(p.id)+'">'+esc(p.nome)+'</button><small class="muted-block">'+esc(p.email)+'</small></td><td class="mono">'+esc(p.usp)+'</td><td>'+tag(p.vinculo)+'</td><td>'+esc(p.ingresso)+'</td><td>'+tag(p.situacao)+'</td><td><button class="btn btn-outline btn-compact" type="button" data-action="person" data-id="'+esc(p.id)+'">Ficha de '+esc(p.nome)+'</button></td></tr>').join("");
 return panel("Comunidade IPUSP","Pesquisa unificada de pessoas, alunos, docentes e servidores.",
 '<div class="filter-scope" data-filter-scope>'+
 '<div class="filters"><label class="field"><span>Buscar pessoa</span><input data-filter-text type="search" placeholder="Nome, nº USP ou vínculo..."></label>'+
 '<label class="field"><span>Vínculo</span><select data-filter-facet="vinculo"><option value="">Todos os vínculos</option><option>Aluna</option><option>Docente</option><option>Servidora</option><option>Egresso</option></select></label></div>'+
 '<p class="filter-status" role="status" aria-live="polite" data-filter-count>'+pessoasDemo.length+' de '+pessoasDemo.length+' resultado(s) demonstrativo(s)</p>'+
 table(["Pessoa","Número USP","Vínculo","Ingresso","Situação","Ficha"],rows,"Pessoas da comunidade IPUSP")+
 '<div class="filter-empty" data-filter-empty hidden>'+renderEmptyState("no-results","Nenhuma pessoa fictícia corresponde à pesquisa.")+'</div></div>',
 button(icon("plus",17)+" Nova pessoa","demo","primary"))+
 note("Os registros são inventados para este laboratório. O futuro cadastro central só será implementado na fase do banco relacional.");
}
function renderManager(m,state){
 if(m.id==='gerenciador-trancamento'&&trtAtivo())return trtHost()+identificacaoHost('TRT');
 if(m.id==='gerenciador-habilitacoes'&&trtAtivo())return habHost()+identificacaoHost('HAB');
 if(m.id==='gerenciador-exclusao')return trtAtivo()?excHost()+identificacaoHost('EXC'):'<section class="panel"><h2>Exclusão de disciplinas</h2><p>O gerenciador fica disponível na versão conectada do portal dos servidores.</p></section>';
 if(m.id==='gerenciador-trancamento-parcial')return trtAtivo()?trpHost()+identificacaoHost('TRP'):'<section class="panel"><h2>Trancamento parcial</h2><p>O gerenciador fica disponível na versão conectada do portal dos servidores.</p></section>';
 if(m.id==='gerenciador-busp')return trtAtivo()?buspHost('graduacao'):'<section class="panel"><h2>2ª via do BUSP</h2><p>O gerenciador fica disponível na versão conectada do portal dos servidores.</p></section>';
 if(m.id==='gerenciador-intercambio')return trtAtivo()?mixHost('equipe')+identificacaoHost('MIX'):'<section class="panel"><h2>Matrícula dos intercambistas</h2><p>O gerenciador fica disponível na versão conectada do portal dos servidores.</p></section>';
 if(m.id==='gerenciador-chamados')return trtAtivo()?chamadosHost():'<section class="panel"><h2>Outros assuntos</h2><p>A página fica disponível na versão conectada do portal dos servidores.</p></section>';
 const tabs=[{id:"pendentes",label:"Pendentes"},{id:"concluidos",label:"Concluídos"},{id:"relatorios",label:"Relatórios"}];
 const tab=tabs.some(t=>t.id===state.tab)?state.tab:"pendentes";
 const title=m.id==="gerenciador-habilitacoes"?"Abertura de Habilitação":"Trancamento Total";
 const base=processosDemo.filter(p=>p.tipo===title);
 if(m.id==="gerenciador-trancamento")base.push({protocolo:"DEMO-005",pessoa:"Elisa Modelo",tipo:title,situacao:"Pendente",data:"11/11/2026"});
 if(tab==="relatorios")return renderTabs(tabs,tab,m.id,metrics([["Pendentes","01","Valores fictícios"],["Concluídos","01","Valores fictícios"],["Aguardando","00","Valores fictícios"]])+panel("Resumo da operação","Exemplo de indicadores sem dados de produção.",note("A geração de relatórios permanece no Apps Script legado. Esta tela só avalia a apresentação.")));
 const rows=base.filter(p=>tab==="pendentes"?p.situacao!=="Concluído":p.situacao==="Concluído");
 const content='<div class="filter-scope" data-filter-scope>'+
  '<div class="filters"><label class="field"><span>Buscar pedido fictício</span><input data-filter-text type="search" placeholder="Nome, protocolo ou tipo"></label>'+
  button(icon("refresh-cw",17)+" Atualizar (simulação)","demo","secondary")+'</div>'+
  '<p class="filter-status" role="status" aria-live="polite" data-filter-count>'+rows.length+' de '+rows.length+' resultado(s) demonstrativo(s)</p>'+
  table(["Protocolo","Pessoa","Tipo","Data","Situação","Ações"],rows.map(p=>
   '<tr data-filter-item data-searchable="'+esc([p.pessoa,p.protocolo,p.tipo].join(" "))+'"><td class="mono">'+esc(p.protocolo)+'</td><td>'+esc(p.pessoa)+'</td><td>'+esc(p.tipo)+'</td><td>'+esc(p.data)+'</td><td>'+tag(p.situacao)+'</td><td>'+button("Ver "+esc(p.protocolo),"demo-detail","secondary")+'</td></tr>'
  ).join(""),"Pedidos fictícios — "+tab)+
  '<div class="filter-empty" data-filter-empty hidden>'+renderEmptyState("no-results","Nenhum pedido fictício corresponde à pesquisa.")+'</div></div>';
 return renderTabs(tabs,tab,m.id,panel("Pedidos "+(tab==="pendentes"?"pendentes":"concluídos"),"Atendimento e histórico com operações simuladas.",content)+
  note("Ações administrativas, permissões, notificações e gravações não foram migradas."));
}
function renderDiplomas(state){
 if(trtAtivo())return diplomasHost();
 const tabs=[{id:"dados",label:"1. Dados Pessoais"},{id:"historico",label:"2. Histórico Escolar"},{id:"colacao",label:"3. Colação de Grau"},{id:"emissao",label:"4. Emissão de Diploma"}];
 const tab=tabs.some(t=>t.id===state.tab)?state.tab:"dados";
 const rows=pessoasDemo.filter(p=>["Aluna","Egresso"].includes(p.vinculo)).map(p=>'<tr><td><button type="button" class="text-action" data-action="person" data-id="'+esc(p.id)+'">'+esc(p.nome)+'</button></td><td class="mono">'+esc(p.usp)+'</td><td>'+tag(p.situacao)+'</td><td>'+button("Abrir ficha","person","secondary",'data-id="'+esc(p.id)+'"')+'</td></tr>').join("");
 let detail="";
 if(tab==="dados")detail='<h3>Dados do aluno (demonstração)</h3><div class="field-grid">'+[
 {label:"Nome completo",type:"text"},{label:"Nº USP",type:"text"},{label:"Gênero (concordância)",type:"select",options:["Feminino","Masculino","Outro"]},{label:"E-mail",type:"email"},{label:"Nº RG",type:"text"},{label:"Habilitações",type:"select",options:["Formação de Psicólogo(a)","Bacharelado","Licenciatura"]}
 ].map((f,i)=>renderField(f,"diplomas",i)).join("")+'</div>';
 if(tab==="historico")detail='<h3>Histórico Escolar — Análises Registradas</h3>'+note("Prévia do espaço de análises. Nenhum histórico real é consultado.")+button("Ver última análise","demo","secondary");
 if(tab==="colacao")detail='<h3>Colação de Grau</h3>'+note("Prévia das ações de envio de e-mail e emissão de certificados. Nada é enviado.")+button("Simular emissão de certificado","demo","secondary");
 if(tab==="emissao")detail='<h3>Emissão de Diploma</h3>'+note("Prévia do fluxo de emissão documental. Nenhum documento é produzido.")+button("Simular emissão","demo","secondary");
 return panel("Selecione a colação de grau","Gerenciador de emissão com navegação por etapas.",'<div class="filters"><label class="field"><span>Colação de Grau</span><select><option>Colação fictícia — 2026/2</option></select></label>'+button(icon("plus",17)+" Adicionar colação","demo","secondary")+'</div>')+
 panel("Alunos","Lista de alunos de exemplo.",table(["Aluno","Número USP","Situação","Ficha"],rows,"Alunos da colação demonstrativa"),button(icon("plus",17)+" Adicionar aluno","demo","primary"))+
 renderTabs(tabs,tab,"diplomas",panel("Etapa do processo","Conteúdo demonstrativo da etapa selecionada.",detail))+
 note("O sistema atual ainda possui lógica complexa de documentos, anexos, análise de histórico e permissões. Só a organização visual foi adaptada.");
}
function renderCurriculum(state){
 const tabs=[{id:"disciplinas",label:"Disciplinas"},{id:"curriculos",label:"Currículos"},{id:"importacoes",label:"Importações"},{id:"preparacao",label:"Preparação da Grade"},{id:"auditoria",label:"Auditoria da grade"}];
 const tab=tabs.some(t=>t.id===state.tab)?state.tab:"disciplinas";
 let body="";
 if(tab==="disciplinas"){
  const rows=disciplinasDemo.map(d=>'<tr data-filter-item data-filter-natureza="'+esc(d.natureza)+'" data-searchable="'+esc(d.codigo+" "+d.nome)+'"><td class="mono">'+esc(d.codigo)+'</td><td>'+esc(d.nome)+'</td><td>'+esc(d.periodo)+'</td><td>'+esc(d.creditos)+'</td><td>'+tag(d.natureza)+'</td></tr>').join("");
  body='<div class="filter-scope" data-filter-scope>'+
   '<div class="filters"><label class="field"><span>Buscar por código ou nome</span><input data-filter-text type="search" placeholder="Código ou disciplina..."></label>'+
   '<label class="field"><span>Obrigatoriedade</span><select data-filter-facet="natureza"><option value="">Todas as naturezas</option><option value="Obrigatória">Obrigatória</option><option value="Optativa">Optativa</option></select></label></div>'+
   '<p class="filter-hint">A amostra não identifica a habilitação de cada disciplina. Por isso, não há filtro de habilitação nesta prévia.</p>'+
   '<p class="filter-status" data-filter-count role="status" aria-live="polite">'+disciplinasDemo.length+' de '+disciplinasDemo.length+' resultado(s) demonstrativo(s)</p>'+
   table(["Código","Disciplina","Período ideal","Créditos-aula","Natureza"],rows,"Disciplinas fictícias da estrutura")+
   '<div class="filter-empty" data-filter-empty hidden>'+renderEmptyState("no-results","Nenhuma disciplina corresponde aos filtros.")+'</div></div>';
 }
 if(tab==="curriculos")body=note("A amostra não contém currículos históricos ou vínculos de habilitação. A consulta real será integrada em fase funcional posterior.");
 if(tab==="importacoes")body=note("Prévia da área de importação. Leitores CSV/PDF, parser e validações permanecem no Apps Script.")+button("Selecionar arquivo fictício","demo","secondary");
 if(tab==="preparacao")body='<div class="stepper"><span>1. Estrutura curricular</span><span>2. Disciplinas para outros cursos</span><span>3. Lista para a grade horária</span><span>4. Prévia da grade horária</span></div>'+note("A preparação e as auditorias não são executadas neste protótipo.")+button("Prévia da Grade Horária","navigate","secondary",'data-target-view="grade"');
 if(tab==="auditoria")body=note("A auditoria da grade poderá continuar como rotina assíncrona no Apps Script. Esta tela é apenas visual.")+button("Simular auditoria","demo","secondary");
 return renderTabs(tabs,tab,"estrutura",panel("Consulta e preparação curricular","Consultas e etapas compartilhando o mesmo layout da plataforma.",body));
}
function renderGrade(state){return renderGradePreview(state);}
// Grade horária (10/12/2026): uma entrada no menu e um card por subsistema.
// Cada pessoa vê só os cards que tem liberados; o administrador vê os quatro
// e usa o "ver como" dentro de Docentes e de Departamento.
const CARDS_GRADE={
 'fluxo-grade-docente':['Docentes','Participação como ministrante, ficha das optativas, horário e vagas.','book-user'],
 'fluxo-grade':['Departamento','Conferência das teóricas do departamento e encaminhamento ao Serviço de Graduação.','building-2'],
 'fluxo-grade-consolidacao':['Serviço de Graduação','Preparação e liberação da grade, prazos, correções e consolidação.','layers-3'],
 'grade':['Alunos','A grade horária final, como os alunos a veem.','calendar-days'],
};
function voltarGrade(){return `<a class="aluno-back" href="${link('grade-horaria')}">${icon('chevron-right',16)}Voltar à Grade horária</a>`;}
export function cardsDaGrade(acesso,conectado){return SUBSISTEMAS_GRADE.filter(id=>!conectado||podeAbrirEquipe(acesso,id));}
function renderGradeHub(state){
 const conectado=pessoasAtivo()&&Boolean(state.equipeAcesso?.confirmada),ids=cardsDaGrade(state.equipeAcesso,conectado);
 const mestre=Boolean(state.equipeAcesso?.mestre);
 const cards=ids.map(id=>{const [t,d,ic]=CARDS_GRADE[id];return '<a class="module-tile" href="'+link(id)+'" data-grade-card="'+esc(id)+'"><span class="tile-icon">'+icon(ic,22)+'</span><strong>'+esc(t)+'</strong><small>'+esc(d)+'</small><span class="go">Abrir '+icon('arrow-right',16)+'</span></a>';}).join('');
 return panel('Escolha a etapa','Do preparo à grade final.'+(mestre?' Em Docentes e em Departamento, use o “ver como” para seguir o fluxo no lugar de uma pessoa.':''),
  ids.length?'<div class="module-grid" data-grade-hub>'+cards+'</div>':note('Nenhuma etapa da grade horária foi liberada para o seu perfil. Procure o Serviço de Graduação.'));
}
function renderServers(){
 const ids=["pessoas","gerenciador-habilitacoes","gerenciador-trancamento","diplomas","estrutura","grade","auditoria"];
 const cards=ids.map(id=>{
  const m=byId[id];
  return '<a class="module-tile" data-filter-item data-searchable="'+esc([m.title,m.short,m.subtitle].join(" "))+'" href="'+link(id)+'"><span class="tile-icon">'+icon(m.icon,22)+'</span><strong>'+esc(m.short)+'</strong><small>'+esc(m.subtitle)+'</small><span class="go">Explorar '+icon("arrow-right",16)+'</span></a>';
 }).join("");
 return panel("Sistemas do Serviço de Graduação","Portal de gerenciadores com navegação centralizada.",
  '<div class="filter-scope" data-filter-scope>'+
  '<div class="filters"><label class="field"><span>Buscar sistema</span><input data-filter-text type="search" placeholder="Nome ou atividade do gerenciador"></label></div>'+
  '<p class="filter-status" role="status" aria-live="polite" data-filter-count>'+ids.length+' de '+ids.length+' resultado(s) demonstrativo(s)</p>'+
  '<div class="module-grid">'+cards+'</div>'+
  '<div class="filter-empty" data-filter-empty hidden>'+renderEmptyState("no-results","Nenhum sistema corresponde à pesquisa.")+'</div></div>')+
  panel("Configurações","Seções que hoje fazem parte do Painel dos Servidores.",
  '<div class="action-grid">'+["Formulários","Regras Curriculares"].map(v=>button(esc(v),"demo","secondary")).join("")+'<a class="btn btn-primary" href="'+link("auditoria")+'">Central de Auditoria</a></div>')+
  panel("Visão de futuro · Elaboração colaborativa da Grade Horária",
  "Quatro telas conceituais para demonstrar como docentes, secretarias e Graduação poderiam compartilhar o mesmo processo. Nenhuma operação real.",
  modulesGrid(["fluxo-grade-docente","fluxo-grade","fluxo-grade-consolidacao"]));
}
export function renderPage(state){
 if(pessoasAtivo()&&state.audience==='servidor'){
  if(state.view==='painel-servidores'||!state.equipeAcesso?.confirmada)return pessoasHost('portal');
  // Telas de cargo: o acesso vem do cargo, não da matriz de menus.
  if(ehTelaChamados1a(state.view)){
   const c=state.chamados1a;
   if(c?.telas?.includes(state.view))return state.view==='cargos'?cargosHost():servicosDestinosHost();
   if(!c||c.estado==='NAO_VERIFICADO')return '<p role="status">Conferindo o seu cargo…</p>';
   return '<section class="panel"><h2>'+(c.estado==='ERRO'?'Não foi possível conferir o seu cargo':'Acesso não liberado')+'</h2><p>'+(c.estado==='ERRO'?'Confira sua conexão e recarregue a página.':state.view==='cargos'?'Esta tela é só da administração do portal.':'Esta tela é da chefia de cada setor e de quem a substitui.')+'</p><a class="btn btn-secondary" href="#/servidor/central-notificacoes">Voltar ao início</a></section>';
  }
  if(!podeAbrirEquipe(state.equipeAcesso,state.view))return '<section class="panel"><h2>Acesso não liberado</h2><p>Este serviço não foi concedido ao seu perfil. Procure a administração do GRADIP.</p><a class="btn btn-secondary" href="#/servidor/central-notificacoes">Voltar ao início</a></section>';
 }
 const m=byId[state.view]||byId.inicio;
 switch(m.type){
  case "home":return renderHome();
  case 'notifications':return trtAtivo()?centralHost():'<section class="panel"><h2>Central de notificações</h2><p>A central fica disponível na versão conectada do portal dos servidores.</p></section>';
  case 'pedidos':return renderPedidos(state);
  case 'atendimento':return renderAtendimento();
  case 'regras':return trtAtivo()?regrasHost():'<section class="panel"><h2>Regras curriculares</h2><p>As regras ficam disponíveis na versão conectada do portal dos servidores.</p></section>';
  case 'contagem':return trtAtivo()?contagemHost():renderServicePreview(m);
  case 'forms-config':return trtAtivo()?formulariosHost():'<section class="panel"><h2>Formulários e períodos</h2><p>A configuração fica disponível na versão conectada do portal dos servidores.</p></section>';
  case 'setores':return pessoasAtivo()?setoresHost():'<section class="panel"><h2>Setores</h2><p>O cadastro de setores fica com o administrador, na versão conectada do portal.</p></section>';
  case 'busp':return trtAtivo()?buspHost(m.id==='painel-financeiro'?'financeiro':'graduacao'):'<section class="panel"><h2>'+esc(m.title)+'</h2><p>Disponível na versão conectada do portal dos servidores.</p></section>';
  case "service-preview":return m.id==='busp-form'&&trtAtivo()?alunoBack(m.id)+buspHost('aluno'):renderServicePreview(m);
  case "form":return renderForm(m);
  case "people":return pessoasAtivo()?pessoasHost():renderPeople();
  case "manager":return renderManager(m,state);
  case "diplomas":return renderDiplomas(state);
  case "curriculum":return trtAtivo()?estruturaHost():renderCurriculum(state);
  case "timetable":return (state.audience==='servidor'?voltarGrade():'')+renderGrade(state);
  case "grade-hub":return renderGradeHub(state);
  case "grade-workflow":return voltarGrade()+(trtAtivo()&&PAPEL_DA_ROTA[state.view]?ghHost(PAPEL_DA_ROTA[state.view]):renderGradeFlowPreview(state.view,state.workflow));
  case "audit-preview":return renderAuditPreview(state.audit);
  case "servers":return renderServers();
  default:return note("Módulo não disponível.");
 }
}
export function renderModal(modal){
 if(modal.kind==='navigation')return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog portal-navigation-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><h2 id="modal-title">Menu de navegação</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar menu">'+icon('x',20)+'</button></header><nav class="modal-body" aria-label="Serviços do portal">'+renderNavigation(modal.navigationState,'gradip-servidor-menu-mobile')+'</nav></section></div>';

 if(modal.kind==="grade")return renderGradeModal(modal);
 if(modal.kind==="person") {
  const p=pessoasDemo.find(x=>x.id===modal.id);
   if(!p)return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-label="Pessoa não encontrada"><header><h2>Pessoa não encontrada nesta prévia</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar">×</button></header><div class="modal-body"><p>O registro demonstrativo solicitado não está disponível.</p></div></section></div>';
  return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-label="Ficha de pessoa"><header><div><small>FICHA DEMONSTRATIVA</small><h2>'+esc(p.nome)+'</h2></div><button class="icon-btn" type="button" data-action="close-modal" aria-label="Fechar">'+icon("x",20)+'</button></header><div class="modal-body"><dl class="detail-list"><div><dt>Número USP fictício</dt><dd>'+esc(p.usp)+'</dd></div><div><dt>E-mail fictício</dt><dd>'+esc(p.email)+'</dd></div><div><dt>Vínculo</dt><dd>'+etiquetaVinculo(p.vinculo)+'</dd></div><div><dt>Situação</dt><dd>'+esc(p.situacao)+'</dd></div></dl></div><footer>'+button("Fechar","close-modal","secondary")+'</footer></section></div>';
 }
 const help=modal.kind==="help";
 const textoAjuda=trtAtivo()?(modal.audience==='aluno'?'No Portal do Aluno você envia pedidos ao Serviço de Graduação e acompanha o andamento de cada um.':'No Portal dos Servidores a equipe atende os pedidos dos alunos e cuida dos cadastros da Graduação.'):modal.audience==="aluno"?"Esta é uma prévia do Portal do Aluno. Aqui você encontra os formulários acadêmicos, mas nenhum pedido é enviado.":modal.audience==="servidor"?"Esta é uma prévia do Portal dos Servidores, sem acesso a dados acadêmicos reais.": "Este laboratório permite experimentar os dois portais do Serviço de Graduação.";
 const ajudaOperacao=trtAtivo()&&modal.audience==='aluno'?'<h3>Como envio um pedido?</h3><p>Entre com sua conta Google cadastrada, abra o formulário que estiver no prazo e confira os dados antes de enviar. O comprovante e o resultado chegam por e-mail, e a situação fica em Pedidos.</p>':trtAtivo()?'<h3>Serviços disponíveis</h3><p>'+(pessoasAtivo()?'Em Pessoas, use Nova pessoa ou Abrir ficha para consultar e editar. Salvar ficha grava o cadastro; Salvar acesso configura cada módulo separadamente. ':'')+'As ações dependem das permissões da conta e não alteram o Júpiter.</p>':'<h3>Posso enviar um pedido?</h3><p>Não. Os formulários são apenas prévias, e os botões mostram feedback demonstrativo.</p>';
 const navegacaoAjuda=modal.audience==='aluno'?"Em Pedidos ficam o que você já pediu e os formulários para um pedido novo. Informações acadêmicas traz a grade horária e a contagem de créditos. Em Atendimento online está como falar com a equipe. O menu da conta mostra sua identificação, a aparência e a opção de sair.":modal.audience?"Escolha um módulo no menu lateral ou nos cards do painel. O menu da conta permite consultar sua identificação, alterar a aparência e sair.":"Escolha um dos dois painéis para navegar no ambiente demonstrativo.";
 return '<div class="modal-backdrop" data-dismiss="modal"><section class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><div><small>'+ (help?"CENTRAL DE AJUDA":"DEMONSTRAÇÃO")+'</small><h2 id="modal-title">'+(help?"Ajuda GRADIP":"Prévia sem operação")+'</h2></div><button class="icon-btn" type="button" data-action="close-modal" aria-label="Fechar">'+icon("x",20)+'</button></header><div class="modal-body">'+(help?'<p>'+textoAjuda+'</p><div class="help-items"><h3>Como navegar?</h3><p>'+navegacaoAjuda+'</p>'+ajudaOperacao+(trtAtivo()?'</div>':'<h3>Os dados são reais?</h3><p>Os demais módulos utilizam dados fictícios. Na Grade Horária 2027/1, a prévia usa somente campos acadêmicos selecionados da planilha fornecida, sem conexão com a produção e sem caráter oficial.</p></div>'):'<p>Este botão representa uma ação do sistema original. Esta ação ainda pertence à prévia visual e não executa alteração no banco ou no Google.</p>')+'</div><footer>'+button("Entendi","close-modal","primary")+'</footer></section></div>';
}
