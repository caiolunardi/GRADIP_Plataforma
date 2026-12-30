// Etapa 1B, parte 3: "Ver como" (pedido do responsável em 29/12/2026). Só o
// mestre, só leitura, nos pedidos, no painel e nas filas. Tudo sintético.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,PESSOA,SETOR,sql,um} from './apoio/ate_filas.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR',M='MESTRE';
const ids=r=>r.pedidos.map(p=>p.id).sort(),de=(...ps)=>ps.map(p=>p.id).sort();
const vendo=(c,quem)=>(op,dados={},conta=M,servico=c.servico1b??c.servico)=>servico.alterar(op,{identidade:c.conta[conta],execucao_id:c.novo(),dados,ver_como:PESSOA[quem]??quem});

test('ver como: o mestre vê o que a pessoa vê, e não o que ele vê; fila, painel, listas e ficha',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const a=await c.semear('TRT'),b=await c.semear('TRT'),livre=await c.semear('TRT'),fin=await c.semear('BUSP.FINANCEIRO');ok(await c.atribuir(a.id,A));ok(await c.atribuir(b.id,B));
 const ela=vendo(c,A),chefe=vendo(c,T),conta=vendo(c,'FINANCEIRO');
 const f=ok(await ela('ATE.FILA.MINHA',{situacao:'FAZER'}));assert.deepEqual([ids(f),f.chefia],[de(a),0]);assert.deepEqual(f,{...ok(await c.op('ATE.FILA.MINHA',A,{situacao:'FAZER'}))},'igual ao que ela recebe');
 assert.deepEqual(ids(ok(await ela('TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0}))),de(a));assert.equal(ok(await c.op('TRT.PEDIDOS.LISTAR',M,{estado:'PENDENTE',pagina:0})).total,3);
 const ficha=ok(await ela('TRT.PEDIDO.ABRIR',{id:a.id}));assert.deepEqual([ficha.atendimento.autoridade,ficha.atendimento.responsavel.eu,ficha.editar],['RESPONSAVEL',1,0],'a ficha abre sem edição');
 for(const p of [b,livre,fin])assert.deepEqual(recusa(await ela(p===fin?'BUSP.FINANCEIRO.ABRIR':'TRT.PEDIDO.ABRIR',{id:p.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await ela('ATE.PAINEL.CONSULTAR')),['NEGADO','EXIGE_CHEFIA'],'quem não chefia não tem painel');assert.deepEqual(recusa(await ela('ATE.FILA.CONSULTAR',{setor:SETOR.GRAD,pessoa_id:PESSOA[B],situacao:'FAZER'})),['NEGADO','EXIGE_CHEFIA']);
 // A chefia: só o próprio setor, com o cargo dela.
 const p=ok(await chefe('ATE.PAINEL.CONSULTAR'));assert.deepEqual([p.sem_responsavel.fazer,p.setores.map(s=>[s.id,s.cargo])],[1,[[SETOR.GRAD,'TITULAR']]]);assert.equal(ok(await c.op('ATE.PAINEL.CONSULTAR',M)).setores.length,2);
 assert.deepEqual(ids(ok(await conta('BUSP.FINANCEIRO.LISTAR',{aba:'pendentes'}))),[],'sem responsável não aparece a quem só atende');
 assert.ok(ok(await ela('ATE.NOVIDADE.CONSULTAR')).marca);assert.equal(ok(await chefe('ATE.ANTERIORES.CONSULTAR',{aba:'RESUMO'})).dias_de_consulta,30);
 // De quem dá para ver, com setor e cargo.
 const l=ok(await c.op('ATE.VER_COMO.CONSULTAR',M,{})).pessoas;assert.deepEqual(l.find(x=>x.id===PESSOA[T]).cargo,'TITULAR');assert.deepEqual(l.find(x=>x.id===PESSOA[A]).cargo,null);assert.ok(l.every(x=>x.nome&&x.setor));
 assert.deepEqual(recusa(await c.op('ATE.VER_COMO.CONSULTAR',T,{})),['NEGADO','SOMENTE_MESTRE']);
});

test('ver como: só o mestre, só leitura, só com as filas em vigor; nada grava e fica registrado de quem era a visão',async t=>{
 const c=await cenario1B(t);const a=await c.semear('TRT');ok(await c.atribuir(a.id,A));const ela=vendo(c,A),foto=async()=>JSON.stringify([await sql(c.db,'SELECT * FROM ate_itens'),await sql(c.db,'SELECT * FROM ate_movimentos'),await sql(c.db,'SELECT id,versao,estado_codigo FROM sol_solicitacoes')]),antes=await foto();
 for(const quem of [T,B,A])assert.deepEqual(recusa(await ela('ATE.FILA.MINHA',{situacao:'FAZER'},quem)),['NEGADO','VER_COMO_SO_MESTRE'],quem);
 assert.deepEqual(recusa(await vendo(c,T)('ATE.PAINEL.CONSULTAR',{},B)),['NEGADO','VER_COMO_SO_MESTRE']);
 for(const [op,d] of [['TRT.PEDIDO.CONCLUIR',{id:a.id,versao:1,avisar:false}],['ATE.ITEM.TRANSFERIR',{origem:'SOL',id:a.id,servico:'TRT',versao:1,pessoa_id:PESSOA[B]}],['ATE.ITEM.DEVOLVER',{origem:'SOL',id:a.id,servico:'TRT',versao:1}],['ATE.CARGOS.MEUS',{}],['ATE.VIRADA.CONSULTAR',{}],['COL.DOCUMENTO.ABRIR',{id:a.id,documento_id:c.novo()}],['PES.PESSOAS.LISTAR',{}]]){const r=await ela(op,d);if(r.motivo!=='OPERACAO_DESCONHECIDA')assert.deepEqual(recusa(r),['RECUSADO','VER_COMO_SO_LEITURA'],op);}
 assert.deepEqual(recusa(await vendo(c,'nao-e-uuid')('ATE.FILA.MINHA',{situacao:'FAZER'})),['RECUSADO','UUID_INVALIDO']);
 assert.deepEqual(recusa(await vendo(c,c.novo())('ATE.FILA.MINHA',{situacao:'FAZER'})),['NEGADO','PESSOA_INEXISTENTE']);assert.equal(await foto(),antes);
 // A trilha diz quem olhou e como quem.
 ok(await ela('TRT.PEDIDO.ABRIR',{id:a.id}));const ev=await um(c.db,"SELECT * FROM aud_eventos WHERE operacao_codigo='TRT.PEDIDO.ABRIR' AND resultado='SUCESSO' ORDER BY seq DESC LIMIT 1"),d=JSON.parse(ev.detalhe_json);
 assert.deepEqual([ev.ator_identidade_id,d.ver_como,d.alcance[0].autoridade],[c.conta[M].conta,PESSOA[A],'RESPONSAVEL']);
 // Com a virada desligada não há recorte: recusa, em vez de mostrar tudo.
 ok(await c.virar(false));assert.deepEqual(recusa(await ela('TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0})),['NEGADO','FILAS_DESLIGADAS']);
 const sem=criarServico({env:{...ENV_1B,CHAMADOS_1B:undefined},db:c.db,agora:()=>c.agora??'2027-03-01T12:00:00.000Z'});assert.deepEqual(recusa(await ela('TRT.PEDIDOS.LISTAR',{estado:'PENDENTE',pagina:0},M,sem)),['NEGADO','FUNCAO_DESLIGADA']);
});
