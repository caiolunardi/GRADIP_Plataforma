// Ponto de partida das telas da etapa 1B dos chamados: o portal local com as
// duas chaves, a chefia da Graduação, a equipe e a Contabilidade em exercício,
// pedidos de todos os serviços e a virada gravada. Só pessoas inventadas.
import {iniciarLocal} from '../trt-demo/iniciar-local.mjs';
import {fixtureGoogle,instalarGoogleLocal} from '../../tests/trt/piloto-google-fixture.mjs';
import {criarSemeador} from '../../tests/banco/apoio/ate_filas.mjs';
import {fixture,loteFicticio,cadastroFicticio} from './fixture-local.mjs';
import {planejar,hash,sqlInicio,sqlLimpeza,montarCarga,sqlFecho,conferirCarga,idEstavel} from './importacao.mjs';

export const ATENDE={'gerenciador-trancamento':2,'gerenciador-trancamento-parcial':2,'gerenciador-exclusao':2,'gerenciador-habilitacoes':2,'gerenciador-intercambio':2,'gerenciador-busp':2,diplomas:2};
export const PESSOAS={ana:['Ana Fictícia','chefia.ensaio@usp.br','GRADIP',ATENDE],bruno:['Bruno Fictício','servidor.ensaio@usp.br','GRADIP',ATENDE],carla:['Carla Fictícia','servidora.ensaio@usp.br','GRADIP',{'gerenciador-trancamento':2,'gerenciador-habilitacoes':2}],elisa:['Elisa Fictícia','contabil.ensaio@usp.br','CTBF',{'painel-financeiro':2}],fabio:['Fábio Fictício','financeiro.ensaio@usp.br','CTBF',{'painel-financeiro':2}]};
export const id=k=>idEstavel('filas-'+k);
export const dia=(n,base)=>new Date(Date.parse(base)+n*86400000).toISOString();
const INI='2026-12-01T00:00:00.000Z';

async function preparar(db,agora){
 const z=await fixture({db}),plano=planejar(loteFicticio,await z.retrato(),{emailMestre:cadastroFicticio.email,loteHash:hash(JSON.stringify(loteFicticio))});
 await z.run(sqlInicio(plano));await z.run(sqlLimpeza(plano));await z.run(montarCarga(plano));conferirCarga(plano,await z.retrato());await z.run(sqlFecho(plano));
 const r=(sql,...v)=>db.prepare(sql).bind(...v).run();
 await r("INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) VALUES(?1,'CTBF','Contabilidade fictícia','IPUSP','ADMINISTRATIVO',?2,?2)",id('CTBF'),INI);
 const setor={GRADIP:(await db.prepare("SELECT id FROM ins_unidades WHERE sigla='GRADIP'").first()).id,CTBF:id('CTBF')};
 for(const [k,[nome,email,s]] of Object.entries(PESSOAS)){
  await r("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?1,?2,?3,'EQUIPE',?4,?4)",id(k),nome,nome.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),INI);
  await r("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'INSTITUCIONAL',1,'EQUIPE',?3)",email,id(k),INI);
  await r("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'SERVIDOR',?3,'EQUIPE',?4)",id('v'+k),id(k),setor[s],INI);
  await r("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,dominio_hospedado,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE',?2,?3,'usp.br',?4,'MANUAL',?5,?5)",id('i'+k),'filas-'+k,email,id(k),INI);
 }
 await db.batch(["CREATE TABLE teste_relogio (agora TEXT NOT NULL)","CREATE TRIGGER teste_relogio_na_marca AFTER INSERT ON sis_execucoes_em_curso WHEN EXISTS (SELECT 1 FROM teste_relogio) BEGIN UPDATE sis_execucoes_em_curso SET iniciada_em = (SELECT agora FROM teste_relogio) WHERE execucao_id = NEW.execucao_id; END",`INSERT OR IGNORE INTO ins_periodos_letivos(id,ano,semestre,criado_em) VALUES('20271',2027,1,'${INI}')`,"UPDATE col_configuracao SET periodo_letivo_id='20271' WHERE id=1","UPDATE busp_configuracao SET email_financeiro='contabilidade@exemplo.invalid' WHERE id=1"].map(x=>db.prepare(x)));
 await r('INSERT INTO teste_relogio VALUES(?1)',agora);
 return setor;
}

