// API e guardas originais, SQLite em memoria; identidade Google simulada.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {consultasFecho,avaliarFecho,MANIFESTO,F,GUARDA,validarPlano} from './formatos_p3.mjs';
import {createHash} from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync,writeFileSync } from 'node:fs';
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
const contaAdaptador='execucao.ficticia@institucional.invalid';
const api=criarApi({env,verificador:{verificar:async(t)=>({ok:true,email:t==='adaptador'?contaAdaptador:t==='teste'?emailTeste:admin,sujeito:'sujeito-'+t,dominio:t==='adaptador'?'usp.br':null})}});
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
const configuracao=await op('INT.CLIENTE.SALVAR',crypto.randomUUID(),{codigo:'ADAPTADOR_WORKSPACE',conta_execucao:contaAdaptador,ativo:true});assert.equal(configuracao.status,200);
const plano={email:emailTeste,pessoa,admissao,casos:MANIFESTO.map(c=>({caso:c.caso,tamanho_bytes:c.tamanho_bytes,sha256:c.sha256,documento:crypto.randomUUID(),bilhete:crypto.randomUUID(),execucao:crypto.randomUUID()}))};validarPlano(plano);
const ctx={};vm.createContext(ctx);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Nucleo.js'),'utf8'),ctx);
const arquivos=new Map();let chamadas=0;
const g={deBase64:s=>Buffer.from(s,'base64'),sha256:b=>createHash('sha256').update(Buffer.from(b)).digest('hex'),propriedades:{ler:k=>k==='PASTA_RECEBIDOS_ID'?'PASTA_FICTICIA':null},drive:{acharPorPropriedade:(p,k,v)=>[...arquivos.entries()].find(([id,f])=>f.pasta===p&&f.props[k]===v)?.[0]??null,criarArquivo:(p,n,b,props)=>{const id='ARQUIVO_FICTICIO_'+arquivos.size;arquivos.set(id,{pasta:p,nome:n,bytes:Buffer.from(b),props});return id;},bytes:id=>arquivos.get(id).bytes}};
const chamar=async(rota,corpo)=>{chamadas++;const r=await api.fetch(new Request('https://worker.invalid/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer adaptador','x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)}));const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;};
const resultados=[];
for(let i=0;i<MANIFESTO.length;i++){
 const c=MANIFESTO[i],p=plano.casos[i],bytes=Buffer.from(F.gerar(c));assert.equal(bytes.length,c.tamanho_bytes);assert.equal(g.sha256(bytes),c.sha256);
 const pagina=await GUARDA(bytes);assert.equal(pagina.aceito,c.aceito);
 if(c.caso==='EXCESSO_101M'){
  assert.equal(F.validarTamanho(bytes),'ARQUIVO_GRANDE_DEMAIS');
  const conteudo=JSON.stringify({bilhete:'F'.repeat(43),conteudo_base64:bytes.toString('base64')});
  const antes=chamadas;assert.equal(ctx.Nucleo.conferirEnvio({type:'text/plain;charset=utf-8',contents:conteudo},true).erro,'ARQUIVO_GRANDE_DEMAIS');assert.equal(chamadas,antes);
  let trava=0,worker=0;const cod={Nucleo:ctx.Nucleo,PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'ABERTO'})},LockService:{getScriptLock:()=>{trava++;throw Error('TRAVA_NAO_DEVE_SER_TOMADA');}},chamarWorker_:()=>{worker++;throw Error('WORKER_NAO_DEVE_SER_CHAMADO');},ContentService:{MimeType:{JSON:'JSON'},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})}};
  vm.createContext(cod);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Codigo.js'),'utf8'),cod);
  const x=cod.doPost({postData:{type:'text/plain;charset=utf-8',contents:conteudo}});assert.equal(x.erro,'ARQUIVO_GRANDE_DEMAIS');assert.equal(trava,0);assert.equal(worker,0);
  resultados.push({caso:c.caso,ok:true,bytes:bytes.length,recusa_pagina:true,recusa_doPost:true,worker_chamadas:0});continue;
 }
 const e=await pedir('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:p.execucao,dados:{id:p.documento,bilhete_id:p.bilhete,tipo_codigo:'RG',nome_arquivo:F.nome(c,p.documento),formato:c.formato,tamanho_bytes:c.tamanho_bytes,sha256:c.sha256}},teste.cookie,'https://aluno.invalid');
 assert.equal(e.status,200,JSON.stringify(e));assert.equal(e.body.resposta,'SUCESSO',JSON.stringify(e));
 const pedido={bilhete:e.body.devolvido.bilhete,conteudo_base64:bytes.toString('base64')};
 const checagem=ctx.Nucleo.conferirEnvio({type:'text/plain;charset=utf-8',contents:JSON.stringify(pedido)},true);assert.ok(checagem.pedido);
 const antes=chamadas,r=await ctx.Nucleo.receberArquivo(g,chamar,()=>crypto.randomUUID(),checagem.pedido);
 assert.equal(r.ok,c.aceito,JSON.stringify(r));
 if(c.aceito){assert.equal(r.documento_id,p.documento);assert.equal(chamadas-antes,2);}else{assert.equal(r.erro,'FORMATO_NAO_ACEITO');assert.equal(chamadas,antes);}
 resultados.push({caso:c.caso,ok:true,bytes:bytes.length,resultado:c.aceito?'NO_DRIVE':r.erro});
}
assert.equal(arquivos.size,5);assert.equal(chamadas,10);
await pedir('DELETE','/api/sessao',null,teste.cookie,'https://aluno.invalid');await pedir('DELETE','/api/sessao',null,login.cookie);
const antes=db.prepare('SELECT total_changes() n').get().n,sqls=consultasFecho(plano),rows=sqls.flatMap(sql=>db.prepare(sql).all().map(r=>({...r})));
assert.equal(avaliarFecho(rows),'OK',JSON.stringify(rows));
for(const s of sqls)assert.ok(!s.includes('UNION ALL'));
writeFileSync('/tmp/gradip-formatos-sql-limite.json',JSON.stringify(sqls));writeFileSync(new URL('./FIXTURE_FORMATOS_D1_LOCAL.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');assert.equal(db.prepare('SELECT total_changes() n').get().n,antes);
let adulteracoes=0;for(let i=0;i<7;i++)for(const [k,v] of Object.entries(rows[i])){
 const r=structuredClone(rows);r[i][k]=typeof v==='number'?v+1:v===null?99:'ADULTERADO';assert.equal(avaliarFecho(r),'DIVERGENTE',i+':'+k);adulteracoes++;
}
const invalido=structuredClone(plano);invalido.casos[0].documento="' OR 1=1 --";assert.throws(()=>consultasFecho(invalido));
const h=plano.casos[2];db.prepare("UPDATE doc_documentos SET estado='FALHA_TRANSFERENCIA' WHERE id=?").run(h.documento);assert.equal(avaliarFecho(sqls.flatMap(sql=>db.prepare(sql).all())),'OK');
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
console.log(JSON.stringify({ensaio:'H46_E4_ORIGINAIS',ok:true,produto:'5c8376c',api_nucleo_codigo:'ORIGINAIS',SQLite:'REAL_EM_MEMORIA',Google_Drive:'SIMULADO',casos:resultados,arquivos_criados:5,consulta_campos_adulterados_recusados:adulteracoes,consulta_sem_escritas:true,html_apos_limpeza_aceito_no_fecho:true,consultas_separadas:sqls.length,maior_sql_caracteres:Math.max(...sqls.map(s=>s.length)),violacoes_fk:0,operacoes_remotas:0}));db.close();
