// Compara, tela a tela, duas versões da maquete: texto, posição, tamanho, cores e estado de cada elemento visível.
// Lista as telas que mudaram. Ignora a faixa do topo e o item do menu da chefia com o número, que mudaram em todas.
// Uso: node telas-que-mudaram.mjs <antes.html> <depois.html>
import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'; import {createHash} from 'node:crypto';
const {chromium}=createRequire(process.env.PLAYWRIGHT_DE??import.meta.url)('playwright');const [a,b]=process.argv.slice(2);
const P=['ver=solicitante','ver=externo','ver=servidor','ver=servidor&estado=vazio','ver=servidor&estado=semrede','ver=chefia','ver=chefia&estado=carregando','ver=chefia&pag=anteriores&ant=abertos','ver=chefia&pag=anteriores&ant=concl','ver=chefia&pag=anteriores&ant=dip','ver=chefia&pag=relatorios',...['dist','prazos','assuntos','prontas','dias','avisos'].map(c=>'ver=chefia&pag=config&cfg='+c),'ver=substituta','ver=substituta&dia=antes','ver=substituta&dia=depois','ver=parecerista',...['chefias','pareceristas','setores','autorizacoes'].map(g=>'ver=mestre&guia='+g),'ver=mestre&pag=alheio',...['recibo','resposta'].map(m=>'ver=emails&mail='+m)];
const J=[['conversa j5','j5'],['conversa j4','j4'],['conversa j1','j1']];
const W=['encaminhar','aguardar','historico'];
const nav=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
const roda=async(h,tela)=>{const c=await nav.newContext({viewport:tela,offline:true,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(2500);const r={},u=pathToFileURL(h).href;
 const tira=async n=>{await p.addStyleTag({content:'.faixa{display:none!important}button.nav[title]{display:none!important}*{transition:none!important;animation:none!important}'});
  r[n]=createHash('md5').update(await p.evaluate(()=>[...document.querySelectorAll('#app *,#janela *')].map(e=>{const b=e.getBoundingClientRect();if(!b.width||!b.height)return '';const c=getComputedStyle(e),t=[...e.childNodes].filter(x=>x.nodeType===3).map(x=>x.data.trim()).join(' ');return [e.tagName,Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height),c.color,c.backgroundColor,c.fontSize,c.fontWeight,e.value??'',e.checked??'',e.disabled??'',t].join('|');}).join('\n'))).digest('hex');};
 for(const q of P){await p.goto(`${u}?${q}&captura`);await tira(q);}
 for(const [n,id] of J){await p.goto(`${u}?ver=servidor&captura`);if(!await p.locator(`[data-linha=${id}]`).count())continue;await p.click(`[data-linha=${id}]`);await tira(n);
  const bs=await p.locator('[data-c]:visible').evaluateAll(x=>[...new Set(x.map(e=>e.dataset.c))]);for(const k of bs.filter(k=>!['enviar','concluir','aguardar'].includes(k))){await p.goto(`${u}?ver=servidor&captura`);await p.click(`[data-linha=${id}]`);try{await p.locator(`[data-c=${k}]:visible`).first().click();await tira(n+' > '+k);}catch(e){r[n+' > '+k]='erro '+String(e.message).slice(0,60);}}}
 for(const e of ['abrir','entrar','codigo','sessao','nao'])for(const v of ['solicitante','externo']){await p.goto(`${u}?ver=${v}&captura`);try{await p.evaluate(e=>{P.tela=e;pintar();},e);await tira(v+' '+e);}catch{r[v+' '+e]='nao abre';}}
 await c.close();return r;};
await Promise.all([{width:1366,height:768},{width:390,height:844}].map(async t=>{const [x,y]=await Promise.all([roda(a,t),roda(b,t)]);const k=Object.keys(x);console.log(`${t.width}x${t.height}: ${k.length} telas comparadas, mudaram: ${k.filter(i=>x[i]!==y[i]).join(' | ')||'nenhuma'}`);}));
await nav.close();
