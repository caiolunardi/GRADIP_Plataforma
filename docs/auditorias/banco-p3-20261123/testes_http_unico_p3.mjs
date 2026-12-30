import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,statSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {fixture} from './testes_aplicar_0046.mjs';
import {SHA,API,EQUIPE,ALUNO} from './autenticacao_p3.mjs';
import {executar} from './ensaio_http_unico_p3.mjs';
const origem=resolve(process.argv[2]),{criarApi}=await import(pathToFileURL(join(origem,'worker/banco/api.mjs'))),out=[];
const hash=s=>createHash('sha256').update(s).digest('hex');
async function caso(nome,v={}){
 const f=fixture('http-unico-'+nome,14,origem),db=f.db,save=(n,x)=>writeFileSync(join(f.preparo,n),JSON.stringify(x,null,2)+'\n');
 const adm={email:'teste.ficticio@gmail.com',pessoa:randomUUID(),admissao:randomUUID()},ident=randomUUID(),admin=randomUUID(),now=new Date().toISOString();
 for(const id of [adm.pessoa,admin])db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em)VALUES(?,?,?,'EQUIPE',?,?)").run(id,'Pessoa Ficticia do Envio por Gmail',v.nome?'outra pessoa':'pessoa ficticia do envio por gmail',now,now);
 db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em)VALUES(?,'GOOGLE',?,?,?,'MANUAL',?,?)").run(ident,adm.email,adm.email,adm.pessoa,now,now);
 db.prepare('INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em,admitida_por_pessoa_id,identidade_id,consumida_em)VALUES(?,?,?,?,?,?,?)').run(adm.admissao,adm.email,adm.pessoa,now,admin,ident,now);
 if(v.perfil)db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id)VALUES(?,?,'pes','LEITOR',?,?,?)").run(randomUUID(),adm.pessoa,now,now,admin);
 let antiga;if(v.antiga){antiga=randomUUID();db.prepare("INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal)VALUES(?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now','+1 hour'),strftime('%Y-%m-%dT%H:%M:%fZ','now'),'ALUNO')").run(antiga,ident,hash('ANTIGA_FICTICIA'));}
 const a={revisao:SHA,lote:randomUUID(),email:adm.email,pessoa:adm.pessoa,admissao:adm.admissao};save('envio-gmail-plano.json',adm);save('autenticacao-plano.json',a);
 const authTexto=readFileSync(join(f.preparo,'autenticacao-plano.json'),'utf8');save('autenticacao-base.json',{revisao:SHA,plano_sha256:hash(authTexto),estado:{admissao_vinculada:1,perfis_teste:0,sessoes_ativas:0,contas_email:1,versao_identidade:1,versao_admissao:1,ultimo_acesso_em:now,sessoes_teste_total:0,eventos_teste:0,identidades_total:1,sessoes_total:0,entradas_recusadas_total:0},h08:{h08:'OK',credenciais:'OMITIDAS',provas:['ORIGEM_NAO_PERMITIDA','CABECALHO_AUSENTE','TIPO_DE_CONTEUDO'].map(motivo=>({http:403,motivo,ok:true}))}});
 save('autenticacao-h07-conferencia.json',{lote:a.lote,h07_sem_mudanca:!v.prova,plano_sha256:hash(authTexto),base_sha256:hash(readFileSync(join(f.preparo,'autenticacao-base.json'),'utf8'))});
 if(v.fonte)writeFileSync(join(f.preparo,'codigo/worker/banco/api.mjs'),'alterada');
 const origens=EQUIPE+'=EQUIPE,'+ALUNO+'=ALUNO';let google=0;
 const binding={prepare(sql){let vals=[];const s={bind(...a){vals=a;return s;},async all(){const st=db.prepare(sql),ps=Object.fromEntries(vals.map((v,i)=>[String(i+1),v]));return {results:vals.length?st.all(ps):st.all(),meta:{changes:db.prepare('SELECT changes() n').get().n}};}};return s;},async batch(sts){db.exec('BEGIN');try{const rs=[];for(const st of sts)rs.push(await st.all());db.exec('COMMIT');return rs;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const api=criarApi({env:{AMBIENTE:'homologacao',MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol',GOOGLE_CLIENTES:'12345-cliente.apps.googleusercontent.com',DOMINIOS_PERMITIDOS:'usp.br',CONTAS_GMAIL:'ADMITIDAS',ORIGENS:origens,IMPRESSAO_CHAVE:'chave-ficticia-de-integridade-local-123456'},db:binding,verificador:{verificar(){google++;throw Error('GOOGLE_NAO_DEVE_SER_CHAMADO');}}});
 let exports=0,writes=0,bookmarks=0,http=0;const secrets=[],logs=[];const ok=x=>({status:0,stdout:JSON.stringify(x),stderr:''});
 const chamar=(_bin,args,opts)=>{
  assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');assert.ok(!args.includes('deploy')&&!args.includes('secret')&&!args.includes('apply'));
  if(args[1]==='whoami')return ok({accounts:[{id:v.conta?'f'.repeat(32):f.conta}]});if(args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);if(args[2]==='info'&&args[1]==='d1')return ok({name:'gradip-homologacao',uuid:f.id});
  if(args[2]==='time-travel'){bookmarks++;return ok({bookmark:v.bookmark?'invalido':'aaaaaaaa-bbbbbbbb-cccccccc-'+'d'.repeat(32)});}
  if(args[2]==='export'){assert.ok(args.includes('--skip-confirmation'),'export deve dispensar prompt');exports++;if(v.exportErro)return {status:1,stdout:'',stderr:'Cannot prompt in non-interactive mode. DADO_PRIVADO_NAO_PUBLICAR'};writeFileSync(args[args.indexOf('--output')+1],v.backup?'VAZIO':db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL").all().map(x=>x.sql+';').join('\n'));if(v.muda)writeFileSync(join(f.preparo,'wrangler.homologacao.jsonc'),'alterado');return ok({success:true});}
  if(args.includes('--file')){assert.ok(args.includes('--yes'),'SQL deve dispensar prompt');writes++;const sql=readFileSync(args[args.indexOf('--file')+1],'utf8');assert.ok(sql.length<12000);assert.ok(!sql.includes('DROP ')&&!sql.includes('DELETE FROM ')&&!sql.includes('ace_atribuicoes SET'));
   if(v.perdida&&sql.includes('INSERT INTO ace_sessoes')){db.exec(sql);return {status:1,stdout:'',stderr:'RESPOSTA_FICTICIA_PERDIDA'};}
   if(v.parcial&&sql.includes('INSERT INTO ace_sessoes')){db.exec(sql.slice(0,sql.indexOf('INSERT INTO aud_eventos')));return {status:1,stdout:'',stderr:'FALHA_FICTICIA_APOS_SESSAO'};}
   db.exec(sql);return ok([{success:true,results:[]}]);
  }
  const sql=args[args.indexOf('--command')+1];assert.ok(sql.startsWith('SELECT')||sql==='PRAGMA foreign_key_check');assert.ok(sql.length<6000);assert.ok(!sql.includes('UNION'));
  if(sql.includes(' AS retrato'))return ok([{success:true,results:[{retrato:JSON.stringify({catalogo:db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all(),d1_migrations:db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}]}]);
  return ok([{success:true,results:db.prepare(sql).all()}]);
 };
 const buscar=async(url,opts)=>{http++;assert.ok(url.startsWith(API));assert.ok([EQUIPE,ALUNO].includes(opts.headers.origin));assert.ok(/^__Host-gradip_sessao=[A-Za-z0-9_-]{43}$/.test(opts.headers.cookie));secrets.push(opts.headers.cookie.split('=')[1]);if(v.rede)throw Error('REDE_FICTICIA_PRIVADA');const r=await api.fetch(new Request(url,opts));if(v.portal&&opts.headers.origin===ALUNO)return new Response(JSON.stringify({erro:'SESSAO_AUSENTE'}),{status:403});return r;};
 let r,e;try{r=await executar({...f,chamar,buscar,informar:s=>logs.push(s)});}catch(x){e=x;}
 const trava=existsSync(join(f.preparo,'ensaio-http-unico.lock'));assert.equal(trava,false);assert.equal(google,0);const semMutacao=v.conta||v.fonte||v.prova||v.nome||v.perfil||v.bookmark||v.backup||v.muda||v.exportErro;
 if(semMutacao){assert.ok(e,nome);assert.equal(writes,0);assert.equal(http,0);if(v.exportErro){assert.equal(e.diagnostico.confirmacao_interativa,true);assert.equal(e.diagnostico.processo_status,1);assert.ok(!JSON.stringify(e.diagnostico).includes('DADO_PRIVADO'));}if(v.recuperavel){const anterior=JSON.parse(readFileSync(join(f.preparo,'ensaio-http-unico-plano.json'),'utf8'));v.backup=false;const retry=await executar({...f,chamar,buscar});assert.equal(retry.teste_http_unico_p3,'OK');const atual=JSON.parse(readFileSync(join(f.preparo,'ensaio-http-unico-plano.json'),'utf8'));assert.deepEqual(atual.ids,anterior.ids);assert.notEqual(atual.token_hash,anterior.token_hash);}}
 else{
  assert.ok(r,e?.message);assert.equal(r.teste_http_unico_p3,v.portal||v.rede||v.perdida||v.parcial?'DIVERGENTE':'OK',JSON.stringify(r));assert.equal(db.prepare('SELECT count(*) n FROM ace_sessoes WHERE encerrada_em IS NULL').get().n,0);if(antiga)assert.equal(db.prepare('SELECT motivo_encerramento FROM ace_sessoes WHERE id=?').get(antiga).motivo_encerramento,'SAIDA');
  if(r.teste_http_unico_p3==='OK'){assert.equal(r.provas_http[1].erro,'PORTAL_DIVERGENTE');assert.equal(r.provas_http[3].erro,'SESSAO_INVALIDA');assert.equal(r.provas_d1.recusas_cookie_antigo,1);assert.equal(r.provas_d1.logins_google_nesta_sessao,0);const antes={http,writes,exports,bookmarks};const cached=await executar({...f,chamar,buscar});assert.equal(cached.reexecucao,'CONFERIDA_SEM_REPETIR_HTTP');assert.deepEqual({http,writes,exports,bookmarks},antes);}else{const antes=http;await assert.rejects(executar({...f,chamar,buscar}));assert.equal(http,antes);}
  assert.equal(bookmarks,1);assert.equal(exports,1);assert.ok(!JSON.stringify(r).includes(adm.email));assert.ok(!JSON.stringify(r).includes(adm.pessoa));
 }
 for(const s of logs)for(const secret of secrets)assert.ok(!s.includes(secret));
 const percorrer=dir=>{for(const n of readdirSync(dir)){const p=join(dir,n);if(statSync(p).isDirectory())percorrer(p);else{const t=readFileSync(p,'utf8');for(const secret of secrets)assert.ok(!t.includes(secret),'credencial em '+n);}}};percorrer(f.preparo);
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);out.push({caso:nome,ok:true,API:'ORIGINAL_HTTP',SQLite:'REAL_ISOLADO',Wrangler:'SIMULADO',novo_login_google:false,operacoes_remotas:0});db.close();rmSync(f.raiz,{recursive:true,force:true});
}
for(const [n,v]of [['completo-e-reexecucao',{}],['sessao-antiga-ficticia-encerrada',{antiga:true}],['portal-resposta-divergente',{portal:true}],['rede-falha-limpeza-dirigida',{rede:true}],['upload-sql-resposta-perdida',{perdida:true}],['sql-parcial-sessao-encerrada',{parcial:true}],['fonte-adulterada',{fonte:true}],['conta-cloudflare-divergente',{conta:true}],['prova-h07-invalida',{prova:true}],['pessoa-nao-ficticia',{nome:true}],['perfil-preexistente',{perfil:true}],['bookmark-invalido',{bookmark:true}],['erro-export-com-diagnostico-seguro',{exportErro:true}],['backup-invalido',{backup:true}],['retomada-apos-backup-sem-carga',{backup:true,recuperavel:true}],['config-mudou-apos-backup',{muda:true}]])await caso(n,v);
const summary={controles:out.length,ok:out.length,falhos:0,produto:SHA,operacoes_remotas:0};out.push(summary);writeFileSync(new URL('./controles_http_unico_p3.jsonl',import.meta.url),out.map(x=>JSON.stringify(x)).join('\n')+'\n');console.log(JSON.stringify(summary));
