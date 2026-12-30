// Grava a jornada do D1 local com Google simulado, como reserva identificada.
// Sem acesso externo, sem dados pessoais, sem credencial institucional.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {iniciarLocal} from './iniciar-local.mjs';
import {RAIZ} from './construir.mjs';
import {sqlConfirmacao} from './cadastro-google.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
const destino=resolve(process.argv[2]??join(RAIZ,'test-results/congregacao-video'));mkdirSync(destino,{recursive:true});
const require=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json')),{chromium}=require('playwright');
const f=await fixtureGoogle(),c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST??join(RAIZ,'dist/congregacao'),cadastro:f.cadastro,buscarChaves:f.g.buscar});
let browser,context;
try{
 browser=await chromium.launch({headless:true,slowMo:180,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
 context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:destino,size:{width:1440,height:900}}});
 await instalarGoogleLocal(context,await f.token());
 await context.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await context.newPage(),video=p.video(),pausa=()=>p.waitForTimeout(2400);
 await p.goto(c.urls.aluno);await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).waitFor();await pausa();await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await p.locator('#trt-form').waitFor();
 await c.db.batch(sqlConfirmacao(f.cadastro).map(q=>c.db.prepare(q)));
 await pausa();
 await p.locator('[name=justificativa]').fill('Pedido fictício para demonstrar o atendimento integrado do Serviço de Graduação.');await pausa();await p.locator('[name=confirmou]').check();await pausa();
 await p.getByRole('button',{name:'Enviar pedido de trancamento total',exact:true}).click();await p.locator('[data-trt-receipt]').waitFor();await pausa();
 await p.goto(c.urls.equipe);await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).click();await p.locator('[data-trt-resultados] .ger-cartao').first().waitFor();await pausa();await p.locator('[data-trt-resultados] .ger-cartao').first().click();await p.locator('[data-trt-detail]').waitFor();await pausa();
 await p.getByRole('radio',{name:/Deferir/}).check();await pausa();await p.getByRole('checkbox',{name:/Avisar o aluno por e-mail/}).uncheck();await pausa();await p.getByRole('button',{name:'Salvar',exact:true}).click();await p.getByText('Pedido deferido sem aviso por e-mail',{exact:false}).waitFor();await pausa();await p.getByRole('button',{name:'Fechar',exact:true}).click();await p.locator('[data-trt-detail]').waitFor({state:'hidden'});await p.locator('[data-trt-filter]').selectOption('CONCLUIDO');await p.locator('[data-trt-resultados] .ger-cartao').first().waitFor();await pausa();
 await p.goto(c.urls.aluno);await p.locator('#trt-form').waitFor();await p.getByRole('heading',{name:'Meus pedidos de trancamento total'}).scrollIntoViewIfNeeded();await pausa();
 const fim=await c.db.prepare("SELECT count(*) n FROM sol_solicitacoes WHERE estado_codigo='CONCLUIDO' AND tipo_codigo='TRT'").first();if(fim.n!==1)throw new Error('Conclusão não conferida.');
 await context.close();context=null;const arquivo=await video.path();writeFileSync(join(destino,'gravacao.json'),JSON.stringify({arquivo,origem:'GRAVACAO_LOCAL_DO_FLUXO_REAL',dados:'FICTICIOS',autenticacao:'PROTOCOLO_LOCAL_CHAVES_FICTICIAS',banco:'D1_LOCAL',pedido_concluido:true,email_enviado:false},null,2));console.log(JSON.stringify({gravacao:'OK',arquivo}));
}finally{if(context)await context.close();if(browser)await browser.close();await c.fechar();}
