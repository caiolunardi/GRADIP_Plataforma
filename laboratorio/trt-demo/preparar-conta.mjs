// Só lê a conta e metadados remotos; grava apenas configuração privada local.
// Reaproveita o login padrão existente, sem criar ou copiar credenciais.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {conferirCadastro} from './cadastro-google.mjs';
const a=process.argv.slice(2),v=k=>a.includes(k)?a[a.indexOf(k)+1]:null;
const saida=resolve(v('--saida')??'.'),conta=v('--conta'),perfil=v('--perfil')??'default';
let seq=0;
try{
 if(!/^[0-9a-f]{32}$/i.test(conta??'')||!/^[a-zA-Z0-9_-]+$/.test(perfil))throw new Error('CONTA_OU_PERFIL_INVALIDO');
 mkdirSync(saida,{recursive:true});
 const cfg=join(saida,'leitura-conta.json');writeFileSync(cfg,JSON.stringify({name:'gradip-preparo-conta',account_id:conta,compatibility_date:'2026-11-28'}));
 const require=createRequire(join(resolve(v('--ferramentas')??'.'),'package.json')),bin=join(dirname(require.resolve('wrangler/package.json')),'bin/wrangler.js');
 const env={...process.env,CLOUDFLARE_ACCOUNT_ID:conta,CLOUDFLARE_AUTH_PROFILE:perfil,CI:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',WRANGLER_LOG_PATH:join(saida,'preparo-conta-privado.log')};
 for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k];
 const wr=args=>{
  const r=spawnSync(process.execPath,[bin,...args,'--config',cfg],{cwd:saida,env,encoding:'utf8',timeout:120000});
  writeFileSync(join(saida,'preparo-'+(++seq)+'-privado.txt'),String(r.stdout??'')+'\n'+String(r.stderr??''),{mode:0o600});
  if(r.status!==0)throw new Error('LEITURA_CLOUDFLARE_FALHOU');
  const s=r.stdout.replace(/\x1b\[[0-9;]*m/g,'').trim();
  for(const i of [0,...Array.from(s.matchAll(/\n(?=[\[{])/g),m=>m.index+1)])try{return JSON.parse(s.slice(i));}catch{}
  throw new Error('RESPOSTA_CLOUDFLARE_INVALIDA');
 };
 if(!wr(['whoami','--json']).accounts?.some(x=>x.id===conta))throw new Error('CONTA_DIVERGENTE');
 const bancos=wr(['d1','list','--json']),homologacao=bancos.filter(x=>x.name==='gradip-homologacao');
 if(homologacao.length!==1||!/^[-0-9a-f]{36}$/i.test(homologacao[0].uuid??''))throw new Error('D1_DE_REFERENCIA_NAO_LOCALIZADO');
 const provaPath=resolve(v('--prova-p2')??join(saida,'prova-conta-piloto-privada.json'));
 if(existsSync(provaPath)){
  const antiga=JSON.parse(readFileSync(provaPath,'utf8').replace(/^\uFEFF/,''));
  if(antiga.conta_esperada!==conta||antiga.nome!=='gradip-homologacao'||antiga.id!==homologacao[0].uuid)throw new Error('PROVA_EXISTENTE_DIVERGENTE');
 }
 const arquivo=resolve(v('--config-google')??join(saida,'config-google-privada.json'));
 let cadastro;
 if(existsSync(arquivo)){
  cadastro=conferirCadastro(JSON.parse(readFileSync(arquivo,'utf8').replace(/^\uFEFF/,'')));
  if(v('--email')&&cadastro.email!==v('--email').toLowerCase())throw new Error('CONTA_GOOGLE_DIVERGENTE');
 }else{
  let cliente=v('--cliente');
  if(!cliente){
   const candidatos=new Set();
   for(const worker of ['gradip-banco-homologacao','gradip-plataforma-beta','gradip-servidores-beta']){
    try{
     const ds=wr(['deployments','list','--name',worker,'--json']);
     const d=ds.toSorted((x,y)=>String(x.created_on).localeCompare(String(y.created_on))).at(-1);
     if(d?.versions?.length!==1||d.versions[0].percentage!==100)continue;
     const versao=wr(['versions','view',d.versions[0].version_id,'--name',worker,'--json']);
     for(const b of versao.resources?.bindings??[])if(b.type==='plain_text'&&['GOOGLE_CLIENTES','VITE_GOOGLE_CLIENT_ID'].includes(b.name)){
      for(const s of String(b.text??'').split(','))if(/^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(s.trim()))candidatos.add(s.trim());
     }
    }catch{}
   }
   if(candidatos.size===1)cliente=[...candidatos][0];
   if(!cliente){console.log(JSON.stringify({preparo_conta_piloto:'PENDENTE',motivo:'CLIENTE_GOOGLE_NAO_LOCALIZADO',somente_leitura_remota:true,acao:'INFORMAR_CLIENTE_WEB_EXISTENTE_SEM_SEGREDO'}));process.exit(3);}
  }
  cadastro=conferirCadastro({google_client_id:cliente,email:v('--email'),nome:v('--nome'),numero_usp:'9900003',ingresso_ano:2024,ingresso_semestre:1});
 }
 mkdirSync(dirname(provaPath),{recursive:true});mkdirSync(dirname(arquivo),{recursive:true});
 if(!existsSync(provaPath))writeFileSync(provaPath,JSON.stringify({nome:'gradip-homologacao',id:homologacao[0].uuid,conta_esperada:conta,origem:'LEITURA_ATUAL_CONTA_E_UUID',coletada_em:new Date().toISOString()},null,2),{mode:0o600});
 if(!existsSync(arquivo))writeFileSync(arquivo,JSON.stringify(cadastro,null,2),{mode:0o600});
 console.log(JSON.stringify({preparo_conta_piloto:'OK',somente_leitura_remota:true,configuracao:'SALVA_PRIVADAMENTE',origem_identidade:'PRIMEIRO_LOGIN_GOOGLE',perfil,credenciais_lidas:false}));
}catch(e){console.log(JSON.stringify({preparo_conta_piloto:'INTERROMPIDO',somente_leitura_remota:true,motivo:/^[A-Z0-9_]+$/.test(e.message)?e.message:'FALHA_LOCAL'}));process.exitCode=2;}
