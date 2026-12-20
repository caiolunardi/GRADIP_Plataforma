import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fixture} from './testes_aplicar_0046.mjs';
import {semear} from './semear_retomada_p3.mjs';
import {novoPlano,gerar} from './fixture_retomada_p3.mjs';
const origem=resolve(process.argv[2]),base=JSON.parse(readFileSync(new URL('./FIXTURE_RETORNO_RETOMADA_LOCAL.json',import.meta.url),'utf8'));
const casos=[['completo',{}],['aguarda-recusa',{recusa:true}],['aguarda-rotina',{rotina:true}],['divergente',{divergente:true}],['falha-na-segunda-leitura',{falha:true}]],out=[];
for(const [caso,v]of casos){
 const f=fixture('retomada-read-'+caso,14,origem),pessoa='11111111-1111-4111-8111-111111111111',plano=novoPlano(pessoa),sql=gerar(plano);plano.sql_sha256=createHash('sha256').update(sql).digest('hex');
 f.db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?,'Pessoa Ficticia','pessoa ficticia','EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'))").run(pessoa);f.db.exec(sql);
 const salvar=(n,v)=>writeFileSync(join(f.preparo,n),JSON.stringify(v,null,2)+'\n');
 salvar('retomada-plano.json',plano);salvar('publicacao-worker-ok.json',{revisao:plano.revisao,worker_publicado:true,worker_url:'https://gradip-banco-homologacao.gradip-usp.workers.dev'});salvar('diagnostico-http-12345.json',{diagnostico_http_p3:'OK',worker_url:'https://gradip-banco-homologacao.gradip-usp.workers.dev',estado_local_worker_publicado:true,provas:['cors-aluno','cors-equipe','token-ficticio-recusado'].map(teste=>({teste,ok:true}))});
 const rows=structuredClone(base);if(v.rotina||v.recusa){const b=rows[1];b.documento_estado='AGUARDANDO_TRANSFERENCIA';b.mudancas_falha=0;b.mudancas_falha_rotina=0;b.divergencias_transferencia=0;b.divergencias_por_rotina=0;if(v.recusa){b.usos=1;b.recusas_vencido=0;b.vencido=0;rows[0].vencido=0;}}
 if(v.divergente)rows[0].tentativas=3;
 let leituras=0;const antes=f.db.prepare('SELECT total_changes() n').get().n;
 const ok=v=>({status:0,stdout:JSON.stringify(v),stderr:''});
 const chamar=(_bin,args)=>{
  assert.ok(!args.includes('export')&&!args.includes('time-travel')&&!args.includes('--file')&&!args.includes('deploy'));
  if(args[1]==='whoami')return ok({accounts:[{id:f.conta}]});if(args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);if(args[2]==='info')return ok({name:'gradip-homologacao',uuid:f.id});
  const sql=args[args.indexOf('--command')+1];assert.ok(sql.startsWith('SELECT')||sql==='PRAGMA foreign_key_check');
  if(sql.includes(' AS retrato'))return ok([{success:true,results:[{retrato:JSON.stringify({catalogo:f.db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all(),d1_migrations:f.db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:f.db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}]}]);
  if(sql.includes('conclusoes_hash')){leituras++;assert.ok(!sql.includes('UNION'));assert.ok(sql.length<6000);if(v.falha&&leituras===2)return {status:1,stdout:'',stderr:'FALHA_FICTICIA_PRIVADA'};return ok([{success:true,results:[rows[leituras-1]]}]);}
  return ok([{success:true,results:f.db.prepare(sql).all()}]);
 };
 let r,e;try{r=await semear({...f,pessoa,somenteLeitura:true,chamar});}catch(x){e=x;}
 assert.equal(Boolean(r),!v.falha,e?.message);assert.equal(leituras,2);assert.equal(f.db.prepare('SELECT total_changes() n').get().n,antes);
 if(r){assert.equal(r.conferencia_retomada_p3,v.recusa?'AGUARDANDO_RECUSA_PRAZO':v.rotina?'AGUARDANDO_ROTINA_DIARIA':v.divergente?'DIVERGENTE':'OK');assert.equal(r.somente_leitura,true);for(const c of plano.casos){assert.ok(!JSON.stringify(r).includes(c.bilhete_teste));assert.ok(!JSON.stringify(r).includes(c.documento));}}
 out.push({caso,ok:true,SELECTs_fecho:leituras,gravacoes:0});f.db.close();rmSync(f.raiz,{recursive:true,force:true});
}
out.push({controles:casos.length,ok:casos.length,falhos:0,Wrangler:'SIMULADO',SQLite:'REAL_EM_MEMORIA',operacoes_remotas:0});writeFileSync(new URL('./controles_conferir_retomada.jsonl',import.meta.url),out.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(out.at(-1)));
