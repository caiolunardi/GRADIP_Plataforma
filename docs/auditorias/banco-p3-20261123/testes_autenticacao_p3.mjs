import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {fixture} from './testes_aplicar_0046.mjs';
import {SHA,API,EQUIPE,ALUNO,alterarAssinatura,consultaEstado,baseValida} from './autenticacao_p3.mjs';
import {preparar} from './preparar_autenticacao_p3.mjs';
import {conferirAutenticacao} from './conferir_autenticacao_p3.mjs';
const origem=resolve(process.argv[2]),{criarApi}=await import(pathToFileURL(join(origem,'worker/banco/api.mjs'))),{criarVerificador}=await import(pathToFileURL(join(origem,'worker/banco/google.mjs')));
const rsa=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);const jwk=await crypto.subtle.exportKey('jwk',rsa.publicKey);
const b64=x=>Buffer.from(x).toString('base64url');
const sign=async payload=>{const s=b64(JSON.stringify({alg:'RS256',kid:'chave-ficticia-local'}))+'.'+b64(JSON.stringify(payload));return s+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',rsa.privateKey,Buffer.from(s))).toString('base64url');};
const output=[];
async function caso(nome,v={}){
 const f=fixture('autenticacao-'+nome,14,origem),db=f.db,save=(n,x)=>writeFileSync(join(f.preparo,n),JSON.stringify(x,null,2)+'\n');
 const adm={email:'teste.ficticio@gmail.com',pessoa:randomUUID(),admissao:randomUUID()},ident=randomUUID(),admin=randomUUID(),now=new Date().toISOString();
 for(const id of [adm.pessoa,admin])db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,origem,criada_em,atualizada_em)VALUES(?,'Pessoa Ficticia','pessoa ficticia','EQUIPE',?,?)").run(id,now,now);
 db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em)VALUES(?,'GOOGLE',?,?,?,'MANUAL',?,?)").run(ident,adm.email,adm.email,adm.pessoa,now,now);
 db.prepare('INSERT INTO ace_admissoes(id,email,pessoa_id,admitida_em,admitida_por_pessoa_id,identidade_id,consumida_em)VALUES(?,?,?,?,?,?,?)').run(adm.admissao,adm.email,adm.pessoa,now,admin,ident,now);
 save('envio-gmail-plano.json',adm);save('segredos-worker.json',{GOOGLE_CLIENTES:'12345-cliente.apps.googleusercontent.com',IMPRESSAO_CHAVE:'SEGREDO_PRIVADO_NAO_PUBLICAR'});
 let guards=0;const ok=x=>({status:0,stdout:JSON.stringify(x),stderr:''});
 const chamar=(_bin,args,opts)=>{guards++;assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');assert.ok(!args.some(s=>['deploy','apply','export','time-travel','--file','secret'].includes(s)));
  if(args[1]==='whoami')return ok({accounts:[{id:v.conta?'f'.repeat(32):f.conta}]});if(args[2]==='list')return ok([{name:'gradip-homologacao',uuid:f.id}]);if(args[2]==='info')return ok({name:'gradip-homologacao',uuid:f.id});
  const sql=args[args.indexOf('--command')+1];assert.ok(sql.startsWith('SELECT')||sql==='PRAGMA foreign_key_check');assert.ok(sql.length<6000);assert.ok(!sql.includes('UNION'));
  if(sql.includes(' AS retrato'))return ok([{success:true,results:[{retrato:JSON.stringify({catalogo:db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all(),d1_migrations:db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}]}]);
  return ok([{success:true,results:db.prepare(sql).all()}]);
 };
 let apiDBC=0;
 const binding={prepare(sql){apiDBC++;let vals=[];const st={bind(...a){vals=a;return st;},async all(){const p=db.prepare(sql),ps=Object.fromEntries(vals.map((x,i)=>[String(i+1),x]));return {results:vals.length?p.all(ps):p.all(),meta:{changes:db.prepare('SELECT changes() n').get().n}};}};return st;},async batch(sts){db.exec('BEGIN');try{const out=[];for(const st of sts)out.push(await st.all());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={AMBIENTE:'homologacao',MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol',GOOGLE_CLIENTES:'12345-cliente.apps.googleusercontent.com',DOMINIOS_PERMITIDOS:'usp.br',CONTAS_GMAIL:'ADMITIDAS',IMPRESSAO_CHAVE:'chave-ficticia-de-integridade-local',ORIGENS:EQUIPE+'=EQUIPE,'+ALUNO+'=ALUNO'};
 const verificador=criarVerificador({buscar:async()=>new Response(JSON.stringify({keys:[{...jwk,kid:'chave-ficticia-local',alg:'RS256'}]}),{headers:{'cache-control':'max-age=3600'}})}),api=criarApi({env,db:binding,verificador});
 const buscar=async(url,opts)=>{assert.equal(url,API+'sessao');assert.equal(opts.credentials,'omit');assert.equal(opts.body,'{}');if(v.h08)return new Response(JSON.stringify({erro:'OUTRO'}),{status:403});return api.fetch(new Request(url,opts));};
 preparar(f.preparo);const plano=JSON.parse(readFileSync(join(f.preparo,'autenticacao-plano.json'),'utf8'));
 if(v.fonte)writeFileSync(join(f.preparo,'codigo/worker/banco/api.mjs'),'adulterado');if(v.injetado){plano.lote="' OR 1=1 --";save('autenticacao-plano.json',plano);}
 if(v.conta||v.fonte||v.injetado){await assert.rejects(conferirAutenticacao({...f,chamar,buscar}));if(v.fonte||v.injetado)assert.equal(guards,0);assert.equal(apiDBC,0);output.push({caso:nome,ok:true});db.close();rmSync(f.raiz,{recursive:true,force:true});return;}
 const changes=db.prepare('SELECT total_changes() n').get().n;
 const init=await conferirAutenticacao({...f,chamar,buscar});
 if(v.h08){assert.equal(init.preflight_autenticacao_p3,'DIVERGENTE');assert.equal(apiDBC,0);output.push({caso:nome,ok:true});db.close();rmSync(f.raiz,{recursive:true,force:true});return;}
 assert.equal(init.preflight_autenticacao_p3,'OK');assert.equal(apiDBC,0);assert.equal(db.prepare('SELECT total_changes() n').get().n,changes);assert.throws(()=>preparar(f.preparo));
 const jwt=await sign({iss:'https://accounts.google.com',aud:env.GOOGLE_CLIENTES,email:adm.email,email_verified:true,sub:adm.email,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600});
 const forged=alterarAssinatura(jwt),originalParts=jwt.split('.'),changedParts=forged.split('.');assert.deepEqual(changedParts.slice(0,2),originalParts.slice(0,2));const x=Buffer.from(originalParts[2],'base64url'),y=Buffer.from(changedParts[2],'base64url');assert.equal(x.length,y.length);assert.equal([...x].filter((b,i)=>b!==y[i]).length,1);assert.equal((await verificador.verificar(forged,{audiencias:new Set([env.GOOGLE_CLIENTES])})).motivo,'ASSINATURA_INVALIDA');
 const jar={cookie:''},logs=[];let clipboard='';
 function browser(origin,cookies=jar){const elems=[],ids=new Map();let callback;
  const create=tag=>{const e={tag,style:{},textContent:'',value:'',children:[],appendChild(x){e.children.push(x);},setAttribute(){},focus(){},select(){},remove(){ids.delete(e.id);}};elems.push(e);return e;};
  const ctx={location:{origin},document:{createElement:create,getElementById:id=>ids.get(id),body:{appendChild:e=>ids.set(e.id,e)},head:{appendChild(){}}},console:{log:s=>logs.push(s)},navigator:{clipboard:{writeText:async s=>{clipboard=s;}}},AbortSignal,atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),google:{accounts:{id:{initialize:o=>callback=o.callback,renderButton(){}}}},fetch:async(url,opts)=>{const h=new Headers(opts.headers);h.set('origin',origin);if(opts.credentials==='include'&&cookies.cookie)h.set('cookie',cookies.cookie);let r=await api.fetch(new Request(url,{...opts,headers:h}));if(v.assinatura&&url.endsWith('/sessao')&&opts.method==='POST'&&opts.credentials==='omit')r=new Response(JSON.stringify({erro:'TOKEN_MALFORMADO'}),{status:401,headers:{'access-control-allow-origin':origin}});assert.equal(r.headers.get('access-control-allow-origin'),origin);const c=r.headers.get('set-cookie');if(c&&opts.credentials==='include')cookies.cookie=c.split(';')[0];return r;}};
  ctx.window=ctx;vm.createContext(ctx);return {ctx,elems,run:s=>vm.runInContext(s,ctx),login:()=>callback({credential:jwt}),click:async label=>{const e=elems.find(x=>x.textContent===label);assert.ok(e&&!e.disabled,'botao '+label);await e.onclick();},result:()=>JSON.parse(elems.find(e=>e.tag==='textarea').value),confirm:()=>{const e=elems.find(x=>x.type==='checkbox');e.checked=true;e.onchange();}};
 }
 const equipe=browser(EQUIPE);equipe.run(readFileSync(join(f.preparo,'autenticacao-equipe-pronto.js'),'utf8'));const apiAntes=apiDBC;await equipe.login();assert.equal(apiDBC,apiAntes);assert.equal(db.prepare('SELECT total_changes() n').get().n,changes);
 if(v.assinatura){assert.equal(equipe.result().assinatura_login_p3,'INTERROMPIDO');assert.equal(equipe.result().motivo,'RESPOSTA_DIVERGENTE');}
 else{
  assert.equal(equipe.result().h07,'OK');assert.equal(equipe.result().checkpoint_d1,'PENDENTE');
  if(v.mudou){db.prepare('UPDATE ace_identidades SET versao=versao+1 WHERE id=?').run(ident);const c=await conferirAutenticacao({...f,chamar,buscar,modo:'continuar'});assert.equal(c.checkpoint_h07_p3,'DIVERGENTE');assert.ok(!existsSync(join(f.preparo,'autenticacao-continuar-pronto.js')));}
  else{
   const antes=db.prepare('SELECT total_changes() n').get().n;const c=await conferirAutenticacao({...f,chamar,buscar,modo:'continuar'});assert.equal(c.checkpoint_h07_p3,'OK');assert.equal(db.prepare('SELECT total_changes() n').get().n,antes);
   if(v.precoce){const file=JSON.parse(readFileSync(join(f.preparo,'autenticacao-h07-conferencia.json'),'utf8'));await equipe.ctx['__gradip_autenticacao_'+plano.lote].continuar({...file,confirmado_em_ms:0});assert.equal(equipe.result().motivo,'CHECKPOINT_NAO_POSTERIOR_A_PROVA');assert.equal(apiDBC,apiAntes);}
   else{
    await equipe.run(readFileSync(join(f.preparo,'autenticacao-continuar-pronto.js'),'utf8'));assert.equal(equipe.result().provas.find(p=>p.etapa==='login_valido').http,200);assert.equal(equipe.result().provas.find(p=>p.etapa==='cookie_na_equipe').http,202);
    assert.ok(equipe.elems.find(e=>e.textContent==='5. Encerrar sessao e concluir').disabled);
    if(v.semSaida){const r=await conferirAutenticacao({...f,chamar,buscar,modo:'conferir'});assert.equal(r.conferencia_autenticacao_p3,'DIVERGENTE');await equipe.click('Interromper e sair');}
    else{
     await equipe.click('3. Copiar teste do ALUNO');assert.ok(clipboard.includes('PORTAL_DIVERGENTE'));assert.ok(!clipboard.includes(jwt));const aluno=browser(ALUNO,v.outroPerfil?{cookie:''}:jar);await aluno.run(clipboard);
     if(v.outroPerfil){assert.equal(aluno.result().isolamento_portais_p3,'INTERROMPIDO');assert.equal(aluno.result().erro,'SESSAO_AUSENTE');await equipe.click('Interromper e sair');}
     else{assert.equal(aluno.result().h09,'OK');assert.equal(aluno.result().http,403);assert.equal(aluno.result().erro,'PORTAL_DIVERGENTE');equipe.confirm();await equipe.click('5. Encerrar sessao e concluir');assert.equal(equipe.result().assinatura_login_p3,'OK');assert.equal(equipe.result().sessao_encerrada,true);}
     const changesFinal=db.prepare('SELECT total_changes() n').get().n,r=await conferirAutenticacao({...f,chamar,buscar,modo:'conferir'});assert.equal(r.conferencia_autenticacao_p3,'OK');assert.equal(r.novas_identidades,0);assert.equal(r.novas_sessoes,1);assert.equal(r.sessoes_ativas,0);assert.equal(db.prepare('SELECT total_changes() n').get().n,changesFinal);assert.ok(!JSON.stringify(r).includes(adm.email));assert.ok(!JSON.stringify(r).includes(adm.pessoa));
    }
   }
  }
 }
 for(const s of logs){for(const secret of [jwt,forged,adm.email,adm.pessoa,adm.admissao,plano.lote,'SEGREDO_PRIVADO_NAO_PUBLICAR'])assert.ok(!s.includes(secret));}
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);output.push({caso:nome,ok:true,API:'ORIGINAL',verificador:'ORIGINAL_RSA_REAL',SQLite:'REAL_ISOLADO',Google_HTTP_DOM_Wrangler:'SIMULADOS',operacoes_remotas:0});db.close();rmSync(f.raiz,{recursive:true,force:true});
}
for(const [n,v]of [['completo',{}],['h08-resposta-divergente',{h08:true}],['h07-resposta-divergente',{assinatura:true}],['estado-mudou-checkpoint',{mudou:true}],['continuacao-anterior-a-prova',{precoce:true}],['aluno-outro-perfil',{outroPerfil:true}],['fecho-antes-da-saida',{semSaida:true}],['fonte-adulterada',{fonte:true}],['conta-cloudflare-divergente',{conta:true}],['uuid-injetado',{injetado:true}]])await caso(n,v);
output.push({controles:output.length,ok:output.length,falhos:0,produto:SHA,operacoes_remotas:0});writeFileSync(new URL('./controles_autenticacao_p3.jsonl',import.meta.url),output.map(x=>JSON.stringify(x)).join('\n')+'\n');console.log(JSON.stringify(output.at(-1)));
