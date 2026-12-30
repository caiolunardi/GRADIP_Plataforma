import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fixture } from './testes_aplicar_0046.mjs';
import { semear } from './semear_retomada_p3.mjs';

const origem=resolve(process.argv[2]);
const pessoa='11111111-1111-4111-8111-111111111111';
const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const BASE='https://gradip-banco-homologacao.gradip-usp.workers.dev';
const casos=[
 ['carga-e-repeticao',{},true],['fontes-CRLF',{crlf:true},true],
 ['pessoa-invalida',{pessoa:'https://drive.google.com/teste'},false],['fonte-alterada',{fonte:true},false],
 ['diagnostico-ausente',{semDiag:true},false],['worker-nao-publicado',{pubRuim:true},false],['13-migrations',{quantidade:13},false],
 ['conta-divergente',{conta:true},false],['uuid-divergente',{uuid:true},false],['catalogo-divergente',{catalogo:true},false],
 ['fk-invalida',{fkEnvelope:true},false],['bookmark-invalido',{bookmark:true},false],['backup-vazio',{backup:true},false],
 ['conta-muda-apos-backup',{contaMudou:true},false],['aplicacao-sem-efeito',{semEfeito:true},false],
 ['resposta-perdida-retomada',{perda:true},true],['trava-concorrente',{trava:true},false],
 ['sql-adulterado',{sqlRuim:true},false],['rollback-falha-final',{falhaBatch:true},false],
];
let passou=0;const resultados=[];
for(const [caso,v,sucesso] of casos) {
 const f=fixture('admissao-'+caso,v.quantidade??14,origem);
 f.db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?,'Pessoa Ficticia','pessoa ficticia','EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'))").run(pessoa);
 const salvar=(nome,valor)=>writeFileSync(join(f.preparo,nome),JSON.stringify(valor));
 salvar('publicacao-worker-ok.json',{revisao:SHA,worker_publicado:!v.pubRuim,worker_url:BASE});
 if(!v.semDiag) salvar('diagnostico-http-123456789.json',{diagnostico_http_p3:v.diagRuim?'DIVERGENTE':'OK',worker_url:BASE,estado_local_worker_publicado:true,provas:['cors-aluno','cors-equipe','token-ficticio-recusado'].map(teste=>({teste,ok:true}))});
 if(v.fonte) writeFileSync(join(f.preparo,'codigo/worker/banco/modulos/pes.mjs'),'// alterado');
 if(v.crlf) {
   const manifest=JSON.parse(readFileSync(new URL('./FONTES_ADMISSAO.json',import.meta.url)));
   for(const path of Object.keys(manifest)) {const p=join(f.preparo,'codigo',path);writeFileSync(p,readFileSync(p,'utf8').replace(/\n/g,'\r\n'));}
 }
 if(v.trava)writeFileSync(join(f.preparo,'retomada.lock'),'ocupado');
 if(v.sqlRuim)writeFileSync(join(f.preparo,'retomada.sql'),'SQL alterado');
 const alvoPessoa=v.pessoa??pessoa;
 let whoamis=0,applies=0,commitPerdido=false,mutacoes=0,leituraMode=false;
 const ok=stdout=>({status:0,stdout:typeof stdout==='string'?stdout:JSON.stringify(stdout),stderr:''});
 const envelope=results=>ok([{success:true,results}]);
 const chamar=(_bin,args,opts)=>{
   if(leituraMode)assert.ok(args[1]==='whoami'||(args[1]==='d1'&&(['list','info'].includes(args[2])||(args[2]==='execute'&&args.includes('--command')&&!args.includes('--file')))), 'modo conferir usa somente consultas');
   assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');
   assert.ok(!args.includes('deploy')&&!args.includes('secret')&&!args.includes('migrations'));
   if(args[1]==='whoami'){whoamis++;return ok({accounts:[{id:v.conta||(v.contaMudou&&whoamis>1)?'2'.repeat(32):f.conta}]});}
   if(args[1]==='d1'&&args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);
   if(args[1]==='d1'&&args[2]==='info')return ok({name:'gradip-homologacao',uuid:v.uuid?'22222222-2222-4222-8222-222222222222':f.id});
   if(args.includes('time-travel'))return ok({bookmark:v.bookmark?'invalido':'12345678-12345678-12345678-'+'a'.repeat(32)});
   if(args.includes('export')){writeFileSync(args[args.indexOf('--output')+1],v.backup?'':'CREATE TABLE sis_migracoes_registro(x);');return ok('Exportado');}
   if(args.includes('--file')){
     applies++;assert.ok(args.includes('--remote'));
     if(v.semEfeito)return ok('Sem efeito');
     const sql=readFileSync(args[args.indexOf('--file')+1],'utf8');
     try{
       f.db.exec('BEGIN');f.db.exec(sql);
       if(v.falhaBatch)f.db.exec("INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em) VALUES(NULL,'erro@gmail.com',NULL,'invalido');");
       f.db.exec('COMMIT');mutacoes++;
     }catch(e){f.db.exec('ROLLBACK');return {status:1,stdout:'',stderr:'FALHA_SQL_FICTICIA'};}
     if(v.perda&&!commitPerdido){commitPerdido=true;return {status:1,stdout:'',stderr:'Resposta perdida apos COMMIT'};}
     return ok('Aplicado');
   }
   assert.ok(args.includes('--command'));
   const sql=args[args.indexOf('--command')+1];
   if(sql==='PRAGMA foreign_key_check'){
     if(v.fkEnvelope)return ok([{success:false,results:[]}]);
     if(v.fk)return envelope([{table:'ficticia',rowid:1,parent:'outra',fkid:0}]);
   }
   // Simula o formato D1: o SQLite deste Node perde o subtipo JSON em subconsultas.
   let rows=sql.includes(' AS retrato')?[{retrato:JSON.stringify({
     catalogo:f.db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all(),
     d1_migrations:f.db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),
     registro:f.db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all(),
   })}]:f.db.prepare(sql).all().map(r=>({...r}));
   if(sql.includes('AS retrato')&&v.catalogo){const r=JSON.parse(rows[0].retrato);r.catalogo.pop();rows=[{retrato:JSON.stringify(r)}];}
   if(sql.includes('tarefa_correta')&&v.estadoTipo)rows[0].pessoa='0';
   return envelope(rows);
 };
 let r,erro;
 const run=()=>semear({...f,pessoa:alvoPessoa,chamar});
 try{
   if(v.perda){await assert.rejects(run());assert.equal(mutacoes,1);assert.ok(existsSync(join(f.preparo,'retomada.sql')));}
   r=await run();
 }catch(e){erro=e;}
 assert.equal(Boolean(r),sucesso,caso+': '+erro?.message);
 if(sucesso){
   assert.equal(f.db.prepare('SELECT count(*) n FROM doc_bilhetes').get().n,2);
   assert.equal(f.db.prepare('SELECT count(*) n FROM doc_documentos').get().n,2);
   assert.equal(f.db.prepare('SELECT count(*) n FROM aud_eventos').get().n,2);
   assert.equal(f.db.prepare('SELECT count(*) n FROM aud_alteracoes').get().n,10);
   assert.ok(!JSON.stringify(r).includes(pessoa));assert.ok(!existsSync(join(f.preparo,'retomada.sql')));
   const repetido=await run();assert.equal(repetido.carga,'JA_CONFIRMADA');assert.equal(applies,1);assert.equal(mutacoes,1);
   leituraMode=true;
   const leitura=await semear({...f,pessoa:alvoPessoa,somenteLeitura:true,chamar});assert.equal(leitura.conferencia_retomada_p3,'DIVERGENTE');assert.equal(applies,1);assert.equal(mutacoes,1);
   leituraMode=false;
   await assert.rejects(()=>semear({...f,pessoa:'22222222-2222-4222-8222-222222222222',chamar}));assert.equal(applies,1);
 }else{
   assert.equal(mutacoes,0);assert.equal(f.db.prepare('SELECT count(*) n FROM doc_bilhetes').get().n,0);
   assert.equal(f.db.prepare('SELECT count(*) n FROM doc_documentos').get().n,0);
 }
 resultados.push({caso,ok:true,sucesso:Boolean(r),chamadas_apply:applies,gravacoes:mutacoes});
 f.db.close();rmSync(f.raiz,{recursive:true,force:true});passou++;
}
const resumo={testes:casos.length,ok:passou,falhos:0,sqlite:'real em memoria',wrangler:'simulado',dados:'ficticios',operacoes_remotas:0};resultados.push(resumo);writeFileSync(new URL('./controles_semear_retomada.jsonl',import.meta.url),resultados.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(resumo));
