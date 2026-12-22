// S-08/S-14: configuração e comportamento do caminho publicado, só local.
// Não consulta nem presume a configuração efetiva da Cloudflare.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {configBase} from '../../laboratorio/pessoas-reais/portais.mjs';
import worker,{MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';

test('Portal real: operador publica a entrada filtrada e ela recusa bilhete avulso antes de chegar à API do banco',async()=>{
 // Os dois publicadores (operador de cargas e publicar.ps1) usam a mesma definição.
 assert.equal(configBase({}).main,fileURLToPath(new URL('../../laboratorio/trt-demo/worker.mjs',import.meta.url)));
 for(const p of ['laboratorio/pessoas-reais/operacao.mjs','scripts/publicar.mjs']){
  const fonte=readFileSync(new URL('../../'+p,import.meta.url),'utf8');
  assert.match(fonte,/const base=configBase\(/,p);assert.match(fonte,/gravar\(controle,\{\.\.\.base,/,p);assert.doesNotMatch(fonte,/\bmain:/,p);
 }
 let consultas=0;
 const env={PORTAL_REAL:'1',AMBIENTE:MARCA_REAL,DEMO_PORTAL:'ALUNO',GOOGLE_CLIENTES:'cliente-ficticio.invalid',PILOTO_CONTAS:'aluno@exemplo.invalid',DOMINIOS_PERMITIDOS:'exemplo.invalid',IMPRESSAO_CHAVE:'chave-totalmente-ficticia-com-mais-de-32-caracteres',BANCO:{prepare:sql=>{consultas++;assert.equal(sql,'SELECT marca FROM demo_congregacao WHERE id=1');return{first:async()=>({marca:MARCA_REAL})};}}};
 const r=await worker.fetch(new Request('https://portal.exemplo.invalid/api/operacoes/DOC.BILHETE.EMITIR',{method:'POST',headers:{origin:'https://portal.exemplo.invalid','content-type':'application/json','x-gradip-requisicao':'1'},body:'{}'}),env);
 assert.equal(r.status,404);assert.equal((await r.json()).erro,'OPERACAO_FORA_DO_PILOTO');assert.equal(consultas,1);
});
