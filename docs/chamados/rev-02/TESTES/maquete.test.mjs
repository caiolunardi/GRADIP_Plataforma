// Roteiro de testes da maquete (CHAMADOS-REV-02). Abre o arquivo num navegador sem janela, sem rede,
// e repete os mesmos passos em cada versão, tema e tamanho de tela.
// Uso: node maquete.test.mjs <rotulo>=<central-navegavel.html> [...] [--json saida.json]
// Requer Playwright. PLAYWRIGHT_DE aponta para um package.json que o tenha; CHROMIUM, para o executável.
import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'; import {writeFileSync} from 'node:fs'; import {resolve} from 'node:path';
const {chromium}=createRequire(process.env.PLAYWRIGHT_DE??import.meta.url)('playwright');
const args=process.argv.slice(2),k=args.indexOf('--json'),saida=k>=0?args.splice(k,2)[1]:null;
const PC={width:1366,height:768},CEL={width:390,height:844};
const ok=(c,m)=>{if(!c)throw new Error(m);};
const igual=(a,b,m)=>ok(a===b,`${m}: esperava ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`);
const CASOS=[];
const caso=(id,achado,nome,f,telas=[PC])=>CASOS.push({id,achado,nome,f,telas});
const cx='#texto',val=p=>p.inputValue(cx);
const abrir=async(p,id,guia='fazer')=>{if(guia!=='fazer'||await p.locator(`[data-guia=${guia}][aria-pressed=false]`).count())await p.click(`[data-guia=${guia}]`);await p.click(`[data-linha=${id}]`);};
const msgs=(p,id)=>p.evaluate(id=>itens.find(i=>i.id===id).msgs.map(m=>m.de+':'+m.t),id);
const chega=p=>p.evaluate(()=>simular('meio'));
const parecerEm=(p,id,t='Sugiro aceitar, com registro do motivo.')=>p.evaluate(([id,t])=>{itens.find(i=>i.id===id).msgs.push({de:'parecer',por:'Prof. Exemplo',t,q:'agora'});},[id,t]);
const arquivo={name:'documento-ficticio.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 ficticio')};
const enviadas=async(p,id)=>(await msgs(p,id)).filter(x=>x.startsWith('eq:')).length;

caso('M-01','REV-05','"Descartar" apaga o rascunho, e ele não volta ao reabrir o pedido',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Resposta que vou descartar');await chega(p);await p.click('[data-c=enviar]');
 await p.click('[data-n=descartar]');igual(await val(p),'','campo depois de Descartar');
 await abrir(p,'j4');await abrir(p,'j5');igual(await val(p),'','campo ao reabrir');ok(!await p.locator('[data-n=mesmoassim]').count(),'a retenção continuou');});
caso('M-02','REV-05','Resposta retida em um pedido não aparece em outro, e o outro mostra a mensagem dele antes de enviar',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Resposta de A');await chega(p);await p.click('[data-c=concluir]');ok(await p.locator('[data-n=mesmoassim]').count(),'A não ficou retido');
 await abrir(p,'j4');ok(!await p.locator('[data-n=mesmoassim]').count(),'o aviso de A apareceu em B');
 const antes=await enviadas(p,'j4');await p.fill(cx,'Resposta de B');await chega(p);await p.click('[data-c=enviar]');
 igual(await enviadas(p,'j4'),antes,'B foi enviado sem mostrar a mensagem nova');ok(await p.locator('[data-n=mesmoassim]').count(),'B não ficou retido');
 await abrir(p,'j5');igual(await val(p),'Resposta de A','texto de A');igual((await p.locator('[data-n=mesmoassim]').innerText()).trim(),'Enviar e concluir mesmo assim','ação retida de A');});
caso('M-03','REV-05','"Enviar mesmo assim" retém de novo se outra mensagem chegar depois do aviso',async p=>{
 await abrir(p,'j5');const n=await enviadas(p,'j5');await p.fill(cx,'Resposta');await chega(p);await p.click('[data-c=enviar]');await chega(p);
 await p.click('[data-n=mesmoassim]');igual(await enviadas(p,'j5'),n,'enviou sem mostrar a segunda mensagem');igual(await val(p),'Resposta','texto');
 await p.click('[data-n=mesmoassim]');igual(await enviadas(p,'j5'),n+1,'não enviou depois de mostrar');});
