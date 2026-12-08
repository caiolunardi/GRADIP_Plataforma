// Controle da página "Central de notificações". As tarefas vêm do controle
// da central (o mesmo do popup do perfil); a fila individual lê, em cada
// serviço liberado para a conta, a primeira página dos pedidos pendentes.
// Só leitura: nada é gravado e nenhum pedido é decidido nesta página.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {podeAbrirEquipe} from './pessoas.js';
import {renderCentral,SERVICOS_FILA} from '../ui/central-notificacoes.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';

export const centralHost=()=>'<div data-central-host aria-label="Central de notificações"><p role="status">Carregando…</p></div>';
const SEM_ACESSO=['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO','FORA_DO_ESCOPO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA'];

export function criarControleCentral({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,notificacoes=()=>null,pedirTarefas=()=>{},agora=()=>Date.now()}={}){
 let host,abort,conta=null,consulta=0;
 let s={filas:{},errosFila:{},servico:'',carregandoFila:false};
 function pintar(){if(!host?.isConnected)return;const f=captureFocus(host);host.innerHTML=renderCentral(s,notificacoes(),agora());restoreFocus(host,f);}
 async function carregarFila(){
  if(!api||!host)return;const chamada=++consulta;
  const servicos=Object.entries(SERVICOS_FILA).filter(([,sv])=>podeAbrirEquipe(conta,sv.menu));
  s.carregandoFila=true;s.errosFila={};pintar();
  const filas={},erros={};
  await Promise.all(servicos.map(async([codigo,sv])=>{try{const r=await api.operacao(sv.op,sv.dados??{estado:'PENDENTE',pagina:0});filas[codigo]={total:r.resultado?.total??0,pedidos:r.resultado?.pedidos??[]};}
   catch(e){if(!SEM_ACESSO.includes(e.codigo))erros[codigo]='não foi possível consultar a fila agora.';}}));
  if(chamada!==consulta)return;
  s.filas=filas;s.errosFila=erros;s.carregandoFila=false;if(s.servico&&!filas[s.servico])s.servico='';pintar();
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{consulta++;conta=null;s={filas:{},errosFila:{},servico:'',carregandoFila:false};pintar();});
 return {
  // A conta vem do cabeçalho; só contas da equipe têm fila.
  // Acesso da equipe (PES.PORTAL.CONSULTAR): diz quais gerenciadores a conta abre.
  definirConta(c){const mudou=c!==conta;conta=c??null;if(host?.isConnected&&mudou&&conta)void carregarFila();},
  tarefasMudaram(){pintar();},
  montar(el,c){if(el===host)return;abort?.abort();host=el;if(!host)return;if(c)conta=c;abort=new AbortController();const o={signal:abort.signal};
   host.addEventListener('click',e=>{const b=e.target.closest('[data-central]');if(!b)return;
    if(b.dataset.central==='filtrar'){s.servico=b.dataset.servico??'';pintar();host.querySelector(`[data-central="filtrar"][data-servico="${s.servico}"]`)?.focus();}
    if(b.dataset.central==='atualizar'&&!s.carregandoFila){pedirTarefas();void carregarFila();}},o);
   pintar();if(conta)void carregarFila();pedirTarefas();},
 };
}
