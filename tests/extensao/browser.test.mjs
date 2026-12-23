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
import {CSP} from '../../laboratorio/trt-demo/worker.mjs';
import {alunoFicticio,pdfDe,regraFicticia} from './apoio/historico-ficticio.mjs';

const PORTAL=URLS.EQUIPE,JUPITER='https://uspdigital.usp.br/jupiterweb/';
const FOTOS=process.env.BRIDGE_FOTOS;// pasta para prints, só quando pedida
let dir,servidor,ctx,fundo,jupiter,abaPortal;
const estado={conta:'conta-1',leitor:PARSER_VERSION,jupiterLogado:true,pdf:null,porHabilitacao:{},pedidos:[],pdfs:[],dwr:[],erros:[]};
const contaFicticia=()=>({referencia:estado.conta,nome:'Pessoa Fictícia',email:'pessoa.ficticia@exemplo.invalid',vinculos:[{tipo:'SERVIDOR',setor_nome:'Serviço de Graduação'}]});
const historico=()=>JUPITER+'historicoEscolar?codmnu=4756';
// O quadro da janela flutuante numa aba; some quando ela fecha.
const quadro=aba=>aba.frames().find(f=>f.url()===`chrome-extension://${BRIDGE_ID}/painel.html`);
async function esperar(f,texto='condição'){const fim=Date.now()+12000;for(;;){const v=await f();if(v)return v;if(Date.now()>fim)throw new Error('Não aconteceu: '+texto);await new Promise(ok=>setTimeout(ok,60));}}
const tela=(aba,t)=>quadro(aba).locator('#tela').getByText(t);
const botao=(aba,name)=>quadro(aba).getByRole('button',{name});
const caixa=aba=>quadro(aba).frameElement().then(e=>e.boundingBox());
// A janela muda de altura junto com o conteúdo: clica depois que ela assentou,
// senão o Playwright mira onde o botão estava.
async function clicar(aba,name){
 let antes='';await esperar(async()=>{const c=await caixa(aba),dentro=await quadro(aba).evaluate(()=>innerHeight),agora=JSON.stringify(c),ok=agora===antes&&Math.abs(c.height-dentro)<1;antes=agora;return ok;},'janela parada');
 await (typeof name==='string'||name instanceof RegExp?botao(aba,name):name).click();
}
// Fechar destrói o quadro que recebeu a tecla ou o clique. Se ele some antes de o
// Chromium confirmar a entrada, essa confirmação nunca chega e o Playwright espera
// até o limite, com a janela já fechada. O que se confere é a janela ter fechado.
async function fechaCom(aba,acao,texto){
 let falha;acao().catch(e=>{falha=e;});
 await esperar(()=>!quadro(aba),texto).catch(e=>{throw falha??e;});
}
// O Playwright não alcança a barra do navegador: dispara o clique do ícone.
const icone=aba=>fundo.evaluate(async u=>{const [t]=await chrome.tabs.query({url:u});chrome.action.onClicked.dispatch(t);},aba.url().split('?')[0].split('#')[0]+'*');
const abrir=async aba=>{await icone(aba);await esperar(()=>quadro(aba),'janela aberta');};
// Resposta do Júpiter no formato do DWR, com acentos escapados.
const js=v=>v===null?'null':v instanceof Date?`new Date(${v.getTime()})`:Array.isArray(v)?`[${v.map(js)}]`:typeof v==='object'?`{${Object.entries(v).map(([k,x])=>k+':'+js(x))}}`:typeof v==='string'?JSON.stringify(v).replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')):String(v);
const dwr=v=>`throw 'allowScriptTagRemoting is false.';\r\n(function(){\r\nvar r=window.dwr._[0];\r\n//#DWR-REPLY\r\nr.handleCallback("1","0",${js(v)});\r\n})();\r\n`;
const PROGRAMAS=[{codpgm:1,nomabvclg:'EP',codclg:3,stapgm:'E',nompes:'Aluna Fictícia da Silva'},{codpgm:3,nomabvclg:'IP',codclg:47,stapgm:'A',nompes:'Aluna Fictícia da Silva'}];
const HABILITACOES=[{codcur:47012,nomcur:'Psicologia',codhab:0,nomhab:'Psicologia',inicio:'01/02/2022',dtafim:'',tipenchab:null},{codcur:47012,nomcur:'Psicologia',codhab:100,nomhab:'Psicologia - Bacharelado',inicio:'01/07/2025',dtafim:null,tipenchab:null},{codcur:47012,nomcur:'Psicologia',codhab:200,nomhab:'Psicologia - Licenciatura',inicio:'01/02/2023',dtafim:'10/12/2024',tipenchab:'Desistência'}];

