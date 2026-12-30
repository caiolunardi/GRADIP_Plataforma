import {trtConfig} from './trancamento-total.js';
import {rotulosPeriodo,periodoAluno,periodoIntercambio,formularioAberto} from '../../shared/formularios-periodos.mjs';

// Pedido novo (24/12/2026): o catálogo público separa os formulários em
// "Disponíveis agora" e "Fora do período". Quem está fora do período aparece,
// com as datas, e não abre. Sem resposta do catálogo, nenhum abre.
const NATIVOS=['trancamento-total','abertura-form','exclusao-form','trancamento-parcial','busp-form','colacao-form'];
const instante=x=>x===null||x===undefined||Number.isFinite(Date.parse(x));

export function criarControleCatalogo({config=trtConfig,fetchImpl=globalThis.fetch}={}){
 let host,abort,geracao=0,consulta=0,timer;
 const cartao=id=>host?.querySelector(`[data-aluno-servico][data-id="${id}"]`);
 function abrir(item,aberto){
  if(aberto){item.setAttribute('href',item.dataset.href);item.removeAttribute('aria-disabled');item.removeAttribute('role');}
  else{item.removeAttribute('href');item.setAttribute('aria-disabled','true');item.setAttribute('role','link');}
 }
 function escrever(item,selo,periodo){item.querySelector('.aluno-service-status').textContent=selo;item.querySelector('[data-servico-periodo]').textContent=periodo;}
 // Só troca de lugar quem mudou de situação: a pessoa não perde o foco nem o
 // ponto da página quando a aba volta e o período é conferido de novo.
 function colocar(item,grupo){
  const li=item.closest('[data-ordem]'),destino=host.querySelector(`[data-aluno-grupo="${grupo}"] [data-aluno-lista]`);
  if(li.parentElement===destino)return;
  const foco=item.ownerDocument.activeElement===item,ordem=Number(li.dataset.ordem);
  destino.insertBefore(li,[...destino.children].find(x=>Number(x.dataset.ordem)>ordem)??null);
  if(foco)item.focus({preventScroll:true});
 }
 function arrumarGrupos(){for(const g of host.querySelectorAll('[data-aluno-grupo]'))g.hidden=!g.querySelector('[data-ordem]:not([hidden])');}
 function indisponivel(){
  if(!host)return;host.dataset.catalogo='falha';
  for(const item of host.querySelectorAll('[data-aluno-servico]')){abrir(item,false);escrever(item,'Situação indisponível','');}
  host.querySelector('[data-catalogo-falha]').hidden=false;host.querySelector('[data-catalogo-status]').textContent='Não foi possível consultar os períodos. Tente de novo em alguns instantes.';
 }
 async function carregar(){const stamp=geracao,n=++consulta;clearTimeout(timer);
  try{const url=new URL(config.api,globalThis.location?.origin);if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error();
   const r=await fetchImpl(url.origin+'/api/catalogo/formularios',{credentials:'omit',cache:'no-store'}),c=await r.json();if(stamp!==geracao||n!==consulta)return;
   if(!r.ok||c.leitura!=='OK'||!Array.isArray(c.formularios)||!Number.isFinite(Date.parse(c.agora)))throw new Error();
   if(c.formularios.filter(f=>f?.id==='trancamento-total').length!==1)throw new Error();
   for(const f of c.formularios)if(!Object.hasOwn(rotulosPeriodo,f?.estado)||typeof f.visivel!=='boolean'||!['CONTINUO','SAZONAL',null,undefined].includes(f.regime)||![f.proxima_abertura,f.proximo_encerramento,f.encerra_em].every(instante))throw new Error();
   const achar=id=>c.formularios.find(f=>f.id===id);
   for(const id of NATIVOS){const f=achar(id),item=cartao(id);if(!item)continue;
    const aberto=Boolean(f)&&formularioAberto(f.estado);item.closest('[data-ordem]').hidden=f?.visivel===false;abrir(item,aberto);
    escrever(item,f?.estado==='ENSAIO_RESTRITO'?rotulosPeriodo.ENSAIO_RESTRITO:aberto?'Aberto':'Indisponível',periodoAluno(f??{estado:'SEM_CONFIGURACAO'}));
    colocar(item,aberto?'abertos':'fechados');
   }
   // Intercambistas: um cartão para as duas janelas, que são independentes.
   const partes=[['intercambio-inclusao','Inclusão','Add'],['intercambio-exclusao','Exclusão','Drop']].map(([id,pt,en])=>({f:achar(id)??{estado:'SEM_CONFIGURACAO',visivel:true},pt,en})),mix=cartao('intercambio-form');
   if(mix){const aberto=partes.some(p=>formularioAberto(p.f.estado)),visiveis=partes.filter(p=>p.f.visivel!==false),doc=mix.ownerDocument;
    mix.closest('[data-ordem]').hidden=!visiveis.length;abrir(mix,aberto);escrever(mix,aberto?'Aberto / Open':'Indisponível / Closed','');
    mix.querySelector('[data-servico-periodo]').append(...visiveis.flatMap(p=>{const [pt,en]=periodoIntercambio(p.f),a=doc.createElement('span'),b=doc.createElement('span');a.textContent=`${p.pt}: ${pt}`;b.lang='en';b.textContent=`${p.en}: ${en}`;return [a,b];}));
    colocar(mix,'intercambistas');
   }
   const outros=host.querySelector('[data-outros-assuntos]');if(outros)outros.hidden=c.outros_assuntos!==true;
   arrumarGrupos();host.dataset.catalogo='pronto';host.querySelector('[data-catalogo-falha]').hidden=true;host.querySelector('[data-catalogo-status]').textContent='';
   // Confere de novo no instante em que alguma janela abre ou fecha.
   const agora=Date.parse(c.agora),espera=Math.min(...c.formularios.flatMap(f=>[f.proxima_abertura,f.encerra_em]).filter(Boolean).map(x=>Date.parse(x)-agora+1).filter(x=>x>0));
   if(Number.isFinite(espera))timer=setTimeout(()=>{void carregar();},Math.max(50,Math.min(espera,86400000)));
  }catch{if(stamp===geracao&&n===consulta)indisponivel();}
 }
 return{montar(el){if(el===host)return;abort?.abort();clearTimeout(timer);geracao++;consulta++;host=el;if(!host||!config.api)return;abort=new AbortController();const o={signal:abort.signal};
  host.addEventListener('click',e=>{if(e.target.closest('[data-catalogo-atualizar]'))void carregar();},o);
  host.ownerDocument.addEventListener('visibilitychange',()=>{if(!host.ownerDocument.hidden)void carregar();},o);globalThis.addEventListener('focus',()=>{void carregar();},o);void carregar();
 }};
}
