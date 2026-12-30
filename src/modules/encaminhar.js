// Movimentar pedidos (Chamados, etapa 1B): uma só janela, usada pela Central,
// pelos gerenciadores e pelo arrastar e soltar. Grava pelo servidor, que
// confere tudo de novo, e oferece "Desfazer" por oito segundos (TRA-R06).
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {criarGravador,dataHora} from '../ui/ate.js';
import {renderEncaminhar,renderHistorico,renderDesfazer,plural} from '../ui/encaminhar.js';
import {verComo} from './filas-estado.js';

export const SEGUNDOS_PARA_DESFAZER=8;
export const LIMITE_DO_LOTE=100;
const DISPUTA=new Set(['VERSAO_SUPERADA','PEDIDO_COM_RESPONSAVEL','PEDIDO_SEM_RESPONSAVEL','MESMO_RESPONSAVEL']);
const MENSAGENS={
 TRANSPORTE:'Não foi possível confirmar a gravação. Tente de novo: se a primeira tentativa entrou, nada se repete.',
 VERSAO_SUPERADA:'Alguém mexeu neste pedido enquanto a janela estava aberta. Nada foi gravado. Feche, confira a lista e tente de novo.',
 PEDIDO_NAO_ENCONTRADO:'Este pedido não está mais ao seu alcance: pode ter passado para outra pessoa. Nada foi gravado.',
 PEDIDO_COM_RESPONSAVEL:'Outra pessoa da chefia já deu um responsável a este pedido. Nada foi gravado.',PEDIDO_SEM_RESPONSAVEL:'Este pedido ficou sem responsável nesse meio-tempo. Nada foi gravado.',
 PEDIDO_CONCLUIDO:'Há pedido que já foi concluído. Nada foi gravado.',MESMO_RESPONSAVEL:'Há pedido que já está com essa pessoa. Nada foi gravado.',
 PESSOA_SEM_ACESSO:'Essa pessoa não atende este serviço: precisa de vínculo no setor e da permissão de alterar, em Comunidade IPUSP. Nada foi gravado.',
 SETORES_DIFERENTES:'Os pedidos são de setores diferentes. Mova um setor de cada vez.',EXIGE_CHEFIA:'Só a chefia do setor pode fazer isto.',SOMENTE_RESPONSAVEL_OU_CHEFIA:'Só quem está com o pedido ou a chefia pode transferir.',
 LOTE_GRANDE_DEMAIS:`Mova até ${LIMITE_DO_LOTE} pedidos de cada vez.`,TEMPO_ESGOTADO:'O prazo para desfazer terminou. Se for preciso, transfira de volta.',FILAS_DESLIGADAS:'As filas por pessoa foram desligadas. Recarregue a página.',
 VER_COMO_SO_LEITURA:'Você está só olhando como outra pessoa. Saia dessa visão para fazer alterações.',SESSAO_AUSENTE:'Sua sessão terminou. Entre de novo para continuar.',SESSAO_INVALIDA:'Sua sessão terminou. Entre de novo para continuar.',
};
// Duas pessoas no mesmo pedido: quem chegou depois lê quem mexeu, o que fez e a
// que horas (C-01), quando ainda alcança o pedido.
export function quemMexeu(h){
 const m=h?.movimentos?.[0];if(!m)return '';const quem=m.autor??(m.autoridade==='SISTEMA'?'O portal':'Alguém de outro setor'),onde=h.atual?.responsavel?`está com ${h.atual.responsavel}`:'está sem responsável';
 return `${quem} mexeu neste pedido em ${dataHora(m.quando)}, e agora ele ${onde}. Nada foi gravado.`;
}
export const mensagemDeMovimento=e=>MENSAGENS[e?.codigo]??e?.message??'Não foi possível concluir.';
// A operação certa para o que se pede. Um pedido sem responsável é atribuído;
// com responsável, transferido ou devolvido; vários, num lote só da chefia.
export function operacaoDeMovimento(itens,destino,{com,recado=''}){
 const dados=itens.map(({origem,id,servico,versao})=>({origem,id,servico,versao:Number(versao)})),texto=recado.trim(),extra=texto?{recado:texto}:{};
 if(dados.length>1)return ['ATE.LOTE.MOVER',{itens:dados,pessoa_id:destino,...extra}];
 if(destino===null)return ['ATE.ITEM.DEVOLVER',{...dados[0],...extra}];
 return [com?'ATE.ITEM.TRANSFERIR':'ATE.ITEM.ATRIBUIR',{...dados[0],pessoa_id:destino,...extra}];
}
const nomeCurto=x=>x?.trim().split(/\s+/)[0]??'a pessoa';
export function textoDoMovimento(itens,destino,{nome,eu=false,chefia=true}={}){
 const n=itens.length,quem=n===1?(itens[0].nome?`O pedido de ${itens[0].nome}`:'O pedido'):plural(n,'pedido','pedidos'),passou=n===1?'passou':'passaram',ficou=n===1?'ficou':'ficaram';
 if(destino===null)return n===1&&!chefia?`${quem} voltou para a chefia.`:`${quem} ${ficou} sem responsável.`;
 return eu?`${quem} ${ficou} com você.`:`${quem} ${passou} para ${nome??'a pessoa escolhida'}.`;
}

