// Tela do painel lateral: entrada pelo portal, página inicial e a função
// "Conferir requisitos de formação". O histórico e o resultado ficam só na
// memória desta página e somem quando ela fecha, a sessão acaba ou a conta muda.
import * as pdfjs from './pdfjs/pdf.min.mjs';
import {PORTAL,consultarConta,consultarRegras,setorDaConta} from './portal.js';
import {TELA_DO_HISTORICO,podeLer,haHistorico,buscarPdf} from './captura.js';
import {lerPdf,LIMITE_PDF} from './leitura.js';
import {conferir,abrirNumero,AVISO,PARSER_VERSION,ENGINE_VERSION} from './conferencia.js';
pdfjs.GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('pdfjs/pdf.worker.min.mjs');

const $=id=>document.getElementById(id);
const s={tela:'conectando',conta:null,historicoAberto:false,lendo:false,erro:null,semLogin:false,pedeJupiter:false,resultados:null,guia:0,regras:null,abertos:new Set()};
let vez=0,conectando=false;

// Todo texto entra por textContent: o conteúdo do PDF nunca vira HTML.
function el(tag,props={},...filhos){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){if(v===null||v===undefined||v===false)continue;if(k==='classe')e.className=v;else if(k==='clique')e.addEventListener('click',v);else e.setAttribute(k,v===true?'':v);}
 e.append(...filhos.flat().filter(x=>x!==null&&x!==undefined&&x!==false));return e;
}
const icone=d=>{const n='http://www.w3.org/2000/svg',svg=document.createElementNS(n,'svg'),p=document.createElementNS(n,'path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);p.setAttribute('d',d);svg.append(p);return svg;};
const num=v=>v===null||v===undefined?'não lido':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2});
const plural=(n,um,varios)=>`${num(n)} ${n===1?um:varios}`;
const falar=t=>{$('fala').textContent=t;};
const botao=(texto,clique,classe='')=>el('button',{type:'button',classe:'botao '+classe,clique},texto);

/* Portal */
function esquecer(){vez++;Object.assign(s,{lendo:false,erro:null,semLogin:false,pedeJupiter:false,resultados:null,guia:0,regras:null});s.abertos.clear();}
async function conectar(){
 if(conectando)return;conectando=true;
 try{
  const conta=await consultarConta();
  // Outra conta no portal: nada da anterior continua na tela.
  if(s.conta&&s.conta.referencia!==conta.referencia){esquecer();s.tela='inicio';}
  const antes=s.tela;s.conta=conta;if(['conectando','entrar','sem-portal'].includes(s.tela))s.tela='inicio';
  if(antes!==s.tela){desenhar();falar('Conectado ao portal.');}else $('setor').textContent=setorDaConta(conta);
  await olharAba();
 }catch(e){desconectar(e);}
 finally{conectando=false;}
}
function desconectar(e){
 // Sem internet por um instante não apaga a conferência que está na tela.
 if(e.codigo==='SEM_REDE'&&s.conta)return;
 const tela=e.semSessao?'entrar':'sem-portal';
 if(s.tela===tela&&(tela==='entrar'||s.erro===e.message))return;
 esquecer();s.conta=null;s.tela=tela;s.erro=e.semSessao?null:e.message;desenhar();
}
// Com o portal já na frente, abrir a aba não muda nada na tela: confere de
// novo e, se ainda não houver login, diz isso.
async function entrarNoPortal(){
 const [aba]=await chrome.tabs.query({active:true,currentWindow:true});
 if(!aba?.url?.startsWith(PORTAL+'/'))return abrirAba(PORTAL+'/');
 await conectar();if(s.tela==='entrar'){s.semLogin=true;desenhar();}
}
async function abrirAba(url){
 const prefixo=url.split('?')[0],[aba]=await chrome.tabs.query({url:prefixo+'*',currentWindow:true});
 if(aba)await chrome.tabs.update(aba.id,{active:true});else await chrome.tabs.create({url});
}

