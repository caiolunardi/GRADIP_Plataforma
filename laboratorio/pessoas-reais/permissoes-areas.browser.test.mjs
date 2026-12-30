import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,conferirCarga,MESTRE,idEstavel} from './importacao.mjs';
// Pedido do responsável em 09/12/2026: o cadastro real de uma secretária
// (vínculo de servidor, setor, permissão "Grade horária · Departamento")
// era recusado com CAMPO_INVALIDO, porque a caixinha da permissão ia junto
// na ficha. Agora as permissões são pílulas agrupadas por áreas que o
// administrador mestre cria, edita, reordena e exclui.
test('Pessoas: cadastro com permissão por pílula e gerenciador de áreas',{timeout:150000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4597';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4596,portaEquipe:4597,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));conferirCarga(plano,await z.retrato());await z.run(sqlFecho(plano));
  for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const ctx=await browser.newContext({viewport:{width:1280,height:1000}});await instalarGoogleLocal(ctx,await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id}));await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Atraso na consulta das áreas, como no runner da CI: o teste cobre o clique durante o carregamento.
 await ctx.route('**/api/operacoes/ACE.AREAS.CONSULTAR',async r=>{await new Promise(ok=>setTimeout(ok,1500));await r.continue();});
 const p=await ctx.newPage();p.setDefaultTimeout(16000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const envios=[];p.on('request',r=>{if(r.url().includes('/api/operacoes/PES.FICHA.SALVAR'))envios.push(JSON.parse(r.postData()).dados);});
 const fotos=process.env.GRADIP_PERMISSOES_SCREENSHOT_DIR;if(fotos)mkdirSync(fotos,{recursive:true});
 const foto=async nome=>{if(!fotos)return;await p.setViewportSize({width:1500,height:2600});for(const tema of ['light','dark']){await p.evaluate(v=>globalThis.GradipTheme.setPreference(v),tema);await p.waitForFunction(()=>document.getAnimations().every(a=>a.playState==='finished'));const alvo=p.locator(nome.includes('areas')?'.areas-tela':'[data-pes-permissoes]').first();await alvo.screenshot({path:join(fotos,`${nome}-${tema}.png`)});}await p.setViewportSize({width:1280,height:1000});};
 await p.goto(equipe+'/#/servidor/pessoas');await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).first().click();
 await p.getByRole('button',{name:'Nova pessoa',exact:true}).click();
 const secao=p.locator('[data-pes-permissoes]');await secao.getByRole('heading',{name:'Currículo e grade',exact:true}).waitFor();
 assert.equal((await secao.locator('[data-perm-resumo]').textContent()).trim(),'0 de 19 permissões');
 assert.deepEqual(await secao.locator('.perm-area h4').allTextContents(),['Atendimento aos alunos','Currículo e grade','Financeiro','Administração']);
 await p.getByLabel('Nome completo *',{exact:true}).fill('Secretária Fictícia de Departamento');await p.getByLabel('Número USP *',{exact:true}).fill('4900001');
 await p.locator('select[name=genero_gramatical]').selectOption('F');await p.getByLabel('E-mail USP',{exact:true}).fill('secretaria.ensaio@usp.br');
 await p.locator('[data-vinculo=ALUNO]').uncheck();await p.locator('[data-vinculo=SERVIDOR]').check();
 await p.locator('[name="SERVIDOR.cargo"]').fill('Secretária de Departamento');await p.locator('[name="SERVIDOR.unidade_id"]').selectOption({label:'GRADIP — Serviço fictício'});
 const pilula=nome=>secao.getByRole('button',{name:nome,exact:true});
 await pilula('Grade horária · Departamento').click();assert.equal(await pilula('Grade horária · Departamento').getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('[name="SERVIDOR.cargo"]').inputValue(),'Secretária de Departamento','a pílula não redesenha a ficha');
 await secao.getByRole('button',{name:'Marcar todas em Financeiro',exact:true}).click();assert.equal((await secao.locator('[data-perm-resumo]').textContent()).trim(),'3 de 19 permissões');
 await secao.getByRole('button',{name:'Desmarcar todas em Financeiro',exact:true}).click();await pilula('Grade horária · Docentes').click();
 await foto('1-ficha-nova-pessoa');
 // Gerenciar áreas sem perder a ficha: nova área com dois menus vindos de Currículo e grade.
 await secao.getByRole('button',{name:'Gerenciar áreas',exact:true}).click();await p.getByRole('heading',{name:'Áreas de permissão',exact:true}).waitFor();
 // Enquanto as áreas carregam, nada é clicável (no CI, o clique em "Nova área" chegava antes da lista e o redesenho apagava o nome digitado).
 assert.equal(await p.getByRole('button',{name:'Nova área',exact:true}).isDisabled()||await p.locator('.area-cartoes').count()>0,true);await p.locator('.area-cartoes').waitFor();
 await p.getByRole('button',{name:'Nova área',exact:true}).click();await p.getByLabel('Nome da área *',{exact:true}).fill('Secretarias');
 const editor=p.locator('.area-editor');await editor.getByRole('button',{name:/^Grade horária · Departamento/}).click();await editor.getByRole('button',{name:/^Grade horária · Docentes/}).click();
 await foto('2-gerenciar-areas-edicao');
 await editor.getByRole('button',{name:'Salvar área',exact:true}).click();await p.getByText('Área criada.',{exact:true}).waitFor();
 assert.deepEqual(await p.locator('.area-cartoes .area-corpo h4').evaluateAll(l=>l.map(h=>h.firstChild.textContent.trim())),['Atendimento aos alunos','Currículo e grade','Financeiro','Administração','Secretarias']);
 await p.getByRole('button',{name:'Subir Secretarias',exact:true}).click();await p.getByText('Ordem das áreas atualizada.',{exact:true}).waitFor();
 p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Excluir Financeiro',exact:true}).click();await p.getByText('Área excluída. As permissões dela estão em "Sem área".',{exact:true}).waitFor();
 assert.match(await p.locator('.area-sem').textContent(),/Painel BUSP/);
 await foto('3-gerenciar-areas-lista');
 await p.getByRole('button',{name:'Voltar à ficha',exact:true}).click();
 assert.deepEqual(await secao.locator('.perm-area h4').allTextContents(),['Atendimento aos alunos','Currículo e grade','Secretarias','Administração','Sem área']);
 assert.equal(await pilula('Grade horária · Departamento').getAttribute('aria-pressed'),'true','a seleção da ficha continua');
 assert.equal(await p.getByLabel('Nome completo *',{exact:true}).inputValue(),'Secretária Fictícia de Departamento');
 await p.getByRole('button',{name:'Salvar ficha',exact:true}).click();await p.getByText('Pessoa incluída e permissões concedidas. Ela deve entrar novamente no portal.',{exact:true}).waitFor();
 assert.deepEqual(Object.keys(envios.at(-1)).sort(),['email_alternativo','email_usp','genero_gramatical','id','nome','numero_usp','pasta_nova_id','telefone','telefone_secundario','versao','vinculos','drive_pasta_id'].sort(),'a ficha leva só os campos aceitos');
 assert.equal(await p.getByLabel('Acesso ao menu — Grade horária · Departamento',{exact:true}).inputValue(),'2');assert.equal(await p.getByLabel('Acesso ao menu — Grade horária · Docentes',{exact:true}).inputValue(),'2');
 assert.deepEqual(errors,[]);
});
