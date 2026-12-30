// Etapa 1B: critérios de aceite do cronograma que pedem uma prova de ponta a
// ponta, com as operações reais em sequência (P-01, P-05, C-08, G-12, G-19, G-21,
// G-22, G-25, S-16, S-21, S-22). Os demais estão nos outros arquivos ate_*, e
// a lista completa em docs/chamados/etapa-1b/MATRIZ_DE_ACEITE.md. Tudo sintético.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ok,recusa,PESSOA,SETOR,em,sql,um,AGORA} from './apoio/ate_filas.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR',C='CONTADORA',F='FINANCEIRO',M='MESTRE';
const minha=async(c,quem,situacao='FAZER')=>ok(await c.op('ATE.FILA.MINHA',quem,{situacao}));
const tem=(r,id)=>r.pedidos.some(p=>p.id===id);
const anexo=(c,tipo)=>({id:c.novo(),tipo_codigo:tipo,formato:'PDF',tamanho_bytes:100,sha256:'e'.repeat(64)});
const chefiaDe=(c,quem)=>um(c.db,"SELECT id,versao FROM ate_chefias WHERE pessoa_id=?1 AND papel='TITULAR' AND encerrada_em IS NULL",PESSOA[quem]).catch(()=>um(c.db,"SELECT id,versao FROM ate_chefias WHERE pessoa_id=?1 AND papel='TITULAR'",PESSOA[quem]));
const encerrar=async(c,quem)=>{const {id,versao}=await chefiaDe(c,quem);return c.op('ATE.CHEFIA.GRAVAR',M,{acao:'ENCERRAR',id,versao});};

test('P-01: pedido a pedido, em todas as páginas, cada gerenciador mostra à chefia o mesmo que a soma das filas do setor',async t=>{
 const c=await cenario1B(t);await c.comBusp();ok(await c.regras({pessoa:PESSOA[T]},{'gerenciador-trancamento':2,'gerenciador-trancamento-parcial':2,'gerenciador-exclusao':2,'gerenciador-habilitacoes':2,'gerenciador-intercambio':2,diplomas:2,'gerenciador-busp':2,pessoas:2}));
 const muitos=await c.semearTrt(63),outros=[];
 for(const s of ['TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','DIP','BUSP'])for(let i=0;i<4;i++)outros.push([s,await c.semear(s)]);
 for(const e of ['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO'])outros.push(['BUSP',await c.semear('BUSP',{estado:e})]);
 for(const s of ['TRT','TRP','EXC','HAB','MIX_INC','DIP'])await c.semear(s,{estado:'CONCLUIDO'});
 // Uma parte com cada pessoa, outra sem responsável.
 ok(await c.op('ATE.LOTE.MOVER',T,{itens:muitos.slice(0,40).map(id=>({origem:'SOL',id,servico:'TRT',versao:0})),pessoa_id:PESSOA[A]}));
 for(const [i,[servico,p]] of outros.entries())if(i%4)ok(await c.atribuir(p.id,[A,B,T][i%4-1],T,{servico,origem:servico==='DIP'?'DIP':'SOL'}));
 const filas={};
 for(const quem of [null,A,B,T])for(let pagina=0,total=1;pagina*30<total;pagina++){const r=ok(await c.op('ATE.FILA.CONSULTAR',T,{setor:SETOR.GRAD,pessoa_id:quem&&PESSOA[quem],situacao:'ABERTOS',pagina}));total=r.total;for(const p of r.pedidos)(filas[p.servico]??=[]).push(p.id);}
 const nele=async(op,listas,campo='pedidos')=>{const ids=[];for(const d of listas)for(let pagina=0;;pagina++){const r=ok(await c.op(op,T,{...d,...(pagina?{pagina}:{})}));ids.push(...r[campo].map(p=>p.id));if(r[campo].length<50)break;}return ids.sort();};
 const aberto={estado:'PENDENTE'},busp=['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO','PENDENTE_EMISSAO'].map(lista=>({lista}));
 const gerenciador={TRT:await nele('TRT.PEDIDOS.LISTAR',[aberto]),TRP:await nele('TRP.PEDIDOS.LISTAR',[aberto]),EXC:await nele('EXC.PEDIDOS.LISTAR',[aberto]),HAB:await nele('HAB.PEDIDOS.LISTAR',[aberto]),MIX_INC:await nele('MIX.PEDIDOS.LISTAR',[{aba:'INCLUSAO'}]),MIX_EXC:await nele('MIX.PEDIDOS.LISTAR',[{aba:'EXCLUSAO'}]),COL:await nele('COL.PEDIDOS.LISTAR',[{estado:'RECEBIDO'}]),DIP:await nele('DIP.PROCESSOS.LISTAR',['DADOS_PESSOAIS'].map(etapa=>({etapa})),'processos'),BUSP:await nele('BUSP.PEDIDOS.LISTAR',busp)};
 for(const s of Object.keys(gerenciador))assert.deepEqual((filas[s]??[]).sort(),gerenciador[s],s);
 assert.deepEqual([Object.keys(filas).sort(),gerenciador.TRT.length,gerenciador.BUSP.length],[Object.keys(gerenciador).sort(),63,6]);
});

