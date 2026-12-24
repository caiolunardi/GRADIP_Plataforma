import {trtConfig} from './trancamento-total.js';
import {rotulosPeriodo} from '../../shared/formularios-periodos.mjs';
import {seloComposto} from '../../shared/intercambio-selo.mjs';
import {textoReabertura} from '../../shared/intercambio-texto.mjs';
import {filtrarServicosAluno} from '../ui/aluno-secoes.js';
// Formulários integrados ao portal com selo de prazo: TT (B1), HAB (B2), EXC (B4),
// TRP (B5), 2ª via do BUSP (B8) e Colação (B7). Card fora desta lista fica em "Consultando prazo…".
const NATIVOS=['trancamento-total','abertura-form','exclusao-form','trancamento-parcial','busp-form','colacao-form'];
export function criarControleCatalogo({config=trtConfig,fetchImpl=globalThis.fetch}={}){
 let host,abort,geracao=0,consulta=0,timer;
 const data=v=>new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
 function indisponivel(){for(const item of NATIVOS.map(id=>host?.querySelector(`[data-aluno-servico][data-id="${id}"]`)).filter(Boolean)){item.setAttribute('aria-disabled','true');item.querySelector('.aluno-service-status').textContent='Situação indisponível';item.querySelector('[data-servico-periodo]').textContent='Atualize a situação para consultar a abertura.';}const aviso=host?.querySelector('[data-catalogo-status]');if(aviso)aviso.textContent='Não foi possível consultar os períodos de recebimento.';}
 async function carregar(){const stamp=geracao,n=++consulta;clearTimeout(timer);
  try{const url=new URL(config.api,globalThis.location?.origin);if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error();
   const r=await fetchImpl(url.origin+'/api/catalogo/formularios',{credentials:'omit',cache:'no-store'}),c=await r.json();if(stamp!==geracao||n!==consulta)return;
   if(!r.ok||c.leitura!=='OK'||!Array.isArray(c.formularios)||!Number.isFinite(Date.parse(c.agora)))throw new Error();
   const nativos=c.formularios.filter(f=>f?.id==='trancamento-total');if(nativos.length!==1)throw new Error();const f0=nativos[0];if(!['CONTINUO','SAZONAL',null].includes(f0.regime)||[f0.proxima_abertura,f0.encerra_em].some(x=>x!==null&&x!==undefined&&!Number.isFinite(Date.parse(x))))throw new Error();
   let limite=Infinity;
   for(const f of c.formularios){const item=Array.from(host.querySelectorAll('[data-aluno-servico]')).find(e=>e.dataset.id===f.id);if(!item||!NATIVOS.includes(f.id))continue;
    if(!Object.hasOwn(rotulosPeriodo,f.estado)||typeof f.visivel!=='boolean')throw new Error();
    item.dataset.catalogoOculto=String(!f.visivel);item.setAttribute('aria-disabled',String(!['ABERTO','ENSAIO_RESTRITO'].includes(f.estado)));
    // Sem período cadastrado, o formulário fica indisponível (decisão de 24/12/2026).
    const semPeriodo=['SEM_PERIODO','SEM_CONFIGURACAO'].includes(f.estado);
    item.querySelector('.aluno-service-status').textContent=semPeriodo?'Indisponível':rotulosPeriodo[f.estado];
    item.querySelector('[data-servico-periodo]').textContent=f.estado==='PROGRAMADO'&&f.proxima_abertura?'Abre em '+data(f.proxima_abertura):f.encerra_em?'Recebe até '+data(f.encerra_em):f.estado==='ENSAIO_RESTRITO'?'Envio de apresentação reservado à administração.':semPeriodo?'Sem período de recebimento definido.':'';
    for(const x of [f.proxima_abertura,f.encerra_em])if(x&&Date.parse(x)>=Date.parse(c.agora))limite=Math.min(limite,Date.parse(x)-Date.parse(c.agora)+1);
   }
   const inc=c.formularios.find(f=>f?.id==='intercambio-inclusao'),exc=c.formularios.find(f=>f?.id==='intercambio-exclusao'),card=host.querySelector('[data-aluno-servico][data-id="intercambio-form"]');
   if(card&&inc&&exc){const aberto=e=>['ABERTO','ENSAIO_RESTRITO'].includes(e);const reabre=[inc,exc].filter(f=>!aberto(f.estado)&&f.proxima_abertura).map(f=>f.proxima_abertura).sort()[0]??null;const selo=seloComposto({inclusao:aberto(inc.estado),exclusao:aberto(exc.estado),reabre});card.setAttribute('aria-disabled',String(!selo.aberto));const status=card.querySelector('.aluno-service-status');if(status)status.textContent=selo.statusTexto;const periodo=card.querySelector('[data-servico-periodo]');if(periodo)periodo.textContent=[selo.statusTextoEn,selo.reabre?textoReabertura(data(selo.reabre)):''].filter(Boolean).join(' · ');}
   filtrarServicosAluno(host,host.querySelector('[data-aluno-search]')?.value??'');const aviso=host.querySelector('[data-catalogo-status]');if(aviso)aviso.textContent='Situação consultada em '+data(c.agora)+'.';
   if(Number.isFinite(limite))timer=setTimeout(()=>{void carregar();},Math.max(50,Math.min(limite,86400000)));
  }catch{if(stamp===geracao&&n===consulta)indisponivel();}
 }
 return{montar(el){if(el===host)return;abort?.abort();clearTimeout(timer);geracao++;consulta++;host=el;if(!host||!config.api)return;abort=new AbortController();const o={signal:abort.signal};
  host.addEventListener('click',e=>{if(e.target.closest('[data-catalogo-atualizar]'))void carregar();if(e.target.closest('[data-aluno-servico][aria-disabled="true"]'))e.preventDefault();},o);
  host.ownerDocument.addEventListener('visibilitychange',()=>{if(!host.ownerDocument.hidden)void carregar();},o);globalThis.addEventListener('focus',()=>{void carregar();},o);void carregar();
 }};
}
