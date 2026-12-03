// Jornada no Chromium com os portais compilados, wrapper publicado e D1.
// Google e Drive são simulados; nenhum serviço externo é acessado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {iniciarLocal} from '../../laboratorio/trt-demo/iniciar-local.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../trt/piloto-google-fixture.mjs';
import {prepararBaseRealB7,cadastroFicticio,WEBAPP_B7,VARS_B7} from './portal-fixture.mjs';
import {pdfFicticio,linhasHistorico} from './pdf-ficticio.mjs';
import {servicosGoogle,carregarAdaptador,simples} from '../banco/apoio/google_apps.mjs';
import {criarDemonstracao,MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';
const aluno='http://127.0.0.1:4566',equipe='http://localhost:4567';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('B7 no Chromium: entrada sem cadastro, anexos, identificação, regras, PDF real, quatro etapas e documentos',{timeout:240000},async t=>{
 const google=await fixtureGoogle(),c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST??'/tmp/gradip-b7-portais',cadastro:cadastroFicticio,buscarChaves:google.g.buscar,portaAluno:4566,portaEquipe:4567,dadosReais:true,variaveis:VARS_B7,prepararBanco:prepararBaseRealB7});t.after(()=>c.fechar());
 const sim=servicosGoogle({props:{DESTINOS_PERMITIDOS:'nova.ensaio@usp.br,aluna.ensaio@usp.br'}});sim.arquivos.set('raiz-ficticia-b7',{id:'raiz-ficticia-b7',pasta:true,pai:null,lixeira:false,appProperties:{}});const {N,g}=carregarAdaptador(sim);
 const w=criarDemonstracao({buscarChaves:google.g.buscar}),env={...VARS_B7,AMBIENTE:MARCA_REAL,PORTAL_REAL:'1',LOGIN_EMAIL_ALTERNATIVO:'1',PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',DEMO_PORTAL:'EQUIPE',BANCO:c.db,GOOGLE_CLIENTES:cadastroFicticio.google_client_id,DOMINIOS_PERMITIDOS:'usp.br',PILOTO_CONTAS:cadastroFicticio.email,IMPRESSAO_CHAVE:'impressao-exclusiva-do-laboratorio-local-20261130'};
 const chamar=async(rota,d)=>{const token=await google.token({sub:'execucao-b7-local',email:'adaptador.fixture@usp.br',aud:VARS_B7.ADAPTADOR_AUDIENCIAS,hd:'usp.br'});const r=await w.fetch(new Request(equipe+'/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer '+token,'x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(d)}),env);return r.json();};
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']});t.after(()=>browser.close());
 const erros=[];
 async function pagina(email,sub,url){const ctx=await browser.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});t.after(()=>ctx.close());await instalarGoogleLocal(ctx,await google.token({sub,email,aud:cadastroFicticio.google_client_id,hd:'usp.br'}));
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(['localhost','127.0.0.1'].includes(u.hostname))return r.continue();if(r.request().url()!==WEBAPP_B7)return r.abort();
   const p=JSON.parse(r.request().postData());let resposta;
   if(p.leitura){const z=await chamar('documentos/ler',{execucao_id:crypto.randomUUID(),leitura:p.leitura});assert.equal(z.resposta,'SUCESSO',JSON.stringify(z));const d=z.resultado,bytes=sim.arquivos.get(d.drive_arquivo_id).bytes;resposta={ok:true,documento_id:d.documento_id,sha256:sha(bytes),tamanho_bytes:bytes.length,conteudo_base64:bytes.toString('base64')};}
   else resposta=simples(await N.receberArquivo(g,chamar,()=>crypto.randomUUID(),p));
   await r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(resposta)});
  });
  const page=await ctx.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>erros.push(e.message));await page.goto(url);await page.getByRole('button',{name:'Entrar com Google (ensaio local)'}).first().click();return page;
 }
 const s=await pagina('nova.ensaio@usp.br','nova-b7-ficticia',aluno+'/#/aluno/colacao-form');await s.locator('#colacao-form').waitFor();
 for(const [name,value] of Object.entries({nome_informado:'Aluna Fictícia',numero_usp_informado:'000002',ingresso_ano_informado:'2023',rg_numero:'RG FICTÍCIO',telefone_celular:'11999999999',email_alternativo:'somente.declarado@exemplo.invalid'}))await s.locator('#colacao-form [name='+name+']').fill(value);
 await s.locator('[name=hab-0100]').selectOption('CONCLUIDA');await s.locator('[name=ano-0100]').fill('2026');const rg=pdfFicticio(['RG fictício']),cert=pdfFicticio(['Certidão fictícia']),hist=pdfFicticio(linhasHistorico());
 for(const [tipo,buffer] of [['RG',rg],['CERTIDAO',cert],['HISTORICO_BACH',hist]])await s.locator('[data-col-tipo='+tipo+']').setInputFiles({name:tipo+'.pdf',mimeType:'application/pdf',buffer});
 await s.getByRole('button',{name:'Enviar pedido',exact:true}).click();await s.getByText('Pedido registrado. Guarde o protocolo exibido abaixo.',{exact:true}).waitFor();await s.getByRole('heading',{name:'Envio dos anexos'}).waitFor();
 const pedido=await c.db.prepare('SELECT id,identificacao_estado FROM sol_solicitacoes WHERE tipo_codigo=\'COL\'').first();assert.equal(pedido.identificacao_estado,'PENDENTE');assert.equal((await c.db.prepare("SELECT count(*) n FROM doc_documentos WHERE estado='NO_DRIVE'").first()).n,3);
 // A conta provisória não abre outros formulários nem o cadastro interno.
 const recusado=await s.evaluate(async()=>fetch('/api/operacoes/TRT.PEDIDO.ENVIAR',{method:'POST',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({execucao_id:crypto.randomUUID(),dados:{}})}).then(async r=>({status:r.status,j:await r.json()})));assert.equal(recusado.status,403);assert.equal(recusado.j.erro,'ACESSO_RESTRITO_A_COLACAO');
 const p=await pagina(cadastroFicticio.email,'sujeito-local-ficticio',equipe+'/#/servidor/pessoas');const fila=p.locator('[data-identificacao-host]');await fila.getByRole('heading',{name:/PCG-/}).waitFor();await fila.locator('[name=pessoa_id]').selectOption((await c.db.prepare("SELECT id FROM pes_pessoas WHERE numero_usp='000002'").first()).id);await fila.locator('[name=decisao]').selectOption('VINCULADA');await fila.locator('[name=motivo]').fill('Documentos e titularidade conferidos no ensaio');await fila.getByRole('button',{name:'Registrar decisão'}).click();await fila.getByText('Nenhum pedido aguarda identificação.',{exact:true}).waitFor();
 assert.equal((await c.db.prepare('SELECT identificacao_estado FROM sol_solicitacoes WHERE id=?1').bind(pedido.id).first()).identificacao_estado,'CONFIRMADA');
 await N.ciclo(g,chamar,()=>crypto.randomUUID()); // Recibo e movimentações, sempre no Google simulado.
 await p.goto(equipe+'/#/servidor/diplomas');await p.getByRole('button',{name:'Abrir ficha',exact:true}).click();await p.getByRole('heading',{name:'Dados pessoais e conferência'}).waitFor();
 for(const ckb of await p.locator('[name=conferido]').all())await ckb.check();await p.locator('[name=rg_numero]').fill('RG ATUALIZADO NO ENSAIO');await p.getByRole('button',{name:'Salvar e concluir dados pessoais'}).click();await p.getByRole('heading',{name:'Histórico escolar completo',exact:true}).waitFor();
 const h=(await c.db.prepare("SELECT h.id,c.id curso FROM ins_habilitacoes h JOIN ins_cursos c ON c.id=h.curso_id WHERE h.codigo_jupiter='0100' AND c.codigo_jupiter='47012'").first());
 // O conjunto usa as operações reais do B6 pela sessão da equipe.
 const op=(codigo,dados)=>p.evaluate(async({codigo,dados})=>fetch('/api/operacoes/'+codigo,{method:'POST',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({execucao_id:crypto.randomUUID(),dados})}).then(r=>r.json()),{codigo,dados});
 await c.db.prepare("INSERT INTO ec_curriculos(codigo,curso_id,habilitacao_id,vigente,atualizado_em) VALUES('470120100991',?1,?2,1,'2026-12-01T00:00:00.000Z')").bind(h.curso,h.id).run();
 const regras={id:crypto.randomUUID(),versao:0,habilitacao_id:h.id,curriculo_codigo:'470120100991',versao_regras:'1',vigencia_inicio:null,vigencia_fim:null,selecao_automatica:0,criterio_selecao:null,semestres_minimos:8,semestres_maximos:14,excedente_eletivas_compensa_livres:1,observacao:null,requisitos:[['ELETIVAS_AULA','eletivas',20],['LIVRES_AULA','livres',10]].map(([criterio,tipo,valor])=>({id:crypto.randomUUID(),criterio,rotulo:criterio,campo:'creditosPorTipo.'+tipo+'.aula',operador:'>=',valor,obrigatorio:1,unidade:'créditos',descricao:criterio})),disciplinas:[],grupos:[]};
 assert.equal((await op('RC.CONJUNTO.SALVAR',regras)).resposta,'SUCESSO');assert.equal((await op('RC.CONJUNTO.ATIVAR',{id:regras.id,versao:1})).resposta,'SUCESSO');
 await p.locator('[name=habilitacao]').check();await p.getByRole('button',{name:'Ler PDF e registrar análise'}).click();await p.getByRole('heading',{name:/— APTO/}).waitFor();const analise=await c.db.prepare('SELECT dados_extraidos_json,resultado FROM dip_analises_historico').first();assert.equal(analise.resultado,'APTO');assert.equal(JSON.parse(analise.dados_extraidos_json).semestresValidos,8);assert.equal((await c.db.prepare('SELECT cumpre_requisitos FROM dip_habilitacoes').first()).cumpre_requisitos,null);
 await p.locator('[name=analise]').check();await p.getByRole('button',{name:'Confirmar análises selecionadas'}).click();await p.getByText('confirmada pela equipe',{exact:false}).waitFor();await p.getByRole('button',{name:'Concluir esta etapa',exact:true}).click();await p.getByRole('heading',{name:'Participação na colação',exact:true}).waitFor();
 await p.locator('[data-dip-form=habilitacao] [name=valor]').selectOption('true');await p.locator('[data-dip-form=habilitacao] [name=motivo]').fill('Presença conferida no ensaio');await p.getByRole('button',{name:'Registrar conferência',exact:true}).click();await p.getByRole('button',{name:'Concluir esta etapa',exact:true}).click();await p.getByRole('heading',{name:'Expedição do diploma',exact:true}).waitFor();
 await p.locator('[data-dip-form=habilitacao] [name=valor]').selectOption('true');await p.locator('[name=data_expedicao]').fill('2026-12-03');await p.locator('[data-dip-form=habilitacao] [name=motivo]').fill('Expedição conferida no ensaio');await p.getByRole('button',{name:'Registrar conferência',exact:true}).click();await p.getByText('Diploma: emitido',{exact:false}).waitFor();
 for(const q of [s,p])for(const width of [320,1280])for(const theme of ['light','dark']){await q.setViewportSize({width,height:900});await q.evaluate(theme=>globalThis.GradipTheme.setPreference(theme),theme);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'sem rolagem lateral '+width);}
 assert.deepEqual(erros,[]);assert.deepEqual((await c.db.prepare('PRAGMA foreign_key_check').all()).results,[]);assert.ok(sim.conta.enviados>=1,'recibo executado apenas no Gmail simulado');
});
