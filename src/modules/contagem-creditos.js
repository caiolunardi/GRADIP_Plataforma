// Contagem de créditos (B6), aberta a qualquer pessoa, sem login (RC-R13). O
// portal entrega só as regras ATIVAS (GET /api/catalogo/regras) e a conta é
// feita aqui, no navegador: nada do que o aluno digita vai ao servidor nem
// fica gravado (RC-R07). O resultado é uma estimativa e não substitui a
// análise do Serviço de Graduação. Mesma conta do painel anterior
// (PainelContagemMotor).
import {trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {calcularContagem,tipoCredito,OPERADORES} from '../../shared/regras-curriculares.mjs';
import {criarCerebro} from '../../extensao/bridge/cerebro.js';

// Ocupa a janela inteira, com a mesma barra da grade horária (grade-tela.css).
export const contagemHost=()=>'<section class="gt-tela cc-tela" aria-label="Contagem de créditos"><header class="gt-barra"><a class="gt-voltar" data-grade-voltar href="#/aluno/formacao-conclusao"><span aria-hidden="true">←</span>Voltar<b> ao portal</b></a><div class="gt-titulo"><h1>Contagem de créditos</h1></div></header><div class="gt-corpo"><div data-contagem-host><p role="status">Carregando as regras do seu curso…</p></div></div></section>';
const btn=(t,a,extra='',tipo='secondary')=>`<button type="button" class="btn btn-${tipo}" data-cc="${a}" ${extra}>${esc(t)}</button>`;
const fmt=n=>n===null||n===undefined?'—':String(n).replace('.',',');
const SITUACAO={CUMPRIDO:'Tudo cumprido pelo que você informou',FALTA:'Ainda falta',INCOMPLETO:'Faltam informações'};

// Os 3 últimos dígitos do código são o ano e o semestre do currículo no Júpiter,
// e os 5 primeiros, o curso: as habilitações do mesmo currículo têm os dois iguais.
const chaveDoCurriculo=c=>{const k=c.curriculo_codigo??'';return /^\d{12}$/.test(k)?k.slice(0,5)+k.slice(9):k;};
export function curriculosDe(conjuntos){
 const mapa=new Map(conjuntos.map(c=>{const id=chaveDoCurriculo(c),m=/^\d{5}(\d\d)([12])$/.exec(id);return [id,{id,nome:m?`20${m[1]}/${m[2]}`:id||'Sem código',curso:id.slice(0,5)}];}));
 const lista=[...mapa.values()].sort((a,b)=>b.nome.localeCompare(a.nome,'pt-BR'));
 return lista.map(x=>({id:x.id,nome:lista.some(y=>y!==x&&y.nome===x.nome)?`${x.nome} (curso ${x.curso})`:x.nome}));
}
export const habilitacoesDe=s=>(s.conjuntos??[]).filter(c=>chaveDoCurriculo(c)===s.curriculo).sort((a,b)=>(a.curriculo_codigo??'').localeCompare(b.curriculo_codigo??''));
const escolhidos=s=>habilitacoesDe(s).filter(c=>s.habilitacoes.includes(c.habilitacao_id));
// Psicólogo e Bacharelado somam as mesmas disciplinas e dividem um formulário; a
// Licenciatura tem o dela (decisão do responsável, 23/12/2026).
const formularioDe=c=>/licenciatura/i.test(c.habilitacao)?'licenciatura':'psicologia';
export function formularios(s){
 const mapa=new Map();
 for(const c of escolhidos(s)){const id=formularioDe(c);if(!mapa.has(id))mapa.set(id,{id,conjuntos:[]});mapa.get(id).conjuntos.push(c);}
 return [...mapa.values()];
}
// Nesta página o curso é sempre Psicologia: "Bacharelado" basta.
const nomeCurto=c=>c.habilitacao.replace(/^Formação de /,'').replace(/ em Psicologia$/,'');
// O que foi digitado é guardado por campo do histórico e vale para todas as
// habilitações do formulário; a conta de cada uma pede por requisito.
export const entradasDe=(s,c)=>({requisitos:Object.fromEntries((c.requisitos??[]).map(r=>[r.id,s.valores[formularioDe(c)]?.[r.campo]])),disciplinas:s.disciplinas,grupos:s.grupos});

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
 // form: formulário que mudou; o desenho vai para uma habilitação dele.
 function mostrar(s,form){
  const lista=escolhidos(s).map(c=>{const r=calcularContagem(c,entradasDe(s,c));return {c,r,p:progressoDaContagem(c,r)};}).filter(x=>x.p);
  if(!lista.length)return false;
  const atual=lista.find(y=>y.c.id===vista),x=(!form||atual&&formularioDe(atual.c)===form?atual:lista.find(y=>formularioDe(y.c)===form))??lista[0];vista=x.c.id;
  abas.hidden=lista.length<2;abas.replaceChildren(...lista.map(y=>{const b=criar('button','cc-aba',`${nomeCurto(y.c)} ${y.p.pct}%`);b.type='button';b.setAttribute('aria-pressed',String(y===x));b.addEventListener('click',()=>{vista=y.c.id;mostrar(s);[...abas.children].find(z=>z.getAttribute('aria-pressed')==='true')?.focus();});return b;}));
  const novo=JSON.stringify(x.p);
  if(!cerebro){cerebro=criarCerebro(x.p,{claro:()=>document.documentElement.dataset.theme!=='dark'});palco.append(cerebro.tela);}
  else if(novo!==ultimo)cerebro.atualizar(x.p);
  ultimo=novo;requestAnimationFrame(cerebro.animar);
  pct.textContent=x.p.pct+'%';falta.textContent=(lista.length>1?nomeCurto(x.c)+': ':'')+x.p.falta;barra.style.setProperty('--cc-pct',x.p.pct+'%');
  const outros=x.r.disciplinas.filter(d=>!d.cumprida).length,grupos=x.r.grupos.filter(g=>g.situacao==='FALTA').length;
  const mais=[outros&&`${outros} disciplina${outros>1?'s':''} obrigatória${outros>1?'s':''} por marcar`,grupos&&`${grupos} grupo${grupos>1?'s':''} de disciplinas por completar`].filter(Boolean).join(' e ');
  nota.textContent=x.p.pct===100?'Tudo cumprido pelo que você informou.':`A porcentagem conta os créditos exigidos e muda enquanto você preenche.${mais?` Falta também: ${mais}.`:''}`;
  return true;
 }
 return {caixa,faixa,mostrar};
}

