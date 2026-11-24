import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,rmSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fixture} from './testes_aplicar_0046.mjs';
import {conferirFormatos} from './conferir_formatos_gmail_p3.mjs';
import {MANIFESTO} from './formatos_p3.mjs';
import {randomUUID} from 'node:crypto';
const rowsBase=JSON.parse(readFileSync(new URL('./FIXTURE_FORMATOS_D1_LOCAL.json',import.meta.url),'utf8'));
const origem=resolve(process.argv[2]);
const casos=[['somente-leitura',{}],['CRLF',{crlf:true}],['13-migrations',{quantidade:13,falha:true}],['fonte-alterada',{fonte:true,falha:true}],['plano-ausente',{ausente:true,falha:true}],['planos-divergentes',{pessoa:true,falha:true}],['uuid-injetado',{injetado:true,falha:true}],['conta-divergente',{conta:true,falha:true}],['banco-divergente',{banco:true,falha:true}],['catalogo-adulterado',{catalogo:true,falha:true}],['fk-invalida',{fk:true,falha:true}],['fk-envelope-erro',{fkErro:true,falha:true}],['wrangler-divergente',{wrangler:true,falha:true}],['plano-muda-apos-preflight',{mudou:true,falha:true}],['fecho-divergente',{divergente:true}],['fecho-ausente',{semFecho:true,falha:true}],['fecho-tipo-invalido',{tipo:true}],['fecho-falha-http',{http:true,falha:true}],['segredos-locais-ilegíveis',{segredo:true}],['preparo-no-git',{git:true,falha:true}]];

