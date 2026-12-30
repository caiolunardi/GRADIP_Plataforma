// Chamados, etapa 1A (CHAMADOS-IMP-1A01): as telas Cargos e Serviços e
// destinos com o portal montado e o Worker de verdade, num D1 local novo, só
// com pessoas inventadas. Jornadas da maquete: MES-1 a MES-4, CHE-4 a CHE-7 e
// SUB-1, mais a chave desligada, o conflito, a rede que cai, o teclado, os
// dois temas e o celular. Correção CHAMADOS-COR-1A01: chefia adiada para depois
// da substituição, bloqueio depois da indicação, gravação repetida depois de
// outra mudança e a observação com muitas linhas. Correção CHAMADOS-COR-1A02:
// troca de quem substitui com o afastamento em pé e a observação que muda
// durante a leitura. Correção CHAMADOS-COR-1A03: afastamento que atravessa duas
// nomeações da mesma pessoa e troca confirmada depois que a substituição começou.
// Correção CHAMADOS-COR-1A04: a cobertura muda em outra sessão com a janela aberta.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {PERMITIDOS,RECUSA,semear} from '../../tests/banco/apoio/observacao.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,conferirCarga,idEstavel} from './importacao.mjs';
const PRINTS=process.env.GRADIP_CARGOS_SCREENSHOT_DIR;
const EDITA={'gerenciador-trancamento':2,'gerenciador-trancamento-parcial':2,'gerenciador-exclusao':2,'gerenciador-habilitacoes':2,'gerenciador-intercambio':2,diplomas:2};
const PESSOAS={ana:['Ana Fictícia','chefia.ensaio@usp.br','GRADIP'],bruno:['Bruno Fictício','substituta.ensaio@usp.br','GRADIP'],carla:['Carla Fictícia','servidora.ensaio@usp.br','GRADIP'],elisa:['Elisa Fictícia','contabil.ensaio@usp.br','CTBF'],fabio:['Fábio Fictício','secretaria.ensaio@usp.br','CTBF']};
const id=k=>idEstavel('cargos-'+k);
const dia=(n,base)=>new Date(Date.parse(base)+n*86400000).toISOString();
const br=iso=>new Date(iso).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
const iso=i=>new Date(i).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const meiaNoite=i=>new Date(iso(i)+'T00:00:00-03:00').toISOString();

// O relógio do banco e o do Worker andam juntos, pelo teste.
async function preparar(db,agora){
 const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});
 await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));conferirCarga(plano,await z.retrato());await z.run(sqlFecho(plano));
 const r=(sql,...v)=>db.prepare(sql).bind(...v).run(),INI='2026-12-01T00:00:00.000Z';
 await r("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'CTBF','Contabilidade fictícia','IPUSP','ADMINISTRATIVO',?2,?2)",id('CTBF'),INI);
 const setor={GRADIP:(await db.prepare("SELECT id FROM ins_unidades WHERE sigla='GRADIP'").first()).id,CTBF:id('CTBF')};
 for(const [k,[nome,email,s]] of Object.entries(PESSOAS)){
  await r("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,?2,?3,'EQUIPE',?4,?4)",id(k),nome,nome.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),INI);
  await r("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'INSTITUCIONAL',1,'EQUIPE',?3)",email,id(k),INI);
  await r("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'EQUIPE',?4)",id('v'+k),id(k),setor[s],INI);
  await r("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,dominio_hospedado,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,'usp.br',?4,'MANUAL',?5,?5)",id('i'+k),'cargos-'+k,email,id(k),INI);
 }
 await db.batch(["CREATE TABLE teste_relogio (agora TEXT NOT NULL)","CREATE TRIGGER teste_relogio_na_marca AFTER INSERT ON sis_execucoes_em_curso WHEN EXISTS (SELECT 1 FROM teste_relogio) BEGIN UPDATE sis_execucoes_em_curso SET iniciada_em = (SELECT agora FROM teste_relogio) WHERE execucao_id = NEW.execucao_id; END"].map(x=>db.prepare(x)));
 await r('INSERT INTO teste_relogio VALUES(?1)',agora);
 return setor;
}

