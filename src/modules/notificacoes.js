// Controle da central de notificações. Na equipe, lê o resumo do atendimento
// (TRT.PEDIDOS.LISTAR e HAB.PEDIDOS.LISTAR com resumo); no aluno, os próprios pedidos
// (TRT.FORMULARIO.CONSULTAR com acompanhamento). Avisa quem desenha: popup do
// perfil, menu lateral e Painel. Não grava nada no banco.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {podeAbrirEquipe} from './pessoas.js';
import {tarefasAtendimento,tarefasDaFila,novidadesAluno,ultimaDecisaoAluno} from '../ui/notificacoes.js';
import {filas,verComo} from './filas-estado.js';

const INTERVALO=2*60*1000,ESPERA_MINIMA=15*1000;
const chaveVisto=conta=>(conta?.portal==='ALUNO'?'gradip-pedidos-visto:':'gradip-atendimento-visto:')+(conta?.referencia??conta?.email??'');
function lerVisto(conta){try{return globalThis.localStorage?.getItem(chaveVisto(conta))||null;}catch{return null;}}
function gravarVisto(conta,valor){try{globalThis.localStorage?.setItem(chaveVisto(conta),valor);}catch{}}
// Equipe: quem abre o gerenciador do trancamento total e/ou o da abertura de
// habilitações (B2); cada resumo só é lido com o acesso ao respectivo módulo.
const SERVICOS_EQUIPE=[['TRT','gerenciador-trancamento','TRT.PEDIDOS.LISTAR'],['HAB','gerenciador-habilitacoes','HAB.PEDIDOS.LISTAR'],['EXC','gerenciador-exclusao','EXC.PEDIDOS.LISTAR'],['TRP','gerenciador-trancamento-parcial','TRP.PEDIDOS.LISTAR'],['MIX','gerenciador-intercambio','MIX.PEDIDOS.LISTAR'],['COL','diplomas','DIP.RESUMO.CONSULTAR'],['BUSP','gerenciador-busp','BUSP.PEDIDOS.LISTAR'],['BUSP_FIN','painel-financeiro','BUSP.FINANCEIRO.LISTAR',{aba:'pendentes'}]];
const servicosDa=conta=>SERVICOS_EQUIPE.filter(([,menu])=>podeAbrirEquipe(conta,menu));
export const elegivelCentral=conta=>Boolean(conta&&((conta.portal==='EQUIPE'&&servicosDa(conta).length)||conta.portal==='ALUNO'));
const publicoDa=conta=>conta?.portal==='ALUNO'?'ALUNO':'EQUIPE';

