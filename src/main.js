import {criarControleEstrutura} from './modules/estrutura.js';
import "./design/legacy-theme.js";
import "./design/legacy-theme.css";
import "./styles.css";
import "./design/estrutura.css";
import "./design/legacy-look.css";
import "./design/grade-preview.css";
import "./design/grade-workflow-preview.css";
import "./design/auditoria-preview.css";
import "./design/sidebar-categorias.css";
import "./design/components-p2.css";
import "./design/pages-p3.css";
// V3 — folhas aditivas, sem mudança dos contratos JS/UI da P1–P3.
import "./design/v3-tokens.css";
import "./design/v3-shell.css";
import "./design/v3-components.css";
import "./design/v3-pages.css";
// P4 — correções de acessibilidade rastreáveis, sem alterar a paleta da V3.
import "./design/a11y-p4.css";
import './design/trancamento-total.css';
import './design/regras-curriculares.css';
import './design/anexos.css';
import './design/colacao-diplomas.css';
import './design/selo-psi.css';
import './design/pessoas.css';
import './design/setores.css';
import './design/cargos.css';
import './design/acompanhamento.css';
import './design/account.css';
import './design/vinculos.css';
import './design/google-login.css';
import './design/aluno-pedidos.css';
import './design/chamados.css';
import './design/formularios.css';
import './design/notificacoes.css';
import {criarControleConta} from './ui/account.js';
import {criarControleNotificacoes} from './modules/notificacoes.js';
import {totalPorModulo,totalTarefas} from './ui/notificacoes.js';
import {criarControleCentral} from './modules/central-notificacoes.js';
import {criarControleFilas} from './modules/filas.js';
import {criarControleAnteriores} from './modules/anteriores.js';
import {criarMovimentos} from './modules/encaminhar.js';
import {filas,verComo,definirVerComo} from './modules/filas-estado.js';
import {servicoDaFila,renderFaixaVerComo} from './ui/filas.js';
import {criarControleConversa} from './modules/chamado-equipe.js';
import {criarRegistro} from './modules/chamado-registrar.js';
import {criarPaginaChamados} from './modules/chamados-pagina.js';
import {pessoasAtivo,criarControlePessoas,podeAbrirEquipe} from './modules/pessoas.js';
import { trtAtivo, criarControleTrt, trtHost } from './modules/trancamento-total.js';
import {criarControleBusp,buspHost} from './modules/busp.js';
import {pedidoDaRota,semPedidoNaRota} from './modules/gerenciador-rota.js';
import {destinoDoPortal} from '../shared/portal-acessos.mjs';
import { criarControleHab, habHost } from './modules/abertura-habilitacoes.js';
import { criarControleExc, excHost } from './modules/exclusao-disciplinas.js';
import { criarControleMix, mixHost } from './modules/intercambio.js';
import { criarControleGh, PAPEL_DA_ROTA } from './modules/grade-horaria.js';
import './design/grade-horaria.css'
import './design/compacto.css';
import './design/filas.css';
import "./design/grade-tela.css";
import {criarControleColacao} from './modules/colacao.js';
import {criarControleDiplomas} from './modules/diplomas.js';
import {criarControleIdentificacao} from './modules/identificacao.js';
import { criarControleTrp, trpHost } from './modules/trancamento-parcial.js';
import {lerMenusDaConta} from './ui/menus-com-chave.js';
import {criarControleMeusPedidos} from './modules/meus-pedidos.js';
import {criarControleChamadoAluno,chaveDaTela} from './modules/chamado-aluno.js';
import {criarControleDocumentos,ligarPreviaLocal} from './modules/anexos.js';
import {criarControleFormularios} from './modules/formularios.js';
import {criarControleSetores} from './modules/setores.js';
import {criarChamados1a} from './modules/chamados-1a.js';
import {criarControleCargos} from './modules/cargos.js';
import {criarControleServicosDestinos} from './modules/servicos-destinos.js';
import {criarControleCatalogo} from './modules/catalogo-formularios.js';
import {criarControleRegras} from './modules/regras-curriculares.js';
import {criarControleContagem} from './modules/contagem-creditos.js';
import { byId, podeVisualizar, rotaModulo, itemDoMenu, ehTelaChamados1a } from "./modules/catalog.js";
import {itemAtivoAluno,tituloDoSub} from './modules/aluno-pedidos.js';
import { resolveRoute } from "./modules/routes.js";
import { definirGradesPublicadas, gradeDefaults, lerSemestreSalvo, rolarCard, salvarSemestre, semestreIdeais } from "./modules/grade-preview.js";
import { criarCargaDaGrade } from "./modules/grade-publicada.js";
import { makeGradeFlowState, runGradeFlowAction, fluxoViews } from "./modules/grade-workflow-preview.js";
import { makeAuditPreviewState, acaoAuditoriaDemo } from "./modules/auditoria-preview.js";
import { renderPage, renderShell, renderModal, renderNavigation, telaCheia, telaDaGrade, telaConectada, rodapeCatalogo, subtituloDa } from "./pages/render.js";
import { captureFocus, restoreFocus, focusPageMain } from "./ui/focus.js";
import { applyRouteLifecycle } from "./ui/route-lifecycle.js";
import { makePreviewUiState } from "./ui/view-state.js";
import { renderSafely, renderFailureMarkup } from "./ui/render-guard.js";
import { createDialogController } from "./ui/dialog.js";
import { nextTabId } from "./ui/tabs.js";
import { instalarFichaModal, avisarTodasAsJanelas } from "./ui/ficha-modal.js";
import { validateDemoForm,clearDemoFieldError,resetDemoFormValidation,showWorkflowFormErrors,clearWorkflowFieldError } from "./ui/fields.js";
import { createToastController } from "./ui/toast.js";
import { createDirtyGuard } from "./ui/dirty-guard.js";
import { applyPageFilters,normalizeQuery } from "./ui/page-filters.js";
import { sourceLabel } from "./ui/source-label.js";
import { chooseGradeVisual } from "./ui/responsive-grade.js";
import { pageKindFor } from "./ui/page-kind.js";
import { focusFormSection, focusAfterRemovingRow } from "./ui/interaction-recovery.js";

