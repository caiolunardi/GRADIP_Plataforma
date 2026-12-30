// Ficha do pedido em janela sobreposta (revisão de UX de 16/12/2026).
//
// O pedido deixa de abrir embaixo da lista: abre numa janela sobreposta,
// arrastável pela barra de título, com rodapé fixo para as ações. O botão
// ícone "Abrir em janela separada" leva a mesma ficha para uma janela própria do
// navegador (segundo monitor, ao lado do Júpiter). As duas janelas são do
// mesmo portal e da mesma sessão; a principal atualiza a fila quando a
// separada registra um atendimento.
//
// Tudo aqui é apresentação: as operações, permissões e conferências continuam
// nos gerenciadores e no Worker.
import {esc} from './escape.js';

export const NOME_JANELA='gradip-pedido';
const CANAL='gradip-atendimento';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const emJanelaSeparada=(hash=globalThis.location?.hash??'')=>new URLSearchParams(String(hash).split('?')[1]??'').get('janela')==='1';
export function urlJanelaPedido(rota,estado,id){
  if(!UUID.test(String(id??'')))return null;
  const e=['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(estado)?estado:'PENDENTE';
  return `${rota}?estado=${e}&pedido=${id}&janela=1`;
}

// Gerenciadores sem filtro de estado na rota (Intercambistas, BUSP).
export const urlJanelaPorId=(rota,id)=>UUID.test(String(id??''))?`${rota}?pedido=${id}&janela=1`:null;

// Abas da ficha (Histórico, Notas, E-mails ao aluno, Indeferir): só a aba
// escolhida mostra o conteúdo; as outras ficam fora da página.
export function renderAbasFicha(abas,escolhida,escopo){
  const lista=abas.filter(Boolean);if(!lista.length)return '';
  const atual=lista.some(a=>a.id===escolhida)?escolhida:lista[0].id;
  const cab=lista.map(a=>{const sel=a.id===atual;return `<button type="button" role="tab" id="${escopo}-aba-${a.id}" aria-controls="${escopo}-painel" aria-selected="${sel}" tabindex="${sel?0:-1}" data-trt="aba" data-ficha-aba="${esc(a.id)}">${esc(a.rotulo)}${a.contagem?` <span class="ficha-aba-contagem">${esc(a.contagem)}</span>`:''}</button>`;}).join('');
  const painel=lista.find(a=>a.id===atual);
  return `<div class="ficha-abas"><div class="ficha-abas-lista" role="tablist" aria-label="Mais ações do pedido">${cab}</div><div class="ficha-abas-painel" role="tabpanel" id="${escopo}-painel" aria-labelledby="${escopo}-aba-${atual}" tabindex="0">${painel.html}</div></div>`;
}

// Moldura da ficha. `corpo` e `rodape` chegam prontos (já escapados).
// `fechar` e `classe` são de quem usa a moldura fora dos gerenciadores
// (Colação e Diplomas): atributo da ação de fechar e largura própria.
export function renderFichaModal({id,kicker,titulo,subtitulo='',corpo='',rodape='',busy=false,carregando=false,janela=true,fechar:acaoFechar='',classe='',rotuloFechar='Voltar à fila'}){
  const separada=emJanelaSeparada();
  const fechar=`<button type="button" class="btn btn-secondary ficha-modal-fechar" data-trt="voltar" ${acaoFechar} aria-label="${separada?'Fechar esta janela':rotuloFechar}" title="${separada?'Fechar esta janela':rotuloFechar+' (Esc)'}" ${busy?'disabled':''}><span aria-hidden="true">×</span></button>`;
  // Ícone discreto (pedido de 16/12/2026): não disputa atenção com a ficha.
  const destacar=janela&&!separada&&!carregando?`<button type="button" class="ficha-modal-destacar" data-trt="janela" aria-label="Abrir em janela separada" title="Abrir em janela separada (para levar a outro monitor)"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><path d="M9.5 2.5h4v4M13.5 2.5 8 8M7 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:'';
  return `<div class="ficha-modal" data-ficha-modal><div class="ficha-modal-fundo" aria-hidden="true"></div><section class="panel ficha-modal-caixa${classe?' '+classe:''}" role="dialog" aria-modal="${separada?'false':'true'}" aria-labelledby="${id}-titulo" tabindex="-1" data-trt-detail aria-busy="${Boolean(busy||carregando)}"><header class="ficha-modal-cabeca" data-ficha-arrastar title="${separada?'':'Arraste pela barra de título para mover'}"><div class="ficha-modal-titulos">${kicker?`<p class="ficha-modal-kicker">${esc(kicker)}</p>`:''}<h2 id="${id}-titulo">${esc(titulo)}</h2>${subtitulo?`<p class="ficha-modal-sub">${subtitulo}</p>`:''}</div><div class="ficha-modal-botoes">${destacar}${fechar}</div></header><div class="ficha-modal-corpo">${corpo}</div>${rodape?`<footer class="ficha-modal-rodape">${rodape}</footer>`:''}</section></div>`;
}

// Dados do pedido: rótulo à esquerda e valor à direita, numa linha.
export function renderDadosFicha(linhas){
  const item=([rotulo,valor,opcoes])=>{const largo=Boolean(opcoes?.largo),classe=opcoes?.classe??'';return `<div class="ficha-dado${largo?' ficha-dado-largo':''}"><dt>${esc(rotulo)}</dt><dd${classe?` class="${esc(classe)}"`:''}>${valor}</dd></div>`;};
  return `<dl class="ficha-dados">${linhas.filter(Boolean).map(item).join('')}</dl>`;
}

// --- Comportamento compartilhado (instalado uma vez pelo portal) ---------
let instalado=false,canal=null;
const ouvintes=new Set();
export function aoMensagemAtendimento(fn){ouvintes.add(fn);return ()=>ouvintes.delete(fn);}
export function avisarOutrasJanelas(mensagem){try{canal?.postMessage(mensagem);}catch{}}
// Nas outras janelas e nesta: o pedido mudou de mãos fora do gerenciador dele.
export function avisarTodasAsJanelas(mensagem){avisarOutrasJanelas(mensagem);for(const fn of ouvintes)try{fn(mensagem);}catch{}}

let janelaRef=null;
export const janelaSeparadaAberta=()=>Boolean(janelaRef&&!janelaRef.closed);
export function abrirJanelaSeparada(url){
  if(!url)return false;
  const largura=Math.min(880,(globalThis.screen?.availWidth??900)-40),altura=Math.min(980,(globalThis.screen?.availHeight??1000)-60);
  janelaRef=globalThis.open?.(url,NOME_JANELA,`popup=yes,width=${largura},height=${altura}`)??null;
  try{janelaRef?.focus();}catch{}
  return Boolean(janelaRef);
}

export function focarJanelaSeparada(){try{janelaRef?.focus();}catch{}}

const TABULAVEIS='a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const posicao={x:0,y:0};
function aplicarPosicao(doc){doc.documentElement.style.setProperty('--ficha-dx',posicao.x+'px');doc.documentElement.style.setProperty('--ficha-dy',posicao.y+'px');}

export function instalarFichaModal(doc=globalThis.document){
  if(instalado||!doc)return;instalado=true;
  if(emJanelaSeparada())doc.documentElement.dataset.janela='pedido';
  try{canal=new BroadcastChannel(CANAL);canal.onmessage=e=>{for(const fn of ouvintes)try{fn(e.data);}catch{}};}catch{canal=null;}

  // Arrastar pela barra de título (mouse, caneta ou toque). Duplo clique
  // devolve a janela ao centro.
  let arrasto=null;
  doc.addEventListener('pointerdown',e=>{
    const cab=e.target.closest?.('[data-ficha-arrastar]');if(!cab||e.button!==0||e.target.closest('button,a,input,select,textarea')||doc.documentElement.dataset.janela==='pedido')return;
    const caixa=cab.closest('.ficha-modal-caixa');if(!caixa)return;
    const r=caixa.getBoundingClientRect();
    arrasto={id:e.pointerId,x0:e.clientX,y0:e.clientY,px:posicao.x,py:posicao.y,r};cab.setPointerCapture?.(e.pointerId);caixa.classList.add('ficha-arrastando');e.preventDefault();
  });
  doc.addEventListener('pointermove',e=>{
    if(!arrasto||e.pointerId!==arrasto.id)return;
    const w=doc.documentElement.clientWidth,h=doc.documentElement.clientHeight,{r}=arrasto;
    let dx=e.clientX-arrasto.x0,dy=e.clientY-arrasto.y0;
    // A barra de título nunca sai da tela.
    dx=Math.max(-r.left-r.width+120,Math.min(w-r.left-120,dx));dy=Math.max(-r.top,Math.min(h-r.top-56,dy));
    posicao.x=arrasto.px+dx;posicao.y=arrasto.py+dy;aplicarPosicao(doc);
  });
  const soltar=e=>{if(!arrasto||e.pointerId!==arrasto.id)return;arrasto=null;doc.querySelector('.ficha-arrastando')?.classList.remove('ficha-arrastando');};
  doc.addEventListener('pointerup',soltar);doc.addEventListener('pointercancel',soltar);
  doc.addEventListener('dblclick',e=>{if(e.target.closest?.('[data-ficha-arrastar]')&&!e.target.closest('button')){posicao.x=0;posicao.y=0;aplicarPosicao(doc);}});

  doc.addEventListener('keydown',e=>{
    // A de cima, quando há uma janela sobre a ficha (transferir, histórico).
    const caixa=[...doc.querySelectorAll('.ficha-modal-caixa')].at(-1);if(!caixa)return;
    // Esc fecha a ficha (como "Voltar à fila").
    if(e.key==='Escape'&&caixa.contains(doc.activeElement)&&doc.documentElement.dataset.janela!=='pedido'){const b=caixa.querySelector('[data-trt="voltar"]:not([disabled])');if(b){e.preventDefault();b.click();}return;}
    // Abas: setas, Home e End (padrão APG).
    const aba=e.target.closest?.('[data-ficha-aba]');
    if(aba&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      const abas=[...aba.parentElement.querySelectorAll('[data-ficha-aba]')],i=abas.indexOf(aba);
      const alvo=e.key==='Home'?abas[0]:e.key==='End'?abas.at(-1):abas[(i+(e.key==='ArrowRight'?1:-1)+abas.length)%abas.length];
      if(alvo&&alvo!==aba){e.preventDefault();alvo.click();}return;
    }
    // Foco preso na ficha enquanto ela está sobreposta à fila.
    if(e.key==='Tab'&&caixa.getAttribute('aria-modal')==='true'){
      const itens=[...caixa.querySelectorAll(TABULAVEIS)].filter(el=>!el.closest('[hidden]')&&el.getClientRects().length);
      if(!itens.length){e.preventDefault();caixa.focus();return;}
      const primeiro=itens[0],ultimo=itens.at(-1);
      if(!caixa.contains(doc.activeElement)){e.preventDefault();(e.shiftKey?ultimo:primeiro).focus();}
      else if(e.shiftKey&&(doc.activeElement===primeiro||doc.activeElement===caixa)){e.preventDefault();ultimo.focus();}
      else if(!e.shiftKey&&doc.activeElement===ultimo){e.preventDefault();primeiro.focus();}
    }
  });
}
