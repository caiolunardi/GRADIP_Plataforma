import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fixture} from './testes_aplicar_0046.mjs';
import {consultaVinculo,avaliar,conferirAdmissao} from './conferir_admissao_vinculo_p3.mjs';
const raiz=resolve(process.argv[2]);const f=fixture('admissao-vinculo',14,raiz),db=f.db;const controles=[];
const {criarApi}=await import(pathToFileURL(join(raiz,'worker/banco/api.mjs')).href);
const registrar=(caso)=>{const r={caso,ok:true};controles.push(r);console.log(JSON.stringify(r));};
const binding={prepare(sql){let valores=[];return {bind(...v){valores=v;return this;},all(){const st=db.prepare(sql);const args=Object.fromEntries(valores.map((v,i)=>['?'+(i+1),v]));const results=valores.length?st.all(args):st.all();return {success:true,results,meta:{changes:db.prepare('SELECT changes() n').get().n}};}};},batch(sts){db.exec('BEGIN');try{const r=sts.map(st=>st.all());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
const {gerar}=await import(pathToFileURL(join(raiz,'docs/banco/homologacao/p3_admissao_inicial.mjs')).href);
const admin='administrador.ficticio@gmail.com',emailTeste='usuario.ficticio@gmail.com';
db.exec(gerar({email:admin,nome:'Administrador Ficticio',saida:'/tmp/gradip-admissao-gmail-ficticia.sql',raiz}).texto);
const env={BANCO:binding,AMBIENTE:'homologacao',MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol',IMPRESSAO_CHAVE:'chave-ficticia-comprida-para-teste',GOOGLE_CLIENTES:'login-ficticio',ADAPTADOR_AUDIENCIAS:'adaptador-ficticio',CONTAS_GMAIL:'ADMITIDAS',DOMINIOS_PERMITIDOS:'usp.br',ORIGENS:'https://equipe.invalid=EQUIPE,https://aluno.invalid=ALUNO'};
const api=criarApi({env,verificador:{verificar:async(t)=>({ok:true,email:t==='teste'?emailTeste:admin,sujeito:t==='teste'?'sub-teste':'sub-admin',dominio:null})}});
const pedir=async(method,path,body,cookie,origem='https://equipe.invalid')=>{
 const r=await api.fetch(new Request('https://worker.invalid'+path,{method,headers:{origin:origem,'x-gradip-requisicao':'1','content-type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})}));return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
};
const login=await pedir('POST','/api/sessao',{credencial:'admin'});assert.equal(login.status,200,JSON.stringify(login));
const pessoa=crypto.randomUUID(),admissao=crypto.randomUUID(),execPessoa=crypto.randomUUID(),execAdmissao=crypto.randomUUID();
const op=(cod,exec,dados,cookie=login.cookie)=>pedir('POST','/api/operacoes/'+cod,{execucao_id:exec,dados},cookie);
const dadosPessoa={id:pessoa,nome:'Pessoa Ficticia do Envio por Gmail'},dadosAdmissao={id:admissao,email:emailTeste,pessoa_id:pessoa};
const p=await op('PES.PESSOA.SALVAR',execPessoa,dadosPessoa);assert.equal(p.status,200);assert.equal(p.body.resultado.id,pessoa);
const a=await op('ACE.ADMISSAO.CONCEDER',execAdmissao,dadosAdmissao);assert.equal(a.status,200);assert.equal(a.body.resultado.pessoa_id,pessoa);assert.equal(a.body.resultado.identidade_id,null);
const p2=await op('PES.PESSOA.SALVAR',execPessoa,dadosPessoa),a2=await op('ACE.ADMISSAO.CONCEDER',execAdmissao,dadosAdmissao);assert.equal(p2.body.resposta,'REPETICAO');assert.equal(a2.body.resposta,'REPETICAO');
assert.equal(db.prepare('SELECT count(*) n FROM ace_atribuicoes WHERE pessoa_id=?').get(pessoa).n,0);
const teste=await pedir('POST','/api/sessao',{credencial:'teste'},null,'https://aluno.invalid');assert.equal(teste.status,200);assert.equal(teste.body.vinculacao,'MANUAL');
const proibido=await pedir('POST','/api/operacoes/INT.CLIENTE.SALVAR',{execucao_id:crypto.randomUUID(),dados:{codigo:'ADAPTADOR_WORKSPACE',conta_execucao:'execucao@institucional.invalid',ativo:true}},teste.cookie,'https://aluno.invalid');assert.equal(proibido.status,403);assert.equal(proibido.body.motivo,'PERFIL_SEM_OPERACAO');
assert.equal((await pedir('DELETE','/api/sessao',null,teste.cookie,'https://aluno.invalid')).status,200);assert.equal((await pedir('DELETE','/api/sessao',null,login.cookie)).status,200);

const plano={email:emailTeste,pessoa,admissao,exec_pessoa:execPessoa,exec_admissao:execAdmissao};
writeFileSync(join(f.preparo,'envio-gmail-plano.json'),JSON.stringify(plano));
const sql=consultaVinculo(plano);assert.ok(sql.startsWith('SELECT'));assert.ok(Buffer.byteLength(sql)<18000);
const changes=()=>db.prepare('SELECT total_changes() n').get().n;
let before=changes();let row={...db.prepare(sql).get()};assert.equal(changes(),before);assert.equal(avaliar(row).resultado,'OK',JSON.stringify(row));registrar('API-original-admissao-primeiro-login-SQL-real');
// Repeticoes de login reais posteriores nao substituem nem invalidam o primeiro.
const deNovo=await pedir('POST','/api/sessao',{credencial:'teste'},null,'https://aluno.invalid');assert.equal(deNovo.status,200);
await pedir('DELETE','/api/sessao',null,deNovo.cookie,'https://aluno.invalid');
assert.equal(avaliar({...db.prepare(sql).get()}).resultado,'OK');registrar('logins-posteriores-preservam-historico');
// Adulteracoes sao locais, dentro de savepoint; nunca executadas remotamente.
const casos=[
 ['email-na-trilha',"DROP TRIGGER aud_alteracoes_so_expurgo; UPDATE aud_alteracoes SET valor_novo='usuario.ficticio@gmail.com',valor_omitido=0 WHERE tabela='ace_admissoes' AND campo='email' AND registro_id='"+admissao+"'"],
 ['sem-vinculo-auditado',"DROP TRIGGER aud_alteracoes_sem_exclusao; DELETE FROM aud_alteracoes WHERE tabela='ace_admissoes' AND campo='identidade_id' AND registro_id='"+admissao+"'"],
 ['vinculo-no-evento-errado',"DROP TRIGGER aud_alteracoes_so_expurgo; UPDATE aud_alteracoes SET evento_seq=(SELECT seq FROM aud_eventos WHERE execucao_id='"+execAdmissao+"') WHERE tabela='ace_admissoes' AND campo='identidade_id' AND registro_id='"+admissao+"'"],
 ['hd-preenchido',"UPDATE ace_identidades SET dominio_hospedado='usp.br' WHERE email_login='usuario.ficticio@gmail.com'"],
 ['vinculo-automatico',"UPDATE ace_identidades SET vinculacao='AUTOMATICA' WHERE email_login='usuario.ficticio@gmail.com'"],
 ['consumo-fora-do-primeiro-login',"UPDATE ace_admissoes SET consumida_em='2026-01-01T00:00:00.000Z' WHERE id='"+admissao+"'"],
 ['concessao-apos-login',"UPDATE ace_admissoes SET admitida_em='2099-01-01T00:00:00.000Z' WHERE id='"+admissao+"'"],
 ['nome-nao-ficticio',"UPDATE pes_pessoas SET nome_normalizado='outra pessoa' WHERE id='"+pessoa+"'"],
 ['admissao-reutilizada',"UPDATE ace_admissoes SET versao=3 WHERE id='"+admissao+"'"],
];
for(const [nome,mutation]of casos){db.exec('SAVEPOINT adulteracao');db.exec(mutation);assert.equal(avaliar({...db.prepare(sql).get()}).resultado,'DIVERGENTE',nome);db.exec('ROLLBACK TO adulteracao; RELEASE adulteracao');registrar(nome);}
assert.throws(()=>consultaVinculo({...plano,exec_admissao:"x' OR 1=1 --"}));registrar('uuid-com-injecao-recusado');
assert.throws(()=>avaliar({...row,email:emailTeste}));assert.throws(()=>avaliar({...row,dominio_hospedado_null:'1'}));registrar('envelope-nao-vaza-campos-ou-tipos-extras');
const envelope=x=>({status:0,stdout:JSON.stringify(x),stderr:''});let mode='normal',calls=0,fechos=0;
const chamar=(_bin,args,opts)=>{
 calls++;assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE,'gradip-institucional');
 assert.ok(!args.some(x=>['deploy','secret','apply','export','time-travel','--file'].includes(x)));
 if(args[1]==='whoami')return envelope({accounts:[{id:mode==='conta'?'2'.repeat(32):f.conta}]});
 if(args[2]==='list')return envelope([{name:'gradip-homologacao',uuid:f.id}]);
 if(args[2]==='info')return envelope({name:'gradip-homologacao',uuid:f.id});
 assert.equal(args[2],'execute');const s=args[args.indexOf('--command')+1];assert.ok(s.startsWith('SELECT')||s==='PRAGMA foreign_key_check');
 let rows;
 if(s.includes(' AS retrato')){
  const catalogo=db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name<>'d1_migrations' ORDER BY type,name").all();
  if(mode==='catalogo')catalogo.pop();
  rows=[{retrato:JSON.stringify({catalogo,d1_migrations:db.prepare('SELECT id,name FROM d1_migrations ORDER BY id').all(),registro:db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all()})}];
 }else if(s==='PRAGMA foreign_key_check')rows=mode==='fk'?[{table:'ficticia'}]:[];
 else {rows=db.prepare(s).all();if(s===sql){fechos++;if(mode==='transporte')return {status:1,stdout:'',stderr:'PRIVADO_NAO_EXIBIR'};if(mode==='extra')rows[0].email=emailTeste;}}
 if(mode==='mudou'&&s.includes(' AS tem_0042'))writeFileSync(join(f.preparo,'envio-gmail-plano.json'),'{}');
 return envelope([{success:true,results:rows}]);
};
const rodar=()=>conferirAdmissao({...f,chamar});
before=changes();const r=await rodar();assert.equal(r.conferencia_admissao_vinculo_p3,'OK');assert.equal(changes(),before);
for(const value of [emailTeste,pessoa,admissao,execPessoa,execAdmissao,'sub-teste','__Host-gradip_sessao'])assert.ok(!JSON.stringify(r).includes(value));
registrar('runner-preflight-catalogo-14migrations-FK-e-leitura-sem-PII');
writeFileSync(join(f.preparo,'segredos-worker.json'),'ILEGIVEL_COMO_JSON_NAO_ABRIR');assert.equal((await rodar()).conferencia_admissao_vinculo_p3,'OK');registrar('nao-le-segredos-worker');
for(const m of ['conta','catalogo','fk','transporte','extra','mudou']){mode=m;const antes=fechos;await assert.rejects(rodar);if(['conta','catalogo','fk','mudou'].includes(m))assert.equal(fechos,antes);writeFileSync(join(f.preparo,'envio-gmail-plano.json'),JSON.stringify(plano));registrar('runner-recusa-'+m);}
mode='normal';const fonte=join(f.preparo,'codigo/worker/banco/modulos/ace.mjs'),original=readFileSync(fonte);writeFileSync(fonte,'alterado');let n=calls;await assert.rejects(rodar);assert.equal(calls,n);writeFileSync(fonte,original);registrar('fonte-adulterada-antes-de-chamada');
mkdirSync(join(f.preparo,'.git'));n=calls;await assert.rejects(rodar);assert.equal(calls,n);rmSync(join(f.preparo,'.git'),{recursive:true});registrar('preparo-dentro-git-recusado');
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
const resumo={controles:controles.length,ok:controles.length,falhos:0,API:'ORIGINAL_5c8376c',SQLite:'REAL_ISOLADO',Google:'SIMULADO',Wrangler:'SIMULADO',operacoes_remotas:0};controles.push(resumo);console.log(JSON.stringify(resumo));writeFileSync(new URL('./controles_admissao_vinculo_p3.jsonl',import.meta.url),controles.map(x=>JSON.stringify(x)).join('\n')+'\n');db.close();rmSync(f.raiz,{recursive:true,force:true});
