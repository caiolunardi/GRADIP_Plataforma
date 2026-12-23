// Conteúdo da janela flutuante: entrada pelo portal, busca pelo número USP e
// conferência dos requisitos de formação. A moldura (abrir, mover, minimizar) é
// de janela.js. O que foi lido fica só na memória do navegador e some quando a
// janela fecha, a sessão do portal acaba ou a conta muda.
import * as pdfjs from './pdfjs/pdf.min.mjs';
import {PORTAL,peloFundo,setorDaConta} from './portal.js';
import {JUPITER,TELA_DO_HISTORICO,podeLer,haHistorico,buscarPdf} from './captura.js';
import {consultarPrograma,buscarHistorico,lerResposta,programasDoIP,habilitacoesAbertas,enderecoDoHistorico,ehOPedido} from './consulta.js';
import {criarCerebro} from './cerebro.js';
import {lerPdf,LIMITE_PDF} from './leitura.js';
import {conferir,abrirNumero,progresso,AVISO,PARSER_VERSION,ENGINE_VERSION} from './conferencia.js';
pdfjs.GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('pdfjs/pdf.worker.min.mjs');

const $=id=>document.getElementById(id);
const s={tela:'conectando',conta:null,historicoAberto:false,lendo:null,erro:null,semLogin:false,pede:null,nusp:'',aluno:null,habs:null,marcadas:new Set(),buscando:false,resultados:null,guia:0,regras:null,abertos:new Set(),mini:false};
// Na ficha do aluno, este mesmo conteúdo aparece num quadro do portal
// (src/ui/progresso-curso.js), sem moldura nem campo de busca: o portal diz só o
// número USP, e nada do que é lido volta para a página.
const FICHA=location.search==='?ficha';let pedido=null;
let vez=0,conectando=false,minhaAba=null;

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
function esquecerResultado(){vez++;Object.assign(s,{lendo:null,erro:null,semLogin:false,pede:null,buscando:false,resultados:null,guia:0,regras:null});s.abertos.clear();}
function esquecer(){esquecerResultado();Object.assign(s,{nusp:'',aluno:null,habs:null});s.marcadas.clear();}
async function conectar(){
 if(conectando)return;conectando=true;
 try{
  const conta=await peloFundo('conta');
  // Outra conta no portal: nada da anterior continua na tela.
  if(s.conta&&s.conta.referencia!==conta.referencia){esquecer();s.tela='conectando';}
  const antes=s.tela;s.conta=conta;if(['conectando','entrar','sem-portal'].includes(s.tela))s.tela='inicio';
  if(antes!==s.tela){desenhar();falar('Conectado ao portal.');}else $('setor').textContent=setorDaConta(conta);
  if(FICHA)iniciarFicha();else await olharAba();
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
 if(!(await estaAba())?.url?.startsWith(PORTAL+'/'))return abrirAba(PORTAL+'/');
 await conectar();if(s.tela==='entrar'){s.semLogin=true;desenhar();}
}
async function abrirAba(url){
 const prefixo=url.split('?')[0],[aba]=await chrome.tabs.query({url:prefixo+'*',currentWindow:true});
 if(aba)await chrome.tabs.update(aba.id,{active:true});else await chrome.tabs.create({url});
}
// Sem login, a tela de consulta leva sozinha ao login do Júpiter. Se a janela já
// está numa aba do Júpiter, é essa aba que vai; depois do login ela reabre.
async function abrirJupiter(){
 const aba=await abaDoJupiter();
 if(aba)await chrome.tabs.update(aba.id,{active:true,url:TELA_DO_HISTORICO});else await chrome.tabs.create({url:TELA_DO_HISTORICO});
}

// Um clique na ficha faz tudo: busca o aluno e analisa as habilitações abertas.
async function iniciarFicha(){
 if(!pedido||!s.conta||s.lendo||s.buscando||s.nusp===pedido)return;
 await buscarAluno(pedido);
}
function repetir(){
 ({busca:()=>{const n=s.nusp;s.nusp='';buscarAluno(n);},analise:analisarMarcadas,aberto:lerAberto})[s.pede]?.();
}

/* Júpiter */
// A aba onde a janela está. Se for a do portal, a consulta usa uma aba do
// Júpiter já aberta nesta mesma janela do navegador.
const estaAba=()=>chrome.tabs.getCurrent();
async function abaDoJupiter(){
 const aqui=await estaAba();if(podeLer(aqui?.url))return aqui;
 return (await chrome.tabs.query({url:JUPITER+'*',currentWindow:true})).find(a=>podeLer(a.url)&&!a.discarded)??null;
}
const precisaDoJupiter=texto=>Object.assign(new Error(texto),{jupiter:true});
// Roda a função na página principal da aba do Júpiter e devolve o que ela leu.
async function noJupiter(func,...args){
 const aba=await abaDoJupiter();if(!aba)throw precisaDoJupiter('Preciso de uma aba do Júpiter aberta e com login.');
 let r;try{[{result:r}]=await chrome.scripting.executeScript({target:{tabId:aba.id},func,args});}catch{r=null;}
 if(!r)throw new Error('A página do Júpiter mudou durante a consulta. Tente de novo.');
 if(r.motivo==='sem_sessao')throw precisaDoJupiter('Você não está com login no Júpiter, ou ele expirou.');
 if(r.motivo)throw new Error(FALHAS[r.motivo]??FALHAS.falhou);
 return r;
}
async function olharAba(){
 if(!s.conta)return;
 let ha=false;try{const aba=await estaAba();if(podeLer(aba?.url))ha=(await chrome.scripting.executeScript({target:{tabId:aba.id,allFrames:true},func:haHistorico})).some(r=>r.result);}catch{/* aba fechou ou ainda carrega */}
 if(ha!==s.historicoAberto){s.historicoAberto=ha;const b=$('aberto');if(b)b.hidden=!ha;}
}
const FALHAS={recusado:'O Júpiter recusou a consulta.',grande:'O PDF passa de 10 MB.',outra_coisa:'O Júpiter respondeu algo diferente do esperado.',demorou:'O Júpiter demorou demais para responder.',falhou:'Não consegui falar com o Júpiter.'};
async function daPagina(){
 const aba=await estaAba();if(!podeLer(aba?.url))throw new Error('Esta aba não é a do Júpiter.');
 let respostas;try{respostas=(await chrome.scripting.executeScript({target:{tabId:aba.id,allFrames:true},func:buscarPdf})).map(r=>r.result);}catch{throw new Error('A página do Júpiter mudou durante a leitura. Tente de novo.');}
 const achado=respostas.find(r=>r?.pdf);if(achado)return bytesDe(achado.pdf);
 const motivos=[...new Set(respostas.flatMap(r=>r?.motivos??[]))];
 if(motivos.includes('sem_sessao'))throw precisaDoJupiter('Sua sessão no Júpiter expirou.');
 throw new Error(motivos.map(m=>FALHAS[m]).filter(Boolean).join(' ')||'Não encontrei um histórico aberto nesta aba.');
}
async function doArquivo(f){if(f.size>LIMITE_PDF)throw new Error('O PDF passa de 10 MB.');return new Uint8Array(await f.arrayBuffer());}


/* Busca pelo número USP */
async function buscarAluno(valor){
 const nusp=valor.trim().replace(/[.\s-]/g,'');
 if(s.lendo||(nusp===s.nusp&&(s.buscando||s.habs)))return;
 esquecer();s.nusp=nusp;s.tela='inicio';
 if(!nusp){desenhar();return;}
 if(!/^\d{4,9}$/.test(nusp)){s.erro='Digite só o número USP, sem letras.';desenhar();return;}
 const minha=vez;s.buscando=true;desenhar();falar('Buscando o aluno.');
 try{
  const programas=lerResposta((await noJupiter(consultarPrograma,nusp,'0','P')).resposta),doIP=programasDoIP(programas);if(minha!==vez)return;
  if(!programas.length)throw new Error('Não encontrei aluno de graduação com este número USP.');
  s.aluno={nusp,nome:String(programas[0].nompes??'').trim()};
  if(!doIP.length)throw new Error('Este aluno não tem programa no Instituto de Psicologia.');
  const habs=[];for(const p of doIP){habs.push(...habilitacoesAbertas(lerResposta((await noJupiter(consultarPrograma,nusp,p.numero,'H')).resposta),p));if(minha!==vez)return;}
  s.habs=habs;s.marcadas=new Set(habs.map(h=>h.chave));
  if(FICHA&&habs.length){s.buscando=false;analisarMarcadas();return;}
  falar(habs.length?`${s.aluno.nome}. ${plural(habs.length,'habilitação aberta','habilitações abertas')}.`:'Nenhuma habilitação aberta.');
 }catch(e){if(minha!==vez)return;s.pede=e.jupiter?'busca':null;s.erro=e.message;falar(e.message);}
 finally{if(minha===vez){s.buscando=false;desenhar();if(FICHA)return;const alvo=document.querySelector('#habs input')??$('nusp');alvo?.focus();}}
}
// Um histórico por vez: a falha em um não perde os outros.
function analisarMarcadas(){
 const aluno=s.aluno,escolhidas=s.habs.filter(h=>s.marcadas.has(h.chave));if(!escolhidas.length)return;
 return executar(async(regras,ainda)=>{
  const saida=[];
  for(const [i,h] of escolhidas.entries()){
   if(!ainda())return [];
   s.lendo=escolhidas.length>1?`Puxando o histórico de ${h.nome} (${i+1} de ${escolhidas.length})…`:`Puxando o histórico de ${h.nome}…`;desenhar();
   try{
    const lido=await lerPdf(bytesDe((await noJupiter(buscarHistorico,enderecoDoHistorico(aluno,h))).pdf),pdfjs);
    if(lido.erro)throw new Error(lido.erro);
    const certo=lido.historicos.find(x=>ehOPedido(x,aluno,h));
    if(!certo)throw new Error('O Júpiter devolveu um histórico que não é o pedido, e ele foi descartado. Gere o histórico no Júpiter e use "Conferir o histórico aberto".');
    saida.push(conferir(certo,regras.conjuntos));
   }catch(e){if(e.jupiter)throw e;saida.push({erro:e.message,rotulo:h.nome});}
  }
  return saida;
 },'analise');
}
const conferirPdf=obter=>{s.aluno=null;s.habs=null;s.nusp='';return executar(async regras=>{
 const lido=await lerPdf(await obter(),pdfjs);if(lido.erro)throw new Error(lido.erro);
 return lido.historicos.map(h=>conferir(h,regras.conjuntos));
},'aberto');};
const bytesDe=b64=>Uint8Array.from(atob(b64),c=>c.charCodeAt(0));

async function executar(obter,origem){
 if(s.lendo)return;
 esquecerResultado();const minha=vez;s.tela='requisitos';s.lendo='Lendo o histórico e buscando as regras no portal…';desenhar();falar('Lendo o histórico.');
 try{
  // As regras vêm do portal a cada conferência: mudança lá vale na hora.
  const regras=await peloFundo('regras');if(minha!==vez)return;
  const resultados=await obter(regras,()=>minha===vez);if(minha!==vez)return;
  s.regras={leitor:regras.leitor,motor:regras.motor};s.resultados=resultados;
  falar(s.resultados.map(r=>r.erro??`${r.aluno.habilitacao}: ${VEREDITO[r.resultado][0]}.`).join(' '));
 }catch(e){
  if(minha!==vez)return;
  if(e.semSessao){desconectar(e);return;}
  s.pede=e.jupiter?origem:null;s.erro=e.message;falar(e.message);
 }finally{if(minha===vez){s.lendo=null;desenhar(!s.mini&&!FICHA);}}
}

/* Telas */
const quadro=(titulo,texto,...resto)=>el('section',{classe:'quadro'},el('div',{},el('h2',{},titulo),el('p',{},texto)),...resto);
const lerAberto=()=>conferirPdf(daPagina);
function campoArquivo(){
 const entrada=el('input',{type:'file',accept:'application/pdf'}),caixa=el('label',{classe:'arquivo'},'Ou arraste aqui o PDF baixado, ou clique para escolher',entrada);
 entrada.addEventListener('change',()=>{const f=entrada.files[0];if(f)conferirPdf(()=>doArquivo(f));});
 caixa.addEventListener('dragover',e=>{e.preventDefault();caixa.classList.add('sobre');});caixa.addEventListener('dragleave',()=>caixa.classList.remove('sobre'));
 caixa.addEventListener('drop',e=>{e.preventDefault();caixa.classList.remove('sobre');const f=e.dataTransfer.files[0];if(f)conferirPdf(()=>doArquivo(f));});
 return caixa;
}
const TELAS={
 conectando:()=>[el('p',{classe:'suave'},'Conectando ao portal…')],
 entrar:()=>[quadro('Entre no portal','Use o seu e-mail USP.'),botao('Entrar com o e-mail USP',entrarNoPortal),s.semLogin?el('div',{classe:'nota alerta',role:'alert'},'O portal está aberto nesta aba, mas ainda não encontrei o seu login. Entre por ele e volte aqui.'):null,el('p',{classe:'suave'},'Se o portal já estiver aberto neste navegador, a extensão entra sozinha.')],
 'sem-portal':()=>[el('div',{classe:'nota alerta',role:'alert'},s.erro),botao('Tentar de novo',conectar),botao('Abrir o portal',()=>abrirAba(PORTAL+'/'),'segundo')],
 inicio:()=>FICHA?[s.pede?pedirJupiter():s.erro?el('div',{classe:'nota alerta',role:'alert'},s.erro):s.habs?listaDeHabilitacoes():el('p',{classe:'suave'},'Buscando no Júpiter…')]:[formulario(),...(s.buscando?[el('p',{classe:'suave'},'Buscando no Júpiter…')]:[]),
  s.pede?pedirJupiter():s.erro?el('div',{classe:'nota alerta',role:'alert'},s.erro):null,
  s.habs?listaDeHabilitacoes():null,
  botaoAberto(),
  s.habs?null:el('details',{classe:'outros'},el('summary',{},'Já tenho o PDF'),campoArquivo()),
  s.habs||s.buscando?null:el('p',{classe:'suave breve'},'Em breve: levar cadastro ao portal e consultar a estrutura curricular.')],
 requisitos:()=>[
  FICHA?null:el('div',{classe:'nav'},el('button',{type:'button',classe:'voltar',clique:voltar},s.habs?'‹ Habilitações':'‹ Início'),el('h2',{},'Requisitos de formação')),
  ...(s.lendo?[el('p',{classe:'suave'},s.lendo)]:s.resultados?telaResultado():[s.pede?pedirJupiter():el('div',{classe:'nota alerta',role:'alert'},s.erro),s.pede||FICHA?null:campoArquivo()])],
};
function voltar(){esquecerResultado();s.tela='inicio';desenhar();$('nusp')?.focus();olharAba();}
function formulario(){
 const campo=el('input',{id:'nusp',inputmode:'numeric',autocomplete:'off',maxlength:'12',placeholder:'Digite e aperte TAB','aria-describedby':'nome-aluno'});campo.value=s.nusp;
 // TAB sai do campo e dispara "change"; Enter envia o formulário.
 campo.addEventListener('change',()=>buscarAluno(campo.value));
 const f=el('form',{classe:'busca'},el('label',{for:'nusp'},'Número USP do aluno'),el('div',{classe:'campo'},campo,el('button',{type:'submit','aria-label':'Buscar aluno',title:'Buscar'},icone('M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12M20 20l-4.5-4.5'))),el('p',{id:'nome-aluno',classe:'nome'},s.aluno?.nome??''));
 f.addEventListener('submit',e=>{e.preventDefault();buscarAluno(campo.value);});return f;
}
function listaDeHabilitacoes(){
 if(!s.habs.length)return el('div',{classe:'nota alerta'},'Este aluno não tem habilitação aberta na Psicologia.');
 const analisar=botao('',analisarMarcadas),contar=()=>{const n=s.marcadas.size;analisar.textContent=n?`Analisar ${plural(n,'habilitação','habilitações')}`:'Marque uma habilitação';analisar.disabled=!n;};contar();
 const parados=[...new Set(s.habs.map(h=>h.situacaoPrograma).filter(x=>x&&!['ativo','reativado'].includes(x)))];
 return el('fieldset',{id:'habs'},el('legend',{},'Habilitações abertas'),
  parados.length?el('div',{classe:'nota alerta'},`O programa está ${parados.join(' e ')} no Júpiter.`):null,
  s.habs.map(h=>{const c=el('input',{type:'checkbox'});c.checked=s.marcadas.has(h.chave);c.addEventListener('change',()=>{if(c.checked)s.marcadas.add(h.chave);else s.marcadas.delete(h.chave);contar();guardar();});
   return el('label',{classe:'hab'},c,el('span',{},el('b',{},h.nome),el('small',{},`${h.curso}/${h.codigo}${h.inicio?` · desde ${h.inicio}`:''}`)));}),analisar);
}
const botaoAberto=()=>{const b=el('button',{type:'button',id:'aberto',classe:'ligacao',clique:lerAberto},'Conferir o histórico aberto nesta aba');b.hidden=!s.historicoAberto;return b;};
function pedirJupiter(){
 return quadro('Entre no Júpiter',s.erro,botao('Abrir o Júpiter',abrirJupiter),botao('Já entrei, tentar de novo',repetir,'segundo'),el('p',{classe:'suave'},'A extensão não vê nem guarda a sua senha.'));
}
const VEREDITO={APTO:['APTO','✓'],NAO_APTO:['NÃO APTO','!'],CONFERIR:['CONFERIR','?']};
const NOME_TIPO={obrigatorias:'Obrigatórias',eletivas:'Optativas eletivas',livres:'Optativas livres'};
function abre(chave,conteudo,detalhe,regiao=null){
 // Cada número abre as disciplinas que o formam (EXT-17).
 const id='d-'+chave,aberto=s.abertos.has(chave),b=el('button',{type:'button',classe:'topo','aria-expanded':String(aberto),'aria-controls':id,'data-regiao-cartao':regiao},...conteudo);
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
 },tipo);
 const n=(q,p)=>{if(!q)return el('div',{});const pct=v=>Math.min(100,q.exigido?v/q.exigido*100:100),feito=pct(q.considerado??0),barra=el('div',{classe:'barra'},el('span'),el('span'));barra.children[0].style.width=feito+'%';barra.children[1].style.width=Math.min(100-feito,pct(q.emCurso))+'%';
  return el('div',{},el('b',{},num(q.considerado)),`de ${num(q.exigido)} ${p}`,barra,q.emCurso?el('div',{},`+ ${num(q.emCurso)} em curso`):null,q.compensado?el('div',{},`${num(q.compensado)} vêm da sobra de eletivas`):null);};
 return el('section',{classe:'tipo '+tipo},b,el('div',{classe:'numeros'},n(qs[0],'aula'),n(qs[1],'trabalho')),caixa);
}
function linha(rotulo,texto,ok,chave,detalhe,abaixo,regiao){
 const conteudo=[el('span',{},rotulo),el('em',{classe:ok?'ok':'falta'},`${texto} ${ok?'✓':'!'}`)];
 if(!detalhe)return el('div',{classe:'linha'},el('div',{classe:'topo'},conteudo),abaixo??null);
 const {b,caixa}=abre(chave,conteudo,detalhe,regiao);return el('div',{classe:'linha'},b,abaixo??null,caixa);
}
const REGIAO_DO_CAMPO={cargaHorariaEstagio:'estagio',cargaHorariaEXT:'ext',cargaHorariaAAC:'aac'};
function linhas(r){
 const l=r.requisitos.filter(q=>!q.tipo).map((q,i)=>{
  const h=q.coluna?' h':'',un=/^cargaHoraria/.test(q.campo)?' h':q.unidade?' '+q.unidade:'';
  return linha(q.rotulo,`${num(q.obtido)} de ${num(q.exigido)}${un}`,q.cumprido,'req-'+i,
   q.coluna?()=>detalheDisciplinas(r,{coluna:q.coluna},d=>num(d[q.coluna])+h,avisoSoma(q,h)?el('p',{classe:'suave'},avisoSoma(q,h)):null):()=>[el('p',{classe:'suave'},'O histórico só imprime este total, sem a lista de atividades.')],
   !q.cumprido&&(q.falta||q.emCurso)?el('div',{classe:'suave'},[q.falta?`faltam ${num(q.falta)}${un}`:null,q.emCurso?`${num(q.emCurso)}${un} em curso`:null].filter(Boolean).join(' · ')):null,REGIAO_DO_CAMPO[q.campo]);
 });
 const sem=r.semestres;if(sem.minimo!==null)l.push(linha('Semestres',`${num(sem.feitos)} (mínimo ${num(sem.minimo)}${sem.maximo?`, máximo ${num(sem.maximo)}`:''})`,sem.cumprido));
 if(r.obrigatoriasPendentes.length)l.push(linha('Disciplinas exigidas pela regra',`faltam ${num(r.obrigatoriasPendentes.length)}`,false,'exigidas',()=>[el('ul',{},r.obrigatoriasPendentes.map(d=>item(d,d.emCurso?'em curso':'')))]));
 r.grupos.forEach((g,i)=>l.push(linha(g.nome,g.cumprido?'cumprido':g.conferir?'conferir':'não cumprido',g.cumprido,'grupo-'+i,()=>[el('ul',{},g.membros.map(d=>item(d,d.cumprida?'✓':'')))])));
 return l.length?el('section',{classe:'linhas','aria-label':'Outros requisitos'},l):null;
}
// O mesmo desenho continua ao trocar de habilitação ou restaurar a janela.
const cerebros=new WeakMap();
const temaClaro=()=>{const t=document.documentElement.style.colorScheme;return t?t==='light':matchMedia('(prefers-color-scheme:light)').matches;};
function cerebro(r){
 let c=cerebros.get(r);
 if(!c){
  const p=progresso(r);if(!p)return null;
  if(!FICHA)c={...criarCerebro(p,{aoEscolher:mostrarRequisito,claro:temaClaro})};
  else{
   // Na ficha, pequeno e ao lado do número; o texto troca com a região apontada.
   const n=el('b'),nome=el('span'),falta=el('small');
   const dizer=x=>{n.textContent=x?.naoLido?'?':(x??p).pct+'%';nome.textContent=x?x.nome:'concluído';falta.textContent=x?x.texto:p.falta;falta.className=(x?x.cumprido:p.pct===100)?'ok':'falta';};dizer(null);
   c={...criarCerebro(p,{aoEscolher:mostrarRequisito,aoFocar:dizer,discreto:true,claro:temaClaro})};
   c.tela=el('div',{classe:'progresso'},c.tela,el('div',{'aria-hidden':'true'},n,nome,falta));
  }
  cerebros.set(r,c);
 }
 requestAnimationFrame(c.animar);return c.tela;
}
// Clicar numa região leva ao cartão dela, com as disciplinas abertas.
function mostrarRequisito(chave){
 const b=document.querySelector(`#tela [data-regiao-cartao="${chave}"]`);if(!b)return;
 if(b.getAttribute('aria-expanded')==='false')b.click();
 b.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});b.focus({preventScroll:true});
}
function telaResultado(){
 const varios=s.resultados.length>1,r=s.resultados[s.guia],fim=FICHA?[]:[botao('Analisar outro aluno',()=>{esquecer();voltar();},'segundo')];
 // Leitor ou motor diferentes dos do portal: avisa antes do resultado.
 const velha=s.regras.leitor!==PARSER_VERSION||s.regras.motor!==ENGINE_VERSION?el('div',{classe:'nota alerta',role:'alert'},'Esta extensão e o portal estão em versões diferentes. Atualize a extensão antes de usar o resultado.'):null;
 const guias=varios?el('div',{classe:'guias',role:'group','aria-label':'Históricos lidos'},s.resultados.map((x,i)=>el('button',{type:'button','aria-pressed':String(i===s.guia),clique:()=>{s.guia=i;s.abertos.clear();desenhar();}},x.erro?x.rotulo??`Histórico ${i+1}`:new Set(s.resultados.filter(y=>!y.erro).map(y=>y.aluno.nusp)).size>1?`${x.aluno.nusp} · ${x.aluno.habilitacao}`:x.aluno.habilitacao,el('small',{classe:x.resultado==='APTO'?'ok':'falta'},x.erro?'não lido':VEREDITO[x.resultado].slice().reverse().join(' '))))):null;
 if(r.erro)return [velha,guias,el('div',{classe:'nota alerta',role:'alert'},r.erro),...fim];
 const [titulo,sinal]=VEREDITO[r.resultado];
 const texto=r.resultado==='APTO'?'Cumpre os requisitos cadastrados no portal.':r.resultado==='NAO_APTO'?`${r.pendencias===1?'Falta 1 requisito':`Faltam ${num(r.pendencias)} requisitos`} para se formar.`:'Não dá para decidir só com o que foi lido.';
 return [velha,guias,
  el('div',{classe:'aluno'},el('h2',{},r.aluno.nome??'Nome não lido'),el('p',{classe:'suave'},`Nº USP ${r.aluno.nusp??'não lido'} · ${r.aluno.habilitacao} · ${r.aluno.curso}`)),
  el('div',{classe:'veredito '+(r.resultado==='APTO'?'apto':'')},el('i',{'aria-hidden':'true'},sinal),el('div',{},el('strong',{},titulo),el('small',{},texto))),
  cerebro(r),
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
const TITULOS={APTO:'Apto',NAO_APTO:'Não apto',CONFERIR:'Conferir'};
function pilula(){
 const r=s.resultados?.[s.guia],nome=r?.aluno?.nome??s.aluno?.nome;
 $('pilula-nome').textContent=nome||'GRADIP Bridge';
 $('pilula-estado').textContent=s.lendo||s.buscando?'Consultando…':r?.resultado?`${r.aluno.habilitacao}: ${TITULOS[r.resultado].toLowerCase()}`:s.conta?'Clique para abrir':'Não conectado';
 $('pilula-estado').className=r?.resultado?(r.resultado==='APTO'?'ok':'falta'):'';
 $('pilula').setAttribute('aria-label',`Abrir a GRADIP Bridge. ${$('pilula-nome').textContent}. ${$('pilula-estado').textContent}`);
}
function desenhar(focar=false){
 $('setor').textContent=s.conta?setorDaConta(s.conta):s.tela==='conectando'?'Conectando ao portal…':'Não conectado';
 $('tela').setAttribute('aria-busy',String(!!s.lendo||s.buscando));$('tela').replaceChildren(...TELAS[s.tela]().filter(Boolean));$('rodape').textContent=rodape();
 document.body.classList.toggle('mini',s.mini);$('pilula').hidden=!s.mini;pilula();
 if(focar)$('tela').focus();medir();guardar();
}

/* Moldura: a janela em volta é da página; daqui só saem o tamanho e o pedido de fechar. */
const emQuadro=parent!==window;
const moldura=m=>{if(emQuadro)parent.postMessage(m,location.ancestorOrigins?.[0]??'*');};
function medir(){
 const p=$('pilula');
 moldura(s.mini?{tipo:'tamanho',mini:true,largura:Math.ceil(p.getBoundingClientRect().width),altura:Math.ceil(p.getBoundingClientRect().height)}:{tipo:'tamanho',mini:false,altura:Math.ceil($('topo').offsetHeight+$('tela').offsetHeight+$('rodape').offsetHeight)});
}
function minimizar(v){s.mini=v;desenhar();(v?$('pilula'):$('minimizar')).focus();}
$('minimizar').addEventListener('click',()=>minimizar(true));$('pilula').addEventListener('click',()=>minimizar(false));
const fechar=()=>{if(!FICHA)moldura({tipo:'fechar'});};
$('fechar').addEventListener('click',fechar);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented)fechar();});
new ResizeObserver(medir).observe($('tela'));