test('P-05: a 2ª via do BUSP vai à Contabilidade e volta para a mesma pessoa, sem ninguém transferir',async t=>{
 const c=await cenario1B(t);await c.comBusp();const id=await c.busp();
 ok(await c.atribuir(id,A,T,{servico:'BUSP'}));ok(await c.atribuir(id,F,C,{servico:'BUSP.FINANCEIRO'}));
 assert.deepEqual([tem(await minha(c,A),id),tem(await minha(c,A,'ESPERA'),id),tem(await minha(c,F),id)],[false,true,true],'com a Contabilidade: na Graduação só espera');
 ok(await c.op('BUSP.FINANCEIRO.CONFIRMAR',F,{id,versao:await c.versao(id),recibo:anexo(c,'BUSP_RECIBO'),recolhimento:anexo(c,'BUSP_RECOLHIMENTO')}));
 assert.deepEqual([tem(await minha(c,A),id),tem(await minha(c,A,'ESPERA'),id),tem(await minha(c,F),id),tem(await minha(c,F,'CONCLUIDO'),id)],[true,false,false,true]);
 assert.equal((await c.item(id,'BUSP')).pessoa,PESSOA[A]);assert.deepEqual((await c.movimentos(id,'BUSP')).map(m=>m.tipo_codigo),['ENTRADA','ATRIBUICAO']);
 // Cada lado conta a própria etapa, com o próprio setor.
 assert.deepEqual((await c.conclusoes(id,'BUSP.FINANCEIRO')).map(x=>[x.unidade_id,x.responsavel_pessoa_id]),[[SETOR.CONT,PESSOA[F]]]);assert.deepEqual(await c.conclusoes(id,'BUSP'),[]);
});

test('C-08: servidor desligado com oito pedidos: os oito voltam a "Sem responsável", com registro',async t=>{
 const c=await cenario1B(t),ids=await c.semearTrt(8);ok(await c.op('ATE.LOTE.MOVER',T,{itens:ids.map(id=>({origem:'SOL',id,servico:'TRT',versao:0})),pessoa_id:PESSOA[A]}));
 const antes=ok(await c.op('ATE.PAINEL.CONSULTAR',T,{}));assert.equal(antes.pessoas.find(p=>p.id===PESSOA[A]).pendencias.fazer,8);
 // Sem vínculo no setor. A mesma hora já conta como sem responsável; a rotina do dia registra.
 await c.db.prepare('UPDATE pes_vinculos SET encerrado_em=?1 WHERE pessoa_id=?2').bind(AGORA,PESSOA[A]).run().catch(()=>c.db.prepare('DELETE FROM pes_vinculos WHERE pessoa_id=?1').bind(PESSOA[A]).run());
 const logo=ok(await c.op('ATE.PAINEL.CONSULTAR',T,{}));assert.equal(logo.sem_responsavel.fazer,8);assert.equal(logo.pessoas.some(p=>p.id===PESSOA[A]),false);
 const {devolverSemAcesso}=await import('../../worker/banco/rotinas.mjs');await devolverSemAcesso({...c.servico,agora:()=>AGORA,novoUuid:c.novo},c.db);
 for(const id of ids){assert.equal((await c.item(id)).pessoa,null);const m=(await c.movimentos(id)).at(-1);assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.autoridade],['PERDA_DE_ACESSO',PESSOA[A],'SISTEMA']);}
});

