// Nenhuma tela dos portais publicados pode falar em teste, ensaio, prévia ou
// dados fictícios (pedido de 24/12/2026). Percorre as rotas dos dois portais com
// as variáveis da publicação, antes e depois do login, e lê o texto visível, o
// título, a descrição e os rótulos. Pessoas, Google e D1 são fictícios e locais.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {RAIZ} from '../trt-demo/construir.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {prepararBaseRealB7,cadastroFicticio,VARS_B7} from '../../tests/colacao/portal-fixture.mjs';
import {VARS_FIXAS} from './portais.mjs';
import {modulos} from '../../src/modules/catalog.js';
import {secoesAluno} from '../../src/modules/aluno-secoes.js';

const PROIBIDO=/\btestes?\b|ensaio|prot[óo]tipo|\bbeta\b|demonstra|fict[íi]ci|homologaç|laborat[óo]rio|simulad|experimental|pr[ée]via (?:visual|da planilha|conceitual)|n[ãa]o oficial|Exemplo [A-L]\b/i;
// Nomes e e-mails da base local, e o botão de login que substitui o do Google.
const DA_FIXTURE=/(?:Aluna|Docente|Pessoa Administradora|Pessoa) Fictícia|Serviço fictício|(?:aluna|mestre|setor)\.ensaio@usp\.br|Entrar com Google \(ensaio local\)/g;

test('Portais publicados: nenhuma tela fala em teste, ensaio, prévia ou dados fictícios',{timeout:240000},async t=>{
 const f=await fixtureGoogle(),{AMBIENTE:_,...fixas}=VARS_FIXAS;
 const c=await iniciarLocal({saida:process.env.GRADIP_DEMO_DIST,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,portaAluno:4588,portaEquipe:4589,dadosReais:true,variaveis:{...VARS_B7,...fixas},prepararBanco:async db=>{
  await prepararBaseRealB7(db);
  // Trancamento parcial sem período; os demais abertos.
  await db.prepare("UPDATE ins_servicos SET regime='CONTINUO',ativo=1 WHERE modulo_codigo IN('trt','hab','exc','busp','col')").run();
 }});t.after(()=>c.fechar());
 if(process.env.GRADIP_DEMO_DIST)for(const p of ['aluno','equipe'])assert.ok(!existsSync(join(process.env.GRADIP_DEMO_DIST,p,'__beta_fallback')),'reserva da demonstração fora do portal real');
 const {chromium}=createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS??RAIZ,'package.json'))('playwright'),b=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});t.after(()=>b.close());
 const achados=[],erros=[];
 for(const [publico,base,conta,entrada] of [['aluno','http://127.0.0.1:4588',{sub:'aluna-textos',email:'aluna.ensaio@usp.br'},'trancamento-total'],['servidor','http://localhost:4589',{sub:'sujeito-local-ficticio',email:cadastroFicticio.email},'pessoas']]){
  const ctx=await b.newContext({viewport:{width:1440,height:1000}});await instalarGoogleLocal(ctx,await f.token({...conta,aud:cadastroFicticio.google_client_id}));
  await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  const p=await ctx.newPage();p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(e.message));
  const ler=async onde=>{
   const linhas=await p.evaluate(()=>[document.title,...document.body.innerText.split('\n'),...['placeholder','aria-label','title','alt','content'].flatMap(a=>[...document.querySelectorAll('['+a+']')].map(e=>e.getAttribute(a)))]);
   for(const l of new Set(linhas))if(PROIBIDO.test(l.replace(DA_FIXTURE,'')))achados.push(`${publico} ${onde}: ${l.trim().slice(0,160)}`);
  };
  const ir=async id=>{await p.goto(`${base}/#/${publico}/${id}`);await p.locator('#main-content').waitFor();await p.waitForLoadState('networkidle');};
  await ir(entrada);await ler('antes do login');
  await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).first().click();await p.locator('[data-account-host]').getByText(publico==='aluno'?'Aluna':'Pessoa').first().waitFor();
  const rotas=new Set([...modulos.map(m=>m.id),...(publico==='aluno'?secoesAluno.map(s=>s.view):[])]);
  for(const id of rotas){await ir(id);await ler(id);}
  await ir(publico==='aluno'?'painel-solicitacoes':'pessoas');await p.locator('[data-action=open-help]').first().click();await p.getByRole('dialog').waitFor();await ler('Ajuda');await p.keyboard.press('Escape');
  if(publico==='aluno'){
   await ir('grade-aluno');await p.getByText('A grade horária ainda não foi publicada.').waitFor();
   // Sem período cadastrado, o formulário fica indisponível (decisão de 24/12/2026).
   await ir('painel-solicitacoes');const parcial=p.locator('[data-aluno-servico][data-id="trancamento-parcial"]');await parcial.filter({hasText:'Indisponível'}).waitFor({state:'attached'});assert.equal(await parcial.getAttribute('aria-disabled'),'true');
  }else assert.equal(await p.locator('a.nav-item[href$="/auditoria"]:not([data-acesso-oculto])').count(),0);
  await ctx.close();
 }
 assert.deepEqual(achados,[]);assert.deepEqual(erros,[]);
});
