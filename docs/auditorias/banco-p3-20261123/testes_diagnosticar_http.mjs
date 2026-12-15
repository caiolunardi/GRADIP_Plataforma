import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync}from'node:fs';
import {join,resolve}from'node:path';
import {tmpdir}from'node:os';
import {pathToFileURL}from'node:url';
import {diagnosticar,BASE}from'./diagnosticar_http_p3.mjs';
const fonte=resolve(process.argv[2]);
const {criarApi}=await import(pathToFileURL(join(fonte,'worker/banco/api.mjs')).href);
const ORIGENS='https://gradip-servidores-beta.gradip-usp.workers.dev=EQUIPE,https://gradip-plataforma-beta.gradip-usp.workers.dev=ALUNO';
const casos=['api-correta','origem-nao-permitida','publicos-iguais','redirecionamento','HTML-do-provedor','rede-falhou'];
let ok=0;
for(const caso of casos){
 const preparo=mkdtempSync(join(tmpdir(),'gradip-diag-http-'));
 try{
  writeFileSync(join(preparo,'publicacao-worker-ok.json'),JSON.stringify({worker_publicado:true,pasta_saidas:preparo}));
  writeFileSync(join(preparo,'provas-http.json'),JSON.stringify([{teste:'cors-aluno',ok:false}]));
  const env={ORIGENS:caso==='origem-nao-permitida'?'':ORIGENS,CONTAS_GMAIL:'ADMITIDAS',GOOGLE_CLIENTES:'login-ficticio',ADAPTADOR_AUDIENCIAS:caso==='publicos-iguais'?'login-ficticio':'adaptador-ficticio'};
  const api=criarApi({env});let chamadas=0;
  const buscar=async(url,opts)=>{
   chamadas++;assert.equal(url,BASE+'/api/sessao');assert.equal(opts.redirect,'manual');assert.equal(opts.headers.authorization,undefined);
   if(opts.method==='POST')assert.equal(opts.body,'{"credencial":"ficticio"}');
   if(caso==='rede-falhou')throw Error('NAO_IMPRIMIR_VALOR_PRIVADO');
   if(caso==='redirecionamento')return new Response(null,{status:302,headers:{location:'https://acesso.exemplo.invalid/login?token=NAO_IMPRIMIR_VALOR_PRIVADO'}});
   if(caso==='HTML-do-provedor')return new Response('<html>Error code: 1101 NAO_IMPRIMIR_VALOR_PRIVADO</html>',{status:500,headers:{'content-type':'text/html'}});
   return api.fetch(new Request(url,opts));
  };
  const r=await diagnosticar({preparo,buscar});assert.equal(chamadas,3);assert.equal(r.redeploy,false);assert.equal(r.segredos_lidos,false);assert.equal(r.estado_local_worker_publicado,true);
  assert.equal(r.diagnostico_http_p3,caso==='api-correta'?'OK':'DIVERGENTE');assert.equal(JSON.stringify(r).includes('NAO_IMPRIMIR_VALOR_PRIVADO'),false);
  if(caso==='origem-nao-permitida')assert.equal(r.provas[2].erro,'ORIGEM_NAO_PERMITIDA');
  if(caso==='publicos-iguais')assert.equal(r.provas[2].erro,'CONFIGURACAO_INVALIDA');
  if(caso==='HTML-do-provedor')assert.equal(r.provas[2].codigo_html,'1101');
  console.log(JSON.stringify({caso,ok:true}));ok++;
 }finally{rmSync(preparo,{recursive:true,force:true});}
}
console.log(JSON.stringify({testes:casos.length,ok,redeploy:false,rede_real:false,segredos_reais:false}));
