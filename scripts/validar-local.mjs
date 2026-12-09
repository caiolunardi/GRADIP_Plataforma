#!/usr/bin/env node
// Validação local em contêiner limpo, no método Lunaris DEV (norma VL 1.0):
// testa um commit exato, sem o que estiver no checkout, e gera um relatório
// com o SHA testado para anexar ao pull request. Documentação: docs/governanca/CI.md
//
//   node scripts/validar-local.mjs                   valida o HEAD
//   node scripts/validar-local.mjs --ref <sha|ramo>  valida outro commit
//   node scripts/validar-local.mjs --saida <pasta>   pasta nova para o relatório
//   node scripts/validar-local.mjs --conferir <pasta> [--sha <sha>]
//                                                    confere um relatório já gerado
//
// Requer Git, Node 22 e Docker ativo (Docker Desktop no Windows).
// Passos: 1) exporta o commit e confere cada arquivo contra o blob do Git;
// 2) constrói a imagem de scripts/validacao/Dockerfile; 3) instala as
// dependências do package-lock (única etapa com rede); 4) roda cada etapa do
// scripts/verificar.mjs num contêiner sem rede, sem capacidades extras;
// 5) grava summary.json, REPORT.md, logs/ e manifest.sha256.
// Saída: 0 PASS, 1 FAIL, 2 BLOCKED (não deu para validar).
import {execFileSync,spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {chmodSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync,createWriteStream,lstatSync} from 'node:fs';
import {tmpdir,platform,arch,release} from 'node:os';
import {join,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=fileURLToPath(new URL('..',import.meta.url));
const ESQUEMA='gradip-validacao-local/1';
const ETAPAS=['dados','frontend','banco','servicos','laboratorio','navegador','p4'];
const LIMITE_MIN={dados:5,frontend:10,banco:40,servicos:20,laboratorio:20,navegador:40,p4:40};
const RECEITA=['scripts/validar-local.mjs','scripts/verificar.mjs','scripts/verificar-dados.mjs','scripts/dados-publicos.json','scripts/validacao/Dockerfile','package-lock.json'];

const sha256=b=>createHash('sha256').update(b).digest('hex');
const blobGit=b=>createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${b.length}\0`),b])).digest('hex');
const git=(args,opts={})=>execFileSync('git',args,{cwd:RAIZ,encoding:'utf8',maxBuffer:1<<28,...opts});
const agoraUtc=()=>new Date().toISOString();

// Contagens que o próprio executor imprime: resumo do node --test (TAP) e
// linha final do Playwright. Sem resumo, fica null (nunca vira zero falhas).
export function contar(log){
 const tap=k=>{const m=[...log.matchAll(new RegExp(`^# ${k} (\\d+)$`,'gm'))];return m.length?m.reduce((s,x)=>s+Number(x[1]),0):null;};
 const pass=tap('pass'),fail=tap('fail');
 if(pass!==null||fail!==null)return {executor:'node --test',pass,fail,cancelled:tap('cancelled'),skipped:tap('skipped'),todo:tap('todo')};
 const pw=k=>{const m=log.match(new RegExp(`^\\s+(\\d+) ${k}`,'m'));return m?Number(m[1]):0;};
 if(/^\s+\d+ (passed|failed)/m.test(log))return {executor:'playwright',pass:pw('passed'),fail:pw('failed'),flaky:pw('flaky'),skipped:pw('skipped'),cancelled:pw('did not run')};
 if(/^Dados sensíveis: /m.test(log))return {executor:'verificar-dados',achados:Number(log.match(/(\d+) achado/)?.[1]??0)};
 return null;
}
// PASS só com código 0, resumo presente e nada falho, cancelado ou pulado.
export function classificar(codigo,c){
 if(codigo===null)return 'BLOCKED';
 if(codigo!==0)return 'FAIL';
 if(!c)return 'BLOCKED';
 if((c.fail??0)>0||(c.cancelled??0)>0||(c.skipped??0)>0||(c.todo??0)>0||(c.achados??0)>0)return 'FAIL';
 return 'PASS';
}
const agregado=etapas=>etapas.some(e=>e.status==='BLOCKED')?'BLOCKED':etapas.some(e=>e.status==='FAIL')?'FAIL':etapas.length===ETAPAS.length?'PASS':'BLOCKED';
const codigoDe=s=>s==='PASS'?0:s==='FAIL'?1:2;

function rodar(cmd,args,{log,timeoutMin}={}){
 return new Promise(ok=>{
  const saida=log?createWriteStream(log):null,inicio=Date.now();
  const p=spawn(cmd,args,{stdio:['ignore','pipe','pipe']});
  p.stdout.on('data',d=>saida?.write(d));p.stderr.on('data',d=>saida?.write(d));
  const t=timeoutMin?setTimeout(()=>{saida?.write(`\n[validar-local] tempo esgotado (${timeoutMin} min)\n`);p.kill('SIGKILL');},timeoutMin*60000):null;
  p.on('error',e=>{saida?.write(`\n[validar-local] ${e.message}\n`);});
  p.on('close',(c,s)=>{clearTimeout(t);const fim=()=>ok({codigo:s?null:c,segundos:Math.round((Date.now()-inicio)/1000)});saida?saida.end(fim):fim();});
 });
}
function listar(dir,base=dir,saida=[]){
 for(const nome of readdirSync(dir)){const p=join(dir,nome),st=lstatSync(p);
  if(st.isDirectory())listar(p,base,saida);else saida.push({rel:relative(base,p).split(sep).join('/'),link:st.isSymbolicLink()});}
 return saida;
}

// ---------- conferir um relatório ----------
function conferir(pasta,shaEsperado){
 const erros=[];
 const ler=r=>readFileSync(join(pasta,r));
 let manifesto;try{manifesto=ler('manifest.sha256').toString('utf8').trim().split('\n');}catch{console.error('manifest.sha256 ausente');return 2;}
 const vistos=new Set();
 for(const linha of manifesto){
  const m=linha.match(/^([0-9a-f]{64})  (\S.*)$/);if(!m){erros.push(`linha inválida no manifesto: ${linha}`);continue;}
  const rel=m[2];if(rel.startsWith('/')||rel.split('/').includes('..')||rel==='manifest.sha256'){erros.push(`caminho recusado: ${rel}`);continue;}
  if(vistos.has(rel))erros.push(`duplicado: ${rel}`);vistos.add(rel);
  try{if(sha256(ler(rel))!==m[1])erros.push(`hash diferente: ${rel}`);}catch{erros.push(`ausente: ${rel}`);}
 }
 for(const f of listar(pasta))if(f.rel!=='manifest.sha256'&&!vistos.has(f.rel))erros.push(`fora do manifesto: ${f.rel}`);
 let s;try{s=JSON.parse(ler('summary.json'));}catch{erros.push('summary.json ilegível');}
 if(s){
  if(s.schema_version!==ESQUEMA)erros.push('esquema desconhecido');
  if(shaEsperado&&s.tested_sha!==shaEsperado&&!s.tested_sha?.startsWith(shaEsperado))erros.push(`SHA testado ${s.tested_sha} ≠ esperado ${shaEsperado}`);
  for(const e of s.suites??[]){
   let log;try{log=ler(e.log_path).toString('utf8');}catch{erros.push(`log ausente: ${e.id}`);continue;}
   if(sha256(log)!==e.log_sha256)erros.push(`hash do log diferente: ${e.id}`);
   const c=contar(log);if(JSON.stringify(c)!==JSON.stringify(e.counts))erros.push(`contagens não batem com o log: ${e.id}`);
   if(classificar(e.exit_code,c)!==e.status)erros.push(`status não bate com o log: ${e.id}`);
  }
  if(s.environment?.blocked_reason===undefined&&(s.suites??[]).map(e=>e.id).join()!==ETAPAS.join())erros.push('conjunto de etapas incompleto ou fora de ordem');
  const ag=s.suites?.length?agregado(s.suites):'BLOCKED';
  if(ag!==s.aggregate_status)erros.push(`agregado ${s.aggregate_status} ≠ recalculado ${ag}`);
 }
 if(erros.length){console.error('Relatório NÃO conferido:\n  '+erros.join('\n  '));return 2;}
 console.log(`Relatório conferido: ${s.aggregate_status}, commit ${s.tested_sha}, ${s.suites.length} etapas, ${vistos.size} arquivos no manifesto.`);
 return codigoDe(s.aggregate_status);
}

// ---------- validar ----------
async function validar({ref,saida}){
 const inicio=agoraUtc(),run=randomUUID();
 const sha=git(['rev-parse','--verify',`${ref}^{commit}`]).trim(),arvore=git(['rev-parse',`${sha}^{tree}`]).trim();
 const pais=git(['rev-list','--parents','-n','1',sha]).trim().split(' ').slice(1);
 saida=resolve(saida??join(tmpdir(),'gradip-validacao',`${sha.slice(0,12)}-${inicio.replace(/[:.]/g,'')}`));
 if(existsSync(saida)&&readdirSync(saida).length){console.error(`A pasta de saída precisa ser nova ou vazia: ${saida}`);return 2;}
 mkdirSync(join(saida,'logs'),{recursive:true});
 const trabalho=mkdtempSync(join(tmpdir(),'gradip-validar-')),copia=join(trabalho,'repo');
 const etapas=[],limitacoes=[],ambiente={};
 const bloquear=motivo=>{ambiente.blocked_reason=motivo;console.error(`BLOQUEADO: ${motivo}`);};
 let imagem=null;
 try{
  // 1) Cópia fiel do commit.
  console.log(`Commit ${sha} (árvore ${arvore})`);
  mkdirSync(copia);const tar=join(trabalho,'commit.tar');
  git(['archive','--format=tar','-o',tar,sha]);execFileSync('tar',['-xf',tar,'-C',copia]);rmSync(tar);
  const esperado=new Map(git(['ls-tree','-r','-z','--full-tree',sha]).split('\0').filter(Boolean).map(l=>{const [meta,caminho]=l.split('\t');const [modo,tipo,obj]=meta.split(' ');return [caminho,{modo,tipo,obj}];}));
  const exportados=listar(copia),divergencias=[];
  for(const f of exportados){const e=esperado.get(f.rel);
   if(!e)divergencias.push(`a mais: ${f.rel}`);
   else if(e.tipo!=='blob'||e.modo==='120000'||f.link)divergencias.push(`tipo não suportado: ${f.rel}`);
   else if(blobGit(readFileSync(join(copia,f.rel)))!==e.obj)divergencias.push(`bytes diferentes do blob: ${f.rel}`);}
  for(const k of esperado.keys())if(!exportados.some(f=>f.rel===k))divergencias.push(`faltando: ${k}`);
  writeFileSync(join(saida,'logs','copia.log'),`${exportados.length} arquivos exportados; ${divergencias.length} divergência(s)\n${divergencias.join('\n')}\n`);
  if(divergencias.length){bloquear(`cópia do commit difere do Git em ${divergencias.length} arquivo(s)`);return;}
  ambiente.files=exportados.length;
  // Contêiner sem capacidades extras precisa poder escrever na cópia.
  const abrir=d=>{chmodSync(d,0o777);for(const n of readdirSync(d)){const p=join(d,n),st=lstatSync(p);if(st.isDirectory())abrir(p);else chmodSync(p,st.mode|0o666);}};
  abrir(copia);

  // CA extra opcional, para redes com inspeção TLS (só para baixar dependências).
  const ca=process.env.GRADIP_VALIDACAO_CA?resolve(process.env.GRADIP_VALIDACAO_CA):null;
  if(ca&&!existsSync(ca)){bloquear('GRADIP_VALIDACAO_CA aponta para arquivo inexistente');return;}
  if(ca)ambiente.extra_ca='usada para baixar dependências (GRADIP_VALIDACAO_CA)';
  // 2) Imagem da receita, da própria cópia do commit.
  const dockerfile=readFileSync(join(copia,'scripts/validacao/Dockerfile'));
  imagem=`gradip-validacao:${sha256(dockerfile).slice(0,16)}`;
  const versao=await rodar('docker',['version','--format','{{.Server.Version}}'],{log:join(saida,'logs','docker-version.log')});
  if(versao.codigo!==0){bloquear('Docker não respondeu (está ativo?)');return;}
  ambiente.docker_server=readFileSync(join(saida,'logs','docker-version.log'),'utf8').trim();
  const temImagem=(await rodar('docker',['image','inspect',imagem])).codigo===0;
  if(!temImagem){console.log('Construindo a imagem da validação (só na primeira vez)…');
   const b=await rodar('docker',['build','-t',imagem,join(copia,'scripts/validacao')],{log:join(saida,'logs','imagem.log'),timeoutMin:30});
   if(b.codigo!==0){bloquear('falha ao construir a imagem (ver logs/imagem.log)');return;}}
  ambiente.image=imagem;
  ambiente.image_id=execFileSync('docker',['image','inspect','--format','{{.Id}}',imagem],{encoding:'utf8'}).trim();
  ambiente.base_images=[...dockerfile.toString('utf8').matchAll(/^FROM (\S+)/gm)].map(m=>m[1]);
  const base=['run','--rm','--init',...(ca?['-v',`${ca}:/etc/gradip-ca.pem:ro`,'-e','NODE_EXTRA_CA_CERTS=/etc/gradip-ca.pem']:[]),'-v',`${copia}:/work`,'-w','/work','-e','CI=1','-e','WRANGLER_SEND_METRICS=false','-e','DO_NOT_TRACK=1','--label',`gradip-validacao=${run}`];

  // 3) Dependências exatas do package-lock (com rede).
  console.log('Instalando dependências (npm ci)…');
  const prep=await rodar('docker',[...base,imagem,'npm','ci','--no-audit','--no-fund'],{log:join(saida,'logs','preparar.log'),timeoutMin:15});
  if(prep.codigo!==0){bloquear('npm ci falhou (ver logs/preparar.log)');return;}
  const versoes=await rodar('docker',[...base,'--network','none',imagem,'node','-p','JSON.stringify({node:process.version,os:require("os").release()})'],{log:join(saida,'logs','versoes.log')});
  try{Object.assign(ambiente,JSON.parse(readFileSync(join(saida,'logs','versoes.log'),'utf8').trim().split('\n').pop()));}catch{limitacoes.push('versão do Node no contêiner não registrada');}
  if(versoes.codigo!==0)limitacoes.push('versão do Node no contêiner não registrada');

  // 4) Cada etapa num contêiner sem rede.
  for(const id of ETAPAS){
   process.stdout.write(`Etapa ${id}… `);
   const argv=['node','scripts/verificar.mjs','--etapa',id],log=`logs/${id}.log`;
   const r=await rodar('docker',[...base,'--network','none','--cap-drop','ALL','--security-opt','no-new-privileges','--shm-size','1g',imagem,...argv],{log:join(saida,log),timeoutMin:LIMITE_MIN[id]});
   const texto=readFileSync(join(saida,log),'utf8'),counts=contar(texto),status=classificar(r.codigo,counts);
   etapas.push({id,argv,required:true,exit_code:r.codigo,status,counts,seconds:r.segundos,timeout_min:LIMITE_MIN[id],log_path:log,log_sha256:sha256(texto)});
   console.log(`${status} (${r.segundos}s)`);
  }
 }finally{
  if(imagem)await rodar('docker',['container','prune','-f','--filter',`label=gradip-validacao=${run}`]);
  rmSync(trabalho,{recursive:true,force:true});
  const status=ambiente.blocked_reason?'BLOCKED':agregado(etapas);
  limitacoes.push('Contêiner Ubuntu 24.04 (imagem do Playwright) não é idêntico ao runner ubuntu-24.04 da CI.','Autochecagem: o relatório prova a integridade do pacote, não a autoria da execução.');
  const receita=Object.fromEntries(RECEITA.map(r=>{try{return [r,sha256(git(['show',`${sha}:${r}`],{encoding:'buffer'}))];}catch{return [r,null];}}));
  const resumo={schema_version:ESQUEMA,project_id:'GRADIP_Plataforma',run_id:run,origin:'LOCAL_DOCKER',tested_ref:ref,tested_sha:sha,tree_sha:arvore,parents:pais,
   recipe:receita,started_at:inicio,finished_at:agoraUtc(),
   executor:{host_platform:`${platform()} ${release()} ${arch()}`,host_node:process.version,tool:'scripts/validar-local.mjs'},
   environment:{network:'npm ci com rede; etapas com --network none',...ambiente},
   suites:etapas,aggregate_status:status,aggregate_exit_code:codigoDe(status),limitations:limitacoes};
  writeFileSync(join(saida,'summary.json'),JSON.stringify(resumo,null,1)+'\n');
  const n=c=>c==null?'—':c.executor==='verificar-dados'?`${c.achados} achado(s)`:`${c.pass??'?'} ok, ${c.fail??'?'} falha(s)`;
  const md=[`## Validação local (Lunaris DEV, VL 1.0): ${status}`,'',
   `- **Commit testado:** \`${sha}\` (árvore \`${arvore}\`)`,`- **Origem:** LOCAL_DOCKER, imagem \`${ambiente.image??'—'}\` (bases: ${(ambiente.base_images??[]).map(b=>'\`'+b.split('@')[0]+'\`').join(', ')||'—'}), Node ${ambiente.node??'?'}, Docker ${ambiente.docker_server??'?'}`,
   `- **Execução:** ${inicio} → ${resumo.finished_at} (UTC), run \`${run}\``,
   ...(ambiente.blocked_reason?[`- **Bloqueio:** ${ambiente.blocked_reason}`]:[]),'',
   '| Etapa | Resultado | Contagem | Tempo |','| --- | --- | --- | --- |',
   ...etapas.map(e=>`| ${e.id} | ${e.status} | ${n(e.counts)} | ${e.seconds}s |`),'',
   `Limitações: ${limitacoes.join(' ')}`,'',
   `Conferir: \`node scripts/validar-local.mjs --conferir <pasta> --sha ${sha.slice(0,12)}\``,''].join('\n');
  writeFileSync(join(saida,'REPORT.md'),md);
  const arquivos=listar(saida).filter(f=>f.rel!=='manifest.sha256').map(f=>f.rel).sort();
  writeFileSync(join(saida,'manifest.sha256'),arquivos.map(f=>`${sha256(readFileSync(join(saida,f)))}  ${f}`).join('\n')+'\n');
  console.log(`\n${md}\nRelatório em ${saida}`);
  process.exitCode=codigoDe(status);
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const a=process.argv.slice(2),op={ref:'HEAD'};
 for(let i=0;i<a.length;i++){
  if(a[i]==='--ref')op.ref=a[++i];else if(a[i]==='--saida')op.saida=a[++i];
  else if(a[i]==='--conferir')op.conferir=a[++i];else if(a[i]==='--sha')op.sha=a[++i];
  else{console.error(`Argumento desconhecido: ${a[i]}`);process.exit(2);}
 }
 if(op.conferir)process.exitCode=conferir(resolve(op.conferir),op.sha);
 else await validar(op);
}
