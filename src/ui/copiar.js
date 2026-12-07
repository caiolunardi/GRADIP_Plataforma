// Nº USP e código de disciplina copiáveis no portal dos servidores (pedido
// do responsável em 07/12/2026, como no app de Pessoas do Apps Script): um
// clique no valor copia para a área de transferência e avisa "copiado".
// Só as telas da equipe usam estes rótulos; o portal do aluno não muda.
import {esc} from './escape.js';
import {createToastController} from './toast.js';

const ROTULOS={nusp:['número USP','Número USP copiado para a área de transferência.'],codigo:['código da disciplina','Código da disciplina copiado para a área de transferência.']};
// Código de disciplina da USP: três letras e quatro dígitos (ex.: PSA0101).
export const CODIGO_DISCIPLINA=/\b[A-Z]{3}\d{4}\b/g;

export function copiavel(valor,tipo='nusp'){
 const v=String(valor??'').trim();if(!v)return '';
 const [nome]=ROTULOS[tipo]??ROTULOS.nusp;
 return `<button type="button" class="copiavel mono" data-copiar="${esc(v)}" data-copiar-tipo="${tipo==='codigo'?'codigo':'nusp'}" title="Copiar ${nome}" aria-label="${esc(v)}, copiar ${nome}">${esc(v)}</button>`;
}
export const nuspCopiavel=v=>copiavel(v,'nusp');
export const codigoCopiavel=v=>copiavel(v,'codigo');
// Texto livre com códigos de disciplina (ex.: "PSA0101 — turma A; PSE0202"):
// escapa tudo e transforma cada código num rótulo copiável.
export function codigosCopiaveis(texto){
 const s=String(texto??'');let out='',i=0;
 for(const m of s.matchAll(CODIGO_DISCIPLINA)){out+=esc(s.slice(i,m.index))+codigoCopiavel(m[0]);i=m.index+m[0].length;}
 return out+esc(s.slice(i));
}

async function escrever(texto,doc){
 try{if(globalThis.navigator?.clipboard?.writeText){await globalThis.navigator.clipboard.writeText(texto);return true;}}catch{}
 // Sem a API (página fora de HTTPS ou permissão negada): cópia pela seleção.
 try{const t=doc.createElement('textarea');t.value=texto;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';doc.body.append(t);t.select();const ok=doc.execCommand?.('copy');t.remove();return Boolean(ok);}catch{return false;}
}

export function instalarCopia(doc=globalThis.document){
 if(!doc||doc.__gradipCopia)return;doc.__gradipCopia=true;
 const toast=createToastController(()=>doc.getElementById('toast'));
 doc.addEventListener('click',async e=>{
  const b=e.target?.closest?.('[data-copiar]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  const foco=doc.activeElement,ok=await escrever(b.dataset.copiar,doc);
  if(foco&&foco!==doc.activeElement&&foco.isConnected)foco.focus?.({preventScroll:true});
  const [,msg]=ROTULOS[b.dataset.copiarTipo]??ROTULOS.nusp;
  toast.show(ok?msg:'Não foi possível copiar. Selecione o valor e copie manualmente.',{kind:ok?'status':'alert',duration:2500});
  if(ok){b.dataset.copiado='true';setTimeout(()=>{delete b.dataset.copiado;},1500);}
 },true);
}
instalarCopia();
