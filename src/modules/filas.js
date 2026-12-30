// Controle da Central de atendimento (Chamados, etapa 1B): "Minha fila", o
// painel do setor, a fila aberta e o "Ver como". Lê só o que está na tela e
// relê quando algo muda. Quem decide o que cada um vê é o servidor.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {criarJanelaEmbutida} from './central-notificacoes.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {renderFilas,chaveDaLinha,destinoDaLinha,pessoasDoPainel,lembrarAssuntos,TODOS_OS_ASSUNTOS} from '../ui/filas.js';
import {menuOferecido} from '../ui/menus-com-chave.js';
import {plural} from '../ui/encaminhar.js';
import {esc} from '../ui/escape.js';
import {LIMITE_DO_LOTE,mensagemDeMovimento} from './encaminhar.js';
import {filas,verComo,definirVerComo,definirFilas} from './filas-estado.js';

const POR_PAGINA=30,LIVRE='LIVRE',SITUACOES=['FAZER','ESPERA','CONCLUIDO','CONSULTA'];
const DESLIGADAS=['FILAS_DESLIGADAS','FUNCAO_DESLIGADA','OPERACAO_FORA_DO_PILOTO','OPERACAO_DESCONHECIDA'];
const filtroInicial=()=>({situacao:'FAZER',servico:'',termo:'',pagina:0});
const inicial=()=>({ver:null,chefia:false,minha:null,painel:null,fila:null,pessoa:LIVRE,setor:null,filtro:filtroInicial(),sel:new Map(),mudaram:new Set(),carregando:false,erro:'',novidade:false,semConexao:'',lidoEm:'',pessoasVerComo:null,identificar:null});
// O que o endereço pede (links do aviso do perfil): visão, serviço e situação.
export function pedidoDaUrl(hash=globalThis.location?.hash??''){
 const q=new URLSearchParams(String(hash).split('?')[1]??''),ver=q.get('ver'),servico=q.get('servico')??'';
 return {ver:['painel','minha','anteriores'].includes(ver)?ver:null,servico:servico===TODOS_OS_ASSUNTOS||/^[A-Z][A-Z._]{1,39}$/.test(servico)?servico:'',situacao:SITUACOES.includes(q.get('situacao'))?q.get('situacao'):'FAZER',identificar:/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(q.get('identificacao')??'')?q.get('identificacao'):null};
}
// Depois de uma recusa: o que mudou entre o que foi escolhido e o que está lá.
export function conferirSelecao(itens,linhas){
 const agora=new Map(linhas.map(l=>[chaveDaLinha(l),l])),mudaram=[],sairam=[],iguais=[];
 for(const i of itens){const l=agora.get(chaveDaLinha(i));(!l?sairam:l.versao!==i.versao?mudaram:iguais).push(l??i);}
 return {mudaram,sairam,iguais};
}

