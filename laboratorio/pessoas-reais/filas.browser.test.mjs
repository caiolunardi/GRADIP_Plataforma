// Chamados, etapa 1B: a Central de atendimento por pessoa no portal montado,
// com o Worker de verdade e um D1 local novo, só com pessoas inventadas.
// Jornadas: quem recebe (Minha fila, ficha, transferir com recado, desfazer,
// devolver, histórico), a chefia (painel, lote, arrastar, teclado, recusa por
// mudança de outra pessoa, pedidos anteriores, afastamento), a Contabilidade, o
// "Ver como" do mestre e a virada (ligar, voltar e religar). Mais os dois temas,
// o celular e a acessibilidade.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {RAIZ} from '../trt-demo/construir.mjs';
import {portalComFilas,id,dia} from './apoio-filas.mjs';
const PRINTS=process.env.GRADIP_FILAS_SCREENSHOT_DIR;
const br=iso=>new Date(iso).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});

test('Filas por pessoa: quem atende, a chefia, a Contabilidade, o "Ver como" e a virada',{timeout:600000},async t=>{
 const {chromium}=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'))('playwright');
 const x=await portalComFilas({t,chromium,portas:[4710,4711],virada:false}),{m,certo,semear}=x,A=x.agora();
 const axe=readFileSync(createRequire(join(process.env.GRADIP_UI_FERRAMENTAS??RAIZ,'package.json')).resolve('axe-core/axe.min.js'),'utf8');
 const olhar=async(p,nome)=>{for(const width of [1366,390])for(const tema of ['light','dark']){
  await p.setViewportSize({width,height:768});await p.evaluate(v=>globalThis.GradipTheme.setPreference(v),tema);await p.mouse.move(0,0);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
  assert.deepEqual(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1?[]:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('[class*=visually-hidden],thead')).slice(0,5).map(e=>e.tagName+'.'+e.className)),[],`${nome} ${width} rola para o lado`);
  // Nenhum texto cortado nos cartões nem coberto pelo botão ou pela caixa.
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.fila-linha')].flatMap(l=>{const cobre=[...l.querySelectorAll('.fila-mover,.fila-marca')].map(e=>e.getBoundingClientRect());return [...l.querySelectorAll('.ger-cartao-nome,.ger-cartao-linha,.central-servico,.ficha-selo')].filter(e=>{const r=document.createRange();r.selectNodeContents(e);return e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||[...r.getClientRects()].some(c=>cobre.some(b=>c.left<b.right-1&&c.right>b.left+1&&c.top<b.bottom-1&&c.bottom>b.top+1));}).map(e=>e.textContent);})),[],`${nome} ${width} corta ou cobre texto`);
  if(PRINTS){mkdirSync(PRINTS,{recursive:true});await p.screenshot({path:join(PRINTS,`${nome}-${width}-${tema}.png`),fullPage:!(await p.locator('.ficha-modal-caixa').count())});}
  await p.evaluate(axe);assert.deepEqual(await p.evaluate(async()=>(await axe.run(document,{exclude:[['[data-account-host]']],runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target+' '+n.failureSummary)}))),[],`${nome} ${width} ${tema}`);
 }await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>globalThis.GradipTheme.setPreference('light'));};
 const cartao=(p,texto)=>p.locator('.fila-linha').filter({hasText:texto}),pessoa=(p,nome)=>p.locator('.fila-pessoa').filter({hasText:nome}),numero=async(p,nome)=>Number(await pessoa(p,nome).locator('b').innerText());
 const quieta=p=>p.locator('.fila-painel[aria-busy="false"]').last().waitFor();
 // Arrasto como o da mão: vários movimentos, porque o navegador do teste perde o
 // destino quando o cartão salta de uma vez (documentado no Playwright).
 const pegar=async(p,c)=>{await quieta(p);await p.setViewportSize({width:1366,height:1300});await c.locator('.ger-cartao-nome').hover();await p.mouse.down();const r=await c.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:5});await p.locator('.fila-arrastada').waitFor();};
 const largarEm=async(p,c)=>{const r=await c.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:8});await p.mouse.up();await p.setViewportSize({width:1366,height:768});};
 const desfazer=p=>p.locator('.filas-desfazer'),janela=p=>p.locator('.enc-espaco .ficha-modal-caixa'),nomes=p=>p.locator('.fila-cartao .ger-cartao-nome').allInnerTexts();
 const nomeDe=async s=>(await x.db.prepare('SELECT nome_informado AS n FROM sol_solicitacoes WHERE id=?1').bind(s.id).first()).n;

 // ---- Antes da virada: a Central é a de sempre ----
 const antigos=[await semear('TRT',{recebido:dia(-20,A)}),await semear('TRT',{recebido:dia(-19,A)}),await semear('HAB',{recebido:dia(-18,A)}),await semear('BUSP.FINANCEIRO',{recebido:dia(-17,A)})];
 for(let k=0;k<3;k++)await semear('TRT',{estado:'CONCLUIDO',recebido:dia(-60-k,A)});
 const antes=await x.entrar('bruno');await antes.locator('[data-central-host] .ger-cartao').nth(2).waitFor();assert.equal(await antes.locator('[data-filas-conteudo]').count(),0,'a Central de hoje');assert.ok(antes.ops.some(([o])=>o==='TRT.PEDIDOS.LISTAR')&&!antes.ops.some(([o])=>/^ATE\.(FILA|PAINEL)/.test(o)));await antes.context().close();

 // ---- A administração liga as filas, com os números na frente ----
 await m.goto(x.equipe+'/#/servidor/cargos');await m.getByRole('tab',{name:'Filas por pessoa'}).click();const virada=m.locator('[data-virada]');await virada.waitFor();
 assert.match(await virada.innerText(),/Filas desligadas/);assert.match(await m.locator('[data-fila-servico="TRT"]').innerText(),/2 para fazer[\s\S]*0 com responsável\s*2 sem responsável[\s\S]*há 20 dias/);assert.match(await m.locator('.ate-tela').innerText(),/Total: 5 nas filas, 5 sem responsável/);
 await olhar(m,'virada');
 await m.getByRole('button',{name:'Ligar as filas'}).click();assert.match(await m.locator('.ate-efeito').innerText(),/\(5 nas filas\) fica em "Sem responsável"[\s\S]*Ninguém recebe pedido antigo sozinho/);await olhar(m,'virada-janela');
 await m.getByRole('button',{name:'Ligar agora'}).click();await m.locator('[data-ate-ok]').filter({hasText:'Filas ligadas'}).waitFor();await m.locator('[data-virada="1"]').waitFor();await m.locator('.ate-etapa').filter({hasText:'cada pessoa vê os pedidos que estão com ela'}).waitFor();

 // ---- Chefia: painel, atribuir com teclado, lote e arrastar ----
 const ana=await x.entrar('ana');await pessoa(ana,'Sem responsável').waitFor();await cartao(ana,await nomeDe(antigos[0])).waitFor();
 assert.equal(await numero(ana,'Sem responsável'),3,'os três da Graduação; o da Contabilidade não é dela');assert.equal((await nomes(ana)).length,3);
 assert.match(await ana.locator('.nav-item-central').innerText(),/3/,'o menu mostra o que falta distribuir');
 await olhar(ana,'painel');
 const primeiro=ana.locator('.fila-cartao').first();await primeiro.focus();await ana.keyboard.press('ArrowDown');assert.equal(await ana.evaluate(()=>[...document.querySelectorAll('.fila-cartao')].indexOf(document.activeElement)),1,'seta desce um pedido');
 await ana.keyboard.press('ArrowUp');await ana.keyboard.press(' ');assert.equal(await ana.locator('[data-fila="marcar"]').first().isChecked(),true,'espaço marca');await ana.keyboard.press(' ');await ana.locator('.fila-cartao').first().focus();
 await ana.keyboard.press('e');await janela(ana).locator('.enc-pessoa').first().waitFor();assert.match(await janela(ana).innerText(),/ATRIBUIR/i);assert.ok(await ana.evaluate(()=>document.activeElement.closest('.enc-pessoa')),'o foco entra na lista de pessoas');
 await ana.keyboard.press('Escape');await janela(ana).waitFor({state:'detached'});
 await ana.locator('[data-fila="mover"]').first().click();await janela(ana).getByText('Deixar um recado (opcional)').click();await janela(ana).locator('textarea').fill('Falta o parecer.');await olhar(ana,'atribuir');await janela(ana).getByRole('button',{name:/^Bruno/}).click();
 await desfazer(ana).filter({hasText:/passou para Bruno Fictício/}).waitFor();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===2);assert.equal(await numero(ana,'Bruno'),1);
 // Arrastar: só aceita quem atende aquele serviço; um cartão pequeno segue o mouse.
 await pegar(ana,cartao(ana,await nomeDe(antigos[1])));await largarEm(ana,pessoa(ana,'Carla'));await desfazer(ana).filter({hasText:/passou para Carla Fictícia/}).waitFor();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===1);assert.equal(await numero(ana,'Carla'),1);
 await desfazer(ana).getByRole('button',{name:'Desfazer'}).click();await desfazer(ana).filter({hasText:'Desfeito'}).waitFor();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===2);assert.equal(await numero(ana,'Carla'),0);
 // A fila relida no meio do arrasto não tira o cartão da mão de quem arrasta.
 await pegar(ana,cartao(ana,await nomeDe(antigos[1])));
 const relida=ana.waitForResponse(r=>/ATE\.FILA\.CONSULTAR$/.test(r.url()));await ana.evaluate(()=>document.querySelector('[data-fila="atualizar"]').click());await (await relida).finished();await ana.waitForTimeout(200);assert.equal(await ana.locator('.fila-arrastada').count(),1);
 await largarEm(ana,pessoa(ana,'Carla'));await desfazer(ana).filter({hasText:/passou para Carla Fictícia/}).waitFor();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===1);
 await desfazer(ana).getByRole('button',{name:'Desfazer'}).click();await desfazer(ana).filter({hasText:'Desfeito'}).waitFor();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===2);
 // Lote para a própria pessoa.
 const novos=[];for(let k=0;k<4;k++)novos.push(await semear('EXC',{recebido:dia(-2,A)}));await ana.locator('[data-fila="atualizar"]').first().click();await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===6);
 await ana.locator('#fila-servico').selectOption('EXC');await ana.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===4);await ana.locator('[data-fila="todos"]').click();assert.match(await ana.locator('.fila-lote').innerText(),/4 selecionados/);await olhar(ana,'selecao');
 // Outra pessoa da chefia (o mestre) mexe em um deles: nada é gravado e a tela mostra qual mudou.
 const alvo=(await x.db.prepare("SELECT origem_id AS id,versao FROM ate_vw_fila AS f LEFT JOIN ate_itens AS i USING(origem,origem_id,servico_codigo) WHERE f.origem_id=?1").bind(novos[0].id).first());
 await certo(m,'ATE.ITEM.ATRIBUIR',{origem:'SOL',id:alvo.id,servico:'EXC',versao:alvo.versao??0,pessoa_id:id('bruno')});
 await ana.locator('[data-fila="ficar"]').click();const aviso=ana.locator('[data-fila-erro]');await aviso.filter({hasText:/Nada foi gravado\. 1 pedido saiu desta fila\. Os outros 3 continuam selecionados/}).waitFor();assert.equal(await ana.evaluate(()=>document.activeElement.hasAttribute('data-fila-erro')),true);
 await ana.locator('[data-fila="ficar"]').click();await desfazer(ana).filter({hasText:'3 pedidos ficaram com você'}).waitFor();await ana.waitForFunction(()=>!document.querySelector('.fila-cartao'));assert.equal(await numero(ana,'Comigo'),3);
 await ana.locator('[data-fila="limpar"]').click();await cartao(ana,await nomeDe(antigos[1])).waitFor();
 // O que a tela soma é o que está no banco.
 const banco=(await x.db.prepare("SELECT count(*) AS n FROM ate_vw_fila AS f JOIN ate_vw_servico_setor AS v ON v.servico_codigo=f.servico_codigo WHERE f.situacao='FAZER' AND v.unidade_id=?1").bind(x.setor.GRADIP).first()).n;
 assert.equal((await ana.locator('.fila-numero b').allInnerTexts()).reduce((a,b)=>a+Number(b),0),banco,'a soma dos cartões é a fila do setor');

 // ---- Quem atende: só o que é dele ----
 const bruno=await x.entrar('bruno');await bruno.locator('.fila-cartao').first().waitFor();assert.equal((await nomes(bruno)).length,2);assert.equal(await bruno.locator('[data-fila="ver"],#fila-ver-como,.fila-pessoa').count(),0);assert.match(await bruno.locator('.fila-recado').innerText(),/Falta o parecer/);await olhar(bruno,'minha-fila');
 await cartao(bruno,await nomeDe(antigos[0])).locator('.fila-cartao').click();const faixa=bruno.locator('.ficha-atendimento');await faixa.waitFor();assert.match(await faixa.innerText(),/Com você desde/);await olhar(bruno,'ficha');
 await faixa.getByRole('button',{name:'Histórico'}).click();await bruno.locator('.enc-historico li').first().waitFor();assert.match(await janela(bruno).innerText(),/para Bruno Fictício[\s\S]*Falta o parecer/);await olhar(bruno,'historico');
 await bruno.keyboard.press('Escape');await janela(bruno).waitFor({state:'detached'});assert.equal(await faixa.count(),1,'Esc fecha só a janela de cima');
 await faixa.getByRole('button',{name:'Transferir'}).click();await janela(bruno).getByRole('button',{name:/^Carla/}).waitFor();assert.equal(await janela(bruno).getByRole('button',{name:/você/}).count(),0);await janela(bruno).getByRole('button',{name:/^Carla/}).click();
 await desfazer(bruno).filter({hasText:/passou para Carla/}).waitFor();await faixa.waitFor({state:'detached'});await bruno.waitForFunction(()=>document.querySelectorAll('.fila-cartao').length===1);
 // O gerenciador de cada serviço mostra a mesma fila, sem relatório nem edição do que não é dele.
 await bruno.goto(x.equipe+'/#/servidor/gerenciador-trancamento');await bruno.locator('[data-trt-host] .panel').first().waitFor();await bruno.waitForFunction(()=>!document.querySelector('[data-trt-host] [aria-busy="true"]'));assert.equal(await bruno.locator('[data-trt-host] .ger-cartao').count(),0);assert.equal(await bruno.locator('.trt-relatorios-compacto:visible').count(),0);
 const negada=await x.api(bruno,'TRT.PEDIDO.VISUALIZAR',{id:antigos[0].id});assert.notEqual(negada.resposta,'SUCESSO','o pedido que ele passou adiante não abre nem pela API');
 const carla=await x.entrar('carla');await carla.locator('.fila-cartao').first().waitFor();assert.deepEqual(await nomes(carla),[await nomeDe(antigos[0])]);
 // Devolver à chefia.
 await carla.locator('[data-fila="mover"]').click();await janela(carla).getByRole('button',{name:'Devolver à chefia'}).click();await desfazer(carla).filter({hasText:'voltou para a chefia'}).waitFor();await carla.getByText('Tudo em dia').first().waitFor();

 // ---- Pedidos anteriores ----
 await ana.locator('[data-ver="anteriores"]').click();await ana.locator('#ant-titulo').waitFor();await ana.locator('[data-ate="atribuir-abertos"]').first().waitFor();await olhar(ana,'anteriores');
 await ana.getByRole('tab',{name:'Concluídos'}).click();await ana.locator('[data-ate-campo="marcar"]').first().waitFor();assert.equal(await ana.locator('[data-ate-campo="marcar"]').count(),3);await ana.locator('[data-ate-campo="marcar"]').first().check();await ana.locator('[data-ate="atribuir-selecao"]').click();
 await ana.locator('#ate-form select[name=pessoa_id] option').nth(1).waitFor({state:'attached'});await ana.locator('#ate-form select[name=pessoa_id]').selectOption(id('carla'));await ana.locator('#ate-form select[name=finalidade]').selectOption('CONSULTAR');await ana.locator('.ant-previa .ate-efeito').filter({hasText:/Carla Fictícia poderá ler 1 pedido/}).waitFor();await olhar(ana,'anteriores-janela');
 await ana.getByRole('button',{name:'Confirmar 1 pedido'}).click();await ana.locator('[data-ate-ok]').filter({hasText:'Carla Fictícia já pode consultar 1 pedido'}).waitFor();
 await carla.locator('[data-fila="atualizar"]').first().click();await carla.locator('[data-situacao="CONSULTA"]').click();await carla.locator('.fila-cartao').filter({hasText:'Só para consulta, até '+br(dia(30,A))}).waitFor();await carla.locator('.fila-cartao').click();await carla.locator('.ficha-atendimento').filter({hasText:'Só consulta'}).waitFor();assert.equal(await carla.locator('.ficha-modal [type=submit]:visible, .ficha-modal .btn-primary:visible').count(),0,'na consulta não há o que gravar');

 // ---- Contabilidade: a outra ponta não aparece de nenhum lado ----
 const elisa=await x.entrar('elisa');assert.match(elisa.url(),/painel-financeiro$/,'quem tem um serviço só entra direto nele');await elisa.locator('.nav-item-central').click();await pessoa(elisa,'Sem responsável').waitFor();await elisa.locator('.fila-cartao').first().waitFor();await quieta(elisa);assert.equal(await numero(elisa,'Sem responsável'),1);assert.deepEqual(await nomes(elisa),[await nomeDe(antigos[3])]);

 // ---- E-mails: o envio parado para todos; o que faltou avisar, só para quem cuida ----
 await semear('TRT',{estado:'CONCLUIDO',recebido:dia(-5,A)});const parada=x.novo(),carta=x.novo(),espera=dia(-3,A);
 await x.db.batch([x.db.prepare("INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,disponivel_em,criada_em) VALUES(?1,'GMAIL.MENSAGEM.ENVIAR','ate','int_mensagens',?2,'mensagem-'||?2,'PENDENTE',?3,?3)").bind(parada,carta,espera),x.db.prepare("INSERT INTO int_mensagens(id,modulo_codigo,finalidade,estado,assunto,corpo_texto,tarefa_id,criada_em) VALUES(?1,'ate','ATE.PEDIDO_COM_VOCE','PRONTA','Aviso fictício','Texto fictício.',?2,?3)").bind(carta,parada,espera)]);
 const emails=p=>p.locator('.fila-envios');await ana.locator('[data-ver="painel"]').click();await ana.locator('[data-fila="atualizar"]').first().click();await emails(ana).filter({hasText:/Os e-mails do portal estão parados[\s\S]*há [23] dias[\s\S]*1 pedido concluído sem aviso a quem pediu/}).waitFor();await olhar(ana,'painel-emails');
 await bruno.goto(x.equipe+'/#/servidor/central-notificacoes');await bruno.reload();await emails(bruno).filter({hasText:'Os e-mails do portal estão parados'}).waitFor();assert.doesNotMatch(await emails(bruno).innerText(),/sem aviso/,'o concluído não é do Bruno');await olhar(bruno,'minha-emails');
 await emails(ana).getByText(/sem aviso a quem pediu/).click();await ana.locator('[data-trt-host] .ger-cartao').first().waitFor();assert.match(ana.url(),/CONCLUIDO/,'abre os concluídos do serviço');
 await x.db.prepare("UPDATE int_tarefas SET estado='CANCELADA',erro_codigo='ENSAIO',concluida_em=?2 WHERE id=?1").bind(parada,A).run();

 // ---- Ver como: só o mestre, só leitura ----
 await m.goto(x.equipe+'/#/servidor/central-notificacoes');await m.locator('#fila-ver-como option').nth(2).waitFor({state:'attached'});await m.locator('#fila-ver-como').selectOption(id('bruno'));const banda=m.locator('.ver-como-faixa');await banda.filter({hasText:'Vendo como Bruno Fictício'}).waitFor();await m.locator('.fila-cartao').first().waitFor();
 assert.deepEqual(await nomes(m),await (async()=>{await bruno.goto(x.equipe+'/#/servidor/central-notificacoes');await bruno.locator('.fila-cartao').first().waitFor();return nomes(bruno);})(),'o mestre vê a mesma lista que a pessoa');assert.equal(await m.locator('[data-fila="mover"]').count(),0);await olhar(m,'ver-como');
 await m.locator('.fila-cartao').first().click();await m.locator('.ficha-atendimento').waitFor();assert.equal(await m.locator('.ficha-atendimento [data-enc="abrir"]:visible').count(),0);await m.keyboard.press('Escape');
 await m.goto(x.equipe+'/#/servidor/gerenciador-exclusao');await m.locator('[data-exc-host] .ger-cartao').first().waitFor();assert.equal(await m.locator('[data-exc-host] .ger-cartao').count(),1,'o gerenciador também mostra só o que a pessoa vê');assert.equal(await banda.count(),1);
 await m.goto(x.equipe+'/#/servidor/cargos');await banda.waitFor({state:'detached'});

 // ---- Voltar ao modo anterior e religar ----
 await m.getByRole('tab',{name:'Filas por pessoa'}).click();await m.locator('[data-virada="1"]').waitFor();await m.getByRole('button',{name:'Voltar ao modo anterior'}).click();await m.getByRole('button',{name:'Voltar agora'}).click();await m.locator('[data-virada="0"]').waitFor();
 const itens=async()=>(await x.db.prepare("SELECT group_concat(origem_id||':'||coalesce(responsavel_pessoa_id,'-')) AS t FROM (SELECT * FROM ate_itens ORDER BY origem_id,servico_codigo)").first()).t,guardado=await itens();
 await bruno.reload();await bruno.locator('[data-central-host] .panel').first().waitFor();await bruno.waitForFunction(()=>!document.querySelector('[data-filas-conteudo]'));await bruno.goto(x.equipe+'/#/servidor/gerenciador-trancamento');await bruno.locator('[data-trt-host] .ger-cartao').nth(1).waitFor();assert.equal(await bruno.locator('[data-trt-host] .ger-cartao').count(),2,'volta a ver todos os do serviço');
 await m.getByRole('button',{name:'Ligar as filas'}).click();await m.getByRole('button',{name:'Ligar agora'}).click();await m.locator('[data-virada="1"]').waitFor();assert.equal(await itens(),guardado,'as atribuições voltam como estavam');
 await bruno.goto(x.equipe+'/#/servidor/central-notificacoes');await bruno.reload();await bruno.locator('.fila-cartao').first().waitFor();assert.equal((await nomes(bruno)).length,1);
 assert.deepEqual(x.erros,[],'nenhum erro de página');
});
