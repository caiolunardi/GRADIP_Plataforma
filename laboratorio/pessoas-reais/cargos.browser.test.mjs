// Chamados, etapa 1A (CHAMADOS-IMP-1A01): as telas Cargos e Serviços e
// destinos com o portal montado e o Worker de verdade, num D1 local novo, só
// com pessoas inventadas. Jornadas da maquete: MES-1 a MES-4, CHE-4 a CHE-7 e
// SUB-1, mais a chave desligada, o conflito, a rede que cai, o teclado, os
// dois temas e o celular. Correção CHAMADOS-COR-1A01: chefia adiada para depois
// da substituição, bloqueio depois da indicação, gravação repetida depois de
// outra mudança e a observação com muitas linhas.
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

test('Cargos e Serviços e destinos: chave desligada, jornadas da administração, da chefia e de quem substitui',{timeout:480000},async t=>{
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
 // Período vazio e falha de leitura são telas diferentes.
 await limpar();await m4.getByRole('button',{name:'Atualizar'}).click();await m4.getByText(`Nada foi observado desde ${br(relogio)}.`).waitFor();await m4.route('**/api/operacoes/ATE.OBSERVACAO.CONSULTAR',r=>r.abort(),{times:1});await m4.getByRole('button',{name:'Atualizar'}).click();await m4.getByRole('alert').filter({hasText:'Não foi possível carregar a observação.'}).waitFor();assert.equal(await m4.getByText('Nada foi observado').count(),0);
 await aba(m4,'Histórico');assert.match(await m4.locator('.ate-painel').innerText(),/Prazo do setor: de 12 para 15 dias úteis\.[\s\S]*em substituição à chefia/);

 // ---- Volta à chave desligada: some da tela, fica no banco ----
 const total=async()=>(await c.db.prepare('SELECT (SELECT count(*) FROM ate_chefias)+(SELECT count(*) FROM ate_destinos)+(SELECT count(*) FROM ate_historico) AS n').first()).n,guardado=await total();
 const m3=await entrar('mestre',desligada);assert.deepEqual(await menu(m3),MENU_DE_HOJE);assert.deepEqual(m3.ate,[]);const depois=await api(await entrar('carla',desligada),'TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0,termo:''});assert.deepEqual(depois.resultado,antes.resultado,'a mesma lista, com a chave ligada ou não');assert.equal(await total(),guardado);
 assert.deepEqual(erros,[]);
});