before(async()=>{
 dir=mkdtempSync(join(tmpdir(),'gradip-bridge-nav-'));montar(join(dir,'ext'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=ficticio.invalid','-keyout',join(dir,'k.pem'),'-out',join(dir,'c.pem')],{stdio:'ignore'});
 servidor=createServer({key:readFileSync(join(dir,'k.pem')),cert:readFileSync(join(dir,'c.pem'))},(q,r)=>{
  const host=q.headers.host.split(':')[0],u=new URL(q.url,'https://'+host),html=(t,c={})=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8',...c});r.end('<!doctype html><meta charset="utf-8">'+t);};
  if(host===new URL(PORTAL).hostname){
   if(u.pathname==='/entrar')return html('<h1>Portal fictício, conectado</h1>',{'content-security-policy':CSP,'set-cookie':'__Host-gradip_sessao=token-ficticio; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict'});
   // Os módulos verdadeiros do portal, sem build: a ficha do aluno com o quadro.
   if(/^\/(?:src\/(?:ui|design)|shared|extensao\/bridge)\/[\w.-]+\.(?:js|mjs|css)$/.test(u.pathname)){r.writeHead(200,{'content-type':u.pathname.endsWith('.css')?'text/css':'text/javascript'});return r.end(readFileSync(new URL('../..'+u.pathname,import.meta.url)));}
   if(u.pathname==='/ficha.js'){r.writeHead(200,{'content-type':'text/javascript'});return r.end("import {redesenharComProgresso as d} from '/src/ui/progresso-curso.js';window.ficha=(html,aluno)=>d(document.querySelector('section'),html,aluno);");}
   if(u.pathname==='/ficha')return html('<link rel="stylesheet" href="/src/design/pessoas.css"><section data-pessoas-host></section><script type="module" src="/ficha.js"></script>',{'content-security-policy':CSP});
   if(u.pathname==='/sair')return html('<h1>Portal fictício, saiu</h1>',{'set-cookie':'__Host-gradip_sessao=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'});
   if(!u.pathname.startsWith('/api/'))return html('<h1>Portal fictício</h1>',{'content-security-policy':CSP});
   let corpo='';q.on('data',x=>corpo+=x).on('end',()=>{
    estado.pedidos.push({metodo:q.method,rota:u.pathname,origem:q.headers.origin,cabecalho:q.headers['x-gradip-requisicao'],corpo});
    const json=(s,j)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(j));};
    if(q.headers.origin!==BRIDGE_ORIGEM||!BRIDGE_ROTAS.includes(u.pathname))return json(403,{erro:'ORIGEM_NAO_PERMITIDA'});
    if(!/__Host-gradip_sessao=token-ficticio/.test(q.headers.cookie??''))return json(401,{erro:'SESSAO_AUSENTE'});
    if(u.pathname==='/api/sessao/consultar')return json(200,{resposta:'SUCESSO',conta:contaFicticia()});
    json(200,{resposta:'SUCESSO',resultado:{leitor:estado.leitor,motor:ENGINE_VERSION,conjuntos:[regraFicticia(),regraFicticia({id:'psi',habilitacao_codigo:'0000'})]}});
   });return;
  }
  const semLogin=()=>html(`<script>/* Sua sessão expirou! Conecte-se novamente. */</script><a href="webLogin.jsp?url=x">Entrar</a>`);
  if(u.pathname==='/jupiterweb/webLogin.jsp')return html('<h1>Login fictício</h1><input type="password">');
  if(u.pathname==='/jupiterweb/dadosPrograma')return estado.jupiterLogado?html('<h1>Informações do programa</h1><button onclick="window.__alterou=1">Encerrar</button>'):semLogin();
  if(u.pathname.startsWith('/jupiterweb/dwr/')){
   let corpo='';q.on('data',x=>corpo+=x).on('end',()=>{
    const c=Object.fromEntries(corpo.trim().split('\n').map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
    estado.dwr.push({caminho:u.pathname,metodo:q.method,...c});r.writeHead(200,{'content-type':'text/javascript;charset=ISO-8859-1'});
    if(c['c0-methodName']==='generateId')return r.end('r.handleCallback("0","0","Sessao$Ficticia*1");');
    // Como o DWR de verdade: a conversa precisa ser a do cookie.
    const id=/DWRSESSIONID=([^;]+)/.exec(q.headers.cookie??'')?.[1];if(!id||!c.scriptSessionId?.startsWith(id+'/'))return r.end('r.handleException("1","0",{message:"sessao"});');
    const nusp=c['c0-param0'],l=c['c0-param2'];if(nusp!=='string:00000000')return r.end(dwr([]));
    r.end(dwr(l==='string:P'?PROGRAMAS:c['c0-param1']==='string:3'?HABILITACOES:[]));
   });return;
  }
  if(u.pathname.endsWith('/historicoescolarListarGrupo')){
   if(!estado.jupiterLogado)return semLogin();
   estado.pdfs.push(u.search);const hab=/^47012\/(\d+)\/Ativo$/.exec(u.searchParams.get('Gcodcur_1')??'')?.[1];
   r.writeHead(200,{'content-type':'application/pdf'});return r.end(Buffer.from(estado.porHabilitacao[hab]??estado.pdf));
  }
  if(u.pathname==='/jupiterweb/vazio')return html('<h1>Júpiter fictício</h1><p>Sem histórico.</p>');
  html(`<h1>Júpiter fictício</h1><form onsubmit="window.__alterou=1"><button onclick="window.__alterou=1">Gravar</button></form><iframe width="600" height="500" src="historicoescolarListarGrupo?Gcodpes_1=00000000&Gnompes_1=Aluna+Ficticia"></iframe>`);
 });
 await new Promise(ok=>servidor.listen(0,'127.0.0.1',ok));
 const exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
 ctx=await chromium.launchPersistentContext(join(dir,'perfil'),{headless:true,...(exe?{executablePath:exe}:{channel:'chromium'}),viewport:null,colorScheme:'dark',reducedMotion:'reduce',ignoreHTTPSErrors:true,
  args:['--no-sandbox','--window-size=1100,900',...(FOTOS?['--force-device-scale-factor=2']:[]),`--disable-extensions-except=${join(dir,'ext')}`,`--load-extension=${join(dir,'ext')}`,'--ignore-certificate-errors','--no-proxy-server',`--host-resolver-rules=MAP * 127.0.0.1:${servidor.address().port}`]});
 estado.pdf=pdfDe(alunoFicticio({emCurso:true}));
 fundo=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker');
 // Escala e tamanho vêm do navegador: a emulação do Playwright não vale dentro
 // do quadro da extensão.
 ctx.setDefaultTimeout(9000);
 const vigiar=p=>{p.on('pageerror',e=>estado.erros.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/status of 40[134]|favicon/.test(m.text()))estado.erros.push(m.text());});};ctx.on('page',vigiar);
 jupiter=await ctx.newPage();await jupiter.goto(historico());
});
after(async()=>{await ctx?.close();servidor?.closeAllConnections();servidor?.close();rmSync(dir,{recursive:true,force:true});});
const foto=async(aba,nome)=>{if(FOTOS){await aba.waitForTimeout(250);await aba.screenshot({path:join(FOTOS,nome+'.png')});}};