test('Cargos e Serviços e destinos: chave desligada, jornadas da administração, da chefia e de quem substitui',{timeout:600000},async t=>{
 let relogio=new Date(Date.parse(new Date().toISOString().slice(0,10)+'T14:00:00.000Z')).toISOString();
 const inicio=relogio,agora=()=>relogio,f=await fixtureGoogle({agora}),equipe='http://localhost:4603',desligada='http://localhost:4605';
 const comum={saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,dadosReais:true,agora};
 let setor;const c=await iniciarLocal({...comum,portaAluno:4602,portaEquipe:4603,variaveis:{CHAMADOS_1A:'observacao'},prepararBanco:async db=>{setor=await preparar(db,relogio);}});t.after(()=>c.fechar());
 // O mesmo banco com a chave ausente: é a volta à chave desligada.
 const d=await iniciarLocal({...comum,portaAluno:4604,portaEquipe:4605,variaveis:{BANCO:c.db},prepararBanco:async()=>{}});t.after(()=>d.fechar());
 const andar=async quando=>{relogio=quando;await c.db.prepare('UPDATE teste_relogio SET agora=?1').bind(quando).run();};
 const {chromium}=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'))('playwright'),b=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>b.close());
 const erros=[];
 const entrar=async(quem,base=equipe,rota='central-notificacoes')=>{
  const conta=quem==='mestre'?{sub:'sujeito-local-ficticio',email:cadastroFicticio.email}:{sub:'cargos-'+quem,email:PESSOAS[quem][1]};
  const ctx=await b.newContext({viewport:{width:1366,height:768},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});await instalarGoogleLocal(ctx,await f.token({...conta,aud:cadastroFicticio.google_client_id}));
  await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  const p=await ctx.newPage();p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(quem+': '+e.message));p.ate=[];p.on('request',r=>{const m=r.url().match(/\/api\/operacoes\/(ATE\..+)$/);if(m)p.ate.push([m[1],JSON.parse(r.postData())]);});
  p.on('dialog',x=>{p.dialogo=x.message();void (p.recusar?x.dismiss():x.accept());});
  await p.goto(`${base}/#/servidor/${rota}`);await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).first().click();await p.locator('.sidebar .nav-item:not([data-acesso-oculto])').first().waitFor({state:'attached'});return p;
 };
 const api=(p,codigo,dados)=>p.evaluate(async([codigo,dados])=>{const r=await fetch('/api/operacoes/'+codigo,{method:'POST',credentials:'include',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({execucao_id:crypto.randomUUID(),dados})});return {status:r.status,...await r.json()};},[codigo,dados]);
 const menu=p=>p.locator('.sidebar .nav-item:not([data-acesso-oculto])').evaluateAll(l=>l.map(a=>a.querySelector('span:nth-of-type(2)').textContent));
 const ok=async(p,texto)=>{await p.locator('[data-ate-ok]').filter({hasText:texto}).waitFor();assert.equal(await p.locator('.ficha-modal').count(),0,'a janela fecha');};
 const aba=(p,nome)=>p.getByRole('tab',{name:nome,exact:true}).click();
 const janela=p=>p.locator('.ficha-modal-caixa');
 const axe=readFileSync(createRequire(join(process.env.GRADIP_UI_FERRAMENTAS??RAIZ,'package.json')).resolve('axe-core/axe.min.js'),'utf8');
 // Dois temas, computador e celular: sem rolagem lateral e sem falha de acessibilidade.
 const olhar=async(p,nome)=>{for(const width of [1366,390])for(const tema of ['light','dark']){
  await p.setViewportSize({width,height:768});await p.evaluate(v=>globalThis.GradipTheme.setPreference(v),tema);await p.mouse.move(0,0);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
  assert.deepEqual(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1?[]:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('[class*=visually-hidden],thead')).slice(0,5).map(e=>e.tagName+'.'+e.className)),[],`${nome} ${width} rola para o lado`);
  if(PRINTS){mkdirSync(PRINTS,{recursive:true});await p.screenshot({path:join(PRINTS,`${nome}-${width}-${tema}.png`),fullPage:!(await janela(p).count())});}
  await p.evaluate(axe);assert.deepEqual(await p.evaluate(async()=>(await axe.run(document,{exclude:[['[data-account-host]']],runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target+' '+n.failureSummary)}))),[],`${nome} ${width} ${tema}`);
 }await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>globalThis.GradipTheme.setPreference('light'));};

 // ---- Chave desligada: o portal é o de hoje ----
 const m0=await entrar('mestre',desligada),MENU_DE_HOJE=await menu(m0);
 assert.ok(MENU_DE_HOJE.includes('Setores')&&!MENU_DE_HOJE.some(x=>['Cargos','Serviços e destinos'].includes(x)),MENU_DE_HOJE.join());
 for(const tela of ['cargos','servicos-destinos']){await m0.goto(`${desligada}/#/servidor/${tela}`);await m0.waitForURL(u=>u.hash==='#/servidor/central-notificacoes');assert.equal(await m0.locator('[data-cargos-host],[data-servicos-destinos-host]').count(),0);}
 assert.deepEqual(m0.ate,[],'nenhuma operação ATE é chamada');
 const fechada=await api(m0,'ATE.CARGOS.MEUS',{});assert.equal(fechada.status,404);

 // ---- Administração (MES) ----
 const m=await entrar('mestre');await m.locator('.sidebar a[href="#/servidor/cargos"]').waitFor({state:'attached'});
 assert.deepEqual((await menu(m)).filter(x=>!['Cargos','Serviços e destinos'].includes(x)),MENU_DE_HOJE,'o resto do menu não muda');
 for(const [k,regras] of [['GRADIP',EDITA],['CTBF',{'painel-financeiro':2}]]){const x=await api(m,'ACE.PORTAL.CONFIGURAR',{id:setor[k],tipo:'SETOR',regras,versao:0,config_nova_id:id('regra'+k)});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));}
 {const x=await api(m,'ACE.PORTAL.CONFIGURAR',{id:id('carla'),tipo:'PESSOA',regras:{'gerenciador-intercambio':0},versao:0,config_nova_id:id('regracarla')});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));}
 await m.goto(equipe+'/#/servidor/cargos');await m.getByRole('heading',{level:1,name:'Cargos'}).waitFor();
 const linhaSetor=s=>m.locator(`tr[data-setor="${s}"]`);await linhaSetor('GRADIP').waitFor();
 assert.match(await linhaSetor('GRADIP').innerText(),/Sem chefia/);assert.match(await m.locator('.ate-etapa').innerText(),/Já vale:[\s\S]*Em observação:[\s\S]*Ninguém ganha nem perde acesso[\s\S]*Só na próxima etapa:/);
 await olhar(m,'cargos-1-vazio');
 // MES-1: definir a chefia. O efeito aparece antes de salvar.
 await linhaSetor('GRADIP').getByRole('button',{name:'Definir chefia de GRADIP'}).click();await janela(m).waitFor();
 assert.deepEqual(await janela(m).locator('select[name=pessoa] option').allTextContents(),['Escolha a pessoa','Ana Fictícia','Bruno Fictício','Carla Fictícia','Pessoa Administradora Fictícia'],'só quem tem vínculo no setor');
 await janela(m).getByRole('button',{name:'Definir chefia',exact:true}).click();assert.equal(m.ate.filter(x=>x[0]==='ATE.CHEFIA.GRAVAR').length,0,'sem pessoa não envia');
 await janela(m).getByLabel('Pessoa',{exact:true}).selectOption({label:'Ana Fictícia'});await janela(m).getByLabel('Nome do cargo').fill('Chefia do serviço fictício');
 assert.match(await janela(m).locator('.ate-efeito').innerText(),/Ana Fictícia fica na chefia de GRADIP, a partir de \d\d\/\d\d\/\d{4}, sem data para terminar\.[\s\S]*O acesso aos pedidos não muda para ninguém\./);
 await olhar(m,'cargos-2-definir-chefia');
 // A resposta se perde depois de gravar: a mesma escolha é repetida sem duplicar.
 await m.route('**/api/operacoes/ATE.CHEFIA.GRAVAR',async r=>{await r.fetch();await r.abort();},{times:1});
 await janela(m).getByRole('button',{name:'Definir chefia',exact:true}).click();await janela(m).locator('[data-ate-erro]').filter({hasText:'Suas escolhas continuam aqui'}).waitFor();
 assert.equal(await janela(m).getByLabel('Pessoa',{exact:true}).inputValue(),id('ana'),'a escolha continua');
 await janela(m).getByRole('button',{name:'Definir chefia',exact:true}).click();await ok(m,'Chefia definida.');
 const tentativas=m.ate.filter(x=>x[0]==='ATE.CHEFIA.GRAVAR').map(x=>x[1]);assert.equal(tentativas.length,2);assert.deepEqual(tentativas[0],tentativas[1],'mesmo pedido, mesmo execucao_id');
 assert.equal((await c.db.prepare('SELECT count(*) AS n FROM ate_chefias').first()).n,1);assert.equal((await c.db.prepare('SELECT count(*) AS n FROM ate_historico').first()).n,1);
 // Persiste depois de recarregar.
 await m.reload();await m.locator('tr[data-chefia]').waitFor();assert.match(await m.locator('tr[data-chefia]').innerText(),/Ana Fictícia[\s\S]*Chefia do serviço fictício[\s\S]*Em vigor/);
 // Trava entre a Graduação e a Contabilidade: o serviço da 2ª via fica com cada lado.
 await aba(m,'Setor de cada serviço');const servico=n=>m.locator('tr').filter({has:m.getByRole('rowheader',{name:n,exact:true})});
 const nomes=await m.locator('tr[data-servico-linha] th').allInnerTexts();assert.equal(nomes.length,11);
 const financeiro=(await c.db.prepare("SELECT nome FROM ate_servicos WHERE lado='CONTABILIDADE'").first()).nome,graduacao=(await c.db.prepare("SELECT nome FROM ate_servicos WHERE lado='GRADUACAO'").first()).nome;
 await servico(financeiro).locator('select').selectOption({label:'CTBF · Contabilidade fictícia'});assert.match(await servico(financeiro).innerText(),/Gravado agora:/);
 await servico(financeiro).getByRole('button').click();await ok(m,'agora é do setor CTBF');
 await servico(graduacao).locator('select').selectOption({label:'CTBF · Contabilidade fictícia'});await servico(graduacao).getByRole('button').click();
 await m.locator('[data-ate-erro]').filter({hasText:'Um setor não pode cuidar das duas etapas da 2ª via do BUSP'}).waitFor();assert.equal(await servico(graduacao).locator('select').inputValue(),setor.CTBF,'a escolha recusada continua na tela');
 await olhar(m,'cargos-3-servicos');
 // Sair com mudança pendente pergunta antes; recusar mantém a tela.
 m.recusar=true;await aba(m,'Pareceristas');assert.match(m.dialogo,/não foram salvas/);assert.equal(await m.getByRole('tab',{selected:true}).innerText(),'Setor de cada serviço');m.recusar=false;await aba(m,'Pareceristas');
 // MES-3: parecerista titular e substituta; só cadastro.
 await m.getByText('Nenhum parecerista cadastrado.').waitFor();
 const cadastrar=async(pessoa,condicao,titular)=>{await m.getByRole('button',{name:'Cadastrar parecerista'}).click();const j=janela(m);await j.getByLabel('Pessoa',{exact:true}).selectOption({label:pessoa});if(condicao){await j.getByLabel('Condição').selectOption({label:condicao});await j.getByLabel('Substitui quem').selectOption({label:titular});}await j.getByLabel('Último dia',{exact:true}).fill(iso(dia(300,relogio)));await j.getByRole('button',{name:'Cadastrar',exact:true}).click();await ok(m,'Parecerista no cadastro.');};
 await cadastrar('Elisa Fictícia');await cadastrar('Carla Fictícia','Substituição de uma pessoa titular','Elisa Fictícia');
 assert.match(await m.locator('tr[data-parecerista]').filter({hasText:'de Elisa'}).innerText(),/Carla Fictícia[\s\S]*Substituição/);await m.getByText('só a equipe responde a quem pediu').waitFor();await olhar(m,'cargos-4-pareceristas');
 // Autorização pontual, com fim.
 await aba(m,'Autorizações');await m.getByRole('button',{name:'Dar autorização'}).click();await janela(m).getByLabel('Pessoa',{exact:true}).selectOption({label:'Carla Fictícia'});await janela(m).getByRole('button',{name:'Dar autorização'}).click();await ok(m,'Autorização registrada.');
 await m.getByRole('button',{name:'Encerrar a autorização de Carla Fictícia'}).click();await janela(m).getByRole('button',{name:'Encerrar agora'}).click();await ok(m,'Autorização encerrada.');await m.getByText('Ninguém tem esta autorização.').waitFor();

 // ---- Teclado: abas por seta, janela com foco preso, Esc e volta do foco ----
 await m.getByRole('tab',{name:'Autorizações'}).focus();await m.keyboard.press('Home');assert.equal(await m.getByRole('tab',{selected:true}).innerText(),'Chefias');assert.equal(await m.evaluate(()=>document.activeElement.textContent),'Chefias');
 const mudar=m.getByRole('button',{name:'Mudar a chefia de GRADIP'});await mudar.focus();await m.keyboard.press('Enter');await janela(m).waitFor();
 assert.equal(await m.evaluate(()=>Boolean(document.activeElement.closest('.ficha-modal-caixa'))),true);for(let i=0;i<14;i++){await m.keyboard.press('Tab');assert.equal(await m.evaluate(()=>Boolean(document.activeElement.closest('.ficha-modal-caixa'))),true,'o foco não sai da janela');}
 await m.keyboard.press('Escape');assert.equal(await janela(m).count(),0);assert.equal(await m.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Mudar a chefia de GRADIP','o foco volta ao botão');

 // ---- Conflito entre duas janelas da administração ----
 const m2=await entrar('mestre',equipe,'cargos');await m2.locator('tr[data-chefia]').waitFor();
 await mudar.click();await janela(m).getByLabel('Nome do cargo').fill('Nome da primeira janela');
 await m2.getByRole('button',{name:'Mudar a chefia de GRADIP'}).click();await janela(m2).getByLabel('Nome do cargo').fill('Nome da segunda janela');await janela(m2).getByRole('button',{name:'Salvar mudança'}).click();await ok(m2,'Mudança salva.');
 await janela(m).getByRole('button',{name:'Salvar mudança'}).click();await janela(m).locator('[data-ate-erro]').filter({hasText:'Outra pessoa mudou esta configuração'}).waitFor();
 assert.equal(await janela(m).getByLabel('Nome do cargo').inputValue(),'Nome da primeira janela','a edição não se perde');assert.match(await m.locator('tr[data-chefia]').innerText(),/Nome da segunda janela/,'a lista mostra o que está gravado');
 await janela(m).getByRole('button',{name:'Salvar mudança'}).click();await ok(m,'Mudança salva.');assert.match(await m.locator('tr[data-chefia]').innerText(),/Nome da primeira janela/);await m2.context().close();

 // ---- A etapa financeira do BUSP fica com todo o setor, sem chefia (DIS-R11) ----
 assert.match(await linhaSetor('CTBF').innerText(),/Sem chefia[\s\S]*A próxima etapa exige chefia aqui\./);
 await m.goto(equipe+'/#/servidor/servicos-destinos');await m.locator('#ate-unidade').selectOption({label:'CTBF · Contabilidade fictícia'});await m.getByText('Este setor está sem chefia').waitFor();
 assert.match(await servico(financeiro).innerText(),/Sem responsável[\s\S]*A chefia escolhe quem atende/);await servico(financeiro).locator('select').selectOption({label:'Qualquer pessoa do setor'});
 assert.match(await m.locator('.ate-efeito').innerText(),/de "A chefia distribui" para "Qualquer pessoa do setor"\./);await m.getByRole('button',{name:'Salvar distribuição'}).click();await ok(m,'Distribuição salva.');
 // A permissão dada ao setor mostra o menu, mas não abre as operações do BUSP às pessoas: a tela avisa e a permissão pessoal resolve.
 assert.match(await servico(financeiro).innerText(),/Sem responsável[\s\S]*Ninguém do setor tem a permissão de alterar este serviço\./);await olhar(m,'destinos-8-setor-sem-permissao');
 {const x=await api(m,'ACE.PORTAL.CONFIGURAR',{id:id('fabio'),tipo:'PESSOA',regras:{'painel-financeiro':2},versao:0,config_nova_id:id('regrafabio')});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));}
 await m.reload();await m.locator('#ate-unidade').selectOption({label:'CTBF · Contabilidade fictícia'});await servico(financeiro).getByText('Todo o setor').waitFor();
 assert.match(await servico(financeiro).innerText(),/Todo o setor[\s\S]*Qualquer pessoa do setor com a permissão de alterar pode atender\./);assert.equal(await m.getByText('Este setor está sem chefia').count(),0,'o setor inteiro atende: não falta chefia');await olhar(m,'destinos-9-todo-o-setor');
 await m.goto(equipe+'/#/servidor/cargos');await linhaSetor('CTBF').waitFor();assert.match(await linhaSetor('CTBF').innerText(),/Sem chefia[\s\S]*Os pedidos não dependem de chefia\./);await olhar(m,'cargos-8-setor-sem-chefia');

 // ---- Adiar a chefia não deixa a substituição para trás (COR-1A01, achado 01) ----
 await m.getByRole('button',{name:'Definir chefia de CTBF'}).click();await janela(m).getByLabel('Pessoa',{exact:true}).selectOption({label:'Elisa Fictícia'});await janela(m).getByLabel('Começa em').fill(iso(dia(5,relogio)));await janela(m).getByRole('button',{name:'Definir chefia',exact:true}).click();await ok(m,'Chefia definida.');
 const chefiaElisa=async()=>c.db.prepare('SELECT id,versao,inicio_em FROM ate_chefias WHERE pessoa_id=?1').bind(id('elisa')).first(),original=await chefiaElisa();
 {const x=await api(m,'ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:id('subfabio'),versao:0,unidade_id:setor.CTBF,titular_chefia_id:original.id,pessoa_id:id('fabio'),inicio:meiaNoite(dia(6,relogio)),fim:meiaNoite(dia(9,relogio))});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));}
 await m.reload();await m.getByRole('button',{name:'Mudar a chefia de CTBF'}).click();await janela(m).getByLabel('Começa em').fill(iso(dia(7,relogio)));
 assert.match(await janela(m).locator('.ate-efeito').innerText(),new RegExp(`Deste jeito não dá para salvar: a substituição de Fábio Fictício começa em ${br(dia(6,relogio))}`));
 await janela(m).getByRole('button',{name:'Salvar mudança'}).click();await janela(m).locator('[data-ate-erro]').filter({hasText:'Há substituição marcada para antes do novo início da chefia.'}).waitFor();assert.deepEqual(await chefiaElisa(),original,'nada mudou');
 assert.equal(await janela(m).getByLabel('Começa em').inputValue(),iso(dia(7,relogio)),'a escolha continua na tela');await olhar(m,'cargos-6-adiamento-recusado');
 await janela(m).getByLabel('Começa em').fill(iso(dia(6,relogio)));assert.match(await janela(m).locator('.ate-efeito').innerText(),/Elisa Fictícia continua na chefia de CTBF/);await janela(m).getByRole('button',{name:'Salvar mudança'}).click();await ok(m,'Mudança salva.');assert.equal((await chefiaElisa()).inicio_em,meiaNoite(dia(6,relogio)));

 // ---- Chefia (CHE) ----
 const a=await entrar('ana',equipe,'servicos-destinos');await a.getByRole('heading',{level:2,name:'GRADIP · Serviço fictício'}).waitFor();
 assert.ok((await menu(a)).includes('Serviços e destinos'));assert.equal((await menu(a)).includes('Cargos'),false);
 await a.goto(equipe+'/#/servidor/cargos');await a.getByText('Esta tela é só da administração do portal.').waitFor();await a.goto(equipe+'/#/servidor/servicos-destinos');
 const linha=n=>a.locator('tr').filter({has:a.getByRole('rowheader',{name:n,exact:true})}),TT=(await c.db.prepare("SELECT nome FROM ate_servicos WHERE codigo='TRT'").first()).nome,MIX=(await c.db.prepare("SELECT nome FROM ate_servicos WHERE codigo='MIX_INC'").first()).nome;
 await linha(TT).waitFor();assert.equal(await linha(TT).locator('select').evaluate(x=>x.selectedOptions[0].textContent),'A chefia distribui');assert.match(await linha(TT).innerText(),/Sem responsável[\s\S]*A chefia escolhe quem atende/);
 const carlaNoMix=linha(MIX).locator('option').filter({hasText:'Carla Fictícia'});assert.equal(await carlaNoMix.textContent(),'Carla Fictícia · Pessoa sem acesso');assert.equal(await carlaNoMix.isDisabled(),true);
 await olhar(a,'destinos-1-inicial');
 // CHE-6: escolher destinos; a tela diz o efeito antes de salvar.
 await linha(TT).locator('select').selectOption({label:'Carla Fictícia'});
 assert.match(await a.locator('.ate-efeito').innerText(),new RegExp(`${TT}: de "A chefia distribui" para "Carla Fictícia"\\.[\\s\\S]*Vale para os pedidos novos\\. Os que já chegaram não mudam de mão\\.`));
 await olhar(a,'destinos-2-mudanca');await a.getByRole('button',{name:'Salvar distribuição'}).click();await ok(a,'Distribuição salva.');assert.match(await linha(TT).innerText(),/Carla Fictícia/);
 await a.reload();await linha(TT).waitFor();assert.equal(await linha(TT).locator('select').inputValue(),id('carla'),'continua depois de recarregar');
 // CHE-7: prazo do setor e prazo próprio; valor inválido não sai da tela.
 await aba(a,'Prazos');const geral=a.getByLabel('Prazo do setor, em dias úteis');assert.equal(await geral.inputValue(),'10');
 const DIP=(await c.db.prepare("SELECT nome FROM ate_servicos WHERE codigo='DIP'").first())?.nome;if(DIP)assert.match(await linha(DIP).locator('select').evaluate(x=>x.selectedOptions[0].textContent),/calendário/);
 await geral.fill('0');await a.getByRole('button',{name:'Salvar prazo do setor'}).click();assert.equal(a.ate.filter(x=>x[0]==='ATE.PARAMETRO.GRAVAR').length,0,'fora do limite não envia');
 await geral.fill('');await geral.pressSequentially('12');assert.equal(await geral.inputValue(),'12');assert.match(await a.locator('.ate-efeito').first().innerText(),/de 10 para 12 dias úteis/);await a.getByRole('button',{name:'Salvar prazo do setor'}).click();await ok(a,'Prazo do setor salvo.');
 await linha(TT).locator('select').selectOption({label:'Próprio'});await a.getByLabel(`Dias úteis de ${TT}`).pressSequentially('5');await a.getByRole('button',{name:'Salvar prazos dos serviços'}).click();await ok(a,'Prazos salvos.');
 await a.reload();await aba(a,'Prazos');assert.equal(await geral.inputValue(),'12');assert.equal(await a.getByLabel(`Dias úteis de ${TT}`).inputValue(),'5');await olhar(a,'destinos-3-prazos');
 // CHE-4: afastamento com cobertura; o destino previsto passa para quem cobre.
 await aba(a,'Afastamentos');await a.getByText('Nenhum afastamento em vigor ou programado.').waitFor();await a.getByRole('button',{name:'Registrar afastamento'}).click();
 assert.equal(await janela(a).getByText(/motivo/i).count(),0,'não pergunta o motivo');
 await janela(a).getByLabel('Quem se afasta').selectOption({label:'Carla Fictícia'});await janela(a).getByLabel('Último dia fora').fill(iso(dia(2,relogio)));await janela(a).getByLabel('Quem cobre (opcional)').selectOption({label:'Bruno Fictício'});
 assert.match(await janela(a).locator('.ate-efeito').innerText(),/iriam para Bruno Fictício[\s\S]*Os pedidos que já estão com ela continuam com ela/);await olhar(a,'destinos-4-afastamento');
 await janela(a).getByRole('button',{name:'Registrar',exact:true}).click();await ok(a,'Afastamento registrado.');await aba(a,'Distribuição');assert.match(await linha(TT).innerText(),/Bruno Fictício[\s\S]*Cobre Carla Fictícia até/);
 // A própria chefia só se afasta com substituição.
 await aba(a,'Afastamentos');await a.getByRole('button',{name:'Registrar afastamento'}).click();await janela(a).getByLabel('Quem se afasta').selectOption({label:'Ana Fictícia'});await janela(a).getByLabel('Último dia fora').fill(iso(dia(5,relogio)));
 await janela(a).getByRole('button',{name:'Registrar',exact:true}).click();assert.equal(a.ate.filter(x=>x[0]==='ATE.AFASTAMENTO.GRAVAR').length,1,'sem substituição não envia');await a.keyboard.press('Escape');assert.match(a.dialogo,/Descartar/);
 // CHE-5: substituição de amanhã até daqui a três dias.
 await aba(a,'Substituição da chefia');await a.getByRole('button',{name:'Indicar substituição'}).click();
 await janela(a).getByLabel('Quem substitui').selectOption({label:'Bruno Fictício'});await janela(a).getByLabel('Começa em').fill(iso(dia(1,relogio)));await janela(a).getByLabel('Último dia').fill(iso(dia(3,relogio)));
 assert.match(await janela(a).locator('.ate-efeito').innerText(),/Bruno Fictício passa a configurar[\s\S]*Termina sozinho/);await janela(a).getByRole('button',{name:'Indicar',exact:true}).click();await ok(a,'Substituição indicada.');assert.match(await a.locator('tr[data-substituicao]').innerText(),/Bruno Fictício[\s\S]*Programada/);await olhar(a,'destinos-5-substituicao');
 await aba(a,'Histórico');assert.match(await a.locator('.ate-painel').innerText(),/Registrou a substituição de Bruno Fictício[\s\S]*Registrou o afastamento de Carla Fictícia[\s\S]*com cobertura de Bruno Fictício[\s\S]*Prazo do setor: de 10 para 12 dias úteis/);

 // ---- Quem substitui (SUB-1) ----
 // Em outro dia a sessão já terminou: cada volta é um login novo.
 let s=await entrar('bruno',equipe,'servicos-destinos');
 await s.getByText(`De ${br(dia(1,relogio))} a ${br(dia(3,relogio))} você substitui a chefia de GRADIP`).waitFor();assert.equal(await s.getByRole('tab').count(),0,'antes do primeiro dia não abre o painel');
 {const x=await api(s,'ATE.CONFIG.CONSULTAR',{unidade_id:setor.GRADIP});assert.equal(x.motivo,'SEM_CARGO_NO_SETOR');}
 await andar(dia(1,inicio));s=await entrar('bruno',equipe,'servicos-destinos');await s.getByText('Você está substituindo a chefia deste setor').waitFor();await olhar(s,'substituta-1-no-periodo');
 await aba(s,'Substituição da chefia');await s.getByText('Só a chefia ou a administração do portal indica').waitFor();assert.equal(await s.getByRole('button',{name:/Indicar substituição|Mudar a substituição|Encerrar a substituição/}).count(),0);
 {const x=await api(s,'ATE.CHEFIA.SUBSTITUIR',{acao:'ENCERRAR',id:(await c.db.prepare("SELECT id FROM ate_chefias WHERE papel='SUBSTITUTA' AND pessoa_id=?1").bind(id('bruno')).first()).id,versao:1,unidade_id:setor.GRADIP});assert.equal(x.resposta,'NEGADO');}
 await aba(s,'Prazos');await s.getByLabel('Prazo do setor, em dias úteis').fill('15');await s.getByRole('button',{name:'Salvar prazo do setor'}).click();await ok(s,'Prazo do setor salvo.');

 // ---- Repetir depois de outra mudança: recibo da primeira, tela com o que vale (COR-1A01, achado 03) ----
 const a1=await entrar('ana',equipe,'servicos-destinos'),m1=await entrar('mestre',equipe,'cargos'),prazoDe=p=>p.getByLabel('Prazo do setor, em dias úteis');await aba(a1,'Prazos');await prazoDe(a1).fill('20');
 await a1.route('**/api/operacoes/ATE.PARAMETRO.GRAVAR',async r=>{await r.fetch();await r.abort();},{times:1});await a1.getByRole('button',{name:'Salvar prazo do setor'}).click();await a1.locator('[data-ate-erro]').filter({hasText:'se a primeira tentativa tiver sido gravada, nada se repete'}).waitFor();
 const versaoDoPrazo=async()=>(await c.db.prepare("SELECT versao,valor FROM ate_parametros WHERE parametro_codigo='PRAZO_SETOR' AND fim_em IS NULL").first()),gravada=await versaoDoPrazo();assert.equal(gravada.valor,20);
 {const x=await api(m1,'ATE.PARAMETRO.GRAVAR',{unidade_id:setor.GRADIP,itens:[{id:id('prazo25'),parametro:'PRAZO_SETOR',versao:gravada.versao,valor:25}]});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));}
 const repetida=a1.waitForResponse(r=>r.url().endsWith('/ATE.PARAMETRO.GRAVAR'));await a1.getByRole('button',{name:'Salvar prazo do setor'}).click();
 {const x=await (await repetida).json();assert.deepEqual([x.resposta,x.resultado],['REPETICAO',{unidade_id:setor.GRADIP,itens:[{parametro:'PRAZO_SETOR',versao:gravada.versao}]}],'o recibo é o da primeira vez');}
 await ok(a1,'A primeira tentativa já tinha entrado, então nada foi repetido. Depois dela houve outra mudança, e a tela mostra a mais nova.');assert.equal(await prazoDe(a1).inputValue(),'25');assert.deepEqual(await versaoDoPrazo(),{versao:gravada.versao+1,valor:25});await olhar(a1,'destinos-6-repeticao');

 // ---- Bloqueio depois da indicação (COR-1A01, achado 02) ----
 const bloqueio=async(regras,versao)=>{const x=await api(m1,'ACE.PORTAL.CONFIGURAR',{id:id('bruno'),tipo:'PESSOA',regras,versao,config_nova_id:id('regrabruno')});assert.equal(x.resposta,'SUCESSO',JSON.stringify(x));};
 await bloqueio({'gerenciador-trancamento':0},0);
 // A tela que já estava aberta não grava: a sessão terminou com a mudança de permissão.
 await prazoDe(s).fill('30');await s.getByRole('button',{name:'Salvar prazo do setor'}).click();await s.getByText('Sua sessão terminou.').first().waitFor();
 // Com login novo, falta o exercício do cargo, e a pessoa lê o motivo.
 s=await entrar('bruno',equipe,'servicos-destinos');await s.getByText('Sua substituição em GRADIP · Serviço fictício está sem efeito: há um bloqueio seu em um serviço do setor.').waitFor();assert.equal(await s.getByRole('tab').count(),0,'o painel não abre');await olhar(s,'substituta-2-bloqueada');
 for(const [codigo,dados] of [['ATE.CONFIG.CONSULTAR',{unidade_id:setor.GRADIP}],['ATE.PARAMETRO.GRAVAR',{unidade_id:setor.GRADIP,itens:[{id:id('prazo30'),parametro:'PRAZO_SETOR',versao:gravada.versao+1,valor:30}]}]])assert.equal((await api(s,codigo,dados)).motivo,'SEM_CARGO_NO_SETOR',codigo);
 assert.equal((await versaoDoPrazo()).valor,25);
 // A chefia e a administração veem a cobertura a ajustar, sem o nome do serviço bloqueado.
 await a1.reload();await a1.getByText('A substituição da chefia por Bruno Fictício está sem efeito.').waitFor();await aba(a1,'Substituição da chefia');const daCobertura=await a1.locator('tr[data-substituicao]').innerText();assert.match(daCobertura,/Bruno Fictício[\s\S]*Tem bloqueio em um serviço do setor\.[\s\S]*Sem efeito/);assert.equal(daCobertura.includes(TT),false);await olhar(a1,'destinos-7-cobertura-sem-efeito');
 await m1.reload();await m1.locator('tr[data-chefia]').filter({hasText:'Bruno Fictício'}).filter({hasText:'Tem bloqueio em um serviço do setor.'}).waitFor();
 // Sem o bloqueio, a mesma indicação volta a valer.
 await bloqueio({},1);s=await entrar('bruno',equipe,'servicos-destinos');await s.getByText('Você está substituindo a chefia deste setor').waitFor();
 await andar(dia(4,inicio));s=await entrar('bruno',equipe,'servicos-destinos');await s.getByText('A sua substituição em GRADIP').waitFor();assert.equal(await s.getByRole('tab').count(),0,'terminou sozinha');

 // ---- Sem cargo ----
 const k=await entrar('carla');await k.waitForFunction(()=>!document.querySelector('.sidebar a[href="#/servidor/servicos-destinos"]'));assert.equal((await menu(k)).some(x=>['Cargos','Serviços e destinos'].includes(x)),false);await k.goto(equipe+'/#/servidor/servicos-destinos');await k.getByText('Esta tela é da chefia de cada setor e de quem a substitui.').waitFor();

 // ---- Observação: atendimentos de verdade contam, sem mudar a resposta ----
 const antes=await api(k,'TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0,termo:''});assert.equal(antes.resposta,'SUCESSO',JSON.stringify(antes));
 const m4=await entrar('mestre',equipe,'cargos');await aba(m4,'Observação');await m4.locator('tr[data-decisao-linha]').first().waitFor();
 const listar=m4.locator('tr').filter({hasText:'TRT.PEDIDOS.LISTAR'}).filter({hasText:'Servidor(a)'});assert.match(await listar.first().innerText(),/Veria só a própria fila[\s\S]*Esperado/);assert.equal((await m4.locator('.ate-painel').innerText()).includes('Carla'),false,'sem nome de quem atendeu');await olhar(m4,'cargos-5-observacao');
 // Muitas linhas (COR-1A01, achado 04): 500 grupos permitidos, com duas ocorrências cada, e uma recusa de três dias atrás.
 const limpar=()=>c.db.prepare('DELETE FROM ate_observacoes').run(),hoje={dia:iso(relogio),instante:relogio};await limpar();await semear(c.db,PERMITIDOS.slice(0,500).map(l=>({...l,quantidade:2})),hoje);await semear(c.db,[RECUSA],{dia:iso(dia(-3,relogio)),instante:dia(-3,relogio)});
 const totais=()=>m4.locator('.ate-totais li').evaluateAll(l=>Object.fromEntries(l.map(x=>[x.dataset.decisao,x.querySelector('strong').textContent]))),lista=m4.locator('[data-ate-lista]'),recusas=m4.locator('tr[data-decisao-linha="RECUSARIA"]'),maisLinhas=m4.locator('#ate-obs-mais'),linhasNaTela=()=>m4.locator('tr[data-decisao-linha]').count(),MIL={RECUSARIA:'1',SEM_DADOS:'0',FILTRARIA:'0',JA_NEGADO:'0',PERMITIRIA:'1.000'};
 await m4.getByRole('button',{name:'Atualizar'}).click();await lista.filter({hasText:'1.001 ocorrências'}).waitFor();assert.deepEqual(await totais(),MIL);assert.match(await lista.innerText(),/Lista parcial: 100 de 501 linhas\. O que mudaria para alguém já está todo aqui/);
 assert.equal(await recusas.count(),1);assert.equal(await recusas.isVisible(),true,'a recusa rara aparece sem abrir nada');assert.match(await recusas.innerText(),/TRT\.PEDIDO\.CONCLUIR/);await olhar(m4,'cargos-7-observacao-parcial');
 // Só com o teclado: o grupo aberto continua aberto, o foco fica no botão e termina no fim da lista.
 await m4.locator('[data-ate-iguais] summary').focus();await m4.keyboard.press('Enter');await maisLinhas.focus();
 for(const n of [200,300,400,500]){await m4.keyboard.press('Enter');await lista.filter({hasText:`${n} de 501`}).waitFor();assert.equal(await m4.evaluate(()=>document.activeElement.id),'ate-obs-mais','o foco continua no botão');assert.equal(await m4.locator('[data-ate-iguais]').evaluate(d=>d.open),true);assert.deepEqual(await totais(),MIL);}
 // A rede cai no meio: a lista fica, e a mesma página pode ser pedida de novo.
 await m4.route('**/api/operacoes/ATE.OBSERVACAO.CONSULTAR',r=>r.abort(),{times:1});await m4.keyboard.press('Enter');await m4.getByText('O que já apareceu continua na tela.').waitFor();assert.equal(await linhasNaTela(),500);await m4.getByRole('button',{name:'Tentar de novo'}).focus();await m4.keyboard.press('Enter');
 await lista.filter({hasText:'Lista completa: 501 linhas.'}).waitFor();assert.equal(await linhasNaTela(),501);assert.equal(await m4.evaluate(()=>'ateFim' in document.activeElement.dataset),true,'o foco vai para o fim da lista');assert.deepEqual(await totais(),MIL);
 // Hoje não tem a recusa; a resposta atrasada de outro período não entra na tela.
 let soltar;const segurar=new Promise(r=>{soltar=r;});await m4.route('**/api/operacoes/ATE.OBSERVACAO.CONSULTAR',async r=>{await segurar;await r.continue();},{times:1});
 await m4.getByRole('button',{name:'30 dias'}).click();await m4.getByText('Carregando a observação…').waitFor();await m4.getByRole('button',{name:'Hoje'}).click();await lista.filter({hasText:'1.000 ocorrências'}).waitFor();const atrasada=m4.waitForResponse(r=>r.url().endsWith('/ATE.OBSERVACAO.CONSULTAR'));soltar();await atrasada;await m4.waitForTimeout(200);
 assert.deepEqual(await totais(),{...MIL,RECUSARIA:'0'});assert.equal(await m4.getByRole('button',{name:'Hoje'}).getAttribute('aria-pressed'),'true');assert.equal(await recusas.count(),0);await m4.getByText('Nada a conferir neste período').waitFor();
 // O portal em uso (COR-1A02, achado 02): uma recusa surge antes do ponto da leitura. Só com o teclado, do aviso à recusa.
 await limpar();await semear(c.db,PERMITIDOS.slice(0,101),hoje);await m4.getByRole('button',{name:'Atualizar'}).click();await lista.filter({hasText:'Lista parcial: 100 de 101 linhas.'}).waitFor();await m4.getByText('Nada a conferir neste período').waitFor();
 await semear(c.db,[RECUSA],hoje);await maisLinhas.focus();await m4.keyboard.press('Enter');const velha=m4.locator('[data-ate-desatualizada]');await velha.waitFor();
 assert.match(await velha.innerText(),/O painel recebeu novos registros durante a leitura\. No resumo, há 1 linha de "Passaria a ser recusado" que ainda não aparece na lista\. Atualize para conferir\./);assert.equal(await velha.getAttribute('role'),'alert');assert.equal(await m4.evaluate(()=>'ateDesatualizada' in document.activeElement.dataset),true,'o foco vai para o aviso');
 assert.match(await lista.innerText(),/Lista desatualizada: 101 de 102 linhas na tela\./);assert.equal(await linhasNaTela(),101);assert.equal(await recusas.count(),0);assert.equal((await totais()).RECUSARIA,'1');
 for(const promessa of ['Lista completa','Nada a conferir','Fim da lista'])assert.equal(await m4.getByText(promessa).count(),0,promessa);await olhar(m4,'cargos-9-observacao-desatualizada');
 await velha.focus();await m4.keyboard.press('Tab');assert.equal(await m4.evaluate(()=>document.activeElement.textContent),'Atualizar a lista');await m4.keyboard.press('Enter');await lista.filter({hasText:'Lista parcial: 100 de 102 linhas.'}).waitFor();
 assert.equal(await velha.count(),0);assert.equal(await recusas.isVisible(),true,'a recusa aparece de saída');assert.equal(await m4.evaluate(()=>Boolean(document.activeElement.closest('[data-cargos-host]'))),true,'o foco continua na tela');
 await maisLinhas.focus();await m4.keyboard.press('Enter');await lista.filter({hasText:'Lista completa: 102 linhas.'}).waitFor();assert.equal(await linhasNaTela(),102);await olhar(m4,'cargos-10-observacao-atualizada');
 // Período vazio e falha de leitura são telas diferentes.
 await limpar();await m4.getByRole('button',{name:'Atualizar'}).click();await m4.getByText(`Nada foi observado desde ${br(relogio)}.`).waitFor();await m4.route('**/api/operacoes/ATE.OBSERVACAO.CONSULTAR',r=>r.abort(),{times:1});await m4.getByRole('button',{name:'Atualizar'}).click();await m4.getByRole('alert').filter({hasText:'Não foi possível carregar a observação.'}).waitFor();assert.equal(await m4.getByText('Nada foi observado').count(),0);
 await aba(m4,'Histórico');assert.match(await m4.locator('.ate-painel').innerText(),/Prazo do setor: de 12 para 15 dias úteis\.[\s\S]*em substituição à chefia/);

 // ---- Trocar quem substitui com o afastamento em pé (COR-1A02, achado 01) ----
 // Preparação: Bruno substitui Ana por cinco dias, ela se afasta nos três primeiros, e só depois vem o bloqueio dele.
 const d0=relogio,regra=async(quem,regras,versao)=>{const x=await api(m4,'ACE.PORTAL.CONFIGURAR',{id:id(quem),tipo:'PESSOA',regras,versao,config_nova_id:id('regra'+quem)});assert.equal(x.resposta,'SUCESSO','PREPARAÇÃO: '+JSON.stringify(x));};
 await regra('carla',{},1);const a2=await entrar('ana',equipe,'servicos-destinos'),chefiaAna=(await c.db.prepare("SELECT id FROM ate_chefias WHERE papel='TITULAR' AND pessoa_id=?1").bind(id('ana')).first()).id;
 for(const [codigo,dados] of [['ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:id('sub-bruno-2'),versao:0,titular_chefia_id:chefiaAna,pessoa_id:id('bruno'),inicio:meiaNoite(dia(1,d0)),fim:meiaNoite(dia(6,d0))}],['ATE.AFASTAMENTO.GRAVAR',{acao:'REGISTRAR',id:id('fora-ana'),versao:0,pessoa_id:id('ana'),inicio:meiaNoite(dia(1,d0)),fim:meiaNoite(dia(4,d0)),cobertura_pessoa_id:null}]]){const x=await api(a2,codigo,{unidade_id:setor.GRADIP,...dados});assert.equal(x.resposta,'SUCESSO','PREPARAÇÃO: '+JSON.stringify(x));}
 await regra('bruno',{'gerenciador-trancamento':0},2);
 const fora=()=>c.db.prepare('SELECT inicio_em,fim_em,encerrado_em,registrado_em,registrado_por_pessoa_id AS por,versao,substituicao_id AS sub FROM ate_afastamentos WHERE id=?1').bind(id('fora-ana')).first(),gravadoAntes=await fora();
 await a2.reload();await a2.getByText('A substituição da chefia por Bruno Fictício está sem efeito. Veja o motivo em Substituição da chefia e use Trocar pessoa.').waitFor();await aba(a2,'Afastamentos');
 const foraDaAna=a2.locator('tr[data-afastamento]').filter({hasText:'Ana Fictícia'});assert.match(await foraDaAna.innerText(),/Na chefia: Bruno Fictício[\s\S]*Tem bloqueio em um serviço do setor\./);await olhar(a2,'destinos-10-afastamento-sem-cobertura');
 // Ampliar com a substituição sem efeito: a janela avisa antes, o servidor recusa e nada muda.
 await foraDaAna.getByRole('button',{name:'Mudar o afastamento de Ana Fictícia'}).click();await janela(a2).getByText('está sem efeito. O afastamento continua registrado. Para colocar outra pessoa, use Trocar pessoa.').waitFor();
 await janela(a2).getByLabel('Último dia fora').fill(iso(dia(4,d0)));await janela(a2).getByText('Deste jeito não dá para salvar.').waitFor();await janela(a2).getByRole('button',{name:'Salvar mudança'}).click();
 await janela(a2).locator('[data-ate-erro]').filter({hasText:'só se afasta com uma substituição que valha no período todo'}).waitFor();assert.deepEqual(await fora(),gravadoAntes);await olhar(a2,'destinos-11-ampliar-recusado');await a2.keyboard.press('Escape');assert.equal(await janela(a2).count(),0);
 // A troca, da linha do afastamento, só com o teclado até a janela.
 await foraDaAna.getByRole('button',{name:'Trocar pessoa da substituição de Bruno Fictício'}).focus();await a2.keyboard.press('Enter');await janela(a2).waitFor();const quemEntra=janela(a2).getByLabel('Quem passa a substituir');
 assert.deepEqual(await quemEntra.locator('option').allTextContents(),['Escolha a pessoa','Carla Fictícia','Pessoa Administradora Fictícia'],'nem a titular nem quem já está');await janela(a2).getByRole('button',{name:'Trocar pessoa',exact:true}).click();assert.equal(a2.ate.filter(x=>x[1].dados?.acao==='TROCAR').length,0,'sem pessoa não envia');
 await quemEntra.selectOption({label:'Carla Fictícia'});const [p1,p3,p5]=[1,3,5].map(n=>br(dia(n,d0)));
 assert.match(await janela(a2).innerText(),new RegExp(`Agora: Bruno Fictício, de ${p1} a ${p5}\\.`));
 assert.match(await janela(a2).locator('.ate-efeito').innerText(),new RegExp(`A substituição de Bruno Fictício nem começa\\.[\\s\\S]*Carla Fictícia substitui a chefia de ${p1} a ${p5}\\.[\\s\\S]*O afastamento de Ana Fictícia, de ${p1} a ${p3}, continua valendo, com Carla Fictícia na chefia\\.[\\s\\S]*O bloqueio de Bruno Fictício continua como está\\.`));await olhar(a2,'destinos-12-trocar-pessoa');
 // A resposta se perde depois de gravar: tentar de novo devolve o recibo, sem outra troca.
 await a2.route('**/api/operacoes/ATE.CHEFIA.SUBSTITUIR',async r=>{await r.fetch();await r.abort();},{times:1});await janela(a2).getByRole('button',{name:'Trocar pessoa',exact:true}).click();await janela(a2).locator('[data-ate-erro]').filter({hasText:'Suas escolhas continuam aqui'}).waitFor();
 await janela(a2).getByRole('button',{name:'Trocar pessoa',exact:true}).click();await ok(a2,'Pessoa trocada na substituição da chefia. A primeira tentativa já tinha entrado, então nada foi repetido.');
 // O que ficou gravado, lido no banco e na tela recarregada: o mesmo afastamento, com Carla na chefia.
 const novas=(await c.db.prepare("SELECT id,inicio_em,fim_em FROM ate_chefias WHERE papel='SUBSTITUTA' AND pessoa_id=?1").bind(id('carla')).all()).results;assert.equal(novas.length,1);assert.deepEqual([novas[0].inicio_em,novas[0].fim_em],[meiaNoite(dia(1,d0)),meiaNoite(dia(6,d0))]);assert.deepEqual(await fora(),{...gravadoAntes,versao:2,sub:novas[0].id});
 await a2.reload();await aba(a2,'Afastamentos');assert.match(await foraDaAna.innerText(),/Na chefia: Carla Fictícia/);assert.doesNotMatch(await foraDaAna.innerText(),/Bruno|bloqueio|Trocar pessoa/);assert.equal(await a2.getByText('está sem efeito').count(),0);
 await aba(a2,'Substituição da chefia');assert.equal(await a2.locator('tr[data-substituicao]').count(),1);assert.match(await a2.locator('tr[data-substituicao]').innerText(),/Carla Fictícia[\s\S]*Programada/);await olhar(a2,'destinos-13-pessoa-trocada');
 await aba(a2,'Histórico');assert.match(await a2.locator('.ate-painel').innerText(),/Mudou o afastamento de Ana Fictícia, de [\d/]+ a [\d/]+, com outra pessoa na substituição da chefia\.[\s\S]*Registrou a substituição de Carla Fictícia[\s\S]*Encerrou a substituição de Bruno Fictício/);
 // Com quem substitui valendo, ampliar passa a funcionar.
 await aba(a2,'Afastamentos');await foraDaAna.getByRole('button',{name:'Mudar o afastamento de Ana Fictícia'}).click();await janela(a2).getByLabel('Último dia fora').fill(iso(dia(4,d0)));await janela(a2).getByText('já cobre este afastamento neste setor.').waitFor();await janela(a2).getByRole('button',{name:'Salvar mudança'}).click();await ok(a2,'Mudança salva.');assert.equal((await fora()).fim_em,meiaNoite(dia(5,d0)));
 // Tirar o bloqueio depois não devolve Bruno: no primeiro dia, só Carla substitui.
 await regra('bruno',{},3);await andar(dia(1,d0));const c2=await entrar('carla',equipe,'servicos-destinos');await c2.getByText('Você está substituindo a chefia deste setor').waitFor();
 s=await entrar('bruno',equipe,'servicos-destinos');await s.getByText('foi encerrada antes de começar.').waitFor();assert.equal(await s.getByRole('tab').count(),0);assert.equal((await api(s,'ATE.CONFIG.CONSULTAR',{unidade_id:setor.GRADIP})).motivo,'SEM_CARGO_NO_SETOR');

 // ---- A mesma pessoa em duas nomeações seguidas (COR-1A03, achado 01) ----
 // Preparação: a chefia de Ana termina no dia 12 e recomeça no 13; Bruno substitui na segunda, ela se afasta só no dia 14, e depois vem o bloqueio dele.
 await andar(dia(8,d0));const m5=await entrar('mestre'),a3=await entrar('ana',equipe,'servicos-destinos'),pronto=async(p,codigo,dados)=>{const x=await api(p,codigo,dados);assert.equal(x.resposta,'SUCESSO','PREPARAÇÃO: '+JSON.stringify(x));};
 const cargoGravado=chave=>c.db.prepare('SELECT * FROM ate_chefias WHERE id=?1').bind(chave).first(),n=k=>meiaNoite(dia(k,d0)),cargo={nome_exibido:'Chefia do serviço fictício'};
 await pronto(m5,'ATE.CHEFIA.GRAVAR',{acao:'ALTERAR',id:chefiaAna,versao:(await cargoGravado(chefiaAna)).versao,...cargo,inicio:null,fim:n(13)});await pronto(m5,'ATE.CHEFIA.GRAVAR',{acao:'CONCEDER',id:id('renovada'),versao:0,unidade_id:setor.GRADIP,pessoa_id:id('ana'),...cargo,inicio:n(13),fim:null});
 await pronto(a3,'ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:id('sub-bruno-3'),versao:0,unidade_id:setor.GRADIP,titular_chefia_id:id('renovada'),pessoa_id:id('bruno'),inicio:n(13),fim:n(17)});await pronto(a3,'ATE.AFASTAMENTO.GRAVAR',{acao:'REGISTRAR',id:id('fora-ana-2'),versao:0,unidade_id:setor.GRADIP,pessoa_id:id('ana'),inicio:n(14),fim:n(15),cobertura_pessoa_id:null});
 await pronto(m5,'ACE.PORTAL.CONFIGURAR',{id:id('bruno'),tipo:'PESSOA',regras:{'gerenciador-trancamento':0},versao:4,config_nova_id:id('regrabruno3')});
 const guardadoAntes=async()=>JSON.stringify([(await c.db.prepare('SELECT * FROM ate_afastamentos ORDER BY id').all()).results,(await c.db.prepare('SELECT * FROM ate_chefias ORDER BY id').all()).results,(await c.db.prepare('SELECT count(*) AS n FROM ate_historico').first()).n]),estava=await guardadoAntes();
 const [q10,q12,q13,q15,q16]=[10,12,13,15,16].map(k=>br(dia(k,d0))),ampliar=async()=>{await aba(a3,'Afastamentos');await a3.getByRole('button',{name:'Mudar o afastamento de Ana Fictícia'}).click();await janela(a3).getByLabel('Começa em').fill(iso(dia(10,d0)));await janela(a3).getByLabel('Último dia fora').fill(iso(dia(15,d0)));};
 await a3.reload();await ampliar();const aviso=janela(a3).locator('[data-ate-parcial="substituta"]');
 assert.match(await aviso.innerText(),new RegExp(`Deste jeito não dá para salvar\\. O afastamento passa por 2 períodos de chefia[\\s\\S]*De ${q10} a ${q12}, ninguém substitui\\. Use Indicar substituição\\.[\\s\\S]*De ${q13} a ${q15}, a substituição de Bruno Fictício está sem efeito\\. Use Trocar pessoa\\.`));assert.equal(await aviso.locator('select').count(),0,'escolher uma pessoa só não resolveria');
 await janela(a3).getByRole('button',{name:'Salvar mudança'}).click();await janela(a3).locator('[data-ate-erro]').filter({hasText:'em cada período de chefia'}).waitFor();assert.equal(await guardadoAntes(),estava,'nada gravado');await olhar(a3,'destinos-14-duas-nomeacoes-pendentes');await a3.keyboard.press('Escape');
 // O que a janela mandou fazer: a própria Ana troca Bruno na nomeação seguinte. Aí falta só o primeiro trecho, e a janela pede quem fica nele.
 await aba(a3,'Substituição da chefia');await a3.getByRole('button',{name:'Trocar pessoa da substituição de Bruno Fictício'}).click();await janela(a3).getByLabel('Quem passa a substituir').selectOption({label:'Carla Fictícia'});await janela(a3).getByRole('button',{name:'Trocar pessoa',exact:true}).click();await ok(a3,'Pessoa trocada na substituição da chefia.');
 await ampliar();await janela(a3).getByLabel('Quem substitui na chefia').selectOption({label:'Pessoa Administradora Fictícia'});assert.match(await aviso.innerText(),new RegExp(`De ${q10} a ${q12}, ninguém substitui a chefia: escolha quem fica\\. De ${q13} a ${q15}, já há a substituição de Carla Fictícia\\.`));assert.match(await janela(a3).locator('.ate-efeito').innerText(),new RegExp(`Pessoa Administradora Fictícia substitui a chefia de ${q10} a ${q12}\\.`));await olhar(a3,'destinos-15-falta-um-periodo');
 await janela(a3).getByRole('button',{name:'Salvar mudança'}).click();await ok(a3,'Mudança salva.');assert.match(await a3.locator('tr[data-afastamento]').innerText(),new RegExp(`Na chefia, de ${q10} a ${q12}: Pessoa Administradora Fictícia[\\s\\S]*Na chefia, de ${q13} a ${q16}: Carla Fictícia`));
 assert.deepEqual((await c.db.prepare("SELECT titular_chefia_id AS t,inicio_em,fim_em FROM ate_chefias WHERE papel='SUBSTITUTA' AND inicio_em>=?1 AND fim_em>inicio_em ORDER BY inicio_em").bind(n(10)).all()).results,[{t:chefiaAna,inicio_em:n(10),fim_em:n(13)},{t:id('renovada'),inicio_em:n(13),fim_em:n(17)}]);

 // ---- A troca confirmada depois que a substituição começou (COR-1A03, achado 02) ----
 // Meia hora antes de começar, a janela ainda deixa escolher um início mais adiante; meia hora depois, a troca é de agora em diante.
 await andar(new Date(Date.parse(n(20))-1800000).toISOString());const a4=await entrar('ana',equipe,'servicos-destinos');await pronto(a4,'ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:id('sub-carla-3'),versao:0,unidade_id:setor.GRADIP,titular_chefia_id:id('renovada'),pessoa_id:id('carla'),inicio:n(20),fim:n(24)});
 await a4.reload();await aba(a4,'Substituição da chefia');await a4.getByRole('button',{name:'Trocar pessoa da substituição de Carla Fictícia'}).click();await janela(a4).getByLabel('Quem passa a substituir').selectOption({label:'Pessoa Administradora Fictícia'});await janela(a4).getByLabel('Começa em').fill(iso(dia(22,d0)));assert.match(await janela(a4).locator('.ate-efeito').innerText(),/nem começa[\s\S]*ninguém substitui a chefia/);
 const virada=new Date(Date.parse(n(20))+1800000).toISOString();await andar(virada);await janela(a4).getByRole('button',{name:'Trocar pessoa',exact:true}).click();await janela(a4).locator('[data-ate-erro]').filter({hasText:'A substituição começou enquanto esta janela estava aberta.'}).waitFor();
 assert.equal((await cargoGravado(id('sub-carla-3'))).fim_em,n(24),'a anterior continua');const comeca=janela(a4).getByLabel('Começa em');assert.deepEqual([await comeca.isDisabled(),await comeca.inputValue()],[true,iso(virada)]);assert.match(await janela(a4).locator('.ate-efeito').innerText(),/Carla Fictícia deixa a substituição agora\.[\s\S]*Pessoa Administradora Fictícia substitui a chefia de agora a/);await olhar(a4,'destinos-16-troca-ja-comecou');
 await janela(a4).getByRole('button',{name:'Trocar pessoa',exact:true}).click();await ok(a4,'Pessoa trocada na substituição da chefia.');assert.equal((await cargoGravado(id('sub-carla-3'))).fim_em,virada);assert.equal((await c.db.prepare("SELECT inicio_em FROM ate_chefias WHERE papel='SUBSTITUTA' ORDER BY concedida_em DESC,inicio_em DESC LIMIT 1").first()).inicio_em,virada,'sem intervalo entre as duas');

 // ---- Quem substitui só recebe o que foi confirmado (COR-1A04): Ana com a janela aberta e a administração em outra sessão ----
 // Preparação: a chefia de Ana termina no dia 32 e recomeça no 33. A primeira está sem substituição; Bruno cobre de 33 a 36.
 await andar(dia(25,d0));const m6=await entrar('mestre',equipe,'servicos-destinos');await pronto(m6,'ATE.CHEFIA.GRAVAR',{acao:'ALTERAR',id:id('renovada'),versao:(await cargoGravado(id('renovada'))).versao,...cargo,inicio:null,fim:n(33)});await pronto(m6,'ATE.CHEFIA.GRAVAR',{acao:'CONCEDER',id:id('renovada-2'),versao:0,unidade_id:setor.GRADIP,pessoa_id:id('ana'),...cargo,inicio:n(33),fim:null});
 await pronto(m6,'ACE.PORTAL.CONFIGURAR',{id:id('bruno'),tipo:'PESSOA',regras:{},versao:5,config_nova_id:id('regrabruno4')});await pronto(m6,'ATE.CHEFIA.SUBSTITUIR',{acao:'INDICAR',id:id('sub-bruno-4'),versao:0,unidade_id:setor.GRADIP,titular_chefia_id:id('renovada-2'),pessoa_id:id('bruno'),inicio:n(33),fim:n(37)});
 const [r30,r32,r33,r35]=[30,32,33,35].map(k=>br(dia(k,d0))),efeito=p=>janela(p).locator('.ate-efeito').innerText(),confirmar=p=>janela(p).getByRole('button',{name:/^(Registrar|Salvar mudança)$/}).click(),enviados=p=>p.ate.filter(x=>x[0]==='ATE.AFASTAMENTO.GRAVAR').map(x=>x[1]);
 const a6=await entrar('ana',equipe,'servicos-destinos');await aba(a6,'Afastamentos');await a6.getByRole('button',{name:'Registrar afastamento'}).click();await janela(a6).getByLabel('Quem se afasta').selectOption({label:'Ana Fictícia'});await janela(a6).getByLabel('Começa em').fill(iso(dia(30,d0)));await janela(a6).getByLabel('Último dia fora').fill(iso(dia(35,d0)));await janela(a6).getByLabel('Quem substitui na chefia').selectOption({label:'Carla Fictícia'});
 assert.match(await efeito(a6),new RegExp(`Carla Fictícia substitui a chefia de ${r30} a ${r32}\\.`));await olhar(a6,'destinos-17-antes-de-confirmar');
 // Na outra sessão, pela tela: a administração cobre a primeira nomeação e encerra a substituição de Bruno na segunda.
 await m6.reload();await m6.locator('#ate-unidade').selectOption(setor.GRADIP);await aba(m6,'Substituição da chefia');await m6.getByRole('button',{name:'Indicar substituição'}).click();await janela(m6).getByLabel('Começa em').fill(iso(dia(30,d0)));await janela(m6).getByLabel('Último dia').fill(iso(dia(32,d0)));await janela(m6).getByLabel('Quem substitui').selectOption({label:'Pessoa Administradora Fictícia'});await janela(m6).getByRole('button',{name:'Indicar',exact:true}).click();await ok(m6,'Substituição indicada.');
 await m6.getByRole('button',{name:'Encerrar a substituição de Bruno Fictício'}).click();await janela(m6).getByRole('button',{name:'Encerrar agora'}).click();await ok(m6,'Substituição encerrada.');const comoFicou=await guardadoAntes();
 // Ana confirma o que está vendo, sem saber da mudança: nada é gravado, a escolha sai e a janela diz o que falta agora.
 await confirmar(a6);await janela(a6).locator('[data-ate-erro]').filter({hasText:`A indicação de Carla Fictícia, de ${r30} a ${r32}, não serve mais e foi retirada. Agora falta quem fique na chefia de ${r33} a ${r35}.`}).waitFor();assert.equal(await guardadoAntes(),comoFicou,'como a outra sessão deixou');
 assert.deepEqual({...enviados(a6)[0].dados.substituicao,id:null},{id:null,pessoa_id:id('carla'),titular_chefia_id:id('renovada'),inicio:n(30),fim:n(33)},'o pedido leva o que a janela mostrou');const escolha=janela(a6).getByLabel('Quem substitui na chefia');
 assert.deepEqual([await escolha.inputValue(),await janela(a6).getByLabel('Começa em').inputValue(),await janela(a6).getByLabel('Último dia fora').inputValue()],['',iso(dia(30,d0)),iso(dia(35,d0))]);assert.doesNotMatch(await efeito(a6),/substitui a chefia/);await olhar(a6,'destinos-18-cobertura-mudou');
 await confirmar(a6);assert.equal(enviados(a6).length,1,'sem nova escolha, não envia');await escolha.selectOption({label:'Carla Fictícia'});assert.match(await efeito(a6),new RegExp(`Carla Fictícia substitui a chefia de ${r33} a ${r35}\\.`));await olhar(a6,'destinos-19-nova-confirmacao');await confirmar(a6);await ok(a6,'Afastamento registrado.');
 const indicada=enviados(a6)[1].dados.substituicao;assert.deepEqual([indicada.titular_chefia_id,indicada.inicio,indicada.fim],[id('renovada-2'),n(33),n(36)]);const daCarla=await cargoGravado(indicada.id);assert.deepEqual([daCarla.pessoa_id,daCarla.titular_chefia_id,daCarla.inicio_em,daCarla.fim_em],[id('carla'),id('renovada-2'),n(33),n(36)]);
 // Mudar o afastamento meia hora antes de começar e confirmar meia hora depois: o campo travado mostra o início gravado.
 await andar(new Date(Date.parse(n(30))-1800000).toISOString());const a5=await entrar('ana',equipe,'servicos-destinos');await aba(a5,'Afastamentos');await a5.getByRole('button',{name:'Mudar o afastamento de Ana Fictícia'}).click();const comecaEm=janela(a5).getByLabel('Começa em');await comecaEm.fill(iso(dia(31,d0)));assert.match(await efeito(a5),new RegExp(`fica em afastamento de ${br(dia(31,d0))} a ${r35}`));
 await andar(new Date(Date.parse(n(30))+1800000).toISOString());await confirmar(a5);await janela(a5).locator('[data-ate-erro]').filter({hasText:'O início escolhido não vale mais'}).waitFor();assert.deepEqual([await comecaEm.isDisabled(),await comecaEm.inputValue()],[true,iso(dia(30,d0))]);assert.match(await efeito(a5),new RegExp(`fica em afastamento de ${r30} a ${r35}`));await olhar(a5,'destinos-20-inicio-gravado');
 await janela(a5).getByLabel('Quem cobre (opcional)').selectOption({label:'Bruno Fictício'});await confirmar(a5);await ok(a5,'Mudança salva.');assert.deepEqual([enviados(a5).length,enviados(a5)[1].dados.inicio],[2,null]);
 // Quem exerce a chefia, por consulta e por uma gravação permitida ao papel: Carla só de 33 até a virada para 36.
 const carlaExerce=async quando=>{await andar(quando);const p=await entrar('carla',equipe,'servicos-destinos'),x=await api(p,'ATE.CONFIG.CONSULTAR',{unidade_id:setor.GRADIP}),v=(await c.db.prepare("SELECT max(versao) AS v FROM ate_parametros WHERE unidade_id=?1").bind(setor.GRADIP).first()).v??0,g=await api(p,'ATE.PARAMETRO.GRAVAR',{unidade_id:setor.GRADIP,itens:[{id:crypto.randomUUID(),parametro:'PRAZO_SETOR',valor:11+v,versao:v}]});await p.getByText(/Nenhum setor para configurar agora|Você está substituindo a chefia deste setor/).first().waitFor();const visto=[x.resultado?.papel??x.motivo,g.resposta==='SUCESSO'?'GRAVOU':g.motivo,await p.getByRole('tab').count()>0];await p.context().close();return visto;};
 const semCargo=['SEM_CARGO_NO_SETOR','SEM_CARGO_NO_SETOR',false];assert.deepEqual(await carlaExerce(dia(31,d0)),semCargo,'durante o afastamento, antes do período dela');assert.deepEqual(await carlaExerce(dia(34,d0)),['SUBSTITUTA','GRAVOU',true],'no período confirmado');assert.deepEqual(await carlaExerce(n(36)),semCargo,'na virada para o dia seguinte ao último');

 // AUD-1A05-02: a data muda a titular no próprio formulário, sem fechar a janela.
 const m7=await entrar('mestre',equipe,'servicos-destinos');
 await pronto(m7,'ATE.CHEFIA.GRAVAR',{acao:'ALTERAR',id:id('renovada-2'),versao:(await cargoGravado(id('renovada-2'))).versao,...cargo,inicio:null,fim:n(40)});
 await pronto(m7,'ATE.CHEFIA.GRAVAR',{acao:'CONCEDER',id:id('proxima-carla'),versao:0,unidade_id:setor.GRADIP,pessoa_id:id('carla'),...cargo,inicio:n(40),fim:null});
 await m7.reload();await m7.locator('#ate-unidade').selectOption(setor.GRADIP);await aba(m7,'Substituição da chefia');
 await m7.getByRole('button',{name:'Indicar substituição'}).click();
 const indicacao=janela(m7).locator('[data-ate-parcial="indicacao"]'),quemSubstitui=janela(m7).getByLabel('Quem substitui');
 assert.match(await indicacao.innerText(),/Chefia: Ana Fictícia/);
 await quemSubstitui.selectOption({label:'Carla Fictícia'});
 await janela(m7).getByLabel('Começa em').fill(iso(dia(40,d0)));
 assert.match(await indicacao.innerText(),/Chefia: Carla Fictícia/);
 assert.equal(await quemSubstitui.inputValue(),'');
 assert.equal(await quemSubstitui.locator('option[value="'+id('carla')+'"]').count(),0);
 await quemSubstitui.selectOption({label:'Ana Fictícia'});
 await janela(m7).getByLabel('Último dia').fill(iso(dia(41,d0)));
 await janela(m7).getByRole('button',{name:'Indicar',exact:true}).click();await ok(m7,'Substituição indicada.');
 const futura=m7.ate.find(([op])=>op==='ATE.CHEFIA.SUBSTITUIR')[1].dados;
 assert.equal(futura.titular_chefia_id,id('proxima-carla'));
 assert.equal((await cargoGravado(futura.id)).titular_chefia_id,id('proxima-carla'));

 // ---- Volta à chave desligada: some da tela, fica no banco ----
 const total=async()=>(await c.db.prepare('SELECT (SELECT count(*) FROM ate_chefias)+(SELECT count(*) FROM ate_destinos)+(SELECT count(*) FROM ate_historico) AS n').first()).n,guardado=await total();
 const m3=await entrar('mestre',desligada);assert.deepEqual(await menu(m3),MENU_DE_HOJE);assert.deepEqual(m3.ate,[]);const depois=await api(await entrar('carla',desligada),'TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0,termo:''});assert.deepEqual(depois.resultado,antes.resultado,'a mesma lista, com a chave ligada ou não');assert.equal(await total(),guardado);
 assert.deepEqual(erros,[]);
});
