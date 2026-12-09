// Jornada local das telas do B3 no Worker real, D1 efêmero e credencial Google fictícia.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE,idEstavel} from './importacao.mjs';

test('Disciplinas e exportação de Pessoas no Chromium: cadastro, troca de código, busca, filtro por ingresso, CSV e impressão',{timeout:120000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4529';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4528,portaEquipe:4529,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});for(const linhas of [sqlInicio(plano),sqlLimpeza(plano),montarCarga(plano),sqlFecho(plano)])await z.run(linhas);
  for(const m of (await db.prepare("SELECT modulo_codigo FROM ace_perfis WHERE codigo='ADMINISTRADOR'").all()).results)await db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ?1,?2,?3,'ADMINISTRADOR',?4,?4,?2 WHERE NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=?2 AND modulo_codigo=?3 AND revogada_em IS NULL)").bind(idEstavel('admin:'+m.modulo_codigo),MESTRE,m.modulo_codigo,'2026-01-01T00:00:00.000Z').run();
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const token=await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id}),ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'Asia/Tokyo'});await instalarGoogleLocal(ctx,token);await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),erros=[];p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(e.message));
 // Catálogo: cadastro manual, busca, troca de código com o antigo preservado e histórico.
 await p.goto(equipe+'/#/servidor/disciplinas');await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();
 await p.getByRole('button',{name:'Nova disciplina'}).click();
 await p.getByLabel('Código *').fill('psa 9901');await p.getByLabel('Nome *').fill('Disciplina fictícia de ensaio');// Créditos e carga horária saíram do cadastro avulso: só a Estrutura Curricular os edita (#77).
 assert.equal(await p.getByLabel('Créditos-aula').count(),0);

 await p.getByRole('button',{name:'Cadastrar disciplina'}).click();await p.getByText('Disciplina cadastrada.').waitFor();
 await p.getByLabel('Código *').fill('PSA9902');await p.getByRole('button',{name:'Salvar ficha'}).click();await p.getByText('Ficha salva.').waitFor();
 assert.equal(await p.locator('[name=codigos_anteriores]').inputValue(),'PSA9901');
 assert.ok(await p.getByRole('heading',{name:'Histórico da disciplina'}).isVisible());assert.ok(await p.getByText('PSA9901 → PSA9902').isVisible());
 await p.getByRole('button',{name:'Voltar à lista'}).click();
 await p.getByRole('searchbox',{name:'Buscar disciplina'}).fill('9901');await p.getByText('1 disciplina(s) encontrada(s)',{exact:false}).waitFor();
 assert.ok(await p.getByRole('cell',{name:/^PSA9902, copiar código da disciplina\s*Antes: PSA9901$/}).isVisible());
 // Pessoas: filtro por ingresso e CSV com os mesmos filtros.
 await p.goto(equipe+'/#/servidor/pessoas');await p.getByRole('button',{name:'Exportar CSV'}).waitFor();
 await p.getByLabel('Ano de ingresso').fill('1901');await p.getByRole('button',{name:'Buscar',exact:true}).click();await p.getByText('0 pessoa(s)',{exact:false}).waitFor();
 assert.ok(await p.getByText('Filtros: ingresso em 1901. As exportações usam estes filtros.').isVisible());
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Exportar CSV'}).click()]);
 assert.match(download.suggestedFilename(),/^pessoas-\d{4}-\d{2}-\d{2}\.csv$/);await p.getByText('Arquivo CSV gerado com 0 pessoa(s).').waitFor();
 await p.getByLabel('Ano de ingresso').fill('');await p.getByRole('button',{name:'Buscar',exact:true}).click();
 const [csv]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Exportar CSV'}).click()]);
 const texto=await (await import('node:fs/promises')).readFile(await csv.path(),'utf8');assert.ok(texto.startsWith('﻿Nome;Número USP;E-mail USP;Vínculos;Ingresso'));assert.ok(texto.split('\r\n').length>2);
 const [impressao]=await Promise.all([p.waitForEvent('popup'),p.evaluate(()=>{window.print=()=>{};}).then(()=>p.getByRole('button',{name:'Exportar PDF'}).click())]);
 await impressao.getByRole('heading',{name:'Comunidade IPUSP — lista de pessoas'}).waitFor();
 assert.deepEqual(erros,[]);
});
