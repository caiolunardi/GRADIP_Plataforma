import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync,statSync,rmSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fixture} from './testes_aplicar_0046.mjs';
import {executar,literalizar,resumirImportacao} from './vigencia_p3.mjs';
import {novoPlano,validar,carregar,limpeza,consultaFecho,avaliarCaso} from './vigencia_fixture_p3.mjs';
const origem=resolve(process.argv[2]),out=[];
assert.equal(literalizar("SELECT '?1',?1,?2,?3",["x'; DROP TABLE x;--",null,12]),"SELECT '?1','x''; DROP TABLE x;--',NULL,12");assert.throws(()=>literalizar('SELECT ?2',[1]));assert.throws(()=>validar({...novoPlano(),lote:"x' OR 1=1"}));out.push({caso:'parametros-literais-e-plano-sem-injecao',ok:true});
assert.equal(resumirImportacao('[{"success":true,"results":[]}]').parser_consulta_aceitaria,true);assert.equal(resumirImportacao('{"success":true,"segredo":"DADO_PRIVADO_NAO_EXIBIR"}').parser_consulta_aceitaria,false);assert.ok(!JSON.stringify(resumirImportacao('{"success":true,"segredo":"DADO_PRIVADO_NAO_EXIBIR"}')).includes('DADO_PRIVADO'));out.push({caso:'classificacao-log-somente-formato-sem-dados',ok:true});
async function caso(nome,v={}){
 const f=fixture('vigencia-'+nome,14,origem),db=f.db;let offset=0;
 // Relogio virtual APENAS na fixture local: a receita entregue usa hora real do D1.
 db.function('strftime',{varargs:true},(format,value,...mods)=>{assert.equal(format,'%Y-%m-%dT%H:%M:%fZ');let t=value==='now'?Date.now()+offset:Date.parse(value);for(const s of mods){const m=/^([+-]\d+) (minutes?|seconds?|hours?)$/.exec(s);assert.ok(m,s);t+=Number(m[1])*(m[2].startsWith('minute')?60000:m[2].startsWith('hour')?3600000:1000);}return new Date(t).toISOString();});
 db.function('julianday',value=>(value==='now'?Date.now()+offset:Date.parse(value))/86400000+2440587.5);
 if(v.fonte)writeFileSync(join(f.preparo,'codigo/worker/banco/servico.mjs'),'alterado');
 if(v.git)mkdirSync(join(f.preparo,'.git'));
 // Uma atribuicao externa sentinela preservada em todos os resultados.
 const ePessoa='abababab-abab-4bab-8bab-abababababab',ePerfil='acacacac-acac-4cac-8cac-acacacacacac';
 db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?,'Sentinela externa','sentinela externa','EQUIPE','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").run(ePessoa);
 db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em) VALUES(?,?,'pes','LEITOR','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").run(ePerfil,ePessoa);
 let anterior;
 if(v.prior){anterior=novoPlano();db.exec(carregar(anterior));db.exec(limpeza(anterior));writeFileSync(join(f.preparo,'vigencia-plano.json'),JSON.stringify(anterior));writeFileSync(join(f.preparo,'vigencia-resultado.json'),JSON.stringify({vigencia_p3:'DIVERGENTE',revisao:anterior.revisao,banco:'gradip-homologacao',etapas:[],motivo:'LIMPEZA_PENDENTE_PRESERVE_PREPARO'}));mkdirSync(join(f.preparo,'vigencia-z12345'));writeFileSync(join(f.preparo,'vigencia-z12345/01-carga.stdout.txt'),'{"success":true,"dado_privado":"DADO_PRIVADO_NAO_EXIBIR"}');
 if(v.provaAnterior)db.prepare("INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal) VALUES(?,'2026-01-01T00:00:00.000Z','AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO')").run(anterior.H22.execucao);
 if(v.negocioAnterior)db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?,'Alvo anterior','alvo anterior','EQUIPE','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").run(anterior.H25.alvo);
 }
 const externa=JSON.stringify(db.prepare('SELECT * FROM ace_atribuicoes WHERE id=?').get(ePerfil));
 let writes=0,exports=0,waits=0,selects=0;const logs=[];
 const ok=x=>({status:0,stdout:JSON.stringify(x),stderr:''});
 const chamar=(_bin,args,opts)=>{
  assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');assert.equal(opts.env.CLOUDFLARE_ACCOUNT_ID,f.conta);assert.ok(!args.some(x=>['deploy','secret','apply','restore'].includes(x)));
  if(args[1]==='whoami')return ok({accounts:[{id:v.conta?'f'.repeat(32):f.conta}]});
  if(args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);
  if(args[2]==='info'&&args[1]==='d1')return ok({name:'gradip-homologacao',uuid:v.uuid?'dddddddd-dddd-4ddd-8ddd-dddddddddddd':f.id});
  if(args[2]==='time-travel')return ok({bookmark:v.bookmark?'INVALIDO':'aaaaaaaa-bbbbbbbb-cccccccc-'+'d'.repeat(32)});
  if(args[2]==='export'){exports++;assert.ok(args.includes('--skip-confirmation'));if(v.exportErro)return {status:1,stdout:'',stderr:'DADO_PRIVADO_NAO_EXIBIR'};writeFileSync(args[args.indexOf('--output')+1],v.backup?'VAZIO':db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL").all().map(x=>x.sql+';').join('\n'));if(v.muda)writeFileSync(join(f.preparo,'wrangler.homologacao.jsonc'),'MUDOU');return ok({success:true});}
  if(args.includes('--file')){
   writes++;assert.ok(args.includes('--yes'));assert.ok(args.includes('--json'));const file=args[args.indexOf('--file')+1],sql=readFileSync(file,'utf8');assert.ok(sql.length<500000);assert.ok(!/\b(?:DROP|CREATE|ALTER)\s+(?:TABLE|INDEX|TRIGGER)/i.test(sql));
   if(v.falhaCarga&&file.endsWith('carga.sql'))return {status:1,stdout:'',stderr:'FALHA_PRIVADA_ANTES_DA_CARGA'};
   if(v.semCarga&&file.endsWith('carga.sql'))return ok([{success:true,results:[]}]);
   if(v.semRevogacao&&file.endsWith('h25-revogar.sql'))return ok([{success:true,results:[]}]);
   if(v.duplaFalha&&file.endsWith('h22-recusa-previa.sql'))return {status:1,stdout:'',stderr:'PRIMEIRO_ERRO_PRIVADO'};
   if(v.recusaH26&&file.endsWith('h26-unidade-original.sql'))return {status:1,stdout:'',stderr:'FALHA_PRIVADA_H26'};
   db.exec('BEGIN');try{db.exec(sql);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
   if(v.negocio&&file.endsWith('h25-unidade-original.sql')){const p=JSON.parse(readFileSync(join(f.preparo,'vigencia-plano.json')));db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em) VALUES(?,'Bug sintetico','bug sintetico','EQUIPE','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").run(p.H25.alvo);}
   if(v.perdida&&file.endsWith('h25-revogar.sql'))return {status:1,stdout:'',stderr:'RESPOSTA_PRIVADA_PERDIDA_APOS_REVOGACAO'};
   if((v.duplaFalha||v.limpezaPerdida)&&file.endsWith('limpeza.sql'))return {status:1,stdout:'',stderr:'SEGUNDO_ERRO_PRIVADO'};
   if(v.importFormato)return {status:0,stdout:'Importacao concluida\n'+JSON.stringify({success:true,privado:'DADO_PRIVADO_NAO_EXIBIR'}),stderr:''};
   return ok([{success:true,results:[]}]);
  }
  assert.ok(args.includes('--command'));const sql=args[args.indexOf('--command')+1];assert.ok(sql.startsWith('SELECT')||sql==='PRAGMA foreign_key_check');assert.ok(Buffer.byteLength(sql)<24000);selects++;
  if(sql.includes(' AS retrato')){const catalogo=db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all();if(v.catalogo)catalogo.pop();return ok([{success:true,results:[{retrato:JSON.stringify({catalogo,d1_migrations:db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}]}]);}
  if(sql==='PRAGMA foreign_key_check'&&v.fk)return ok([{success:true,results:[{table:'ficticia'}]}]);
  return ok([{success:true,results:db.prepare(sql).all()}]);
 };
 const esperar=async ms=>{waits++;assert.ok(ms>0&&ms<=30000);offset+=ms;if(v.esperaFalha)throw Error('ESPERA_INTERROMPIDA_PRIVADA');};
 let r,e;try{r=await executar({...f,chamar,esperar,informar:s=>logs.push(s)});}catch(x){e=x;}
 const semMutacao=v.fonte||v.git||v.conta||v.uuid||v.bookmark||v.backup||v.muda||v.catalogo||v.fk||v.exportErro||v.provaAnterior||v.negocioAnterior;
 assert.equal(existsSync(join(f.preparo,'vigencia-p3.lock')),false);
 if(semMutacao){assert.ok(e,nome);assert.equal(writes,0);assert.equal(waits,0);}
 else{
  assert.ok(r,e?.stack);const divergente=v.falhaCarga||v.recusaH26||v.negocio||v.perdida||v.esperaFalha||v.semCarga||v.semRevogacao||v.duplaFalha;
  assert.equal(r.vigencia_p3,divergente?'DIVERGENTE':'OK',JSON.stringify(r));
  if(!v.falhaCarga&&!v.semCarga){assert.equal(r.limpeza.perfis_ativos,0);assert.equal(r.limpeza.sessoes_abertas,0);assert.equal(r.limpeza.identidades_ativas,0);assert.equal(r.limpeza.auditada,1);assert.equal(r.limpeza.confirmada_pelo_d1,true);}
  if(v.duplaFalha){assert.equal(r.motivo,'WRANGLER_FALHOU_H22-RECUSA-PREVIA');assert.equal(r.limpeza.aviso_cli,'WRANGLER_FALHOU_LIMPEZA');assert.equal(r.diagnostico.fase,'H22-RECUSA-PREVIA');}
  if(v.semRevogacao){assert.equal(r.motivo,'REVOGACAO_NAO_CONFIRMADA');assert.equal(r.provas_d1.H25.alvos_criados,0);}
  if(v.prior&&!v.provaAnterior&&!v.negocioAnterior){assert.ok(r.retomada_automatica);const atual=JSON.parse(readFileSync(join(f.preparo,'vigencia-plano.json')));assert.notEqual(atual.lote,anterior.lote);for(const k of ['admin','H22','H25','H26'])assert.ok(db.prepare('SELECT bloqueada_em FROM ace_identidades WHERE id=?').get(anterior[k].identidade).bloqueada_em);assert.ok(!JSON.stringify(r.retomada_automatica).includes('DADO_PRIVADO'));}
  if(!divergente){assert.equal(r.H22,'OK');assert.equal(r.H25,'OK');assert.equal(r.H26,'OK');assert.ok(waits>=2);const before={writes,exports,waits};assert.equal((await executar({...f,chamar,esperar})).reexecucao,'CONFERIDA_SEM_REPETIR');assert.deepEqual({writes,exports,waits},before);}
  else if(!v.falhaCarga&&!v.semCarga){const before=waits;if(v.duplaFalha){const retry=await executar({...f,chamar,esperar});assert.ok(retry.retomada_automatica);assert.equal(retry.motivo,'WRANGLER_FALHOU_H22-RECUSA-PREVIA');}else await assert.rejects(executar({...f,chamar,esperar}));assert.equal(waits,before);}
  assert.ok(!JSON.stringify(r).includes('example.invalid'));assert.ok(!JSON.stringify(r).includes('DADO_PRIVADO'));assert.ok(!JSON.stringify(r).includes('sessao='));
 }
 assert.equal(JSON.stringify(db.prepare('SELECT * FROM ace_atribuicoes WHERE id=?').get(ePerfil)),externa);
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
 const percorrer=d=>{for(const n of readdirSync(d)){const p=join(d,n);if(statSync(p).isDirectory())percorrer(p);else assert.ok(!p.endsWith('.sql')||p.includes('codigo')||p.includes('migrations')||n==='backup-antes.sql','SQL temporario remanescente '+n);}};if(!v.git)percorrer(f.preparo);
 const item={caso:nome,ok:true,servico:'ORIGINAL',SQL:'ORIGINAL_NO_SQLITE_REAL',relogio:'VIRTUAL_APENAS_NA_FIXTURE_LOCAL',Wrangler:'SIMULADO',operacoes_remotas:0};out.push(item);console.log(JSON.stringify(item));db.close();rmSync(f.raiz,{recursive:true,force:true});
}
for(const [n,v]of [['completo-e-reexecucao',{}],['import-formato-diferente-efeitos-conferidos',{importFormato:true}],['status-zero-sem-carga-recusado',{semCarga:true}],['status-zero-sem-revogacao-nao-envia-negocio',{semRevogacao:true}],['erro-original-preservado-apos-falha-limpeza',{duplaFalha:true}],['limpeza-resposta-perdida-estado-conferido',{limpezaPerdida:true}],['retomada-tentativa-limpa-sem-provas',{prior:true}],['retomada-com-evento-anterior-recusada',{prior:true,provaAnterior:true}],['retomada-com-negocio-anterior-recusada',{prior:true,negocioAnterior:true}],['falha-antes-carga',{falhaCarga:true}],['falha-h26-limpa-fixture',{recusaH26:true}],['resposta-revogacao-perdida',{perdida:true}],['gravacao-negocio-detectada',{negocio:true}],['espera-interrompida-limpa',{esperaFalha:true}],['fonte-adulterada',{fonte:true}],['preparo-no-git',{git:true}],['conta-divergente',{conta:true}],['uuid-divergente',{uuid:true}],['bookmark-invalido',{bookmark:true}],['backup-invalido',{backup:true}],['export-falhou',{exportErro:true}],['config-mudou-apos-backup',{muda:true}],['catalogo-invalido',{catalogo:true}],['fk-invalida',{fk:true}]])await caso(n,v);
const resumo={controles:out.length,ok:out.length,falhos:0,produto:'5c8376c',operacoes_remotas:0};out.push(resumo);writeFileSync(new URL('./controles_vigencia_p3.jsonl',import.meta.url),out.map(x=>JSON.stringify(x)).join('\n')+'\n');console.log(JSON.stringify(resumo));
