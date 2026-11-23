// API e guardas originais, SQLite em memoria; identidade Google simulada.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz=resolve(process.argv[2]),db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
for(const n of readdirSync(join(raiz,'migrations')).sort())db.exec(readFileSync(join(raiz,'migrations',n),'utf8'));
const {criarApi}=await import(pathToFileURL(join(raiz,'worker/banco/api.mjs')).href);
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
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
console.log(JSON.stringify({ensaio:'admissao Gmail H-51 pela API original',ok:true,api:'5c8376c original',sqlite:'real em memoria',Google:'simulado',pessoa:'CRIADA',admissao:'CONCEDIDA',repeticao:'SEM_DUPLICAR',perfis_concedidos_ao_teste:0,login_teste:'MANUAL',operacao_administrativa_pelo_teste:'RECUSADA',sessoes:'ENCERRADAS',operacoes_remotas:0}));db.close();
