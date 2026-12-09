// Verificação completa do repositório: um comando roda todas as suítes.
// Só usa D1 local, serviços Google simulados e Chromium local. Não publica,
// não pede conta nem credencial. Documentação: docs/governanca/CI.md
//
//   npm run verificar                    tudo (dados sensíveis, suítes, navegador, P4)
//   npm run verificar -- --sem-navegador  só o que não abre o Chromium
//   npm run verificar -- --etapa banco    uma etapa (repita --etapa para várias)
//   npm run verificar -- --listar         mostra etapas e arquivos, sem rodar
//
// Etapas: dados, frontend, banco, servicos, laboratorio, navegador, p4.
// Variáveis opcionais: PLAYWRIGHT_CHROMIUM_EXECUTABLE (Chromium já instalado),
// GRADIP_MODELO (D1 já migrado), GRADIP_DEMO_DIST (portais já compilados).
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,readdirSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ=fileURLToPath(new URL('..',import.meta.url));
const ETAPAS=['dados','frontend','banco','servicos','laboratorio','navegador','p4'];
const args=process.argv.slice(2);
const escolhidas=[];let semNavegador=false,listar=false;
for(let i=0;i<args.length;i++){
 const a=args[i];
 if(a==='--sem-navegador')semNavegador=true;
 else if(a==='--listar')listar=true;
 else if(a==='--etapa'&&ETAPAS.includes(args[i+1]))escolhidas.push(args[++i]);
 else{console.error(`Argumento desconhecido: ${a}\nEtapas: ${ETAPAS.join(', ')}`);process.exit(2);}
}
const ativas=(escolhidas.length?escolhidas:ETAPAS).filter(e=>!(semNavegador&&(e==='navegador'||e==='p4')));

// Todos os arquivos *.test.mjs fora de node_modules, mais a demonstração do TT.
function procurar(dir,saida=[]){
 for(const nome of readdirSync(dir)){
  if(nome==='node_modules'||nome.startsWith('.'))continue;
  const p=join(dir,nome);
  if(statSync(p).isDirectory())procurar(p,saida);
  else if(nome.endsWith('.test.mjs'))saida.push(relative(RAIZ,p).split(sep).join('/'));
 }
 return saida;
}
const todos=[...procurar(join(RAIZ,'tests')),...procurar(join(RAIZ,'laboratorio')),'laboratorio/trt-demo/teste.mjs'].sort();
const ehNavegador=f=>/browser/.test(f)||f==='laboratorio/trt-demo/teste.mjs';
const grupos={
 frontend:todos.filter(f=>f.startsWith('tests/frontend/')),
 banco:todos.filter(f=>f.startsWith('tests/banco/')),
 servicos:todos.filter(f=>f.startsWith('tests/')&&!f.startsWith('tests/frontend/')&&!f.startsWith('tests/banco/')&&!ehNavegador(f)),
 laboratorio:todos.filter(f=>f.startsWith('laboratorio/')&&!ehNavegador(f)),
 navegador:todos.filter(ehNavegador),
};
// Nenhum arquivo pode ficar sem etapa: um teste novo entra sozinho.
const cobertos=new Set(Object.values(grupos).flat());
const orfaos=todos.filter(f=>!cobertos.has(f));
if(orfaos.length){console.error('Arquivos de teste sem etapa:',orfaos);process.exit(2);}

if(listar){
 console.log('dados: node scripts/verificar-dados.mjs');
 for(const [g,fs] of Object.entries(grupos))console.log(`${g} (${fs.length}):\n  ${fs.join('\n  ')}`);
 console.log('p4: playwright test -c playwright.p4.config.mjs');
 process.exit(0);
}

const rodar=(cmd,argv,env={})=>new Promise((ok,erro)=>{
 const p=spawn(cmd,argv,{cwd:RAIZ,stdio:'inherit',env:{...process.env,...env}});
 p.on('error',erro);p.on('close',(c,s)=>ok(c??(s?1:0)));
});

const resultados=[];
let modelo=process.env.GRADIP_MODELO,modeloProprio=false,portais=process.env.GRADIP_DEMO_DIST,portaisProprios=false;
try{
 const precisaModelo=ativas.some(e=>['banco','servicos','laboratorio','navegador'].includes(e));
 if(precisaModelo&&!modelo){
  const {modeloMigrado}=await import('../tests/banco/apoio/d1_local.mjs');
  modelo=modeloMigrado();modeloProprio=true;
 }
 for(const etapa of ativas){
  const inicio=Date.now();let codigo;
  console.log(`\n=== ${etapa} ===`);
  if(etapa==='dados')codigo=await rodar(process.execPath,['scripts/verificar-dados.mjs']);
  else if(etapa==='p4')codigo=await rodar(process.execPath,[join(RAIZ,'node_modules/@playwright/test/cli.js'),'test','-c','playwright.p4.config.mjs']);
  else{
   if(etapa==='navegador'&&!portais){
    const {construir}=await import('../laboratorio/trt-demo/construir.mjs');
    portais=mkdtempSync(join(tmpdir(),'gradip-verificar-portais-'));portaisProprios=true;
    await construir(portais,{googleClient:'ficticio-local.apps.googleusercontent.com',dadosReais:true});
   }
   // Uma suíte por vez: as de navegador usam portas locais fixas.
   // Limite por arquivo: um teste travado falha em 10 min em vez de consumir a etapa inteira.
   codigo=await rodar(process.execPath,['--test','--test-concurrency=1','--test-timeout=600000',...grupos[etapa]],{GRADIP_MODELO:modelo,...(portais?{GRADIP_DEMO_DIST:portais}:{})});
  }
  resultados.push({etapa,codigo,segundos:Math.round((Date.now()-inicio)/1000)});
 }
}finally{
 if(portaisProprios&&existsSync(portais))rmSync(portais,{recursive:true,force:true});
 if(modeloProprio&&modelo&&existsSync(modelo))rmSync(modelo,{recursive:true,force:true});
}

console.log('\n=== Resumo ===');
for(const r of resultados)console.log(`${r.codigo===0?'OK   ':'FALHA'} ${r.etapa.padEnd(12)} ${r.segundos}s`);
process.exitCode=resultados.every(r=>r.codigo===0)?0:1;
