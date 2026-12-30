import {mkdirSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
const base=import.meta.dirname,repo=resolve(process.argv[2]||join(base,'codigo')),ferramentas=resolve(process.argv[3]||'<ferramentas>'),modelo=resolve(process.argv[4]||join(base,'trabalho-isolado','estado')),saida=join(base,'saidas-reteste-portavel'),temporarios=join(base,'temporarios');
mkdirSync(saida,{recursive:true});mkdirSync(temporarios,{recursive:true});
const env={...process.env,WRANGLER_FERRAMENTAS:ferramentas,GRADIP_MODELO:modelo,GRADIP_MATRIZ:join(saida,'casos.jsonl'),WRANGLER_LOG_PATH:join(saida,'logs-wrangler'),WRANGLER_REGISTRY_PATH:join(saida,'registry-wrangler'),WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',DO_NOT_TRACK:'1',CI:'1',TEMP:temporarios,TMP:temporarios};
for(const k of Object.keys(env))if(k.startsWith('CLOUDFLARE_')||['CF_API_TOKEN','CF_API_KEY','CF_EMAIL'].includes(k))delete env[k];
writeFileSync(env.GRADIP_MATRIZ,'');
const registros=[];
for(const nome of ['p3_gmail_0046','p3_transicao_0042']){
 const r=spawnSync(process.execPath,['--no-warnings','--test','--test-reporter=tap',join(repo,'tests/banco',nome+'.test.mjs')],{cwd:repo,env,encoding:'utf8',windowsHide:true,timeout:900000,maxBuffer:16*1024*1024});
 writeFileSync(join(saida,nome+'.tap'),r.stdout||'');writeFileSync(join(saida,nome+'.stderr'),r.stderr||'');
 const s=r.stdout||'';const x={arquivo:nome,status:r.status,signal:r.signal,erro:r.error?.message??null,testes:Number(/^# tests (\d+)$/m.exec(s)?.[1]),passam:Number(/^# pass (\d+)$/m.exec(s)?.[1]),falham:Number(/^# fail (\d+)$/m.exec(s)?.[1])};
 registros.push(x);writeFileSync(join(saida,'registros.json'),JSON.stringify(registros,null,2));console.log(JSON.stringify(x));
}
if(registros.some(x=>x.status!==0))process.exitCode=1;
