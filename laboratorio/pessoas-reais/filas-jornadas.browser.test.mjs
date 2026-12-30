// Chamados, etapa 1B: o que a arquitetura promete a quem usa, medido no portal
// montado (matriz do cronograma: J-01, J-02, J-04, J-09 a J-11, J-14, J-15,
// P-08, C-17, G-10, U-01 a U-07). Só pessoas inventadas. O tempo medido é o do
// contêiner, com o processador reduzido, e não o de um computador do Serviço.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {RAIZ} from '../trt-demo/construir.mjs';
import {portalComFilas,id,dia,ATENDE} from './apoio-filas.mjs';

const chromiumDe=()=>createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'))('playwright').chromium;
const SERVICOS=['TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','BUSP','COL','DIP','SOL.IDENTIFICACAO'];
// Conta quantas vezes a pessoa apertou o botão do mouse ou tocou na tela.
const zerar=p=>p.evaluate(()=>{if(globalThis.__cliques===undefined)document.addEventListener('pointerdown',e=>{if(e.isTrusted)globalThis.__cliques++;},true);globalThis.__cliques=0;});
const cliques=p=>p.evaluate(()=>globalThis.__cliques);
const quieta=p=>p.locator('.fila-painel[aria-busy="false"]').last().waitFor();
const cartao=(p,s)=>p.locator('.fila-linha').filter({hasText:s.nome}),pessoa=(p,nome)=>p.locator('.fila-pessoa').filter({hasText:nome});
const janela=p=>p.locator('.enc-espaco .ficha-modal-caixa'),desfazer=p=>p.locator('.filas-desfazer');
const quantos=(p,n)=>p.waitForFunction(n=>document.querySelectorAll('.fila-cartao').length===n,n);
const versao=async(x,s)=>(await x.db.prepare('SELECT versao AS v FROM ate_itens WHERE origem_id=?1 AND servico_codigo=?2').bind(s.id,s.servico).first())?.v??0;
const passar=async(x,p,s,quem)=>x.certo(p,(await versao(x,s))?'ATE.ITEM.TRANSFERIR':'ATE.ITEM.ATRIBUIR',{origem:s.origem,id:s.id,servico:s.servico,versao:await versao(x,s),pessoa_id:id(quem)});