caso('M-04','REV-05','"Usar na resposta" preenche, não apaga o que estava escrito e continua ao trocar de aba e de pedido',async p=>{
 await abrir(p,'j5');await parecerEm(p,'j5');await p.click('[data-aba=nota]');await p.fill(cx,'Nota em andamento');await p.click('[data-aba=resp]');await p.fill(cx,'Bom dia.');
 await p.click('[data-aba=nota]');await p.click('[data-c=usar]');const v=await val(p);ok(v.includes('Sugiro aceitar'),`campo sem o parecer: ${JSON.stringify(v)}`);ok(v.includes('Bom dia.'),`o texto digitado sumiu: ${JSON.stringify(v)}`);
 await p.click('[data-aba=nota]');igual(await val(p),'Nota em andamento','nota');await p.click('[data-aba=resp]');igual(await val(p),v,'resposta ao voltar da nota');
 await abrir(p,'j4');await abrir(p,'j5');igual(await val(p),v,'resposta ao voltar do outro pedido');});
const pronta=async p=>{await p.selectOption('#pronta','0');const v=await val(p);ok(v.length>10,'a resposta pronta não preencheu');return v;};
caso('M-05','REV-05','Resposta pronta continua depois de anexar e de retirar o arquivo',async p=>{
 await abrir(p,'j5');const v=await pronta(p);await p.setInputFiles('#arquivo',arquivo);igual(await val(p),v,'depois de anexar');await p.click('[data-c=tirar]');igual(await val(p),v,'depois de retirar');});
caso('M-06','REV-05','Resposta pronta continua depois de abrir "Nova previsão", fechando ou salvando',async p=>{
 await abrir(p,'j5');const v=await pronta(p);await p.click('[data-n=previsao]');await p.keyboard.press('Escape');igual(await val(p),v,'depois de fechar');
 await p.click('[data-n=previsao]');await p.click('[data-n=gprev]');igual(await val(p),v,'depois de salvar');});
caso('M-07','REV-05','Resposta pronta continua quando a resposta fica retida',async p=>{
 await abrir(p,'j5');const v=await pronta(p);await chega(p);await p.click('[data-c=enviar]');ok(await p.locator('[data-n=mesmoassim]').count(),'não ficou retida');igual(await val(p),v,'texto retido');});
caso('M-08','REV-05','Resposta pronta não apaga o que estava escrito e continua ao trocar de pedido',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Bom dia.');await p.selectOption('#pronta','0');const v=await val(p);ok(v.startsWith('Bom dia.'),'o texto digitado sumiu');await abrir(p,'j4');igual(await val(p),'','campo do outro pedido');await abrir(p,'j5');igual(await val(p),v,'ao voltar');});
caso('M-09','REV-05','Arquivo e natureza ficam no pedido deles, e arquivo novo nasce protegido',async p=>{
 await abrir(p,'j5');await p.setInputFiles('#arquivo',arquivo);await p.selectOption('#natureza','COMUM');await abrir(p,'j4');ok(!await p.locator('.anexo').count(),'o arquivo de A apareceu em B');
 await abrir(p,'j5');ok(await p.locator('.anexo').count(),'o arquivo de A se perdeu');igual(await p.inputValue('#natureza'),'COMUM','natureza');
 await p.fill(cx,'Segue.');await p.click('[data-c=enviar]');await abrir(p,'j5');await p.setInputFiles('#arquivo',arquivo);igual(await p.inputValue('#natureza'),'PESSOAL','natureza do arquivo seguinte');});
caso('M-10','AUD-02','Resposta, nota, parecer e resposta do parecerista não se misturam',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Público');await p.click('[data-aba=nota]');igual(await val(p),'','nota');await p.fill(cx,'Interno');await p.click('[data-aba=resp]');igual(await val(p),'Público','resposta');
 await p.click('[data-ver=parecerista]');await p.click('[data-parecer=j6]');await p.fill('#ptx','Parecer interno');await p.click('[data-abap=dir]');igual(await p.inputValue('#ptx'),'','resposta direta');await p.fill('#ptx','Direto');await p.click('[data-abap=int]');igual(await p.inputValue('#ptx'),'Parecer interno','parecer');});
caso('M-11','REV-05','O rascunho é de quem escreve: outra pessoa não vê o texto',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Rascunho da Ana');
 await p.click('[data-ver=chefia]');await p.evaluate(()=>{abrir(itens.find(i=>i.id==='j5'));});igual(await val(p),'','campo da chefia');});