export function criarMovimentos({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,doc=globalThis.document,agora=()=>Date.now()}={}){
 let caixa=null,barra=null,j=null,desfazer=null,relogio=null,volta=null;
 const gravar=api?criarGravador(api):null;
 const avisar=detail=>{globalThis.dispatchEvent?.(new CustomEvent('gradip-pedido-movido',{detail}));globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));};
 function espaco(){if(!caixa?.isConnected){caixa=doc.createElement('div');caixa.className='enc-espaco';caixa.dataset.encJanela='';(doc.querySelector('.app-shell')??doc.body).append(caixa);ligar(caixa);}return caixa;}
 function pintar(foco){const el=espaco();el.innerHTML=j?(j.tipo==='historico'?renderHistorico(j):renderEncaminhar(j)):'';if(foco)(el.querySelector(foco)??el.querySelector('.ficha-modal-caixa'))?.focus();}
 function fechar(){if(j?.busy)return;j=null;pintar();const v=volta;volta=null;if(v?.isConnected)v.focus();}

 // ---- Desfazer ----
 function mostrar(texto,execucao=null){
  clearTimeout(relogio);desfazer={texto,execucao,busy:false};
  if(!barra?.isConnected){barra=doc.createElement('div');barra.className='filas-desfazer';barra.setAttribute('role','status');(doc.querySelector('.app-shell')??doc.body).append(barra);ligar(barra);
   // Parado enquanto o mouse ou o foco está no aviso (WCAG 2.2.1).
   for(const ev of ['mouseenter','focusin'])barra.addEventListener(ev,()=>clearTimeout(relogio));for(const ev of ['mouseleave','focusout'])barra.addEventListener(ev,contar);}
  barra.hidden=false;barra.innerHTML=renderDesfazer(desfazer);contar();
 }
 function contar(){clearTimeout(relogio);relogio=setTimeout(esconder,SEGUNDOS_PARA_DESFAZER*1000);}
 function esconder(){clearTimeout(relogio);desfazer=null;if(barra){barra.hidden=true;barra.innerHTML='';}}
 async function voltarAtras(){
  if(!desfazer?.execucao||desfazer.busy)return;desfazer.busy=true;clearTimeout(relogio);barra.innerHTML=renderDesfazer(desfazer);
  try{await gravar('ATE.ITEM.DESFAZER',{execucao:desfazer.execucao});mostrar('Desfeito. Tudo voltou para onde estava.');avisar({desfeito:true});}
  catch(e){mostrar(e.codigo==='VERSAO_SUPERADA'?'Não deu para desfazer: alguém já mexeu no pedido depois.':mensagemDeMovimento(e));avisar({desfeito:false});}
 }

 // ---- Gravar ----
 // Devolve {ok} ou {erro,codigo}. Quem chama mostra o erro no lugar certo.
 async function mover(itens,destino,{com=true,recado='',nome,eu=false,chefia=true}={}){
  if(verComo())return {ok:false,codigo:'VER_COMO_SO_LEITURA',erro:MENSAGENS.VER_COMO_SO_LEITURA};
  const [operacao,dados]=operacaoDeMovimento(itens,destino,{com,recado});
  try{const r=await gravar(operacao,dados);mostrar(textoDoMovimento(itens,destino,{nome,eu,chefia}),r.execucao);avisar({itens,destino});return {ok:true};}
  catch(e){
   let erro=mensagemDeMovimento(e);
   if(itens.length===1&&DISPUTA.has(e.codigo)){const {origem,id,servico}=itens[0];try{erro=quemMexeu((await api.operacao('ATE.ITEM.HISTORICO',{origem,id,servico})).resultado)||erro;}catch{/* não alcança mais: fica a frase geral */}}
   return {ok:false,codigo:e.codigo,erro};
  }
 }

 // ---- Janela ----
 async function abrir(itens,{com=true,chefia=false}={}){
  if(!api||!itens.length)return;volta=doc.activeElement;const minha=j={tipo:'encaminhar',itens,com,chefia,carregando:true,para:null,recado:''};pintar('.ficha-modal-caixa');
  try{const r=await api.operacao('ATE.DESTINO.LISTAR',{servicos:[...new Set(itens.map(i=>i.servico))].sort()});if(j!==minha)return;j.pessoas=r.resultado.pessoas;}
  catch(e){if(j!==minha)return;j.erro=mensagemDeMovimento(e);j.pessoas=[];}
  j.carregando=false;pintar('.enc-pessoa');
 }
 async function verHistorico(item){
  if(!api)return;volta=doc.activeElement;const minha=j={tipo:'historico',nome:item.nome,carregando:true};pintar('.ficha-modal-caixa');
  try{const r=await api.operacao('ATE.ITEM.HISTORICO',{origem:item.origem,id:item.id,servico:item.servico});if(j!==minha)return;j.historico=r.resultado;}
  catch(e){if(j!==minha)return;j.erro=mensagemDeMovimento(e);}
  j.carregando=false;pintar('.ficha-modal-caixa');
 }
 async function passarPara(para){
  if(!j||j.busy||j.carregando||j.tipo!=='encaminhar')return;const minha=j,destino=para==='NINGUEM'?null:para,p=j.pessoas.find(x=>x.id===destino);if(destino&&!p)return;
  j.para=para;j.busy=true;j.erro='';pintar();
  const r=await mover(j.itens,destino,{com:j.com,recado:j.recado,nome:p?.nome,eu:Boolean(p?.eu),chefia:j.chefia});if(j!==minha)return;
  j.busy=false;if(r.ok){j=null;volta=null;pintar();return;}
  j.erro=r.erro;pintar('[data-enc-erro]');if(r.codigo!=='TRANSPORTE')globalThis.dispatchEvent?.(new CustomEvent('gradip-movimento-recusado',{detail:{itens:j.itens,codigo:r.codigo}}));
 }
 const doBotao=b=>({origem:b.dataset.origem,id:b.dataset.id,servico:b.dataset.servico,versao:Number(b.dataset.versao),nome:b.dataset.nome||undefined});
 function clique(e){
  const b=e.target.closest?.('[data-enc]');
  if(!b){if(j&&caixa?.contains(e.target)&&e.target.closest('[data-trt="voltar"]'))fechar();return;}
  if(b.disabled)return;const a=b.dataset.enc;
  if(a==='abrir')void abrir([doBotao(b)],{com:b.dataset.com==='1',chefia:b.dataset.chefia==='1'});
  else if(a==='historico')void verHistorico(doBotao(b));
  else if(a==='para')void passarPara(b.dataset.para);
  else if(a==='fechar')fechar();else if(a==='desfazer')void voltarAtras();else if(a==='dispensar')esconder();
 }
 // Os cliques das janelas desta parte ficam nela: a ficha que está por baixo
 // não pode fechar nem gravar junto.
 function ligar(el){
  el.addEventListener('click',e=>{e.stopPropagation();clique(e);});
  el.addEventListener('input',e=>{if(j&&e.target.name==='recado')j.recado=e.target.value;});
  el.addEventListener('toggle',e=>{if(j&&e.target.matches?.('.enc-recado'))j.recadoAberto=e.target.open;},true);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();fechar();return;}
   const nomes=[...el.querySelectorAll('.enc-pessoa')],i=nomes.indexOf(doc.activeElement),passo={ArrowDown:1,ArrowUp:-1}[e.key];if(i>=0&&passo){e.preventDefault();nomes[Math.max(0,Math.min(nomes.length-1,i+passo))].focus();}});
 }
 // Botões nas fichas dos gerenciadores (faixaAtendimento).
 doc?.addEventListener?.('click',clique);
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{j=null;if(caixa)pintar();esconder();});
 return {abrir,mover,verHistorico,mostrar,aberta:()=>Boolean(j),agora};
}
