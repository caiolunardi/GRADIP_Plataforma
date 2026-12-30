import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {preparar} from './preparar_retomada_p3.mjs';
const casos=[['preparo-estavel-sem-OAuth',{}],['git',{git:true}],['fecho-divergente',{fecho:true}],['pessoa-divergente',{pessoa:true}],['lote-divergente',{lote:true}],['id-reutilizado',{id:true}],['sql-hash-adulterado',{hash:true}],['token-fixture-adulterado',{token:true}]],out=[];
for(const [caso,v]of casos){
 const dir=mkdtempSync(join(tmpdir(),'gradip-retomada-')),pessoa=randomUUID();const salvar=(n,v)=>writeFileSync(join(dir,n),JSON.stringify(v));
 const old=['positivo','recusas','prazo'].map(k=>{const a={pessoa:v.pessoa?randomUUID():pessoa,documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()};salvar('envio-gmail-'+k+'-plano.json',a);return a;});
 salvar('envio-gmail-plano.json',{pessoa});salvar('envio-gmail-formatos-plano.json',{pessoa:v.lote?randomUUID():pessoa,casos:Array.from({length:7},()=>({documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()}))});
 salvar('conferencia-formatos-gmail.json',{conferencia_formatos_gmail_p3:v.fecho?'DIVERGENTE':'OK',somente_leitura:true,banco:'gradip-homologacao',revisao:'5c8376cb7e91fdb9c7008b9771c09eafba9c30a4'});
 if(v.git)mkdirSync(join(dir,'.git'));
 if(v.hash||v.id||v.token){preparar(dir);const p=JSON.parse(readFileSync(join(dir,'retomada-plano.json')));if(v.hash)p.sql_sha256='f'.repeat(64);if(v.id){p.casos[0].documento=old[0].documento;p.casos[0].nome='GRADIP - Recuperacao H42 - '+old[0].documento.slice(0,8)+'.png';}if(v.token)p.casos[0].bilhete_teste='f'.repeat(43);salvar('retomada-plano.json',p);}
 if(Object.keys(v).length)assert.throws(()=>preparar(dir));
 else{const r=preparar(dir);assert.equal(r.preparo_retomada_p3,'OK');const antes=readFileSync(join(dir,'retomada-plano.json'),'utf8');preparar(dir);assert.equal(readFileSync(join(dir,'retomada-plano.json'),'utf8'),antes);const p=JSON.parse(antes),code=readFileSync(join(dir,'EnsaioRetomadaP3-pronto.js'),'utf8');assert.ok(code.includes(p.casos[0].bilhete_teste));assert.ok(!JSON.stringify(r).includes(p.casos[0].bilhete_teste));assert.ok(!readFileSync(join(dir,'ConferirRetomadaP3-pronto.js'),'utf8').includes(p.casos[0].bilhete_teste));}
 rmSync(dir,{recursive:true,force:true});out.push({caso,ok:true});
}
out.push({controles:casos.length,ok:casos.length,falhos:0,operacoes_remotas:0});writeFileSync(new URL('./controles_preparar_retomada.jsonl',import.meta.url),out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(out.at(-1)));
