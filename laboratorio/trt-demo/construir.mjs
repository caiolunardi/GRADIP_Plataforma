import {prepararOcr} from '../../scripts/preparar-ocr.mjs';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,cpSync,realpathSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
// Endereço verdadeiro da pasta: com o clone numa unidade criada por atalho
// (subst D:), o Vite mistura os dois endereços e a montagem falha.
export const RAIZ=realpathSync.native(resolve(dirname(fileURLToPath(import.meta.url)),'../..'));
export async function construir(saida,{ferramentas=process.env.GRADIP_UI_FERRAMENTAS??RAIZ,googleClient=process.env.VITE_GOOGLE_CLIENT_ID,dadosReais=false}={}){
  if(!/^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(googleClient??''))throw new Error('CLIENTE_GOOGLE_AUSENTE_OU_INVALIDO');
  prepararOcr();
  const require=createRequire(join(ferramentas,'package.json'));
  const {build}=await import(pathToFileURL(require.resolve('vite')).href);
  let shim=readFileSync(join(RAIZ,'laboratorio/trt-demo/acesso.js'),'utf8');
  if(dadosReais)shim=shim.replace('GRADIP BETA · Ambiente de teste','GRADIP · Acesso institucional').replace('Login Google · cadastros de teste · sem efeito no Júpiter','Serviço de Graduação · Instituto de Psicologia da USP').replace('Piloto beta da Congregação','Identificação do portal');
  for(const [p,mode] of [['ALUNO','aluno'],['EQUIPE','servidores']]){
    const out=join(saida,p.toLowerCase());
    await build({root:RAIZ,configFile:false,envDir:join(saida,'sem-ambiente-privado'),mode,logLevel:'warn',define:{'import.meta.env.VITE_PORTAL_REAL':JSON.stringify(dadosReais?'1':'0'),'import.meta.env.VITE_PESSOAS_ATIVO':JSON.stringify('1'),'import.meta.env.VITE_BANCO_URL':JSON.stringify('https://demonstracao.exemplo.invalid'),'import.meta.env.VITE_GOOGLE_CLIENT_ID':JSON.stringify(googleClient)},build:{outDir:out,emptyOutDir:true}});
    let html=readFileSync(join(out,'index.html'),'utf8').replace('<html ','<html data-demo-portal="'+p+'" ').replace('Prévia visual da Plataforma GRADIP. Dados demonstrativos, sem envio de solicitações.',dadosReais?'GRADIP: formulários e serviços da Graduação do Instituto de Psicologia da USP, com login Google.':'Piloto demonstrativo do GRADIP: login Google com cadastro acadêmico de teste.');
    html=html.replace('</head>','<style>.demo-congregacao{position:sticky;top:0;z-index:10000;background:#00385b;color:#fff;padding:12px 24px;display:flex;gap:8px 24px;flex-wrap:wrap;font:16px system-ui}.demo-congregacao span{color:#fff}.app-shell .topbar{position:sticky;top:var(--demo-altura,48px);z-index:5}@media(min-width:791px){.app-shell[data-design-system="v3"] .sidebar{top:var(--demo-altura,48px);max-height:calc(100dvh - var(--demo-altura,48px));min-height:calc(100dvh - var(--demo-altura,48px))}}@media print{.demo-congregacao{display:block;position:static}}</style></head>');
    // Somente rota a API para o mesmo host; o SDK e o login Google são reais.
    html=html.replace('<body>','<body><script src="/acesso-demonstracao.js"></script>');
    writeFileSync(join(out,'index.html'),html);writeFileSync(join(out,'acesso-demonstracao.js'),shim);
    // Reserva visual pública após o período do piloto: sem login fictício ou
    // API de pedidos. Assets versionados em prefixo próprio, sem conflito.
    // O portal real não tem essa reserva: ela fala em prévia e dados fictícios.
    if(!dadosReais)await build({root:RAIZ,configFile:false,envDir:join(saida,'sem-ambiente-privado'),mode,base:'/__beta_fallback/',logLevel:'warn',define:{'import.meta.env.VITE_BANCO_URL':JSON.stringify(''),'import.meta.env.VITE_GOOGLE_CLIENT_ID':JSON.stringify('')},build:{outDir:join(out,'__beta_fallback'),emptyOutDir:true}});
  }
  mkdirSync(join(saida,'migrations'),{recursive:true});cpSync(join(RAIZ,'migrations'),join(saida,'migrations'),{recursive:true});
  cpSync(join(RAIZ,'laboratorio/trt-demo/semente.sql'),join(saida,'semente.sql'));
  return saida;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await construir(resolve(process.argv[2]??join(RAIZ,'dist/congregacao')));
