// Etapa 1B, parte 2: transferir, devolver, desfazer e mover em lote (TRA-R01 a
// R10, ATE-R04 a R08, DIS-R06; critérios AT-09, AT-10 e AT-12).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ok,recusa,SETOR,PESSOA,em,sql,um,uuid,AGORA} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const semMarcas=async c=>{assert.equal((await um(c.db,'SELECT count(*) AS n FROM sis_execucoes_em_curso')).n,0);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_alcances_em_curso')).n,0);};
const v=async(c,id,servico='TRT')=>(await c.item(id,servico))?.versao??0;
const transferir=async(c,id,para,quem,{servico='TRT',versao,exec=c.novo(),recado}={})=>c.op('ATE.ITEM.TRANSFERIR',quem,{origem:'SOL',id,servico,versao:versao??await v(c,id,servico),pessoa_id:PESSOA[para]??para,...(recado===undefined?{}:{recado})},exec);
const devolver=async(c,id,quem,{servico='TRT',versao,exec=c.novo(),recado}={})=>c.op('ATE.ITEM.DEVOLVER',quem,{origem:'SOL',id,servico,versao:versao??await v(c,id,servico),...(recado===undefined?{}:{recado})},exec);
const lote=async(c,ids,para,quem=T,{exec=c.novo(),versoes,extra={}}={})=>c.op('ATE.LOTE.MOVER',quem,{itens:await Promise.all(ids.map(async(id,i)=>({origem:'SOL',id,servico:'TRT',versao:versoes?.[i]??await v(c,id)}))),pessoa_id:para===null?null:PESSOA[para]??para,...extra},exec);
const tudo=c=>Promise.all(['ate_itens','ate_movimentos','ate_lotes'].map(x=>sql(c.db,`SELECT * FROM ${x} ORDER BY rowid`)));

test('transferir e devolver: quem está com o pedido passa adiante com recado; quem saiu não alcança mais; o pedido não muda',async t=>{
 const c=await cenario1B(t);const [id]=await c.semearTrt(1);ok(await c.atribuir(id,A));
 const pedido=()=>sql(c.db,'SELECT * FROM sol_solicitacoes'),antes=await pedido();
 // Colega que não está com o pedido, e pedido inventado: a mesma resposta.
 assert.deepEqual(recusa(await transferir(c,id,'SUBST',B)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await transferir(c,uuid(777),'SUBST',B)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await devolver(c,id,B)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await transferir(c,id,A,A)),['CONFLITO','MESMO_RESPONSAVEL']);
 assert.deepEqual(recusa(await transferir(c,id,'CONTADORA',A)),['CONFLITO','PESSOA_SEM_ACESSO']);
 assert.deepEqual(recusa(await transferir(c,id,B,A,{versao:0})),['CONFLITO','VERSAO_SUPERADA']);
 const exec=c.novo(),r=await transferir(c,id,B,A,{exec,recado:'Falta conferir o RG.'});assert.deepEqual(ok(r),{id,versao:2});
 const m=(await c.movimentos(id)).at(-1);
 assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.para_pessoa_id,m.unidade_origem_id,m.unidade_destino_id,m.autor_pessoa_id,m.cargo,m.autoridade,m.recado],['TRANSFERENCIA',PESSOA[A],PESSOA[B],SETOR.GRAD,SETOR.GRAD,PESSOA[A],null,'RESPONSAVEL','Falta conferir o RG.']);
 // Saiu da fila: não abre nem muda mais (ESC-R06). A mesma execução repetida,
 // com a rede que caiu, ainda devolve o resultado da primeira vez.
 assert.deepEqual(recusa(await c.op('ATE.ITEM.HISTORICO',A,{origem:'SOL',id,servico:'TRT'})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await transferir(c,id,A,A)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 const estado=await tudo(c),rep=await transferir(c,id,B,A,{exec,versao:1,recado:'Falta conferir o RG.'});
 assert.deepEqual([rep.resposta,rep.resultado],['REPETICAO',{id,versao:2}]);assert.deepEqual(await tudo(c),estado);
 assert.equal((await transferir(c,id,'SUBST',A,{exec,versao:1})).motivo,'CONTEUDO_DIVERGENTE');
 // Quem recebeu vê o recado; devolve à chefia.
 assert.equal(ok(await c.op('ATE.ITEM.HISTORICO',B,{origem:'SOL',id,servico:'TRT'})).movimentos[0].recado,'Falta conferir o RG.');
 ok(await devolver(c,id,B,{recado:'Não sei a quem compete.'}));
 assert.deepEqual([(await c.item(id)).pessoa,(await c.movimentos(id)).at(-1).tipo_codigo],[null,'DEVOLUCAO']);
 assert.deepEqual(recusa(await c.op('ATE.ITEM.HISTORICO',B,{origem:'SOL',id,servico:'TRT'})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await transferir(c,id,B,T)),['CONFLITO','PEDIDO_SEM_RESPONSAVEL']);
 assert.deepEqual(recusa(await devolver(c,id,T)),['CONFLITO','PEDIDO_SEM_RESPONSAVEL']);
 // A chefia tira do servidor sem falar com ele: redistribuição, com o cargo.
 ok(await c.atribuir(id,A));ok(await transferir(c,id,B,T));
 const red=(await c.movimentos(id)).at(-1);assert.deepEqual([red.tipo_codigo,red.cargo,red.autoridade],['REDISTRIBUICAO','TITULAR','CHEFIA']);
 ok(await transferir(c,id,T,T));assert.equal((await c.movimentos(id)).at(-1).tipo_codigo,'FICOU_COM_CHEFIA');
 // TRA-R01 e ATE-R05: protocolo, situação, datas e versão do pedido iguais.
 assert.deepEqual(await pedido(),antes);
 // Pedido concluído também troca de mãos, mas não volta a "Sem responsável".
 const [feito]=await c.semearTrt(1);ok(await c.atribuir(feito,A));await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CONCLUIDO',encerrado_em=?2 WHERE id=?1").bind(feito,AGORA).run();
 assert.deepEqual(recusa(await devolver(c,feito,A)),['CONFLITO','PEDIDO_CONCLUIDO']);ok(await transferir(c,feito,B,A));
 await semMarcas(c);
});

