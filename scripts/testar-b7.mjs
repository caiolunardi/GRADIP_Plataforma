// Só usa D1 local e serviços Google simulados. Não publica nem configura conta.
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modeloMigrado} from '../tests/banco/apoio/d1_local.mjs';
import {construir} from '../laboratorio/trt-demo/construir.mjs';

const navegador=process.argv.includes('--navegador');
const auditoria=process.argv.includes('--auditoria');
if((navegador&&auditoria)||process.argv.slice(2).some(a=>!['--navegador','--auditoria'].includes(a)))throw new Error('Uso: node scripts/testar-b7.mjs [--navegador | --auditoria]');
const modelo=modeloMigrado(),modeloProprio=!process.env.GRADIP_MODELO;
let portais;
try{
 if(navegador){
  portais=mkdtempSync(join(tmpdir(),'gradip-b7-portais-'));
  await construir(portais,{googleClient:'ficticio-local.apps.googleusercontent.com',dadosReais:true});
 }
 const suites=auditoria?readdirSync('tests/auditoria-b7').filter(f=>f.endsWith('.test.mjs')).sort().map(f=>'tests/auditoria-b7/'+f):navegador?['tests/colacao/browser.test.mjs']:[
  'tests/colacao/motor-parser.test.mjs','tests/colacao/acesso.test.mjs','tests/colacao/adaptador-leitura.test.mjs',
  'tests/banco/p4_col.test.mjs','tests/banco/p4_col_documentos.test.mjs','tests/banco/p4_col_encaminhamento.test.mjs','tests/banco/p4_dip.test.mjs',
  'tests/banco/p4_col_correcoes_auditoria.test.mjs','tests/banco/p4_col_calendario.test.mjs','tests/banco/p4_col_recebimento.test.mjs','tests/banco/p4_col_campos_aluno.test.mjs',
  'tests/banco/p4_col_gerenciador.test.mjs',
  'tests/banco/p4_dip_emissao.test.mjs','tests/banco/p4_dip_proveniencia.test.mjs',
 ];
 const resultado=await new Promise((resolve,reject)=>{
  const p=spawn(process.execPath,['--test','--test-concurrency=1',...suites],{stdio:'inherit',env:{...process.env,GRADIP_MODELO:modelo,...(portais?{GRADIP_DEMO_DIST:portais}:{})}});
  p.on('error',reject);p.on('close',(codigo,sinal)=>resolve(codigo??(sinal?1:0)));
 });
 process.exitCode=resultado;
}finally{
 if(portais)rmSync(portais,{recursive:true,force:true});
 if(modeloProprio)rmSync(modelo,{recursive:true,force:true});
}