// Trocar de página no Júpiter refaz a janela. Para o resultado não se perder,
// ele fica em chrome.storage.session: memória do navegador, sem ir para o disco,
// apagada ao fechar a janela, a aba ou o navegador. Só volta para a mesma conta.
function guardar(){
 if(!minhaAba||!emQuadro||FICHA)return;
 const chave='dados-'+minhaAba;
 if(!s.conta){if(s.tela==='entrar')chrome.storage.session.remove(chave);return;}
 chrome.storage.session.set({[chave]:{conta:s.conta.referencia,nusp:s.nusp,aluno:s.aluno,habs:s.habs,marcadas:[...s.marcadas],resultados:s.resultados,guia:s.guia,regras:s.regras,mini:s.mini}}).catch(()=>{});
}
async function retomar(){
 if(FICHA)return true;
 minhaAba=(await estaAba())?.id??null;if(!minhaAba||!emQuadro)return false;
 const chave='dados-'+minhaAba,d=(await chrome.storage.session.get(chave))[chave];if(!d)return false;
 s.mini=d.mini===true;
 const conta=await peloFundo('conta').catch(()=>null);if(conta?.referencia!==d.conta)return true;
 Object.assign(s,{conta,tela:d.resultados?'requisitos':'inicio',nusp:d.nusp,aluno:d.aluno,habs:d.habs,marcadas:new Set(d.marcadas),resultados:d.resultados,guia:d.guia,regras:d.regras});return true;
}