test('Jornadas de quem atende: cada serviço abre pela fila, transferir em dois cliques, no teclado e no toque, e concluir com os cliques de hoje',{timeout:400000},async t=>{
 const x=await portalComFilas({t,chromium:chromiumDe(),portas:[4712,4713]}),A=x.agora(),ana=await x.entrar('ana'),ps={};
 // Conferir identificação é da Comunidade IPUSP: Bruno ganha esse menu também.
 const versaoDele=(await x.db.prepare('SELECT max(versao) AS v FROM ace_portal_acessos WHERE pessoa_id=?1').bind(id('bruno')).first()).v;await x.certo(x.m,'ACE.PORTAL.CONFIGURAR',{id:id('bruno'),tipo:'PESSOA',regras:{...ATENDE,pessoas:2},versao:versaoDele,config_nova_id:x.novo()});
 let k=0;for(const s of SERVICOS){ps[s]=await x.semear(s,{recebido:dia(-20+k++,A)});await passar(x,ana,ps[s],'bruno');}
 const mais=[];for(let i=0;i<5;i++){mais.push(await x.semear('TRT',{recebido:dia(-5,A)}));await passar(x,ana,mais[i],'bruno');}

 // J-01: a fila aparece sozinha, também com 625 pixels de altura.
 const bruno=await x.entrar('bruno',{viewport:{width:1366,height:625}});await quantos(bruno,14);await zerar(bruno);
 for(const altura of [625,768]){await bruno.setViewportSize({width:1366,height:altura});const vistos=await bruno.evaluate(()=>[...document.querySelectorAll('.fila-cartao')].filter(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}).length);assert.ok(vistos>=4,`${vistos} pedidos à vista com ${altura} de altura`);t.diagnostic(`Minha fila: ${vistos} pedidos inteiros à vista em 1366 por ${altura}`);}
 assert.equal(await cliques(bruno),0);assert.equal((await bruno.locator('.fila-cartao .ger-cartao-nome').first().innerText()),ps.TRT.nome,'o mais antigo primeiro');
 assert.equal(await bruno.locator('[data-situacao="ESPERA"] .central-filtro-n').innerText(),'1','a identificação pendente do pedido de colação espera');

 // J-04, começo: cada serviço abre o próprio pedido com um clique na fila.
 for(const s of SERVICOS){
  await bruno.goto(x.equipe+'/#/servidor/central-notificacoes?situacao='+(s==='SOL.IDENTIFICACAO'||s==='COL'?'ESPERA':'FAZER'));await bruno.reload();await quieta(bruno);
  if(!await cartao(bruno,ps[s]).count()){await bruno.locator(`[data-situacao="${s==='COL'||s==='SOL.IDENTIFICACAO'?'FAZER':'ESPERA'}"]`).click();await cartao(bruno,ps[s]).first().waitFor();}
  await zerar(bruno);await cartao(bruno,ps[s]).first().locator('.fila-cartao').click();
  await bruno.locator('.ficha-modal, [data-dip-detail], [data-trt-detail], [aria-label="Conferir a identificação"]').filter({hasText:{COL:/Com você desde/,'SOL.IDENTIFICACAO':/Conta que enviou/}[s]??ps[s].nome}).first().waitFor().catch(async()=>{throw new Error(`${s} não abriu: ${bruno.url()} ${(await bruno.locator('main').innerText()).slice(0,600)}`);});
  assert.equal(await cliques(bruno),1,s);
 }
 // Quem confere a identificação não atende o pedido de colação dela: decide ali
 // mesmo, e o pedido sai da fila de identificação.
 assert.equal(ps['SOL.IDENTIFICACAO'].id===ps.COL.id,false);await bruno.locator('select[name="decisao"]').selectOption('REJEITADA');await bruno.locator('textarea[name="motivo"]').fill('Dados fictícios que não conferem.');
 if(process.env.GRADIP_FILAS_SCREENSHOT_DIR)await bruno.screenshot({path:join(process.env.GRADIP_FILAS_SCREENSHOT_DIR,'identificacao-na-fila.png'),fullPage:true});
 await bruno.getByRole('button',{name:'Registrar decisão'}).click();await bruno.getByText('Decisão registrada. Volte à sua fila para continuar.').waitFor();await bruno.getByRole('button',{name:'← Voltar à fila'}).click();await quieta(bruno);
 assert.equal((await x.db.prepare('SELECT identificacao_estado AS e FROM sol_solicitacoes WHERE id=?1').bind(ps['SOL.IDENTIFICACAO'].id).first()).e,'REJEITADA');await cartao(bruno,ps['SOL.IDENTIFICACAO']).waitFor({state:'detached'});

 // J-02: transferir da própria fila. Dois cliques, e o pedido não abre.
 await bruno.goto(x.equipe+'/#/servidor/central-notificacoes?situacao=FAZER');await bruno.reload();await quieta(bruno);bruno.ops.length=0;await zerar(bruno);
 await cartao(bruno,mais[0]).locator('[data-fila="mover"]').click();await janela(bruno).getByRole('button',{name:/^Carla/}).click();await desfazer(bruno).filter({hasText:'passou para Carla'}).waitFor();
 assert.equal(await cliques(bruno),2);assert.ok(!bruno.ops.some(([o])=>/\.ABRIR$|\.VISUALIZAR$/.test(o)),'o pedido não abre');await cartao(bruno,mais[0]).waitFor({state:'detached'});
 // Só com o teclado: seta até o nome, Enter, e o foco volta para a página.
 await zerar(bruno);await quieta(bruno);await cartao(bruno,mais[1]).locator('.fila-cartao').focus();await bruno.keyboard.press('e');await janela(bruno).locator('.enc-pessoa').first().waitFor();
 assert.ok(await bruno.evaluate(()=>document.activeElement.classList.contains('enc-pessoa')&&getComputedStyle(document.activeElement).outlineStyle!=='none'),'o foco aparece no primeiro nome');
 for(let i=0;i<9&&!/^Carla/.test(await bruno.evaluate(()=>document.activeElement.innerText));i++)await bruno.keyboard.press('ArrowDown');await bruno.keyboard.press('Enter');await desfazer(bruno).filter({hasText:'passou para Carla'}).waitFor();assert.equal(await cliques(bruno),0);await cartao(bruno,mais[1]).waitFor({state:'detached'});
 // No toque, sem arrastar, em tela de celular.
 const ctx=await x.b.newContext({storageState:await bruno.context().storageState(),viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'pt-BR',timezoneId:'America/Sao_Paulo'}),cel=await ctx.newPage();cel.setDefaultTimeout(16000);
 await cel.goto(x.equipe+'/#/servidor/central-notificacoes?situacao=FAZER');await cartao(cel,mais[2]).waitFor();await quieta(cel);await zerar(cel);await cartao(cel,mais[2]).locator('[data-fila="mover"]').tap();await janela(cel).getByRole('button',{name:/^Carla/}).tap();await desfazer(cel).filter({hasText:'passou para Carla'}).waitFor();assert.equal(await cliques(cel),2);
 await desfazer(cel).getByRole('button',{name:'Desfazer'}).tap();await desfazer(cel).filter({hasText:'Desfeito'}).waitFor();await cartao(cel,mais[2]).waitFor();await ctx.close();

 // J-04: concluir pela fila com os cliques do gerenciador, e o pedido some.
 await bruno.locator('[data-fila="atualizar"]').first().click();await quieta(bruno);const antes=await x.db.prepare("SELECT count(*) AS n FROM sol_eventos WHERE solicitacao_id=?1").bind(mais[3].id).first();await zerar(bruno);
 await cartao(bruno,mais[3]).locator('.fila-cartao').click();const ficha=bruno.locator('.ficha-modal-caixa').filter({hasText:mais[3].nome});await ficha.waitFor();await ficha.getByText('Deferir',{exact:true}).click();await ficha.getByRole('button',{name:'Salvar',exact:true}).click();await ficha.getByText(/^Pedido deferido\./).waitFor();assert.equal(await cliques(bruno),3);
 await ficha.getByRole('button',{name:/^(Fechar|Voltar à fila)$/}).first().click();await cartao(bruno,mais[3]).waitFor({state:'detached'});
 assert.equal((await x.db.prepare("SELECT count(*) AS n FROM sol_eventos WHERE solicitacao_id=?1").bind(mais[3].id).first()).n-antes.n,1,'uma conclusão gravada');

 // C-17 e G-10: a chefia tira o pedido enquanto a pessoa escreve. O envio é
 // recusado, o texto fica e nada é gravado.
 await cartao(bruno,mais[4]).locator('.fila-cartao').click();const outra=bruno.locator('.ficha-modal-caixa').filter({hasText:mais[4].nome});await outra.waitFor();await outra.getByText('Indeferir',{exact:true}).click();const texto='Texto que não pode se perder.';await outra.locator('textarea[name="indeferir_motivo"]').fill(texto);
 await passar(x,ana,mais[4],'carla');await outra.getByRole('button',{name:'Salvar',exact:true}).click();await outra.locator('[role="alert"]').filter({hasText:/passado para outra pessoa/}).first().waitFor();
 assert.equal(await outra.locator('textarea[name="indeferir_motivo"]').inputValue(),texto);assert.equal((await x.db.prepare('SELECT estado_codigo AS e FROM sol_solicitacoes WHERE id=?1').bind(mais[4].id).first()).e,'PENDENTE');
 // P-04: o endereço antigo do pedido, com ou sem a janela separada, abre o mesmo
 // pedido para quem o alcança; para quem não alcança, a frase geral.
 // Página nova de verdade: a tela tira o pedido do endereço depois de abrir, e
 // recarregar em seguida às vezes pegava o endereço já sem ele.
 const doZero=async h=>{await bruno.goto('about:blank');await bruno.goto(x.equipe+h);};
 for(const q of ['','&janela=1']){
  await doZero('/#/servidor/gerenciador-habilitacoes?estado=PENDENTE&pedido='+ps.HAB.id+q);await bruno.locator('.ficha-modal-caixa').filter({hasText:ps.HAB.nome}).first().waitFor();
  await doZero('/#/servidor/gerenciador-trancamento?estado=PENDENTE&pedido='+mais[4].id+q);await bruno.getByText(/não foi encontrado|passado para outra pessoa/).first().waitFor();assert.equal(await bruno.getByText(mais[4].nome).count(),0);
 }
 // F-05 e F-06: o banco não responde (cota do dia ou queda). A lista de antes
 // fica, com a hora dela; sem lista nenhuma, a tela diz e oferece tentar de novo.
 await bruno.goto(x.equipe+'/#/servidor/central-notificacoes?situacao=FAZER');await bruno.reload();await quieta(bruno);const antesDaQueda=await bruno.locator('.fila-cartao').count();assert.ok(antesDaQueda>0);
 const fila=/\/api\/operacoes\/ATE\.FILA\.MINHA$/,cair=r=>r.fulfill({status:503,contentType:'application/json',body:'{}'});await bruno.route(fila,cair);
 await bruno.locator('[data-fila="atualizar"]').first().click();await bruno.getByText(/Não foi possível atualizar agora\. O que aparece é de \d\dh\d\d/).waitFor();assert.equal(await bruno.locator('.fila-cartao').count(),antesDaQueda);
 await bruno.reload();await bruno.locator('[data-fila-erro]').filter({hasText:'Não foi possível carregar a fila agora.'}).waitFor();assert.equal(await bruno.getByText('Carregando a sua fila…').count(),0);
 await bruno.unroute(fila);await bruno.getByRole('button',{name:'Tentar de novo'}).click();await quantos(bruno,antesDaQueda);assert.equal(await bruno.locator('[data-fila-erro]').count(),0);
 assert.deepEqual(x.erros,[]);
});

