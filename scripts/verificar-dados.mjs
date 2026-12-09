#!/usr/bin/env node
// Varredura de dados sensíveis nos arquivos versionados pelo Git (CI e local).
// Adaptada de ferramentas/verificar_publicacao.js do repositório antigo.
// Procura:
//   - credenciais (chave privada, tokens Google/GitHub/Slack/Cloudflare, segredos OAuth);
//   - arquivos locais de segredo versionados (.dev.vars, .env, clasp, client_secret);
//   - e-mails fora da lista de permitidos e dos domínios fictícios;
//   - IDs do Google (implantação AKfyc…, planilha/arquivo em link, scriptId,
//     cliente OAuth real) fora da lista pública;
//   - subdomínio workers.dev novo (pode revelar conta pessoal);
//   - account_id ou database_id reais da Cloudflare;
//   - CPF fora dos exemplos de teste;
//   - planilhas, PDFs e documentos fora de pastas dados-ficticios/.
// Valores permitidos: scripts/dados-publicos.json, cada grupo com motivo.
// Uso: node scripts/verificar-dados.mjs   (código 1 se achar algo)
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=fileURLToPath(new URL('..',import.meta.url));
const PUB=JSON.parse(readFileSync(join(RAIZ,'scripts/dados-publicos.json'),'utf8'));
const emails=new Set(PUB.emails_permitidos.enderecos.map(e=>e.toLowerCase()));
const sufixos=PUB.dominios_ficticios.sufixos.map(s=>s.toLowerCase());
const licencas=new Set(PUB.arquivos_de_licenca.caminhos);
const workers=new Set(PUB.workers_dev.subdominios);
const implantacoes=new Set(PUB.implantacoes_publicas.ids);
const idsPublicos=new Set(PUB.ids_google_publicos.ids);
const cpfs=new Set(PUB.cpfs_de_teste.numeros);
const pastaDocumentos=new RegExp(PUB.pastas_de_documentos.padrao);