/* Júpiter */
async function abaAtual(){const [aba]=await chrome.tabs.query({active:true,currentWindow:true});return aba&&podeLer(aba.url)?aba:null;}
async function injetar(func){
 const aba=await abaAtual();if(!aba)return null;
 return (await chrome.scripting.executeScript({target:{tabId:aba.id,allFrames:true},func})).map(r=>r.result);
}
async function olharAba(){
 if(!s.conta)return;
 let ha=false;try{ha=((await injetar(haHistorico))??[]).some(Boolean);}catch{/* aba fechou ou ainda carrega */}
 if(ha!==s.historicoAberto){s.historicoAberto=ha;if(s.tela==='inicio'||(s.tela==='requisitos'&&!s.resultados&&!s.lendo))desenhar();}
}
const FALHAS={recusado:'O Júpiter recusou a leitura do histórico.',grande:'O PDF passa de 10 MB.',outra_coisa:'O Júpiter respondeu outra coisa no lugar do PDF.',demorou:'O Júpiter demorou demais para responder.',falhou:'Não consegui ler o quadro do histórico.'};
async function daPagina(){
 let respostas;try{respostas=await injetar(buscarPdf);}catch{throw new Error('A página do Júpiter mudou durante a leitura. Tente de novo.');}
 if(!respostas)throw new Error('A aba aberta não é a do Júpiter. Abra o histórico do aluno e tente de novo.');
 const achado=respostas.find(r=>r?.pdf);if(achado)return Uint8Array.from(atob(achado.pdf),c=>c.charCodeAt(0));
 const motivos=[...new Set(respostas.flatMap(r=>r?.motivos??[]))];
 if(motivos.includes('sem_sessao'))throw Object.assign(new Error('Sua sessão no Júpiter expirou.'),{jupiter:true});
 throw new Error(motivos.map(m=>FALHAS[m]).filter(Boolean).join(' ')||'Não encontrei um histórico aberto nesta aba.');
}
async function doArquivo(f){if(f.size>LIMITE_PDF)throw new Error('O PDF passa de 10 MB.');return new Uint8Array(await f.arrayBuffer());}

async function executar(obter){
 if(s.lendo)return;
 esquecer();const minha=vez;s.tela='requisitos';s.lendo=true;desenhar();falar('Lendo o histórico.');
 try{
  // As regras vêm do portal a cada conferência: mudança lá vale na hora.
  const [bytes,regras]=await Promise.all([obter(),consultarRegras()]);
  const lido=await lerPdf(bytes,pdfjs);if(minha!==vez)return;
  if(lido.erro)throw new Error(lido.erro);
  s.regras=regras;s.resultados=lido.historicos.map(h=>conferir(h,regras.conjuntos));
  falar(s.resultados.map(r=>r.erro??`${r.aluno.habilitacao}: ${VEREDITO[r.resultado][0]}.`).join(' '));
 }catch(e){
  if(minha!==vez)return;
  if(e.semSessao){desconectar(e);return;}
  s.pedeJupiter=!!e.jupiter;s.erro=e.message;falar(e.message);
 }finally{if(minha===vez){s.lendo=false;desenhar();}}
}

