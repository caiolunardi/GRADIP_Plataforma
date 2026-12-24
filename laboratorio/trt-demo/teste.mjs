import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {iniciarLocal} from './iniciar-local.mjs';
import {criarDemonstracao,MARCA} from './worker.mjs';
import {RAIZ,construir} from './construir.mjs';
import {IDS,sqlCadastro,sqlConfirmacao} from './cadastro-google.mjs';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {CADASTRO_LOCAL,fixtureGoogle,instalarGoogleLocal,INSTANTE_PILOTO} from '../../tests/trt/piloto-google-fixture.mjs';

test('Demonstração: proteção, duas abas na mesma sessão do navegador, recebimento e atendimento reais no D1', {timeout:120000},async t=>{
 const f=await fixtureGoogle({agora:()=>INSTANTE_PILOTO});
 // A reserva da demonstração não existe na montagem do portal real: sem ela, monta a própria.
 let saida=process.env.GRADIP_DEMO_DIST??join(RAIZ,'dist/congregacao');
 if(!existsSync(join(saida,'aluno/__beta_fallback'))){saida=mkdtempSync(join(tmpdir(),'gradip-demonstracao-'));t.after(()=>rmSync(saida,{recursive:true,force:true}));await construir(saida,{googleClient:'ficticio-local.apps.googleusercontent.com'});}
 const c=await iniciarLocal({agora:()=>INSTANTE_PILOTO,saida,cadastro:f.cadastro,buscarChaves:f.g.buscar});t.after(()=>c.fechar());
 assert.equal((await fetch(c.urls.aluno.split('/#')[0])).status,200,'home pública');
 const api='http://127.0.0.1:4288';
 const login=credential=>fetch(api+'/api/sessao',{method:'POST',headers:{origin:api,'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({credencial:credential})});
 assert.equal((await login('DEMONSTRACAO_ALUNO')).status,401,'acesso fictício antigo recusado');
 const claims=(await import('../../tests/banco/apoio/p3.mjs')).claims;
 const intrusa=await f.g.token(claims(INSTANTE_PILOTO,{sub:'outro-sub',email:f.cadastro.email,hd:'usp.br',aud:f.cadastro.google_client_id}),{chave:f.g.intrusa});
 assert.equal((await login(intrusa)).status,401,'assinatura forjada recusada');
 assert.equal((await login(await f.token({email:'outra.conta.fixture@usp.br',sub:'outra-conta'}))).status,401,'outra conta do mesmo domínio não entra');
 assert.equal((await login(await f.token({aud:'outro-cliente.apps.googleusercontent.com'}))).status,401);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM ace_sessoes').first()).n,0,'recusas não abrem sessões');
 const encerrado=criarDemonstracao({agora:()=> '2026-12-03T00:00:00.000Z'}),envDepois={AMBIENTE:MARCA,DEMO_PORTAL:'ALUNO',BANCO:{},GOOGLE_CLIENTES:f.cadastro.google_client_id,PILOTO_CONTAS:f.cadastro.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'x'.repeat(32),ASSETS:{fetch:async r=>new Response(new URL(r.url).pathname)}};
 assert.equal((await encerrado.fetch(new Request('https://fora.invalid/api/sessao'),envDepois)).status,410);
 assert.equal(await (await encerrado.fetch(new Request('https://fora.invalid/'),envDepois)).text(),'/__beta_fallback/index.html');
 const pw=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'));
 const {chromium}=pw('playwright'),browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:1280,height:720},...(process.env.GRADIP_DEMO_VIDEO?{recordVideo:{dir:process.env.GRADIP_DEMO_VIDEO,size:{width:1280,height:720}}}:{})});t.after(()=>context.close());
 await instalarGoogleLocal(context,await f.token(),{agora:INSTANTE_PILOTO});
 await context.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const page=await context.newPage(),equipe=await context.newPage(),errors=[];for(const p of [page,equipe])p.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4288/');assert.equal(await page.locator('[data-trt-google]').count(),0,'home não exige login');assert.equal(await page.locator('script[src*="accounts.google.com"]').count(),0);
 await page.goto(c.urls.aluno);await page.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await page.locator('#trt-form').waitFor();
 assert.equal(await page.locator('[name=nome_informado]').inputValue(),f.cadastro.nome);assert.equal(await page.locator('[name=numero_usp_informado]').inputValue(),f.cadastro.numero_usp);assert.equal(await page.locator('[name=email_contato]').inputValue(),f.cadastro.email);assert.equal(await page.locator('[name=ingresso_ano]').inputValue(),'2024','ingresso vem do vínculo no D1');
 const cookies=await context.cookies();assert.ok(cookies.find(v=>v.name==='__Host-gradip_sessao')?.httpOnly);assert.ok(!cookies.some(v=>v.name==='__Host-gradip_demo_acesso'));
 await equipe.goto(c.urls.equipe);await equipe.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await equipe.getByText('Seu cadastro foi localizado. A administração precisa confirmar esta conta Google antes de liberar os módulos.',{exact:true}).waitFor();assert.equal(await equipe.locator('[data-trt-host]').count(),0,'conta não confirmada não chega ao serviço da equipe');
 await c.db.batch(sqlConfirmacao(f.cadastro).map(q=>c.db.prepare(q)));await c.db.prepare("UPDATE ace_atribuicoes SET inicio_em='2026-12-01T00:00:00.000Z',concedida_em='2026-12-01T00:00:00.000Z'").run();await equipe.reload();await equipe.getByRole('heading',{name:'Pedidos de trancamento total',exact:true}).waitFor();
 await page.bringToFront();await page.locator('[name=justificativa]').fill('Pedido fictício para demonstrar o atendimento integrado do Serviço de Graduação.');await page.locator('[name=confirmou]').check();await page.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await page.locator('[data-trt-receipt]').waitFor();
 assert.ok((await page.locator('.demo-congregacao').boundingBox()).y>=0,'aviso demonstrativo continua visível após a rolagem');
 const pedido=await c.db.prepare('SELECT id,estado_codigo FROM sol_solicitacoes WHERE tipo_codigo=\'TRT\'').first();assert.equal(pedido.estado_codigo,'PENDENTE');
 await equipe.bringToFront();await equipe.reload();await equipe.locator('[data-trt-resultados] .ger-cartao').first().click();await equipe.locator('[data-trt-detail]').getByText(/Pedido fictício/).first().waitFor();
 assert.ok((await equipe.locator('.demo-congregacao').boundingBox()).y>=0,'aviso demonstrativo visível também na ficha da equipe');
 await equipe.getByRole('radio',{name:/Deferir/}).check();await equipe.getByRole('checkbox',{name:/Avisar o aluno por e-mail/}).uncheck();await equipe.getByRole('button',{name:'Salvar',exact:true}).click();await equipe.locator('[data-trt-detail]').getByText('Pedido deferido sem aviso por e-mail',{exact:false}).waitFor();await equipe.getByRole('button',{name:'Fechar',exact:true}).click();
 assert.equal((await c.db.prepare('SELECT estado_codigo FROM sol_solicitacoes WHERE id=?1').bind(pedido.id).first()).estado_codigo,'CONCLUIDO');
 await page.bringToFront();await page.getByRole('button',{name:'Ver meus pedidos',exact:true}).click();await page.getByRole('heading',{name:'Meus pedidos',exact:true}).waitFor();await page.locator('[data-aba=ENCERRADA]').click();await page.locator('[data-aba=ENCERRADA][aria-pressed=true]').filter({hasText:'1'}).waitFor();await page.locator('.pedido-cartao').waitFor();assert.match(await page.locator('.content-body').innerText(),/Trancamento total[\s\S]*Concluído/);
 assert.equal((await c.db.prepare('SELECT count(*) n FROM int_mensagens').first()).n,1);assert.equal((await c.db.prepare('PRAGMA foreign_key_check').all()).results.length,0);assert.deepEqual(errors,[]);
 for(const p of [page,equipe]){await p.locator('[data-account-trigger]').click();await p.getByRole('button',{name:'Sair da conta',exact:true}).click();}
 const reserva=await context.newPage(),chamadas=[];reserva.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))chamadas.push(r.url());});
 await reserva.goto('http://127.0.0.1:4288/__beta_fallback/index.html#/aluno/trancamento-total');await reserva.getByRole('heading',{name:'Pedido de Trancamento Total de Matrícula',exact:true}).waitFor();
 assert.equal(await reserva.locator('[data-trt-host]').count(),0);assert.equal(await reserva.getByLabel('Código da demonstração').count(),0);assert.deepEqual(chamadas,[],'build de reserva é prévia sem chamadas ao banco');
 await context.close();
 console.log(JSON.stringify({demonstracao_congregacao:'OK',banco:'D1_LOCAL_REAL',autenticacao:'PROTOCOLO_GOOGLE_COM_JWKS_FICTICIO_LOCAL',abas_no_mesmo_perfil:true,email_real_enviado:false,pedido:pedido.id}));
});

