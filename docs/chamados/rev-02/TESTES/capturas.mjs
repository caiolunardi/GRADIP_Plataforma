// Refaz, na maquete corrigida, as sete telas que mudaram. Uso: node capturas.mjs <central-navegavel.html> <pasta CAPTURAS>
import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'; import {resolve,join} from 'node:path'; import {mkdirSync} from 'node:fs';
const {chromium}=createRequire(process.env.PLAYWRIGHT_DE??import.meta.url)('playwright');
const [html,dest]=process.argv.slice(2),base=pathToFileURL(resolve(html)).href,PC={width:1366,height:768},CEL={width:390,height:844};
const T=[
 ['3_servidor/11_SRV-10_quando-algo-muda-enquanto-se-escreve','SRV-10.1_chegou-mensagem-nova-a-resposta-fica-retida-e-o','ver=servidor',PC,async p=>{await p.click('[data-linha=j5]');await p.fill('#texto','Pode cursar, com a autorização registrada no pedido.');await p.evaluate(()=>simular('meio'));await p.click('[data-c=concluir]');await p.evaluate(()=>document.activeElement.blur());}],
 ['3_servidor/12_SRV-11_conferir-a-identidade-e-entregar-documento-a-externo','SRV-11.2_conferencia-pelo-gov-br-no-balcao-ou-por-procura','ver=servidor',PC,async p=>{await p.click('[data-guia=espera]');await p.click('[data-linha=j3]');await p.setInputFiles('#arquivo',{name:'historico-ficticio.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')});await p.click('[data-c=conferir]');}],
 ['4_chefia/09_CHE-8_demais-configuracoes-do-setor','CHE-8.3_dias-sem-expediente-usados-na-conta-do-prazo','ver=chefia&pag=config&cfg=dias',PC],
 ['4_chefia/09_CHE-8_demais-configuracoes-do-setor','CHE-8.4_o-que-o-solicitante-ve-quando-o-pedido-muda-de-m','ver=chefia&pag=config&cfg=avisos',PC],
 ['4_chefia/10_CHE-9_atribuir-pedidos-anteriores-a-central','CHE-9.4_concluidos-e-importados-quem-decidiu-nao-vira-re','ver=chefia&pag=anteriores&ant=concl',PC],
 ['7_mestre/01_MES-1_definir-as-chefias','MES-1.1_um-cargo-por-setor-com-vigencia-e-substituicao','ver=mestre&guia=chefias',PC],
 ['2_externo/01_EXT-1_entrar-sem-conta-da-usp-e-abrir-o-pedido','EXT-1.3_entrada-com-google-ou-com-codigo-por-e-mail','ver=externo',CEL,async p=>{await p.evaluate(()=>{P.tela='entrar';pintar();});}]];
const nav=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
await Promise.all(['claro','escuro'].map(async tema=>{for(const [pasta,nome,q,tela,f] of T){const c=await nav.newContext({viewport:tela,deviceScaleFactor:2,offline:true,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(5000);
 await p.goto(`${base}?${q}&captura${tema==='escuro'?'&tema=escuro':''}`);await f?.(p);await p.waitForTimeout(250);mkdirSync(join(dest,pasta),{recursive:true});await p.screenshot({path:join(dest,pasta,`${nome}_${tema}.png`)});await c.close();}}));
await nav.close();
