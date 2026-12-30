// A aquarela grande em computador lento (cerebro.js e aquarela.js): quadro parado,
// repintado só quando algo muda. O nome da placa e o tempo de cada pintura são
// imitados, para o resultado não depender da máquina que roda o teste.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';

const PAGINA=`<!doctype html><html lang="pt-BR"><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:420px}</style><script type="module">
import {criarCerebro} from '/extensao/bridge/cerebro.js';
const q=new URLSearchParams(location.search),nomes=['obrigatorias','eletivas','livres','estagio','ext','aac'];
const ler=WebGL2RenderingContext.prototype.getParameter,limpar=CanvasRenderingContext2D.prototype.clearRect;
WebGL2RenderingContext.prototype.getParameter=function(p){return p===0x9246?(q.get('placa')==='nao'?'SwiftShader (imitado)':'Placa fictícia'):ler.call(this,p);};
const gasta=Number(q.get('gasta'));
if(gasta){for(const n of ['drawElements','drawArrays','generateMipmap'])WebGL2RenderingContext.prototype[n]=()=>{};const d=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){const t=performance.now();d.apply(this,a);while(performance.now()-t<gasta);};}
window.quadros=0;CanvasRenderingContext2D.prototype.clearRect=function(...a){if(this.canvas===window.c?.tela)quadros++;return limpar.apply(this,a);};
window.claro=q.get('tema')!=='escuro';window.dados=p=>({pct:p,falta:'x',regioes:nomes.map(chave=>({chave,nome:chave,pct:p,emCurso:0,texto:'x',cumprido:false}))});
window.c=criarCerebro(dados(60),{claro:()=>claro,discreto:q.has('discreto')});document.body.append(c.tela);c.animar();
</script></body></html>`;

