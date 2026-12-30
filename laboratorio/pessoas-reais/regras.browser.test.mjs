// Jornada local do B6 no Worker real, D1 efêmero e credencial Google fictícia:
// a equipe cria e ativa um conjunto de regras; o aluno simula a contagem.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE,idEstavel} from './importacao.mjs';

const BACHARELADO='7a0c1e47-0120-4c5a-9e31-470120000101',CURRICULO='470120100991';

test('Regras curriculares e contagem de créditos no Chromium: rascunho, ativação e simulação no navegador do aluno',{timeout:150000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4539',aluno='http://127.0.0.1:4538';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4538,portaEquipe:4539,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});for(const linhas of [sqlInicio(plano),sqlLimpeza(plano),montarCarga(plano),sqlFecho(plano)])await z.run(linhas);
  for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
  await db.prepare("INSERT INTO ec_curriculos (codigo,curso_id,habilitacao_id,vigente,atualizado_em) SELECT ?1,curso_id,id,1,'2026-12-01T00:00:00.000Z' FROM ins_habilitacoes WHERE id=?2").bind(CURRICULO,BACHARELADO).run();
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const token=await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id}),ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});await instalarGoogleLocal(ctx,token);await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),s=await ctx.newPage(),erros=[];for(const q of [p,s]){q.setDefaultTimeout(16000);q.on('pageerror',e=>erros.push(e.message));}
 // Equipe: rascunho com dois requisitos, pendências e ativação.
 await p.goto(equipe+'/#/servidor/regras-curriculares');await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();
 await p.getByRole('button',{name:'Novo conjunto'}).click();
 await p.locator('[name=habilitacao_id]').selectOption(BACHARELADO);await p.locator('[name=curriculo_codigo]').selectOption(CURRICULO);
 await p.getByRole('button',{name:'Criar rascunho'}).click();await p.getByText('Rascunho criado.',{exact:true}).waitFor();
 assert.ok((await p.locator('[data-rc-ficha]').innerText()).includes('Informe os semestres mínimos.'),'pendências aparecem no rascunho');
 await p.getByLabel('Semestres mínimos *').fill('8');await p.getByLabel('Semestres máximos *').fill('14');await p.getByLabel('Excedente de eletivas compensa créditos livres? *').selectOption('1');
 for(const [campo,valor] of [['creditosPorTipo.eletivas.aula','20'],['creditosPorTipo.livres.aula','10']]){
  await p.getByRole('button',{name:'Incluir requisito'}).click();const i=await p.getByLabel('Campo do histórico').count()-1;
  await p.getByLabel('Campo do histórico').nth(i).selectOption(campo);await p.getByLabel('Valor exigido').nth(i).fill(valor);
 }
 await p.getByRole('button',{name:'Salvar rascunho'}).click();await p.getByText('Rascunho salvo.',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Ativar',exact:true}).click();await p.getByText('Conjunto ativado. Ele passa a valer para a contagem dos alunos.',{exact:true}).waitFor();
 assert.deepEqual(await c.db.prepare("SELECT estado,origem,curriculo_codigo FROM rc_conjuntos").all().then(r=>r.results),[{estado:'ATIVO',origem:'PORTAL',curriculo_codigo:CURRICULO}]);
 // Aluno, sem login: escolhe o currículo, informa os números e vê o resultado; nada é gravado.
 await s.goto(aluno+'/#/aluno/contagem-creditos');await s.locator('[data-contagem-host] select').waitFor();assert.deepEqual((await s.context().cookies(aluno)).filter(x=>/sessao/.test(x.name)),[],'sem login');
 assert.equal(await s.locator('.beta-label,.chip-test').count(),0,'sem selo de situação no portal do aluno');assert.ok(await s.locator('[data-tela-cheia] .cc-tela').isVisible(),'abre por cima do portal');
 // O menu da conta continua à mão na tela cheia, para entrar, sair e trocar a aparência.
 await s.locator('[data-account-trigger]').click();assert.ok(await s.getByLabel('Aparência').isVisible());await s.locator('[data-account-trigger]').click();
 // Escolhe o currículo pelo código; com uma habilitação só, ela já vem marcada.
 await s.locator('[data-cc-curriculo]').selectOption(CURRICULO.slice(0,5));assert.ok(await s.locator('[data-cc-hab]').isChecked());
 await s.getByRole('textbox',{name:'Eletivas'}).fill('25');await s.getByRole('textbox',{name:'Livres'}).fill('6');
 const posts=[];s.on('request',r=>{if(r.method()==='POST')posts.push(r.url());});const antes=(await c.db.prepare('SELECT count(*) AS n FROM aud_eventos').first()).n;
 await s.getByRole('button',{name:'Ver o que falta para me formar'}).click();
 const res=s.locator('[data-cc-resultado]');await res.waitFor();await res.locator('.cc-card summary').click();const texto=await res.innerText();
 assert.ok(texto.includes('nada foi enviado nem gravado'));assert.ok(/6 de 10, mais 4 de eletivas/.test(texto),texto);
 assert.deepEqual(posts,[],'o cálculo não chama o servidor');
 assert.equal((await c.db.prepare('SELECT count(*) AS n FROM aud_eventos').first()).n,antes);
 for(const width of [320,1280]){for(const q of [p,s]){await q.setViewportSize({width,height:900});const largos=await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1?[]:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.table-scroll')).slice(0,8).map(e=>e.tagName+'.'+e.className+'['+Math.round(e.getBoundingClientRect().right)+']'));assert.deepEqual(largos,[],(q===p?'equipe':'aluno')+' sem rolagem lateral em '+width);
   if(process.env.GRADIP_RC_SCREENSHOT_DIR)await q.screenshot({path:join(process.env.GRADIP_RC_SCREENSHOT_DIR,(q===p?'equipe':'aluno')+'-'+width+'.png'),fullPage:true});}}
 assert.deepEqual(erros,[]);
});