const CREDENCIAIS=[
 [/-----BEGIN [A-Z ]*PRIVATE KEY-----/,'chave privada'],
 [/AIza[0-9A-Za-z_-]{35}/,'chave de API do Google'],
 [/ya29\.[0-9A-Za-z_-]{20,}/,'token OAuth do Google'],
 [/GOCSPX-[0-9A-Za-z_-]{20,}/,'segredo de cliente OAuth do Google'],
 [/gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}/,'token do GitHub'],
 [/xox[abprs]-[A-Za-z0-9-]{10,}/,'token do Slack'],
 [/\bsk-[A-Za-z0-9_-]{20,}/,'chave de API'],
 [/CLOUDFLARE_API_TOKEN\s*[=:]\s*["']?[A-Za-z0-9_-]{30,}/,'token da Cloudflare'],
 [/"client_secret"\s*:\s*"[^"]/,'client_secret'],
 [/"private_key"\s*:\s*"[^"]/,'chave de service account'],
];
const SEGREDO_LOCAL=/(^|\/)(\.dev\.vars(\..*)?|\.env(\.(?!example$).*)?|\.clasp[^/]*\.json|\.clasprc\.json|creds\.json|client_secret[^/]*\.json)$/i;
const DOCUMENTOS=/\.(csv|tsv|xlsx?|ods|pdf|docx?|odt|pptx?|zip|sqlite3?|db)$/i;
const BINARIOS=/\.(png|jpe?g|gif|webp|bmp|ico|tiff?|woff2?|ttf|otf|eot|traineddata|gz|zip|pdf|xlsx?|ods|docx?|odt|pptx?|wasm|sqlite3?|db)$/i;
const EMAIL=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const AKFYC=/AKfyc[A-Za-z0-9_-]{20,}/g;
const LINK_GOOGLE=/(?:docs|drive|script)\.google\.com\/[^\s"'()<>]*?\/(?:d|folders|macros\/s)\/([A-Za-z0-9_-]{20,})/g;
const SCRIPT_ID=/scriptId["']?\s*[:=]\s*["']([A-Za-z0-9_-]{30,})["']/g;
const ID_LITERAL=/["'](1[A-Za-z0-9_-]{32,60})["']/g;
const CLIENTE_OAUTH=/\b(\d{6,}-[a-z0-9]{20,})\.apps\.googleusercontent\.com/g;
const WORKERS=/\b([a-z0-9-]+)\.workers\.dev\b/g;
const CONTA_CF=/account_id["']?\s*[:=]\s*["']([0-9a-f]{32})["']/g;
const BANCO_D1=/database_id["']?\s*[:=]\s*["']([0-9a-f-]{36})["']/g;
const CPF=/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;
const pareceIdGoogle=v=>/[a-z]/.test(v)&&/[A-Z]/.test(v)&&/[0-9]/.test(v);
const dominioFicticio=d=>sufixos.some(s=>d===s.replace(/^\./,'')||d.endsWith(s.startsWith('.')?s:'.'+s)||d===s);

// Num checkout, a lista vem do Git. Numa cópia exportada do commit (validação
// local em contêiner, sem .git), todos os arquivos fora de node_modules são
// os versionados.
function listarExportados(dir='',saida=[]){
 for(const nome of readdirSync(join(RAIZ,dir))){
  if(nome==='node_modules'||nome==='.git')continue;
  const rel=dir?dir+'/'+nome:nome;
  if(statSync(join(RAIZ,rel)).isDirectory())listarExportados(rel,saida);else saida.push(rel);
 }
 return saida;
}
const arquivos=existsSync(join(RAIZ,'.git'))?execFileSync('git',['ls-files','-z'],{cwd:RAIZ,encoding:'utf8'}).split('\0').filter(Boolean):listarExportados();
const achados=[];
const achar=(arquivo,linha,motivo,valor)=>achados.push(`${arquivo}${linha?':'+linha:''}  ${motivo}${valor?`: ${valor}`:''}`);

for(const arquivo of arquivos){
 if(SEGREDO_LOCAL.test(arquivo)){achar(arquivo,0,'arquivo local de segredo versionado');continue;}
 if(DOCUMENTOS.test(arquivo)&&!pastaDocumentos.test(arquivo)){achar(arquivo,0,'documento fora de dados-ficticios/ (pode ter dados reais)');continue;}
 if(BINARIOS.test(arquivo))continue;
 let texto;
 try{texto=readFileSync(join(RAIZ,arquivo),'utf8');}catch{continue;}
 if(texto.includes('\0'))continue;
 texto.split('\n').forEach((l,i)=>{
  const n=i+1;
  for(const [re,motivo] of CREDENCIAIS){const m=l.match(re);if(m&&!/ficti|exemplo|falso|fake/i.test(m[0]))achar(arquivo,n,motivo);}
  if(!licencas.has(arquivo))for(const m of l.matchAll(EMAIL)){
   const e=m[0].toLowerCase().replace(/\.+$/,''),d=e.split('@')[1];
   if(!dominioFicticio(d)&&!emails.has(e)&&!e.startsWith('%@'))achar(arquivo,n,'e-mail fora da lista de permitidos',e);
  }
  for(const m of l.matchAll(AKFYC))if(!/ficticio/i.test(m[0])&&!implantacoes.has(m[0]))achar(arquivo,n,'ID de implantação do Apps Script',m[0]);
  for(const m of l.matchAll(LINK_GOOGLE))if(!idsPublicos.has(m[1])&&pareceIdGoogle(m[1]))achar(arquivo,n,'ID do Google em link',m[1]);
  for(const m of l.matchAll(SCRIPT_ID))if(pareceIdGoogle(m[1]))achar(arquivo,n,'scriptId de projeto Apps Script',m[1]);
  for(const m of l.matchAll(ID_LITERAL))if(!idsPublicos.has(m[1])&&pareceIdGoogle(m[1]))achar(arquivo,n,'ID do Google escrito no texto',m[1]);
  for(const m of l.matchAll(CLIENTE_OAUTH))achar(arquivo,n,'cliente OAuth do Google real',m[0]);
  for(const m of l.matchAll(WORKERS))if(!workers.has(m[1]))achar(arquivo,n,'subdomínio workers.dev novo',m[0]);
  for(const m of l.matchAll(CONTA_CF))achar(arquivo,n,'account_id da Cloudflare',m[1]);
  for(const m of l.matchAll(BANCO_D1))if(!m[1].startsWith('00000000-'))achar(arquivo,n,'database_id real do D1',m[1]);
  for(const m of l.matchAll(CPF))if(!cpfs.has(m[0])&&!/^(\d)\1\1\.\1\1\1\.\1\1\1-\1\1$/.test(m[0]))achar(arquivo,n,'CPF',m[0]);
 });
}

if(achados.length){
 console.error(`Dados sensíveis: ${achados.length} achado(s) em ${arquivos.length} arquivos versionados.`);
 for(const a of achados)console.error('  '+a);
 console.error('Se o valor for público ou fictício, registre-o com motivo em scripts/dados-publicos.json.');
 process.exitCode=1;
}else console.log(`Dados sensíveis: nenhum achado em ${arquivos.length} arquivos versionados.`);