test('Aquarela parada em computador lento: só repinta quando algo muda; os outros desenhos seguem animados',{timeout:60000},async t=>{
 const servidor=createServer((q,r)=>{const {pathname}=new URL(q.url,'http://x');
  if(pathname==='/'){r.writeHead(200,{'content-type':'text/html;charset=utf-8'});return r.end(PAGINA);}
  if(/^\/extensao\/bridge\/[\w-]+\.js$/.test(pathname)){r.writeHead(200,{'content-type':'text/javascript'});return r.end(readFileSync(new URL('../..'+pathname,import.meta.url)));}
  r.writeHead(404);r.end();});
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,navegador=await chromium.launch({...(exe?{executablePath:exe}:{channel:'chromium'}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 t.after(async()=>{await navegador.close();servidor.closeAllConnections();servidor.close();});
 const p=await navegador.newPage({viewport:{width:500,height:500}});p.setDefaultTimeout(15000);const erros=[];p.on('pageerror',e=>erros.push(e.message));
 const abrir=async busca=>{await p.mouse.move(490,490);await p.goto(`http://127.0.0.1:${servidor.address().port}/?${busca}`);await p.waitForFunction(()=>quadros>0);};
 // Quantos quadros saíram enquanto se espera, sem mexer em nada.
 const durante=ms=>p.evaluate(async ms=>{const a=quadros;await new Promise(r=>setTimeout(r,ms));return quadros-a;},ms);
 const repintou=n=>p.waitForFunction(n=>quadros===n,n);

 const parar=()=>p.waitForFunction(()=>c.tela.dataset.parado==='pintura lenta');
 await abrir('placa=nao&gasta=60');await parar();assert.equal(await durante(700),0,'depois de medir, fica parada');
 const r=await p.locator('canvas').boundingBox();let n=await p.evaluate(()=>quadros);
 await p.mouse.move(r.x+r.width*.72,r.y+r.height*.36);await repintou(++n);assert.equal(await p.locator('canvas').getAttribute('data-regiao'),'obrigatorias');
 for(let i=0;i<5;i++)await p.mouse.move(r.x+r.width*.72+i,r.y+r.height*.36);assert.equal(await durante(400),0,'mexer dentro da mesma região não repinta');
 await p.mouse.move(490,490);await repintou(++n);
 await p.evaluate(async()=>{for(const v of [61,62,63,64]){c.atualizar(dados(v));await new Promise(r=>setTimeout(r,60));}});
 assert.equal(await p.evaluate(()=>quadros),n,'durante a digitação, espera');await repintou(++n);assert.equal(await durante(500),0,'uma pintura só para a sequência toda');
 assert.match(await p.locator('canvas').getAttribute('aria-label'),/^64% concluído/);
 await p.evaluate(()=>{claro=false;c.animar();});assert.ok(await durante(600)>3,'no tema escuro volta a se mover');assert.equal(await p.locator('canvas').getAttribute('data-parado'),null);
 await p.evaluate(()=>{claro=true;c.animar();});await parar();assert.equal(await durante(500),0,'de volta ao claro, para');

 await abrir('placa=nao&discreto');assert.ok(await durante(900)>3,'a pequena, da ficha, segue animada');
 await abrir('placa=nao&tema=escuro');assert.ok(await durante(900)>3,'o tema escuro segue animado');
 // Sem placa, mas com processador que dá conta: o nome sozinho não para o desenho.
 for(const placa of ['nao','sim']){await abrir(`placa=${placa}&gasta=5`);await p.waitForFunction(()=>quadros>20);assert.ok(await durante(600)>5);assert.equal(await p.locator('canvas').getAttribute('data-parado'),null);}
 assert.deepEqual(erros,[]);
});

test('Placa que não dá conta: depois de medir, a aquarela grande também para',{timeout:60000},async t=>{
 const servidor=createServer((q,r)=>{const {pathname}=new URL(q.url,'http://x');
  r.writeHead(200,{'content-type':pathname==='/'?'text/html;charset=utf-8':'text/javascript'});r.end(pathname==='/'?PAGINA:/^\/extensao\/bridge\/[\w-]+\.js$/.test(pathname)?readFileSync(new URL('../..'+pathname,import.meta.url)):'');});
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,navegador=await chromium.launch({...(exe?{executablePath:exe}:{channel:'chromium'}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 t.after(async()=>{await navegador.close();servidor.closeAllConnections();servidor.close();});
 const p=await navegador.newPage({viewport:{width:500,height:500}});
 // Cada pintura prende a página por 60 ms, seja qual for a máquina do teste.
 await p.addInitScript(()=>{const d=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){const t=performance.now();d.apply(this,a);while(performance.now()-t<60);};});
 await p.goto(`http://127.0.0.1:${servidor.address().port}/?placa=sim`);
 // Mede, reduz a resolução, mede de novo e só então para.
 const parou=await p.evaluate(async()=>{for(let i=0;i<20;i++){const a=quadros;await new Promise(r=>setTimeout(r,900));if(a>4&&quadros===a)return true;}return false;});
 assert.ok(parou);assert.ok(await p.evaluate(()=>quadros)>=24,'mediu nas duas resoluções antes de parar');assert.equal(await p.locator('canvas').getAttribute('data-parado'),'pintura lenta');
});

test('Placa boa que engasga no começo, preparando o desenho: a aquarela grande segue animada',{timeout:60000},async t=>{
 const servidor=createServer((q,r)=>{const {pathname}=new URL(q.url,'http://x');
  r.writeHead(200,{'content-type':pathname==='/'?'text/html;charset=utf-8':'text/javascript'});r.end(pathname==='/'?PAGINA:/^\/extensao\/bridge\/[\w-]+\.js$/.test(pathname)?readFileSync(new URL('../..'+pathname,import.meta.url)):'');});
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,navegador=await chromium.launch({...(exe?{executablePath:exe}:{channel:'chromium'}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 t.after(async()=>{await navegador.close();servidor.closeAllConnections();servidor.close();});
 const p=await navegador.newPage({viewport:{width:500,height:500}});
 // Sem a pintura, que nesta máquina pode ser lenta, só pesam os engasgos: seis no começo e um depois.
 await p.addInitScript(()=>{
  for(const n of ['drawElements','drawArrays','generateMipmap'])WebGL2RenderingContext.prototype[n]=()=>{};
  const d=CanvasRenderingContext2D.prototype.drawImage;window.pinturas=0;
  CanvasRenderingContext2D.prototype.drawImage=function(...a){const t=performance.now(),engasga=++pinturas<=6||pinturas===15;d.apply(this,a);while(engasga&&performance.now()-t<400);};
 });
 await p.goto(`http://127.0.0.1:${servidor.address().port}/?placa=sim`);
 await p.waitForFunction(()=>pinturas>=25,null,{timeout:30000});
 assert.equal(await p.locator('canvas').getAttribute('data-parado'),null);
});