caso('M-12','REV-16','Ctrl+Enter com a conversa ao lado da fila faz só a ação da aba ativa, e não envia resposta retida',async p=>{
 await abrir(p,'j5');const n=await enviadas(p,'j5');await p.fill(cx,'Por atalho');await p.press(cx,'Control+Enter');igual(await enviadas(p,'j5'),n+1,'resposta');
 await abrir(p,'j5');await p.click('[data-aba=nota]');await p.fill(cx,'Nota por atalho');await p.press(cx,'Control+Enter');igual(await enviadas(p,'j5'),n+1,'a nota virou resposta');ok((await msgs(p,'j5')).includes('nota:Nota por atalho'),'a nota não foi guardada');
 await p.fill(cx,'Outra');await chega(p);await p.press(cx,'Control+Enter');await p.press(cx,'Control+Enter');igual(await enviadas(p,'j5'),n+1,'enviou resposta retida');});
caso('M-13','REV-16','Ctrl+Enter do parecerista faz só a ação da aba ativa',async p=>{
 await p.click('[data-ver=parecerista]');await p.click('[data-parecer=j6]');await p.fill('#ptx','Parecer por atalho');await p.press('#ptx','Control+Enter');const m=await msgs(p,'j6');ok(m.includes('parecer:Parecer por atalho'),'o parecer não foi enviado');ok(!m.includes('cg:Parecer por atalho'),'o parecer foi ao solicitante');});
caso('M-14','REV-15','Servidor transfere a quem daria o parecer: ele é cancelado, e "Desfazer" devolve tudo',async p=>{
 await abrir(p,'j5');await p.click('[data-c=encaminhar]');await p.click('[data-modo=parecer]');await p.selectOption('#ppara','bruno');await p.click('[data-pedir]');
 const ler=()=>p.evaluate(()=>{const i=itens.find(x=>x.id==='j5');return [i.resp,i.consulta?.para??null,i.msgs.filter(m=>/cancelado|encerrado/.test(m.t)).length];});
 igual(JSON.stringify(await ler()),'["ana","bruno",0]','antes');await p.click('[data-guia=espera]');await p.click('[data-linha=j5]');await p.click('[data-c=encaminhar]');await p.click('[data-para=bruno]');igual(JSON.stringify(await ler()),'["bruno",null,1]','transferido');
 await p.click('[data-desfazer]');igual(JSON.stringify(await ler()),'["ana","bruno",0]','desfeito');});
caso('M-15','REV-15','Chefia transfere a quem daria o parecer, e "Desfazer" devolve tudo',async p=>{
 await p.click('[data-ver=chefia]');await p.evaluate(()=>{pedirDestino(['j7']);});await p.click('[data-para=ana]');const ler=()=>p.evaluate(()=>{const i=itens.find(x=>x.id==='j7');return JSON.stringify([i.resp,i.consulta?.para??null]);});
 igual(await ler(),'["ana",null]','transferido');await p.click('[data-desfazer]');igual(await ler(),'["celia","ana"]','desfeito');});
const conferir=async p=>{await p.click('[data-guia=espera]');await p.click('[data-linha=j3]');await p.setInputFiles('#arquivo',arquivo);ok(await p.locator('[data-c=enviar]').isDisabled(),'documento pessoal liberado sem conferência');await p.click('[data-c=conferir]');};
caso('M-16','REV-14','Conferência gov.br começa desmarcada e só registra com os três itens',async p=>{
 await conferir(p);const it=p.locator('#janela .marcas input[type=checkbox]');igual(await it.count(),3,'itens');for(let i=0;i<3;i++)ok(!await it.nth(i).isChecked(),`item ${i+1} nasce marcado`);
 const b=p.locator('[data-n=conferida]');ok(await b.isDisabled(),'registro liberado sem itens');await it.nth(0).check();await it.nth(1).check();ok(await b.isDisabled(),'registro liberado com dois');await it.nth(2).check();ok(await b.isEnabled(),'registro travado com os três');await b.click();
 ok(await p.locator('[data-c=enviar]').isEnabled(),'documento continua travado');},[PC]);
