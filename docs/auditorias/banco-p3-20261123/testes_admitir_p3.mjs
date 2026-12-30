import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fixture } from './testes_aplicar_0046.mjs';
import { admitir } from './admitir_p3.mjs';

const origem=resolve(process.argv[2]);
const email='gestor.ficticio@gmail.com',nome='Gestor Ficticio';
const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const BASE='https://gradip-banco-homologacao.gradip-usp.workers.dev';
const casos=[
 ['admissao-e-repeticao',{},true],['fontes-CRLF',{crlf:true},true],['nome-com-apostrofo',{nome:"D'Exemplo Ficticio"},true],
 ['gmail-invalido',{email:'teste@usp.br'},false],['fonte-alterada',{fonte:true},false],['diagnostico-ausente',{semDiag:true},false],
 ['diagnostico-divergente',{diagRuim:true},false],['worker-nao-publicado',{pubRuim:true},false],['13-migrations',{quantidade:13},false],
 ['whoami-divergente',{conta:true},false],['uuid-divergente',{uuid:true},false],['catalogo-divergente',{catalogo:true},false],
 ['fk-envelope-invalido',{fkEnvelope:true},false],['fk-violada',{fk:true},false],['bookmark-invalido',{bookmark:true},false],
 ['backup-vazio',{backup:true},false],['conta-muda-apos-backup',{contaMudou:true},false],['admissao-preexistente',{preexistente:true},false],
 ['estado-tipo-invalido',{estadoTipo:true},false],['aplicacao-sem-efeito',{semEfeito:true},false],['resposta-perdida-e-retomada',{perda:true},true],
 ['trava-concorrente',{trava:true},false],['sql-privado-adulterado',{sqlRuim:true},false],['guarda-concorrencia-no-batch',{concorrente:true},false],
 ['rollback-falha-ultima-instrucao',{falhaBatch:true},false],
];
let passou=0;
for(const [caso,v,sucesso] of casos) {
 const f=fixture('admissao-'+caso,v.quantidade??14,origem);
 const salvar=(nome,valor)=>writeFileSync(join(f.preparo,nome),JSON.stringify(valor));
 salvar('publicacao-worker-ok.json',{revisao:SHA,worker_publicado:!v.pubRuim,worker_url:BASE});
 if(!v.semDiag) salvar('diagnostico-http-123456789.json',{diagnostico_http_p3:v.diagRuim?'DIVERGENTE':'OK',worker_url:BASE,estado_local_worker_publicado:true,provas:['cors-aluno','cors-equipe','token-ficticio-recusado'].map(teste=>({teste,ok:true}))});
 if(v.fonte) writeFileSync(join(f.preparo,'codigo/worker/banco/modulos/pes.mjs'),'// alterado');
 if(v.crlf) {
   const manifest=JSON.parse(readFileSync(new URL('./FONTES_ADMISSAO.json',import.meta.url)));
   for(const path of Object.keys(manifest)) {const p=join(f.preparo,'codigo',path);writeFileSync(p,readFileSync(p,'utf8').replace(/\n/g,'\r\n'));}
 }
 if(v.trava)writeFileSync(join(f.preparo,'admissao-inicial.lock'),'ocupado');
 if(v.sqlRuim)writeFileSync(join(f.preparo,'admissao-inicial.sql'),'SQL alterado');
 const alvoEmail=v.email??email,alvoNome=v.nome??nome;
 const root=()=>f.db.exec("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES('99999999-9999-4999-8999-999999999999','Outra','outra','EQUIPE','2026-11-23T10:00:00.000Z','2026-11-23T10:00:00.000Z'); INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em) VALUES('88888888-8888-4888-8888-888888888888','outra@gmail.com','99999999-9999-4999-8999-999999999999','2026-11-23T10:00:00.000Z');");
 if(v.preexistente)root();
 let whoamis=0,applies=0,commitPerdido=false,mutacoes=0;
 const ok=stdout=>({status:0,stdout:typeof stdout==='string'?stdout:JSON.stringify(stdout),stderr:''});
 const envelope=results=>ok([{success:true,results}]);
 const chamar=(_bin,args,opts)=>{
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
     if(v.concorrente)root();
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
   if(sql.includes('pessoa_correta')&&v.estadoTipo)rows[0].pessoa='0';
   return envelope(rows);
 };
 let r,erro;
 const run=()=>admitir({...f,email:alvoEmail,nome:alvoNome,chamar});
 try{
   if(v.perda){await assert.rejects(run());assert.equal(mutacoes,1);assert.ok(existsSync(join(f.preparo,'admissao-inicial.sql')));}
   r=await run();
 }catch(e){erro=e;}
 assert.equal(Boolean(r),sucesso,caso+': '+erro?.message);
 if(sucesso){
   assert.equal(f.db.prepare('SELECT count(*) n FROM ace_admissoes').get().n,1);
   assert.equal(f.db.prepare('SELECT count(*) n FROM ace_atribuicoes').get().n,3);
   assert.equal(f.db.prepare('SELECT count(*) n FROM aud_eventos').get().n,1);
   assert.equal(f.db.prepare('SELECT count(*) n FROM aud_alteracoes').get().n,6);
   assert.ok(!JSON.stringify(r).includes(alvoEmail));assert.ok(!JSON.stringify(r).includes(alvoNome));
   assert.ok(!existsSync(join(f.preparo,'admissao-inicial.sql')));
   const repetido=await run();assert.equal(repetido.admissao,'JA_CONFIRMADA');assert.equal(applies,1);assert.equal(mutacoes,1);
   await assert.rejects(()=>admitir({...f,email:'trocado@gmail.com',nome:alvoNome,chamar}));assert.equal(applies,1);
 } else {
   assert.equal(mutacoes,0);assert.equal(f.db.prepare('SELECT count(*) n FROM ace_atribuicoes').get().n,0);
   if(v.concorrente)assert.equal(f.db.prepare('SELECT count(*) n FROM ace_admissoes').get().n,1);
   if(v.falhaBatch)assert.equal(f.db.prepare('SELECT count(*) n FROM pes_pessoas').get().n,0);
 }
 console.log(JSON.stringify({caso,ok:true,sucesso:Boolean(r),chamadas_apply:applies,gravacoes:mutacoes}));
 f.db.close();rmSync(f.raiz,{recursive:true,force:true});passou++;
}
console.log(JSON.stringify({testes:casos.length,ok:passou,falhos:0,sqlite:'real em memoria',wrangler:'simulado',dados:'ficticios',operacoes_remotas:0}));
