// Publica os dois portais reais a partir de qualquer computador do
// responsável. Só precisa do clone e do login na Cloudflare:
// - a configuração (login Google, envio de e-mails) é lida da versão que está
//   no ar, e as senhas continuam guardadas na Cloudflare;
// - só publica o commit que está no main do GitHub;
// - não importa pessoas e não baixa cópia do banco.
// Uso: publicar.ps1 [-Conferir]. Ver docs/portal/PUBLICAR.md.
import {writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve,dirname,basename} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {construir as construirPortais,RAIZ} from '../laboratorio/trt-demo/construir.mjs';
import {MARCA_REAL} from '../laboratorio/pessoas-reais/importacao.mjs';
import {conferirMigrations,migrationsEsperadas,aplicarMigrationsAditivas} from '../laboratorio/pessoas-reais/atualizar-formularios.mjs';
import {BANCO,WORKERS,URLS,CRONS,VARS_FIXAS,configBase,marcaDoCommit,conferirNoAr} from '../laboratorio/pessoas-reais/portais.mjs';

export const VERSAO_WRANGLER='4.162.0';
const PORTAIS=['ALUNO','EQUIPE'],SEGREDOS=['IMPRESSAO_CHAVE'];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLIENTE=/^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i;
const fail=m=>{throw new Error(m);};
const json=s=>{const x=String(s).replace(/\x1b\[[0-9;]*m/g,'').trim();for(const i of [0,...Array.from(x.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(x.slice(i));}catch{}fail('RESPOSTA_WRANGLER_INVALIDA');};

// O que vai ao ar é exatamente o main do GitHub, em qualquer computador.
export function conferirCodigo(git){
 git(['fetch','--quiet','origin','main']);
 const commit=git(['rev-parse','HEAD']).trim();
 if(!/^[0-9a-f]{40}$/.test(commit)||commit!==git(['rev-parse','origin/main']).trim())fail('CODIGO_DIFERENTE_DO_MAIN');
 if(git(['status','--porcelain','--untracked-files=no']).trim())fail('ALTERACOES_LOCAIS_NAO_ENVIADAS');
 if(git(['status','--porcelain','--untracked-files=all','--','src','shared','worker','migrations','laboratorio','public','scripts']).trim())fail('ARQUIVOS_LOCAIS_NAO_ENVIADOS');
 return commit;
}

// Configuração e senhas da versão no ar. As senhas aparecem só pelo nome.
export function lerVersao(detalhe,versao,banco){
 const bindings=detalhe?.resources?.bindings;
 if(detalhe?.id!==versao||!Array.isArray(bindings))fail('VERSAO_NO_AR_ILEGIVEL');
 const d1=bindings.find(b=>b.name==='BANCO'&&b.type==='d1');
 if(!d1||(d1.id??d1.database_id)!==banco)fail('PORTAL_NO_AR_NAO_USA_O_BANCO_REAL');
 const vars=Object.fromEntries(bindings.filter(b=>b.type==='plain_text').map(b=>[b.name,b.text]));
 if(Object.values(vars).some(v=>typeof v!=='string')||bindings.some(b=>b.type==='json'))fail('CONFIGURACAO_NO_AR_ILEGIVEL');
 const segredos=bindings.filter(b=>b.type==='secret_text').map(b=>b.name).sort();
 if(vars.AMBIENTE!==MARCA_REAL||!CLIENTE.test(vars.GOOGLE_CLIENTES??'')||!vars.PILOTO_CONTAS)fail('PORTAL_NO_AR_SEM_CONFIGURACAO_REAL');
 if(SEGREDOS.some(s=>!segredos.includes(s)))fail('PORTAL_NO_AR_SEM_SENHAS');
 return {versao,vars,segredos};
}

// wr(args,conta) roda o Wrangler e devolve a saída; os demais são trocados nos testes.
export async function publicar({wr,git,saida,ferramentas,soConferir=false,construir=construirPortais,noAr=conferirNoAr,buscar=fetch,log=console.log,esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
 const controle=join(saida,'controle.json'),gravar=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2),{mode:0o600});
 log('1/6 Conferindo se o codigo e o do main...');
 const commit=conferirCodigo(git);

 log('2/6 Conferindo a conta da Cloudflare e o banco...');
 gravar(controle,{name:'gradip-publicar-controle',compatibility_date:'2026-11-28'});
 const alvos=[];
 for(const c of json(wr(['whoami','--json'])).accounts??[])for(const b of json(wr(['d1','list','--json'],c.id)))if(b.name===BANCO)alvos.push({conta:c.id,id:b.uuid});
 if(!alvos.length)fail('CONTA_SEM_O_BANCO_DO_PORTAL');
 if(alvos.length>1||!UUID.test(alvos[0].id)||!/^[0-9a-f]{32}$/.test(alvos[0].conta))fail('BANCO_DO_PORTAL_AMBIGUO');
 const {conta,id}=alvos[0],w=args=>wr(args,conta);
 gravar(controle,{name:'gradip-publicar-controle',account_id:conta,compatibility_date:'2026-11-28',d1_databases:[{binding:'BANCO',database_name:BANCO,database_id:id}]});
 const consulta=s=>{const r=json(w(['d1','execute','BANCO','--remote','--json','--command',s]));if(!Array.isArray(r)||r.some(x=>x.success!==true||!Array.isArray(x.results)))fail('CONSULTA_D1_INVALIDA');return r.flatMap(x=>x.results);};
 const marca=consulta('SELECT marca FROM demo_congregacao WHERE id=1');
 if(marca.length!==1||marca[0].marca!==MARCA_REAL||!consulta("SELECT 1 AS ok FROM pes_importacoes WHERE estado='CONCLUIDA' LIMIT 1").length)fail('BANCO_NAO_ESTA_EM_USO_REAL');

 log('3/6 Lendo a configuracao que esta no ar...');
 const versaoAtual=p=>{const d=json(w(['deployments','list','--name',WORKERS[p],'--json'])).toSorted((a,b)=>String(a.created_on).localeCompare(String(b.created_on))).at(-1);if(d?.versions?.length!==1||d.versions[0].percentage!==100||!UUID.test(d.versions[0].version_id))fail('IMPLANTACAO_NAO_UNITARIA');return d.versions[0].version_id;};
 const detalhe=(p,v)=>json(w(['versions','view',v,'--name',WORKERS[p],'--json']));
 const antes=Object.fromEntries(PORTAIS.map(p=>{const v=versaoAtual(p);return [p,lerVersao(detalhe(p,v),v,id)];}));
 if(antes.ALUNO.vars.GOOGLE_CLIENTES!==antes.EQUIPE.vars.GOOGLE_CLIENTES||PORTAIS.some(p=>antes[p].vars.DEMO_PORTAL!==p))fail('CONFIGURACAO_DOS_PORTAIS_DIVERGENTE');
 const pendentes=migrationsEsperadas(RAIZ).slice(conferirMigrations(consulta,RAIZ,{aceitarAditivas:true})).map(m=>m.nome);
 if(soConferir){const r={publicacao:'SO_CONFERENCIA',commit,mudancas_no_banco:pendentes,versoes_no_ar:{ALUNO:antes.ALUNO.versao,EQUIPE:antes.EQUIPE.versao}};log(JSON.stringify(r));return r;}

 log('4/6 Montando os portais...');
 const artefatos=join(saida,'artefatos');await construir(artefatos,{ferramentas,googleClient:antes.ALUNO.vars.GOOGLE_CLIENTES,dadosReais:true});

 log('5/6 Mudancas no banco: '+(pendentes.length||'nenhuma')+'.');
 let ponto=null;
 const aplicadas=pendentes.length?aplicarMigrationsAditivas({consulta,wr:w,raiz:RAIZ,saida,estado:{},save(){},controle,gravar,pontoDeRetorno(){
  ponto=json(w(['d1','time-travel','info','BANCO','--json'])).bookmark;if(typeof ponto!=='string'||!/^[0-9a-f-]{20,}$/i.test(ponto))fail('PONTO_DE_RETORNO_AUSENTE');
  log('Ponto de retorno do banco (guarde se algo der errado): '+ponto);return ponto;
 }}):0;

 const depois={};
 for(const p of PORTAIS){
  log('6/6 Publicando o portal '+(p==='ALUNO'?'do aluno':'da equipe')+'...');
  // Outro computador publicou enquanto este preparava: parar, sem sobrescrever.
  if(versaoAtual(p)!==antes[p].versao)fail('OUTRA_PUBLICACAO_EM_ANDAMENTO');
  const base=configBase({conta,id,vars:antes[p].vars});
  gravar(controle,{...base,name:WORKERS[p],assets:{...base.assets,directory:join(artefatos,p.toLowerCase())},triggers:{crons:CRONS[p]}});
  if(!w(['deploy','--no-autoconfig','--old-asset-ttl','604800','--tag',marcaDoCommit(commit)]).includes(URLS[p]))fail('URL_PUBLICADA_DIVERGENTE');
  const v=versaoAtual(p),nova=lerVersao(detalhe(p,v),v,id);
  if(v===antes[p].versao)fail('VERSAO_NOVA_NAO_ENTROU_NO_AR');
  if(JSON.stringify(nova.segredos)!==JSON.stringify(antes[p].segredos)||Object.entries({...antes[p].vars,...VARS_FIXAS}).some(([k,x])=>nova.vars[k]!==x))fail('CONFIGURACAO_MUDOU_NA_PUBLICACAO');
  depois[p]=v;
 }

 for(const p of PORTAIS)for(let i=1;;i++)try{await noAr(p,buscar);break;}catch(e){if(i===4)throw e;await esperar(5000);}
 if(antes.EQUIPE.vars.ADAPTADOR_AUDIENCIAS){const r=await buscar(URLS.EQUIPE+'/api/adaptador/reservar',{method:'POST',headers:{'content-type':'application/json','x-gradip-cliente':'ADAPTADOR_WORKSPACE'},body:'{}',signal:AbortSignal.timeout(30000)});if(r.status!==401)fail('ROTA_DO_ADAPTADOR_NAO_CONFIRMADA');}
 if(consulta('PRAGMA foreign_key_check').length)fail('VIOLACAO_FK');
 const r={publicacao:'OK',commit,mudancas_no_banco:aplicadas,...(ponto?{ponto_de_retorno:ponto}:{}),versoes:depois,versoes_anteriores:{ALUNO:antes.ALUNO.versao,EQUIPE:antes.EQUIPE.versao},urls:URLS};
 log(JSON.stringify(r));return r;
}

export const EXPLICACAO={
 CODIGO_DIFERENTE_DO_MAIN:'Este clone nao esta igual ao main do GitHub. Rode o publicar.ps1, que atualiza sozinho.',
 ALTERACOES_LOCAIS_NAO_ENVIADAS:'Ha arquivos alterados neste computador que nao estao no GitHub.',
 ARQUIVOS_LOCAIS_NAO_ENVIADOS:'Ha arquivos novos neste computador que nao estao no GitHub.',
 CONTA_SEM_O_BANCO_DO_PORTAL:'A conta logada na Cloudflare nao e a do portal. Saia com "wrangler logout" e entre com a conta certa.',
 OUTRA_PUBLICACAO_EM_ANDAMENTO:'Outro computador publicou ao mesmo tempo. Espere terminar e rode de novo.',
 PORTAL_NO_AR_NAO_USA_O_BANCO_REAL:'O que esta no ar nao e o portal real. Nada foi publicado: peca ajuda antes de continuar.',
};

async function principal(a=process.argv.slice(2)){
 const valor=k=>a.includes(k)?a[a.indexOf(k)+1]:null,ferramentas=resolve(valor('--ferramentas')??RAIZ),pasta=join(RAIZ,'.publicacao');
 // Dentro do clone, e não na pasta do usuário do Windows, cujo nome pode ter
 // acento e espaço. Fora do Git e apagada no fim.
 mkdirSync(pasta,{recursive:true});const saida=mkdtempSync(join(pasta,'execucao-'));
 try{
  const require=createRequire(join(ferramentas,'package.json'));
  if(require('wrangler/package.json').version!==VERSAO_WRANGLER)fail('VERSAO_WRANGLER_DIVERGENTE');
  const bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js');
  const ambiente={...process.env,CLOUDFLARE_AUTH_PROFILE:'default',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',NO_COLOR:'1',WRANGLER_LOG_PATH:join(saida,'wrangler.log')};
  for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL','CLOUDFLARE_ACCOUNT_ID','CF_ACCOUNT_ID'])delete ambiente[k];
  const rodar=(args,conta)=>spawnSync(process.execPath,[bin,...args,'--config',join(saida,'controle.json')],{cwd:saida,env:{...ambiente,CI:'1',...(conta?{CLOUDFLARE_ACCOUNT_ID:conta}:{})},input:'y\n',encoding:'utf8',timeout:600000,maxBuffer:64*1024*1024});
  const wr=(args,conta)=>{const r=rodar(args,conta);if(r.status!==0){console.error(String(r.stderr??'').trim().split('\n').slice(-15).join('\n'));fail('WRANGLER_FALHOU_'+args.slice(0,2).filter(x=>/^[a-z0-9-]+$/.test(x)&&!x.startsWith('-')).join('_').toUpperCase().replaceAll('-','_'));}return String(r.stdout??'');};
  const git=args=>{const r=spawnSync('git',args,{cwd:RAIZ,encoding:'utf8'});if(r.status!==0)fail('GIT_FALHOU_'+args[0].toUpperCase().replaceAll('-','_'));return r.stdout;};
  writeFileSync(join(saida,'controle.json'),'{"name":"gradip-publicar-controle","compatibility_date":"2026-11-28"}');
  if(rodar(['whoami','--json']).status!==0){
   console.log('Primeira vez neste computador: entre na Cloudflare pela janela do navegador que vai abrir.');
   if(spawnSync(process.execPath,[bin,'login'],{cwd:saida,env:ambiente,stdio:'inherit'}).status!==0)fail('LOGIN_CLOUDFLARE_NAO_CONCLUIDO');
  }
  await publicar({wr,git,saida,ferramentas,soConferir:a.includes('--conferir')});
 }catch(e){
  const motivo=/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL';if(motivo==='FALHA_LOCAL')console.error(e.message);
  console.log(JSON.stringify({publicacao:'INTERROMPIDA',motivo,...(EXPLICACAO[motivo]?{explicacao:EXPLICACAO[motivo]}:{})}));process.exitCode=2;
 }finally{rmSync(saida,{recursive:true,force:true});}
}
if(process.argv[1]&&basename(process.argv[1])===basename(fileURLToPath(import.meta.url)))await principal();
