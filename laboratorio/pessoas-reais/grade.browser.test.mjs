// Jornada local do B11 (teóricas) no Worker real, D1 efêmero e credencial
// Google fictícia: a Graduação cria o semestre da Estrutura, define o horário
// da obrigatória e libera; o docente se declara ministrante e preenche a
// ficha da optativa (o aviso de horário aparece antes de gravar); a
// secretaria encaminha. Nada sai da máquina.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {grade2027} from '../../shared/grade-horaria/planilha-2027-1.js';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,MESTRE,idEstavel} from './importacao.mjs';

const PSI='7a0c1e47-0120-4c5a-9e31-470120000001',CURRICULO='470120000991',PSA=idEstavel('unidade:PSA-grade');
const AGORA='2026-12-01T00:00:00.000Z',DOC2=idEstavel('pessoa:docente2-grade');

test('Grade horária no Chromium: preparação e liberação, ficha do docente com aviso de horário e encaminhamento da secretaria',{timeout:240000},async t=>{
 const f=await fixtureGoogle(),equipe='http://localhost:4541';
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4540,portaEquipe:4541,dadosReais:true,prepararBanco:async db=>{
  const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});for(const linhas of [sqlInicio(plano),sqlLimpeza(plano),montarCarga(plano),sqlFecho(plano)])await z.run(linhas);
  const run=(q,...v)=>db.prepare(q).bind(...v).run();
  await run("INSERT INTO ins_tipos_unidade(codigo,nome) SELECT 'DEPARTAMENTO','Departamento' WHERE NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo='DEPARTAMENTO')");
  await run("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'PSA','Departamento Fictício','IPUSP','DEPARTAMENTO',?2,?2)",PSA,AGORA);
  // O mestre do ensaio faz os três papéis: secretaria e docente do PSA.
  await run("UPDATE pes_vinculos SET unidade_id=?1 WHERE pessoa_id=?2 AND tipo_codigo='SERVIDOR' AND encerrado_em IS NULL",PSA,MESTRE);
  await run("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)",idEstavel('vinculo:docente-grade'),MESTRE,PSA,AGORA);
  // Outra docente do PSA, para o "ver como" do mestre.
  await run("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,'Docente Fictícia Dois','docente ficticia dois','EQUIPE',?2,?2)",DOC2,AGORA);
  await run("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)",idEstavel('vinculo:docente2-grade'),DOC2,PSA,AGORA);
  await run("INSERT INTO ec_curriculos(codigo,curso_id,habilitacao_id,vigente,atualizado_em) SELECT ?1,curso_id,id,1,?3 FROM ins_habilitacoes WHERE id=?2",CURRICULO,PSI,AGORA);
  for(const [cod,tipo,nome] of [['PSA9001','OBRIGATORIA','Obrigatória Fictícia'],['PSA9101','ELETIVA','Optativa Fictícia']]){
   const id='disc_'+idEstavel('disc:'+cod);
   await run(`INSERT INTO ec_disciplinas(id,codigo,nome,universo,situacao,criada_em,atualizada_em,creditos_aula,creditos_trabalho,modalidade,selecionada_para_grade,departamento,departamento_tipo,departamento_id,prefixo,na_estrutura_atual) VALUES(?1,?2,?3,'IP','ATIVA',?4,?4,4,0,'TEORICA',1,'PSA','DEPARTAMENTO',?5,'PSA',1)`,id,cod,nome,AGORA,PSA);
   await run('INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES(?1,?2,?3,2)',CURRICULO,id,tipo);
  }
  // Disciplinas do 1º semestre da planilha dos departamentos (GH-R17).
  for(const x of grade2027.filter(x=>x.semestre%2)){
   const id='disc_'+idEstavel('disc:'+x.codigo);
   await run(`INSERT INTO ec_disciplinas(id,codigo,nome,universo,situacao,criada_em,atualizada_em,creditos_aula,creditos_trabalho,modalidade,selecionada_para_grade,departamento,departamento_tipo,departamento_id,prefixo,na_estrutura_atual) VALUES(?1,?2,?3,'IP','ATIVA',?4,?4,?5,0,'TEORICA',1,'PSA','DEPARTAMENTO',?6,'PSA',1)`,id,x.codigo,x.nome,AGORA,x.creditos,PSA);
   await run('INSERT INTO ec_ofertas(curriculo_codigo,disciplina_id,tipo,periodo_ideal) VALUES(?1,?2,?3,?4)',CURRICULO,id,{'Obrigatória':'OBRIGATORIA',Eletiva:'ELETIVA',Livre:'LIVRE'}[x.tipo],x.semestre);
  }
 }});t.after(()=>c.fechar());
 const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>browser.close());
 const token=await f.token({sub:'sujeito-local-ficticio',email:cadastroFicticio.email,aud:cadastroFicticio.google_client_id}),ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});await instalarGoogleLocal(ctx,token);await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),erros=[];p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(e.message));
 const ok=texto=>p.locator('[data-gh-ok]').filter({hasText:texto}).waitFor();
 try{
 // Graduação: semestre a partir da Estrutura, horário da obrigatória e liberação.
 await p.goto(equipe+'/#/servidor/fluxo-grade-consolidacao');await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();
 // 2026/2 cadastrada como histórico: não é liberada e vira a prévia de 2027/2.
 await p.locator('[data-gh-novo] [name=ano]').fill('2026');await p.locator('[data-gh-novo] [name=semestre]').selectOption('2');await p.locator('[data-gh-novo] [name=historico]').check();
 await p.getByRole('button',{name:'Criar grade do semestre'}).click();await ok('Grade histórica do semestre criada a partir da Estrutura');
 assert.equal(await p.getByRole('button',{name:'Liberar aos departamentos'}).count(),0);
 // No histórico, a Graduação registra a optativa dada em 2026/2.
 const ficha=p.locator('[data-gh-ficha]');
 await p.locator('[data-gh-turma]').filter({hasText:'PSA9101'}).getByRole('button',{name:'Editar'}).click();
 await ficha.getByLabel('Sim').check();await ficha.getByRole('button',{name:'Adicionar encontro'}).click();
 await ficha.locator('[name=dia]').selectOption('3');await ficha.locator('[name=inicio]').selectOption(String(8*60));await ficha.locator('[name=vaga_psicologia]').fill('80');
 await ficha.locator('[data-gh-capacidade]').filter({hasText:'Assistência Acadêmica'}).waitFor(); // aviso de sala, sem bloquear
 await ficha.locator('[name=vaga_psicologia]').fill('30');await ficha.locator('[data-gh-capacidade]').waitFor({state:'hidden'});
 await ficha.getByRole('button',{name:'Salvar'}).click();await ok('Ficha salva.');
 await p.getByText('Criar outro semestre').click();
 await p.locator('[data-gh-novo] [name=ano]').fill('2027');await p.locator('[data-gh-novo] [name=semestre]').selectOption('2');
 await p.getByRole('button',{name:'Criar grade do semestre'}).click();await ok('a partir do que foi ministrado na grade anterior');
 assert.equal(await p.locator('[data-gh-incluir] optgroup[label^="Marcadas"]').count(),0); // só restam as do outro semestre

 assert.match(await p.locator('[data-gh-host]').innerText(),/PSA9001: Obrigatória sem dia e horário/);
 await p.locator('[data-gh-turma]').filter({hasText:'PSA9001'}).getByRole('button',{name:'Editar'}).click();
 await ficha.getByRole('button',{name:'Adicionar encontro'}).click();await ficha.locator('[name=dia]').selectOption('2');await ficha.locator('[name=inicio]').selectOption(String(8*60));
 assert.equal(await ficha.locator('[name=fim]').inputValue(),String(12*60),'fim pela duração dos créditos-aula');
 await ficha.getByRole('button',{name:'Salvar'}).click();await ok('Ficha salva.');
 const prazo=new Date(Date.now()+30*864e5).toISOString().slice(0,10)+'T12:00'; // dia e hora
 await p.getByLabel('Prazo de envio').fill(prazo);await p.getByRole('button',{name:'Liberar aos departamentos'}).click();await ok('Grade liberada aos departamentos.');
 assert.match(await p.locator('.gh-cabecalho').innerText(),/Prazo de envio: \d{2}\/\d{2}\/\d{4} às 12:00/);
 // Docente: participação e ficha; o conflito aparece na hora e o rascunho fica.
 await p.goto(equipe+'/#/servidor/fluxo-grade-docente');
 for(const cod of ['PSA9001','PSA9101']){await p.locator('[data-gh-turma]').filter({hasText:cod}).getByRole('button',{name:'Vou ministrar'}).click();await ok('Participação registrada.');}
 await p.locator('[data-gh-turma]').filter({hasText:'PSA9101'}).getByRole('button',{name:'Preencher ficha'}).click();
 // Optativa vem em branco; ao marcar "Sim", a ficha sugere o oferecimento de 2026/2.
 assert.equal(await ficha.locator('[name=dia]').count(),0);
 await ficha.getByLabel('Sim').check();await ficha.locator('[data-gh-sugerido]').waitFor();
 assert.equal(await ficha.locator('[name=dia]').inputValue(),'3');assert.equal(await ficha.locator('[name=vaga_psicologia]').inputValue(),'30');
 await ficha.locator('[name=dia]').selectOption('2');
 await ficha.locator('[data-gh-problemas]').filter({hasText:'cruza a obrigatória PSA9001'}).waitFor();
 assert.equal(await ficha.getByRole('button',{name:'Salvar'}).isDisabled(),true);
 await ficha.locator('[name=dia]').selectOption('3');
 await ficha.locator('[data-gh-problemas]').waitFor({state:'detached'});
 await ficha.locator('[name=vaga_psicologia]').fill('80');
 await ficha.locator('[data-gh-capacidade]').filter({hasText:'Assistência Acadêmica'}).waitFor(); // aviso de sala, sem bloquear
 for(const [k,v] of [['psicologia','30'],['fora','5'],['intercambistas','2'],['sessenta','1']])await ficha.locator(`[name=vaga_${k}]`).fill(v);
 await ficha.locator('[data-gh-capacidade]').waitFor({state:'hidden'});
 await ficha.getByRole('button',{name:'Salvar'}).click();await ok('Ficha salva.');
 // "Ver como": o mestre vê a tela da outra docente e age por ela; a autoria fica com ele.
 await p.locator('[data-gh-como]').selectOption({label:'PSA · Docente Fictícia Dois'});
 await p.locator('[data-gh-vendo-como]').filter({hasText:'Docente Fictícia Dois'}).waitFor();
 await p.locator('[data-gh-turma]').filter({hasText:'PSA9101'}).getByRole('button',{name:'Vou ministrar',exact:true}).click();await ok('Participação registrada.');
 assert.match(await p.locator('[data-gh-vendo-como]').innerText(),/registrado em seu nome/);
 assert.deepEqual({...await c.db.prepare("SELECT declarado_por_pessoa_id AS por FROM gh_ministrantes WHERE pessoa_id=?1").bind(DOC2).first()},{por:MESTRE});
 await p.locator('[data-gh-como]').selectOption('');await p.locator('[data-gh-vendo-como]').waitFor({state:'detached'});
 // Secretaria: sem pendências, encaminha; depois só consulta.
 await p.goto(equipe+'/#/servidor/fluxo-grade');
 await p.getByRole('button',{name:'Encaminhar',exact:true}).click();await p.getByRole('button',{name:'Confirmar encaminhamento'}).click();
 await ok('Grade do departamento encaminhada');
 assert.match(await p.locator('[data-gh-host]').innerText(),/somente para consulta/);
 assert.deepEqual((await c.db.prepare('SELECT departamento_id,turmas FROM gh_entregas').all()).results,[{departamento_id:PSA,turmas:2}]);
 assert.deepEqual(JSON.parse((await c.db.prepare("SELECT encontros_json FROM gh_turmas WHERE codigo='PSA9101' AND ciclo_id=(SELECT id FROM gh_ciclos WHERE periodo_letivo_id='20272')").first()).encontros_json),[{dia:3,inicio:480,fim:720}]);
 for(const width of [320,1280]){await p.setViewportSize({width,height:900});const largos=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1?[]:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.table-wrap,.table-scroll')).slice(0,8).map(e=>e.tagName+'.'+e.className));assert.deepEqual(largos,[],'sem estouro em '+width+' px');
  if(process.env.GRADIP_GH_SCREENSHOT_DIR)await p.screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,'secretaria-'+width+'.png'),fullPage:true});}
 await p.setViewportSize({width:1280,height:900});
 // Grade dos alunos (GH-R15): sem login, só depois de a Graduação publicar.
 const s=await (await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR'})).newPage();s.setDefaultTimeout(16000);s.on('pageerror',e=>erros.push(e.message));
 await s.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const grade='http://127.0.0.1:4540/#/aluno/grade-aluno';await s.goto(grade);await s.getByText('A grade horária ainda não foi publicada.').waitFor();assert.equal(await s.locator('.gt-aula').count(),0);
 await p.goto(equipe+'/#/servidor/fluxo-grade-consolidacao');await p.getByText('Os alunos ainda não veem a grade').waitFor();
 await p.getByRole('button',{name:'Publicar para os alunos'}).click();if(process.env.GRADIP_GH_SCREENSHOT_DIR)await p.locator('[data-gh-publicacao]').screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,'publicar.png')});
 await p.getByRole('button',{name:'Confirmar publicação'}).click();await ok('Grade publicada para os alunos.');
 await s.reload();await s.getByText('Publicada pelo Serviço de Graduação').waitFor();
 assert.deepEqual(await s.locator('[data-grade-filter=ref] option').allInnerTexts(),['2027/2']);assert.equal(await s.locator('.gt-aula').count(),2);assert.equal(await s.locator('[data-grade-semester="2"]').getAttribute('aria-pressed'),'true');
 if(process.env.GRADIP_GH_SCREENSHOT_DIR)await s.screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,'aluno.png')});
 assert.ok(!(await s.locator('body').innerText()).includes('não oficial'));await s.locator('.gt-aula').first().click();await s.getByText('Publicada pela Graduação').waitFor();
 // 2027/1 (GH-R17 e GH-R16): carrega a planilha, publica e edita durante o semestre.
 const foto=async(nome,alvo=p)=>{if(process.env.GRADIP_GH_SCREENSHOT_DIR)await alvo.screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,nome+'.png')});};
 const linha=cod=>p.locator('[data-gh-turma]').filter({hasText:cod}),publicarDeNovo=async()=>{await p.getByRole('button',{name:/Publicar (para os alunos|de novo)/}).click();await p.getByRole('button',{name:'Confirmar publicação'}).click();await ok('Grade publicada para os alunos.');};
 await p.getByText('Criar outro semestre').click();await p.locator('[data-gh-novo] [name=ano]').fill('2027');await p.locator('[data-gh-novo] [name=semestre]').selectOption('1');await p.getByRole('button',{name:'Criar grade do semestre'}).click();await ok('Grade do semestre criada');
 await foto('1-carregar',p.locator('[data-gh-carga]'));
 await p.getByRole('button',{name:'Carregar a grade dos departamentos'}).click();await ok('Grade dos departamentos carregada: 48 disciplinas');
 await publicarDeNovo();await p.getByText('Em vigor: publicada para os alunos.').waitFor();
 // Fecha uma, muda o horário de outra e abre uma terceira.
 await p.locator('[data-gh-busca]').fill('etologia');assert.equal(await p.locator('[data-gh-turma]:visible').count(),1);
 await linha('PSE1141').getByRole('button',{name:'Fechar turma'}).click();await p.getByRole('button',{name:'Confirmar fechamento'}).click();await p.locator('[data-gh-erro]').filter({hasText:'Informe o motivo'}).waitFor();
 await p.locator('[data-gh-fechamento] [name=motivo]').fill('Docente em licença (fictício)');await foto('2-fechar',p.locator('[data-gh-fechamento]'));
 await p.getByRole('button',{name:'Confirmar fechamento'}).click();await ok('Turma PSE1141 fechada.');await linha('PSE1141').filter({hasText:'Docente em licença'}).waitFor();
 await p.locator('[data-gh-busca]').fill('PSA1709');await linha('PSA1709').getByRole('button',{name:'Editar'}).click();
 await ficha.locator('[name=dia]').first().selectOption('5');await ficha.getByRole('button',{name:'Salvar'}).click();await ok('Ficha salva.');
 await p.locator('[data-gh-abrir] [name=abrir]').selectOption({label:'PSA9101 · Optativa Fictícia (na estrutura atual é oferecida no outro semestre)'});await foto('3-abrir',p.locator('[data-gh-abrir]'));
 await p.getByRole('button',{name:'Abrir turma'}).click();await ficha.filter({hasText:'PSA9101'}).waitFor();assert.ok(await ficha.getByLabel('Sim').isChecked());
 if(!await ficha.locator('[name=dia]').count())await ficha.getByRole('button',{name:'Adicionar encontro'}).click();
 await ficha.locator('[name=dia]').first().selectOption('5');await ficha.locator('[name=inicio]').first().selectOption(String(8*60));await ficha.locator('[name=vaga_psicologia]').fill('30');
 await ficha.getByRole('button',{name:'Salvar'}).click();await ok('Ficha salva.');
 const mudancas=await p.locator('[data-gh-mudancas] li').allInnerTexts();assert.deepEqual(mudancas.map(x=>x.slice(0,7)).sort(),['PSA1709','PSA9101','PSE1141']);assert.ok(mudancas.some(x=>x.includes('horário: de ')&&x.includes('para Sexta')));
 await foto('4-mudancas',p.locator('[data-gh-publicacao]'));await p.locator('[data-gh-busca]').fill('');if(process.env.GRADIP_GH_SCREENSHOT_DIR){await p.screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,'5-tela.png'),fullPage:true});}
 // O aluno só vê a mudança depois de publicar de novo.
 const cods=async()=>(await (await s.request.get('http://127.0.0.1:4540/api/catalogo/grade')).json()).grades.find(g=>g.periodo==='2027/1').turmas.map(x=>x.codigo);
 let vistos=await cods();assert.ok(vistos.includes('PSE1141')&&!vistos.includes('PSA9101'));
 await publicarDeNovo();vistos=await cods();assert.ok(!vistos.includes('PSE1141')&&vistos.includes('PSA9101'));
 await s.goto(grade);await s.reload();await s.locator('[data-grade-filter=ref]').selectOption('2027/1');await foto('6-aluno',s);
 await linha('PSE1141').getByRole('button',{name:'Reabrir'}).click();await ok('Turma PSE1141 reaberta.');
 await p.setViewportSize({width:320,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'sem estouro em 320');
 }catch(e){if(process.env.GRADIP_GH_SCREENSHOT_DIR)await p.screenshot({path:join(process.env.GRADIP_GH_SCREENSHOT_DIR,'falha.png'),fullPage:true});throw e;}
 assert.deepEqual(erros,[]);
});
