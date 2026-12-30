// Registrar em nome de alguém (Chamados, etapa 2; DIS-R07): balcão, telefone ou
// WhatsApp. O pedido fica com quem registrou, e a autoria fica gravada.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {avisarOutrasJanelas} from '../ui/ficha-modal.js';
import {renderRegistrar} from '../ui/chamado-registrar.js';
import {textoDaRecusa,LIMITE_DO_RESUMO} from '../ui/chamado-textos.js';
import {verComo} from './filas-estado.js';

const MENSAGENS={PEDIDO_PROPRIO:'Esta pessoa é você. Para um pedido seu, use o portal do aluno.',PESSOA_INEXISTENTE:'Esse cadastro não está mais ativo. Escolha outra pessoa.',ASSUNTO_INDISPONIVEL:'Esse assunto não está mais ativo. Escolha outro.',PEDIDO_EXISTENTE:'Este pedido já foi registrado.',EXIGE_CHEFIA:'Você não tem permissão para registrar neste assunto.',PEDIDO_NAO_ENCONTRADO:'Você não tem permissão para registrar neste assunto.',PERFIL_SEM_OPERACAO:'Você não tem permissão para registrar pedidos. A chefia libera em Comunidade IPUSP.',CHAMADOS_DESLIGADOS:'“Outros assuntos” foi desligado. Recarregue a página.',CAMPO_INVALIDO:'Confira os campos e tente de novo.'};
const mensagem=e=>e?.codigo==='TRANSPORTE'?'Não deu para confirmar se registrou. Tente de novo: nada se repete.':textoDaRecusa(e,MENSAGENS);
// O resumo é o começo do que foi escrito, cortado numa palavra.
export function resumoDoTexto(texto){
 const l=texto.trim().replace(/\s+/g,' ');if(l.length<=LIMITE_DO_RESUMO)return l;
 const corte=l.slice(0,LIMITE_DO_RESUMO-1),fim=corte.lastIndexOf(' ');return (fim>60?corte.slice(0,fim):corte)+'…';
}
export function validarRegistro(s){
 const e={};if(!s.pessoa&&(s.nome??'').trim().length<2)e.nome='Diga quem pediu.';if((s.mensagem??'').trim().length<3)e.mensagem='Escreva o que a pessoa pediu.';
 if(!s.pessoa&&(s.email??'').trim()&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email.trim()))e.email='Confira o e-mail.';return e;
}
export const dadosDoRegistro=(s,id)=>({id,solicitante:s.pessoa?{pessoa_id:s.pessoa.id}:{nome:s.nome.trim(),...(s.email?.trim()?{email:s.email.trim()}:{})},assunto:s.assunto||null,resumo:(s.resumo??'').trim().length>=3?s.resumo.trim():resumoDoTexto(s.mensagem),mensagem:s.mensagem.trim(),canal:s.canal||null});

export function criarRegistro({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,doc=globalThis.document,aoRegistrar=()=>{}}={}){
 let caixa=null,aberto=false,s={},volta=null,espera=null,busca=0,vez=0;
 const op=async(codigo,dados)=>(await api.operacao(codigo,dados)).resultado;
 function espaco(){if(!caixa?.isConnected){caixa=doc.createElement('div');caixa.className='enc-espaco';(doc.querySelector('.app-shell')??doc.body).append(caixa);ligar(caixa);}return caixa;}
 function pintar(foco){const el=espaco(),antes=foco?null:captureFocus(el),y=el.querySelector('.ficha-modal-corpo')?.scrollTop??0;el.innerHTML=aberto?renderRegistrar(s):'';const c=el.querySelector('.ficha-modal-corpo');if(c)c.scrollTop=y;if(foco)(el.querySelector(foco)??el.querySelector('.ficha-modal-caixa'))?.focus();else if(antes)restoreFocus(el,antes);}
 function fechar(){if(s.ocupado)return;aberto=false;clearTimeout(espera);pintar();const v=volta;volta=null;if(v?.isConnected)v.focus();}
 async function abrir(){
  if(!api||aberto||verComo())return;volta=doc.activeElement;aberto=true;const g=++vez;s.erro='';s.tela=null;pintar('.ficha-modal-caixa');
  try{const t=await op('CHA.REGISTRO.CONSULTAR',{});if(g!==vez||!aberto)return;s.tela=t;pintar(s.pessoa?'#reg-mensagem':'#reg-nome');}catch(e){if(g===vez){s.erro=mensagem(e);pintar('[data-reg-erro]');}}
 }
 function procurar(){
  clearTimeout(espera);const termo=s.nome.trim(),n=++busca;if(termo.length<3){if(s.achadas||s.buscando){s.achadas=null;s.buscando=false;pintar();}return;}
  espera=setTimeout(async()=>{s.buscando=!s.achadas;if(s.buscando)pintar();try{const r=await op('CHA.REGISTRO.CONSULTAR',{termo});if(n!==busca)return;s.achadas=r.pessoas;}catch{if(n!==busca)return;s.achadas=[];}s.buscando=false;pintar();},300);
 }
 async function registrar(){
  if(s.ocupado)return;
  if(!s.intencao){s.erros=validarRegistro(s);if(Object.keys(s.erros).length){pintar('[aria-invalid="true"]');return;}s.intencao={execucao_id:crypto.randomUUID(),dados:dadosDoRegistro(s,crypto.randomUUID())};}
  s.ocupado=true;s.erro='';pintar();let r;
  try{r=(await api.operacao('CHA.CHAMADO.REGISTRAR',s.intencao.dados,s.intencao.execucao_id)).resultado;}
  catch(e){s.ocupado=false;s.incerto=e.codigo==='TRANSPORTE';if(!s.incerto)s.intencao=null;s.erro=mensagem(e);pintar('[data-reg-erro]');return;}
  s={};fechar();globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'CHA'});aoRegistrar(r);
 }
 function ligar(el){
  el.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest?.('[data-reg],[data-trt]');if(!b||b.disabled)return;if(b.dataset.trt==='voltar'){fechar();return;}
   if(b.dataset.reg==='pessoa'){s.pessoa=s.achadas.find(p=>p.id===b.dataset.id);s.achadas=null;s.erros={};pintar('#reg-mensagem');}
   else if(b.dataset.reg==='trocar'){s.pessoa=null;s.nome='';pintar('#reg-nome');}});
  el.addEventListener('input',e=>{const n=e.target.name;if(!n||s.incerto)return;s[n]=e.target.value;if(n==='nome')procurar();});
  el.addEventListener('change',e=>{if(e.target.name&&!s.incerto)s[e.target.name]=e.target.value;});
  el.addEventListener('submit',e=>{e.preventDefault();void registrar();});
  el.addEventListener('toggle',e=>{if(e.target.matches?.('[data-reg-mais]'))s.maisAberto=e.target.open;},true);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();fechar();}});
 }
 doc?.addEventListener?.('click',e=>{const b=e.target.closest?.('[data-registrar-chamado]');if(b&&!b.disabled)void abrir();});
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{s={};vez++;busca++;aberto=false;if(caixa)pintar();});
 return {abrir,aberta:()=>aberto,temRascunho:()=>Boolean((s.mensagem??'').trim())};
}