test('Jornadas da chefia: distribuir, redistribuir cem, afastar, anteriores e destino, com os cliques prometidos; o número cai quando outro conclui',{timeout:400000},async t=>{
 const x=await portalComFilas({t,chromium:chromiumDe(),portas:[4714,4715]}),A=x.agora();const cem=[];for(let i=0;i<100;i++)cem.push(await x.semear('TRT',{recebido:dia(-1,A)}));
 const hab=[await x.semear('HAB',{recebido:dia(-30,A)}),await x.semear('HAB',{recebido:dia(-29,A)})],conc=[];for(let i=0;i<3;i++)conc.push(await x.semear('EXC',{estado:'CONCLUIDO',recebido:dia(-60,A)}));const dip=[await x.semear('DIP'),await x.semear('DIP')];
 const ana=await x.entrar('ana');await pessoa(ana,'Sem responsável').waitFor();
 await x.certo(ana,'ATE.LOTE.MOVER',{pessoa_id:id('bruno'),itens:cem.map(p=>({origem:'SOL',id:p.id,servico:'TRT',versao:0}))});await ana.reload();await quieta(ana);
 const numero=async nome=>Number(await pessoa(ana,nome).locator('b').innerText());assert.equal(await numero('Bruno'),100);

 // J-09: um pedido sem responsável, dois cliques.
 await zerar(ana);await cartao(ana,hab[0]).locator('[data-fila="mover"]').click();await janela(ana).getByRole('button',{name:/^Carla/}).click();await desfazer(ana).filter({hasText:'passou para Carla'}).waitFor();assert.equal(await cliques(ana),2);await quieta(ana);
 // J-10 e C-18: a fila inteira de uma pessoa, quatro cliques com cem pedidos, e desfazer.
 await zerar(ana);await pessoa(ana,'Bruno').click();await ana.locator('[data-fila="todos"]').click();await ana.locator('.fila-lote').filter({hasText:'100 selecionados'}).waitFor();await ana.locator('[data-fila="mover-lote"]').click();await janela(ana).getByRole('button',{name:/^Carla/}).click();await desfazer(ana).filter({hasText:'100 pedidos passaram para Carla'}).waitFor();assert.equal(await cliques(ana),4);
 await ana.waitForFunction(()=>[...document.querySelectorAll('.fila-pessoa')].some(e=>/Carla/.test(e.innerText)&&e.querySelector('b').innerText==='101'));
 await desfazer(ana).getByRole('button',{name:'Desfazer'}).click();await desfazer(ana).filter({hasText:'Desfeito'}).waitFor();await ana.waitForFunction(()=>[...document.querySelectorAll('.fila-pessoa')].some(e=>/Bruno/.test(e.innerText)&&e.querySelector('b').innerText==='100'));

 // P-08: outra pessoa conclui no gerenciador; o cartão da chefia acompanha sem ninguém recarregar.
 const bruno=await x.entrar('bruno');await x.certo(bruno,'TRT.PEDIDO.CONCLUIR',{id:cem[0].id,versao:1,avisar:false});await ana.waitForTimeout(15500);await ana.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await ana.waitForFunction(()=>[...document.querySelectorAll('.fila-pessoa')].some(e=>/Bruno/.test(e.innerText)&&e.querySelector('b').innerText==='99'));

 // J-11: afastamento com cobertura e a fila junto, três cliques e as escolhas.
 await quieta(ana);await zerar(ana);await ana.getByRole('link',{name:'Afastamentos'}).click();await ana.getByRole('button',{name:'Registrar afastamento'}).click();const f=ana.locator('#ate-form');await f.waitFor();const feitos=await cliques(ana);
 await f.locator('select[name="pessoa"]').selectOption(id('carla'));await f.locator('input[name="fim"]').fill(dia(5,A).slice(0,10));await f.locator('select[name="cobertura"]').selectOption(id('bruno'));await f.getByText('Passar também o pedido que está com ela para Bruno Fictício').click();await ana.locator('.ate-efeito').filter({hasText:'O pedido que está com ela agora passa para Bruno Fictício ao confirmar'}).waitFor();
 const escolhas=await cliques(ana)-feitos;await ana.locator('.ficha-modal-caixa button[type="submit"]').click();await ana.locator('[data-ate-ok]').waitFor();assert.equal(await cliques(ana)-escolhas,3);
 assert.equal((await x.db.prepare('SELECT responsavel_pessoa_id AS r FROM ate_itens WHERE origem_id=?1').bind(hab[0].id).first()).r,id('bruno'),'a fila de quem se afasta foi junto');

 // J-15: mudar um destino, a escolha e um clique; vale no pedido seguinte.
 await ana.getByRole('tab',{name:'Distribuição'}).click();await zerar(ana);await ana.locator('#ate-destino-HAB').selectOption(id('bruno'));await ana.getByRole('button',{name:'Salvar distribuição'}).click();await ana.locator('[data-ate-ok]').waitFor();assert.equal(await cliques(ana),1);

 // J-14: um grupo de abertos, 2; um lote de concluídos, 3; uma colação de diplomas, 4; e as escolhas.
 await ana.goto(x.equipe+'/#/servidor/central-notificacoes?ver=anteriores');await ana.reload();const grupo=ana.locator('[data-ate="atribuir-abertos"][data-servico="HAB"]');await grupo.waitFor();
 const confirmar=async quem=>{const s=ana.locator('#ate-form select[name="pessoa_id"]');await s.locator('option').nth(1).waitFor({state:'attached'});await s.selectOption(id(quem));const b=ana.getByRole('button',{name:/^Confirmar \d+ pedido|^Confirmar \d+ processo/});await b.waitFor();await b.click();await ana.locator('[data-ate-ok]').waitFor();};
 await zerar(ana);await grupo.click();await confirmar('bruno');assert.equal(await cliques(ana),2);
 await zerar(ana);await ana.getByRole('tab',{name:'Concluídos'}).click();await ana.locator('[data-ate-campo="servico"]').selectOption('EXC');await ana.locator('[data-ate-campo="marcar"]').nth(2).waitFor();await ana.locator('[data-ate="atribuir-filtro"]').click();await ana.locator('#ate-form select[name="finalidade"]').waitFor();await ana.locator('#ate-form select[name="finalidade"]').selectOption('CONSULTAR');await confirmar('bruno');assert.equal(await cliques(ana),3);
 await zerar(ana);await ana.getByRole('tab',{name:'Diplomas'}).click();await ana.locator('[data-ate="abrir-colacao"]').first().click();await ana.locator('[data-ate="atribuir-filtro"]').click();await confirmar('bruno');assert.equal(await cliques(ana),4);
 assert.equal((await x.db.prepare("SELECT count(*) AS n FROM ate_itens WHERE origem='DIP' AND responsavel_pessoa_id=?1").bind(id('bruno')).first()).n,dip.length);
 assert.deepEqual(x.erros,[]);
});