test('desfazer: volta a quem estava, só para quem fez, no tempo e se ninguém mexeu; vale para o lote inteiro',async t=>{
 const c=await cenario1B(t);const ids=await c.semearTrt(4);ok(await c.atribuir(ids[0],A));
 const desfazer=(quem,feita,exec=c.novo())=>c.op('ATE.ITEM.DESFAZER',quem,{execucao:feita},exec);
 const feita=c.novo();ok(await transferir(c,ids[0],B,A,{exec:feita}));
 assert.deepEqual(recusa(await desfazer(B,feita)),['NEGADO','PEDIDO_NAO_ENCONTRADO'],'quem recebeu não desfaz');
 assert.deepEqual(recusa(await desfazer(A,uuid(779))),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 const exec=c.novo();assert.deepEqual(ok(await desfazer(A,feita,exec)),{pedidos:1});
 const m=(await c.movimentos(ids[0])).at(-1);assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.para_pessoa_id,m.autoridade,m.versao],['DESFAZIMENTO',PESSOA[B],PESSOA[A],'RESPONSAVEL',3]);
 assert.equal(m.desfaz_id,(await c.movimentos(ids[0])).at(-2).id);
 assert.deepEqual([(await desfazer(A,feita,exec)).resposta,(await desfazer(A,feita,exec)).resultado],['REPETICAO',{pedidos:1}]);
 assert.deepEqual(recusa(await desfazer(A,feita)),['CONFLITO','VERSAO_SUPERADA'],'desfazer não se faz duas vezes');
 assert.deepEqual(recusa(await desfazer(A,exec)),['CONFLITO','PEDIDO_NAO_ENCONTRADO'],'desfazer o desfazer não existe');
 // Passados trinta segundos, só quem recebeu ou a chefia devolvem.
 const tarde=c.novo();ok(await transferir(c,ids[0],B,A,{exec:tarde}));await relogio(c.db,'2027-03-01T12:00:31.000Z');
 assert.deepEqual(recusa(await desfazer(A,tarde)),['CONFLITO','TEMPO_ESGOTADO']);await relogio(c.db,'2027-03-01T12:00:29.000Z');
 // Alguém mexeu antes: nada volta.
 ok(await transferir(c,ids[0],'SUBST',B));assert.deepEqual(recusa(await desfazer(A,tarde)),['CONFLITO','VERSAO_SUPERADA']);
 // O lote volta inteiro, ou nada volta.
 const l1=c.novo();ok(await lote(c,ids.slice(1),B,T,{exec:l1}));assert.deepEqual(ok(await desfazer(T,l1)),{pedidos:3});
 for(const id of ids.slice(1))assert.deepEqual([(await c.item(id)).pessoa,(await c.movimentos(id)).map(x=>x.tipo_codigo)],[null,['ANTERIOR_ATRIBUIDO','DESFAZIMENTO']]);
 const l2=c.novo();ok(await lote(c,ids.slice(1),B,T,{exec:l2}));assert.equal((await c.movimentos(ids[1])).at(-1).tipo_codigo,'ANTERIOR_ATRIBUIDO','continua sendo pedido anterior');
 ok(await transferir(c,ids[2],A,B));const antes=await tudo(c);
 assert.deepEqual(recusa(await desfazer(T,l2)),['CONFLITO','VERSAO_SUPERADA']);assert.deepEqual(await tudo(c),antes);
 // A cobertura do desfazer respeita o acesso de agora: quem o perdeu não recebe de volta.
 const x=c.novo();ok(await transferir(c,ids[1],'SUBST',B,{exec:x}));ok(await c.regras({pessoa:PESSOA[B]},{'gerenciador-trancamento':0}));
 assert.deepEqual(recusa(await desfazer(B,x)),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 await semMarcas(c);
});

