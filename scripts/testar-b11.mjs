// Verificação B11 (grade horária, teóricas) local: banco temporário e dados
// fictícios, sem publicação nem conta externa. Com --navegador, constrói os
// portais e roda a jornada no Chromium (PLAYWRIGHT_CHROMIUM_EXECUTABLE).
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {modeloMigrado} from '../tests/banco/apoio/d1_local.mjs';import {construir} from '../laboratorio/trt-demo/construir.mjs';
const navegador=process.argv.includes('--navegador');if(process.argv.slice(2).some(x=>x!=='--navegador'))throw new Error('Uso: node scripts/testar-b11.mjs [--navegador]');
const modelo=modeloMigrado();let portais;
try{if(navegador){portais=mkdtempSync(join(tmpdir(),'gradip-b11-portais-'));await construir(portais,{googleClient:'ficticio-local.apps.googleusercontent.com',dadosReais:true});}
 const arquivos=navegador?['laboratorio/pessoas-reais/grade.browser.test.mjs']:['tests/frontend/grade-horaria.test.mjs','tests/banco/p4_gh.test.mjs'];
 process.exitCode=await new Promise((ok,erro)=>{const p=spawn(process.execPath,['--test','--test-concurrency=1',...arquivos],{stdio:'inherit',env:{...process.env,GRADIP_MODELO:modelo,...(portais?{GRADIP_DEMO_DIST:portais}:{})}});p.on('error',erro);p.on('close',c=>ok(c??1));});
}finally{if(portais)rmSync(portais,{recursive:true,force:true});if(!process.env.GRADIP_MODELO)rmSync(modelo,{recursive:true,force:true});}
