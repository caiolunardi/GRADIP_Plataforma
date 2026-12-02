// Auditoria independente. As provas REPRODUZ passam ao confirmar o defeito
// na revisão congelada; CONTROLE confirma uma barreira que resistiu.
// Só RSA/JWKS fictícios, D1 local e serviços Google simulados.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cenarioP3,entrar,pedir,adaptador,ligarAdaptador,ORIGEM_ALUNO,ORIGEM_EQUIPE,googleFicticio,claims,CLIENTE_OAUTH} from '../../../../tests/banco/apoio/p3.mjs';
import {uuid,sql,um,P,AGORA} from '../../../../tests/banco/apoio/cenario.mjs';
import {carregarAdaptador,servicosGoogle,simples} from '../../../../tests/banco/apoio/google_apps.mjs';
import realWorker from '../../../../laboratorio/trt-demo/worker.mjs';
import bancoWorker from '../../../../worker/banco/index.mjs';
import {criarVerificador} from '../../../../worker/banco/google.mjs';
const fonte=p=>readFileSync(new URL('../../../../'+p,import.meta.url),'utf8');
const com=fn=>async()=>{const c=await cenarioP3();try{await fn(c);}finally{await c.fechar();}};
let n=910000;const novo=()=>uuid(++n);

test('SEG-001 REPRODUZ: portal real sem scheduled e operador desliga todos os crons',()=>{
 assert.equal(typeof bancoWorker.scheduled,'function');
 assert.equal(typeof realWorker.scheduled,'undefined');
 const s=fonte('laboratorio/pessoas-reais/operacao.mjs');
 assert.match(s,/main:join\(RAIZ,'laboratorio\/trt-demo\/worker\.mjs'\)/);
 assert.match(s,/triggers:\{crons:\[\]\}/);
 for(const op of ['AUD.SELO.GERAR','AUD.ANCORA.CRIAR','INT.RECONCILIACAO.EXECUTAR','DOC.BILHETES.ENCERRAR','AUD.NAVEGACAO.EXPURGAR'])assert.ok(!fonte('laboratorio/trt-demo/worker.mjs').includes("'"+op+"'"));
});

test('SEG-002 REPRODUZ: bilhete inventado toma a trava global e usa credencial institucional',()=>{
 const s=servicosGoogle({props:{ENVIO_DIRETO:'ABERTO',WORKER_URL:'https://worker.exemplo.invalid',CLIENTE:'ADAPTADOR_WORKSPACE'}});
 s.web.responder=()=>({resposta:'CONFLITO',motivo:'BILHETE_INEXISTENTE'});
 const {P:post}=carregarAdaptador(s);
 const arquivosAntes=s.arquivos.size;
 for(let i=0;i<8;i++){
  const r=JSON.parse(post({postData:{type:'text/plain',contents:JSON.stringify({bilhete:'a'.repeat(43),conteudo_base64:Buffer.from('%PDF-1.4\nficticio').toString('base64')})}}).texto);
  assert.equal(r.erro,'BILHETE_INEXISTENTE');
 }
 assert.equal(s.trava.tentativas,8);assert.equal(s.web.tokens,8);assert.equal(s.web.chamadas.length,8);
 assert.ok(s.web.chamadas.every(x=>x.comToken&&x.rota==='bilhetes/usar'));
 assert.equal(s.arquivos.size,arquivosAntes);
 console.log(JSON.stringify({prova:'SEG-002-fachada',requisicoes_sem_conta:8,travas:s.trava.tentativas,chamadas_autenticadas:s.web.chamadas.length,arquivos:0}));
});

test('SEG-002 REPRODUZ: cada bilhete inexistente encaminhado cria evento na trilha D1',com(async c=>{
 await ligarAdaptador(c.db);
 const antes=(await um(c.db,'SELECT count(*) n FROM aud_eventos')).n;
 for(let i=0;i<8;i++){
  const r=await adaptador(c,'bilhetes/usar',{execucao_id:novo(),bilhete:'a'.repeat(43)});
  assert.equal(r.corpo.motivo,'BILHETE_INEXISTENTE');
 }
 const delta=(await um(c.db,'SELECT count(*) n FROM aud_eventos')).n-antes;
 assert.equal(delta,8);
 console.log(JSON.stringify({prova:'SEG-002-D1',bilhetes_inexistentes:8,eventos_persistidos:delta}));
}));