test('G-12 e S-16: chefia de outro setor não move, não lê e não conta; quem não atende o BUSP não vê sinal dele',async t=>{
 const c=await cenario1B(t);await c.comBusp();const [p,b]=[await c.semear('TRT'),await c.semear('BUSP')];ok(await c.atribuir(p.id,A));
 assert.deepEqual(recusa(await c.transferir(p.id,B,C)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);assert.deepEqual(recusa(await c.atribuir(b.id,F,C,{servico:'BUSP'})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 for(const [op,d] of [['ATE.ITEM.DEVOLVER',{origem:'SOL',id:p.id,servico:'TRT',versao:1}],['ATE.ITEM.HISTORICO',{origem:'SOL',id:p.id,servico:'TRT'}]])assert.deepEqual(recusa(await c.op(op,C,d)),['NEGADO','PEDIDO_NAO_ENCONTRADO'],op);
 const deC=JSON.stringify([ok(await c.op('ATE.PAINEL.CONSULTAR',C,{})),await minha(c,C)]);for(const x of [p.id,b.id,p.nome,b.nome,b.usp,'"servico":"BUSP"','"codigo":"BUSP"'])assert.ok(!deC.includes(x),x);
 // Servidor da Graduação sem o menu do BUSP: nem pedido, nem total, nem filtro.
 ok(await c.regras({pessoa:PESSOA[B]},{'gerenciador-trancamento':2,'gerenciador-busp':0}));
 for(const s of ['FAZER','ESPERA','CONCLUIDO','CONSULTA'])assert.ok(!JSON.stringify(await minha(c,B,s)).includes('BUSP'),s);assert.equal(ok(await c.op('ATE.FILA.MINHA',B,{situacao:'FAZER',termo:b.nome})).total,0);
 assert.equal((await c.op('BUSP.PEDIDOS.LISTAR',B,{lista:'PENDENTE_EMISSAO'})).resposta,'NEGADO');
});

test('G-19: encerrar a chefia enquanto ela redistribui de verdade: vale o que gravou primeiro, com todos os pedidos ou nenhum',async t=>{
 const c=await cenario1B(t),ids=await c.semearTrt(100),itens=ids.map(id=>({origem:'SOL',id,servico:'TRT',versao:0}));
 const estado=async()=>[(await um(c.db,'SELECT count(*) AS n FROM ate_itens WHERE responsavel_pessoa_id=?1',PESSOA[A])).n,(await um(c.db,'SELECT count(*) AS n FROM ate_movimentos')).n];
 // A chefia acaba entre a conferência e a gravação: nada entra.
 const x=await c.preparar('ATE.LOTE.MOVER',T,{itens,pessoa_id:PESSOA[A]});assert.ok(x.plano,JSON.stringify(x));ok(await encerrar(c,T));
 assert.notEqual((await c.servico.executar(x.plano)).resposta,'SUCESSO');assert.deepEqual(await estado(),[0,0]);
 // As duas ao mesmo tempo, várias vezes.
 let venceu=0;for(let i=0;i<6;i++){
  ok((await c.chefia(T)).r);await c.db.batch([c.db.prepare('DELETE FROM ate_movimentos'),c.db.prepare('DELETE FROM ate_lotes'),c.db.prepare('DELETE FROM ate_itens')]).catch(()=>{});
  const base=await estado(),vs=await Promise.all(ids.map(async id=>(await c.item(id))?.versao??0)),com=(await c.item(ids[0]))?.pessoa,para=com===PESSOA[A]?B:A;
  const dados={itens:itens.map((v,k)=>({...v,versao:vs[k]})),pessoa_id:PESSOA[para]},fim=encerrar(c,T);if(i%2)await new Promise(r=>setTimeout(r,i*4));const [r,e]=await Promise.all([c.op('ATE.LOTE.MOVER',T,dados),fim]);ok(e);
  const donos=await sql(c.db,'SELECT responsavel_pessoa_id AS p,count(*) AS n FROM ate_itens GROUP BY 1'),depois=await estado();
  if(r.resposta==='SUCESSO'){venceu++;assert.deepEqual(donos,[{p:PESSOA[para],n:100}]);assert.equal(depois[1]-base[1],100);}
  else{assert.ok(donos.length<=1,JSON.stringify(donos));assert.equal(depois[1],base[1],'nenhuma linha');}
 }
 t.diagnostic(`a redistribuição gravou primeiro em ${venceu} de 6 disputas`);
});

test('G-21: setor sem chefia em exercício: o mestre é avisado, vê o painel e distribui; nenhum pedido se perde',async t=>{
 const c=await cenario1B(t);assert.deepEqual((await minha(c,M)).sem_chefia,[]);ok(await encerrar(c,T));
 assert.deepEqual((await minha(c,M)).sem_chefia,['GRADIP']);assert.deepEqual((await minha(c,A)).sem_chefia,[],'só a administração recebe o aviso');
 const novo=await c.trt();const p=ok(await c.op('ATE.PAINEL.CONSULTAR',M,{setor:SETOR.GRAD}));assert.equal(p.sem_responsavel.fazer,1);
 assert.deepEqual(recusa(await c.atribuir(novo,A,T)),['NEGADO','PEDIDO_NAO_ENCONTRADO'],'quem deixou o cargo não distribui');ok(await c.atribuir(novo,A,M));assert.equal((await c.item(novo)).pessoa,PESSOA[A]);assert.equal((await c.movimentos(novo)).at(-1).autoridade,'MESTRE');
 // Fila aberta a todo o setor não depende de chefia para andar.
 ok(await encerrar(c,C));assert.deepEqual((await minha(c,M)).sem_chefia,['CTBF','GRADIP']);ok((await c.chefia()).r);assert.deepEqual((await minha(c,M)).sem_chefia,['CTBF']);
});

test('G-22: o mestre abre pedido que não está com ele, e o acesso fica registrado',async t=>{
 const c=await cenario1B(t),p=await c.semear('TRT');ok(await c.atribuir(p.id,A));const exec=c.novo();assert.equal(ok(await c.op('TRT.PEDIDO.ABRIR',M,{id:p.id},exec)).id,p.id);
 const e=await c.evento(exec);assert.equal(e.ator_pessoa_id,PESSOA[M]);assert.deepEqual(e.detalhe.alcance,[{servico:'TRT',setor:SETOR.GRAD,cargo:null,autoridade:'MESTRE'}]);
});

test('G-25: transferir, devolver, redistribuir em lote, cobrir afastamento e mudar de setor: o pedido não muda, e cada passo é uma linha',async t=>{
 const c=await cenario1B(t),id=await c.trt();ok(await c.op('TRT.ALUNO.AVISAR',M,{id,versao:1,modelo:'LIVRE',texto:'Aviso fictício ao aluno.',reenviar:false}));
 const ver=async()=>JSON.stringify([await sql(c.db,'SELECT * FROM sol_solicitacoes'),await sql(c.db,'SELECT * FROM trt_pedidos'),await sql(c.db,'SELECT * FROM sol_eventos'),await sql(c.db,'SELECT * FROM sol_notificacoes'),await sql(c.db,'SELECT * FROM int_mensagens'),await sql(c.db,'SELECT * FROM doc_solicitacao_documentos')]),antes=await ver();
 const passo=async(tipo,f)=>{const n=(await c.movimentos(id)).length;ok(await f(),tipo);const m=await c.movimentos(id);assert.deepEqual([m.length,m.at(-1).tipo_codigo],[n+1,tipo]);};
 const v=async()=>(await c.item(id)).versao;
 await passo('ATRIBUICAO',()=>c.atribuir(id,A));await passo('TRANSFERENCIA',()=>c.transferir(id,B,A));await passo('DEVOLUCAO',async()=>c.op('ATE.ITEM.DEVOLVER',B,{origem:'SOL',id,servico:'TRT',versao:await v()}));
 await passo('ATRIBUICAO',async()=>c.op('ATE.LOTE.MOVER',T,{itens:[{origem:'SOL',id,servico:'TRT',versao:await v()}],pessoa_id:PESSOA[A]}));
 await passo('REDISTRIBUICAO',()=>c.op('ATE.AFASTAMENTO.GRAVAR',T,{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[A],inicio:null,fim:em(10),cobertura_pessoa_id:PESSOA[B],levar_fila:1}));
 ok((await c.chefia('DOCENTE',SETOR.SEC)).r);ok(await c.regras({setor:SETOR.SEC},{'gerenciador-trancamento':2}));await passo('MUDANCA_DE_SETOR',()=>c.op('ATE.SERVICO.SETOR',M,{servico:'TRT',unidade_id:SETOR.SEC,id:c.novo(),versao:0}));
 assert.equal(await ver(),antes);
});

test('S-21: o arquivo só abre com a pessoa, o pedido e o arquivo certos',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 for(const [s,op] of [['DIP','DIP.DOCUMENTO.ABRIR'],['COL','COL.DOCUMENTO.ABRIR'],['BUSP','BUSP.DOCUMENTO.ABRIR'],['SOL.IDENTIFICACAO','SOL.IDENTIFICACAO.ANEXO_ABRIR']]){
  const [meu,dele]=[await c.semear(s),await c.semear(s)],[da,db]=[await c.arquivo(meu),await c.arquivo(dele)];ok(await c.atribuir(meu.id,A,T,{servico:s,origem:meu.origem}));ok(await c.atribuir(dele.id,B,T,{servico:s,origem:dele.origem}));
  const abrir=(quem,id,documento_id)=>c.op(op,quem,{id,documento_id});
  ok(await abrir(A,meu.id,da),op);
  for(const [quem,id,d,porque] of [[A,dele.id,db,'pedido do colega'],[A,meu.id,db,'arquivo de outro pedido'],[A,dele.id,da,'o próprio arquivo pelo pedido do colega'],[B,meu.id,da,'colega'],[A,meu.id,c.novo(),'arquivo que não existe'],['SETOR',meu.id,da,'conta do setor']]){const r=await abrir(quem,id,d);assert.notEqual(r.resposta,'SUCESSO',op+': '+porque);assert.equal(r.devolvido?.leitura,undefined);}
 }
});

test('S-22: nenhuma resposta ao aluno traz nome, e-mail ou identificador de quem atende, antes e depois de mudar de mãos',async t=>{
 const c=await cenario1B(t);await c.comBusp();ok(await c.destino('TRT','PESSOA',A));const id=await c.trt(),b=await c.busp();
 ok(await c.transferir(id,B,A,{recado:'Recado interno fictício.'}));ok(await c.atribuir(b,A,T,{servico:'BUSP'}));ok(await c.op('TRT.PEDIDO.CONCLUIR',B,{id,versao:1,avisar:true}));
 const equipe=(await sql(c.db,'SELECT p.id,p.nome,e.endereco FROM pes_pessoas p LEFT JOIN pes_emails e ON e.pessoa_id=p.id WHERE p.id IN (SELECT value FROM json_each(?1))',JSON.stringify(Object.values(PESSOA)))).flatMap(x=>[x.id,x.nome,x.endereco]).filter(Boolean);assert.ok(equipe.length>20);
 const leituras=[['TRT.FORMULARIO.CONSULTAR',{}],['TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:0,estado:''}],['BUSP.FORMULARIO.CONSULTAR',{}],['EXC.FORMULARIO.CONSULTAR',{}],['TRP.FORMULARIO.CONSULTAR',{}],['HAB.FORMULARIO.CONSULTAR',{}],['COL.FORMULARIO.ABRIR',{}],['MIX.FORMULARIO.CONSULTAR',{}],['DOC.DOCUMENTOS.CONSULTAR',{}]];
 let lidas=0,viu='';for(const [op,d] of leituras){const r=await c.aluno(op,d);if(r.resposta==='SUCESSO')lidas++;const x=JSON.stringify(r);viu+=x;for(const y of [...equipe,'Recado interno','exemplo.invalid/equipe'])assert.ok(!x.includes(y),op+' traz '+y);}
 assert.ok(lidas>=5,`${lidas} leituras responderam`);assert.ok(viu.includes(id)&&viu.includes(b),'os pedidos dela estavam nas respostas');
 // O e-mail da conclusão também não diz quem atendeu.
 const m=await sql(c.db,'SELECT assunto,corpo_texto FROM int_mensagens');assert.ok(m.length>0);for(const y of equipe)assert.ok(!JSON.stringify(m).includes(y),y);
});
