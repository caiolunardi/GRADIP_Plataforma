// Controle da página "Central de notificações". As tarefas vêm do controle
// da central (o mesmo do popup do perfil); a fila individual lê, em cada
// serviço liberado para a conta, a primeira página dos pedidos pendentes.
// Revisão de UX (decisão de 15/12/2026): a Central é a entrada única. O
// pedido abre aqui mesmo, na janela do próprio gerenciador, que é montado
// num espaço da página só com a janela visível (abrirNaCentral, em main.js).
// Nada é decidido por este controle: as operações são as do gerenciador.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {podeAbrirEquipe} from './pessoas.js';
import {renderCentral,SERVICOS_FILA,rotaDoPedido,consultasDaFila} from '../ui/central-notificacoes.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';

export const centralHost=()=>'<div data-central-host aria-label="Central de notificações"><p role="status">Carregando…</p></div>';
const SEM_ACESSO=['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO','FORA_DO_ESCOPO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA'];
const ESPERA_JANELA=15000;

// O pedido aberto na própria Central: o gerenciador do serviço é montado num
// espaço da página em que só a janela do pedido fica visível. Serve à Central
// de hoje e às filas por pessoa (src/modules/filas.js).
export function criarJanelaEmbutida({abrirNaCentral,aoFechar=()=>{},aoFalhar=()=>{}}){
 let espaco=null,embutido=null;
 const irPara=rota=>{if(rota)globalThis.location.hash=rota.slice(1);};
 function fechar({atualizar=true}={}){
  const e=embutido;if(!e)return;embutido=null;
  e.observador?.disconnect();clearTimeout(e.espera);
  try{e.desmontar?.();}catch{}
  if(espaco){espaco.innerHTML='';espaco.hidden=true;}
  if(atualizar)aoFechar(e.id);
 }
 function abrir(servico,id,rota){
  if(!abrirNaCentral||!espaco){irPara(rota);return;}
  fechar({atualizar:false});
  espaco.hidden=false;espaco.innerHTML='<p class="central-abrindo" role="status">Abrindo o pedido…</p><div data-central-gerenciador></div>';
  const alvo=espaco.querySelector('[data-central-gerenciador]');
  const desmontar=abrirNaCentral(servico,id,alvo);
  if(!desmontar){espaco.innerHTML='';espaco.hidden=true;irPara(rota);return;}
  const e={servico,id,desmontar,visto:false};embutido=e;
  e.observador=new MutationObserver(()=>{if(embutido!==e)return;const tem=Boolean(alvo.querySelector('.ficha-modal'));if(tem){e.visto=true;clearTimeout(e.espera);}else if(e.visto)fechar();});
  e.observador.observe(alvo,{childList:true,subtree:true});
  // Sem janela depois de um tempo (pedido já decidido, sem permissão, falha): avisa e oferece o gerenciador.
  e.espera=setTimeout(()=>{if(embutido!==e||e.visto)return;fechar({atualizar:false});aoFalhar(rota);},ESPERA_JANELA);
 }
 return {abrir,fechar,usar(el){espaco=el;},aberta:()=>Boolean(embutido)};
}

export function criarControleCentral({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,notificacoes=()=>null,pedirTarefas=()=>{},agora=()=>Date.now(),abrirNaCentral=null}={}){
 let host,conteudo,abort,conta=null,consulta=0;
 let s={filas:{},errosFila:{},servico:'',carregandoFila:false};
 function pintar(){if(!conteudo?.isConnected)return;const f=captureFocus(conteudo);conteudo.innerHTML=renderCentral(s,notificacoes(),agora());restoreFocus(conteudo,f);}
 async function carregarFila(){
  if(!api||!host)return;const chamada=++consulta;
  const servicos=Object.entries(SERVICOS_FILA).filter(([,sv])=>podeAbrirEquipe(conta,sv.menu));
  s.carregandoFila=true;s.errosFila={};pintar();
  const filas={},erros={};
  await Promise.all(servicos.map(async([codigo,sv])=>{try{const rs=await Promise.all(consultasDaFila(codigo).map(d=>api.operacao(sv.op,d)));
   // Sem total na resposta (Intercambistas), conta os pedidos devolvidos.
   filas[codigo]={total:rs.reduce((t,r)=>t+(r.resultado?.total??r.resultado?.pedidos?.length??0),0),pedidos:rs.flatMap(r=>r.resultado?.pedidos??[])};}
   catch(e){if(!SEM_ACESSO.includes(e.codigo))erros[codigo]='não foi possível consultar a fila agora.';}}));
  if(chamada!==consulta)return;
  s.filas=filas;s.errosFila=erros;s.carregandoFila=false;if(s.servico&&!filas[s.servico])s.servico='';pintar();
 }
 // Fecha: desmonta o gerenciador, devolve o foco à linha do pedido e atualiza
 // a fila (o pedido pode ter sido decidido).
 const embutida=criarJanelaEmbutida({abrirNaCentral,
  aoFechar:id=>{pedirTarefas();void carregarFila().then(()=>conteudo?.querySelector(`[data-central="abrir"][data-id="${id}"]`)?.focus()??conteudo?.querySelector('#central-fila')?.focus?.());},
  aoFalhar:rota=>{s.avisoEmbutido={texto:'Não foi possível abrir o pedido aqui.',rota:rota??'#/servidor/central-notificacoes'};pintar();conteudo?.querySelector('[role=alert] a')?.focus();}});
 function abrirAqui(servico,id){s.avisoEmbutido=null;pintar();embutida.abrir(servico,id,rotaDoPedido(servico,id));}
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{consulta++;conta=null;embutida.fechar({atualizar:false});s={filas:{},errosFila:{},servico:'',carregandoFila:false};pintar();});
 return {
  // A conta vem do cabeçalho; só contas da equipe têm fila.
  // Acesso da equipe (PES.PORTAL.CONSULTAR): diz quais gerenciadores a conta abre.
  definirConta(c){const mudou=c!==conta;conta=c??null;if(host?.isConnected&&mudou&&conta)void carregarFila();},
  tarefasMudaram(){pintar();},
  montar(el,c){if(el===host)return;abort?.abort();embutida.fechar({atualizar:false});host=el;conteudo=null;embutida.usar(null);if(!host)return;if(c)conta=c;abort=new AbortController();const o={signal:abort.signal};
   host.innerHTML='<div data-central-conteudo></div><div class="central-embutido" data-central-embutido hidden></div>';
   conteudo=host.querySelector('[data-central-conteudo]');embutida.usar(host.querySelector('[data-central-embutido]'));
   conteudo.addEventListener('click',e=>{const b=e.target.closest('[data-central]');if(!b)return;
    if(b.dataset.central==='filtrar'){s.servico=b.dataset.servico??'';pintar();conteudo.querySelector(`[data-central="filtrar"][data-servico="${s.servico}"]`)?.focus();}
    if(b.dataset.central==='abrir'){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();abrirAqui(b.dataset.servico,b.dataset.id);}
    if(b.dataset.central==='atualizar'&&!s.carregandoFila){pedirTarefas();void carregarFila();}},o);
   pintar();if(conta)void carregarFila();pedirTarefas();},
 };
}
