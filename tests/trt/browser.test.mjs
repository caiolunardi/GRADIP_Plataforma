// Jornada local completa: UI real + HTTP/cookie + Worker + D1/workerd real.
// Google/JWKS e contas são fictícios; não há chamadas ao Google nem envio de e-mail.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpsServer} from 'node:https';
import {mkdtempSync,readFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {cenarioP3,ENV_P3,claims} from '../banco/apoio/p3.mjs';
import {P,uuid,um} from '../banco/apoio/cenario.mjs';

const tools=createRequire(join(process.env.GRADIP_UI_FERRAMENTAS??process.cwd(),'package.json'));
const pw=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??process.cwd(),'package.json'));
const {createServer}=await import(pathToFileURL(tools.resolve('vite')).href);
const {chromium}=pw('playwright');
const ALUNO='https://127.0.0.1:4178',EQUIPE='https://127.0.0.1:4180',API='https://127.0.0.1:4179';

test('TRT no Chromium: aluno, resposta perdida, equipe, reflow e acessibilidade', {timeout:180000},async t=>{
 const cert=mkdtempSync(join(tmpdir(),'gradip-trt-https-'));
 t.after(()=>rmSync(cert,{recursive:true,force:true}));
 const openssl=spawnSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',join(cert,'key.pem'),'-out',join(cert,'cert.pem')],{encoding:'utf8'});
 assert.equal(openssl.status,0,'certificado efêmero local deve ser gerado');
 const tls={key:readFileSync(join(cert,'key.pem')),cert:readFileSync(join(cert,'cert.pem'))};
 const env={...ENV_P3,MODULOS_HABILITADOS:ENV_P3.MODULOS_HABILITADOS+',trt',ORIGENS:ENV_P3.ORIGENS+','+ALUNO+'=ALUNO,'+EQUIPE+'=EQUIPE'};
 const c=await cenarioP3({env});t.after(()=>c.fechar());
 await c.db.prepare("INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES ('TRT','Trancamento total','CONTINUO','trt',1,'2027-01-01T00:00:00.000Z')").run();
 await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?3)").bind(uuid(880001),P.EQUIPE,P.GESTOR).run();
 const http=httpsServer(tls,async(req,res)=>{
   try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks);const r=await c.api.fetch(new Request(API+req.url,{method:req.method,headers:req.headers,...(body.length?{body}: {})}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());}
   catch{res.writeHead(500,{'content-type':'application/json'});res.end('{"erro":"FALHA_LOCAL"}');}
 });
 await new Promise(resolve=>http.listen(4179,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>http.close(resolve)));
 process.env.VITE_BANCO_URL=API;process.env.VITE_GOOGLE_CLIENT_ID='cliente-ficticio-equipe.apps.googleusercontent.invalid';
 for(const [port,mode] of [[4178,'aluno'],[4180,'servidores']]){const v=await createServer({root:process.cwd(),mode,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,https:tls}});await v.listen();t.after(()=>v.close());}
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});t.after(()=>browser.close());
 async function pagina(sub,email,url){
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}});t.after(()=>context.close());
  const page=await context.newPage();page.setDefaultTimeout(15000);
  await page.route('**/*',route=>{const u=new URL(route.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?route.continue():route.abort();});
  // O catálogo de períodos é do Worker dos portais, fora desta fixture.
  await page.route('**/api/catalogo/formularios',route=>route.fulfill({headers:{'access-control-allow-origin':'*'},json:{leitura:'OK',agora:new Date(c.relogioW.agora).toISOString(),formularios:[{id:'trancamento-total',estado:'ABERTO',visivel:true,regime:'CONTINUO',proxima_abertura:null,encerra_em:null}]}}));
  const credential=await c.g.token(claims(c.relogioW.agora,{sub,email}));
  await page.addInitScript(({credential})=>{let callback;globalThis.__fixtureGoogleCredential=credential;globalThis.google={accounts:{id:{initialize:config=>{callback=config.callback;},renderButton:(el,o)=>{const b=document.createElement('button');b.textContent='Entrar com Google fictício';b.onclick=()=>callback({credential:globalThis.__fixtureGoogleCredential,state:o?.state});el.append(b);},disableAutoSelect(){}}}};},{credential});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.getByRole('button',{name:'Entrar com Google fictício'}).click();return {page,errors};
 }
 const {page,errors}=await pagina('sub-ficticio-1','um@exemplo.invalid',ALUNO+'/#/aluno/trancamento-total');
 await page.locator('#trt-form').waitFor();await page.locator('[name=ingresso_ano]').fill('2026');await page.locator('[name=justificativa]').fill('Justificativa fictícia restrita para a jornada.');await page.locator('[name=confirmou]').check();
 page.once('dialog',d=>d.dismiss());await page.getByRole('link',{name:'Voltar aos pedidos',exact:true}).click();assert.equal(await page.locator('[name=justificativa]').inputValue(),'Justificativa fictícia restrita para a jornada.');
 await page.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await page.locator('[data-trt-receipt]').waitFor();
 assert.equal((await um(c.db,"SELECT count(*) n FROM trt_pedidos")).n,1);assert.ok((await page.locator('[data-trt-receipt]').innerText()).includes('Identificador do pedido'));
 const primeiro=(await um(c.db,"SELECT solicitacao_id FROM sol_textos_restritos WHERE campo='JUSTIFICATIVA'")).solicitacao_id;
 await page.getByRole('button',{name:'Ver meus pedidos',exact:true}).click();await page.getByRole('heading',{name:'Meus pedidos',exact:true}).waitFor();await page.locator('a[data-aluno-servico][data-id=trancamento-total][href]').click();await page.locator('#trt-form').waitFor();await page.locator('[name=ingresso_ano]').fill('2026');await page.locator('[name=confirmou]').check();
 await page.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await page.locator('[data-trt-error]').waitFor();assert.equal((await um(c.db,'SELECT count(*) n FROM trt_pedidos')).n,1);
 await page.locator('[name=ciente_pendente]').check();
 const sent=[];page.on('request',r=>{if(r.url().endsWith('/TRT.PEDIDO.ENVIAR'))sent.push(r.postData());});
 await page.route(API+'/api/operacoes/TRT.PEDIDO.ENVIAR',async route=>{await route.fetch();await route.abort('failed');},{times:1});
 await page.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await page.getByRole('button',{name:'Confirmar o mesmo envio',exact:true}).waitFor();assert.equal((await um(c.db,'SELECT count(*) n FROM trt_pedidos')).n,2);
 await page.getByRole('button',{name:'Confirmar o mesmo envio',exact:true}).click();await page.locator('[data-trt-receipt]').waitFor();assert.equal((await um(c.db,'SELECT count(*) n FROM trt_pedidos')).n,2);assert.equal(sent.length,2);assert.equal(sent[0],sent[1]);assert.equal((await um(c.db,'SELECT count(*) n FROM int_mensagens')).n,2);
 await page.getByRole('button',{name:'Ver meus pedidos',exact:true}).click();await page.getByRole('heading',{name:'Meus pedidos',exact:true}).waitFor();await page.locator('a[data-aluno-servico][data-id=trancamento-total][href]').click();await page.locator('#trt-form').waitFor();
 const measurements=[];
 for(const width of [320,1280])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});await page.evaluate(theme=>globalThis.GradipTheme.setPreference(theme),theme);
  // Medir o tema estabilizado, não cores intermediárias da transição CSS.
  await page.evaluate(async()=>{document.body.getBoundingClientRect();await Promise.allSettled(document.getAnimations().map(a=>a.finished));});
  await page.addScriptTag({path:tools.resolve('axe-core/axe.min.js')});
  const issues=await page.evaluate(async()=>{const r=await globalThis.axe.run(document.querySelector('[data-trt-host]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,html:n.html,summary:n.failureSummary}))}));});
  assert.deepEqual(issues,[],JSON.stringify({width,theme,issues}));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'sem overflow global');measurements.push({width,theme,axe_violations:issues.length});
 }
 if(process.env.GRADIP_TRT_REPORT_DIR){mkdirSync(process.env.GRADIP_TRT_REPORT_DIR,{recursive:true});await page.screenshot({path:join(process.env.GRADIP_TRT_REPORT_DIR,'trancamento-total.png'),fullPage:true});}
 // Uma sessão expirada pode ser substituída por outra conta: nunca levar
 // para ela o rascunho restrito da conta anterior.
 await page.locator('[name=justificativa]').fill('RASCUNHO_RESTRITO_DA_CONTA_ANTERIOR');
 await c.db.prepare("UPDATE ace_sessoes SET encerrada_em=?1,motivo_encerramento='EXPIRACAO' WHERE portal='ALUNO' AND encerrada_em IS NULL").bind(c.relogioW.agora).run();
 await page.getByRole('button',{name:'Atualizar meus pedidos',exact:true}).click();await page.getByRole('button',{name:'Entrar com Google fictício'}).waitFor();
 await c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES('outra-trt@exemplo.invalid',?1,'OUTRO',0,'EQUIPE',?2)").bind(P.OUTRA,c.relogioW.agora).run();
 const outroToken=await c.g.token(claims(c.relogioW.agora,{sub:'sub-trt-outra-conta',email:'outra-trt@exemplo.invalid'}));await page.evaluate(token=>{globalThis.__fixtureGoogleCredential=token;},outroToken);
 await page.getByRole('button',{name:'Entrar com Google fictício'}).click();await page.locator('#trt-form').waitFor();assert.equal(await page.locator('[name=justificativa]').inputValue(),'');assert.equal(await page.locator('[name=email_contato]').inputValue(),'outra-trt@exemplo.invalid');
 await page.locator('[data-account-trigger]').click();await page.getByRole('button',{name:'Sair da conta',exact:true}).click();await page.getByRole('button',{name:'Entrar com Google fictício'}).waitFor();assert.equal((await um(c.db,"SELECT count(*) n FROM ace_sessoes WHERE portal='ALUNO' AND encerrada_em IS NULL")).n,0);
 const equipe=await pagina('sub-ficticio-2','dois@exemplo.invalid',EQUIPE+'/#/servidor/gerenciador-trancamento');
 await equipe.page.locator(`[data-trt="abrir"][data-id="${primeiro}"]`).filter({hasText:"Abrir pedido"}).click();await equipe.page.locator('[data-trt-detail]').getByText('Justificativa fictícia restrita',{exact:false}).first().waitFor();
 for(const width of [320,1280])for(const theme of ['light','dark']){
  await equipe.page.setViewportSize({width,height:900});await equipe.page.evaluate(theme=>globalThis.GradipTheme.setPreference(theme),theme);
  await equipe.page.evaluate(async()=>{document.body.getBoundingClientRect();await Promise.allSettled(document.getAnimations().map(a=>a.finished));});
  await equipe.page.addScriptTag({path:tools.resolve('axe-core/axe.min.js')});
  const issues=await equipe.page.evaluate(async()=>{const r=await globalThis.axe.run(document.querySelector('[data-trt-host]'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact}));});
  assert.deepEqual(issues,[],JSON.stringify({equipe:true,width,theme,issues}));assert.equal(await equipe.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'gerenciador sem overflow global');measurements.push({tela:'equipe',width,theme,axe_violations:0});
 }
 await equipe.page.getByRole('radio',{name:/Deferir/}).check();await equipe.page.getByRole('checkbox',{name:/Avisar o aluno por e-mail/}).uncheck();await equipe.page.getByRole('button',{name:'Salvar',exact:true}).click();await equipe.page.getByText('Pedido deferido. O aluno não foi avisado por e-mail.',{exact:true}).waitFor();await equipe.page.getByRole('button',{name:'Fechar',exact:true}).click();assert.equal((await um(c.db,"SELECT count(*) n FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND estado_codigo='CONCLUIDO'")).n,1);
 await equipe.page.locator('[data-account-trigger]').click();await equipe.page.getByRole('button',{name:'Sair da conta',exact:true}).click();await equipe.page.getByRole('button',{name:'Entrar com Google fictício'}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(equipe.errors,[]);assert.equal((await c.db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 console.log(JSON.stringify({origem:'LOCAL_CHROMIUM_WORKER_D1',google:'FICTICIO',jornadas:['envio','preservacao_rascunho','confirmacao_pendente','resposta_perdida_idempotente','troca_conta_sem_vazamento_rascunho','consulta_equipe','conclusao','saida'],measurements}));
});
