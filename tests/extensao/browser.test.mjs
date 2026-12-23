// GRADIP Bridge no Chromium, com o Portal e o Júpiter simulados neste
// computador nos endereços verdadeiros (nenhum pedido sai para a internet).
// Prova o que só o navegador decide: envio do cookie SameSite=Strict, origem
// da extensão, CSP, leitura do quadro do histórico e troca de sessão.
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {montar} from '../../extensao/montar.mjs';
import {BRIDGE_ID,BRIDGE_ORIGEM,BRIDGE_ROTAS} from '../../shared/bridge.mjs';
import {PARSER_VERSION,ENGINE_VERSION} from '../../shared/historico/regras.mjs';
import {URLS} from '../../laboratorio/pessoas-reais/portais.mjs';
import {alunoFicticio,pdfDe,regraFicticia} from './apoio/historico-ficticio.mjs';

const PORTAL=URLS.EQUIPE,JUPITER='https://uspdigital.usp.br/jupiterweb/';
const FOTOS=process.env.BRIDGE_FOTOS;// pasta para prints, só quando pedida
let dir,servidor,ctx,jupiter,painel;
const estado={conta:'conta-1',leitor:PARSER_VERSION,jupiterLogado:true,pdf:null,pedidos:[],pdfs:0};
const contaFicticia=()=>({referencia:estado.conta,nome:'Pessoa Fictícia',email:'pessoa.ficticia@exemplo.invalid',vinculos:[{tipo:'SERVIDOR',setor_nome:'Serviço de Graduação'}]});
const tela=t=>painel.locator('#tela').getByText(t);
const historico=()=>JUPITER+'historicoEscolar?codmnu=4756';

