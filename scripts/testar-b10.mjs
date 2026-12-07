// Verificação B10 local: banco temporário, sem publicação nem conta externa.
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync,readdirSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {modeloMigrado} from '../tests/banco/apoio/d1_local.mjs';import {construir} from '../laboratorio/trt-demo/construir.mjs';
const navegador=process.argv.includes('--navegador');if(process.argv.slice(2).some(x=>x!=='--navegador'))throw new Error('Uso: node scripts/testar-b10.mjs [--navegador]');
const modelo=modeloMigrado();let portais;
try{if(navegador){portais=mkdtempSync(join(tmpdir(),'gradip-b10-portais-'));await construir(portais,{googleClient:'ficticio-local.apps.googleusercontent.com',dadosReais:true});}
 const arquivos=readdirSync('tests/estrutura').filter(x=>x.endsWith('.test.mjs')&&(navegador?x.includes('browser'):!x.includes('browser'))).sort().map(x=>'tests/estrutura/'+x);
 process.exitCode=await new Promise((ok,erro)=>{const p=spawn(process.execPath,['--test','--test-concurrency=1',...arquivos],{stdio:'inherit',env:{...process.env,GRADIP_MODELO:modelo,...(portais?{GRADIP_DEMO_DIST:portais}:{})}});p.on('error',erro);p.on('close',c=>ok(c??1));});
}finally{if(portais)rmSync(portais,{recursive:true,force:true});if(!process.env.GRADIP_MODELO)rmSync(modelo,{recursive:true,force:true});}
