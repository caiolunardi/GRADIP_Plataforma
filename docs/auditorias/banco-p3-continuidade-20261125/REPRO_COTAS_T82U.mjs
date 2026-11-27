// Diagnostico local: injeta mensagens sinteticas no nucleo original, sem Google/rede.
// node REPRO_COTAS_T82U.mjs <raiz-do-checkout>
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import vm from 'node:vm';
if(!process.argv[2])throw new Error('Informe a raiz do checkout do produto.');
const fonte=readFileSync(join(resolve(process.argv[2]),'adaptador/apps-script/Nucleo.js'),'utf8');
const ctx=vm.createContext({});vm.runInContext(fonte+'\nthis.N=Nucleo;',ctx);
const casos=[['servico_diario','Service invoked too many times: Drive.'],['tempo_diario','Service using too much computer time for one day.'],['rate_conhecido','User rate limit exceeded']];
const provas=casos.map(([caso,mensagem])=>{
 const g={drive:{acharPorPropriedade(){throw new Error(mensagem);}}};
 const r=ctx.N.executar(g,{id:'tarefa-ficticia',tipo_codigo:'DRIVE.PASTA.CRIAR',payload:{}});
 return{caso,esperado:'COTA_EXCEDIDA',obtido:r.erro.codigo,resultado:r.resultado,ok:r.erro.codigo==='COTA_EXCEDIDA'};
});
console.log(JSON.stringify({natureza:'NUCLEO_ORIGINAL_COM_ERROS_SINTETICOS;SEM_GOOGLE',provas}));
process.exitCode=provas.every(x=>x.ok)?0:2;
