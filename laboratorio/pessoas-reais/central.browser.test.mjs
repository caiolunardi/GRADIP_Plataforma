// Pedidos só onde devem estar (pedido do responsável em 07/12/2026):
// Pessoas mostra só cadastros; a conferência da identificação fica no
// gerenciador do serviço; a Central de notificações lista os pendentes e leva
// à ficha no gerenciador; o popup do perfil mostra três tarefas e o caminho
// para a central. Varre também todas as rotas dos servidores procurando nomes
// de pedidos fora dos lugares permitidos. Dados fictícios, banco local.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,conferirCarga,MESTRE,idEstavel} from './importacao.mjs';
import {planejarHistoricoHab,sqlPedidoHistoricoHab} from './historico-hab.mjs';
import {modulos,perfilDoModulo} from '../../src/modules/catalog.js';

const CAB='Carimbo de data/hora,Endereço de e-mail,Declaro ter lido as informações da página inicial do formulário,Nº USP,Nome,E-mail USP,Ano de ingresso,Realizou trancamento total de matrícula em algum semestre?,Deseja solicitar a abertura de qual programa?,,,Registro ID,Versão,E-mail Enviado,Data de Conclusão';
// Cinco pedidos pendentes sem cadastro (identificação a conferir): mais que
// as três tarefas do popup não importa aqui; importa a fila e a conferência.
const SEM_CADASTRO=['Requerente Fictícia Um','Requerente Fictício Dois','Requerente Fictícia Três','Requerente Fictício Quatro','Requerente Fictícia Cinco'];
const CSV=[CAB,...SEM_CADASTRO.map((nome,i)=>`1${i}/03/2026 09:00:00,requerente${i}@exemplo.invalid,Sim,99000${i},${nome},,2022,Não,Licenciatura em Psicologia,,Pendente,,,,`)].join('\n');
// painel-servidores leva à Central desde a revisão de UX (15/12/2026).
const PERMITIDAS=new Set(['gerenciador-habilitacoes','central-notificacoes','painel-servidores']);

