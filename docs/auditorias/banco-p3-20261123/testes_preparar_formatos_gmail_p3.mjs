import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {preparar} from './preparar_formatos_gmail_p3.mjs';
const casos=[['preparo-e-retomada',{}],['dentro-git',{git:true}],['h54-nao-ok',{fecho:true}],['alvo-errado',{alvo:true}],['email-divergente',{email:true}],['cliente-invalido',{cliente:true}],['webapp-invalido',{webapp:true}],['plano-adulterado',{plano:true}],['id-anterior-reutilizado',{reuso:true}]];
const out=[];
for(const [caso,v] of casos){
 const dir=mkdtempSync(join(tmpdir(),'gradip-formatos-preparo-')),email='usuario.ficticio@gmail.com',pessoa=randomUUID(),admissao=randomUUID();
 const salvar=(n,d)=>writeFileSync(join(dir,n),JSON.stringify(d));
 if(v.git)mkdirSync(join(dir,'.git'));
 salvar('envio-gmail-plano.json',{email,pessoa,admissao});
 let old;for(const n of ['positivo','recusas','prazo']){old={email:v.email?'outra.ficticia@gmail.com':email,pessoa,documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()};salvar('envio-gmail-'+n+'-plano.json',old);}
 salvar('conferencia-prazo-gmail.json',{conferencia_prazo_gmail_p3:v.fecho?'DIVERGENTE':'OK',banco:'gradip-homologacao',revisao:'5c8376cb7e91fdb9c7008b9771c09eafba9c30a4',somente_leitura:true});
 salvar('wrangler.homologacao.jsonc',{env:{homologacao:{name:v.alvo?'outro':'gradip-banco-homologacao'}}});
 salvar('segredos-worker.json',{GOOGLE_CLIENTES:v.cliente?'TOKEN_INCORRETO':'123-cliente.apps.googleusercontent.com',IMPRESSAO_CHAVE:'CHAVE_PRIVADA_QUE_NAO_PODE_IR_AO_CODIGO'});
 writeFileSync(join(dir,'webapp-desligado-console-pronto.js'),'const WEBAPP='+JSON.stringify(v.webapp?'https://errado.invalid':'https://script.google.com/macros/s/'+'FICTICIO'.repeat(4)+'/exec')+';');
 if(v.plano||v.reuso){preparar(dir);const p=JSON.parse(readFileSync(join(dir,'envio-gmail-formatos-plano.json')));if(v.plano)p.casos[0].sha256='f'.repeat(64);if(v.reuso)p.casos[0].documento=old.documento;salvar('envio-gmail-formatos-plano.json',p);}
 if(Object.keys(v).length)assert.throws(()=>preparar(dir),caso);
 else{assert.equal(preparar(dir).preparo_formatos_p3,'OK');const p=readFileSync(join(dir,'envio-gmail-formatos-plano.json'),'utf8');preparar(dir);assert.equal(readFileSync(join(dir,'envio-gmail-formatos-plano.json'),'utf8'),p);const codigo=readFileSync(join(dir,'formatos-gmail-console-pronto.js'),'utf8');assert.ok(codigo.includes(email));assert.ok(!codigo.includes('CHAVE_PRIVADA_QUE_NAO_PODE_IR_AO_CODIGO'));assert.ok(!codigo.includes('__FIXTURES_JS__'));}
 rmSync(dir,{recursive:true,force:true});out.push({caso,ok:true});
}
out.push({controles:casos.length,ok:casos.length,falhos:0,operacoes_remotas:0});writeFileSync(new URL('./controles_preparar_formatos_gmail.jsonl',import.meta.url),out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(out.at(-1)));