test('lote da chefia: até cem, um setor, tudo ou nada, uma linha por pedido; cabe no limite do D1',async t=>{
 const c=await cenario1B(t);const ids=await c.semearTrt(101);
 for(const quem of [A,'CONTADORA'])assert.deepEqual(recusa(await lote(c,ids.slice(0,2),B,quem)),['NEGADO','EXIGE_CHEFIA'],quem);
 assert.equal((await lote(c,ids,B)).motivo,'LOTE_GRANDE_DEMAIS');
 assert.equal((await lote(c,[ids[0],ids[0]],B)).motivo,'CAMPO_INVALIDO');assert.equal((await lote(c,[],B)).motivo,'CAMPO_INVALIDO');
 assert.deepEqual(recusa(await lote(c,[ids[0],uuid(777)],B)),['CONFLITO','PEDIDO_NAO_ENCONTRADO']);
 const exec=c.novo();assert.deepEqual(ok(await lote(c,ids.slice(0,100),A,T,{exec,extra:{recado:'Fila da semana.'}})),{lote:exec,pedidos:100});
 const l=await um(c.db,'SELECT * FROM ate_lotes');assert.deepEqual([l.quantidade,l.finalidade,l.unidade_id,l.autor_pessoa_id],[100,'MOVER',SETOR.GRAD,PESSOA[T]]);
 const linhas=await sql(c.db,'SELECT DISTINCT tipo_codigo,para_pessoa_id,cargo,autoridade,recado,lote_id,versao FROM ate_movimentos');
 assert.deepEqual(linhas,[{tipo_codigo:'ANTERIOR_ATRIBUIDO',para_pessoa_id:PESSOA[A],cargo:'TITULAR',autoridade:'CHEFIA',recado:'Fila da semana.',lote_id:exec,versao:1}]);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_movimentos')).n,100);assert.equal((await c.evento(exec)).detalhe.pedidos,100);
 const rep=await lote(c,ids.slice(0,100),A,T,{exec,versoes:Array(100).fill(0),extra:{recado:'Fila da semana.'}});assert.deepEqual([rep.resposta,rep.resultado],['REPETICAO',{lote:exec,pedidos:100}]);
 // Um só pedido que mudou, foi concluído ou já está com a pessoa segura o lote inteiro.
 ok(await transferir(c,ids[5],B,A));const antes=await tudo(c),dez=ids.slice(0,10);
 assert.deepEqual(recusa(await lote(c,dez,'SUBST',T,{versoes:Array(10).fill(1)})),['CONFLITO','VERSAO_SUPERADA']);
 assert.deepEqual(recusa(await lote(c,dez,B)),['CONFLITO','MESMO_RESPONSAVEL']);
 await c.db.prepare("UPDATE sol_solicitacoes SET estado_codigo='CONCLUIDO',encerrado_em=?2 WHERE id=?1").bind(ids[7],AGORA).run();
 assert.deepEqual(recusa(await lote(c,dez,'SUBST')),['CONFLITO','PEDIDO_CONCLUIDO']);
 assert.deepEqual(recusa(await lote(c,dez.slice(0,3),'CONTADORA')),['CONFLITO','PESSOA_SEM_ACESSO']);
 assert.deepEqual(await tudo(c),antes,'nenhuma recusa grava metade');
 // Sem pessoa: volta tudo a "Sem responsável".
 ok(await lote(c,dez.slice(0,3),null));for(const id of dez.slice(0,3))assert.equal((await c.item(id)).pessoa,null);
 // Pedidos de dois setores não andam juntos.
 const b=await c.busp();
 const dois=await c.op('ATE.LOTE.MOVER','MESTRE',{itens:[{origem:'SOL',id:ids[50],servico:'TRT',versao:1},{origem:'SOL',id:b,servico:'BUSP.FINANCEIRO',versao:await v(c,b,'BUSP.FINANCEIRO')}],pessoa_id:PESSOA[B]});
 assert.deepEqual(recusa(dois),['CONFLITO','SETORES_DIFERENTES']);
 await semMarcas(c);
});