before(async()=>{
 dir=mkdtempSync(join(tmpdir(),'gradip-bridge-nav-'));montar(join(dir,'ext'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=ficticio.invalid','-keyout',join(dir,'k.pem'),'-out',join(dir,'c.pem')],{stdio:'ignore'});
 servidor=createServer({key:readFileSync(join(dir,'k.pem')),cert:readFileSync(join(dir,'c.pem'))},(q,r)=>{
  const host=q.headers.host.split(':')[0],u=new URL(q.url,'https://'+host),html=(t,c={})=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8',...c});r.end('<!doctype html><meta charset="utf-8">'+t);};
  if(host===new URL(PORTAL).hostname){
   if(u.pathname==='/entrar')return html('<h1>Portal fictício, conectado</h1>',{'set-cookie':'__Host-gradip_sessao=token-ficticio; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict'});
   if(u.pathname==='/sair')return html('<h1>Portal fictício, saiu</h1>',{'set-cookie':'__Host-gradip_sessao=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'});
   if(!u.pathname.startsWith('/api/'))return html('<h1>Portal fictício</h1>');
   let corpo='';q.on('data',x=>corpo+=x).on('end',()=>{
    estado.pedidos.push({metodo:q.method,rota:u.pathname,origem:q.headers.origin,cabecalho:q.headers['x-gradip-requisicao'],corpo});
    const json=(s,j)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(j));};
    if(q.headers.origin!==BRIDGE_ORIGEM||!BRIDGE_ROTAS.includes(u.pathname))return json(403,{erro:'ORIGEM_NAO_PERMITIDA'});
    if(!/__Host-gradip_sessao=token-ficticio/.test(q.headers.cookie??''))return json(401,{erro:'SESSAO_AUSENTE'});
    if(u.pathname==='/api/sessao/consultar')return json(200,{resposta:'SUCESSO',conta:contaFicticia()});
    json(200,{resposta:'SUCESSO',resultado:{leitor:estado.leitor,motor:ENGINE_VERSION,conjuntos:[regraFicticia(),regraFicticia({id:'psi',habilitacao_codigo:'0000'})]}});
   });return;
  }
  if(u.pathname.endsWith('/historicoescolarListarGrupo')){
   if(!estado.jupiterLogado)return html('<script>/* Sua sessão expirou! Conecte-se novamente. */</script><a href="webLogin.jsp?url=x">Entrar</a>');
   estado.pdfs++;r.writeHead(200,{'content-type':'application/pdf'});return r.end(Buffer.from(estado.pdf));
  }
  if(u.pathname==='/jupiterweb/vazio')return html('<h1>Júpiter fictício</h1><p>Sem histórico.</p>');
  html(`<h1>Júpiter fictício</h1><form onsubmit="window.__alterou=1"><button onclick="window.__alterou=1">Gravar</button></form><iframe width="600" height="500" src="historicoescolarListarGrupo?Gcodpes_1=00000000&Gnompes_1=Aluna+Ficticia"></iframe>`);
 });
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
 ctx=await chromium.launchPersistentContext(join(dir,'perfil'),{headless:true,...(exe?{executablePath:exe}:{channel:'chromium'}),viewport:{width:400,height:900},deviceScaleFactor:FOTOS?2:1,colorScheme:'dark',ignoreHTTPSErrors:true,
  args:['--no-sandbox',`--disable-extensions-except=${join(dir,'ext')}`,`--load-extension=${join(dir,'ext')}`,'--ignore-certificate-errors','--no-proxy-server',`--host-resolver-rules=MAP * 127.0.0.1:${servidor.address().port}`]});
 estado.pdf=pdfDe(alunoFicticio({emCurso:true}));
 jupiter=await ctx.newPage();await jupiter.goto(historico());
 // No uso real o painel fica ao lado da aba. Aqui ele abre como página, e a
 // aba "ativa" que ele enxerga é a do Júpiter.
 painel=await ctx.newPage();painel.erros=[];painel.on('pageerror',e=>painel.erros.push(e.message));painel.on('console',m=>{if(m.type()==='error'&&!/status of 40[13]/.test(m.text()))painel.erros.push(m.text());});
 await painel.addInitScript(base=>{const original=chrome.tabs.query.bind(chrome.tabs);chrome.tabs.query=q=>q.active?original({url:(window.__naFrente??base)+'*'}):original(q);},JUPITER);
 await painel.goto(`chrome-extension://${BRIDGE_ID}/painel.html`);
});
after(async()=>{await ctx?.close();servidor?.closeAllConnections();servidor?.close();rmSync(dir,{recursive:true,force:true});});
const foto=async nome=>{if(FOTOS)await painel.screenshot({path:join(FOTOS,nome+'.png'),fullPage:true});};