test('Telas da fila: nove tamanhos nos dois temas, zoom de 200% e 400%, movimento reduzido e o painel com 300 pedidos',{timeout:400000},async t=>{
 const x=await portalComFilas({t,chromium:chromiumDe(),portas:[4716,4717]}),A=x.agora(),lote=[];for(let i=0;i<300;i++)lote.push(await x.semear(['TRT','HAB','EXC'][i%3],{recebido:dia(-1-i%40,A)}));
 const ana=await x.entrar('ana');await quieta(ana);
 for(const [k,quem] of ['bruno','ana'].entries())await x.certo(ana,'ATE.LOTE.MOVER',{pessoa_id:id(quem),itens:lote.slice(k*100,(k+1)*100).map(p=>({origem:'SOL',id:p.id,servico:p.servico,versao:0}))});
 for(const [ver,espera] of [['painel','.fila-pessoa'],['minha','.fila-cartao'],['anteriores','[data-ate="atribuir-abertos"]']]){
  await ana.goto(x.equipe+'/#/servidor/central-notificacoes?ver='+ver);await ana.reload();await ana.locator(espera).first().waitFor();if(ver!=='anteriores')await quieta(ana);
  // 683 e 342 são a janela de 1366 com zoom de 200% e de 400%.
  for(const [w,h] of [[320,640],[342,192],[360,740],[390,844],[480,800],[683,384],[768,1024],[1024,768],[1366,625],[1366,768],[1440,900]])for(const tema of ['light','dark']){
   await ana.setViewportSize({width:w,height:h});await ana.evaluate(v=>globalThis.GradipTheme.setPreference(v),tema);
   assert.deepEqual(await ana.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth+1,[...document.querySelectorAll('[data-central-host] button,[data-central-host] a,[data-central-host] select')].filter(e=>e.checkVisibility()&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)&&!e.closest('.ate-rolagem,[class*=rolagem],.table-wrap')).map(e=>e.innerText.slice(0,30))]),[true,[]],`${ver} em ${w} por ${h}, ${tema}`);
  }
 }
 // Com 400% de zoom, transferir continua possível do começo ao fim.
 await ana.goto(x.equipe+'/#/servidor/central-notificacoes?ver=minha');await ana.reload();await ana.setViewportSize({width:342,height:300});await quieta(ana);await ana.locator('[data-fila="mover"]').first().click();await janela(ana).getByRole('button',{name:/^Bruno/}).click();await desfazer(ana).filter({hasText:'passou para Bruno'}).waitFor();await desfazer(ana).getByRole('button',{name:'Desfazer'}).click();await desfazer(ana).filter({hasText:'Desfeito'}).waitFor();
 // Quem pede menos movimento não vê animação nem transição.
 await ana.setViewportSize({width:1366,height:768});await ana.emulateMedia({reducedMotion:'reduce'});await ana.goto(x.equipe+'/#/servidor/central-notificacoes?ver=painel');await ana.reload();await quieta(ana);await ana.locator('.fila-cartao').first().hover();
 assert.deepEqual(await ana.evaluate(()=>[document.getAnimations().filter(a=>a.playState==='running'&&(a.effect?.getComputedTiming().duration??0)>20).length,['.fila-cartao','.fila-pessoa','.btn'].map(s=>Math.max(...getComputedStyle(document.querySelector('[data-central-host] '+s)).transitionDuration.split(',').map(parseFloat))).filter(n=>n>.02)]),[0,[]]);
 // O painel com 300 pedidos, com o processador quatro vezes mais lento.
 const cdp=await ana.context().newCDPSession(ana);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});const tempos=[];
 for(let i=0;i<5;i++){tempos.push(await ana.evaluate(async()=>{const t=performance.now();document.querySelector('[data-fila="atualizar"]').click();await new Promise(r=>{const ver=()=>document.querySelector('.fila-painel[aria-labelledby="fila-titulo"]')?.getAttribute('aria-busy')==='false'?r():setTimeout(ver,5);setTimeout(ver,5);});return Math.round(performance.now()-t);}));}
 const soma=(await ana.locator('.fila-numero b').allInnerTexts()).reduce((n,b)=>n+Number(b),0);assert.equal(soma,300);assert.equal(await ana.locator('.fila-cartao').count(),30,'trinta pedidos por página');
 t.diagnostic(`Painel com 300 pedidos, processador 4 vezes mais lento, em ms: ${tempos.join(', ')}`);assert.ok(tempos.sort((a,b)=>a-b)[2]<3000,'a atualização do painel não trava a tela');
 assert.deepEqual(x.erros,[]);
});
