// Entrada única do aluno (24/12/2026): a página Pedidos, o menu de três entradas
// e o Atendimento online, no Worker real com D1 efêmero e Google fictício.
// GRADIP_PEDIDOS_SCREENSHOT_DIR grava os prints; GRADIP_PESSOAS_AXE=1 roda o axe.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdirSync,readFileSync} from 'node:fs';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7,idEstavel} from '../../tests/colacao/portal-fixture.mjs';
import {VARS_FIXAS} from './portais.mjs';
import {normalizarJanela,aberturaAluno,encerramentoAluno} from '../../shared/formularios-periodos.mjs';

const PRINTS=process.env.GRADIP_PEDIDOS_SCREENSHOT_DIR,ANO=new Date().getUTCFullYear();
const janela=(abertura,encerramento)=>normalizarJanela({abertura,encerramento});
const PARCIAL=janela(`${ANO+1}-04-05T00:00`,`${ANO+1}-04-09T23:59`),INCLUSAO=janela(`${ANO+1}-02-08T00:00`,`${ANO+1}-02-19T23:59`),COLACAO=janela(`${ANO}-01-01T00:00`,`${ANO+1}-01-29T17:00`);

test('Pedidos: uma entrada só para acompanhar e pedir, com os formulários no prazo e fora dele',{timeout:240000},async t=>{
 const f=await fixtureGoogle(),{AMBIENTE:_,...fixas}=VARS_FIXAS,base='http://127.0.0.1:4598';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4598,portaEquipe:4599,dadosReais:true,variaveis:{...VARS_B7,...fixas},prepararBanco:async db=>{
  await prepararBaseRealB7(db);
  await db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_DEMO','Trancamento total de matrícula','CONTINUO','trt',1,'2026-12-01T00:00:00.000Z')").run();
  await db.prepare("UPDATE ins_servicos SET regime='CONTINUO',ativo=1 WHERE modulo_codigo IN('hab','busp')").run();
  await db.prepare("UPDATE ins_servicos SET regime='SAZONAL',ativo=1 WHERE modulo_codigo IN('exc','trp','mix','col')").run();
  await db.prepare("INSERT OR IGNORE INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES(?1,?2,1,'2026-12-01T00:00:00.000Z')").bind(`${ANO+1}1`,ANO+1).run();
  const trp=(await db.prepare("SELECT codigo FROM ins_servicos WHERE modulo_codigo='trp'").first()).codigo;
  for(const [servico,j,periodo] of [[trp,PARCIAL,`${ANO+1}1`],['MIX_INC',INCLUSAO,`${ANO+1}1`],['COL',COLACAO,'20262']])await db.prepare("INSERT INTO ins_janelas(id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES(?1,?2,?3,?4,?5,'2026-12-01T00:00:00.000Z','2026-12-01T00:00:00.000Z')").bind(idEstavel('janela-'+servico),servico,periodo,j.abre_em,j.fecha_em).run();
 }});t.after(()=>c.fechar());
 const {chromium}=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'))('playwright'),b=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>b.close());
 const ctx=await b.newContext({viewport:{width:1440,height:900},locale:'pt-BR'});await instalarGoogleLocal(ctx,await f.token({sub:'aluna-pedidos',email:'aluna.ensaio@usp.br',aud:cadastroFicticio.google_client_id}));
 await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),erros=[];p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(e.message));
 const axe=createRequire(join(process.env.GRADIP_UI_FERRAMENTAS??RAIZ,'package.json'));
 // Dois temas, computador e celular: sem rolagem lateral, com print e axe.
 const olhar=async nome=>{for(const width of [1440,390,320])for(const tema of ['light','dark']){
  await p.setViewportSize({width,height:900});await p.evaluate(v=>globalThis.GradipTheme.setPreference(v),tema);await p.mouse.move(0,0);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${nome} ${width} rola para o lado`);
  if(PRINTS&&width!==320){mkdirSync(PRINTS,{recursive:true});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:join(PRINTS,`${nome}-${width}-${tema}.png`),fullPage:true});}
  if(process.env.GRADIP_PESSOAS_AXE==='1'){await p.evaluate(readFileSync(axe.resolve('axe-core/axe.min.js'),'utf8'));assert.deepEqual(await p.evaluate(async()=>(await axe.run(document,{exclude:[['[data-account-host]']],runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))),[],`${nome} ${width} ${tema}`);}
 }await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>globalThis.GradipTheme.setPreference('light'));};
 const cartao=id=>p.locator(`[data-aluno-servico][data-id="${id}"]`),grupo=id=>p.locator(`[data-aluno-grupo="${id}"]`),ids=l=>l.locator('[data-aluno-servico]:visible').evaluateAll(x=>x.map(e=>e.dataset.id));

 // Os endereços antigos chegam à entrada nova, sem aviso de endereço errado.
 for(const antigo of ['painel-solicitacoes','meus-pedidos','formacao-conclusao','beneficios-servicos','intercambistas']){await p.goto(`${base}/#/aluno/${antigo}`);await p.waitForURL(u=>u.hash==='#/aluno/pedidos');}
 await p.goto(base+'/');await p.locator('[data-aluno-portal][data-catalogo="pronto"]').waitFor();
 assert.equal(await p.getByRole('heading',{level:1}).innerText(),'Pedidos');assert.equal(await p.locator('.chip-test,.beta-label,.side-foot').count(),0);
 assert.deepEqual(await p.locator('.sidebar .nav-item').allInnerTexts(),['Pedidos','Grade horária','Contagem de créditos','Atendimento online']);assert.match(await p.locator('.sidebar .nav-group-label').innerText(),/informações acadêmicas/i);

 // Novo pedido: dentro do prazo abre; fora dele aparece com as datas e não abre.
 assert.deepEqual(await ids(grupo('abertos')),['trancamento-total','abertura-form','colacao-form','busp-form']);assert.deepEqual(await ids(grupo('fechados')),['trancamento-parcial','exclusao-form']);
 assert.equal(await cartao('trancamento-total').getAttribute('href'),'#/aluno/trancamento-total');assert.match(await cartao('trancamento-total').innerText(),/Aberto\s+Recebe pedidos o ano todo/);
 assert.ok((await cartao('colacao-form').innerText()).includes('Recebe até '+encerramentoAluno(COLACAO.fecha_em)));assert.match(encerramentoAluno(COLACAO.fecha_em),/^29\/01\/\d{4}, às 17h$/);
 assert.match(await cartao('trancamento-parcial').innerText(),new RegExp(`Indisponível\\s+Disponível de 05/04/${ANO+1} a 09/04/${ANO+1}$`));assert.match(await cartao('exclusao-form').innerText(),/Indisponível\s+Período ainda não divulgado$/);
 for(const id of ['trancamento-parcial','exclusao-form','intercambio-form']){assert.equal(await cartao(id).getAttribute('href'),null);assert.equal(await cartao(id).getAttribute('aria-disabled'),'true');}
 await cartao('trancamento-parcial').click({force:true});assert.equal(new URL(p.url()).hash,'#/aluno/pedidos');
 const mix=await cartao('intercambio-form').innerText();assert.ok(mix.includes(`Inclusão: disponível de ${aberturaAluno(INCLUSAO.abre_em)} a 19/02/${ANO+1}`),mix);assert.ok(mix.includes(`Add: available 8 Feb ${ANO+1} to 19 Feb ${ANO+1}`),mix);assert.ok(mix.includes('Exclusão: período ainda não divulgado'),mix);
 assert.equal(await p.getByText('Outros',{exact:true}).count(),0);
 // Sem entrar: só o convite, sem mensagem de erro.
 await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).waitFor();assert.equal(await p.locator('[data-pedidos-erro]').count(),0);await olhar('1-pedidos-sem-entrar');
 // Uma falha do catálogo fecha todos, e a nova consulta devolve cada um ao lugar.
 await p.route('**/api/catalogo/formularios',r=>r.abort());await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await p.getByText('Não foi possível consultar os períodos.',{exact:false}).waitFor();assert.equal(await p.locator('[data-aluno-servico][href]').count(),0);
 await p.unroute('**/api/catalogo/formularios');await p.getByRole('button',{name:'Tentar novamente',exact:true}).click();await p.locator('[data-aluno-servico][href]').first().waitFor();assert.equal(await p.locator('[data-aluno-servico][href]').count(),4);

 // Entrar, abrir o formulário pela central, enviar e voltar a ela.
 await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await p.getByText('Você ainda não tem pedidos.',{exact:false}).waitFor();
 await cartao('trancamento-total').click();await p.locator('#trt-form').waitFor();assert.equal(await p.locator('.nav-item.active').innerText(),'Pedidos');await p.getByRole('link',{name:'Voltar aos pedidos'}).waitFor();
 await p.locator('[name=confirmou]').check();await p.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await p.locator('[data-trt-receipt]').waitFor();
 const enviado=(await c.db.prepare('SELECT id FROM sol_solicitacoes').first()).id;
 // Outros pedidos da mesma conta, já tratados pela equipe.
 const colunas=(await c.db.prepare('PRAGMA table_info(sol_solicitacoes)').all()).results.map(x=>x.name);
 const copiar=async(chave,mudancas)=>{const id=idEstavel('pedido-'+chave),v={id,chave_envio:idEstavel('envio-'+chave),...mudancas},nomes=Object.keys(v);await c.db.prepare(`INSERT INTO sol_solicitacoes(${colunas.join(',')}) SELECT ${colunas.map(x=>nomes.includes(x)?'?'+(nomes.indexOf(x)+2):x).join(',')} FROM sol_solicitacoes WHERE id=?1`).bind(enviado,...nomes.map(n=>v[n])).run();return id;};
 const evento=(id,tipo,qual,quando,novo=null)=>c.db.prepare('INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_novo_codigo,versao_solicitacao,visivel_titular) VALUES(?1,?2,?3,?4,?5,1,1)').bind(id,tipo,qual,quando,novo).run();
 const hab=await copiar('hab',{tipo_codigo:'HAB',protocolo:'HAB-20262-00014',estado_codigo:'CONCLUIDO',recebido_em:`${ANO}-08-12T14:20:00.000Z`,estado_alterado_em:`${ANO}-08-19T17:05:00.000Z`,encerrado_em:`${ANO}-08-19T17:05:00.000Z`});
 await c.db.prepare("INSERT INTO hab_pedidos(solicitacao_id,tipo_codigo) VALUES(?1,'HAB')").bind(hab).run();await c.db.prepare("INSERT INTO hab_pedido_programas(solicitacao_id,programa_codigo) VALUES(?1,'LICENCIATURA')").bind(hab).run();
 const trp=await copiar('trp',{tipo_codigo:'TRP',protocolo:'TRP-20262-00031',estado_codigo:'CONCLUIDO',recebido_em:`${ANO}-09-22T19:41:00.000Z`,estado_alterado_em:`${ANO}-10-02T13:30:00.000Z`,encerrado_em:`${ANO}-10-02T13:30:00.000Z`});
 await c.db.prepare("INSERT INTO trp_pedidos(solicitacao_id,tipo_codigo) VALUES(?1,'TRP')").bind(trp).run();
 for(const [ordem,codigo,nome,situacao,motivo] of [[1,'PSX0101','Disciplina Exemplo Um','TRANCADA',null],[2,'PSX0102','Disciplina Exemplo Dois','INDEFERIDA','O mínimo de créditos seria descumprido.']])await c.db.prepare('INSERT INTO trp_itens(solicitacao_id,ordem,codigo_no_envio,nome_no_envio,situacao,decidida_em,motivo) VALUES(?1,?2,?3,?4,?5,?6,?7)').bind(trp,ordem,codigo,nome,situacao,`${ANO}-10-02T13:30:00.000Z`,motivo).run();
 for(const [id,tipo,quando,fim] of [[hab,'HAB',`${ANO}-08-12T14:20:00.000Z`,`${ANO}-08-19T17:05:00.000Z`],[trp,'TRP',`${ANO}-09-22T19:41:00.000Z`,`${ANO}-10-02T13:30:00.000Z`]]){await evento(id,tipo,'RECEBIDA',quando);await evento(id,tipo,'ESTADO_ALTERADO',fim,'CONCLUIDO');}
 await p.getByRole('button',{name:'Ver meus pedidos',exact:true}).click();await p.waitForURL(u=>u.hash==='#/aluno/pedidos');
 const abas=p.locator('.pedidos-abas button');await abas.first().waitFor();assert.deepEqual((await abas.allInnerTexts()).map(x=>x.replace(/\s+/g,' ')),['Em andamento 1','Concluídos 2']);
 assert.equal(await p.locator('.pedido-cartao').count(),1);await p.locator('[data-aluno-portal][data-catalogo="pronto"]').waitFor();await olhar('2-pedidos-em-andamento');
 await abas.nth(1).click();await p.locator('.pedido-cartao').filter({hasText:'HAB-20262-00014'}).waitFor();assert.equal(await p.locator('.pedido-cartao').count(),2);assert.ok(await abas.nth(1).evaluate(e=>document.activeElement===e));await olhar('3-pedidos-concluidos');
 // Um pedido aberto toma o lugar das listas; ao voltar, o foco cai no mesmo cartão.
 await p.locator('.pedido-cartao').filter({hasText:'TRP-20262-00031'}).click();await p.locator('[data-pedidos-detail]').waitFor();assert.equal(await p.locator('[data-aluno-portal]').isVisible(),false);assert.equal(await p.locator('.pedidos-abas').count(),0);assert.ok(await p.locator('[data-pedidos-detail]').evaluate(e=>document.activeElement===e));
 await p.getByText('Atendimento concluído',{exact:true}).waitFor();await olhar('4-pedido-aberto');
 await p.emulateMedia({media:'print'});assert.equal(await p.locator('[data-pedido-comprovante]').evaluate(e=>getComputedStyle(e).visibility),'visible');await p.emulateMedia({media:'screen'});
 await p.getByRole('button',{name:'Voltar aos pedidos',exact:true}).click();assert.equal(await p.locator('[data-aluno-portal]').isVisible(),true);assert.equal(await p.evaluate(()=>document.activeElement.dataset.id),trp);

 // Atendimento online, a partir da última linha da página.
 await p.getByRole('link',{name:'Fale com o atendimento',exact:true}).click();await p.getByRole('heading',{level:1,name:'Atendimento online'}).waitFor();
 const whats=p.getByRole('link',{name:/Abrir conversa no WhatsApp/});assert.match(await whats.getAttribute('href'),/^https:\/\/wa\.me\/551130914177\?text=/);assert.equal(await whats.getAttribute('rel'),'noopener noreferrer');
 const texto=await p.locator('.atendimento-pagina').innerText();for(const x of ['das 9h às 17h','das 14h às 18h','gradip@usp.br','encerramento de habilitação'])assert.ok(texto.includes(x),x);
 assert.equal(await p.locator('.atendimento-qr-svg').isVisible(),true);await olhar('5-atendimento');await p.setViewportSize({width:390,height:900});assert.equal(await p.locator('.atendimento-qr-svg').isVisible(),false);
 // No celular, o menu tem as mesmas entradas.
 await p.getByRole('button',{name:'Abrir menu de navegação',exact:true}).click();const menu=p.getByRole('dialog',{name:'Menu de navegação'});assert.equal(await menu.locator('.nav-item').count(),4);if(PRINTS)await p.screenshot({path:join(PRINTS,'6-menu-390-light.png')});
 await menu.getByRole('link',{name:'Contagem de créditos'}).click();await p.getByRole('heading',{level:1,name:'Contagem de créditos'}).waitFor();await p.locator('[data-grade-voltar]').click();await p.waitForURL(u=>u.hash==='#/aluno/pedidos');
 assert.deepEqual(erros,[]);assert.equal((await c.db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
});
