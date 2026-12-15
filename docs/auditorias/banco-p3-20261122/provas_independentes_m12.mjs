// Provas adicionais do auditor: D1 local real, Google ficticio. Nenhum recurso remoto.
import assert from 'node:assert/strict';
import {appendFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const repo=resolve(process.argv[2]), modelo=resolve(process.argv[3]), ferramentas=resolve(process.argv[4]);
for(const k of Object.keys(process.env))if(k.startsWith('CLOUDFLARE_')||['CF_API_TOKEN','CF_API_KEY','CF_EMAIL'].includes(k))delete process.env[k];
Object.assign(process.env,{WRANGLER_FERRAMENTAS:ferramentas,GRADIP_MODELO:modelo,WRANGLER_SEND_METRICS:'false',WRANGLER_SEND_ERROR_REPORTS:'false',DO_NOT_TRACK:'1',CI:'1',WRANGLER_LOG_PATH:join(import.meta.dirname,'logs-provas'),WRANGLER_REGISTRY_PATH:join(import.meta.dirname,'registry-provas')});
const imp=p=>import(pathToFileURL(join(repo,p)).href);
const {cenarioP3,ENV_GMAIL,entrar,pedir,ORIGEM_EQUIPE}=await imp('tests/banco/apoio/p3.mjs');
const {P,uuid,AGORA,sql,um}=await imp('tests/banco/apoio/cenario.mjs');
const {criarApi}=await imp('worker/banco/api.mjs');
const {criarVerificador}=await imp('worker/banco/google.mjs');
const tst=await imp('tests/banco/apoio/modulo_tst.mjs');
const saida=join(import.meta.dirname,'provas_independentes.jsonl');writeFileSync(saida,'');
const resultados=[];
const op=(c,codigo,cookie,n,dados,api=c.api)=>pedir(api,'POST','/api/operacoes/'+codigo,{cookie,origem:ORIGEM_EQUIPE,corpo:{execucao_id:uuid(n),dados}});
const login=(c,sub,email,api=c.api)=>entrar({...c,api},{sub,email,hd:undefined});
const conta=(c,sub)=>um(c.db,"SELECT * FROM ace_identidades WHERE provedor='GOOGLE' AND sujeito=?1",sub);
const gestor=async c=>{const r=await entrar(c,{sub:'sub-ficticio-3',email:'tres@exemplo.invalid'});assert.equal(r.status,200);return r.enviar;};
const admitir=async(c,cookie,n,email,pessoa=P.OUTRA)=>{const r=await op(c,'ACE.ADMISSAO.CONCEDER',cookie,n,{id:uuid(n+1),email,pessoa_id:pessoa});assert.equal(r.corpo.resposta,'SUCESSO',JSON.stringify(r.corpo));return uuid(n+1);};
function outraApi(c,db){let n=120000;return criarApi({env:c.env,db,extras:[tst.tst,tst.tsx],verificador:criarVerificador({buscar:c.g.buscar,agora:()=>Date.parse(c.relogioW.agora)}),agora:()=>c.relogioW.agora,novoUuid:()=>uuid(++n)});}
function simultanea(c){let chegaram=0,soltar;const todos=new Promise(r=>{soltar=r;});const db=new Proxy(c.db,{get(t,k){if(k==='batch')return async st=>{if(st.length>5){chegaram++;if(chegaram===2)soltar();await todos;}return t.batch(st);};const v=t[k];return typeof v==='function'?v.bind(t):v;}});return outraApi(c,db);}
async function caso(id,fn){let c;try{c=await cenarioP3({env:ENV_GMAIL});const obtido=await fn(c);const x={id,ok:true,obtido};resultados.push(x);appendFileSync(saida,JSON.stringify(x)+'\n');console.log(JSON.stringify(x));}catch(e){const x={id,ok:false,erro:e.message};resultados.push(x);appendFileSync(saida,JSON.stringify(x)+'\n');console.log(JSON.stringify(x));}finally{if(c)await c.fechar();}}
await caso('M12-A01-dois-logins-mesmo-sub',async c=>{
 const g=await gestor(c),id=await admitir(c,g,100001,'auditoria_ficticia_mesmo@gmail.com');
 const a=simultanea(c);
 const r=await Promise.all([login(c,'sub-auditoria-mesmo','auditoria_ficticia_mesmo@gmail.com',a),login(c,'sub-auditoria-mesmo','auditoria_ficticia_mesmo@gmail.com',a)]);
 assert.deepEqual(r.map(x=>x.status),[200,200],JSON.stringify(r.map(x=>x.corpo)));
 const i=await conta(c,'sub-auditoria-mesmo');
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ace_sessoes WHERE identidade_id=?1',i.id)).n,2);
 const adm=await um(c.db,'SELECT identidade_id,versao FROM ace_admissoes WHERE id=?1',id);assert.deepEqual(adm,{identidade_id:i.id,versao:2});
 return {logins:2,identidades:1,sessoes:2,consumos_da_admissao:1};
});
await caso('M12-A02-dois-subs-mesmo-email',async c=>{
 const g=await gestor(c),id=await admitir(c,g,100101,'auditoria_ficticia_disputa@gmail.com');
 const a=simultanea(c);
 const r=await Promise.all([login(c,'sub-auditoria-disputa-1','auditoria_ficticia_disputa@gmail.com',a),login(c,'sub-auditoria-disputa-2','auditoria_ficticia_disputa@gmail.com',a)]);
 assert.deepEqual(r.map(x=>x.status).sort(),[200,403]);assert.equal(r.find(x=>x.status===403).corpo.motivo,'CONTA_NAO_ADMITIDA');
 const n=(await um(c.db,"SELECT count(*) AS n FROM ace_identidades WHERE sujeito LIKE 'sub-auditoria-disputa-%'")).n;assert.equal(n,1);
 assert.equal((await um(c.db,'SELECT versao FROM ace_admissoes WHERE id=?1',id)).versao,2);
 return {controle_sintetico:'Google ficticio apresenta dois sujeitos para o mesmo email',sucessos:1,recusas:1,identidades:n};
});
await caso('M12-A03-rollback-primeiro-login',async c=>{
 const g=await gestor(c),id=await admitir(c,g,100201,'auditoria_ficticia_rollback@gmail.com');
 const antes=(await um(c.db,'SELECT count(*) AS n FROM aud_eventos')).n;
 await c.db.prepare("CREATE TRIGGER auditoria_falha_login BEFORE INSERT ON aud_eventos WHEN NEW.operacao_codigo='ACE.SESSAO.INICIAR' BEGIN SELECT RAISE(ABORT,'FALHA_INDUZIDA_PELO_AUDITOR'); END").run();
 const r=await login(c,'sub-auditoria-rollback','auditoria_ficticia_rollback@gmail.com');assert.equal(r.corpo.resposta,'FALHA');assert.equal(r.cookie,null);
 assert.equal(await conta(c,'sub-auditoria-rollback'),null);assert.deepEqual(await um(c.db,'SELECT identidade_id,consumida_em,versao FROM ace_admissoes WHERE id=?1',id),{identidade_id:null,consumida_em:null,versao:1});
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM aud_eventos')).n,antes);assert.equal((await um(c.db,'SELECT count(*) AS n FROM sis_execucoes_em_curso')).n,0);
 await c.db.prepare('DROP TRIGGER auditoria_falha_login').run();assert.equal((await login(c,'sub-auditoria-rollback','auditoria_ficticia_rollback@gmail.com')).status,200);
 return {falha_induzida:r.corpo.resposta,conta_e_sessao_desfeitas:true,admissao_livre_apos_rollback:true,retomada:'SUCESSO'};
});
await caso('M12-A04-revogar-desbloquear-sem-reviver-cookie',async c=>{
 const g=await gestor(c),id=await admitir(c,g,100301,'auditoria_ficticia_retorno@gmail.com');
 const s=await login(c,'sub-auditoria-retorno','auditoria_ficticia_retorno@gmail.com');assert.equal(s.status,200);const i=await conta(c,'sub-auditoria-retorno');
 const rv=await op(c,'ACE.ADMISSAO.REVOGAR',g,100303,{id,versao:2,motivo:'Revogacao ficticia para prova do auditor.'});assert.equal(rv.corpo.resposta,'SUCESSO');
 assert.equal((await login(c,'sub-auditoria-retorno','auditoria_ficticia_retorno@gmail.com')).corpo.motivo,'CONTA_BLOQUEADA');
 const b=await conta(c,'sub-auditoria-retorno');const ub=await op(c,'ACE.IDENTIDADE.BLOQUEAR',g,100305,{id:i.id,versao:b.versao,bloquear:false});assert.equal(ub.corpo.resposta,'SUCESSO');
 const antiga=await op(c,'TST.PEDIDO.ENVIAR',s.enviar,100307,{id:uuid(100308),chave_envio:'chave-ficticia-auditoria-sessao-antiga',periodo:'20271'});assert.equal(antiga.corpo.motivo,'SESSAO_INVALIDA',JSON.stringify(antiga.corpo));
 const nova=await login(c,'sub-auditoria-retorno','auditoria_ficticia_retorno@gmail.com');assert.equal(nova.status,200);assert.equal((await conta(c,'sub-auditoria-retorno')).id,i.id);
 assert.notEqual((await um(c.db,'SELECT revogada_em FROM ace_admissoes WHERE id=?1',id)).revogada_em,null);
 return {revogacao_bloqueia:true,readmissao:'desbloqueio auditavel da identidade existente',sessao_anterior:antiga.corpo.motivo,novo_login:nova.status};
});
await caso('M12-A05-vinculo-deixa-de-ser-confirmado-antes-da-escrita',async c=>{
 const g=await gestor(c);await admitir(c,g,100401,'auditoria_ficticia_vinculo@gmail.com',P.EQUIPE);
 const s=await login(c,'sub-auditoria-vinculo','auditoria_ficticia_vinculo@gmail.com');assert.equal(s.status,200);const i=await conta(c,'sub-auditoria-vinculo');
 let mudar=true;const db=new Proxy(c.db,{get(t,k){if(k==='batch')return async st=>{if(mudar&&st.length>5){mudar=false;await c.db.prepare("UPDATE ace_identidades SET vinculacao='AUTOMATICA',versao=versao+1 WHERE id=?1").bind(i.id).run();}return t.batch(st);};const v=t[k];return typeof v==='function'?v.bind(t):v;}});
 const a=outraApi(c,db);const antes=await um(c.db,'SELECT nome,versao FROM pes_pessoas WHERE id=?1',P.OUTRA);
 const r=await op(c,'PES.PESSOA.SALVAR',s.enviar,100403,{id:P.OUTRA,versao:antes.versao,nome:'Nome Ficticio que Deve Ser Recusado'},a);
 assert.deepEqual([r.status,r.corpo.motivo],[403,'VINCULO_NAO_CONFIRMADO']);assert.deepEqual(await um(c.db,'SELECT nome,versao FROM pes_pessoas WHERE id=?1',P.OUTRA),antes);
 const e=await um(c.db,'SELECT motivo_codigo FROM aud_eventos WHERE execucao_id=?1',uuid(100403));assert.equal(e.motivo_codigo,'VINCULO_NAO_CONFIRMADO');
 return {mudanca_simulada_na_transacao:'MANUAL para AUTOMATICA',resposta:r.corpo.motivo,negocio_intacto:true,recusa_auditada:true};
});
await caso('M12-A06-gestor-revogado-nao-concede-admissao',async c=>{
 const g=await gestor(c);let mudar=true;
 const db=new Proxy(c.db,{get(t,k){if(k==='batch')return async st=>{if(mudar&&st.length>5){mudar=false;await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em=?1,revogada_por_pessoa_id=?2,motivo_revogacao='Revogacao ficticia entre checagem e escrita.' WHERE pessoa_id=?2 AND modulo_codigo='ace'").bind(AGORA,P.GESTOR).run();}return t.batch(st);};const v=t[k];return typeof v==='function'?v.bind(t):v;}});
 const r=await op(c,'ACE.ADMISSAO.CONCEDER',g,100501,{id:uuid(100502),email:'auditoria_ficticia_nao_admitida@gmail.com',pessoa_id:P.OUTRA},outraApi(c,db));
 assert.deepEqual([r.status,r.corpo.motivo],[403,'ATRIBUICAO_REVOGADA']);assert.equal(await um(c.db,'SELECT id FROM ace_admissoes WHERE id=?1',uuid(100502)),null);
 assert.equal((await um(c.db,'SELECT motivo_codigo FROM aud_eventos WHERE execucao_id=?1',uuid(100501))).motivo_codigo,'ATRIBUICAO_REVOGADA');
 return {resultado:r.corpo.motivo,admissao_criada:false,recusa_auditada:true};
});
const resumo={casos:resultados.length,ok:resultados.filter(x=>x.ok).length,falhos:resultados.filter(x=>!x.ok).map(x=>x.id),somente_local:true};appendFileSync(saida,JSON.stringify({resumo})+'\n');console.log(JSON.stringify({resumo}));if(resumo.falhos.length)process.exitCode=1;