test('concorrência: a chefia redistribui enquanto a pessoa transfere ou devolve; só uma vale e ninguém fica com metade',async t=>{
 const c=await cenario1B(t);
 for(let i=0;i<5;i++){
  const ids=await c.semearTrt(3);ok(await lote(c,ids,A));
  const r=await Promise.all([lote(c,ids,'SUBST',T,{versoes:[1,1,1]}),i%2?transferir(c,ids[1],B,A,{versao:1}):devolver(c,ids[1],A,{versao:1})]);
  // Quem chega depois recebe conflito, ou deixa de alcançar o pedido.
  assert.equal(r.filter(x=>x.resposta==='SUCESSO').length,1,JSON.stringify(r.map(x=>[x.resposta,x.motivo])));
  const perdeu=r.find(x=>x.resposta!=='SUCESSO');assert.ok(['VERSAO_SUPERADA','PEDIDO_NAO_ENCONTRADO'].includes(perdeu.motivo),perdeu.motivo);
  const com=await Promise.all(ids.map(async id=>(await c.item(id)).pessoa)),mv=await Promise.all(ids.map(async id=>(await c.movimentos(id)).length));
  if(r[0].resposta==='SUCESSO')assert.deepEqual([com,mv],[Array(3).fill(PESSOA.SUBST),[2,2,2]]);
  else assert.deepEqual([com,mv],[[PESSOA[A],i%2?PESSOA[B]:null,PESSOA[A]],[1,2,1]]);
 }
 await semMarcas(c);
});

test('para quem passar: só quem atende o serviço no setor, com ausência e cobertura; a quantidade só para a chefia',async t=>{
 const c=await cenario1B(t);const ids=await c.semearTrt(3);ok(await lote(c,ids,A));
 ok(await c.regras({pessoa:PESSOA.SUBST},{'gerenciador-trancamento':1}));
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR',T,{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:SETOR.GRAD,pessoa_id:PESSOA[B],inicio:null,fim:em(10),cobertura_pessoa_id:PESSOA[A]}));
 const listar=(quem,servicos=['TRT'])=>c.op('ATE.DESTINO.LISTAR',quem,{servicos});
 const da=ok(await listar(T));assert.equal(da.setor,'GRADIP');
 assert.deepEqual(da.pessoas.map(p=>[p.nome,p.eu,p.ausente_ate,p.cobre,p.para_fazer]),[['Ana Fictícia',1,null,null,0],['Carla Fictícia',0,null,null,3],['Davi Fictício',0,em(10),'Carla Fictícia',0],['Pessoa Mestre Fictícia',0,null,null,0]]);
 assert.deepEqual(ok(await listar(A)).pessoas.map(p=>p.para_fazer),[null,null,null,null],'o servidor não recebe contagem de colega (ESC-R05)');
 // A regra pessoal só abre o que diz: SUBST lê TRT e não edita mais nada.
 assert.deepEqual(ok(await listar(T,['TRT','EXC'])).pessoas.map(p=>p.id).includes(PESSOA.SUBST),false);
 assert.deepEqual(recusa(await listar('CONTADORA')),['CONFLITO','EXIGE_CHEFIA']);assert.deepEqual(recusa(await listar('SUBST')),['CONFLITO','EXIGE_CHEFIA'],'só leitura não distribui');
 assert.deepEqual(recusa(await listar('MESTRE',['TRT','BUSP.FINANCEIRO'])),['CONFLITO','SETORES_DIFERENTES']);
 for(const servicos of [[],['TRT','TRT'],['trt; --'],'TRT'])assert.equal((await c.op('ATE.DESTINO.LISTAR',T,{servicos})).motivo,'CAMPO_INVALIDO');
});
