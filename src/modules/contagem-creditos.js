// Contagem de créditos (B6), aberta a qualquer pessoa, sem login (RC-R13). O
// portal entrega só as regras ATIVAS (GET /api/catalogo/regras) e a conta é
// feita aqui, no navegador: nada do que o aluno digita vai ao servidor nem
// fica gravado (RC-R07). O resultado é uma estimativa e não substitui a
// análise do Serviço de Graduação. Mesma conta do painel anterior
// (PainelContagemMotor).
import {trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {calcularContagem,OPERADORES} from '../../shared/regras-curriculares.mjs';
import {criarCerebro} from '../../extensao/bridge/cerebro.js';

export const contagemHost=()=>'<section data-contagem-host aria-label="Contagem de créditos"><p role="status">Carregando as regras do seu curso…</p></section>';
const btn=(t,a,extra='',tipo='secondary')=>`<button type="button" class="btn btn-${tipo}" data-cc="${a}" ${extra}>${esc(t)}</button>`;
const fmt=n=>n===null||n===undefined?'—':String(n).replace('.',',');
const SITUACAO={CUMPRIDO:'Tudo cumprido pelo que você informou',FALTA:'Ainda falta',INCOMPLETO:'Faltam informações'};

// Os 3 últimos dígitos do código são o ano e o semestre do currículo no Júpiter.
export const nomeDoCurriculo=c=>{const m=/^\d{9}(\d\d)([12])$/.exec(c.curriculo_codigo??'');return `${c.habilitacao} · currículo ${m?`20${m[1]}/${m[2]} (${c.curriculo_codigo})`:c.curriculo_codigo??''}`;};
// s.curriculos: um conjunto por lista da tela ('' = ainda não escolhido).
const escolhidos=s=>(s.curriculos??[]).map(id=>s.conjuntos?.find(c=>c.id===id)).filter(Boolean);
// Cada habilitação conta uma vez: as das outras listas não se repetem.
export const opcoesDaLista=(s,i)=>{const outras=escolhidos({...s,curriculos:s.curriculos.filter((_,j)=>j!==i)}).map(c=>c.habilitacao_id);return s.conjuntos.filter(c=>!outras.includes(c.habilitacao_id));};

// Quanto do curso foi cumprido, para o cérebro: a mesma medida da GRADIP Bridge
// (progresso() em extensao/bridge/conferencia.js), a partir do que o aluno
// digitou. Conta os créditos exigidos, tipo por tipo; disciplinas, grupos e
// horas não entram na porcentagem, mas ela só chega a 100 com tudo cumprido.
const REGIOES=[['obrigatorias','Obrigatórias','OBRIGATORIA'],['eletivas','Eletivas','ELETIVA'],['livres','Livres','LIVRE'],['estagio','Estágio','cargaHorariaEstagio'],['ext','Extensão','cargaHorariaEXT'],['aac','AAC','cargaHorariaAAC']];
export function progressoDaContagem(conjunto,r){
 const campos=new Map((conjunto.requisitos??[]).map(x=>[x.id,x.campo]));
 const qs=r.requisitos.filter(q=>q.exigido>0&&['OK','OK_COMPENSADO','FALTA','NAO_ATENDE'].includes(q.situacao)).map(q=>({...q,regiao:REGIOES.find(([,,marca])=>marca===q.tipo||marca===campos.get(q.id))?.[0],feito:Math.min(q.exigido,Math.max(0,q.informado+q.compensado))}));
 const soma=(l,c)=>l.reduce((n,q)=>n+q[c],0),medir=l=>({cru:soma(l,'feito')/soma(l,'exigido')*100,falta:Math.round((soma(l,'exigido')-soma(l,'feito'))*100)/100});
 const creditos=qs.filter(q=>['OBRIGATORIA','ELETIVA','LIVRE'].includes(q.tipo));if(!creditos.length)return null;
 const regioes=REGIOES.flatMap(([chave,nome,marca])=>{
  const l=qs.filter(q=>q.regiao===chave);if(!l.length)return [];
  const m=medir(l),cumprido=l.every(q=>q.situacao.startsWith('OK'));
  return [{chave,nome,pct:cumprido?100:Math.min(99,Math.floor(m.cru)),emCurso:0,cumprido,texto:cumprido?'cumprido':m.falta?`faltam ${fmt(m.falta)}${marca.startsWith('carga')?' h':''}`:'conferir'}];
 });
 const m=medir(creditos),tudo=r.situacao==='CUMPRIDO'&&!r.semConta;
 return {pct:tudo?100:Math.min(99,Math.floor(m.cru)),falta:tudo?'nada falta':m.falta?(m.falta===1?'falta 1 crédito':`faltam ${fmt(m.falta)} créditos`):'créditos completos',regioes};
}
// Painel que se pinta enquanto o aluno digita. Fica fora do HTML refeito a cada
// ação, para o desenho não recomeçar. No celular, uma faixa no topo mostra o
// número quando o cérebro sai da tela.
function criarPainel(){
 const criar=(tag,classe,texto='')=>{const e=document.createElement(tag);e.className=classe;e.textContent=texto;return e;};
 const caixa=criar('section','panel cc-progresso'),titulo=criar('h2','','Seu progresso'),abas=criar('div','cc-abas'),palco=criar('div','cc-palco'),nota=criar('p','cc-nota');
 caixa.setAttribute('aria-label','Seu progresso');abas.setAttribute('role','group');abas.setAttribute('aria-label','Habilitação mostrada');caixa.append(titulo,abas,palco,nota);
 const faixa=criar('div','cc-faixa'),ir=criar('button','cc-faixa-botao'),pct=criar('strong',''),falta=criar('span',''),barra=criar('i','');
 ir.type='button';ir.append(pct,falta,barra);faixa.append(ir);faixa.hidden=true;
 const parado=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 ir.addEventListener('click',()=>caixa.scrollIntoView({behavior:parado()?'auto':'smooth',block:'center'}));
 let cerebro=null,vista=null,ultimo='';
 new IntersectionObserver(l=>{const e=l.at(-1);faixa.hidden=!palco.isConnected||e.isIntersecting||e.boundingClientRect.top>0;}).observe(palco);
 const pincel=new MutationObserver(()=>cerebro?.animar());pincel.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 // campo: requisito ou grupo que mudou; o desenho vai para a habilitação dele.
 function mostrar(s,campo){
  const lista=escolhidos(s).map(c=>{const r=calcularContagem(c,s.entradas);return {c,r,p:progressoDaContagem(c,r)};}).filter(x=>x.p);
  if(!lista.length)return false;
  const dona=campo&&lista.find(y=>[...y.c.requisitos,...y.c.grupos].some(q=>q.id===campo));if(dona)vista=dona.c.id;
  const x=lista.find(y=>y.c.id===vista)??lista[0];vista=x.c.id;
  abas.hidden=lista.length<2;abas.replaceChildren(...lista.map(y=>{const b=criar('button','cc-aba',`${y.c.habilitacao} ${y.p.pct}%`);b.type='button';b.setAttribute('aria-pressed',String(y===x));b.addEventListener('click',()=>{vista=y.c.id;mostrar(s);[...abas.children].find(z=>z.getAttribute('aria-pressed')==='true')?.focus();});return b;}));
  const novo=JSON.stringify(x.p);
  if(!cerebro){cerebro=criarCerebro(x.p,{claro:()=>document.documentElement.dataset.theme!=='dark'});palco.append(cerebro.tela);}
  else if(novo!==ultimo)cerebro.atualizar(x.p);
  ultimo=novo;requestAnimationFrame(cerebro.animar);
  pct.textContent=x.p.pct+'%';falta.textContent=(lista.length>1?x.c.habilitacao+': ':'')+x.p.falta;barra.style.setProperty('--cc-pct',x.p.pct+'%');
  const outros=x.r.disciplinas.filter(d=>!d.cumprida).length,grupos=x.r.grupos.filter(g=>g.situacao==='FALTA').length;
  const mais=[outros&&`${outros} disciplina${outros>1?'s':''} obrigatória${outros>1?'s':''} por marcar`,grupos&&`${grupos} grupo${grupos>1?'s':''} de disciplinas por completar`].filter(Boolean).join(' e ');
  nota.textContent=x.p.pct===100?'Tudo cumprido pelo que você informou.':`A porcentagem conta os créditos exigidos e muda enquanto você preenche.${mais?` Falta também: ${mais}.`:''}`;
  return true;
 }
 return {caixa,faixa,mostrar};
}

function renderEntradas(s,c){
 const e=s.entradas;
 const req=c.requisitos.map(r=>`<label class="field"><span>${esc(r.rotulo)}</span><input type="text" inputmode="decimal" maxlength="8" data-cc-req="${esc(r.id)}" value="${esc(e.requisitos[r.id]??'')}"><small>Exigido: ${esc(OPERADORES[r.operador]??r.operador)} ${esc(fmt(r.valor))} ${esc(r.unidade??'')}${r.descricao?' · '+esc(r.descricao):''}</small></label>`).join('');
 const marca=d=>`<label class="check"><input type="checkbox" data-cc-disc="${esc(d.codigo)}" ${e.disciplinas[d.codigo]?'checked':''}> <span><span class="mono">${esc(d.codigo)}</span> ${esc(d.nome??'')}</span></label>`;
 const obrig=c.disciplinas.length?`<fieldset class="pes-fields"><legend>Disciplinas obrigatórias que você já cumpriu</legend>${c.disciplinas.map(marca).join('')}</fieldset>`:'';
 const grupos=c.grupos.map(g=>`<fieldset class="pes-fields"><legend>${esc(g.nome)}</legend>${g.tipo==='MIN_CREDITS'?`<label class="field"><span>Créditos cumpridos neste grupo</span><input type="text" inputmode="decimal" maxlength="8" data-cc-grupo="${esc(g.id)}" value="${esc(e.grupos[g.id]??'')}"><small>Mínimo: ${esc(fmt(g.valor_minimo))} ${esc(g.unidade??'créditos')}</small></label>`:`<p>${g.tipo==='ONE_OF'?'Cumpra pelo menos '+esc(fmt(g.valor_minimo??1)):'Cumpra pelo menos '+esc(fmt(g.valor_minimo))} disciplina(s) desta lista.</p>${g.disciplinas.map(marca).join('')}`}</fieldset>`).join('');
 return `<section class="panel"><h2>${esc(c.habilitacao)}</h2><p>${esc(nomeDoCurriculo(c).split(' · ').at(-1).replace(/^c/,'C'))}${c.semestres_minimos?` · de ${esc(c.semestres_minimos)} a ${esc(c.semestres_maximos??'—')} semestres`:''}</p>${req?`<div class="field-grid">${req}</div>`:''}${obrig}${grupos}</section>`;
}
function linhaResultado(t,ok,detalhe){return `<li class="${ok?'cc-ok':'cc-falta'}"><strong>${ok?'Cumprido':'Falta'}:</strong> ${esc(t)}${detalhe?` <small>${esc(detalhe)}</small>`:''}</li>`;}
function renderResultado(c,r){
 const itens=[];
 for(const x of r.requisitos){
  if(x.situacao==='SEM_CONTA'){itens.push(`<li><strong>Sem conta automática:</strong> ${esc(x.rotulo)}. Confira com o Serviço de Graduação.</li>`);continue;}
  const ok=['OK','OK_COMPENSADO'].includes(x.situacao);
  itens.push(linhaResultado(x.rotulo,ok,ok?(x.compensado?`completado com ${fmt(x.compensado)} ${x.unidade} de ${x.recebeuDe.map(y=>y.de).join(', ')}`:`${fmt(x.informado)} de ${fmt(x.exigido)} ${x.unidade}`):x.situacao==='NAO_ATENDE'?`exigido ${OPERADORES[x.operador]} ${fmt(x.exigido)}`:`faltam ${fmt(x.falta)} ${x.unidade}`));
 }
 for(const d of r.disciplinas)if(!d.cumprida)itens.push(linhaResultado(`${d.codigo} ${d.nome??''}`,false,'disciplina obrigatória'));
 for(const g of r.grupos)if(g.situacao!=='SEM_CONTA')itens.push(linhaResultado(g.nome,g.situacao==='OK',g.situacao==='OK'?'':g.tipo==='MIN_CREDITS'?`faltam ${fmt(g.falta)} ${g.unidade||'créditos'}`:`falta ${fmt(g.falta)} disciplina(s)`));
 const obrigCumpridas=r.disciplinas.filter(d=>d.cumprida).length;
 if(r.disciplinas.length&&obrigCumpridas)itens.push(linhaResultado(`${obrigCumpridas} de ${r.disciplinas.length} disciplina(s) obrigatória(s) marcadas`,obrigCumpridas===r.disciplinas.length,''));
 return `<section class="panel cc-resultado"><h3>${esc(c.habilitacao)}: ${esc(SITUACAO[r.situacao])}</h3>${r.avisos.map(a=>`<p class="notice notice-info">${esc(a)}</p>`).join('')}<ul class="cc-itens">${itens.join('')}</ul></section>`;
}
export function renderContagem(s){
 if(s.carregando)return '<p role="status">Carregando os currículos…</p>';
 const erro=s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-cc-error>${esc(s.erro)}</div>`:'';
 if(!s.conjuntos)return `${erro}<section class="panel"><h2>Contagem de créditos</h2><p>Não foi possível carregar os currículos.</p>${btn('Tentar novamente','carregar')}</section>`;
 if(!s.conjuntos.length)return `${erro}<section class="panel"><h2>Contagem de créditos</h2><p>As regras do curso ainda não foram publicadas no novo portal. Enquanto isso, procure o Serviço de Graduação.</p></section>`;
 const listas=s.curriculos.map((id,i)=>`<div class="cc-curriculo"><label class="field"><span>${i?'Outra habilitação':'Currículo'}</span><select data-cc-curriculo="${i}"><option value="">Escolha</option>${opcoesDaLista(s,i).map(c=>`<option value="${esc(c.id)}" ${c.id===id?'selected':''}>${esc(nomeDoCurriculo(c))}</option>`).join('')}</select></label>${i?btn('Retirar','retirar',`data-cc-lista="${i}" aria-label="Retirar a habilitação ${i+1}"`):''}</div>`).join('');
 const lista=escolhidos(s),cabeOutra=lista.length&&lista.length===s.curriculos.length&&opcoesDaLista(s,-1).length;
 const escolha=`<section class="panel"><h2>1. Seu currículo</h2><p>Escolha a habilitação e o currículo em que você está. Na dúvida, consulte o seu currículo no Júpiter.</p>${listas}${cabeOutra?btn('Contar também outra habilitação','outra'):''}</section>`;
 const entradas=lista.length?`<h2 class="cc-etapa">2. O que você já cumpriu</h2><p>Use os números do seu resumo escolar no Júpiter. Campo em branco conta como zero. Uma disciplina comum a duas habilitações é marcada uma vez só.</p>${lista.map(c=>renderEntradas(s,c)).join('')}<div class="pes-actions">${btn('Ver o que falta para me formar','calcular','','primary')}${btn('Limpar','limpar')}</div>`:'';
 const resultado=s.resultado?`<div tabindex="-1" data-cc-resultado><h2 class="cc-etapa">3. Resultado</h2><p class="notice notice-info">Estimativa feita no seu navegador a partir do que você informou. Nada foi enviado nem gravado. Não substitui a análise do Serviço de Graduação.</p>${s.resultado.map(([c,r])=>renderResultado(c,r)).join('')}</div>`:'';
 return erro+'<p class="notice notice-info">Não precisa entrar no portal. A contagem usa as regras cadastradas pelo Serviço de Graduação, e o que você digita fica só nesta página.</p>'+escolha+'<span data-cc-progresso hidden></span>'+entradas+resultado;
}

export function criarControleContagem({config=trtConfig,fetchImpl=(...a)=>globalThis.fetch(...a)}={}){
 // Texto, e não URL: o portal publicado só troca para o próprio host endereços em texto (acesso.js).
 const endereco=new URL('/api/catalogo/regras',new URL(config.api,globalThis.location?.origin)).href;
 let host,abort,geracao=0,painel=null;
 const vazias=()=>({requisitos:{},disciplinas:{},grupos:{}}),inicial=()=>({carregando:true,curriculos:[''],entradas:vazias()});
 let s=inicial();
 const paint=()=>{if(host?.isConnected){const f=captureFocus(host);host.innerHTML=renderContagem(s);pintarProgresso();restoreFocus(host,f);}};
 function pintarProgresso(){
  const lugar=host.querySelector('[data-cc-progresso]');
  if(lugar&&escolhidos(s).length){painel??=criarPainel();if(painel.mostrar(s))lugar.replaceWith(painel.faixa,painel.caixa);}
 }
 const atualizar=campo=>{if(painel?.caixa.isConnected)painel.mostrar(s,campo);};
 async function carregar(){
  const stamp=++geracao;s.carregando=true;s.erro='';paint();
  try{
   // Sem cookie: a resposta é a mesma para todos.
   const r=await fetchImpl(endereco,{credentials:'omit',cache:'no-store'}),c=r.ok?(await r.json()).conjuntos:null;
   if(stamp!==geracao)return;if(!Array.isArray(c))throw new Error('RESPOSTA_INESPERADA');
   s.conjuntos=c;if(c.length===1)s.curriculos=[c[0].id];
  }catch{if(stamp===geracao){s.conjuntos=null;s.erro='O serviço não respondeu. Confira sua conexão e tente de novo.';}}
  finally{if(stamp===geracao){s.carregando=false;paint();}}
 }
 function calcular(){s.resultado=escolhidos(s).map(c=>[c,calcularContagem(c,s.entradas)]);paint();host.querySelector('[data-cc-resultado]')?.focus();}
 const focarLista=i=>host.querySelector(`[data-cc-curriculo="${i}"]`)?.focus();
 const acoes={
  carregar:()=>void carregar(),calcular,
  limpar(){s.entradas=vazias();s.resultado=null;paint();},
  outra(){s.curriculos.push('');paint();focarLista(s.curriculos.length-1);},
  retirar(b){const i=Number(b.dataset.ccLista);s.curriculos.splice(i,1);s.resultado=null;paint();focarLista(i-1);},
 };
 return {
  montar(el){
   if(host===el)return;
   abort?.abort();host=el;s=inicial();painel=null;
   if(!host)return;
   abort=new AbortController();const o={signal:abort.signal};
   host.addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(b)acoes[b.dataset.cc]?.(b);},o);
   host.addEventListener('input',e=>{const t=e.target;if(t.dataset.ccReq)s.entradas.requisitos[t.dataset.ccReq]=t.value;if(t.dataset.ccGrupo)s.entradas.grupos[t.dataset.ccGrupo]=t.value;atualizar(t.dataset.ccReq??t.dataset.ccGrupo);},o);
   host.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.ccDisc){s.entradas.disciplinas[t.dataset.ccDisc]=t.checked;for(const x of host.querySelectorAll('[data-cc-disc]'))if(x.dataset.ccDisc===t.dataset.ccDisc)x.checked=t.checked;atualizar();}
    if(t.dataset.ccCurriculo){s.curriculos[Number(t.dataset.ccCurriculo)]=t.value;s.resultado=null;paint();}},o);
   void carregar();
  }
 };
}