test('Bridge no navegador: sem sessão pede o portal; com o portal aberto, entra sozinha',{timeout:60000},async()=>{
 await tela('Entre no portal').waitFor();assert.equal(await painel.locator('#setor').textContent(),'Não conectado');assert.equal(await tela('Conferir requisitos').count(),0);await foto('1-entrar');
 // Com o portal na frente e sem login, o botão responde em vez de parecer morto.
 const portal=await ctx.newPage();await portal.goto(PORTAL+'/');await painel.evaluate(u=>{window.__naFrente=u;},PORTAL+'/');
 await painel.getByRole('button',{name:'Entrar com o e-mail USP'}).click();await tela(/ainda não encontrei o seu login/).waitFor();await painel.evaluate(()=>{delete window.__naFrente;});
 await portal.goto(PORTAL+'/entrar');await portal.close();
 await tela('O que você quer fazer?').waitFor();assert.equal(await painel.locator('#setor').textContent(),'Serviço de Graduação do IPUSP');
 await tela('Histórico aberto nesta aba').waitFor();await foto('2-inicio');
});
test('Bridge no navegador: confere o histórico aberto, abre as disciplinas e não manda nada do aluno ao portal',{timeout:60000},async()=>{
 await painel.getByRole('button',{name:'Conferir agora'}).click();await tela('NÃO APTO').waitFor();
 await tela('Aluna Fictícia da Silva').waitFor();await tela('Faltam 2 requisitos para se formar.').waitFor();await tela('Possível concluinte.').waitFor();await tela('O sistema pode errar. Recomendo conferência manual.').waitFor();await foto('3-resultado');
 const eletivas=painel.getByRole('button',{name:/Optativas eletivas/});assert.match(await eletivas.textContent(),/faltam 4 de aula/);assert.equal(await painel.locator('.detalhe:visible').count(),0);await eletivas.click();assert.equal(await eletivas.getAttribute('aria-expanded'),'true');
 for(const t of ['Contaram (2)','Em curso (1)','Não contaram (1)'])await tela(t).waitFor();await foto('4-disciplinas');
 assert.equal(await painel.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'sem rolagem lateral');
 assert.equal(await jupiter.evaluate(()=>window.__alterou),undefined,'nada foi clicado nem enviado no Júpiter');
 const enviados=estado.pedidos.map(p=>p.corpo).join('\n');assert.ok(!/00000000(?!-)|Fict|PSX|47012/.test(enviados.replace(/"execucao_id":"[^"]+"/g,'')),enviados);
 for(const p of estado.pedidos){assert.ok(BRIDGE_ROTAS.includes(p.rota),p.rota);assert.equal(p.origem,BRIDGE_ORIGEM);assert.equal(p.metodo,'POST');}
});
test('Bridge no navegador: duas habilitações viram guias; versão diferente do portal avisa',{timeout:60000},async()=>{
 estado.leitor='HistoricoParser-v9.9.9';estado.pdf=pdfDe(alunoFicticio({emCurso:true}),alunoFicticio({completo:true,habilitacao:'0',nomeHabilitacao:'Psicologia'}));
 await painel.getByRole('button',{name:'Conferir outro histórico'}).click();await painel.getByRole('button',{name:'Conferir o histórico aberto'}).click();
 await tela(/versões diferentes/).waitFor();const psi=painel.getByRole('button',{name:/^Psicólogo/});assert.match(await psi.textContent(),/✓ APTO/);await psi.click();await tela('Cumpre os requisitos cadastrados no portal.').waitFor();
 estado.leitor=PARSER_VERSION;await foto('5-duas-habilitacoes');
});
test('Bridge no navegador: Júpiter sem sessão, tela sem histórico e PDF escolhido à mão',{timeout:60000},async()=>{
 estado.jupiterLogado=false;await painel.getByRole('button',{name:'Conferir outro histórico'}).click();await painel.getByRole('button',{name:'Conferir o histórico aberto'}).click();
 await tela('Entre no Júpiter').waitFor();await tela('A extensão não vê nem guarda a sua senha.').waitFor();await foto('6-jupiter');
 estado.jupiterLogado=true;await jupiter.goto(JUPITER+'vazio');await painel.getByRole('button',{name:'Já gerei, conferir'}).click();await tela('Não encontrei um histórico aberto nesta aba.').waitFor();
 const antes=estado.pdfs;await painel.locator('input[type=file]').setInputFiles({name:'historico.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdfDe(alunoFicticio({completo:true})))});
 await tela('Cumpre os requisitos cadastrados no portal.').waitFor();assert.equal(estado.pdfs,antes);
});
test('Bridge no navegador: trocar de conta ou sair do portal apaga o resultado',{timeout:60000},async()=>{
 estado.conta='conta-2';await painel.evaluate(()=>window.dispatchEvent(new Event('focus')));await tela('O que você quer fazer?').waitFor();assert.equal(await tela('Aluna Fictícia da Silva').count(),0);
 const portal=await ctx.newPage();await portal.goto(PORTAL+'/sair');await tela('Entre no portal').waitFor();await portal.close();assert.equal(await painel.locator('#setor').textContent(),'Não conectado');
 assert.deepEqual(painel.erros,[]);
});