export function criarControleFilas({config=trtConfig,api=config.api?criarClienteTrt(config.api):null,abrirNaCentral=null,movimentos=null,anteriores=null,identificacao=null,aoLer=()=>{},aoDesligar=()=>{},agora=()=>Date.now()}={}){
 let host=null,conteudo=null,abort=null,consulta=0,espera=null,s=inicial(),arrastando=null,segurando=false,pinturaEsperando=false,envios=null,proximo=null;
 // Os números lidos aqui servem ao aviso do perfil, menos os de outra pessoa.
 const ler=lido=>{if(!verComo())aoLer(lido);};
 const op=async(codigo,dados)=>(await api.operacao(codigo,dados)).resultado;
 const embutida=criarJanelaEmbutida({abrirNaCentral,aoFechar:id=>{const p=proximo;proximo=null;void carregar().then(()=>p&&abrirProximo(p)||focar(`[data-fila="abrir"][data-chave*="${id}"]`)||focar('#fila-titulo'));},aoFalhar:()=>{s.erro='Não foi possível abrir este pedido. Ele pode ter passado para outra pessoa.';void carregar({manterErro:true});}});
 const focar=seletor=>{const el=conteudo?.querySelector(seletor);el?.focus();return Boolean(el);};
 const ocupada=()=>Boolean(s.sel.size||s.identificar||arrastando||embutida.aberta()||movimentos?.aberta()||conteudo?.contains(globalThis.document?.activeElement)&&globalThis.document.activeElement.matches('input[type=search]'));
 // Redesenhar no meio do arrasto, ou entre apertar e soltar o botão do mouse,
 // tiraria o cartão da mão da pessoa ou perderia o clique: a leitura que
 // terminar nessa hora aparece assim que ela largar.
 function pintar(){
  if(!conteudo?.isConnected)return;if(arrastando||segurando){pinturaEsperando=true;return;}const foco=captureFocus(conteudo),v=filas();
  conteudo.innerHTML=renderFilas({...s,envios:verComo()?s.ver==='minha'?s.minha?.envios:null:envios,vendo:verComo(),mestre:v.mestre,semPessoa:v.semPessoa,chamados:menuOferecido('gerenciador-chamados')},agora());restoreFocus(conteudo,foco);
 }

 // ---- Leitura ----
 async function carregar({manterErro=false}={}){
  clearTimeout(espera);if(!api||!host||filas().semPessoa){pintar();return;}
  const vez=++consulta;s.carregando=true;s.novidade=false;if(!manterErro)s.erro='';pintar();
  const parar=()=>vez!==consulta||!host;
  try{
   if(s.ver===null){const vendo=verComo(),pedida=s.pedida?.ver;s.chefia=vendo?Boolean(vendo.cargo):filas().chefia;s.ver=pedida&&(s.chefia||pedida==='minha')?pedida:s.chefia?'painel':'minha';}
   const f=s.filtro,busca={...(f.servico?{servico:f.servico}:{}),...(f.termo.trim()?{termo:f.termo.trim()}:{}),pagina:f.pagina};
   if(s.ver==='minha'){const m=await op('ATE.FILA.MINHA',{situacao:f.situacao,...busca});if(parar())return;lembrarAssuntos(m.servicos);s.minha=m;s.chefia=Boolean(m.chefia);ler({minha:m});}
   else if(s.ver==='painel'){
    const fila=()=>op('ATE.FILA.CONSULTAR',{setor:s.setor,pessoa_id:s.pessoa===LIVRE?null:s.pessoa,situacao:f.situacao,...busca});
    let p,q=null;
    if(s.setor)[p,q]=await Promise.all([op('ATE.PAINEL.CONSULTAR',{setor:s.setor}),fila()]);
    else{p=await op('ATE.PAINEL.CONSULTAR',{});if(parar())return;s.setor=p.setor;s.painel=p;pintar();}
    if(parar())return;
    // A pessoa saiu do setor: os pedidos dela contam em "Sem responsável".
    if(s.pessoa!==LIVRE&&!p.pessoas.some(x=>x.id===s.pessoa)){s.pessoa=LIVRE;if(f.situacao==='CONCLUIDO')f.situacao='FAZER';q=null;}
    q??=await fila();if(parar())return;
    for(const x of p.setores)lembrarAssuntos(x.servicos);s.painel=p;s.fila=q;ler({painel:p});
   }
   s.semConexao='';s.lidoEm=new Date(agora()).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}).replace(':','h');
   const total=(s.ver==='painel'?s.fila:s.minha)?.total??0;
   if(s.ver!=='anteriores'&&f.pagina>0&&f.pagina*POR_PAGINA>=total){f.pagina=Math.max(0,Math.ceil(total/POR_PAGINA)-1);return void carregar();}
  }catch(e){if(parar())return;
   if(DESLIGADAS.includes(e.codigo)){definirFilas(null);aoDesligar();return;}
   if(e.codigo==='EXIGE_CHEFIA'&&s.ver!=='minha'){Object.assign(s,{ver:'minha',chefia:false,setor:null,painel:null,fila:null,filtro:filtroInicial()});return void carregar();}
   if(e.codigo!=='TRANSPORTE')s.erro=mensagemDeMovimento(e);else if(s.lidoEm)s.semConexao=s.lidoEm;else s.erro='Não foi possível carregar a fila agora.';
  }finally{if(vez===consulta){s.carregando=false;mostrarAnteriores();pintar();}}
 }
 function mostrarAnteriores(){
  const el=host?.querySelector('[data-filas-anteriores]');if(!el||!anteriores)return;const mostra=s.ver==='anteriores';el.hidden=!mostra;
  if(mostra){if(!el.firstElementChild)el.innerHTML='<div></div>';anteriores.montar(el.firstElementChild);}else if(el.firstElementChild){anteriores.montar(null);el.innerHTML='';}
 }
 // Conferir a identificação de quem pediu abre aqui mesmo: quem confere pode
 // não atender o serviço do pedido.
 function mostrarIdentificacao(){
  const el=host?.querySelector('[data-filas-identificacao]');if(!el||!identificacao)return;const id=s.identificar;conteudo.hidden=Boolean(id);el.hidden=!id;
  if(!id){identificacao.montar(null);el.innerHTML='';return;}
  el.innerHTML=`<section class="b7" data-pedido="${esc(id)}" tabindex="-1" aria-label="Conferir a identificação"></section>`;
  identificacao.montar(el.firstElementChild);el.firstElementChild.focus();
 }
 identificacao?.aoFechar(()=>{const id=s.identificar;s.identificar=null;mostrarIdentificacao();void carregar().then(()=>focar(`[data-fila="abrir"][data-chave*="${id}"]`)||focar('#fila-titulo'));});
 function mudarFiltro(novo,{agora:ja=true}={}){Object.assign(s.filtro,{pagina:0},novo);s.sel.clear();s.mudaram.clear();clearTimeout(espera);if(ja)void carregar();else espera=setTimeout(()=>void carregar(),350);}
 const linhas=()=>(s.ver==='painel'?s.fila:s.minha)?.pedidos??[];
 const linhaDe=chave=>linhas().find(l=>chaveDaLinha(l)===chave)??s.sel.get(chave);

 // ---- Movimentar ----
 const comResponsavel=()=>s.ver==='minha'||s.pessoa!==LIVRE;
 async function depoisDaRecusa(itens,codigo){
  if(!host||codigo==='TRANSPORTE'||codigo==='VER_COMO_SO_LEITURA')return;
  await carregar();const {mudaram,sairam,iguais}=conferirSelecao(itens,linhas());
  s.mudaram=new Set(mudaram.map(chaveDaLinha));s.sel=itens.length>1?new Map(iguais.map(l=>[chaveDaLinha(l),l])):new Map();
  if(mudaram.length+sairam.length)s.erro=`Nada foi gravado. ${[mudaram.length?plural(mudaram.length,'pedido mudou','pedidos mudaram')+' e está marcado na lista':'',sairam.length?plural(sairam.length,'pedido saiu','pedidos saíram')+' desta fila':''].filter(Boolean).join('; ').replace('mudaram e está marcado','mudaram e estão marcados')}.${iguais.length&&itens.length>1?` Os outros ${iguais.length} continuam selecionados.`:''}`;
  pintar();focar('[data-fila-erro]');
 }
 async function moverPara(itens,pessoa){
  if(!itens.length||!movimentos)return;const p=pessoa===LIVRE?null:s.painel?.pessoas.find(x=>x.id===pessoa);
  const r=await movimentos.mover(itens,p?.id??null,{com:comResponsavel(),nome:p?.nome,eu:Boolean(p?.eu)});
  if(!r.ok){s.erro=r.erro;pintar();await depoisDaRecusa(itens,r.codigo);if(!s.erro){s.erro=r.erro;pintar();}focar('[data-fila-erro]');}
 }
 const abrirMover=itens=>movimentos?.abrir(itens,{com:comResponsavel(),chefia:s.chefia});
 async function selecionarTodos(){
  const q=s.fila;if(!q)return;let todos=[...q.pedidos];const vez=consulta;
  if(q.total>q.pedidos.length){s.carregando=true;pintar();const f=s.filtro,paginas=Math.ceil(Math.min(q.total,LIMITE_DO_LOTE)/POR_PAGINA);todos=[];
   try{for(let pagina=0;pagina<paginas;pagina++){const r=await op('ATE.FILA.CONSULTAR',{setor:s.setor,pessoa_id:s.pessoa===LIVRE?null:s.pessoa,situacao:f.situacao,...(f.servico?{servico:f.servico}:{}),...(f.termo.trim()?{termo:f.termo.trim()}:{}),pagina});if(vez!==consulta)return;todos.push(...r.pedidos);}}
   catch(e){s.erro=mensagemDeMovimento(e);todos=[];}s.carregando=false;}
  s.sel=new Map(todos.slice(0,LIMITE_DO_LOTE).map(l=>[chaveDaLinha(l),l]));pintar();focar('[data-fila="mover-lote"]');
 }

 // O painel não traz os e-mails: quem pede "Atualizar" nele relê também os dela.
 function relerEnvios(){if(api&&s.ver==='painel'&&!verComo())op('ATE.FILA.MINHA',{situacao:'FAZER'}).then(m=>{if(host)ler({minha:m});}).catch(()=>{});}

 // Chamado concluído: o próximo da fila abre sozinho (10.2). Formulário não abre
 // sozinho, porque a ficha dele é outra tela.
 function abrirProximo({i}){
  if(s.filtro.situacao!=='FAZER')return false;const l=linhas(),alvo=l.slice(i).find(x=>x.origem==='CHA')??l.find(x=>x.origem==='CHA');
  if(!alvo)return false;abrirPedido(alvo);return true;
 }

 // ---- Cliques, teclado e arrastar ----
 function abrirPedido(l){const {central,rota}=destinoDaLinha(l);if(l.servico==='SOL.IDENTIFICACAO'&&identificacao){s.identificar=l.id;mostrarIdentificacao();}else if(central)embutida.abrir(central,l.id,rota);else if(rota)globalThis.location.hash=rota.slice(1);}
 function clique(e){
  const b=e.target.closest('[data-fila]');if(!b||b.disabled)return;const a=b.dataset.fila,l=b.dataset.chave?linhaDe(b.dataset.chave):null;
  if(a==='abrir'){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(l)abrirPedido(l);}
  else if(a==='atualizar'){if(!s.carregando){void carregar();relerEnvios();}}
  else if(a==='situacao')mudarFiltro({situacao:b.dataset.situacao});
  else if(a==='pagina'){s.filtro.pagina=Math.max(0,Number(b.dataset.pagina));void carregar().then(()=>focar('#fila-titulo'));}
  else if(a==='limpar'){mudarFiltro({termo:'',servico:''});}
  else if(a==='ver'&&b.dataset.ver!==s.ver){s.ver=b.dataset.ver;s.filtro=filtroInicial();s.sel.clear();s.mudaram.clear();s.fila=null;void carregar();}
  else if(a==='pessoa'){if(b.dataset.pessoa===s.pessoa)return;s.pessoa=b.dataset.pessoa;s.fila=null;mudarFiltro({situacao:'FAZER',termo:'',servico:''});}
  else if(a==='mover'&&l)abrirMover([l]);
  else if(a==='mover-lote')abrirMover([...s.sel.values()]);
  else if(a==='ficar'){const eu=s.painel?.pessoas.find(x=>x.eu);if(eu)void moverPara([...s.sel.values()],eu.id);}
  else if(a==='soltar')void moverPara([...s.sel.values()],LIVRE);
  else if(a==='desmarcar'){s.sel.clear();s.mudaram.clear();pintar();focar('[data-fila="todos"]');}
  else if(a==='todos')void selecionarTodos();
 }
 function marcar(chave){const l=linhaDe(chave);if(!l)return;if(s.sel.has(chave))s.sel.delete(chave);else if(s.sel.size<LIMITE_DO_LOTE)s.sel.set(chave,l);else s.erro=`Escolha até ${LIMITE_DO_LOTE} pedidos de cada vez.`;pintar();}
 function mudanca(e){
  const t=e.target;if(t.dataset.fila==='marcar'){marcar(t.dataset.chave);return;}
  const f=t.dataset.filaFiltro;if(!f||t.type==='search')return;
  if(f==='servico')mudarFiltro({servico:t.value});
  else if(f==='setor'){s.setor=t.value;s.pessoa=LIVRE;s.fila=null;mudarFiltro({situacao:'FAZER',servico:'',termo:''});}
  else if(f==='ver-como')definirVerComo((s.pessoasVerComo??[]).find(p=>p.id===t.value)??null);
 }
 function tecla(e){
  const linha=e.target.closest?.('.fila-linha');if(!linha||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('textarea,select,input[type=search]'))return;
  const chave=linha.dataset.linha;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){const cartoes=[...conteudo.querySelectorAll('.fila-cartao')],i=cartoes.indexOf(linha.querySelector('.fila-cartao')),alvo=cartoes[i+(e.key==='ArrowDown'?1:-1)];if(alvo){e.preventDefault();alvo.focus();}}
  else if((e.key==='e'||e.key==='E')&&linha.querySelector('[data-fila="mover"]')){e.preventDefault();const l=linhaDe(chave);if(l)abrirMover(s.sel.has(chave)?[...s.sel.values()]:[l]);}
  else if(e.key===' '&&e.target.matches('.fila-cartao')&&linha.querySelector('[data-fila="marcar"]')){e.preventDefault();marcar(chave);}
 }
 // Arrastar é atalho da chefia; tudo o que ele faz existe no botão do pedido.
 const cartoes=()=>[...(conteudo?.querySelectorAll('.fila-pessoa')??[])];
 const aceita=(cartao,itens)=>cartao.dataset.pessoa!==s.pessoa&&(cartao.dataset.pessoa===LIVRE||itens.every(l=>cartao.dataset.servicos.split(' ').includes(l.servico)));
 function pegar(e){
  const linha=e.target.closest?.('.fila-linha[draggable="true"]');if(!linha||s.ver!=='painel'||verComo())return;const l=linhaDe(linha.dataset.linha);if(!l)return;
  arrastando=s.sel.has(linha.dataset.linha)?[...s.sel.values()]:[l];
  e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(arrastando.length));
  // Um cartão pequeno junto do mouse, e não a linha inteira por cima das pessoas.
  const mini=globalThis.document.createElement('div');mini.className='fila-arrasto';mini.textContent=arrastando.length>1?plural(arrastando.length,'pedido','pedidos'):l.nome??'Pedido';(globalThis.document.querySelector('.app-shell')??globalThis.document.body).append(mini);e.dataTransfer.setDragImage?.(mini,14,14);setTimeout(()=>mini.remove(),0);
  linha.classList.add('fila-arrastada');for(const c of cartoes())c.classList.add(aceita(c,arrastando)?'fila-aceita':'fila-recusa');
 }
 function sobre(e){const c=e.target.closest?.('.fila-pessoa');for(const x of cartoes())x.classList.toggle('fila-alvo',x===c&&x.classList.contains('fila-aceita'));if(arrastando&&c?.classList.contains('fila-aceita')){e.preventDefault();e.dataTransfer.dropEffect='move';}}
 function largar(){arrastando=null;for(const c of cartoes())c.classList.remove('fila-aceita','fila-recusa','fila-alvo');conteudo?.querySelector('.fila-arrastada')?.classList.remove('fila-arrastada');segurando=false;pinturaAtrasada();}
 function pinturaAtrasada(){if(pinturaEsperando&&!arrastando&&!segurando){pinturaEsperando=false;pintar();}}
 const apertar=e=>{if(e.button===0&&e.target.closest?.('.fila-linha,button[data-fila]'))segurando=true;},aliviar=()=>{if(segurando||pinturaEsperando)setTimeout(()=>{segurando=false;pinturaAtrasada();},0);};
 function soltar(e){const c=e.target.closest?.('.fila-pessoa'),itens=arrastando;if(!itens||!c?.classList.contains('fila-aceita'))return;e.preventDefault();largar();void moverPara(itens,c.dataset.pessoa);}

 // ---- O que acontece fora daqui ----
 globalThis.addEventListener?.('gradip-pedido-movido',()=>{if(!host)return;s.sel.clear();s.mudaram.clear();if(!embutida.aberta())void carregar();});
 globalThis.addEventListener?.('gradip-movimento-recusado',e=>{if(host&&s.ver!=='anteriores')void depoisDaRecusa(e.detail.itens,e.detail.codigo);});
 globalThis.addEventListener?.('gradip-ver-como',()=>{const pessoas=s.pessoasVerComo;s={...inicial(),pessoasVerComo:pessoas};if(host){embutida.fechar({atualizar:false});mostrarAnteriores();mostrarIdentificacao();void carregar();}});
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{consulta++;embutida.fechar({atualizar:false});s=inicial();});
 return {
  concluiu(id){if(!host||!embutida.aberta())return false;proximo={i:Math.max(0,linhas().findIndex(l=>l.id===id))};return true;},
  // Pedido do balcão registrado agora: fica com quem registrou.
  registrado(){if(!host)return false;if(embutida.aberta())return true;s.ver='minha';s.filtro=filtroInicial();void carregar();return true;},
  // O que esta página mantém atualizado: 'minha', 'painel' ou nada.
  le:()=>!host||verComo()||filas().semPessoa?null:s.ver==='anteriores'?null:s.ver??(filas().chefia?'painel':'minha'),
  // Mudou alguma coisa no que a pessoa alcança. No meio de uma escolha ou de
  // um pedido aberto, só avisa; senão, relê.
  novidade(){if(!host||!conteudo?.isConnected)return;if(ocupada()){s.novidade=true;pintar();}else void carregar();},
  // E-mails parados ou que não saíram, lidos pelo aviso do perfil. No meio de
  // uma escolha, espera a próxima pintura.
  definirEnvios(novos){if(JSON.stringify(novos??null)===JSON.stringify(envios))return;envios=novos??null;if(host&&!ocupada())pintar();},
  montar(el){
   if(el===host)return;abort?.abort();embutida.fechar({atualizar:false});clearTimeout(espera);consulta++;arrastando=null;segurando=pinturaEsperando=false;anteriores?.montar(null);identificacao?.montar(null);host=el;conteudo=null;embutida.usar(null);if(!host)return;
   abort=new AbortController();const o={signal:abort.signal},pessoas=s.pessoasVerComo,pedida=pedidoDaUrl();
   s={...inicial(),pessoasVerComo:pessoas,pedida,identificar:pedida.identificar};Object.assign(s.filtro,{servico:pedida.servico,situacao:pedida.situacao});
   host.innerHTML='<div data-filas-conteudo></div><div data-filas-anteriores hidden></div><div data-filas-identificacao hidden></div><div class="central-embutido" data-central-embutido hidden></div>';
   conteudo=host.querySelector('[data-filas-conteudo]');embutida.usar(host.querySelector('[data-central-embutido]'));
   conteudo.addEventListener('click',clique,o);conteudo.addEventListener('change',mudanca,o);conteudo.addEventListener('keydown',tecla,o);
   conteudo.addEventListener('input',e=>{if(e.target.dataset.filaFiltro==='termo')mudarFiltro({termo:e.target.value},{agora:false});},o);
   conteudo.addEventListener('pointerdown',apertar,o);conteudo.addEventListener('click',()=>{segurando=false;},{...o,capture:true});for(const ev of ['pointerup','pointercancel'])globalThis.document?.addEventListener?.(ev,aliviar,o);
   for(const [ev,fn] of [['dragstart',pegar],['dragover',sobre],['drop',soltar],['dragend',largar]])conteudo.addEventListener(ev,fn,o);
   if(s.identificar)mostrarIdentificacao();
   void carregar().then(()=>{if(filas().mestre&&!s.pessoasVerComo&&host)void op('ATE.VER_COMO.CONSULTAR',{}).then(r=>{s.pessoasVerComo=r.pessoas;pintar();}).catch(()=>{});});
  },
 };
}
export {pessoasDoPainel};