test('Troca do acesso fictício preserva o histórico, encerra sessões e não inventa identidade Google', {timeout:90000},async t=>{
 const b=await novoBanco();t.after(()=>b.fechar());
 const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
 const legado=[
  "INSERT INTO pes_pessoas (id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES ('00000000-0000-4000-8000-000000090001','Persona anterior','persona anterior','EQUIPE',"+now+","+now+")",
  "INSERT INTO ace_identidades (id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES ('00000000-0000-4000-8000-000000090011','GOOGLE','demonstracao-aluna-20261130','persona@exemplo.invalid','00000000-0000-4000-8000-000000090001','MANUAL',"+now+","+now+")",
  "INSERT INTO ace_sessoes (id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) VALUES ('00000000-0000-4000-8000-000000090041','00000000-0000-4000-8000-000000090011','"+"a".repeat(64)+"',"+now+",strftime('%Y-%m-%dT%H:%M:%fZ','now','+1 hour'),"+now+",'ALUNO')"
 ];
 await b.db.batch(legado.map(q=>b.db.prepare(q)));
 await b.db.batch(sqlCadastro(CADASTRO_LOCAL).map(q=>b.db.prepare(q)));
 const i=await b.db.prepare("SELECT bloqueada_em,bloqueio_motivo FROM ace_identidades WHERE sujeito='demonstracao-aluna-20261130'").first();
 assert.ok(i.bloqueada_em&&i.bloqueio_motivo);
 assert.equal((await b.db.prepare("SELECT motivo_encerramento FROM ace_sessoes WHERE id='00000000-0000-4000-8000-000000090041'").first()).motivo_encerramento,'REVOGACAO');
 assert.equal((await b.db.prepare('SELECT count(*) n FROM ace_identidades WHERE pessoa_id=?1').bind(IDS.pessoa).first()).n,0);
 await b.db.batch(sqlConfirmacao(CADASTRO_LOCAL).map(q=>b.db.prepare(q)));
 assert.equal((await b.db.prepare('SELECT identidade_id,vinculo_confirmado_em FROM demo_cadastros WHERE id=1').first()).vinculo_confirmado_em,null,'sem login conferido não há confirmação');
 assert.equal((await b.db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
});
