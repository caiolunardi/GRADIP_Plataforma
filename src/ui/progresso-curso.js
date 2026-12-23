// Progresso no curso, na ficha do aluno. Quem busca no Júpiter, lê e confere é a
// GRADIP Bridge, num quadro dela dentro da ficha: esta página informa só o número
// USP e não recebe, não vê e não grava nada do histórico. Cada busca gera um
// histórico novo no Júpiter, então ela só começa com o clique da pessoa.
import {criarCerebro} from '../../extensao/bridge/cerebro.js';
import {BRIDGE_ORIGEM,BRIDGE_QUADRO} from '../../shared/bridge.mjs';

const ESPERA=4000;
const criar=(tag,classe,texto)=>{const e=document.createElement(tag);if(classe)e.className=classe;if(texto)e.textContent=texto;return e;};

function montar(aluno){
 const caixa=criar('aside','panel pes-progresso');caixa.setAttribute('aria-labelledby','pes-progresso-titulo');
 const titulo=criar('h2','','Progresso no curso');titulo.id='pes-progresso-titulo';
 const palco=criar('div','pes-progresso-palco'),aviso=criar('p','pes-progresso-aviso','Confere os requisitos de cada habilitação aberta.');aviso.setAttribute('role','status');
 const botao=criar('button','btn btn-secondary','Buscar no Júpiter');botao.type='button';
 const cerebro=criarCerebro({pct:0,falta:'',regioes:[]},{discreto:true,claro:()=>document.documentElement.dataset.theme!=='dark'}),lado=criar('div','pes-progresso-lado');lado.append(aviso,botao);palco.append(cerebro.tela,lado);caixa.append(titulo,palco);
 requestAnimationFrame(cerebro.animar);
 // Com "reduzir movimento", o desenho fica parado: refaz quando o tema muda.
 const pincel=new MutationObserver(()=>{if(caixa.isConnected)cerebro.animar();else pincel.disconnect();});pincel.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 let quadro=null,prazo=0;
 // O quadro acompanha o tema do portal, que pode não ser o do computador.
 const tema=()=>quadro?.contentWindow?.postMessage({tipo:'tema',tema:document.documentElement.dataset.theme==='dark'?'dark':'light'},BRIDGE_ORIGEM);
 const olho=new MutationObserver(tema);
 const parar=()=>{clearTimeout(prazo);olho.disconnect();removeEventListener('message',ouvir);quadro?.remove();quadro=null;};
 function ouvir(e){
  if(!caixa.isConnected){parar();return;}
  if(!quadro||e.source!==quadro.contentWindow||e.origin!==BRIDGE_ORIGEM)return;
  if(e.data?.tipo==='pronto'){
   clearTimeout(prazo);quadro.hidden=false;palco.hidden=true;
   tema();olho.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
   quadro.contentWindow.postMessage({tipo:'analisar',nusp:aluno.nusp},BRIDGE_ORIGEM);
  }else if(e.data?.tipo==='tamanho'&&Number.isFinite(e.data.altura))quadro.style.height=Math.min(4000,Math.max(120,e.data.altura))+'px';
 }
 botao.addEventListener('click',()=>{
  parar();botao.disabled=true;aviso.classList.remove('pes-progresso-falha');aviso.textContent='Chamando a GRADIP Bridge…';
  addEventListener('message',ouvir);
  quadro=document.createElement('iframe');quadro.title='Progresso no curso, pela GRADIP Bridge';quadro.hidden=true;quadro.src=BRIDGE_QUADRO+'?ficha';
  // Num movimento rápido, o quadro pode não perceber que o mouse saiu.
  const q=quadro;q.addEventListener('mouseleave',()=>q.contentWindow?.postMessage({tipo:'saiu'},BRIDGE_ORIGEM));caixa.append(quadro);
  // Sem a extensão, ou com uma antiga, ninguém responde.
  prazo=setTimeout(()=>{parar();botao.disabled=false;botao.textContent='Tentar de novo';aviso.classList.add('pes-progresso-falha');aviso.textContent='Não encontrei a GRADIP Bridge neste navegador. Instale ou atualize a extensão (versão 0.4.0 ou mais nova), recarregue esta página e tente de novo.';},ESPERA);
 });
 return caixa;
}

// A ficha é redesenhada inteira a cada ação. O painel do mesmo aluno fica no
// lugar: tirá-lo da página perderia o resultado.
export function redesenharComProgresso(host,html,aluno){
 let caixa=host.querySelector(':scope>.pes-progresso');
 if(caixa&&caixa.dataset.pessoa!==aluno?.id+'|'+aluno?.nusp){caixa.remove();caixa=null;}
 if(!aluno){host.innerHTML=html;return;}
 if(!caixa){caixa=montar(aluno);caixa.dataset.pessoa=aluno.id+'|'+aluno.nusp;host.replaceChildren(caixa);}
 for(const n of [...host.childNodes])if(n!==caixa)n.remove();
 caixa.insertAdjacentHTML('afterend',html);
}
