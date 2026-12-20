import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import vm from 'node:vm';
import {fixture} from './testes_aplicar_0046.mjs';
import {novoPlano,consultaBase,baseValida,consultasFecho,fechoValido,SHA,consultaOrdemAnterior,consultaDiagnostico} from './permissoes_p3.mjs';
import {retomar,selecionar} from './retomar_permissoes_p3.mjs';
import {preparar} from './preparar_permissoes_p3.mjs';
import {conferirPermissoes} from './conferir_permissoes_p3.mjs';
const origem=resolve(process.argv[2]),{criarApi}=await import(pathToFileURL(join(origem,'worker/banco/api.mjs')));
const modelo=readFileSync(new URL('./permissoes_console_p3.js',import.meta.url),'utf8');
const report=[];
async function caso(nome,config={}){
 const f=fixture('permissoes-'+nome,14,origem),db=f.db;
 const adm={email:'teste.ficticio@gmail.com',pessoa:randomUUID(),admissao:randomUUID()},admin={email:'admin.ficticio@gmail.com',ids:{pessoa:randomUUID()}};
 const p=novoPlano(adm,admin),identity=randomUUID(),adminId=randomUUID(),now=new Date().toISOString();
 for(const id of [p.pessoa,p.admin_pessoa])db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em)VALUES(?,'Pessoa Ficticia','pessoa ficticia','EQUIPE',?,?)").run(id,now,now);
 for(const [id,pessoa,email]of [[identity,p.pessoa,p.email],[adminId,p.admin_pessoa,p.admin_email]])db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em)VALUES(?,'GOOGLE',?,?,?,'MANUAL',?,?)").run(id,email,email,pessoa,now,now);
 db.prepare('INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em,admitida_por_pessoa_id,identidade_id,consumida_em)VALUES(?,?,?,?,?,?,?)').run(p.admissao,p.email,p.pessoa,now,p.admin_pessoa,identity,now);
 const adminAdm=randomUUID();db.prepare('INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em,admitida_por_pessoa_id,identidade_id,consumida_em)VALUES(?,?,?,?,?,?,?)').run(adminAdm,p.admin_email,p.admin_pessoa,now,p.admin_pessoa,adminId,now);
 for(const mod of ['ace','pes','int'])db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id)VALUES(?,?,?,'ADMINISTRADOR',?,?,?)").run(randomUUID(),p.admin_pessoa,mod,now,now,p.admin_pessoa);
 const save=(n,v)=>writeFileSync(join(f.preparo,n),JSON.stringify(v,null,2)+'\n');
 save('envio-gmail-plano.json',adm);save('admissao-inicial-plano.json',admin);save('permissoes-plano.json',p);save('conferencia-formatos-gmail.json',{conferencia_formatos_gmail_p3:'OK',somente_leitura:true,banco:'gradip-homologacao',revisao:SHA});save('segredos-worker.json',{GOOGLE_CLIENTES:'12345-cliente.apps.googleusercontent.com',IMPRESSAO_CHAVE:'SEGREDO_NAO_PUBLICAR'});
 const ok=x=>({status:0,stdout:JSON.stringify(x),stderr:''});let calls=0;
 const chamar=(_bin,args,opts)=>{calls++;assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');assert.ok(!args.some(x=>['export','time-travel','deploy','--file','apply','secret'].includes(x)));
  if(args[1]==='whoami')return ok({accounts:[{id:config.conta?'f'.repeat(32):f.conta}]});if(args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);if(args[2]==='info')return ok({name:'gradip-homologacao',uuid:f.id});
  const sql=args[args.indexOf('--command')+1];assert.ok(sql.startsWith('SELECT')||sql==='PRAGMA foreign_key_check');assert.ok(!sql.includes('UNION'));assert.ok(sql.length<6000);
  if(sql.includes(' AS retrato'))return ok([{success:true,results:[{retrato:JSON.stringify({catalogo:db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all(),d1_migrations:db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}]}]);
  if(config.http&&sql.includes('atribuicao_revogada'))return {status:1,stdout:'',stderr:'TEXTO_PRIVADO_NAO_PUBLICAR'};
  return ok([{success:true,results:db.prepare(sql).all()}]);
 };
 if(config.fonte)writeFileSync(join(f.preparo,'codigo/worker/banco/modulos/ace.mjs'),'adulterado');
 if(config.injetado){p.atribuicao="' OR 1=1 --";save('permissoes-plano.json',p);}
 if(config.conta||config.fonte||config.injetado){await assert.rejects(conferirPermissoes({...f,chamar,inicial:true}));if(config.fonte||config.injetado)assert.equal(calls,0);report.push({caso:nome,ok:true});db.close();rmSync(f.raiz,{recursive:true,force:true});return;}
 preparar(f.preparo);const planoTexto=readFileSync(join(f.preparo,'permissoes-plano.json'),'utf8');
 const before=db.prepare('SELECT total_changes() n').get().n;
 const base=await conferirPermissoes({...f,chamar,inicial:true});assert.equal(base.preflight_permissoes_p3,'OK');assert.equal(db.prepare('SELECT total_changes() n').get().n,before);
 assert.throws(()=>preparar(f.preparo));preparar(f.preparo,true);assert.equal(readFileSync(join(f.preparo,'permissoes-plano.json'),'utf8'),planoTexto);assert.ok(!readFileSync(join(f.preparo,'permissoes-admin-pronto.js'),'utf8').includes('SEGREDO_NAO_PUBLICAR'));
 assert.ok(baseValida(db.prepare(consultaBase(p)).get()));
 const binding={prepare(sql){let vals=[];const o={bind(...a){vals=a;return o;},async all(){const st=db.prepare(sql),params=Object.fromEntries(vals.map((v,i)=>[String(i+1),v]));const rows=vals.length?st.all(params):st.all();return {results:rows,meta:{changes:db.prepare('SELECT changes() n').get().n}};}};return o;},async batch(sts){db.exec('BEGIN');try{const r=[];for(const st of sts)r.push(await st.all());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={AMBIENTE:'homologacao',MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol',GOOGLE_CLIENTES:'12345-cliente.apps.googleusercontent.com',DOMINIOS_PERMITIDOS:'usp.br',CONTAS_GMAIL:'ADMITIDAS',IMPRESSAO_CHAVE:'chave-ficticia-de-integridade-para-ensaio-local',ORIGENS:'https://gradip-plataforma-beta.gradip-usp.workers.dev=ALUNO,https://gradip-servidores-beta.gradip-usp.workers.dev=EQUIPE'};
 const api=criarApi({env,db:binding,verificador:{verificar:async jwt=>{const email=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url')).email;return {ok:true,sujeito:email,email,dominio:null};}}});
 const logs=[];let loginCount=0;
 function browser(administrador){const elements=[],byId=new Map();let callback,cookie='';
  const make=tag=>{const e={tag,style:{},children:[],textContent:'',value:'',appendChild(x){e.children.push(x);},setAttribute(){},remove(){byId.delete(e.id);},focus(){},select(){}};elements.push(e);return e;};
  const origin=administrador?'https://gradip-servidores-beta.gradip-usp.workers.dev':'https://gradip-plataforma-beta.gradip-usp.workers.dev';
  const document={createElement:make,getElementById:id=>byId.get(id),body:{appendChild:e=>byId.set(e.id,e)},head:{appendChild(){}}};
  const ctx={location:{origin},document,console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async()=>{}}},AbortSignal,atob:s=>Buffer.from(s,'base64').toString('binary'),google:{accounts:{id:{initialize:o=>callback=o.callback,renderButton(){}}}},fetch:async(url,opts)=>{
   const h=new Headers(opts.headers);h.set('origin',origin);if(cookie)h.set('cookie',cookie);const r=await api.fetch(new Request(url,{...opts,headers:h}));const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];if(url.endsWith('/sessao')&&opts.method==='POST')loginCount++;
   if(config.perdeConcessao&&url.endsWith('ACE.ATRIBUICAO.CONCEDER'))throw Error('ERRO_PRIVADO_NAO_PUBLICAR');return r;
  }};ctx.window=ctx;vm.createContext(ctx);const code=modelo.replace('__CLIENTE_JSON__',()=>JSON.stringify(env.GOOGLE_CLIENTES)).replace('__PLANO_JSON__',()=>JSON.stringify(p)).replace('__ADMIN_JSON__',()=>JSON.stringify(administrador));vm.runInContext(code,ctx);
  return {elements,leituraExtra:async()=>ctx.fetch('https://gradip-banco-homologacao.gradip-usp.workers.dev/api/operacoes/PES.PESSOA.ABRIR',{method:'POST',headers:{'x-gradip-requisicao':'1','content-type':'application/json'},body:JSON.stringify({execucao_id:p.exec.com_leitura,dados:{id:p.pessoa}})}),login:async(email=administrador?p.admin_email:p.email)=>callback({credential:'e30.'+Buffer.from(JSON.stringify({email})).toString('base64url')+'.ASSINATURA_FICTICIA_PRIVADA'}),confirm:()=>{const c=elements.find(e=>e.type==='checkbox');c.checked=true;c.onchange();},click:async label=>{const b=elements.find(x=>x.textContent===label);assert.ok(b&&!b.disabled,'botao '+label);await b.onclick();},result:()=>JSON.parse(elements.find(x=>x.tag==='textarea').value),cookie:()=>cookie};
 }
 const test=browser(false),adminBrowser=browser(true);
 if(config.contaErrada){await test.login('outra.ficticia@gmail.com');assert.equal(loginCount,0);assert.equal(test.result().permissoes_p3,'INTERROMPIDO');}
 else{
  await test.login();assert.equal(test.result().provas.length,3);assert.ok(test.result().provas.every(x=>x.ok));await adminBrowser.login();
  await adminBrowser.click('2. Conceder leitor');
  if(config.perdeConcessao){assert.equal(adminBrowser.result().permissoes_p3,'INTERROMPIDO');await adminBrowser.click('4. Revogar leitor');assert.equal(db.prepare('SELECT revogada_em FROM ace_atribuicoes WHERE id=?').get(p.atribuicao).revogada_em!==null,true);}
  else if(config.foraDaOrdem){
   const originals=['permissoes-plano.json','permissoes-base.json'].map(n=>readFileSync(join(f.preparo,n),'utf8'));
   assert.ok(adminBrowser.elements.find(e=>e.textContent==='4. Revogar leitor').disabled);
   adminBrowser.confirm();await adminBrowser.click('4. Revogar leitor');await test.click('3. Testar leitor');
   assert.equal(test.result().motivo,'RESPOSTA_DIVERGENTE');assert.equal(test.result().provas.at(-1).http,403);
   const diag=db.prepare(consultaOrdemAnterior(p)).get();assert.deepEqual({...diag},{concessoes:1,revogacoes:1,leitura_negada:1,leitura_fora_da_janela:1});
   const alvo=retomar(f.preparo);assert.equal(selecionar(f.preparo),alvo);assert.throws(()=>retomar(f.preparo));
   for(const [i,n]of ['permissoes-plano.json','permissoes-base.json'].entries())assert.equal(readFileSync(join(f.preparo,n),'utf8'),originals[i]);
   assert.deepEqual(JSON.parse(readFileSync(join(alvo,'segredos-worker.json'),'utf8')),{GOOGLE_CLIENTES:env.GOOGLE_CLIENTES});
   preparar(alvo);const r=await conferirPermissoes({...f,preparo:alvo,chamar,inicial:true});assert.equal(r.preflight_permissoes_p3,'OK');assert.equal(r.causa_anterior,'LEITURA_FORA_DA_JANELA_DO_PERFIL');
   const child=JSON.parse(readFileSync(join(alvo,'permissoes-plano.json'),'utf8'));assert.notEqual(child.atribuicao,p.atribuicao);assert.notEqual(child.exec.com_leitura,p.exec.com_leitura);
  }
  else{
   const oldCookie=test.cookie();await test.click('3. Testar leitor');assert.ok(adminBrowser.elements.find(e=>e.textContent==='4. Revogar leitor').disabled);adminBrowser.confirm();await adminBrowser.click('4. Revogar leitor');assert.equal(test.cookie(),oldCookie);if(config.repeticao){const extra=await test.leituraExtra();assert.equal(extra.status,403);const j=await extra.json();assert.equal(j.motivo,'PERFIL_SEM_OPERACAO');assert.equal(db.prepare(consultaOrdemAnterior(p)).get().leitura_negada,0);}await test.click('5. Conferir revogacao');await test.login();assert.equal(test.result().permissoes_p3,'OK');assert.equal(adminBrowser.result().permissoes_p3,'OK');assert.equal(test.result().sessao_encerrada,true);assert.equal(adminBrowser.result().sessao_encerrada,true);
   const baseline=JSON.parse(readFileSync(join(f.preparo,'permissoes-base.json'))),queries=consultasFecho(p,baseline.retrato.marco_seq),rows=queries.map(s=>db.prepare(s).get());assert.equal(fechoValido(rows),true,JSON.stringify(rows));
   if(config.divergente)db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em)VALUES(?,'Pessoa Ficticia','pessoa ficticia','EQUIPE',?,?)").run(p.alvos[0],now,now);
   const changes=db.prepare('SELECT total_changes() n').get().n;
   if(config.http)await assert.rejects(conferirPermissoes({...f,chamar}));else{const fecho=await conferirPermissoes({...f,chamar});assert.equal(fecho.conferencia_permissoes_p3,config.divergente?'DIVERGENTE':'OK');assert.ok(!JSON.stringify(fecho).includes(p.email));assert.ok(!JSON.stringify(fecho).includes(p.pessoa));}
   assert.equal(db.prepare('SELECT total_changes() n').get().n,changes);assert.ok(!db.prepare('PRAGMA foreign_key_check').all().length);
   if(config.diagnostico||config.repeticao){const antes=db.prepare('SELECT total_changes() n').get().n;const d=await conferirPermissoes({...f,chamar,diagnostico:true});assert.equal(d.diagnostico_permissoes_p3,'OK');assert.equal(d.nova_tentativa_liberada,false);assert.equal(db.prepare('SELECT total_changes() n').get().n,antes);for(const id of [p.pessoa,p.admin_pessoa,p.atribuicao,identity,adminId,p.email,p.admin_email,...Object.values(p.exec)])assert.ok(!JSON.stringify(d).includes(id));assert.ok(d.eventos.some(e=>e.etapa==='com_leitura'&&e.resultado==='SUCESSO'&&e.correlacao==='ORIGINAL'));if(config.repeticao)assert.ok(d.eventos.some(e=>e.etapa==='com_leitura'&&e.resultado==='NEGADO'&&e.correlacao==='REFERENCIA_A_ORIGINAL'));}
   if(config.naoOrdem){const alvo=retomar(f.preparo);preparar(alvo);const r=await conferirPermissoes({...f,preparo:alvo,chamar,inicial:true});assert.equal(r.preflight_permissoes_p3,'DIVERGENTE');assert.equal(r.motivo,'ORDEM_ANTERIOR_NAO_CONFIRMADA_NAO_REPETIR');assert.equal(r.tentativa_anterior.leitura_negada,0);}

  }
 }
 for(const s of logs){for(const secret of [p.email,p.admin_email,p.pessoa,p.atribuicao,'ASSINATURA_FICTICIA_PRIVADA','ERRO_PRIVADO_NAO_PUBLICAR','SEGREDO_NAO_PUBLICAR'])assert.ok(!s.includes(secret));}
 report.push({caso:nome,ok:true,API:'ORIGINAL',SQLite:'REAL',Google_HTTP:'SIMULADOS',operacoes_remotas:0});db.close();rmSync(f.raiz,{recursive:true,force:true});
}
for(const [n,c]of [['ciclo-completo',{}],['diagnostico-so-leitura-sem-identificadores',{diagnostico:true}],['recusa-repetida-em-execucao-alternativa',{repeticao:true}],['recusar-retomada-sem-prova-de-ordem',{naoOrdem:true}],['ordem-invertida-diagnosticada-retomada-isolada',{foraDaOrdem:true}],['fecho-divergente',{divergente:true}],['fecho-http-falha',{http:true}],['conta-incorreta',{contaErrada:true}],['resposta-concessao-perdida-retirada',{perdeConcessao:true}],['fonte-adulterada',{fonte:true}],['conta-cloudflare-divergente',{conta:true}],['plano-injecao',{injetado:true}]])await caso(n,c);
report.push({controles:report.length,ok:report.length,falhos:0,produto:SHA,operacoes_remotas:0});writeFileSync(new URL('./controles_permissoes_p3.jsonl',import.meta.url),report.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(report.at(-1)));