// A sessão é conferida ao voltar à janela, quando uma aba do portal muda e de
// tempos em tempos: sair do portal encerra também a extensão.
// Tema do portal (fundo.js); na ficha, quem diz é a própria página.
function vestir(t){
 if(t!=='light'&&t!=='dark')return;
 document.documentElement.style.colorScheme=t;cerebros.get(s.resultados?.[s.guia])?.animar();if(!FICHA)moldura({tipo:'tema',tema:t});
}
if(!FICHA){
 chrome.storage.session.onChanged.addListener(m=>vestir(m.tema?.newValue));
 vestir((await chrome.storage.session.get('tema')).tema);
}
if(FICHA){
 document.body.classList.add('ficha');
 addEventListener('message',e=>{
  // Só a página do portal, e só estes três avisos: tema, mouse fora e número USP.
  if(e.source!==parent||e.origin!==PORTAL)return;
  if(e.data?.tipo==='tema'){vestir(e.data.tema);return;}
  if(e.data?.tipo==='saiu'){document.querySelector('canvas.cerebro')?.dispatchEvent(new Event('pointerleave'));return;}
  if(e.data?.tipo!=='analisar'||!/^\d{4,15}$/.test(e.data.nusp))return;
  if(pedido===e.data.nusp)return;
  pedido=e.data.nusp;iniciarFicha();
 });
 if(location.ancestorOrigins?.[0]===PORTAL)parent.postMessage({tipo:'pronto'},PORTAL);
}
desenhar();const refeita=await retomar().catch(()=>false);desenhar();await conectar();
// Refeita depois de uma troca de página, a janela não rouba o foco do Júpiter.
if(!refeita)($('nusp')??$('tela')).focus();
setInterval(()=>{if(document.visibilityState==='visible')conectar();},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&s.tela==='entrar')conectar();else if(document.visibilityState==='visible'&&s.tela==='inicio')olharAba();},4000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;
 // Voltando do login no Júpiter, a ficha tenta de novo sozinha.
 if(FICHA&&s.conta&&s.pede&&!s.lendo&&!s.buscando)repetir();else conectar();});
window.addEventListener('focus',conectar);
chrome.tabs.onUpdated.addListener((id,mudou,aba)=>{if(mudou.status==='complete'&&aba.url?.startsWith(PORTAL))conectar();});