test('SEG-003 REPRODUZ: execucao_id inválido grava texto livre literal no evento',com(async c=>{
 const login=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 assert.equal(login.status,200);
 const segredoFicticio='TOKEN-FICTICIO-NAO-E-CREDENCIAL-'+ 'N4'.repeat(1000);
 const r=await pedir(c.api,'POST','/api/operacoes/PES.PESSOA.BUSCAR',{cookie:login.enviar,corpo:{execucao_id:segredoFicticio,dados:{termo:'ficticia'}}});
 assert.equal(r.corpo.motivo,'UUID_INVALIDO');
 const e=await um(c.db,"SELECT detalhe_json FROM aud_eventos WHERE motivo_codigo='UUID_INVALIDO' ORDER BY seq DESC LIMIT 1");
 assert.equal(JSON.parse(e.detalhe_json).execucao_pedida,segredoFicticio);
 console.log(JSON.stringify({prova:'SEG-003',bytes_de_texto_livre_persistidos:segredoFicticio.length}));
}));

test('SEG-004 REPRODUZ: cache JWKS não limita renovação quando a busca falha',async()=>{
 const g=await googleFicticio();let chamadas=0;
 const v=criarVerificador({agora:()=>Date.parse(AGORA),buscar:async()=>{chamadas++;throw Error('indisponibilidade ficticia');}});
 const token=await g.token(claims(AGORA));
 for(let i=0;i<5;i++)assert.equal((await v.verificar(token,{audiencias:new Set([CLIENTE_OAUTH])})).motivo,'CHAVES_INDISPONIVEIS');
 assert.equal(chamadas,5);
 console.log(JSON.stringify({prova:'SEG-004',mesmo_instante:true,requisicoes:5,buscas_jwks:chamadas}));
});

test('SEG-004 REPRODUZ: cinco logins concorrentes em cache frio fazem cinco buscas',async()=>{
 const g=await googleFicticio();let chamadas=0,liberar;
 const porta=new Promise(r=>liberar=r);
 const v=criarVerificador({agora:()=>Date.parse(AGORA),buscar:async url=>{chamadas++;await porta;return g.buscar(url);}});
 const token=await g.token(claims(AGORA));
 const execs=Array.from({length:5},()=>v.verificar(token,{audiencias:new Set([CLIENTE_OAUTH])}));
 await new Promise(r=>setImmediate(r));liberar();
 assert.ok((await Promise.all(execs)).every(x=>x.ok));assert.equal(chamadas,5);
});

test('SEG-005 REPRODUZ: cliente do adaptador errado recebe sucesso quando a fila está vazia',com(async c=>{
 await ligarAdaptador(c.db);
 const r=await adaptador(c,'reservar',{execucao_id:novo()},{email:'intruso@exemplo.invalid'});
 assert.equal(r.status,200);assert.deepEqual(r.corpo,{resposta:'SUCESSO',tarefas:[]});
}));