caso('M-17','REV-14','Balcão e procuração não mostram os itens, e voltar ao gov.br trava de novo',async p=>{
 await conferir(p);const it=p.locator('#janela .marcas input[type=checkbox]'),b=p.locator('[data-n=conferida]');for(const m of ['balcão','procuração']){await p.check(`[name=met][value="${m}"]`);ok(!await it.first().isVisible(),`itens visíveis em ${m}`);ok(await b.isEnabled(),`registro travado em ${m}`);}
 await p.check('[name=met][value="gov.br"]');ok(await it.first().isVisible(),'itens não voltaram');ok(await b.isDisabled(),'registro liberado ao voltar');});
caso('M-18','REV-16','Na resposta retida, a mensagem nova está à vista na conversa, com a marca "Complemento"',async p=>{
 await abrir(p,'j5');await p.fill(cx,'Pode cursar com autorização.');await chega(p);await p.click('[data-c=concluir]');const m=p.locator('.fio .msg',{hasText:'Consegui a assinatura da orientadora'}).last();ok((await m.innerText()).includes('Complemento'),'sem a marca');
 const v=await m.evaluate(e=>{const f=e.closest('.fio').getBoundingClientRect(),r=e.getBoundingClientRect();return r.top>=f.top-1&&r.bottom<=f.bottom+1;});ok(v,'a mensagem nova ficou fora da vista');});
caso('M-19','REV-11','A chefia só consulta o calendário: não há campo nem botão para mudar',async p=>{
 await p.goto(p.url().split('?')[0]+'?ver=chefia&pag=config&cfg=dias');igual(await p.locator('main section.painel input, main section.painel button').count(),0,'controles');ok(!/peculiar/i.test(await p.innerText('main')),'ainda fala em peculiaridade');});
const PAGS=['ver=solicitante','ver=externo','ver=servidor','ver=servidor&estado=vazio','ver=servidor&estado=semrede','ver=chefia','ver=chefia&estado=carregando','ver=chefia&pag=anteriores&ant=abertos','ver=chefia&pag=anteriores&ant=concl','ver=chefia&pag=anteriores&ant=dip','ver=chefia&pag=relatorios',...['dist','prazos','assuntos','prontas','dias','avisos'].map(c=>'ver=chefia&pag=config&cfg='+c),'ver=substituta','ver=substituta&dia=antes','ver=substituta&dia=depois','ver=parecerista',...['chefias','pareceristas','setores','autorizacoes'].map(g=>'ver=mestre&guia='+g),'ver=mestre&pag=alheio','ver=emails'];
const guias=async(p,f)=>{for(const g of ['fazer','espera','pareceres','feitos'])if(await p.locator(`[data-guia=${g}]`).count()){await p.click(`[data-guia=${g}]`);await f('fila '+g);}
 if(await p.locator('#qmail').count())for(const v of await p.locator('#qmail option').evaluateAll(o=>o.map(x=>x.value))){await p.selectOption('#qmail',v);await f('e-mail '+v);}};
const COD=/\b(?:N-0\d|(?:HIS|CHA|CMP|PRZ|AVI|TRA|PAR|CAR|DIS|ESC|CFG|DPL|SEG|ATE)-R\d+|AUD-\d+|D-\d\d)\b|\b[Ee]tapas? \d/;
caso('M-20','REV-16','Nenhuma tela mostra código interno nem etapa do projeto',async p=>{const base=p.url().split('?')[0],ruins=[];const ver=async r=>{const t=(await p.innerText('#app'))+' '+(await p.innerText('#janela'));const m=t.match(COD);if(m)ruins.push(`${r}: ${m[0]}`);};
 for(const q of PAGS){await p.goto(base+'?'+q);await ver(q);await guias(p,ver);}
 await p.goto(base+'?ver=externo');for(const n of ['abrir','entrar','codigo','sessao','nao'])if(await p.evaluate(n=>{try{P.tela=n;pintar();return true;}catch{return false;}},n))await ver('externo '+n);
 await p.goto(base+'?ver=chefia&pag=anteriores&ant=concl');for(let k=0;k<2;k++){await p.locator('[data-ant]').first().check();await p.click('[data-n=atribuir]');await p.click('[data-n=gatr]');const t=await p.innerText('#aviso');const m=t.match(COD);if(m)ruins.push(`aviso ao atribuir: ${m[0]}`);}
 const fonte=(await p.content()).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g,'').match(COD);if(fonte)ruins.push(`texto guardado no arquivo: ${fonte[0]}`);
 igual(ruins.join('; '),'','códigos na tela');},[PC]);
