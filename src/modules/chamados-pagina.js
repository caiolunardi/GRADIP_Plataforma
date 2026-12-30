// Controle da página "Outros assuntos" da equipe (Chamados, etapa 2). A
// conversa é a mesma da Central (src/modules/chamado-equipe.js); o painel do
// setor, com todos os serviços, continua na Central.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {baixarArquivo} from './b7-documentos.js';
import {emJanelaSeparada,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {chaveDaLinha} from '../ui/filas.js';
import {renderPaginaChamados,planilhaDasAvaliacoes} from '../ui/chamados-pagina.js';
import {filas,verComo} from './filas-estado.js';
import {mensagemDaConversa} from './chamado-equipe.js';

const DESLIGADO=['FILAS_DESLIGADAS','CHAMADOS_DESLIGADOS','FUNCAO_DESLIGADA','OPERACAO_FORA_DO_PILOTO','OPERACAO_DESCONHECIDA'];
const inicial=()=>({ver:'pedidos',filtro:{situacao:'FAZER',termo:'',pagina:0},lista:null,contar:true,carregando:false,erro:'',ok:'',resumo:null,avaliacoes:null,setores:null,av:{setor:null,de:'',ate:'',servico:'',desfecho:'',responsavel:'',pagina:0}});
export function filtroDasAvaliacoes(av,{pagina=true}={}){const d={setor:av.setor};for(const k of ['de','ate','servico','desfecho','responsavel'])if(av[k])d[k]=av[k];if(pagina)d.pagina=av.pagina;return d;}

export function criarPaginaChamados({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,conversa=null,movimentos=null,agora=()=>Date.now()}={}){
 let host=null,conteudo=null,abort=null,vez=0,vezAv=0,espera=null,s=inicial(),proximo=null;
 const op=async(codigo,dados)=>(await api.operacao(codigo,dados)).resultado;
 const focar=seletor=>{const el=conteudo?.querySelector(seletor);el?.focus();return Boolean(el);};
 function pintar(){if(!conteudo?.isConnected)return;const f=captureFocus(conteudo);conteudo.innerHTML=renderPaginaChamados({...s,vendo:verComo(),chefia:verComo()?Boolean(verComo().cargo):filas().chefia,semPessoa:filas().semPessoa},agora());restoreFocus(conteudo,f);}
 async function carregar(){
  clearTimeout(espera);if(!api||!host||filas().semPessoa){pintar();return;}const g=++vez,f=s.filtro;s.carregando=true;s.erro='';pintar();
  try{const m=await op('ATE.FILA.MINHA',{situacao:f.situacao,servico:'CHA.*',...(f.termo.trim()?{termo:f.termo.trim()}:{}),pagina:f.pagina});if(g!==vez||!host)return;s.lista=m;s.contar=!m.servicos?.some(x=>!x.codigo.startsWith('CHA.'));
   if(f.pagina>0&&f.pagina*30>=m.total){f.pagina=Math.max(0,Math.ceil(m.total/30)-1);return void carregar();}}
  catch(e){if(g!==vez||!host)return;if(DESLIGADO.includes(e.codigo))s.desligado=true;else s.erro=mensagemDaConversa(e);}
  s.carregando=false;pintar();
 }
 async function lerAvaliacoes(){
  const g=++vezAv,chefia=verComo()?Boolean(verComo().cargo):filas().chefia;s.erroAv='';s.lendoAv=true;pintar();
  try{
   s.resumo??=await op('ATE.AVALIACAO.RESUMIR',{});if(g!==vezAv||!host)return;pintar();
   if(chefia){if(!s.setores){const p=await op('ATE.PAINEL.CONSULTAR',{});if(g!==vezAv||!host)return;s.setores=p.setores;s.av.setor=p.setor;}
    const a=await op('ATE.AVALIACAO.LISTAR',filtroDasAvaliacoes(s.av));if(g!==vezAv||!host)return;s.avaliacoes=a;}
  }catch(e){if(g!==vezAv||!host)return;if(DESLIGADO.includes(e.codigo))s.desligado=true;else s.erroAv=mensagemDaConversa(e);}
  s.lendoAv=false;pintar();
 }
 async function planilha(){
  if(s.baixando)return;s.baixando=true;s.erroAv='';pintar();
  try{const r=await op('ATE.AVALIACAO.EXPORTAR',filtroDasAvaliacoes(s.av,{pagina:false}));baixarArquivo(planilhaDasAvaliacoes(r.avaliacoes),'avaliacoes-do-atendimento.csv','text/csv;charset=utf-8');}
  catch(e){s.erroAv=e.codigo==='LISTA_GRANDE_DEMAIS'?'São avaliações demais para uma planilha só. Escolha um período menor.':mensagemDaConversa(e);}
  s.baixando=false;pintar();
 }
 const linhaDe=chave=>s.lista?.pedidos.find(l=>chaveDaLinha(l)===chave);
 function clique(e){
  const cartao=e.target.closest('[data-fila]');
  if(cartao){const l=linhaDe(cartao.dataset.chave);if(!l)return;
   if(cartao.dataset.fila==='abrir'){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();s.ok='';conversa?.abrir(l.id,{titulo:l.resumo});}
   else if(cartao.dataset.fila==='mover')movimentos?.abrir([l],{com:true,chefia:filas().chefia});return;}
  const b=e.target.closest('[data-chp]');if(!b||b.disabled)return;const a=b.dataset.chp;
  if(a==='ver'&&s.ver!==b.dataset.ver){s.ver=b.dataset.ver;s.ok='';if(s.ver==='avaliacoes')void lerAvaliacoes();else void carregar();}
  else if(a==='situacao'){Object.assign(s.filtro,{situacao:b.dataset.situacao,pagina:0});void carregar();}
  else if(a==='atualizar'){if(!s.carregando)void carregar();}
  else if(a==='limpar'){Object.assign(s.filtro,{termo:'',pagina:0});void carregar().then(()=>focar('#chp-termo'));}
  else if(a==='pagina'){s.filtro.pagina=Math.max(0,Number(b.dataset.pagina));void carregar().then(()=>focar('#chp-titulo'));}
  else if(a==='avaliacoes')void lerAvaliacoes();
  else if(a==='av-pagina'){s.av.pagina=Math.max(0,Number(b.dataset.pagina));void lerAvaliacoes().then(()=>focar('#chp-av-titulo'));}
  else if(a==='planilha')void planilha();
 }
 function mudou(e){const k=e.target.dataset?.chpFiltro;if(!k)return;s.av[k]=e.target.value;s.av.pagina=0;if(k==='setor')Object.assign(s.av,{servico:'',desfecho:'',responsavel:''});void lerAvaliacoes();}
 const reler=()=>{if(host&&s.ver==='pedidos')void carregar();};
 globalThis.addEventListener?.('gradip-pedido-movido',reler);
 globalThis.addEventListener?.('gradip-ver-como',()=>{const antes=s.ver;s={...inicial(),ver:antes};if(host){conversa?.fechar({calado:true});if(antes==='avaliacoes')void lerAvaliacoes();else void carregar();}});
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{vez++;vezAv++;s=inicial();});
 aoMensagemAtendimento(m=>{if(m?.servico==='CHA'&&m.tipo==='atualizado'&&!emJanelaSeparada()&&!conversa?.aberta())reler();});
 return {
  montada:()=>Boolean(host?.isConnected),
  // A conversa fechou: a lista é relida e o foco volta ao pedido, ou segue para
  // o próximo, quando aquele acabou de ser concluído.
  fechou(id){if(!host)return;const p=proximo;proximo=null;void carregar().then(()=>{if(p){const l=s.filtro.situacao==='FAZER'?s.lista?.pedidos.slice(p.i)[0]??s.lista?.pedidos[0]:null;if(l){conversa?.abrir(l.id,{titulo:l.resumo});return;}focar('#chp-titulo');return;}if(!focar(`[data-fila="abrir"][data-chave*="${id}"]`))focar('#chp-titulo');});},
  concluiu(id){if(!host||emJanelaSeparada())return false;proximo={i:Math.max(0,s.lista?.pedidos.findIndex(l=>l.id===id)??0)};return true;},
  registrado(r){if(!host)return false;s.ok=`Pedido ${r.protocolo} registrado. Ele está com você.`;Object.assign(s,{ver:'pedidos',filtro:{situacao:'FAZER',termo:'',pagina:0}});void carregar().then(()=>focar(`[data-fila="abrir"][data-chave*="${r.id}"]`));return true;},
  montar(el){
   if(el===host)return;abort?.abort();clearTimeout(espera);vez++;vezAv++;proximo=null;if(host)conversa?.montar(null);host=el;conteudo=null;if(!host)return;
   s=inicial();abort=new AbortController();const o={signal:abort.signal};host.innerHTML='<div data-filas-conteudo data-chp-conteudo></div><div data-chp-conversa></div>';conteudo=host.querySelector('[data-chp-conteudo]');
   conteudo.addEventListener('click',clique,o);conteudo.addEventListener('change',mudou,o);
   conteudo.addEventListener('input',e=>{if(e.target.id!=='chp-termo')return;s.filtro.termo=e.target.value;s.filtro.pagina=0;clearTimeout(espera);espera=setTimeout(()=>void carregar(),350);},o);
   conversa?.montar(host.querySelector('[data-chp-conversa]'),{doEndereco:true});if(emJanelaSeparada())return;void carregar();
  },
 };
}
