// Controle da central de notificações dos servidores. Lê o resumo do
// atendimento (TRT.PEDIDOS.LISTAR com resumo) e avisa quem desenha: popup do
// perfil, menu lateral e Painel. Não grava nada no banco.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {podeAbrirEquipe} from './pessoas.js';
import {tarefasAtendimento} from '../ui/notificacoes.js';

const INTERVALO=2*60*1000,ESPERA_MINIMA=15*1000;
const chaveVisto=conta=>'gradip-atendimento-visto:'+(conta?.referencia??conta?.email??'');
function lerVisto(conta){try{return globalThis.localStorage?.getItem(chaveVisto(conta))||null;}catch{return null;}}
function gravarVisto(conta,valor){try{globalThis.localStorage?.setItem(chaveVisto(conta),valor);}catch{}}
export const elegivelCentral=conta=>Boolean(conta&&conta.portal==='EQUIPE'&&podeAbrirEquipe(conta,'gerenciador-trancamento'));

export function criarControleNotificacoes({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,aoMudar=()=>{},agora=()=>Date.now()}={}){
 let conta=null,consulta=0,ultima=0,relogio=null;
 let s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};
 const publicar=()=>{s.tarefas=tarefasAtendimento(s.resumo,{visto:lerVisto(conta),agora:agora()});aoMudar(s);};
 function parar(){clearInterval(relogio);relogio=null;}
 function zerar(){consulta++;parar();ultima=0;s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};publicar();}
 async function atualizar({forcar=false}={}){
  if(!api||!s.ativo)return;if(!forcar&&agora()-ultima<ESPERA_MINIMA)return;
  const chamada=++consulta;ultima=agora();s.carregando=true;aoMudar(s);
  try{const r=await api.operacao('TRT.PEDIDOS.LISTAR',{resumo:true});if(chamada!==consulta)return;s.resumo=r.resultado??null;s.erro='';}
  catch(e){if(chamada!==consulta)return;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO'].includes(e.codigo)){zerar();return;}s.erro='Não foi possível consultar as pendências agora.';}
  finally{if(chamada===consulta){s.carregando=false;publicar();}}
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{conta=null;zerar();});
 globalThis.addEventListener?.('gradip-atendimento-alterado',()=>{void atualizar({forcar:true});});
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='visible')void atualizar();});
 return {
  estado:()=>s,
  atualizar,
  // A conta vem do cabeçalho; só servidores com acesso ao gerenciador.
  definirConta(c){
   const mesma=conta&&c&&(conta.referencia??conta.email)===(c.referencia??c.email),antes=s.ativo;
   conta=c;const ativo=elegivelCentral(c);
   if(!ativo){if(antes||s.resumo)zerar();return;}
   if(!mesma){consulta++;s={ativo:true,carregando:false,erro:'',resumo:null,tarefas:[]};ultima=0;}
   s.ativo=true;if(!relogio)relogio=setInterval(()=>{if(globalThis.document?.visibilityState!=='hidden')void atualizar();},INTERVALO);
   void atualizar({forcar:!mesma});
  },
  // Ao abrir a fila de pendentes, o que chegou até aqui deixa de ser novo.
  marcarVisto(){if(!s.ativo||!s.resumo?.pendente_mais_recente_em)return;const atual=lerVisto(conta);if(!atual||s.resumo.pendente_mais_recente_em>atual){gravarVisto(conta,s.resumo.pendente_mais_recente_em);publicar();}},
 };
}