export function criarControleNotificacoes({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,aoMudar=()=>{},podeLer=()=>true,paginaLe=()=>null,aoMudarFila=()=>{},agora=()=>Date.now()}={}){
 let conta=null,consulta=0,ultima=0,relogio=null;
 let s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};
 const publicar=()=>{const opcoes={visto:lerVisto(conta),agora:agora()};s.tarefas=s.publico==='ALUNO'?novidadesAluno(s.resumo,opcoes):s.filas?tarefasDaFila(s.filas,opcoes):[...tarefasAtendimento(s.resumo,opcoes),...tarefasAtendimento(s.resumoHab,opcoes),...tarefasAtendimento(s.resumoExc,opcoes),...tarefasAtendimento(s.resumoTrp,opcoes),...tarefasAtendimento(s.resumoMix,opcoes),...tarefasAtendimento(s.resumoCol,opcoes),...tarefasAtendimento(s.resumoBusp,opcoes),...tarefasAtendimento(s.resumoBuspFin,opcoes)];aoMudar(s);};
 function parar(){clearInterval(relogio);relogio=null;}
 function zerar(){consulta++;parar();ultima=0;s={ativo:false,carregando:false,erro:'',resumo:null,tarefas:[]};publicar();}
 // Filas por pessoa (etapa 1B). De dois em dois minutos só pergunta se algo
 // mudou (uma marca, barata: a cota diária do banco conta linhas) e relê apenas
 // quando mudou. O que a página da Central já está mostrando quem lê é ela, e
 // chega aqui por receberFilas.
 const op=async(codigo,dados)=>(await api.operacao(codigo,dados)).resultado;
 async function lerFilas(forcar){
  const partes=filas().chefia?['minha','painel']:['minha'],referencia=partes.at(-1),pagina=paginaLe(),f={minha:null,painel:null,...s.filas},setor=f.painel?.setor;
  let faltam=partes.filter(p=>!f[p]);
  if(f[referencia]&&(!forcar||pagina)){
   const {marca}=await op('ATE.NOVIDADE.CONSULTAR',referencia==='painel'?{setor}:{});
   if(marca!==(f.vista??f[referencia].marca)){faltam=partes;if(pagina)aoMudarFila();if(pagina===referencia)f.vista=marca;}
  }else if(forcar)faltam=partes;
  // Os e-mails de cada um vêm na leitura da própria fila, que o painel não relê.
  if(forcar&&pagina==='painel')faltam=[...new Set([...faltam,'minha'])];
  await Promise.all(faltam.filter(p=>p!==pagina).map(async p=>{f[p]=p==='minha'?await op('ATE.FILA.MINHA',{situacao:'FAZER'}):await op('ATE.PAINEL.CONSULTAR',setor?{setor}:{});if(p===referencia)delete f.vista;}));
  return f;
 }
 async function atualizar({forcar=false}={}){
  if(!api||!s.ativo||!podeLer())return;if(!forcar&&agora()-ultima<ESPERA_MINIMA)return;
  if(s.publico!=='ALUNO'&&filas().ligada&&(verComo()||filas().semPessoa)){if(filas().semPessoa){s.filas={minha:null,painel:null};publicar();}return;}
  const chamada=++consulta;ultima=agora();s.carregando=true;aoMudar(s);
  try{if(s.publico==='ALUNO'){const r=await api.operacao('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:0,estado:''});if(chamada!==consulta)return;s.resumo=r.resultado??null;}
   else if(filas().ligada){const f=await lerFilas(forcar);if(chamada!==consulta)return;s.filas=f;const lido=f.minha??f.painel;s.resumo=lido?{atualizado_em:new Date(agora()).toISOString()}:s.resumo;}
   else{s.filas=null;const lidos={};for(const [sv,,op,dados] of servicosDa(conta)){let r;
     // A habilitação não derruba a central do trancamento se ainda não estiver no ambiente.
     try{r=await api.operacao(op,dados??(sv==='COL'?{}:{resumo:true}));if(sv.startsWith('BUSP')&&r?.resultado)r={resultado:{...r.resultado,servico:sv}};}catch(e){if(sv==='TRT'||['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo))throw e;r={resultado:null};}
     if(chamada!==consulta)return;lidos[sv]=r.resultado??null;}
    s.resumo=lidos.TRT??null;s.resumoHab=lidos.HAB??null;s.resumoExc=lidos.EXC??null;s.resumoTrp=lidos.TRP??null;s.resumoMix=lidos.MIX??null;s.resumoCol=lidos.COL??null;s.resumoBusp=lidos.BUSP??null;s.resumoBuspFin=lidos.BUSP_FIN??null;}
   s.erro='';}
  catch(e){if(chamada!==consulta)return;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA','ALUNO_NAO_CADASTRADO'].includes(e.codigo)){zerar();return;}s.erro=s.publico==='ALUNO'?'Não foi possível consultar seus pedidos agora.':'Não foi possível consultar as pendências agora.';}
  finally{if(chamada===consulta){s.carregando=false;publicar();}}
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{conta=null;zerar();});
 globalThis.addEventListener?.('gradip-atendimento-alterado',()=>{void atualizar({forcar:true});});
 globalThis.addEventListener?.('gradip-ver-como',()=>{if(!verComo())void atualizar({forcar:true});});
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='visible')void atualizar();});
 return {
  estado:()=>s,
  atualizar,
  // As filas foram ligadas ou desligadas: esquece o que tinha e lê de novo.
  filasMudaram(){if(s.publico==='ALUNO')return;s.filas=null;s.resumo=null;void atualizar({forcar:true});},
  // O que a página da Central acabou de ler, para não ler duas vezes.
  receberFilas({minha,painel}){if(!s.ativo||s.publico==='ALUNO'||verComo())return;const {vista,...f}={minha:null,painel:null,...s.filas};s.filas={...f,...(minha?{minha}:{}),...(painel?{painel}:{}),...(vista&&!(filas().chefia?painel:minha)?{vista}:{})};s.resumo={atualizado_em:new Date(agora()).toISOString()};publicar();},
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
  marcarVisto(){const marco=s.publico==='ALUNO'?ultimaDecisaoAluno(s.resumo):[s.resumo?.pendente_mais_recente_em,s.resumoHab?.pendente_mais_recente_em,s.resumoExc?.pendente_mais_recente_em,s.resumoTrp?.pendente_mais_recente_em,s.resumoMix?.pendente_mais_recente_em].filter(Boolean).sort().at(-1);if(!s.ativo||!marco)return;const atual=lerVisto(conta);if(!atual||marco>atual){gravarVisto(conta,marco);publicar();}},
 };
}