caso('M-21','regressão','Todas as telas abrem sem erro e sem rolagem lateral',async p=>{const base=p.url().split('?')[0],tema=p.url().includes('escuro')?'&tema=escuro':'';const ver=async n=>{const s=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(s<=0,`${n} rola ${s}px de lado`);};for(const q of PAGS){await p.goto(base+'?'+q+tema);await ver(q);await guias(p,ver);}},[PC,CEL]);
caso('M-22','regressão','No celular, a conversa abre em janela, guarda o rascunho ao fechar e Ctrl+Enter envia',async p=>{
 await p.click('[data-linha=j5]');await p.fill(cx,'Do celular');await p.click('#janela [data-fechar]');await p.click('[data-linha=j5]');igual(await val(p),'Do celular','ao reabrir');const n=await enviadas(p,'j5');await p.press(cx,'Control+Enter');igual(await enviadas(p,'j5'),n+1,'envio');},[CEL]);
caso('M-23','regressão','Pedido que mudou de mãos: nada é enviado e o texto fica para copiar',async p=>{
 await abrir(p,'j5');const n=await enviadas(p,'j5');await p.fill(cx,'Texto que não pode sumir');await p.evaluate(()=>simular('transferida'));await p.click('[data-c=enviar]');igual(await enviadas(p,'j5'),n,'enviou');igual(await p.inputValue('textarea[readonly]'),'Texto que não pode sumir','texto');});
caso('M-24','regressão','Transferir com recado, retomar de outra área e código colado continuam funcionando',async p=>{
 await abrir(p,'j4');await p.click('[data-c=retomar]');igual(await p.evaluate(()=>itens.find(i=>i.id==='j4').espera),null,'retomar');
 await abrir(p,'j5');await p.click('[data-c=encaminhar]');await p.click('#janela summary');await p.fill('#erec','Falta a ementa');await p.click('[data-para=celia]');ok((await msgs(p,'j5')).some(m=>m.startsWith('nota:')&&m.includes('Falta a ementa')),'recado');
 await p.goto(p.url().split('?')[0]+'?ver=externo');await p.evaluate(()=>{P.tela='codigo';pintar();});await p.fill('#otp','417 902');igual(await p.evaluate(()=>P.cod),'417902','código');});
caso('M-25','complementar','O número da Central no menu da chefia aparece inteiro',async p=>{await p.click('[data-ver=chefia]');const r=await p.evaluate(()=>{const n=document.querySelector('.lado .nav .n'),a=n.getBoundingClientRect(),b=n.closest('.nav').getBoundingClientRect(),c=n.closest('.lado');return [n.scrollWidth-n.clientWidth,Math.ceil(a.right-b.right),c.scrollWidth-c.clientWidth];});ok(r.every(x=>x<=0),`cortado: ${r}`);});

const nav=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});const res=[];
for(const a of args){const [rot,arq]=a.split('=');for(const tema of ['claro','escuro'])for(const c of CASOS)for(const t of c.telas){
  const ctx=await nav.newContext({viewport:t,offline:true}),p=await ctx.newPage(),erros=[];p.setDefaultTimeout(4000);p.on('pageerror',e=>erros.push(e.message));
  let r='passou',det='';try{await p.goto(pathToFileURL(resolve(arq)).href+'?ver=servidor'+(tema==='escuro'?'&tema=escuro':''));await c.f(p);ok(!erros.length,'erro na página: '+erros[0]);}catch(e){r='falhou';det=String(e.message).split('\n')[0].slice(0,220);}
  res.push({versao:rot,tema,tela:t.width+'×'+t.height,id:c.id,achado:c.achado,nome:c.nome,resultado:r,detalhe:det});await ctx.close();}}
await nav.close();
for(const v of new Set(res.map(r=>r.versao))){const l=res.filter(r=>r.versao===v);console.log(`\n== ${v}: ${l.filter(r=>r.resultado==='passou').length} de ${l.length} passaram`);for(const r of l)if(r.resultado==='falhou'||process.env.TUDO)console.log(`${r.resultado==='passou'?'ok   ':'FALHA'} ${r.id} ${r.tema} ${r.tela} ${r.detalhe}`);}
if(saida)writeFileSync(saida,JSON.stringify(res,null,1));
process.exitCode=res.some(r=>r.resultado==='falhou'&&r.versao===args.at(-1).split('=')[0])?1:0;
