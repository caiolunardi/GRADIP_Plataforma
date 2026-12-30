// SQL e verificacoes pelo Wrangler real --local. Identidade/bookmark simulados.
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync, mkdirSync, existsSync, symlinkSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { fixture } from './testes_aplicar_0046.mjs';
import { admitir } from './admitir_p3.mjs';
const ferramentas=resolve(process.argv[2]);
const f=fixture('admissao-d1-real',14,resolve(process.argv[3]));f.db.close();
const estado=join(f.raiz,'estado'),config=join(f.raiz,'seed.json');
writeFileSync(config,JSON.stringify({name:'gradip-banco',compatibility_date:'2026-11-13',env:{homologacao:{name:'gradip-banco-homologacao',d1_databases:[{binding:'BANCO',database_name:'gradip-homologacao',database_id:f.id,migrations_dir:join(f.preparo,'codigo/migrations')}]}}}));
const env={...process.env,CI:'1',DO_NOT_TRACK:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false'};
for(const k of Object.keys(env))if(k.startsWith('CLOUDFLARE_')||k.startsWith('CF_'))delete env[k];
let chamadas=0,escritas=0;
const local=a=>{
 assert.ok(a.includes('--local')&&!a.includes('--remote'));chamadas++;
 const r=spawnSync(process.execPath,[join(ferramentas,'node_modules/wrangler/bin/wrangler.js'),...a],{cwd:f.raiz,env,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024});
 if(r.status!==0)console.error(r.stdout+'\n'+r.stderr);return r;
};
assert.equal(local(['d1','migrations','apply','BANCO','--env','homologacao','--config',config,'--local','--persist-to',estado]).status,0);
writeFileSync(join(f.preparo,'publicacao-worker-ok.json'),JSON.stringify({revisao:'5c8376cb7e91fdb9c7008b9771c09eafba9c30a4',worker_publicado:true,worker_url:'https://gradip-banco-homologacao.gradip-usp.workers.dev'}));
writeFileSync(join(f.preparo,'diagnostico-http-123.json'),JSON.stringify({diagnostico_http_p3:'OK',worker_url:'https://gradip-banco-homologacao.gradip-usp.workers.dev',estado_local_worker_publicado:true,provas:['cors-aluno','cors-equipe','token-ficticio-recusado'].map(teste=>({teste,ok:true}))}));
const chamar=(_bin,args)=>{
 const a=args.slice(1),ok=v=>({status:0,stdout:JSON.stringify(v),stderr:''});
 if(a[0]==='whoami')return ok({accounts:[{id:f.conta}]});
 if(a[1]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);
 if(a[1]==='info')return ok({name:'gradip-homologacao',uuid:f.id});
 if(a[1]==='time-travel')return ok({bookmark:'aaaaaaaa-bbbbbbbb-cccccccc-'+'d'.repeat(32)});
 if(a.includes('--file'))escritas++;
 if(a[1]==='export'){
   const padrao=join(dirname(a[a.indexOf('--config')+1]),'.wrangler','state');mkdirSync(dirname(padrao),{recursive:true});
   if(!existsSync(padrao))symlinkSync(estado,padrao,'dir');return local([...a.filter(x=>x!=='--remote'),'--local']);
 }
 return local([...a.filter(x=>x!=='--remote'),'--local','--persist-to',estado]);
};
const options={...f,ferramentas,chamar,email:'gestor.ficticio@gmail.com',nome:'Gestor Ficticio'};
const a=await admitir(options);assert.equal(a.admissao,'APLICADA');
const b=await admitir(options);assert.equal(b.admissao,'JA_CONFIRMADA');assert.equal(escritas,1);
// Repetir o SQL original em D1 local deve falhar e preservar as contagens.
const plano=JSON.parse(readFileSync(join(f.preparo,'admissao-inicial-plano.json'),'utf8'));
const {gerar}=await import(pathToFileURL(join(f.preparo,'codigo/docs/banco/homologacao/p3_admissao_inicial.mjs')).href);
const fila=[plano.ids.pessoa,plano.ids.admissao,plano.ids.evento,...plano.ids.atribuicoes];
const sql=gerar({email:options.email,nome:options.nome,raiz:join(f.preparo,'codigo'),saida:join(f.preparo,'repetir.sql'),novoUuid:()=>fila.shift()}).texto;
writeFileSync(join(f.preparo,'repetir.sql'),"SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM ace_admissoes WHERE admitida_por_pessoa_id IS NULL) THEN 1 ELSE json_extract('GRADIP_ADMISSAO_PREEXISTENTE','$') END;\n"+sql);
assert.notEqual(local(['d1','execute','BANCO','--env','homologacao','--config',config,'--local','--persist-to',estado,'--file',join(f.preparo,'repetir.sql')]).status,0);
const resultado=local(['d1','execute','BANCO','--env','homologacao','--config',config,'--local','--persist-to',estado,'--json','--command','SELECT (SELECT count(*) FROM ace_admissoes) admissoes,(SELECT count(*) FROM ace_atribuicoes) perfis,(SELECT count(*) FROM aud_eventos) eventos']);
assert.equal(resultado.status,0);assert.deepEqual(JSON.parse(resultado.stdout)[0].results[0],{admissoes:1,perfis:3,eventos:1});
console.log(JSON.stringify({ensaio:'admissao D1 local',ok:true,wrangler:'4.162.0 real',migrations:14,catalogo:'5/5',admissoes:1,perfis:3,eventos:1,aplicacoes:escritas,repeticao:'SEM_DUPLICAR',guarda_no_D1:'RECUSOU',chamadas_locais:chamadas,identidade_e_bookmark:'simulados',operacoes_remotas:0}));
