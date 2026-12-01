// Controle da central de notificações. Na equipe, lê o resumo do atendimento
// (TRT.PEDIDOS.LISTAR com resumo); no aluno, os próprios pedidos
// (TRT.FORMULARIO.CONSULTAR com acompanhamento). Avisa quem desenha: popup do
// perfil, menu lateral e Painel. Não grava nada no banco.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {podeAbrirEquipe} from './pessoas.js';
import {tarefasAtendimento,novidadesAluno,ultimaDecisaoAluno} from '../ui/notificacoes.js';

const INTERVALO=2*60*1000,ESPERA_MINIMA=15*1000;
const chaveVisto=conta=>(conta?.portal==='ALUNO'?'gradip-pedidos-visto:':'gradip-atendimento-visto:')+(conta?.referencia??conta?.email??'');
function lerVisto(conta){try{return globalThis.localStorage?.getItem(chaveVisto(conta))||null;}catch{return null;}}
function gravarVisto(conta,valor){try{globalThis.localStorage?.setItem(chaveVisto(conta),valor);}catch{}}
export const elegivelCentral=conta=>Boolean(conta&&((conta.portal==='EQUIPE'&&podeAbrirEquipe(conta,'gerenciador-trancamento'))||conta.portal==='ALUNO'));
const publicoDa=conta=>conta?.portal==='ALUNO'?'ALUNO':'EQUIPE';

export function criarControleNotificacoes({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,aoMudar=()=>{},agora=()=>Date.now()}={}){
 let conta=null,consulta=0,ultima=0,relogio=null;
 let s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};
 const publicar=()=>{const opcoes={visto:lerVisto(conta),agora:agora()};s.tarefas=s.publico==='ALUNO'?novidadesAluno(s.resumo,opcoes):tarefasAtendimento(s.resumo,opcoes);aoMudar(s);};
 function parar(){clearInterval(relogio);relogio=null;}
 function zerar(){consulta++;parar();ultima=0;s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};publicar();}
 async function atualizar({forcar=false}={}){
  if(!api||!s.ativo)return;if(!forcar&&agora()-ultima<ESPERA_MINIMA)return;
  const chamada=++consulta;ultima=agora();s.carregando=true;aoMudar(s);
  try{const r=s.publico==='ALUNO'?await api.operacao('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:0,estado:''}):await api.operacao('TRT.PEDIDOS.LISTAR',{resumo:true});if(chamada!==consulta)return;s.resumo=r.resultado??null;s.erro='';}
  catch(e){if(chamada!==consulta)return;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA','ALUNO_NAO_CADASTRADO'].includes(e.codigo)){zerar();return;}s.erro=s.publico==='ALUNO'?'Não foi possível consultar seus pedidos agora.':'Não foi possível consultar as pendências agora.';}
  finally{if(chamada===consulta){s.carregando=false;publicar();}}
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{conta=null;zerar();});
 globalThis.addEventListener?.('gradip-atendimento-alterado',()=>{void atualizar({forcar:true});});
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='visible')void atualizar();});
 return {
  estado:()=>s,
  atualizar,
  // A conta vem do cabeçalho: servidores com acesso ao gerenciador e alunos.
  definirConta(c){
   const mesma=conta&&c&&(conta.referencia??conta.email)===(c.referencia??c.email),antes=s.ativo;
   conta=c;const ativo=elegivelCentral(c);
   if(!ativo){if(antes||s.resumo)zerar();return;}
   if(!mesma){consulta++;s={ativo:true,publico:publicoDa(c),carregando:false,erro:'',resumo:null,tarefas:[]};ultima=0;}
   s.ativo=true;if(!relogio)relogio=setInterval(()=>{if(globalThis.document?.visibilityState!=='hidden')void atualizar();},INTERVALO);
   void atualizar({forcar:!mesma});
  },
  // Ao abrir a fila de pendentes, o que chegou até aqui deixa de ser novo.
  // No aluno, abrir Meus pedidos dá as decisões até aqui por lidas.
  marcarVisto(){const marco=s.publico==='ALUNO'?ultimaDecisaoAluno(s.resumo):s.resumo?.pendente_mais_recente_em;if(!s.ativo||!marco)return;const atual=lerVisto(conta);if(!atual||marco>atual){gravarVisto(conta,marco);publicar();}},
 };
}
