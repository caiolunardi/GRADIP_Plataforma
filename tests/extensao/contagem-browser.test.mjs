// O cérebro na contagem de créditos do aluno, no Chromium, com os módulos
// verdadeiros do portal, celular emulado e regras fictícias. Fica aqui porque o
// desenho (cerebro.js) é o mesmo da GRADIP Bridge.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {CSP} from '../../laboratorio/trt-demo/worker.mjs';
import {regraFicticia} from './apoio/historico-ficticio.mjs';

const conjunto=(id,habilitacao)=>{const c=regraFicticia({id,habilitacao,habilitacao_id:'h-'+id});return {...c,requisitos:c.requisitos.map((r,i)=>({...r,id:id+i})),disciplinas:[{codigo:'PSX1001',nome:'Disciplina fictícia 1001'}]};};

test('Contagem do aluno no celular: o cérebro se pinta enquanto ele preenche, e nada do que digita sai da página',{timeout:60000},async t=>{
 const pedidos=[],erros=[];
 const servidor=createServer((q,r)=>{
  const {pathname}=new URL(q.url,'http://x'),fim=(tipo,corpo,extra={})=>{r.writeHead(200,{'content-type':tipo,...extra});r.end(corpo);};
  if(pathname.startsWith('/api/')){pedidos.push([q.method,q.url,q.headers.cookie]);return fim('application/json',JSON.stringify({conjuntos:[conjunto('b','Bacharelado'),conjunto('p','Psicólogo'),conjunto('l','Licenciatura')]}));}
  if(/^\/(?:src\/(?:ui|design|modules)|shared|extensao\/bridge)\/[\w./-]+\.(?:js|mjs|css)$/.test(pathname)&&!pathname.includes('..'))return fim(pathname.endsWith('.css')?'text/css':'text/javascript',readFileSync(new URL('../..'+pathname,import.meta.url)));
  if(pathname==='/tela.js')return fim('text/javascript',"import {criarControleContagem} from '/src/modules/contagem-creditos.js';criarControleContagem({config:{api:location.origin}}).montar(document.querySelector('[data-contagem-host]'));");
  if(pathname==='/')return fim('text/html;charset=utf-8','<!doctype html><html lang="pt-BR" data-theme="light"><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><link rel="stylesheet" href="/src/design/regras-curriculares.css"><section data-contagem-host></section><script type="module" src="/tela.js"></script>',{'content-security-policy':CSP});
  r.writeHead(404);r.end();
 });
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,navegador=await chromium.launch({...(exe?{executablePath:exe}:{channel:'chromium'}),args:['--no-sandbox']});
 t.after(async()=>{await navegador.close();servidor.closeAllConnections();servidor.close();});
 const p=await navegador.newPage({viewport:{width:360,height:560},hasTouch:true,isMobile:true,reducedMotion:'reduce'});p.setDefaultTimeout(9000);
 p.on('pageerror',e=>erros.push(e.message));p.on('console',m=>{if(m.type()==='error')erros.push(m.text());});
 await p.goto(`http://127.0.0.1:${servidor.address().port}/`);
 const cer=p.locator('.cc-palco canvas.cerebro'),rotulo=x=>p.waitForFunction(r=>document.querySelector('.cc-palco canvas')?.getAttribute('aria-label').startsWith(r),x),campo=(c,form='psicologia')=>p.locator(`[data-cc-form="${form}"][data-cc-campo="${c}"]`),marcar=nome=>p.getByRole('checkbox',{name:nome,exact:true});
 // Currículo primeiro; os campos e o cérebro esperam a habilitação.
 await p.locator('[data-cc-curriculo]').waitFor();assert.equal(await p.locator('[data-cc-hab]').count(),0);await p.locator('[data-cc-curriculo]').selectOption('47012');
 await marcar('Bacharelado').waitFor();assert.equal(await cer.count(),0,'só depois de marcar a habilitação');assert.equal(await p.locator('.cc-campo').count(),0);
 await marcar('Bacharelado').check();await rotulo('0% concluído, faltam 80 créditos');
 await campo('creditosPorTipo.obrigatorias.aula').fill('52');await rotulo('65% concluído, faltam 28 créditos');
 await campo('creditosPorTipo.obrigatorias.trabalho').fill('12');await campo('creditosPorTipo.eletivas.aula').fill('16');await rotulo('99% concluído, créditos completos');// 4 eletivas a mais cobrem as livres
 // Com o cérebro fora da tela, a faixa mostra o número e leva de volta a ele.
 await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));const faixa=p.locator('.cc-faixa-botao');await faixa.waitFor();assert.match(await faixa.innerText(),/99%\s*créditos completos/);
 await faixa.click();await faixa.waitFor({state:'hidden'});
 // Tocar numa região a mantém em destaque; tocar fora solta.
 const c=await cer.boundingBox();await p.touchscreen.tap(c.x+c.width*.7,c.y+c.height*.36);await p.waitForTimeout(150);assert.ok(await cer.getAttribute('data-regiao'));
 await p.touchscreen.tap(c.x+c.width*.98,c.y+c.height*.02);await p.waitForFunction(()=>document.querySelector('.cc-palco canvas').dataset.regiao==='');
 // Psicólogo e Bacharelado dividem o formulário: nada precisa ser digitado de novo.
 await marcar('Psicólogo').check();assert.equal(await p.locator('.cc-formulario').count(),1);await p.getByRole('button',{name:'Psicólogo 99%'}).waitFor();
 // A Licenciatura tem o formulário dela, e o desenho vai para a que está sendo preenchida.
 await marcar('Licenciatura').check();assert.equal(await p.locator('.cc-formulario').count(),2);
 await campo('creditosPorTipo.obrigatorias.aula','licenciatura').fill('26');await rotulo('32% concluído');assert.equal(await p.locator('.cc-aba[aria-pressed=true]').innerText(),'Licenciatura 32%');
 await p.getByRole('button',{name:'Bacharelado 99%'}).click();await rotulo('99%');
 for(const [c,v] of [['cargaHorariaEstagio','200'],['cargaHorariaAAC','60'],['cargaHorariaEXT','90']])await campo(c).fill(v);await p.locator('.cc-quadro summary').first().click();await p.locator('[data-cc-disc="PSX1001"]').first().check();assert.equal(await p.locator('[data-cc-marcadas]').first().innerText(),'1 de 1 marcada');await rotulo('100% concluído, nada falta');
 // Os mínimos aparecem só no resultado, que acompanha o que ela corrige depois.
 const res=p.locator('[data-cc-resultado]');assert.equal(await res.count(),0);await p.getByRole('button',{name:'Ver o que falta para me formar'}).click();await res.waitFor();
 const card=p.locator('.cc-card').filter({hasText:'Bacharelado'});assert.match(await card.locator('summary').innerText(),/100%\s*Tudo cumprido/);assert.ok(!await card.locator('.cc-itens').isVisible(),'o card começa fechado');
 await card.locator('summary').click();assert.match(await card.innerText(),/200 de 200 h/);
 await campo('cargaHorariaEstagio').fill('150');assert.ok(await card.locator('.cc-itens').isVisible(),'segue aberto depois de corrigir');await p.waitForFunction(()=>/Faltam 50/.test(document.querySelector('[data-cc-resultado]').innerText));await campo('cargaHorariaEstagio').fill('200');
 // Abrir e corrigir no mesmo instante, antes do evento toggle, também mantém o card como ela deixou.
 const noInstante=()=>p.evaluate(()=>{const card=()=>[...document.querySelectorAll('.cc-card')].find(x=>/Bacharelado/.test(x.textContent)),antes=card().open;card().querySelector('summary').click();document.querySelector('[data-cc-form="psicologia"][data-cc-campo="cargaHorariaEstagio"]').dispatchEvent(new Event('input',{bubbles:true}));return card().open===!antes;});
 assert.ok(await noInstante());assert.ok(await noInstante());
 // Troca de tema redesenha: papel branco no claro, escuro no escuro.
 const canto=()=>cer.evaluate(x=>x.getContext('2d').getImageData(8,x.height-8,1,1).data[0]);await cer.scrollIntoViewIfNeeded();await p.waitForTimeout(200);assert.ok(await canto()>240);
 await p.evaluate(()=>{document.documentElement.dataset.theme='dark';});await p.waitForTimeout(300);assert.ok(await canto()<40);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sem rolagem lateral');
 await p.getByRole('button',{name:'Limpar'}).click();await rotulo('0% concluído');
 // Desmarcar a Licenciatura tira só o formulário dela.
 await marcar('Licenciatura').uncheck();assert.equal(await p.locator('.cc-formulario').count(),1);assert.equal(await campo('creditosPorTipo.obrigatorias.aula').count(),1);
 assert.deepEqual(pedidos,[['GET','/api/catalogo/regras',undefined]],'só a consulta das regras, sem login');assert.deepEqual(erros,[]);
});