/* Telas */
const FUNCOES={
 requisitos:'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10',
 cadastro:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-4 4-6 8-6s8 2 8 6',
 estrutura:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'};
function funcao(i,titulo,texto,clique){
 const miolo=[el('span',{classe:'icone'},icone(FUNCOES[i])),el('span',{},el('strong',{},titulo),el('small',{},texto)),clique?el('span',{classe:'seta','aria-hidden':'true'},'›'):el('span',{classe:'selo'},'Em breve')];
 return clique?el('button',{type:'button',classe:'funcao ativa',clique},miolo):el('div',{classe:'funcao breve'},miolo);
}
const quadro=(titulo,texto,...resto)=>el('section',{classe:'quadro'},el('div',{},el('h2',{},titulo),el('p',{},texto)),...resto);
const lerAberto=()=>executar(daPagina);
function campoArquivo(){
 const entrada=el('input',{type:'file',accept:'application/pdf'}),caixa=el('label',{classe:'arquivo'},'Ou arraste aqui o PDF baixado, ou clique para escolher',entrada);
 entrada.addEventListener('change',()=>{const f=entrada.files[0];if(f)executar(()=>doArquivo(f));});
 caixa.addEventListener('dragover',e=>{e.preventDefault();caixa.classList.add('sobre');});caixa.addEventListener('dragleave',()=>caixa.classList.remove('sobre'));
 caixa.addEventListener('drop',e=>{e.preventDefault();caixa.classList.remove('sobre');const f=e.dataTransfer.files[0];if(f)executar(()=>doArquivo(f));});
 return caixa;
}
const TELAS={
 conectando:()=>[el('p',{classe:'suave'},'Conectando ao portal…')],
 entrar:()=>[quadro('Entre no portal','Use o seu e-mail USP.'),botao('Entrar com o e-mail USP',entrarNoPortal),s.semLogin?el('div',{classe:'nota alerta',role:'alert'},'O portal está aberto nesta aba, mas ainda não encontrei o seu login. Entre por ele e volte aqui.'):null,el('p',{classe:'suave'},'Se o portal já estiver aberto neste navegador, a extensão entra sozinha.')],
 'sem-portal':()=>[el('div',{classe:'nota alerta',role:'alert'},s.erro),botao('Tentar de novo',conectar),botao('Abrir o portal',()=>abrirAba(PORTAL+'/'),'segundo')],
 inicio:()=>[
  s.historicoAberto?quadro('Histórico aberto nesta aba','Quer conferir os requisitos deste aluno?',botao('Conferir agora',lerAberto)):null,
  el('h2',{classe:'sub'},'O que você quer fazer?'),
  funcao('requisitos','Conferir requisitos de formação','Créditos, estágio, extensão, AAC e semestres',()=>{esquecer();s.tela='requisitos';desenhar(true);}),
  funcao('cadastro','Levar cadastro ao portal','Dados do aluno, com conferência antes'),
  funcao('estrutura','Consultar estrutura curricular','Disciplinas e currículos')],
 requisitos:()=>[
  el('div',{classe:'nav'},el('button',{type:'button',classe:'voltar',clique:()=>{esquecer();s.tela='inicio';desenhar(true);olharAba();}},'‹ Início'),el('h2',{},'Requisitos de formação')),
  ...(s.lendo?[el('p',{classe:'suave'},'Lendo o histórico e buscando as regras no portal…')]:s.resultados?telaResultado():telaPedir())],
};
function telaPedir(){
 if(s.pedeJupiter)return [quadro('Entre no Júpiter',s.erro),el('p',{},'Entre com seu usuário e senha, gere o histórico de novo e volte aqui.'),botao('Abrir o Júpiter',()=>abrirAba(TELA_DO_HISTORICO)),botao('Já gerei, conferir',lerAberto,'segundo'),el('p',{classe:'suave'},'A extensão não vê nem guarda a sua senha.')];
 return [s.erro?el('div',{classe:'nota alerta',role:'alert'},s.erro):null,
  s.historicoAberto?quadro('Histórico aberto nesta aba','Tudo pronto para conferir.'):el('p',{},'No Júpiter, gere o histórico escolar do aluno e volte aqui.'),
  botao('Conferir o histórico aberto',lerAberto),s.historicoAberto?null:botao('Abrir a consulta de histórico',()=>abrirAba(TELA_DO_HISTORICO),'segundo'),campoArquivo(),
  el('p',{classe:'suave'},'O histórico é lido neste computador. Nada do aluno é enviado ao portal.')];
}
const VEREDITO={APTO:['APTO','✓'],NAO_APTO:['NÃO APTO','!'],CONFERIR:['CONFERIR','?']};
const NOME_TIPO={obrigatorias:'Obrigatórias',eletivas:'Optativas eletivas',livres:'Optativas livres'};
function abre(chave,conteudo,detalhe){
 // Cada número abre as disciplinas que o formam (EXT-17).
 const id='d-'+chave,aberto=s.abertos.has(chave),b=el('button',{type:'button',classe:'topo','aria-expanded':String(aberto),'aria-controls':id},...conteudo);
 b.lastElementChild.classList.add('abre');
 const caixa=el('div',{classe:'detalhe',id});if(aberto)caixa.append(...detalhe());else caixa.hidden=true;
 b.addEventListener('click',()=>{const a=!s.abertos.has(chave);if(a){s.abertos.add(chave);caixa.replaceChildren(...detalhe().filter(Boolean));}else s.abertos.delete(chave);caixa.hidden=!a;b.setAttribute('aria-expanded',String(a));});
 return {b,caixa};
}
const item=(d,medida)=>el('li',{},el('span',{},d.sigla),el('span',{},d.nome??'',d.periodo?el('small',{},`${d.periodo} · ${d.texto}`):null),el('b',{},medida??''));
const bloco=(titulo,itens)=>itens.length?el('div',{},el('h4',{},titulo),el('ul',{},itens)):null;
function detalheDisciplinas(r,alvo,medida,confere,extra=[]){
 const l=abrirNumero(r,alvo),li=x=>item(x,medida(x));
 return [confere,bloco(`Contaram (${l.obtidas.length})`,l.obtidas.map(li)),bloco(`Em curso (${l.emCurso.length})`,l.emCurso.map(li)),bloco(`Não contaram (${l.outras.length})`,l.outras.map(li)),...extra].filter(Boolean);
}
const avisoSoma=(q,un)=>q.somaDasDisciplinas!==null&&q.obtido!==null&&Math.abs(q.somaDasDisciplinas-q.obtido)>.01?`A lista soma ${num(q.somaDasDisciplinas)}${un}, mas o histórico imprime ${num(q.obtido)}${un}. Vale o impresso.`:null;
const faltam=q=>q.conferir?'conferir':q.falta===null?'fora da regra':`faltam ${num(q.falta)}`;
function cartaoTipo(r,tipo){
 const qs=['aula','trabalho'].map(p=>r.requisitos.find(q=>q.tipo===tipo&&q.parte===p)??null);if(!qs.some(Boolean))return null;
 const pend=qs.filter(q=>q&&!q.cumprido),texto=pend.length?pend.map(q=>`${faltam(q)}${q.falta?' de '+q.parte:''}`).join(' e '):'✓ cumprido';
 const {b,caixa}=abre(tipo,[el('b',{},NOME_TIPO[tipo]),el('em',{classe:pend.length?'falta':'ok'},texto)],()=>{
  const avisos=qs.filter(Boolean).map(q=>avisoSoma(q,' créditos '+q.parte)).filter(Boolean);
  return detalheDisciplinas(r,{tipo},d=>`${num(d.au??0)} + ${num(d.tr??0)}`,el('p',{classe:'suave'},['Créditos aula + trabalho. O histórico não diz o tipo de cada disciplina: ele vem do currículo cadastrado no portal.',...avisos].join(' ')),
   tipo==='obrigatorias'&&pend.length?[bloco(`Do currículo, não encontradas (${r.naoCursadas.length})`,r.naoCursadas.map(d=>item(d)))]:[]);
 });
 const n=(q,p)=>{if(!q)return el('div',{});const pct=v=>Math.min(100,q.exigido?v/q.exigido*100:100),feito=pct(q.considerado??0),barra=el('div',{classe:'barra'},el('span'),el('span'));barra.children[0].style.width=feito+'%';barra.children[1].style.width=Math.min(100-feito,pct(q.emCurso))+'%';
  return el('div',{},el('b',{},num(q.considerado)),`de ${num(q.exigido)} ${p}`,barra,q.emCurso?el('div',{},`+ ${num(q.emCurso)} em curso`):null,q.compensado?el('div',{},`${num(q.compensado)} vêm da sobra de eletivas`):null);};
 return el('section',{classe:'tipo '+tipo},b,el('div',{classe:'numeros'},n(qs[0],'aula'),n(qs[1],'trabalho')),caixa);
}
function linha(rotulo,texto,ok,chave,detalhe,abaixo){
 const conteudo=[el('span',{},rotulo),el('em',{classe:ok?'ok':'falta'},`${texto} ${ok?'✓':'!'}`)];
 if(!detalhe)return el('div',{classe:'linha'},el('div',{classe:'topo'},conteudo),abaixo??null);
 const {b,caixa}=abre(chave,conteudo,detalhe);return el('div',{classe:'linha'},b,abaixo??null,caixa);
}
function linhas(r){
 const l=r.requisitos.filter(q=>!q.tipo).map((q,i)=>{
  const h=q.coluna?' h':'',un=/^cargaHoraria/.test(q.campo)?' h':q.unidade?' '+q.unidade:'';
  return linha(q.rotulo,`${num(q.obtido)} de ${num(q.exigido)}${un}`,q.cumprido,'req-'+i,
   q.coluna?()=>detalheDisciplinas(r,{coluna:q.coluna},d=>num(d[q.coluna])+h,avisoSoma(q,h)?el('p',{classe:'suave'},avisoSoma(q,h)):null):()=>[el('p',{classe:'suave'},'O histórico só imprime este total, sem a lista de atividades.')],
   !q.cumprido&&(q.falta||q.emCurso)?el('div',{classe:'suave'},[q.falta?`faltam ${num(q.falta)}${un}`:null,q.emCurso?`${num(q.emCurso)}${un} em curso`:null].filter(Boolean).join(' · ')):null);
 });
 const sem=r.semestres;if(sem.minimo!==null)l.push(linha('Semestres',`${num(sem.feitos)} (mínimo ${num(sem.minimo)}${sem.maximo?`, máximo ${num(sem.maximo)}`:''})`,sem.cumprido));
 if(r.obrigatoriasPendentes.length)l.push(linha('Disciplinas exigidas pela regra',`faltam ${num(r.obrigatoriasPendentes.length)}`,false,'exigidas',()=>[el('ul',{},r.obrigatoriasPendentes.map(d=>item(d,d.emCurso?'em curso':'')))]));
 r.grupos.forEach((g,i)=>l.push(linha(g.nome,g.cumprido?'cumprido':g.conferir?'conferir':'não cumprido',g.cumprido,'grupo-'+i,()=>[el('ul',{},g.membros.map(d=>item(d,d.cumprida?'✓':'')))])));
 return l.length?el('section',{classe:'linhas','aria-label':'Outros requisitos'},l):null;
}
function telaResultado(){
 const varios=s.resultados.length>1,r=s.resultados[s.guia],fim=[botao('Conferir outro histórico',()=>{esquecer();desenhar(true);olharAba();},'segundo')];
 // Leitor ou motor diferentes dos do portal: avisa antes do resultado.
 const velha=s.regras.leitor!==PARSER_VERSION||s.regras.motor!==ENGINE_VERSION?el('div',{classe:'nota alerta',role:'alert'},'Esta extensão e o portal estão em versões diferentes. Atualize a extensão antes de usar o resultado.'):null;
 const guias=varios?el('div',{classe:'guias',role:'group','aria-label':'Históricos lidos'},s.resultados.map((x,i)=>el('button',{type:'button','aria-pressed':String(i===s.guia),clique:()=>{s.guia=i;s.abertos.clear();desenhar();}},x.erro?`Histórico ${i+1}`:new Set(s.resultados.map(y=>y.aluno?.nusp)).size>1?`${x.aluno.nusp} · ${x.aluno.habilitacao}`:x.aluno.habilitacao,el('small',{classe:x.resultado==='APTO'?'ok':'falta'},x.erro?'não lido':VEREDITO[x.resultado].slice().reverse().join(' '))))):null;
 if(r.erro)return [velha,guias,el('div',{classe:'nota alerta',role:'alert'},r.erro),...fim];
 const [titulo,sinal]=VEREDITO[r.resultado];
 const texto=r.resultado==='APTO'?'Cumpre os requisitos cadastrados no portal.':r.resultado==='NAO_APTO'?`${r.pendencias===1?'Falta 1 requisito':`Faltam ${num(r.pendencias)} requisitos`} para se formar.`:'Não dá para decidir só com o que foi lido.';
 return [velha,guias,
  el('div',{classe:'aluno'},el('h2',{},r.aluno.nome??'Nome não lido'),el('p',{classe:'suave'},`Nº USP ${r.aluno.nusp??'não lido'} · ${r.aluno.habilitacao} · ${r.aluno.curso}`)),
  el('div',{classe:'veredito '+(r.resultado==='APTO'?'apto':'')},el('i',{'aria-hidden':'true'},sinal),el('div',{},el('strong',{},titulo),el('small',{},texto))),
  r.concluinte?el('div',{classe:'nota forte'},el('strong',{},'Possível concluinte. '),r.concluinte):null,
  r.motivos.length?el('div',{classe:'nota alerta'},el('strong',{},'Confira:'),el('ul',{},r.motivos.map(m=>el('li',{},m)))):null,
  el('p',{classe:'nota'},AVISO),
  ...['obrigatorias','eletivas','livres'].map(t=>cartaoTipo(r,t)),linhas(r),
  r.avisos?.length?el('details',{classe:'nota'},el('summary',{},`Avisos da leitura (${r.avisos.length})`),el('ul',{},r.avisos.map(a=>el('li',{},a)))):null,
  ...fim];
}
function rodape(){
 const r=s.resultados?.[s.guia]?.regra;if(!r)return 'Só consulta o Júpiter. Não altera nada.';
 const quando=r.revisadaEm?new Date(r.revisadaEm).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}):null;
 return ['Só leitura',`regras do currículo ${r.curriculo??'não informado'}`,quando?`revisadas em ${quando}`:null].filter(Boolean).join(' · ');
}
function desenhar(focar=false){
 $('setor').textContent=s.conta?setorDaConta(s.conta):s.tela==='conectando'?'Conectando ao portal…':'Não conectado';
 $('tela').setAttribute('aria-busy',String(s.lendo));$('tela').replaceChildren(...TELAS[s.tela]().filter(Boolean));$('rodape').textContent=rodape();
 if(focar)$('tela').focus();
}

// A sessão é conferida ao voltar ao painel, quando uma aba do portal muda e de
// tempos em tempos: sair do portal encerra também a extensão.
desenhar();conectar();
setInterval(()=>{if(document.visibilityState==='visible')conectar();},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&s.tela==='entrar')conectar();},4000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')conectar();});
window.addEventListener('focus',conectar);
chrome.tabs.onActivated.addListener(()=>{olharAba();});
chrome.tabs.onUpdated.addListener((id,mudou,aba)=>{if(mudou.status!=='complete')return;if(aba.url?.startsWith(PORTAL))conectar();else if(aba.active)olharAba();});