casos.push(['caso-4-falha-sem-novas-leituras',{caso4:true,falha:true}]);
casos.push(['erro-limite-classificado-sem-texto-privado',{limite:true,falha:true}],['erro-processo-seguro',{processo:true,falha:true}]);
const linhas=[];
for(const [caso,v]of casos){
 const f=fixture('fecho-prazo-'+caso,v.quantidade??14,origem);
 const plano={email:'usuario.ficticio@gmail.com',pessoa:'22222222-2222-4222-8222-222222222222',admissao:'66666666-6666-4666-8666-666666666666',casos:MANIFESTO.map(c=>({caso:c.caso,tamanho_bytes:c.tamanho_bytes,sha256:c.sha256,documento:randomUUID(),bilhete:randomUUID(),execucao:randomUUID()}))};
 writeFileSync(join(f.preparo,'envio-gmail-plano.json'),JSON.stringify({email:plano.email,pessoa:plano.pessoa,admissao:plano.admissao}));
 if(v.pessoa)plano.pessoa='77777777-7777-4777-8777-777777777777';if(v.injetado)plano.casos[0].documento="' OR 1=1 --";
 if(!v.ausente)writeFileSync(join(f.preparo,'envio-gmail-formatos-plano.json'),JSON.stringify(plano));
 if(v.fonte)writeFileSync(join(f.preparo,'codigo/worker/banco/modulos/doc.mjs'),'alterado');
 if(v.crlf){const manifest=JSON.parse(readFileSync(new URL('./FONTES_ADMISSAO.json',import.meta.url)));for(const p of Object.keys(manifest)){const n=join(f.preparo,'codigo',p);writeFileSync(n,readFileSync(n,'utf8').replace(/\n/g,'\r\n'));}}
 if(v.wrangler)writeFileSync(join(f.ferramentas,'node_modules/wrangler/package.json'),'{"version":"0.0.0"}');
 if(v.segredo)writeFileSync(join(f.preparo,'segredos-worker.json'),'NAO PODE SER LIDO COMO JSON');
 if(v.git)mkdirSync(join(f.preparo,'.git'));
 const antes=f.db.prepare('SELECT total_changes() n').get().n;let chamadas=0,consultasFecho=0;
 const ok=x=>({status:0,stdout:JSON.stringify(x),stderr:''});
 const chamar=(_bin,args,opts)=>{
  chamadas++;assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');
  assert.ok(!args.some(x=>['deploy','secret','apply','export','time-travel','--file'].includes(x)));
  if(args[1]==='whoami')return ok({accounts:[{id:v.conta?'2'.repeat(32):f.conta}]});
  if(args[1]==='d1'&&args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);
  if(args[1]==='d1'&&args[2]==='info')return ok({name:'gradip-homologacao',uuid:v.banco?'99999999-9999-4999-8999-999999999999':f.id});
  assert.equal(args[2],'execute');assert.ok(args.includes('--command'));assert.ok(args.includes('--remote'));
  const sql=args[args.indexOf('--command')+1];assert.ok(sql.trim().startsWith('SELECT')||sql==='PRAGMA foreign_key_check');
  let rows;
  if(sql.includes(' AS retrato')){
   const c=f.db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all();if(v.catalogo)c.pop();
   rows=[{retrato:JSON.stringify({catalogo:c,d1_migrations:f.db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:f.db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}];
  }else if(sql==='PRAGMA foreign_key_check'){
   if(v.fkErro)return ok([{success:false,results:[]}]);rows=v.fk?[{table:'ficticia',rowid:1,parent:'ficticia',fkid:0}]:[];
  }else if(sql.includes('transferencia_concluida')){
   consultasFecho++;if(v.http)return {status:1,stdout:'',stderr:'FALHA_FICTICIA_PRIVADA'};
   if(v.limite)return {status:1,stdout:'',stderr:'too many terms in compound SELECT DADO_PRIVADO_NAO_PUBLICAR'};
   if(v.processo)return {status:null,error:{code:'ENOBUFS',message:'DADO_PRIVADO_NAO_PUBLICAR'},stdout:'',stderr:''};
   assert.ok(!sql.includes('UNION ALL'));assert.ok(sql.length<5000);
   const i=Number(sql.match(/^SELECT (\d+) ordem/)[1]);
   if(v.caso4&&i===3)return {status:1,stdout:'',stderr:'FALHA_FICTICIA'};
   rows=v.semFecho?[]:[structuredClone(rowsBase[i])];if(rows.length&&v.divergente)rows[0].usos=2;if(rows.length&&v.tipo)rows[0].tentativas='1';
  }else{
   rows=f.db.prepare(sql).all();
   if(v.mudou)writeFileSync(join(f.preparo,'envio-gmail-formatos-plano.json'),'{}');
  }
  return ok([{success:true,results:rows}]);
 };
 let r,erro;try{r=await conferirFormatos({...f,chamar});}catch(e){erro=e;}
 assert.equal(Boolean(r),!v.falha,caso+': '+erro?.message);
 assert.equal(f.db.prepare('SELECT total_changes() n').get().n,antes);
 if(r){assert.equal(r.conferencia_formatos_gmail_p3,v.divergente||v.tipo?'DIVERGENTE':'OK');assert.equal(r.somente_leitura,true);assert.equal(r.segredos_lidos,false);assert.ok(!JSON.stringify(r).includes(plano.email));assert.ok(!JSON.stringify(r).includes(plano.casos[0].documento));}
 if(v.fonte||v.ausente||v.pessoa||v.injetado||v.git||v.wrangler)assert.equal(chamadas,0);
 if(v.mudou)assert.equal(consultasFecho,0);
 if(v.caso4)assert.equal(consultasFecho,4);
 if(v.limite){assert.equal(erro.diagnostico.classe,'LIMITE_COMPOUND_SELECT');assert.ok(!JSON.stringify(erro.diagnostico).includes('DADO_PRIVADO_NAO_PUBLICAR'));}
 if(v.processo){assert.equal(erro.diagnostico.processo_erro,'ENOBUFS');assert.ok(!JSON.stringify(erro.diagnostico).includes('DADO_PRIVADO_NAO_PUBLICAR'));}
 if(r)assert.equal(consultasFecho,7);
 const saida={caso,ok:true,resultado:r?.conferencia_formatos_gmail_p3??'RECUSADO',gravacoes_remotas:0};linhas.push(saida);console.log(JSON.stringify(saida));
 f.db.close();rmSync(f.raiz,{recursive:true,force:true});
}
const r={controles:casos.length,ok:casos.length,falhos:0,Wrangler:'SIMULADO',banco_fixture:'SQLite real em memoria',operacoes_remotas:0};linhas.push(r);console.log(JSON.stringify(r));writeFileSync(new URL('./controles_conferencia_formatos_gmail.jsonl',import.meta.url),linhas.map(x=>JSON.stringify(x)).join('\n')+'\n');