test('SEG-006 REPRODUZ: resposta estática real não acrescenta CSP ou nosniff',async()=>{
 const r=await realWorker.fetch(new Request('https://portal.exemplo.invalid/'),{PORTAL_REAL:'1',ASSETS:{fetch:async()=>new Response('<!doctype html><title>Ficticio</title>',{headers:{'content-type':'text/html'}})}});
 assert.equal(r.headers.get('content-security-policy'),null);
 assert.equal(r.headers.get('x-content-type-options'),null);
 assert.equal(r.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
});

// O simulador original devolve todas as pastas e não aplica pageSize. Aqui
// só esse limite e a seleção de nextPageToken são acrescentados ao serviço
// simulado. O núcleo e a fachada do produto continuam sendo os originais.
for(const ambigua of [true,false])test(`SEG-007 REPRODUZ: segunda página ${ambigua?'esconde ambiguidade':'esconde pasta existente'}`,()=>{
 const s=servicosGoogle();
 const raiz='raiz-ficticia',numero='1234567';
 const incluir=(id,nome)=>s.arquivos.set(id,{id,nome,pasta:true,pai:raiz,lixeira:false,appProperties:{}});
 if(ambigua)incluir('legado-ficticio-1','Pessoa ficticia '+numero);
 for(let i=0;i<(ambigua?9:10);i++)incluir('parcial-ficticia-'+i,'Outra ficticia 9'+numero+String(i));
 incluir('legado-ficticio-2','Pessoa ficticia copia '+numero);
 const listar=s.servicos.Drive.Files.list;let consultas=0;
 s.servicos.Drive.Files.list=opts=>{
  const todos=listar(opts).files;const inicio=Number(opts.pageToken||0),fim=inicio+(opts.pageSize||100);
  const r={files:todos.slice(inicio,fim)};
  if(fim<todos.length&&(!opts.fields||opts.fields.includes('nextPageToken')))r.nextPageToken=String(fim);
  if(opts.q.includes('name contains'))consultas++;
  return r;
 };
 const {N,g}=carregarAdaptador(s),bytes=Buffer.from('%PDF-1.4\nficticio');
 const doc={documento_id:novo(),transferencia_id:novo(),formato:'PDF',tamanho_bytes:bytes.length,sha256:g.sha256([...bytes]),nome_arquivo:'anexo-ficticio.pdf',destino:{pessoa_id:novo(),pasta_superior_drive_id:raiz,numero_usp:numero,pasta_nome:'Pessoa ficticia '+numero}};
 let conclusao;
 const r=N.receberArquivo(g,(rota,corpo)=>{
  if(rota==='bilhetes/usar')return {resposta:'SUCESSO',resultado:doc};
  assert.equal(rota,'bilhetes/concluir');conclusao=corpo;return {resposta:'SUCESSO'};
 },novo,{bilhete:'a'.repeat(43),conteudo_base64:bytes.toString('base64')});
 assert.equal(r.ok,true);assert.equal(consultas,1);
 if(ambigua){assert.equal(conclusao.drive_pasta_id,'legado-ficticio-1');assert.equal(s.conta.criados,1);}
 else {assert.notEqual(conclusao.drive_pasta_id,'legado-ficticio-2');assert.equal(s.conta.criados,2);}
 console.log(JSON.stringify({prova:'SEG-007',ambiguidade:ambigua,paginas_consultadas:consultas,pasta_criada:!ambigua,transferencia_aceita:r.ok}));
});

test('CONTROLE: origem adversária, falta do cabeçalho e cookie de outro portal são recusados',com(async c=>{
 const login=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 for(const opts of [{origem:'https://intruso.invalid'},{semCsrf:true},{origem:ORIGEM_ALUNO}]){
  const r=await pedir(c.api,'POST','/api/operacoes/PES.PESSOA.BUSCAR',{cookie:login.enviar,corpo:{execucao_id:novo(),dados:{termo:'ficticia'}},...opts});
  assert.equal(r.status,403);assert.equal(r.corpo.resultado,undefined);
 }
}));

test('CONTROLE: conta bloqueada depois do login não consulta uma ficha',com(async c=>{
 const login=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 await c.db.prepare("UPDATE ace_identidades SET bloqueada_em=?1,bloqueio_motivo='Bloqueio ficticio da auditoria' WHERE sujeito='sub-ficticio-2'").bind(AGORA).run();
 const r=await pedir(c.api,'POST','/api/operacoes/PES.PESSOA.ABRIR',{cookie:login.enviar,corpo:{execucao_id:novo(),dados:{id:P.ALUNO}}});
 assert.equal(r.status,403);assert.equal(r.corpo.resultado,undefined);
}));

test('CONTROLE: aluno não usa operação administrativa nem credencial do portal como adaptador',com(async c=>{
 const login=await entrar(c,{sub:'sub-ficticio-1',email:'um@exemplo.invalid'},{origem:ORIGEM_ALUNO});
 const r=await pedir(c.api,'POST','/api/operacoes/PES.PESSOA.ABRIR',{origem:ORIGEM_ALUNO,cookie:login.enviar,corpo:{execucao_id:novo(),dados:{id:P.EQUIPE}}});
 assert.equal(r.status,403);assert.equal(r.corpo.resultado,undefined);
 const a=await adaptador(c,'reservar',{execucao_id:novo()},{aud:CLIENTE_OAUTH});assert.equal(a.status,401);
}));
