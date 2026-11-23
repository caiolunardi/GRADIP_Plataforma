// API e guardas originais, SQLite em memoria; identidade Google simulada.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {consultaFecho,avaliarFecho,ESPERADO} from './consulta_envio_gmail_p3.mjs';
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
assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');
const sha=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
const documento=crypto.randomUUID(),bilheteId=crypto.randomUUID(),execucao=crypto.randomUUID();
const dados={id:documento,bilhete_id:bilheteId,tipo_codigo:'RG',nome_arquivo:'GRADIP - Ensaio Gmail P3 - '+documento.slice(0,8)+'.pdf',formato:'PDF',tamanho_bytes:bytes.length,sha256:sha};
const emitido=await pedir('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:execucao,dados},teste.cookie,'https://aluno.invalid');
assert.equal(emitido.status,200,JSON.stringify(emitido));assert.equal(emitido.body.resposta,'SUCESSO');assert.equal(emitido.body.resultado.estado,'AGUARDANDO_TRANSFERENCIA');
const bilhete=emitido.body.devolvido.bilhete;assert.match(bilhete,/^[A-Za-z0-9_-]{43}$/);
const repetido=await pedir('POST','/api/operacoes/DOC.BILHETE.EMITIR',{execucao_id:execucao,dados},teste.cookie,'https://aluno.invalid');
assert.equal(repetido.body.resposta,'REPETICAO');assert.ok(!repetido.body.devolvido?.bilhete);
const context={};vm.createContext(context);vm.runInContext(readFileSync(join(raiz,'adaptador/apps-script/Nucleo.js'),'utf8'),context);
const nucleo=context.Nucleo,arquivos=new Map();let criacoes=0,leituras=0;
const g={deBase64:s=>Buffer.from(s,'base64'),sha256:async()=>{throw Error('SHA deve ser sincrono');},propriedades:{ler:k=>k==='PASTA_RECEBIDOS_ID'?'PASTA_FICTICIA':null},drive:{
 acharPorPropriedade:(p,k,v)=>[...arquivos.entries()].find(([id,f])=>f.pasta===p&&f.props[k]===v)?.[0]??null,
 criarArquivo:(p,n,b,props)=>{criacoes++;arquivos.set('ARQUIVO_FICTICIO',{pasta:p,nome:n,bytes:Buffer.from(b),props});return 'ARQUIVO_FICTICIO';},
 bytes:id=>{leituras++;return arquivos.get(id).bytes;}
}};
const {createHash}=await import('node:crypto');g.sha256=b=>createHash('sha256').update(Buffer.from(b)).digest('hex');
const chamar=async(rota,corpo)=>{
 const r=await api.fetch(new Request('https://worker.invalid/api/adaptador/'+rota,{method:'POST',headers:{authorization:'Bearer adaptador','x-gradip-cliente':'ADAPTADOR_WORKSPACE','content-type':'application/json'},body:JSON.stringify(corpo)}));
 const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;
};
const pedido={bilhete,conteudo_base64:bytes.toString('base64')};
assert.equal(nucleo.conferirEnvio({type:'text/plain;charset=utf-8',contents:JSON.stringify(pedido)},false).erro,'ENVIO_DESLIGADO');
assert.equal(nucleo.conferirEnvio({type:'text/plain;charset=utf-8',contents:'{}'},true).erro,'PEDIDO_INVALIDO');
const aceito=nucleo.conferirEnvio({type:'text/plain;charset=utf-8',contents:JSON.stringify(pedido)},true);assert.ok(aceito.pedido);
const recebido=await nucleo.receberArquivo(g,chamar,()=>crypto.randomUUID(),aceito.pedido);assert.equal(recebido.ok,true,JSON.stringify(recebido));assert.equal(recebido.documento_id,documento);assert.equal(criacoes,1);assert.equal(leituras,1);
const novamente=await nucleo.receberArquivo(g,chamar,()=>crypto.randomUUID(),pedido);assert.equal(novamente.ok,true);assert.equal(novamente.ja_concluido,true);assert.equal(criacoes,1);assert.equal(leituras,1);
const doc=db.prepare('SELECT pessoa_id,estado,sha256,drive_arquivo_id,tamanho_bytes FROM doc_documentos WHERE id=?').get(documento);
assert.equal(doc.pessoa_id,pessoa);assert.equal(doc.estado,'NO_DRIVE');assert.equal(doc.sha256,sha);assert.equal(doc.tamanho_bytes,bytes.length);assert.equal(doc.drive_arquivo_id,'ARQUIVO_FICTICIO');
const b=db.prepare('SELECT concluido_em,tentativas FROM doc_bilhetes WHERE documento_id=?').get(documento);assert.ok(b.concluido_em);assert.equal(b.tentativas,1);
assert.equal((await pedir('DELETE','/api/sessao',null,teste.cookie,'https://aluno.invalid')).status,200);assert.equal((await pedir('DELETE','/api/sessao',null,login.cookie)).status,200);
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
const planoFecho={pessoa,admissao,documento,bilhete:bilheteId,execucao};
const antesFecho=db.prepare('SELECT total_changes() n').get().n;
const fecho={...db.prepare(consultaFecho(planoFecho)).get()};
assert.equal(avaliarFecho(fecho),'OK',JSON.stringify(fecho));
assert.equal(db.prepare('SELECT total_changes() n').get().n,antesFecho);
for(const [k,v]of Object.entries(ESPERADO))assert.equal(avaliarFecho({...fecho,[k]:v+1}),'DIVERGENTE',k);
assert.equal(avaliarFecho({...fecho,documento_estado:'FALHA_TRANSFERENCIA'}),'DIVERGENTE');
assert.throws(()=>avaliarFecho({...fecho,eventos_apresentacao:'2'}));
assert.throws(()=>consultaFecho({...planoFecho,documento:"' OR 1=1 --"}));
console.log(JSON.stringify({ensaio:'consulta somente leitura do fecho Gmail',ok:true,api_nucleo:'originais',sqlite:'real em memoria',Google_Drive:'SIMULADOS',fecho:'OK',campos_adulterados_recusados:Object.keys(ESPERADO).length,alteracoes_ao_executar_consulta:0,identificadores_privados_no_resultado:false,operacoes_remotas:0}));
console.log(JSON.stringify({ensaio:'envio Gmail pela API e Nucleo originais',ok:true,produto:'5c8376c original',sqlite:'real em memoria',Google_Drive_UrlFetch:'SIMULADOS',pdf_bytes:bytes.length,documento:'NO_DRIVE',conclusao:'REGISTRADA',sha256:'CONFERE_COM_LEITURA_DRIVE_SIMULADA',repeticao:'JA_CONCLUIDO',criacao_de_arquivo:criacoes,tentativas:b.tentativas,reemissao_do_segredo:'RECUSADA',sessoes:'ENCERRADAS',violacoes_fk:0,operacoes_remotas:0}));db.close();