test('Pedidos só nos gerenciadores e na Central de notificações',{timeout:240000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4491';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4490,portaEquipe:4491,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));conferirCarga(plano,await z.retrato());await z.run(sqlFecho(plano));
  for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
  const retrato={pessoas:(await db.prepare('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL').all()).results,emails:(await db.prepare('SELECT endereco,pessoa_id FROM pes_emails').all()).results,existentes:[]};
  const p=planejarHistoricoHab(CSV,{segredo:'segredo-ficticio-da-migracao-0000000000',retrato,lote:'lote-central',aba:'ATUAL'});
  assert.equal(p.resumo.pendentes,SEM_CADASTRO.length);
  for(const x of p.pedidos)for(const s of sqlPedidoHistoricoHab(x,{lote:'lote-central',agora:'2026-12-07T12:00:00.000Z'}))await db.prepare(s).run();
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const cred=await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});await instalarGoogleLocal(ctx,cred);await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(16000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const fotos=process.env.GRADIP_CENTRAL_SCREENSHOT_DIR;if(fotos)mkdirSync(fotos,{recursive:true});
 const foto=async nome=>{if(fotos)await p.screenshot({path:join(fotos,nome+'.png'),fullPage:true});};
 const conteudo=()=>p.locator('#main-content').innerText();
 const ocioso=()=>p.waitForFunction(()=>![...document.querySelectorAll('[aria-busy="true"]')].length&&!document.querySelector('#main-content')?.innerText.includes('Carregando'));

 // Entrar pelo Painel.
 await p.goto(equipe+'/#/servidor/pessoas');await p.locator('[data-pes-google]').getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();
 await p.getByRole('button',{name:/^Abrir ficha de /}).first().waitFor();

 // 1. Pessoas: só cadastros, nem na lista nem na ficha.
 await p.goto(equipe+'/#/servidor/pessoas');await p.locator('[data-pes-resultados] .pes-cartao').first().waitFor();await ocioso();
 assert.equal(await p.getByRole('region',{name:'Pedidos aguardando identificação'}).count(),0);
 for(const nome of SEM_CADASTRO)assert.ok(!(await conteudo()).includes(nome),'Pessoas não lista pedidos');
 await p.locator('[data-pes-indice]').waitFor();
 await p.getByRole('button',{name:/^Abrir ficha de /}).first().click();await p.locator('[data-pes-ficha]').waitFor();await ocioso();
 assert.ok(!(await conteudo()).includes('aguardando identificação'));await foto('1-pessoas-ficha');
 // Nº USP copiável na ficha (só no portal dos servidores).
 await ctx.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
 const nusp=p.locator('[data-pes-ficha] .copiavel[data-copiar-tipo=nusp]').first();await nusp.waitFor();
 const valor=await nusp.getAttribute('data-copiar');await nusp.click();
 await p.waitForFunction(()=>document.getElementById('toast')?.textContent.includes('Número USP copiado'));
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),valor);assert.ok(await p.locator('[data-pes-ficha]').count(),'a ficha continua aberta');
 await foto('1b-pessoas-nusp-copiado');
 await p.getByRole('button',{name:'Voltar à lista',exact:true}).click();

 // 2. Gerenciador da habilitação: a conferência fica aqui, recolhida.
 await p.goto(equipe+'/#/servidor/gerenciador-habilitacoes?estado=PENDENTE');await p.locator('[data-trt-resultados]').waitFor();
 // Fila em cartões (16/12/2026): o cartão inteiro abre o pedido; o Nº USP se copia dentro da ficha.
 { await p.locator('[data-trt-resultados] .ger-cartao').first().click();const ficha=p.locator('[data-trt-ficha] [role=dialog]');await ficha.waitFor();
   await ficha.locator('.copiavel').first().click();await p.waitForFunction(()=>document.getElementById('toast')?.textContent.includes('Número USP copiado'));
   await ficha.getByRole('button',{name:'Fechar',exact:true}).click();assert.equal(await p.locator('[data-trt-ficha] [role=dialog]').count(),0); }
 const quadro=p.locator('#identificacao-pedidos');await quadro.getByRole('heading',{name:'Pedidos de abertura de habilitação aguardando identificação'}).waitFor();
 assert.ok((await quadro.innerText()).includes(SEM_CADASTRO.length+' pedidos aguardam'));assert.equal(await quadro.locator('form').count(),0,'começa recolhido');
 await quadro.getByRole('button',{name:'Conferir identificações',exact:true}).click();await quadro.locator('form[data-identificacao=decidir]').first().waitFor();
 assert.equal(await quadro.locator('form[data-identificacao=decidir]').count(),SEM_CADASTRO.length);await foto('2-gerenciador-hab-conferencia');
 // Outros gerenciadores não trazem os pedidos da habilitação.
 for(const rota of ['gerenciador-trancamento','gerenciador-exclusao','gerenciador-trancamento-parcial']){
  await p.goto(equipe+'/#/servidor/'+rota+'?estado=PENDENTE');await p.locator('[data-trt-resultados]').waitFor();await ocioso();
  assert.equal(await p.locator('#identificacao-pedidos').count(),0,rota);for(const nome of SEM_CADASTRO)assert.ok(!(await conteudo()).includes(nome),rota);
 }

 // 3. Popup: no máximo três tarefas e o caminho para a central.
 await p.goto(equipe+'/#/servidor/painel-servidores');await p.locator('[data-account-trigger]').click();
 const popup=p.locator('.account-popover');await popup.locator('.notif-lista').waitFor();
 assert.ok(await popup.locator('.notif-item').count()<=3);await popup.getByRole('link',{name:/Central de notificações/}).waitFor();await foto('3-popup');
 await popup.getByRole('link',{name:/Central de notificações/}).click();

 // 4. Central: fila em ordem de chegada. Pedido com identificação a conferir
 // abre no gerenciador (a conferência fica no fim da página dele).
 await p.getByRole('heading',{name:'Pedidos pendentes',exact:true}).waitFor();await p.locator('.central-pedido').first().waitFor();
 const fila=await p.locator('.central-pedido .ger-cartao-nome').allInnerTexts();assert.deepEqual(fila,SEM_CADASTRO,'do mais antigo para o mais novo');
 assert.equal(await p.locator('.central-pedido .central-alerta').count(),SEM_CADASTRO.length);await foto('4-central');
 await p.locator('.central-pedido a').nth(1).click();
 await p.locator('[data-trt-detail]').getByRole('heading',{name:'Pedido de '+SEM_CADASTRO[1]}).waitFor();
 assert.ok(!p.url().includes('pedido='),'o parâmetro sai do endereço depois de usado');
 assert.ok((await p.locator('[data-trt-detail]').innerText()).includes('no fim desta página'));await foto('5-ficha-pela-central');

 // 5. Varredura: nomes dos pedidos só nas rotas permitidas.
 const rotas=modulos.filter(m=>perfilDoModulo(m.id)==='servidor').map(m=>m.id);
 for(const id of rotas){
  await p.goto(equipe+'/#/servidor/'+id);await p.locator('#main-content').waitFor();await p.waitForTimeout(400);await ocioso().catch(()=>{});
  // A Auditoria só demonstrativa não abre no portal conectado: leva à Central.
  if(id==='auditoria'){assert.match(p.url(),/#\/servidor\/central-notificacoes$/);continue;}
  const texto=await conteudo();const achados=SEM_CADASTRO.filter(n=>texto.includes(n));
  if(PERMITIDAS.has(id))continue;assert.deepEqual(achados,[],'pedido fora do lugar em '+id);
 }
 assert.deepEqual(errors,[]);
});