// Abre o portal, entra como cada pessoa e deixa a configuração inicial pronta
// pelas operações de verdade (permissões, chefias, setor da Contabilidade).
export async function portalComFilas({t,chromium,portas,saida=process.env.GRADIP_DEMO_DIST,virada=true,chave=true,executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}){
 let relogio=new Date(Date.parse(new Date().toISOString().slice(0,10)+'T14:00:00.000Z')).toISOString(),setor;
 const agora=()=>relogio,f=await fixtureGoogle({agora}),equipe=`http://localhost:${portas[1]}`,erros=[];
 const c=await iniciarLocal({saida,cadastro:cadastroFicticio,buscarChaves:f.g.buscar,dadosReais:true,agora,portaAluno:portas[0],portaEquipe:portas[1],variaveis:{CHAMADOS_1A:'observacao',...(chave?{CHAMADOS_1B:'ligada'}:{})},prepararBanco:async db=>{setor=await preparar(db,relogio);}});t.after(()=>c.fechar());
 const b=await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});t.after(()=>b.close());
 const entrar=async(quem,{rota='central-notificacoes',viewport={width:1366,height:768}}={})=>{
  const conta=quem==='mestre'?{sub:'sujeito-local-ficticio',email:cadastroFicticio.email}:{sub:'filas-'+quem,email:PESSOAS[quem][1]};
  const ctx=await b.newContext({viewport,locale:'pt-BR',timezoneId:'America/Sao_Paulo'});await instalarGoogleLocal(ctx,await f.token({...conta,aud:cadastroFicticio.google_client_id}));
  await ctx.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  const p=await ctx.newPage();p.setDefaultTimeout(16000);p.on('pageerror',e=>erros.push(quem+': '+e.message));p.ops=[];p.on('request',r=>{const m=r.url().match(/\/api\/operacoes\/(.+)$/);if(m)p.ops.push([m[1],JSON.parse(r.postData())]);});
  p.on('dialog',x=>{p.dialogo=x.message();void (p.recusar?x.dismiss():x.accept());});
  await p.goto(`${equipe}/#/servidor/${rota}`);await p.getByRole('button',{name:'Entrar com Google (ensaio local)'}).first().click();await p.locator('.sidebar .nav-item:not([data-acesso-oculto])').first().waitFor({state:'attached'}).catch(async e=>{throw new Error(`${quem} não entrou: ${erros.join(' | ')} ${(await p.locator('body').innerText()).slice(0,500)} ${JSON.stringify(p.ops.map(x=>x[0]))} ${e.message}`);});return p;
 };
 const api=async(p,codigo,dados,exec)=>{const r=await p.evaluate(async([codigo,dados,exec])=>{const r=await fetch('/api/operacoes/'+codigo,{method:'POST',credentials:'include',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify({execucao_id:exec??crypto.randomUUID(),dados})});return {status:r.status,...await r.json()};},[codigo,dados,exec]);return r;};
 const certo=async(p,codigo,dados)=>{const r=await api(p,codigo,dados);if(r.resposta!=='SUCESSO')throw new Error(codigo+' '+JSON.stringify(r));return r.resultado;};
 const m=await entrar('mestre',{rota:'pessoas'});let n=0;const novo=()=>id('n'+(++n));
 for(const [k,[,,,regras]] of Object.entries(PESSOAS))await certo(m,'ACE.PORTAL.CONFIGURAR',{id:id(k),tipo:'PESSOA',regras,versao:0,config_nova_id:novo()});
 await certo(m,'ACE.PORTAL.CONFIGURAR',{id:(await c.db.prepare('SELECT pessoa_id AS p FROM ace_identidades WHERE email_login=?1').bind(cadastroFicticio.email).first()).p,tipo:'PESSOA',regras:ATENDE,versao:0,config_nova_id:novo()}).catch(()=>{});
 await certo(m,'ATE.SERVICO.SETOR',{servico:'BUSP.FINANCEIRO',unidade_id:setor.CTBF,id:novo(),versao:0});
 for(const [k,s] of [['ana','GRADIP'],['elisa','CTBF']])await certo(m,'ATE.CHEFIA.GRAVAR',{acao:'CONCEDER',id:novo(),versao:0,unidade_id:setor[s],pessoa_id:id(k),nome_exibido:'Chefia fictícia',inicio:null,fim:null});
 const titular=(await c.db.prepare('SELECT pessoa_id AS p FROM ace_identidades WHERE pessoa_id IS NOT NULL ORDER BY email_login LIMIT 1').first()).p;
 const semear=criarSemeador({db:c.db,novo,titular,agora:relogio});
 const virar=async ligada=>{const v=(await c.db.prepare('SELECT coalesce(max(versao),0) AS v FROM ate_viradas').first()).v;return certo(m,'ATE.VIRADA.GRAVAR',{ligada,versao:v});};
 if(virada&&chave)await virar(true);
 return {c,db:c.db,b,m,entrar,api,certo,novo,semear,virar,setor,erros,equipe,agora,andar:async quando=>{relogio=quando;await c.db.prepare('UPDATE teste_relogio SET agora=?1').bind(quando).run();}};
}