// Rótulo curto (Obrigatórias, Estágio…) quando só um campo do formulário é daquele tipo.
function camposDe(conjuntos){
 const mapa=new Map(),regiao=r=>REGIOES.find(([,,marca])=>marca===tipoCredito(r)||marca===r.campo);
 for(const r of conjuntos.flatMap(c=>c.requisitos))if(!mapa.has(r.campo))mapa.set(r.campo,r);
 const lista=[...mapa.values()].map(r=>({campo:r.campo,rotulo:r.rotulo,unidade:(r.unidade??'').toLowerCase(),regiao:regiao(r)}));
 return lista.map(x=>({...x,rotulo:x.regiao&&lista.filter(y=>y.regiao===x.regiao).length===1?x.regiao[1]:x.rotulo}));
}
const linhaCampo=(rotulo,unidade,atributos,valor)=>`<label class="cc-campo"><span>${esc(rotulo)}</span><input type="text" inputmode="decimal" maxlength="8" autocomplete="off" ${atributos} value="${esc(valor??'')}"><small>${esc(unidade)}</small></label>`;
function renderFormulario(s,{id,conjuntos}){
 const vistas=new Set(),marca=d=>{if(vistas.has(d.codigo))return '';vistas.add(d.codigo);return `<label class="check"><input type="checkbox" data-cc-disc="${esc(d.codigo)}" ${s.disciplinas[d.codigo]?'checked':''}> <span><span class="mono">${esc(d.codigo)}</span> ${esc(d.nome??'')}</span></label>`;};
 const campos=camposDe(conjuntos).map(x=>linhaCampo(x.rotulo,x.unidade,`data-cc-form="${id}" data-cc-campo="${esc(x.campo)}"`,s.valores[id]?.[x.campo])).join('');
 const obrig=conjuntos.flatMap(c=>c.disciplinas).map(marca).join('');
 const grupos=conjuntos.flatMap(c=>c.grupos).map(g=>{
  if(g.tipo==='MIN_CREDITS')return linhaCampo(g.nome,g.unidade??'créditos',`data-cc-form="${id}" data-cc-grupo="${esc(g.id)}"`,s.grupos[g.id]);
  const itens=g.disciplinas.map(marca).join('');return itens&&`<fieldset class="cc-disciplinas"><legend>${esc(g.nome)}</legend>${itens}</fieldset>`;
 }).join('');
 return `<section class="panel cc-formulario"><h2>${conjuntos.map(c=>esc(nomeCurto(c))).join(' e ')}</h2><div class="cc-campos">${campos}</div>${obrig?`<fieldset class="cc-disciplinas"><legend>Disciplinas obrigatórias que você já cumpriu</legend>${obrig}</fieldset>`:''}${grupos}</section>`;
}
const linhaResultado=(nome,ok,numeros,situacao)=>`<li class="${ok?'cc-ok':'cc-falta'}"><span>${esc(nome)}</span><span class="cc-numeros">${esc(numeros)}</span><strong>${esc(situacao??(ok?'Cumprido':'Falta'))}</strong></li>`;
const faltam=n=>`${n===1?'Falta':'Faltam'} ${fmt(n)}`;
function renderResultado(c,r){
 const itens=[],nomes=new Map(camposDe([c]).map(x=>[x.campo,x.rotulo])),campos=new Map(c.requisitos.map(x=>[x.id,x.campo]));
 for(const x of r.requisitos){
  const nome=nomes.get(campos.get(x.id))??x.rotulo,unidade=/^h/i.test(x.unidade)?' h':'';
  if(x.situacao==='SEM_CONTA'){itens.push(linhaResultado(nome,false,'sem conta automática','Confira com o Serviço'));continue;}
  const minimo=x.operador==='>=',numeros=minimo?`${fmt(x.informado)} de ${fmt(x.exigido)}${unidade}`:`${fmt(x.informado)}${unidade}, exigido ${OPERADORES[x.operador]} ${fmt(x.exigido)}`;
  itens.push(linhaResultado(nome,['OK','OK_COMPENSADO'].includes(x.situacao),numeros+(x.compensado?`, mais ${fmt(x.compensado)} de eletivas`:''),x.situacao==='FALTA'?faltam(x.falta):x.situacao==='NAO_ATENDE'?'Confira':undefined));
 }
 for(const d of r.disciplinas)if(!d.cumprida)itens.push(linhaResultado(`${d.codigo} ${d.nome??''}`,false,'disciplina obrigatória'));
 for(const g of r.grupos)if(g.situacao!=='SEM_CONTA')itens.push(linhaResultado(g.nome,g.situacao==='OK',`${fmt(g.informado)} de ${fmt(g.minimo)} ${g.tipo==='MIN_CREDITS'?g.unidade||'créditos':'disciplina(s)'}`,g.situacao==='OK'?undefined:faltam(g.falta)));
 const feitas=r.disciplinas.filter(d=>d.cumprida).length;
 if(feitas)itens.push(linhaResultado('Disciplinas obrigatórias',feitas===r.disciplinas.length,`${feitas} de ${r.disciplinas.length}`));
 return `<section class="panel cc-resultado"><h3>${esc(nomeCurto(c))}: ${esc(SITUACAO[r.situacao])}</h3>${c.semestres_minimos?`<p class="cc-nota">Duração: de ${esc(c.semestres_minimos)} a ${esc(c.semestres_maximos??'—')} semestres</p>`:''}${r.avisos.map(a=>`<p class="notice notice-info">${esc(a)}</p>`).join('')}<ul class="cc-itens">${itens.join('')}</ul></section>`;
}
const renderResultados=s=>`<h2 class="cc-etapa">Resultado</h2><div class="cc-lado">${escolhidos(s).map(c=>renderResultado(c,calcularContagem(c,entradasDe(s,c)))).join('')}</div><p class="cc-nota">Estimativa feita no seu navegador a partir do que você informou. Nada foi enviado nem gravado. Não substitui a análise do Serviço de Graduação.</p>`;
export function renderContagem(s){
 if(s.carregando)return '<p role="status">Carregando os currículos…</p>';
 const erro=s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-cc-error>${esc(s.erro)}</div>`:'';
 if(!s.conjuntos)return `${erro}<section class="panel"><h2>Contagem de créditos</h2><p>Não foi possível carregar os currículos.</p>${btn('Tentar novamente','carregar')}</section>`;
 if(!s.conjuntos.length)return `${erro}<section class="panel"><h2>Contagem de créditos</h2><p>As regras do curso ainda não foram publicadas no novo portal. Enquanto isso, procure o Serviço de Graduação.</p></section>`;
 const curriculo=`<label class="cc-curriculo"><span>Currículo</span><select data-cc-curriculo><option value="">Escolha</option>${curriculosDe(s.conjuntos).map(x=>`<option value="${esc(x.id)}" ${x.id===s.curriculo?'selected':''}>${esc(x.nome)}</option>`).join('')}</select></label>`;
 const habilitacoes=s.curriculo?`<fieldset class="cc-habilitacoes"><legend>Habilitações</legend>${habilitacoesDe(s).map(c=>`<label><input type="checkbox" name="cc-habilitacao" data-id="${esc(c.id)}" data-cc-hab="${esc(c.habilitacao_id)}" ${s.habilitacoes.includes(c.habilitacao_id)?'checked':''}> ${esc(nomeCurto(c))}</label>`).join('')}</fieldset>`:'';
 const lista=formularios(s);
 const escolha=`<section class="panel cc-escolha">${curriculo}${habilitacoes}<p class="cc-nota">${s.curriculo?'Marque uma ou mais habilitações.':'Escolha o ano do seu currículo. Na dúvida, consulte o Júpiter.'} Não precisa entrar no portal: o que você digita fica só nesta página.</p></section>`;
 const entradas=lista.length?`<div class="cc-lado">${lista.map(x=>renderFormulario(s,x)).join('')}</div><p class="cc-nota">Use os números do seu resumo escolar no Júpiter. Campo em branco conta como zero.</p><div class="cc-acoes">${btn('Ver o que falta para me formar','calcular','','primary')}${btn('Limpar','limpar')}</div>`:'';
 const resultado=s.resultado&&lista.length?`<div tabindex="-1" data-cc-resultado>${renderResultados(s)}</div>`:'';
 return erro+escolha+'<span data-cc-progresso hidden></span>'+entradas+resultado;
}

export function criarControleContagem({config=trtConfig,fetchImpl=(...a)=>globalThis.fetch(...a)}={}){
 // Texto, e não URL: o portal publicado só troca para o próprio host endereços em texto (acesso.js).
 const endereco=new URL('/api/catalogo/regras',new URL(config.api,globalThis.location?.origin)).href;
 let host,abort,geracao=0,painel=null;
 const vazias=()=>({valores:{},disciplinas:{},grupos:{}}),inicial=()=>({carregando:true,curriculo:'',habilitacoes:[],resultado:false,...vazias()});
 let s=inicial();
 const paint=()=>{if(host?.isConnected){const f=captureFocus(host);host.innerHTML=renderContagem(s);pintarProgresso();restoreFocus(host,f);}};
 function pintarProgresso(){
  const lugar=host.querySelector('[data-cc-progresso]');
  if(lugar&&escolhidos(s).length){painel??=criarPainel();if(painel.mostrar(s))lugar.replaceWith(painel.faixa,painel.caixa);}
 }
 function atualizar(form){
  if(painel?.caixa.isConnected)painel.mostrar(s,form);
  const resultado=host.querySelector('[data-cc-resultado]');if(resultado)resultado.innerHTML=renderResultados(s);
 }
 // Trocar de currículo mantém as habilitações marcadas que também existem nele.
 function escolherCurriculo(id){
  s.curriculo=id;const lista=habilitacoesDe(s).map(c=>c.habilitacao_id);
  s.habilitacoes=lista.length===1?lista:s.habilitacoes.filter(h=>lista.includes(h));
 }
 async function carregar(){
  const stamp=++geracao;s.carregando=true;s.erro='';paint();
  try{
   // Sem cookie: a resposta é a mesma para todos.
   const r=await fetchImpl(endereco,{credentials:'omit',cache:'no-store'}),c=r.ok?(await r.json()).conjuntos:null;
   if(stamp!==geracao)return;if(!Array.isArray(c))throw new Error('RESPOSTA_INESPERADA');
   s.conjuntos=c;const lista=curriculosDe(c);if(lista.length===1)escolherCurriculo(lista[0].id);
  }catch{if(stamp===geracao){s.conjuntos=null;s.erro='O serviço não respondeu. Confira sua conexão e tente de novo.';}}
  finally{if(stamp===geracao){s.carregando=false;paint();}}
 }
 function calcular(){s.resultado=true;paint();host.querySelector('[data-cc-resultado]')?.focus();}
 const acoes={
  carregar:()=>void carregar(),calcular,
  limpar(){Object.assign(s,vazias(),{resultado:false});paint();},
 };
 return {
  montar(el){
   if(host===el)return;
   abort?.abort();host=el;s=inicial();painel=null;
   if(!host)return;
   abort=new AbortController();const o={signal:abort.signal};
   host.addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(b)acoes[b.dataset.cc]?.(b);},o);
   host.addEventListener('input',e=>{const t=e.target;if(t.dataset.ccCampo)(s.valores[t.dataset.ccForm]??={})[t.dataset.ccCampo]=t.value;if(t.dataset.ccGrupo)s.grupos[t.dataset.ccGrupo]=t.value;if(t.dataset.ccForm)atualizar(t.dataset.ccForm);},o);
   host.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.ccDisc){s.disciplinas[t.dataset.ccDisc]=t.checked;for(const x of host.querySelectorAll('[data-cc-disc]'))if(x.dataset.ccDisc===t.dataset.ccDisc)x.checked=t.checked;atualizar();}
    if('ccCurriculo' in t.dataset){escolherCurriculo(t.value);paint();}
    if(t.dataset.ccHab){s.habilitacoes=t.checked?[...s.habilitacoes,t.dataset.ccHab]:s.habilitacoes.filter(h=>h!==t.dataset.ccHab);paint();}},o);
   void carregar();
  }
 };
}
