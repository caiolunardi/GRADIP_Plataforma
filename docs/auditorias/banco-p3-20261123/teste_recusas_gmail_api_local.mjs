// API e guardas originais, SQLite em memoria; identidade Google simulada.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {consultaFecho,avaliarFecho,ESPERADO} from './consulta_recusas_gmail_p3.mjs';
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
const bytes=readFileSync(resolve(process.argv[3]??'/tmp/gradip-envio-ficticio.pdf'));
assert.equal(bytes.length,709);const {createHash}=await import('node:crypto');const hash=b=>createHash('sha256').update(Buffer.from(b)).digest('hex');
assert.equal(hash(bytes),'068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118');
const ctx={};vm.createContext(ctx);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Nucleo.js'),'utf8'),ctx);const nucleo=ctx.Nucleo;
let criacoes=0,chamadasWorker=0;
const g={deBase64:s=>Buffer.from(s,'base64'),sha256:hash,propriedades:{ler:k=>k==='PASTA_RECEBIDOS_ID'?'PASTA_FICTICIA':null},drive:{acharPorPropriedade:()=>null,criarArquivo:()=>{criacoes++;throw Error('NAO_DEVE_CRIAR');},bytes:()=>{throw Error('NAO_DEVE_LER');}}};
const chamar=async(rota,corpo)=>{
 chamadasWorker++;const r=await api.fetch(new Request('https://worker.invalid/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer adaptador','x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)}));return await r.json();
};
const conteudo_base64=bytes.toString('base64');
const desconhecido=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
const h53=await nucleo.receberArquivo(g,chamar,()=>crypto.randomUUID(),{bilhete:desconhecido,conteudo_base64});
assert.equal(h53.ok,false);assert.equal(h53.erro,'BILHETE_INEXISTENTE');assert.equal(criacoes,0);assert.equal(db.prepare('SELECT count(*) n FROM doc_documentos').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM doc_bilhetes').get().n,0);
const documento=crypto.randomUUID(),bilheteId=crypto.randomUUID(),execucao=crypto.randomUUID();
const emitido=await pedir('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:execucao,dados:{id:documento,bilhete_id:bilheteId,tipo_codigo:'RG',nome_arquivo:'GRADIP - Ensaio Recusa Gmail P3 - '+documento.slice(0,8)+'.pdf',formato:'PDF',tamanho_bytes:bytes.length,sha256:hash(bytes)}},teste.cookie,'https://aluno.invalid');
assert.equal(emitido.status,200);assert.equal(emitido.body.resposta,'SUCESSO');const bilhete=emitido.body.devolvido.bilhete;
const alterado=Buffer.from(bytes);alterado[alterado.length-1]^=1;
const h55=await nucleo.receberArquivo(g,chamar,()=>crypto.randomUUID(),{bilhete,conteudo_base64:alterado.toString('base64')});
assert.equal(h55.ok,false);assert.equal(h55.erro,'CONTEUDO_DIVERGENTE');assert.equal(h55.documento_id,documento);assert.equal(criacoes,0);
const doc=db.prepare('SELECT estado,drive_arquivo_id,transferido_em FROM doc_documentos WHERE id=?').get(documento);assert.equal(doc.estado,'FALHA_TRANSFERENCIA');assert.equal(doc.drive_arquivo_id,null);assert.equal(doc.transferido_em,null);
const b=db.prepare('SELECT tentativas,concluido_em FROM doc_bilhetes WHERE id=?').get(bilheteId);assert.equal(b.tentativas,1);assert.ok(b.concluido_em);
const chamadasAntesFecho=chamadasWorker;let trava=0,token=0;
// Codigo.js original: doPost com envio desligado retorna antes de trava,
// fachada, token e Worker, inclusive com bilhete e arquivo bem formados.
const ambiente={Nucleo:nucleo,PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='ENVIO_DIRETO'?null:undefined})},LockService:{getScriptLock:()=>{trava++;throw Error('NAO_DEVE_TRAVAR');}},ScriptApp:{getIdentityToken:()=>{token++;throw Error('NAO_DEVE_LER_TOKEN');}},UrlFetchApp:{fetch:()=>{chamadasWorker++;throw Error('NAO_DEVE_CHAMAR_WORKER');}},ContentService:{MimeType:{JSON:'application/json'},createTextOutput:texto=>({texto,setMimeType(){return this;}})}};
vm.createContext(ambiente);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Codigo.js'),'utf8'),ambiente);
const fechado=JSON.parse(ambiente.doPost({postData:{type:'text/plain;charset=utf-8',contents:JSON.stringify({bilhete,conteudo_base64})}}).texto);
assert.equal(fechado.ok,false);assert.equal(fechado.erro,'ENVIO_DESLIGADO');assert.equal(trava,0);assert.equal(token,0);assert.equal(chamadasWorker,chamadasAntesFecho);assert.equal(criacoes,0);
assert.equal((await pedir('DELETE','/api/sessao',null,teste.cookie,'https://aluno.invalid')).status,200);assert.equal((await pedir('DELETE','/api/sessao',null,login.cookie)).status,200);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
const plano={pessoa,admissao,documento,bilhete:bilheteId,execucao};
const antesLeitura=db.prepare('SELECT total_changes() n').get().n;
const fecho={...db.prepare(consultaFecho(plano)).get()};assert.equal(avaliarFecho(fecho),'OK',JSON.stringify(fecho));assert.equal(db.prepare('SELECT total_changes() n').get().n,antesLeitura);
for(const [k,v]of Object.entries(ESPERADO))assert.equal(avaliarFecho({...fecho,[k]:v+1}),'DIVERGENTE',k);
assert.equal(avaliarFecho({...fecho,documento_estado:'NO_DRIVE'}),'DIVERGENTE');assert.throws(()=>avaliarFecho({...fecho,tentativas:'1'}));assert.throws(()=>consultaFecho({...plano,documento:"' OR 1=1 --"}));
console.log(JSON.stringify({ensaio:'fecho de recusas Gmail com API Nucleo Codigo originais',ok:true,produto:'5c8376c original',sqlite:'REAL_EM_MEMORIA',Google_Drive:'SIMULADOS',h53:'BILHETE_INEXISTENTE_SEM_DOCUMENTO',h55:'CONTEUDO_DIVERGENTE',documento:'FALHA_TRANSFERENCIA',bilhete:'CONCLUIDO',tentativas:1,arquivos_criados:criacoes,desligado_com_corpo_completo:'ENVIO_DESLIGADO',chamadas_worker_no_desligado:0,token_lido_no_desligado:false,sessoes:'ENCERRADAS',violacoes_fk:0,fecho:'OK',campos_adulterados_recusados:Object.keys(ESPERADO).length,alteracoes_por_select:0,operacoes_remotas:0}));db.close();