test('Janela: abre no Júpiter sem empurrar a página, pede o portal e entra sozinha com ele aberto',{timeout:60000},async()=>{
 const largura=await jupiter.evaluate(()=>innerWidth);await abrir(jupiter);
 await tela(jupiter,'Entre no portal').waitFor();assert.equal(await quadro(jupiter).locator('#setor').textContent(),'Não conectado');assert.equal(await quadro(jupiter).locator('#nusp').count(),0);await foto(jupiter,'1-entrar');
 const b=await caixa(jupiter);assert.ok(b.width<400&&b.height<500&&b.x>650,JSON.stringify(b));assert.equal(await jupiter.evaluate(()=>innerWidth),largura);
 // Com o portal na própria aba e sem login, o botão responde em vez de parecer morto.
 abaPortal=await ctx.newPage();await abaPortal.goto(PORTAL+'/');await abrir(abaPortal);
 await clicar(abaPortal,'Entrar com o e-mail USP');await tela(abaPortal,/ainda não encontrei o seu login/).waitFor();
 await abaPortal.goto(PORTAL+'/entrar');await esperar(()=>quadro(abaPortal),'janela refeita no portal');await quadro(abaPortal).locator('#nusp').waitFor();
 await jupiter.bringToFront();await quadro(jupiter).locator('#nusp').waitFor();assert.equal(await quadro(jupiter).locator('#setor').textContent(),'Serviço de Graduação do IPUSP');
});
test('Busca: número USP e TAB trazem só as habilitações abertas; a análise puxa um histórico de cada',{timeout:60000},async()=>{
 const campo=quadro(jupiter).locator('#nusp');await foto(jupiter,'2-inicio');await campo.fill('00000000');await campo.press('Tab');
 await tela(jupiter,'Aluna Fictícia da Silva').waitFor();assert.deepEqual(await quadro(jupiter).locator('.hab b').allTextContents(),['Bacharelado','Psicólogo']);await foto(jupiter,'3-habilitacoes');
 estado.porHabilitacao={100:pdfDe(alunoFicticio({emCurso:true})),0:pdfDe(alunoFicticio({completo:true,habilitacao:'0',nomeHabilitacao:'Psicologia'}))};
 await clicar(jupiter,'Analisar 2 habilitações');await tela(jupiter,'Faltam 2 requisitos para se formar.').waitFor();await foto(jupiter,'4-resultado');
 assert.match(await botao(jupiter,/^Bacharelado/).textContent(),/! NÃO APTO/);assert.match(await botao(jupiter,/^Psicólogo/).textContent(),/✓ APTO/);
 await tela(jupiter,'Possível concluinte.').waitFor();await tela(jupiter,'O sistema pode errar. Recomendo conferência manual.').waitFor();
 // O cérebro: texto para leitor de tela, brilho ao passar o mouse e atalho para o cartão.
 const cer=quadro(jupiter).locator('canvas.cerebro');assert.match(await cer.getAttribute('aria-label'),/^95% concluído, faltam 4 créditos\. .*Eletivas: 66%, faltam 4\..*Extensão: 66%, faltam 30 h/);
 const tocar=async(x,y)=>{const c=await cer.boundingBox();await jupiter.mouse.move(c.x+c.width*x/350,c.y+c.height*y/320,{steps:3});};
 await jupiter.waitForTimeout(2600);await tocar(250,120);await esperar(async()=>await cer.getAttribute('data-regiao')==='obrigatorias','região da frente');await foto(jupiter,'8-regiao');
 await tocar(20,215);await esperar(async()=>await cer.getAttribute('data-regiao')==='ext','rótulo da extensão');await jupiter.mouse.down();await jupiter.mouse.up();
 await esperar(()=>quadro(jupiter).evaluate(()=>document.activeElement?.dataset.regiaoCartao==='ext'&&document.activeElement.getAttribute('aria-expanded')==='true'),'cartão da extensão aberto');
 // Mesmo endereço que a tela do Júpiter monta, em ISO-8859-1.
 assert.deepEqual(estado.pdfs.filter(x=>x.includes('cmd=')),['100','0'].map(h=>`?cmd=cmd&codpes=&nompes=&codpgmclg=&opcauto=S&Gcodpes_1=00000000&Gcodpgm_1=3&Gnompes_1=Aluna+Fict%EDcia+da+Silva&Gpgm_1=+Psicologia&Gnomcur_1=47012%2F${h}+Psicologia${h==='100'?'+-+Bacharelado':''}&Gcodcur_1=47012%2F${h}%2FAtivo&Gcodclg_1=47&previewhefinal=S`));
 const eletivas=botao(jupiter,/Optativas eletivas/);assert.match(await eletivas.textContent(),/faltam 4 de aula/);await clicar(jupiter,eletivas);for(const t of ['Contaram (2)','Em curso (1)','Não contaram (1)'])await quadro(jupiter).locator('#d-eletivas').getByText(t).waitFor();
 assert.equal(await quadro(jupiter).evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'sem rolagem lateral');
});
test('Só leitura: nada é clicado, só as duas consultas saem para o Júpiter e nada do aluno vai ao portal',async()=>{
 assert.equal(await jupiter.evaluate(()=>window.__alterou),undefined);
 assert.deepEqual([...new Set(estado.dwr.map(d=>`${d.metodo} ${d.caminho} ${d['c0-scriptName']}.${d['c0-methodName']} ${d['c0-param2']??''}`))],['POST /jupiterweb/dwr/call/plaincall/__System.generateId.dwr __System.generateId ','POST /jupiterweb/dwr/call/plaincall/DadosProgramaControleDWR.dadosPrograma.dwr DadosProgramaControleDWR.dadosPrograma string:P','POST /jupiterweb/dwr/call/plaincall/DadosProgramaControleDWR.dadosPrograma.dwr DadosProgramaControleDWR.dadosPrograma string:H']);
 const enviados=estado.pedidos.map(p=>p.corpo).join('\n');assert.ok(!/00000000(?!-)|Fict|PSX|47012/.test(enviados.replace(/"execucao_id":"[^"]+"/g,'')),enviados);
 for(const p of estado.pedidos){assert.ok(BRIDGE_ROTAS.includes(p.rota),p.rota);assert.equal(p.origem,BRIDGE_ORIGEM);assert.equal(p.metodo,'POST');}
});
test('Janela: arrasta, minimiza, volta depois de trocar de página e fecha no X, no Esc e no ícone',{timeout:60000},async()=>{
 const antes=await caixa(jupiter);await jupiter.mouse.move(antes.x+150,antes.y+20);await jupiter.mouse.down();await jupiter.mouse.move(antes.x-100,antes.y+70,{steps:4});await jupiter.mouse.up();
 let depois;await esperar(async()=>{depois=await caixa(jupiter);return Math.abs(depois.x-antes.x+250)<3&&Math.abs(depois.y-antes.y-50)<3;},'janela no lugar novo');
 await clicar(jupiter,'Minimizar');await esperar(async()=>(await caixa(jupiter)).height<70,'pílula');assert.match(await quadro(jupiter).locator('#pilula').textContent(),/Aluna Fictícia da Silva.*não apto/);await foto(jupiter,'5-minimizada');
 await jupiter.waitForTimeout(150);await jupiter.goto(JUPITER+'vazio');await esperar(()=>quadro(jupiter),'janela refeita');await esperar(async()=>(await caixa(jupiter)).height<70,'continua minimizada');
 await clicar(jupiter,quadro(jupiter).locator('#pilula'));await tela(jupiter,'Faltam 2 requisitos para se formar.').waitFor();await esperar(async()=>Math.abs((await caixa(jupiter)).x-depois.x)<3,'mesmo lugar');
 // A página não manda na janela.
 await jupiter.evaluate(()=>window.postMessage({tipo:'fechar'},'*'));await jupiter.waitForTimeout(200);assert.ok(quadro(jupiter));
 await fechaCom(jupiter,()=>clicar(jupiter,'Fechar'),'fechou no X');
 await esperar(()=>fundo.evaluate(async()=>!Object.values(await chrome.storage.session.get()).some(v=>v.aluno)),'dados do aluno apagados');
 await abrir(jupiter);await quadro(jupiter).locator('#nusp').waitFor();assert.equal(await tela(jupiter,'Aluna Fictícia da Silva').count(),0);
 await fechaCom(jupiter,()=>quadro(jupiter).locator('#nusp').press('Escape'),'fechou no Esc');await jupiter.keyboard.up('Escape');
 await abrir(jupiter);await jupiter.locator('h1').click();await jupiter.keyboard.press('Escape');await esperar(()=>!quadro(jupiter),'fechou no Esc da página');
 await abrir(jupiter);await icone(jupiter);await esperar(()=>!quadro(jupiter),'fechou no ícone');
});
test('Falhas: aluno inexistente, histórico trocado e Júpiter sem login têm resposta clara',{timeout:60000},async()=>{
 await abrir(jupiter);const campo=()=>quadro(jupiter).locator('#nusp');await campo().fill('99999');await campo().press('Enter');await tela(jupiter,/Não encontrei aluno/).waitFor();
 await campo().fill('00000000');await campo().press('Enter');await quadro(jupiter).locator('.hab').first().waitFor();
 // O Júpiter devolve o de outro aluno para uma delas: descarta só esse.
 estado.porHabilitacao[0]=pdfDe(alunoFicticio({completo:true,habilitacao:'0',nusp:'00000001',nome:'Aluno Fictício de Souza'}));
 await clicar(jupiter,'Analisar 2 habilitações');const psi=botao(jupiter,/^Psicólogo/);assert.match(await psi.textContent(),/não lido/);await clicar(jupiter,psi);await tela(jupiter,/não é o pedido, e ele foi descartado/).waitFor();assert.equal(await tela(jupiter,/Souza/).count(),0);
 await clicar(jupiter,'‹ Habilitações');estado.jupiterLogado=false;await clicar(jupiter,'Analisar 2 habilitações');await tela(jupiter,'Entre no Júpiter').waitFor();await tela(jupiter,'A extensão não vê nem guarda a sua senha.').waitFor();await foto(jupiter,'6-jupiter');
 // Na tela de login a janela não entra; depois do login ela volta com o aluno.
 await jupiter.goto(JUPITER+'webLogin.jsp?url=x');await jupiter.waitForTimeout(400);assert.equal(quadro(jupiter),undefined);
 assert.match(await fundo.evaluate(async()=>{const [t]=await chrome.tabs.query({url:'https://uspdigital.usp.br/jupiterweb/webLogin*'});return chrome.action.getPopup({tabId:t.id});}),/aviso\.html$/);
 estado.jupiterLogado=true;await jupiter.goto(historico());await esperar(()=>quadro(jupiter),'volta depois do login');await quadro(jupiter).locator('.hab').first().waitFor();
});
test('Histórico aberto na tela, PDF escolhido à mão e versão diferente do portal',{timeout:60000},async()=>{
 estado.leitor='HistoricoParser-v9.9.9';await clicar(jupiter,'Conferir o histórico aberto nesta aba');await tela(jupiter,/versões diferentes/).waitFor();await tela(jupiter,'NÃO APTO').waitFor();estado.leitor=PARSER_VERSION;
 await clicar(jupiter,'Analisar outro aluno');const antes=estado.pdfs.length;await quadro(jupiter).locator('input[type=file]').setInputFiles({name:'historico.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdfDe(alunoFicticio({completo:true})))});
 await tela(jupiter,'Cumpre os requisitos cadastrados no portal.').waitFor();assert.equal(estado.pdfs.length,antes);
});
test('Pelo portal: a busca usa a aba do Júpiter que já está aberta',{timeout:60000},async()=>{
 await abaPortal.bringToFront();const campo=quadro(abaPortal).locator('#nusp');await campo.fill('00000000');await campo.press('Tab');await quadro(abaPortal).locator('.hab').first().waitFor();await foto(abaPortal,'7-no-portal');
});
test('Trocar de conta ou sair do portal apaga o que estava na tela',{timeout:60000},async()=>{
 await jupiter.bringToFront();estado.conta='conta-2';await esperar(()=>quadro(jupiter).evaluate(()=>{window.dispatchEvent(new Event('focus'));return !!document.getElementById('nusp');}),'tela da outra conta');assert.equal(await tela(jupiter,'Aluna Fictícia da Silva').count(),0);
 const portal=await ctx.newPage();await portal.goto(PORTAL+'/sair');await portal.close();await tela(jupiter,'Entre no portal').waitFor();
 await esperar(()=>fundo.evaluate(async()=>!JSON.stringify(await chrome.storage.session.get()).includes('Fict')),'memória limpa');
 assert.deepEqual(estado.erros,[]);
});

test('Ficha do aluno no portal: um clique busca, analisa e mostra o cérebro; a página não recebe nada do histórico',async()=>{
 estado.jupiterLogado=true;estado.conta='conta-1';estado.porHabilitacao={0:pdfDe(alunoFicticio({completo:true,habilitacao:'0'}))};estado.pdf=pdfDe(alunoFicticio({emCurso:true}));
 const p=await ctx.newPage();await p.goto(PORTAL+'/entrar');if(!jupiter||jupiter.isClosed())jupiter=await ctx.newPage();await jupiter.goto(historico());await p.goto(PORTAL+'/ficha');await p.bringToFront();
 await p.evaluate(()=>{window.recebidas=[];addEventListener('message',e=>recebidas.push(e.data));});
 await p.waitForFunction(()=>window.ficha);const abrirFicha=(html,a)=>p.evaluate(([h,x])=>window.ficha(h,x),[html,a]);
 await abrirFicha('<p>Lista</p>',null);assert.equal(await p.locator('.pes-progresso').count(),0,'só na ficha de aluno');
 const antes=estado.pdfs.length,aluno={id:'a',nusp:'00000000'};await abrirFicha('<p>Ficha</p>',aluno);
 const naFicha=()=>p.frames().find(f=>f.url().endsWith('/painel.html?ficha'));
 assert.ok(!naFicha());assert.equal(estado.pdfs.length,antes,'abrir a ficha não gera histórico');
 await p.getByRole('button',{name:'Buscar no Júpiter'}).click();
 const cer=await esperar(async()=>{const f=naFicha();return f&&await f.locator('canvas.cerebro').count()?f.locator('canvas.cerebro'):null;},'cérebro na ficha');
 assert.match(await cer.getAttribute('aria-label'),/^95% concluído/);assert.equal(estado.pdfs.length,antes+2,'um histórico por habilitação aberta');
 assert.equal(await naFicha().getByRole('button',{name:'Analisar outro aluno'}).count(),0);assert.equal(await naFicha().locator('header').isVisible(),false);
 // No tema claro, aquarela: papel branco opaco no canto e tinta no meio. No escuro, só os pontos de luz.
 const cor=(x,y)=>cer.evaluate((c,[x,y])=>[...c.getContext('2d').getImageData(c.width*x,c.height*y,1,1).data],[x,y]);
 await esperar(async()=>(await cor(.01,.01)).join()==='255,255,255,255','papel da aquarela');const [r,v,b]=await cor(.55,.55);assert.ok(Math.max(r,v,b)-Math.min(r,v,b)>60,`tinta: ${[r,v,b]}`);
 // Pequeno na ficha; o número ao lado troca com a região apontada.
 const lado=()=>naFicha().locator('.progresso').innerText();assert.ok((await cer.boundingBox()).width<=172);assert.match(await lado(),/95%\s+concluído\s+faltam 4 créditos/);
 const cb=await cer.boundingBox();await p.mouse.move(cb.x+cb.width*.5,cb.y+cb.height*.22,{steps:3});await esperar(async()=>/66%\s+Eletivas\s+faltam 4/.test(await lado()),'região apontada');
 await p.mouse.move(1,1);await esperar(async()=>/95%/.test(await lado()),'volta ao total');
 // O quadro segue o tema do portal, não o do computador (aqui, escuro).
 const texto=()=>naFicha().evaluate(()=>getComputedStyle(document.body).color);assert.equal(await texto(),'rgb(23, 34, 45)');
 await p.evaluate(()=>{document.documentElement.dataset.theme='dark';});await esperar(async()=>await texto()==='rgb(247, 243, 239)','tema do portal');await esperar(async()=>(await cor(.01,.01))[3]===0,'volta à luz no tema escuro');
 // A ficha se redesenha ao salvar; o resultado do mesmo aluno continua.
 await abrirFicha('<p>Ficha salva</p>',aluno);assert.equal(await cer.count(),1);assert.equal(estado.pdfs.length,antes+2);
 const recebidas=await p.evaluate(()=>recebidas);assert.ok(recebidas.length);
 assert.ok(recebidas.every(m=>Object.entries(m).every(([k,v])=>k==='tipo'?['pronto','tamanho'].includes(v):['altura','mini'].includes(k)&&typeof v!=='string')),'só avisos de tamanho chegam à página');
 // Outra pessoa: nada da anterior fica.
 await abrirFicha('<p>Outra</p>',{id:'b',nusp:'11111111'});await esperar(()=>!naFicha(),'quadro anterior retirado');await p.getByRole('button',{name:'Buscar no Júpiter'}).waitFor();
 await p.close();
});

test('Tema: a janela acompanha o do portal na hora, também no Júpiter, e não o do computador',async()=>{
 const p=await ctx.newPage();await p.goto(PORTAL+'/entrar');await p.goto(PORTAL+'/ficha');await p.evaluate(()=>{document.documentElement.dataset.theme='light';});
 const cor=aba=>quadro(aba).evaluate(()=>getComputedStyle(document.body).color),fundoDaJanela=aba=>quadro(aba).frameElement().then(e=>e.evaluate(x=>getComputedStyle(x.parentElement).backgroundColor));
 const CLARO='rgb(23, 34, 45)',ESCURO='rgb(247, 243, 239)';
 await abrir(p);await esperar(async()=>await cor(p)===CLARO,'abre clara');assert.match(await fundoDaJanela(p),/247, 250, 253/);await foto(p,'9-tema-claro');
 await jupiter.bringToFront();if(quadro(jupiter)){await icone(jupiter);await esperar(()=>!quadro(jupiter));}await abrir(jupiter);await esperar(async()=>await cor(jupiter)===CLARO,'clara no Júpiter');
 await p.evaluate(()=>{document.documentElement.dataset.theme='dark';});
 for(const a of [p,jupiter]){await esperar(async()=>await cor(a)===ESCURO,'escurece junto');await esperar(async()=>/9, 20, 29/.test(await fundoDaJanela(a)),'moldura escura');}
 await p.close();await icone(jupiter);
});
