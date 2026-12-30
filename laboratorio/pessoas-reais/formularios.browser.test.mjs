// Jornada local no Worker real, D1 efêmero e credencial Google fictícia assinada.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdirSync,readFileSync} from 'node:fs';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE,idEstavel} from './importacao.mjs';

test('Formulários no Chromium: configurar, confirmar resposta perdida, catálogo, leitura delegada, prazo e logout',{timeout:120000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4509',aluno='http://127.0.0.1:4508';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4508,portaEquipe:4509,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});for(const linhas of [sqlInicio(plano),sqlLimpeza(plano),montarCarga(plano),sqlFecho(plano)])await z.run(linhas);
  await db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_DEMO','Trancamento total de matrícula','CONTINUO','trt',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'))").run();
  for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const token=await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id}),ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'Asia/Tokyo'});await instalarGoogleLocal(ctx,token);await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),s=await ctx.newPage(),erros=[];for(const q of [p,s]){q.setDefaultTimeout(16000);q.on('pageerror',e=>erros.push(e.message));}
 await p.goto(equipe+'/#/servidor/formularios');await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await p.locator('[data-formulario=abrir]').first().waitFor();await p.getByRole('searchbox',{name:'Buscar formulário',exact:true}).fill('trancamento total');assert.equal(await p.locator('[data-formulario-card]:visible').count(),1);assert.ok(await p.getByRole('searchbox',{name:'Buscar formulário',exact:true}).evaluate(el=>document.activeElement===el));await p.locator('[data-codigo=TRT_DEMO]').getByText('Configurar',{exact:true}).click();await p.getByLabel('Regime',{exact:true}).selectOption('SAZONAL');
 const ano=new Date().getUTCFullYear(),blocos=p.locator('.formulario-semestre');await blocos.nth(0).getByLabel('Abertura',{exact:true}).fill(ano+'-01-01T00:00');await blocos.nth(0).getByLabel('Encerramento',{exact:true}).fill(ano+'-12-31T23:59');
 // Guardar a mesma execução após falha de transporte: não duplicar o calendário.
 const padrao='**/api/operacoes/INS.SERVICO.SALVAR',execs=[];let perder=true;
 await p.route(padrao,async route=>{execs.push(route.request().postDataJSON().execucao_id);if(perder){perder=false;await route.fetch();await route.abort('failed');}else await route.continue();});
 await p.getByRole('button',{name:'Salvar configuração',exact:true}).click();await p.getByRole('button',{name:'Confirmar a mesma gravação',exact:true}).click();await p.getByText('Configuração salva. O calendário já vale para os próximos envios.',{exact:true}).waitFor();assert.equal(execs.length,2);assert.equal(execs[0],execs[1]);assert.equal((await c.db.prepare("SELECT count(*) n FROM ins_janelas WHERE servico_codigo='TRT_DEMO'").first()).n,1);await p.unroute(padrao);
 assert.ok((await p.locator('.formularios-history').innerText()).includes(cadastroFicticio.nome));
 // Acessibilidade e responsividade da nova tela, em dois temas e larguras.
 const tools=createRequire(join(process.env.GRADIP_UI_FERRAMENTAS??RAIZ,'package.json'));
 for(const width of [320,1280])for(const theme of ['light','dark']){await p.setViewportSize({width,height:900});await p.evaluate(v=>globalThis.GradipTheme.setPreference(v),theme);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState==='finished'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.GRADIP_FORMULARIOS_SCREENSHOT_DIR){mkdirSync(process.env.GRADIP_FORMULARIOS_SCREENSHOT_DIR,{recursive:true});await p.locator('h1').click();await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await p.screenshot({path:join(process.env.GRADIP_FORMULARIOS_SCREENSHOT_DIR,'formularios-'+width+'-'+theme+'.png'),fullPage:true});}
  if(process.env.GRADIP_PESSOAS_AXE==='1'){await p.evaluate(readFileSync(tools.resolve('axe-core/axe.min.js'),'utf8'));const problemas=await p.evaluate(async()=>{const r=await axe.run(document.querySelector('[data-formularios-host]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});assert.deepEqual(problemas,[]);}
 }
 await p.setViewportSize({width:1280,height:900});
 await s.goto(aluno+'/#/aluno/pedidos');const card=s.locator('[data-aluno-servico][data-id=trancamento-total]');await card.getByText('Ensaio restrito',{exact:true}).waitFor();assert.equal(await card.getAttribute('aria-disabled'),null);assert.ok((await card.getAttribute('href')).endsWith('/trancamento-total'));

 // O limite vem do servidor; nem o fuso do dispositivo nem um cron controlam o cartão.
 let leiturasLimite=0;await s.route('**/api/catalogo/formularios',r=>{leiturasLimite++;return r.fulfill({json:{leitura:'OK',agora:'2027-03-01T12:00:00.000Z',formularios:[{id:'trancamento-total',estado:leiturasLimite===1?'ENSAIO_RESTRITO':'ENCERRADO',visivel:true,regime:'SAZONAL',proxima_abertura:null,encerra_em:leiturasLimite===1?'2027-03-01T12:00:00.100Z':null}]}});});
 await s.evaluate(()=>window.dispatchEvent(new Event('focus')));await card.getByText('Indisponível',{exact:true}).waitFor();await card.getByText('Período encerrado.',{exact:false}).waitFor();assert.equal(await card.getAttribute('href'),null);assert.ok(leiturasLimite>=2);assert.equal(await card.getAttribute('aria-disabled'),'true');await s.unroute('**/api/catalogo/formularios');
 await s.goto(aluno+'/#/aluno/trancamento-total');await s.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await s.locator('#trt-form').waitFor();await s.locator('[name=confirmou]').check();await s.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await s.locator('[data-trt-receipt]').waitFor();const recebido=(await c.db.prepare('SELECT id FROM sol_solicitacoes').first()).id;
 // Desabilitar recebe confirmação e não apaga o pedido nem as janelas.
 p.once('dialog',d=>d.accept());await p.getByLabel('Recebimento habilitado',{exact:false}).uncheck();await p.getByRole('button',{name:'Salvar configuração',exact:true}).click();await p.getByText('Configuração salva. O calendário já vale para os próximos envios.',{exact:true}).waitFor();
 await s.goto(aluno+'/#/aluno/pedidos');await s.locator('[data-aluno-portal][data-catalogo=pronto]').waitFor();assert.equal(await s.locator('[data-aluno-servico][data-id=trancamento-total]').isVisible(),false);assert.equal((await c.db.prepare('SELECT count(*) n FROM sol_solicitacoes').first()).n,1);assert.equal((await c.db.prepare('SELECT count(*) n FROM ins_janelas').first()).n,1);
 await s.goto(aluno+'/#/aluno/pedidos');await s.getByRole('button',{name:/^Ver pedido:/}).first().click();assert.ok((await s.locator('[data-pedido-comprovante]').innerText()).includes(recebido));
 // Catálogo malformado não mantém um estado de abertura anterior.
 await s.route('**/api/catalogo/formularios',r=>r.fulfill({json:{leitura:'OK',agora:new Date().toISOString(),formularios:[]}}));await s.reload();await s.locator('[data-aluno-portal][data-catalogo=falha]').waitFor();await s.getByRole('button',{name:'Tentar novamente',exact:true}).waitFor();assert.equal(await s.locator('[data-aluno-servico][data-id=trancamento-total]').getAttribute('aria-disabled'),'true');await s.unroute('**/api/catalogo/formularios');
 // O mesmo perfil de configuração pode ser delegado sem dar acesso à edição.
 const setor=(await c.db.prepare("SELECT id FROM ins_unidades WHERE sigla='GRADIP'").first()).id;await c.db.prepare("INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,'{\"formularios\":1}',strftime('%Y-%m-%dT%H:%M:%fZ','now'),?2)").bind(idEstavel('leitura-formularios'),MESTRE).run();await c.db.prepare("DELETE FROM ace_mestres").run();await c.db.prepare("UPDATE ace_atribuicoes SET perfil_codigo='PORTAL_GERENCIADO' WHERE pessoa_id=?1 AND modulo_codigo='ins'").bind(MESTRE).run();
 await p.reload();await p.locator('[data-codigo=TRT_DEMO]').getByText('Consultar períodos',{exact:true}).click();assert.equal(await p.getByRole('button',{name:'Salvar configuração',exact:true}).count(),0);assert.ok(await p.getByLabel('Regime',{exact:true}).isDisabled());assert.ok(setor);
 await p.locator('[data-account-trigger]').click();await p.getByRole('button',{name:'Sair da conta',exact:true}).click();await p.locator('[data-pes-google]').waitFor();assert.equal(await p.locator('.formularios-history').count(),0);assert.deepEqual(erros,[]);assert.equal((await c.db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
});