const root=document.getElementById("app");
// Desconsiderar a preferência antiga: a navegação global é sempre lateral.
try{localStorage.removeItem('gradip-beta-nav-mode');}catch{}
// Os builds --mode aluno/servidores fixam a experiência ao perfil de destino.
const fixedAudience=import.meta.env.MODE==="aluno"?"aluno":import.meta.env.MODE==="servidores"?"servidor":null;
function armazemLocal(){try{return window.localStorage;}catch{return null;}}
const state=makePreviewUiState({
 fixedAudience,
 grade:{...gradeDefaults(window.matchMedia?.("(max-width: 780px)")?.matches),...lerSemestreSalvo(armazemLocal())},
 workflow:makeGradeFlowState(),audit:makeAuditPreviewState()
});
const dialogController=createDialogController(root,document,()=>closeModal());
const toastController=createToastController(()=>document.getElementById("toast"));
let gradeVisualExplicit=false;
const demoDirty=createDirtyGuard(()=>window.confirm("Você preencheu campos deste formulário. Deseja descartá-los e sair?"));
let trtController=null;
try{if(trtAtivo())trtController=criarControleTrt({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: serviço de trancamento indisponível; configuração não exibida.');}
function mountTrt(){const host=document.querySelector('[data-trt-host]');if(host&&!trtController){host.innerHTML='<p role="alert">Não foi possível abrir o serviço. Tente novamente mais tarde.</p>';return;}const filtro=new URLSearchParams(location.hash.split('?')[1]??'').get('estado');trtController?.montar(host,state.view==='gerenciador-trancamento'?'equipe':'aluno',filtro);}
let habController=null;
try{if(trtAtivo())habController=criarControleHab({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: serviço de abertura de habilitações indisponível.');}
function mountHab(){const host=document.querySelector('[data-hab-host]');if(host&&!habController){host.innerHTML='<p role="alert">Não foi possível abrir o serviço. Tente novamente mais tarde.</p>';return;}const filtro=new URLSearchParams(location.hash.split('?')[1]??'').get('estado');habController?.montar(host,state.view==='gerenciador-habilitacoes'?'equipe':'aluno',filtro);}
let excController=null;
let mixController=null;
let trpController=null;
try{if(trtAtivo())excController=criarControleExc({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: serviço de exclusão de disciplinas indisponível.');}
try{if(trtAtivo())mixController=criarControleMix({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: matrícula dos intercambistas indisponível.');}
try{if(trtAtivo())trpController=criarControleTrp({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: serviço de trancamento parcial indisponível.');}
function mountExc(){const host=document.querySelector('[data-exc-host]');if(host&&!excController){host.innerHTML='<p role="alert">Não foi possível abrir o serviço. Tente novamente mais tarde.</p>';return;}const filtro=new URLSearchParams(location.hash.split('?')[1]??'').get('estado');excController?.montar(host,state.view==='gerenciador-exclusao'?'equipe':'aluno',filtro);}
let ghController=null;
try{if(trtAtivo())ghController=criarControleGh({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: grade horária indisponível.');}
let cargaDaGrade=null;
// Conectado, a página nunca mostra a prévia: só a grade publicada ou o aviso.
if(trtAtivo())state.grade.carga='carregando';
try{if(trtAtivo())cargaDaGrade=criarCargaDaGrade({aoMudar:({carga,grades})=>{
 state.grade.carga=carga;
 // Só agora se sabe quais semestres existem: relê o último escolhido aqui.
 if(grades?.length){definirGradesPublicadas(grades);const ref=grades[0].ref;state.grade={...state.grade,publicada:true,ref,semestre:String(semestreIdeais(ref)[0]),...lerSemestreSalvo(armazemLocal())};}
 if(telaDaGrade(state.view))paintPage();
}});}catch{console.warn('GRADIP: grade publicada indisponível.');}
function mountGradePublicada(){if(telaDaGrade(state.view)&&!['ok','erro'].includes(state.grade.carga))void cargaDaGrade?.carregar();}
function mountGh(){const host=document.querySelector('[data-gh-host]');if(host&&!ghController){host.innerHTML='<p role="alert">Não foi possível abrir a grade horária. Tente novamente mais tarde.</p>';return;}ghController?.montar(host,PAPEL_DA_ROTA[state.view]??'docente');}
function mountMix(){const host=document.querySelector('[data-mix-host]');if(host&&!mixController){host.innerHTML='<p role="alert">Não foi possível abrir a matrícula dos intercambistas. Tente novamente mais tarde.</p>';return;}mixController?.montar(host,state.view==='gerenciador-intercambio'?'equipe':'aluno');}
function mountTrp(){const host=document.querySelector('[data-trp-host]');if(host&&!trpController){host.innerHTML='<p role="alert">Não foi possível abrir o serviço. Tente novamente mais tarde.</p>';return;}const filtro=new URLSearchParams(location.hash.split('?')[1]??'').get('estado');trpController?.montar(host,state.view==='gerenciador-trancamento-parcial'?'equipe':'aluno',filtro);}
let buspController=null;
try{if(trtAtivo())buspController=criarControleBusp({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: 2ª via do BUSP indisponível.');}
function modoBusp(){return state.view==='painel-financeiro'?'financeiro':state.view==='gerenciador-busp'?'graduacao':'aluno';}
function mountBusp(){const host=document.querySelector('[data-busp-host]');if(host&&!buspController){host.innerHTML='<p role="alert">Não foi possível abrir a 2ª via do BUSP. Tente novamente mais tarde.</p>';return;}buspController?.montar(host,modoBusp());}
let colacaoController=null,diplomasController=null,identificacaoController=null,identificacaoDaFila=null;
try{if(trtAtivo()){
 const options={onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()};
 colacaoController=criarControleColacao(options);diplomasController=criarControleDiplomas(options);identificacaoController=criarControleIdentificacao(options);identificacaoDaFila=criarControleIdentificacao(options);
}}catch{console.warn('GRADIP: serviço de colação indisponível.');}
function mountB7(){colacaoController?.montar(document.querySelector('[data-colacao-host]'));diplomasController?.montar(document.querySelector('[data-diplomas-host]'));identificacaoController?.montar(document.querySelector('[data-identificacao-host]'));}
let meusPedidosController=null;
let documentosController=null;
try{if(trtAtivo())meusPedidosController=criarControleMeusPedidos();}catch{console.warn('GRADIP: acompanhamento indisponível.');}
let chamadoAlunoController=null;
try{if(trtAtivo())chamadoAlunoController=criarControleChamadoAluno();}catch{console.warn('GRADIP: outros assuntos indisponíveis.');}
try{if(trtAtivo())documentosController=criarControleDocumentos();}catch{console.warn('GRADIP: documentos indisponíveis.');}
try{ligarPreviaLocal(root,{root});}catch{console.warn('GRADIP: prévia dos anexos indisponível.');}
function mountMeusPedidos(){meusPedidosController?.montar(document.querySelector('[data-meus-pedidos-host]'));documentosController?.montar(document.querySelector('[data-documentos-host]'));chamadoAlunoController?.montar(document.querySelector('[data-chamado-host]'),state.sub??null);}
let formulariosController=null,catalogoController=null;
try{if(trtAtivo()){formulariosController=criarControleFormularios({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});catalogoController=criarControleCatalogo();}}catch{console.warn('GRADIP: configuração de formulários indisponível.');}
let estruturaController=null;
try{if(trtAtivo())estruturaController=criarControleEstrutura({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: estrutura curricular indisponível.');}
function mountEstrutura(){estruturaController?.montar(document.querySelector('[data-estrutura-host]'));}
let regrasController=null,contagemController=null;
try{if(trtAtivo()){regrasController=criarControleRegras({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});contagemController=criarControleContagem();}}catch{console.warn('GRADIP: regras curriculares indisponíveis.');}
function mountRegras(){regrasController?.montar(document.querySelector('[data-regras-host]'));contagemController?.montar(document.querySelector('[data-contagem-host]'));}
function mountFormularios(){formulariosController?.montar(document.querySelector('[data-formularios-host]'));catalogoController?.montar(document.querySelector('[data-aluno-portal]'));}
let setoresController=null;
try{if(pessoasAtivo())setoresController=criarControleSetores({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()});}catch{console.warn('GRADIP: cadastro de setores indisponível.');}
function mountSetores(){setoresController?.montar(document.querySelector('[data-setores-host]'));}
// Chamados, etapa 1A: Cargos e Serviços e destinos. O menu só muda quando o
// servidor diz que a chave está ligada e que a conta tem cargo.
let chamados1a=null,cargosController=null,servicosDestinosController=null;
state.chamados1a={estado:'NAO_VERIFICADO',telas:[]};
try{if(trtAtivo()&&pessoasAtivo()&&fixedAudience!=='aluno'){
 const options={onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear()};
 chamados1a=criarChamados1a({aoMudarFilas:filasMudaram,aoMudar:({estado,telas})=>{
  const antes=state.chamados1a;state.chamados1a={estado,telas};
  if(antes.estado!==estado&&[antes.estado,estado].includes('NAO_VERIFICADO')&&state.audience==='servidor'){mountCentral();if(estado!=='NAO_VERIFICADO')void notificacoesController?.atualizar({forcar:true});}
  if(antes.telas.join()!==telas.join()&&state.audience==='servidor'){const nav=document.querySelector('.sidebar-nav');if(nav){nav.innerHTML=renderNavigation(state);filtrarAcessos();aplicarSelosNav();}}
  if(state.audience==='servidor'&&ehTelaChamados1a(state.view)&&(antes.estado!==estado||antes.telas.join()!==telas.join()))queueMicrotask(()=>{if(estado==='DESLIGADA')navigate();else paintPage();});
 }});
 cargosController=criarControleCargos({...options,aoGravar:operacao=>{if(['ATE.CHEFIA.GRAVAR','ATE.VIRADA.GRAVAR'].includes(operacao))void chamados1a.verificar(state.equipeAcesso,{denovo:true}).then(()=>cargosController.pintar());}});
 servicosDestinosController=criarControleServicosDestinos(options);
}}catch{console.warn('GRADIP: cargos indisponíveis.');}
// A visão de outra pessoa termina antes de a configuração ser lida: em "Ver
// como", o servidor recusa o que não é leitura de pedido.
function mountChamados1a(){pintarVerComo();cargosController?.montar(document.querySelector('[data-cargos-host]'));servicosDestinosController?.montar(document.querySelector('[data-servicos-destinos-host]'));}
let pessoasController=null;
try{if(pessoasAtivo())pessoasController=criarControlePessoas({onDirty:dirty=>dirty?demoDirty.mark():demoDirty.clear(),onAcesso:acesso=>{
 const antes=Boolean(state.equipeAcesso?.confirmada);state.equipeAcesso=acesso;lerMenusDaConta(acesso);conversaController?.definirConta(acesso?.pessoa_id??acesso?.email??null);const destino=destinoDoPortal(acesso??{});// Entrada (10/12/2026): a Central é a página inicial. Quem tem um só
 // subsistema (ou só a grade) vai direto para ele ao entrar; a página de
 // serviços (painel-servidores) segue acessível pelo endereço.
 // Revisão de UX (decisão de 15/12/2026): o Painel dos Servidores sai; com o
 // acesso confirmado, o endereço antigo leva à Central (ou ao único subsistema).
 const entrada=state.view==='painel-servidores'||(state.view==='central-notificacoes'&&!antes);
 if(state.audience==='servidor'&&entrada&&!['painel-servidores','central-notificacoes',state.view].includes(destino)){history.replaceState(null,'',rotaModulo(destino));state.view=destino;}
 else if(state.audience==='servidor'&&state.view==='painel-servidores'&&acesso?.confirmada){history.replaceState(null,'',rotaModulo('central-notificacoes'));state.view='central-notificacoes';}
 filtrarAcessos();void chamados1a?.verificar(acesso);
 if(antes!==Boolean(acesso?.confirmada)&&state.audience==='servidor'&&state.view!=='painel-servidores')queueMicrotask(()=>paintPage());
}});}catch{console.warn('GRADIP: cadastro de pessoas indisponível.');}
function filtrarAcessos(){if(!pessoasAtivo()||state.audience!=='servidor')return;
 document.querySelectorAll('a.nav-item').forEach(a=>{const v=a.getAttribute('href')?.split('/').at(-1);a.toggleAttribute('data-acesso-oculto',(trtAtivo()&&v==='auditoria')||!(ehTelaChamados1a(v)?state.equipeAcesso?.confirmada&&state.chamados1a.telas.includes(v):podeAbrirEquipe(state.equipeAcesso,v)));});
 document.querySelectorAll('.nav-section').forEach(g=>{const n=g.querySelectorAll('.nav-item:not([data-acesso-oculto])').length;g.toggleAttribute('data-acesso-oculto',n===0);const count=g.querySelector('.nav-section-total');if(count){count.textContent=n;count.setAttribute('aria-label',n+' módulos');}});
}
window.addEventListener('gradip-sessao-encerrada',()=>{state.equipeAcesso=null;void chamados1a?.verificar(null);filtrarAcessos();queueMicrotask(()=>paintPage());});
// Central de notificações: popup do perfil e selos do menu lateral.
let notificacoesController=null,centralController=null,filasController=null;
// Equipe: a fila aberta dá os pedidos por vistos. Aluno: Pedidos é a página
// inicial, então as decisões só contam como lidas na lista de concluídos.
function vendoOQueChegou(){return ['gerenciador-trancamento','gerenciador-habilitacoes','gerenciador-exclusao','gerenciador-trancamento-parcial'].includes(state.view)||(state.view==='pedidos'&&Boolean(meusPedidosController?.vendoConcluidos()));}
window.addEventListener('gradip-concluidos-vistos',()=>notificacoesController?.marcarVisto());
function aplicarSelosNav(n=notificacoesController?.estado()){
 const por=n?.ativo?totalPorModulo(n.tarefas??[]):{};if(filas().ligada)por['central-notificacoes']=totalTarefas(n?.tarefas??[]);
 document.querySelectorAll('a.nav-item').forEach(a=>{const v=a.getAttribute('href')?.split('?')[0].split('/').at(-1),q=por[v]??0;let selo=a.querySelector('.nav-selo');
  if(!q){selo?.remove();a.querySelector('.nav-selo-texto')?.remove();return;}
  if(!selo){selo=document.createElement('span');selo.className='nav-selo';selo.setAttribute('aria-hidden','true');const texto=document.createElement('span');texto.className='nav-selo-texto visually-hidden';a.append(selo,texto);}
  selo.textContent=q>99?'99+':String(q);a.querySelector('.nav-selo-texto').textContent=` (${q} ${(state.audience==='aluno'?['novidade','novidades']:['pendência','pendências'])[q===1?0:1]})`;});
 document.querySelectorAll('.nav-section').forEach(g=>{const q=[...g.querySelectorAll('a.nav-item')].reduce((t,a)=>t+(por[a.getAttribute('href')?.split('?')[0].split('/').at(-1)]??0),0);
  g.toggleAttribute('data-pendencias',q>0);let aviso=g.querySelector('.nav-section-pendencias');
  if(!q){aviso?.remove();return;}if(!aviso){aviso=document.createElement('span');aviso.className='nav-section-pendencias visually-hidden';g.querySelector('.nav-section-label')?.after(aviso);}aviso.textContent=` (${q} ${q===1?'pendência':'pendências'})`;});
}
try{if(trtAtivo())notificacoesController=criarControleNotificacoes({podeLer:()=>centralDecidida(),paginaLe:()=>filasController?.le()??null,aoMudarFila:()=>filasController?.novidade(),aoMudar:n=>{contaController?.definirNotificacoes(n);aplicarSelosNav(n);centralController?.tarefasMudaram();filasController?.definirEnvios(n.filas?.minha?.envios);meusPedidosController?.definirNovidades(state.audience==='aluno'?n.tarefas?.length??0:0);if(vendoOQueChegou())queueMicrotask(()=>notificacoesController?.marcarVisto());}});}catch{console.warn('GRADIP: central de notificações indisponível.');}
// Página da Central de notificações: as tarefas acima e a fila de pedidos.
// Central como entrada única (revisão de UX, 15–16/12/2026): o pedido abre na
// própria Central. O gerenciador do serviço é montado num espaço da página em
// que só a janela do pedido fica visível; o mesmo código, operações e
// permissões do gerenciador. Devolve a função que o desmonta.
const NA_CENTRAL={
 TRT:()=>[trtController,trtHost(),(c,h)=>c.montar(h,'equipe','PENDENTE')],
 HAB:()=>[habController,habHost(),(c,h)=>c.montar(h,'equipe','PENDENTE')],
 EXC:()=>[excController,excHost(),(c,h)=>c.montar(h,'equipe','PENDENTE')],
 TRP:()=>[trpController,trpHost(),(c,h)=>c.montar(h,'equipe','PENDENTE')],
 BUSP:()=>[buspController,buspHost('graduacao'),(c,h)=>c.montar(h,'graduacao')],
 BUSP_FIN:()=>[buspController,buspHost('financeiro'),(c,h)=>c.montar(h,'financeiro')],
 MIX:()=>[mixController,mixHost('equipe'),(c,h)=>c.montar(h,'equipe')],
 // Etapa 2 dos chamados: a conversa abre na mesma janela, sem lista por trás.
 CHA:()=>[conversaController,'<div data-conversa-host></div>',(c,h)=>c.montar(h,{doEndereco:true})],
};
function abrirNaCentral(servico,id,el){
 const f=NA_CENTRAL[servico]?.();if(!f||!f[0]||!el)return null;const [c,html,montar]=f;
 history.replaceState(null,'','#/servidor/central-notificacoes?pedido='+encodeURIComponent(id));
 el.innerHTML=html;montar(c,el.firstElementChild);
 return ()=>{c.montar(null,{BUSP:'graduacao',BUSP_FIN:'financeiro'}[servico]??'equipe');el.innerHTML='';if(pedidoDaRota())history.replaceState(null,'',semPedidoNaRota());};
}
try{if(trtAtivo())centralController=criarControleCentral({notificacoes:()=>notificacoesController?.estado()??null,pedirTarefas:()=>void notificacoesController?.atualizar({forcar:true}),abrirNaCentral});}catch{console.warn('GRADIP: página da central de notificações indisponível.');}
// Etapa 1B dos chamados: com as filas por pessoa ligadas, a Central é a "Minha
// fila" e o painel do setor; sem elas, a de sempre. Enquanto não se sabe qual
// das duas vale, nenhuma lê o banco.
function centralDecidida(){return state.audience!=='servidor'||!chamados1a||state.chamados1a.estado!=='NAO_VERIFICADO';}
const movimentos=(()=>{try{return trtAtivo()&&fixedAudience!=='aluno'?criarMovimentos():null;}catch{return null;}})();
try{if(trtAtivo()&&fixedAudience!=='aluno')filasController=criarControleFilas({abrirNaCentral,movimentos,anteriores:criarControleAnteriores({movimentos}),identificacao:identificacaoDaFila,aoLer:lido=>notificacoesController?.receberFilas(lido),aoDesligar:()=>filasMudaram()});}catch{console.warn('GRADIP: filas por pessoa indisponíveis.');}
// Chamados novos (etapa 2): a conversa é uma só, na Central, na página "Outros
// assuntos" e na janela separada. O que foi escrito fica nela.
let conversaController=null,paginaChamados=null,registroController=null;
try{if(trtAtivo()&&fixedAudience!=='aluno'){
 conversaController=criarControleConversa({aoFechar:id=>paginaChamados?.fechou(id),aoConcluir:(id,texto)=>{const segue=Boolean(filasController?.concluiu(id)||paginaChamados?.concluiu(id));if(segue){toast(texto);if(paginaChamados?.montada())queueMicrotask(()=>paginaChamados.fechou(id));}return segue;}});
 paginaChamados=criarPaginaChamados({conversa:conversaController,movimentos});
 registroController=criarRegistro({aoRegistrar:r=>{toast(`Pedido ${r.protocolo} registrado. Ele está com você.`);paginaChamados.registrado(r)||filasController?.registrado(r);}});
}}catch{console.warn('GRADIP: outros assuntos da equipe indisponíveis.');}
function mountChamados(){paginaChamados?.montar(document.querySelector('[data-chamados-host]'));}
function filasMudaram(){
 const ligada=filas().ligada;if(Boolean(state.filas)===ligada)return;state.filas=ligada;
 if(state.audience!=='servidor')return;
 const nav=document.querySelector('.sidebar-nav');if(nav){nav.innerHTML=renderNavigation(state);filtrarAcessos();}
 notificacoesController?.filasMudaram();
 queueMicrotask(()=>{if(state.view==='central-notificacoes')paintPage();else aplicarSelosNav();});
}
// O pedido passou para outra pessoa com a ficha aberta: a ficha fecha e a lista
// de quem a abriu é relida, nesta janela e nas outras.
window.addEventListener('gradip-pedido-movido',e=>{
 const itens=e.detail?.itens;if(!itens)return;
 [...document.querySelectorAll('.ficha-modal')].find(x=>!x.closest('.enc-espaco'))?.querySelector('[data-trt="voltar"]:not([disabled])')?.click();
 for(const servico of new Set(itens.map(i=>servicoDaFila(i.servico)?.central).filter(Boolean)))avisarTodasAsJanelas({tipo:'atualizado',servico});
});
// "Ver como" (só o mestre, só leitura): a faixa acompanha a pessoa pelas telas
// de pedido e a visão termina ao ir para qualquer outra tela.
const TELAS_VER_COMO=new Set(['central-notificacoes','gerenciador-trancamento','gerenciador-trancamento-parcial','gerenciador-exclusao','gerenciador-habilitacoes','gerenciador-intercambio','gerenciador-busp','painel-financeiro','diplomas','gerenciador-chamados']);
function pintarVerComo(){
 const v=verComo();if(v&&!TELAS_VER_COMO.has(state.view)){definirVerComo(null);toast('Você voltou à sua própria visão.');return;}
 let faixa=document.querySelector('.ver-como-faixa');if(!v){faixa?.remove();return;}
 if(!faixa){faixa=document.createElement('div');faixa.className='ver-como-faixa';faixa.setAttribute('role','status');document.getElementById('main-content')?.before(faixa);faixa.addEventListener('click',x=>{if(x.target.closest('[data-ver-como="sair"]'))definirVerComo(null);});}
 faixa.innerHTML=renderFaixaVerComo(v);
}
window.addEventListener('gradip-ver-como',()=>{pintarVerComo();if(state.audience==='servidor'&&state.view!=='central-notificacoes'&&TELAS_VER_COMO.has(state.view))queueMicrotask(()=>paintPage());});
function mountCentral(){const host=document.querySelector('[data-central-host]'),novas=host&&filas().ligada?host:null;pintarVerComo();
 filasController?.montar(novas);if(host&&!centralDecidida()){centralController?.montar(null);host.innerHTML='<p role="status">Carregando a sua fila…</p>';return;}
 centralController?.montar(novas?null:host,state.equipeAcesso);if(host&&!novas)centralController?.definirConta(state.equipeAcesso);
 if(host){const chip=document.querySelector('.chip-test');if(chip)chip.textContent='Serviço conectado';const badge=document.querySelector('.beta-label');if(badge)badge.textContent='SERVIÇO CONECTADO';const foot=document.querySelector('.side-foot');if(foot)foot.innerHTML='<span class="status-dot"></span> Serviço conectado<br><small>Cadastros e serviços acadêmicos</small>';const footer=document.querySelector('.footer');if(footer)footer.textContent='GRADIP · Serviço de Graduação · Cadastros e serviços acadêmicos';}}
const contaController=criarControleConta({aoAtualizarConta:c=>notificacoesController?.definirConta(c&&(c.portal==='ALUNO')===(state.audience==='aluno')?c:null),aoPedirNotificacoes:forcar=>void notificacoesController?.atualizar({forcar}),antesDeSair:()=>{if(colacaoController?.operacaoPendente?.()||diplomasController?.operacaoPendente?.()||identificacaoController?.operacaoPendente?.()||identificacaoDaFila?.operacaoPendente?.()||trtController?.operacaoPendente?.()||habController?.operacaoPendente?.()||excController?.operacaoPendente?.()||mixController?.operacaoPendente?.()||trpController?.operacaoPendente?.()||pessoasController?.operacaoPendente?.()||formulariosController?.operacaoPendente?.()||setoresController?.operacaoPendente?.()||estruturaController?.operacaoPendente?.()||regrasController?.operacaoPendente?.()||cargosController?.operacaoPendente()||servicosDestinosController?.operacaoPendente()){toast('Aguarde ou confirme a operação em andamento antes de sair.','alert');return false;}return demoDirty.confirmLeave();}});
window.addEventListener('gradip-sessao-iniciada',()=>{state.equipeAcesso=null;queueMicrotask(()=>paintPage());});
function mountConta(){contaController.montar(document.querySelector('[data-account-host]'));}
function mountPessoas(){const el=document.querySelector('[data-pessoas-host]');pessoasController?.montar(el);filtrarAcessos();}
// A tela de Auditoria ainda é só demonstrativa: no portal conectado ela sai do
// menu e o endereço leva à página inicial (pedido de 24/12/2026).
// As telas da etapa 1A só existem com a chave ligada: sem ela, o endereço é
// tratado como qualquer endereço que não existe.
function route(){const r=resolveRoute(location.hash,fixedAudience);if(ehTelaChamados1a(r.view)&&(!chamados1a||state.chamados1a.estado==='DESLIGADA'))return {...resolveRoute('#/servidor/',fixedAudience),invalid:true};return trtAtivo()&&r.view==='auditoria'?resolveRoute('#/servidor/',fixedAudience):r;}
function pageTitle(){
 if(state.filas&&state.view==='central-notificacoes')return 'Central de atendimento';
 return tituloDoSub(state.sub)??(byId[state.view]||byId.inicio).title;
}
function safePage(){
 return renderSafely(()=>renderPage(state),()=>{
  console.warn("GRADIP: falha de apresentação da prévia (detalhes omitidos).");
 });
}
function initShell(){
 const view=safePage();
 try{root.innerHTML=renderShell(state,view.html);}
 catch{
  // Falha no shell: manter um destino acessível sem expor detalhes internos.
  root.innerHTML='<main id="main-content" tabindex="-1">'+renderFailureMarkup+'</main>';
 }
 const select=document.getElementById("theme-control");
 if(select&&window.GradipTheme)select.value=window.GradipTheme.getPreference();
 applyRouteLifecycle(document,pageTitle(),state.audience);
 mountTrt();
 mountHab();
 mountExc();
 mountMix();
 mountChamados();
 mountGh();
 mountGradePublicada();
 mountTrp();
 mountBusp();
 mountB7();
 mountMeusPedidos();
 mountFormularios();
 mountSetores();
 mountChamados1a();
 mountEstrutura();
 mountRegras();
 mountPessoas();
 mountConta();
 notificacoesController&&contaController.definirNotificacoes(notificacoesController.estado());
 aposPintar();
}
function aposPintar(){mountCentral();aplicarSelosNav();if(vendoOQueChegou())notificacoesController?.marcarVisto();}
function paintPage(){
 if(state.audience==='servidor'&&state.view==='painel-servidores'&&state.equipeAcesso?.confirmada){history.replaceState(null,'',rotaModulo('central-notificacoes'));state.view='central-notificacoes';}
 const m=byId[state.view]||byId.inicio;
 const content=document.querySelector(".content-body");
 if(content){
  const previousFocus=captureFocus(content);
  const view=safePage();
  content.innerHTML=view.html;
  if(view.ok)restoreFocus(content,previousFocus);
  else focusPageMain(document);
 }
 // P4: atualizar arquétipo também na navegação SPA sem recarga.
 const shell=document.querySelector(".app-shell");
 if(shell){shell.dataset.pageKind=pageKindFor(state.view,byId);shell.toggleAttribute('data-tela-cheia',telaCheia(state.view));}
 const sourceChip=document.querySelector(".chip-test");
 const conectado=telaConectada(state.view);
 const catalogoAluno=state.audience==='aluno'&&['pedidos','atendimento','service-preview'].includes(m.type);
 if(sourceChip)sourceChip.textContent=conectado?'Serviço conectado':catalogoAluno?'Serviços acadêmicos':sourceLabel(state);
 const badge=document.querySelector('.beta-label');if(badge)badge.textContent=conectado?'SERVIÇO CONECTADO':catalogoAluno?'CATÁLOGO DE SERVIÇOS':'PRÉVIA VISUAL';
 const foot=document.querySelector('.side-foot');if(foot)foot.innerHTML='<span class="status-dot"></span> '+(conectado?'Serviço conectado<br><small>Cadastros e serviços acadêmicos</small>':catalogoAluno?'Portal do aluno<br><small>Formulários e consultas</small>':'Protótipo visual<br><small>Sem conexão com a produção</small>');
 const footer=document.querySelector('.footer');if(footer)footer.textContent=state.audience==='aluno'&&trtAtivo()?rodapeCatalogo():conectado?'GRADIP · Serviço de Graduação · Cadastros e serviços acadêmicos':catalogoAluno?rodapeCatalogo():'GRADIP · Laboratório V2.0 · Navegação simulada · Nenhuma alteração acadêmica';
 const heading=document.querySelector(".page-heading");
 if(heading){
  heading.querySelector("h1").textContent=pageTitle();
  heading.querySelector("p").textContent=subtituloDa(state,m);
  heading.querySelector(".eyebrow").textContent="SERVIÇO DE GRADUAÇÃO / "+(state.audience==="aluno"?"ÁREA DO ALUNO":state.audience==="servidor"?"ÁREA DOS SERVIDORES":"LABORATÓRIO VISUAL");
 }
 document.querySelectorAll(".nav-item").forEach(a=>{
  const active=a.getAttribute("href")===rotaModulo(state.audience==="aluno"?itemAtivoAluno(state.view):itemDoMenu(state.audience,state.view));
  a.classList.toggle("active",active);
  if(active)a.setAttribute("aria-current","page");
  else a.removeAttribute("aria-current");
 });
 // Ao navegar por cards, links diretos ou URL, revelar automaticamente o grupo.
 document.querySelectorAll(".nav-section").forEach(group=>{
  const current=!!group.querySelector(".nav-item.active");
  group.classList.toggle("nav-section--active",current);
  if(current&&!group.open)group.open=true;
 });
 mountTrt();
 mountHab();
 mountExc();
 mountMix();
 mountChamados();
 mountGh();
 mountGradePublicada();
 mountTrp();
 mountBusp();
 mountB7();
 mountMeusPedidos();
 mountFormularios();
 mountSetores();
 mountChamados1a();
 mountEstrutura();
 mountRegras();
 mountPessoas();
 mountConta();
 aposPintar();
 void notificacoesController?.atualizar();
}
function navigate(){
 const next=route();
 const changed=state.audience!==next.audience;
 // Dentro de Pedidos, cada pedido e “Outros assuntos” têm endereço próprio.
 const routeChanged=changed||state.view!==next.view||chaveDaTela(state.sub)!==chaveDaTela(next.sub),aqui=state.canonical??rotaModulo(state.view);
 if(routeChanged&&chamadoAlunoController?.operacaoPendente()){history.replaceState(null,'',aqui);toast('Aguarde o envio terminar antes de sair.','alert');return;}
 if(routeChanged&&(colacaoController?.operacaoPendente?.()||diplomasController?.operacaoPendente?.()||identificacaoController?.operacaoPendente?.()||identificacaoDaFila?.operacaoPendente?.())){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde ou confirme a operação de colação antes de sair.','alert');return;}
 if(routeChanged&&conversaController?.operacaoPendente()){history.replaceState(null,'',aqui);toast('Aguarde a mensagem ser gravada antes de sair.','alert');return;}
 if(routeChanged&&regrasController?.operacaoPendente?.()){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde ou confirme a gravação das regras antes de sair.','alert');return;}
 if(routeChanged&&estruturaController?.operacaoPendente?.()){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde ou confirme a operação da estrutura antes de sair.','alert');return;}
 if(routeChanged&&formulariosController?.operacaoPendente?.()){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde ou confirme a gravação do calendário antes de sair.','alert');return;}
 if(routeChanged&&setoresController?.operacaoPendente?.()){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde a gravação do setor antes de sair.','alert');return;}
 if(routeChanged&&(cargosController?.operacaoPendente()||servicosDestinosController?.operacaoPendente())){history.replaceState(null,'',rotaModulo(state.view));toast('Aguarde a gravação antes de sair.','alert');return;}
 if(routeChanged&&!demoDirty.confirmLeave()){
  history.replaceState(null,"",rotaModulo(state.view));
  return;
 }
 if(location.hash!==next.canonical)history.replaceState(null,"",next.canonical);
 if(routeChanged){closeModal({restoreFocus:false});state.tab="";state.rows=0;}
 state.audience=next.audience;state.view=next.view;state.sub=next.sub??null;state.canonical=next.sub?next.canonical:null;
 if(changed)initShell();else paintPage();
 applyRouteLifecycle(document,pageTitle(),state.audience,{moveFocus:routeChanged});
 if(next.invalid)toast("O endereço solicitado não existe. Você foi direcionado ao painel disponível.");
 window.scrollTo({top:0,left:0,behavior:"instant"});
}
function closeModal({restoreFocus=true}={}){
 dialogController.close({restoreFocus});
 state.modal=null;
}
function openModal(kind,id){
 closeModal({restoreFocus:false});
 state.modal={kind,id,audience:state.audience,gradeRef:state.grade.ref,...(kind==='navigation'?{navigationState:{audience:state.audience,view:state.view,equipeAcesso:state.equipeAcesso,chamados1a:state.chamados1a}}:{})};
 if(!dialogController.open(renderModal(state.modal)))state.modal=null;
}
function toast(message,kind="status"){
 toastController.show(message,{kind});
}
function filterCurrentPage(target){
 const scope=target?.closest?.("[data-filter-scope]");
 if(scope)applyPageFilters(scope);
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
 demoDirty.mark();
 input.focus();
}
document.addEventListener("click",event=>{
 if(event.target.closest('a.nav-item')&&state.modal?.kind==='navigation'){closeModal({restoreFocus:false});focusPageMain(document);}
 const backdrop=event.target.closest("[data-dismiss='modal']");
 if(backdrop&&event.target===backdrop){closeModal();return;}
 const gradeDay=event.target.closest("[data-grade-day]");
 if(gradeDay&&["grade","grade-aluno"].includes(state.view)){
  event.preventDefault();state.grade.dia=gradeDay.dataset.gradeDay;state.grade.heatSlot=null;paintPage();return;
 }
 const semesterButton=event.target.closest("[data-grade-semester]");
 if(semesterButton&&["grade","grade-aluno"].includes(state.view)){
  event.preventDefault();
  state.grade.semestre=semesterButton.dataset.gradeSemester;
  state.grade.heatSlot=null;
  salvarSemestre(armazemLocal(),state.grade);
  paintPage();return;
 }
 const heatCell=event.target.closest("[data-grade-heat]");
 if(heatCell&&["grade","grade-aluno"].includes(state.view)){
  event.preventDefault();
  const key=heatCell.dataset.gradeHeat;
  state.grade.heatSlot=state.grade.heatSlot===key?null:key;
  paintPage();
  document.querySelectorAll("[data-grade-heat]").forEach(button=>{
   if(button.dataset.gradeHeat===key)button.focus({preventScroll:true});
  });
  return;
 }
 const gradeView=event.target.closest("[data-grade-view]");
 if(gradeView&&["grade","grade-aluno"].includes(state.view)){
  event.preventDefault();gradeVisualExplicit=true;state.grade.visual=gradeView.dataset.gradeView;paintPage();return;
 }
 const origemAuditoria=event.target.closest("[data-audit-origin]");
 if(origemAuditoria&&state.view==="auditoria"&&state.audience==="servidor"){
  event.preventDefault();if(acaoAuditoriaDemo(state.audit,"origem",origemAuditoria.dataset.auditOrigin))paintPage();return;
 }
 const selecionarAuditoria=event.target.closest("[data-audit-pick]");
 if(selecionarAuditoria&&state.view==="auditoria"&&state.audience==="servidor"){
  event.preventDefault();if(acaoAuditoriaDemo(state.audit,"selecionar",selecionarAuditoria.dataset.auditPick))paintPage();return;
 }
 const acaoAuditoria=event.target.closest("[data-audit-action]");
 if(acaoAuditoria&&state.view==="auditoria"&&state.audience==="servidor"){
  event.preventDefault();if(acaoAuditoriaDemo(state.audit,acaoAuditoria.dataset.auditAction))paintPage();return;
 }
 const workflowButton=event.target.closest("[data-wf-action]");
 if(workflowButton&&state.audience==="servidor"&&fluxoViews.includes(state.view)){
  event.preventDefault();
  const result=runGradeFlowAction(state.workflow,workflowButton.dataset.wfAction,workflowButton.dataset.id,document.querySelector("#wf-docente-form"));
  if(result?.refresh)paintPage();
  if(result?.invalidFields)showWorkflowFormErrors(document.querySelector("#wf-docente-form"),result.invalidFields,result.message);
  if(result?.message)toast(result.message,result.invalidFields?"alert":"status");
  return;
 }
 const action=event.target.closest("[data-action]");
 if(!action)return;
 event.preventDefault();
 const name=action.dataset.action;
 if(name==="skip-main"){document.getElementById("main-content")?.focus();return;}
 if(name==="retry-render"){paintPage();return;}
 if(name==='open-navigation'){openModal('navigation');filtrarAcessos();aplicarSelosNav();return;}
 if(name==="open-help"){openModal("help");return;}
 if(name==="close-modal"){closeModal();return;}
 if(name==="person"){openModal("person",action.dataset.id);return;}
 if(name==="grade-recarregar"){void cargaDaGrade?.carregar();return;}
 if(name==="grade-detail"){openModal("grade",action.dataset.id);return;}
 if(name==="demo"||name==="demo-detail"){openModal("demo");return;}
 if(name==="demo-submit"){
  const form=document.getElementById("demo-form");
  if(validateDemoForm(form))toast("Validação da prévia concluída. Nenhum pedido foi enviado ou registrado.");
  return;
 }
 if(name==="reset-form"){
  if(!demoDirty.confirmLeave())return;
  const form=document.getElementById("demo-form");
  form?.reset();
  resetDemoFormValidation(form);
  const rows=document.getElementById("repeat-rows-"+state.view);
  if(rows)rows.replaceChildren();
  state.rows=0;toast("Campos demonstrativos limpos.");return;
 }
 if(name==="add-discipline"){addDemoDiscipline();return;}
 if(name==="remove-row"){
  if(focusAfterRemovingRow(action.closest(".repeatable-row")))demoDirty.mark();
  return;
 }
 if(name==="navigate"){
  const to=action.dataset.targetView;
  if(byId[to]&&podeVisualizar(state.audience,to))location.hash=rotaModulo(to);
  return;
 }
 if(name==="scroll-section"){
  const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  focusFormSection(document,action.dataset.section,Boolean(reduce));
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
 if(event.target.closest?.("#demo-form")){demoDirty.mark();clearDemoFieldError(event.target);}
 if(event.target.closest?.("#wf-docente-form"))clearWorkflowFieldError(event.target);
 if(event.target.matches("[data-audit-filter='busca']")&&state.view==="auditoria"&&state.audience==="servidor"){
  const pos=event.target.selectionStart;acaoAuditoriaDemo(state.audit,"filtro",{key:"busca",value:event.target.value});
  paintPage();const input=document.querySelector("#aud-busca");
  if(input){input.focus({preventScroll:true});if(Number.isInteger(pos))input.setSelectionRange(pos,pos);}
  return;
 }
 if(event.target.matches("[data-wf-search]")&&state.audience==="servidor"&&state.view==="fluxo-grade"){
  const query=normalizeQuery(event.target.value);
  let visible=0;
  const rows=Array.from(document.querySelectorAll(".wf-page [data-wf-searchable]"));
  rows.forEach(el=>{const show=normalizeQuery(el.dataset.wfSearchable).includes(query);el.hidden=!show;if(show)visible++;});
  const count=document.querySelector("[data-wf-count]");
  if(count)count.textContent=visible+" de "+rows.length+" disciplina(s) demonstrativa(s)";
  const empty=document.querySelector("[data-wf-empty]");
  if(empty)empty.hidden=visible>0||rows.length===0;
  return;
 }
 if(event.target.matches("[data-filter-text]"))filterCurrentPage(event.target);
});
document.addEventListener("change",event=>{
 if(event.target.closest?.("#demo-form")){demoDirty.mark();clearDemoFieldError(event.target);}
 if(event.target.closest?.("#wf-docente-form"))clearWorkflowFieldError(event.target);
 if(event.target.matches("[data-audit-filter]")&&state.view==="auditoria"&&state.audience==="servidor"){
  const key=event.target.dataset.auditFilter;
  if(key!=="busca"&&acaoAuditoriaDemo(state.audit,"filtro",{key,value:event.target.value}))paintPage();
  return;
 }
 if(event.target.matches("[data-grade-filter]")&&["grade","grade-aluno"].includes(state.view)){
  const key=event.target.dataset.gradeFilter;
  if(["ref","semestre","tipo"].includes(key)){
   state.grade[key]=event.target.value;
   state.grade.heatSlot=null;
   if(key==="ref"){
    state.grade.semestre=String(semestreIdeais(state.grade.ref)[0]);
    state.grade.dia="todos";
    salvarSemestre(armazemLocal(),state.grade);
   }
   paintPage();
  }
  return;
 }
 if(event.target.matches("[data-filter-facet]"))filterCurrentPage(event.target);
 if(event.target.id==="theme-control"&&window.GradipTheme)window.GradipTheme.setPreference(event.target.value);
});
document.addEventListener("submit",event=>{
 if(event.target.id==="demo-form"){
  event.preventDefault();
  if(validateDemoForm(event.target))toast("Validação da prévia concluída. Nenhum pedido foi enviado ou registrado.");
 }
});
document.addEventListener("keydown",event=>{
 const tab=event.target.closest?.('[role="tab"][data-tab]');
 if(!tab)return;
 const all=Array.from(tab.parentElement.querySelectorAll('[role="tab"][data-tab]'))
  .map(el=>({id:el.dataset.tab,disabled:el.disabled}));
 const next=nextTabId(all,tab.dataset.tab,event.key);
 if(!next)return;
 event.preventDefault();
 state.tab=next;
 paintPage();
 Array.from(document.querySelectorAll('[role="tab"][data-tab]'))
  .find(el=>el.dataset.tab===next)?.focus({preventScroll:true});
});
// Tela cheia: Esc volta ao portal (com a ficha aberta, só fecha a ficha; num campo, nada).
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||event.defaultPrevented||state.modal||event.target.matches?.("select,input"))return;
 document.querySelector("[data-grade-voltar]")?.click();
});
// O rolinho rola o texto do card sob o ponteiro, em qualquer navegador (o card é
// um botão, e nem todos rolam o conteúdo de um botão). Na ponta, a grade rola.
document.addEventListener("wheel",event=>{
 if(event.ctrlKey||event.shiftKey)return;
 const bloco=event.target.closest?.(".gt-coluna .gt-aula")?.querySelector(".gt-bloco");
 if(bloco&&rolarCard(bloco,event.deltaMode===1?event.deltaY*16:event.deltaY))event.preventDefault();
},{passive:false});
document.addEventListener("gradipthemechange",event=>{
 const select=document.getElementById("theme-control");
 if(select&&event.detail?.preference)select.value=event.detail.preference;
});
window.addEventListener("hashchange",navigate);
window.addEventListener("resize",()=>{
 if(gradeVisualExplicit)return;
 const mobile=Boolean(window.matchMedia?.("(max-width: 780px)")?.matches);
 const next=chooseGradeVisual(state.grade.visual,mobile,false);
 if(next!==state.grade.visual){
  state.grade.visual=next;
  if(["grade","grade-aluno"].includes(state.view))paintPage();
 }
});
window.addEventListener("beforeunload",event=>{
 if(demoDirty.hasChanges()||chamadoAlunoController?.temRascunho()||conversaController?.temRascunho()||registroController?.temRascunho()){event.preventDefault();event.returnValue="";}
});
instalarFichaModal(document);
const initial=route();
if(location.hash!==initial.canonical)history.replaceState(null,"",initial.canonical);
state.view=initial.view;
state.sub=initial.sub??null;
state.canonical=initial.sub?initial.canonical:null;
state.audience=initial.audience;
initShell();
if(initial.invalid)toast("O endereço solicitado não existe. Você foi direcionado ao painel disponível.");
