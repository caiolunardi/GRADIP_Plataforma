// Recusas do publicador, sem credenciais e sem rede. O Wrangler desta
// suíte é simulado: não representa publicação nem execução remota.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {RAIZ} from './construir.mjs';

function fixture(t,modo='conta_errada'){
 const dir=mkdtempSync(join(tmpdir(),'gradip-demo-operador-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const tools=join(dir,'tools'),pkg=join(tools,'node_modules/wrangler'),saida=join(dir,'privado'),prova=join(dir,'prova.json'),audit=join(dir,'chamadas.jsonl');mkdirSync(join(pkg,'bin'),{recursive:true});
 writeFileSync(join(tools,'package.json'),'{}');writeFileSync(join(pkg,'package.json'),'{}');
 writeFileSync(prova,JSON.stringify({nome:'gradip-homologacao',conta_esperada:'1'.repeat(32),id:'00000000-0000-4000-8000-000000000003'}));
 writeFileSync(join(pkg,'bin/wrangler.js'),`const fs=require('node:fs');const a=process.argv.slice(2);if(process.env.CLOUDFLARE_API_TOKEN||process.env.CF_API_TOKEN)process.exit(91);if(process.env.CLOUDFLARE_AUTH_PROFILE!=='gradip-institucional')process.exit(92);fs.appendFileSync(process.env.GRADIP_DEMO_TESTE_AUDIT,JSON.stringify(a)+'\\n');if(a[0]==='whoami')console.log(JSON.stringify({accounts:[{id:'${modo==='conta_errada'?'2':'1'}'.repeat(32)}]}));else if(a[0]==='d1'&&a[1]==='list')console.log(JSON.stringify([{name:'gradip-demo-congregacao-20261130',uuid:'00000000-0000-4000-8000-000000090030'}]));else process.exit(93);`);
 const rodar=(args=[])=>spawnSync(process.execPath,[join(RAIZ,'laboratorio/trt-demo/publicar.mjs'),'--saida',saida,'--ferramentas',tools,'--prova-p2',prova,...args],{encoding:'utf8',env:{...process.env,GRADIP_DEMO_TESTE_AUDIT:audit,CLOUDFLARE_API_TOKEN:'credencial-ficticia-nao-utilizar',CF_API_TOKEN:'outra-credencial-ficticia'}});
 return {dir,saida,prova,rodar,chamadas:()=>existsSync(audit)?readFileSync(audit,'utf8').trim().split('\n').map(JSON.parse):[]};
}
test('plano não cria pasta de operação e não chama o Wrangler',t=>{const c=fixture(t),r=c.rodar();assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).demonstracao_congregacao,'PLANO');assert.equal(existsSync(c.saida),false);assert.deepEqual(c.chamadas(),[]);});
test('prova inválida é recusada antes do Wrangler',t=>{const c=fixture(t);writeFileSync(c.prova,JSON.stringify({nome:'outro-banco'}));const r=c.rodar(['--executar']);assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).motivo,'PROVA_INSTITUCIONAL_INVALIDA');assert.deepEqual(c.chamadas(),[]);});
test('conta divergente é recusada; tokens do ambiente não chegam ao CLI',t=>{const c=fixture(t),r=c.rodar(['--executar']);assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).motivo,'PERFIL_NAO_CONFERE_COM_PROVA');assert.deepEqual(c.chamadas().map(a=>a[0]),['whoami']);});
test('banco existente sem prova privada não é adotado nem recebe escrita',t=>{const c=fixture(t,'banco_existente'),r=c.rodar(['--executar']);assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).motivo,'BANCO_EXISTENTE_SEM_PROVA_DESTA_EXECUCAO');assert.deepEqual(c.chamadas().map(a=>a.slice(0,2)),[['whoami','--json'],['d1','list']]);});
