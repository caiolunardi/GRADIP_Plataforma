// Etapa 1B, parte 5: o ensaio da entrada e da volta das filas, de ponta a
// ponta, com pedidos abertos nos onze serviços ao mesmo tempo (G-19, G-27,
// H-01, AT-21; roteiro em docs/chamados/etapa-1b/ATIVACAO.md). Tudo sintético.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ok,PESSOA,SETOR,sql,um,AGORA} from './apoio/ate_filas.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR',C='CONTADORA',M='MESTRE';
const LISTAS={TRT:['TRT.PEDIDOS.LISTAR',{estado:'PENDENTE'}],TRP:['TRP.PEDIDOS.LISTAR',{estado:'PENDENTE'}],EXC:['EXC.PEDIDOS.LISTAR',{estado:'PENDENTE'}],HAB:['HAB.PEDIDOS.LISTAR',{estado:'PENDENTE'}],BUSP:['BUSP.PEDIDOS.LISTAR',{lista:'PENDENTE_EMISSAO'}],DIP:['DIP.PROCESSOS.LISTAR',{}]};
// A conta de abertos por formulário que o roteiro manda fazer antes de ligar:
// direto nas tabelas dos pedidos, sem passar pela visão das filas.
async function abertosPorFormulario(c){
 const l=await sql(c.db,`SELECT CASE s.tipo_codigo WHEN 'MIX' THEN (SELECT servico_codigo FROM mix_pedidos WHERE solicitacao_id=s.id) ELSE s.tipo_codigo END AS servico,count(*) AS n FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo WHERE e.classe='ABERTA' GROUP BY 1
  UNION ALL SELECT 'BUSP.FINANCEIRO',count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='AGUARDANDO_FINANCEIRO'
  UNION ALL SELECT 'SOL.IDENTIFICACAO',count(*) FROM sol_solicitacoes WHERE identificacao_estado='PENDENTE'
  UNION ALL SELECT 'DIP',count(*) FROM dip_processos WHERE cancelado_em IS NULL AND diploma_expedido=0`);
 return Object.fromEntries(l.filter(x=>x.n).map(x=>[x.servico,x.n]).sort());
}
const daTela=v=>Object.fromEntries(v.abertos.map(x=>[x.servico,x.fazer+x.espera]).sort());
const pedidos=async c=>JSON.stringify([await sql(c.db,'SELECT * FROM sol_solicitacoes ORDER BY id'),await sql(c.db,'SELECT * FROM dip_processos ORDER BY id'),await sql(c.db,'SELECT * FROM sol_eventos ORDER BY id'),await sql(c.db,'SELECT * FROM sol_notas ORDER BY id'),await sql(c.db,'SELECT * FROM int_mensagens ORDER BY id')]);
const painel=async(c,quem)=>{const p=ok(await c.op('ATE.PAINEL.CONSULTAR',quem,{}));const n=x=>x.fazer+x.espera;return {...p,total:p.pessoas.reduce((s,x)=>s+n(x.pendencias),0)+n(p.sem_responsavel),livres:n(p.sem_responsavel)};};
const somaDosPaineis=async c=>(await painel(c,T)).total+(await painel(c,C)).total;
const soma=o=>Object.values(o).reduce((s,n)=>s+n,0);
const total=async(c,quem,s)=>ok(await c.op(LISTAS[s][0],quem,LISTAS[s][1])).total;

test('ensaio completo: ligar, distribuir, transferir, concluir, voltar e ligar de novo, sem perder pedido nem dar responsável sozinho',async t=>{
 const c=await cenario1B(t,{virada:false});await c.comBusp();const p={};
 for(const s of ['TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','DIP','BUSP','BUSP.FINANCEIRO','SOL.IDENTIFICACAO'])p[s]=[await c.semear(s),await c.semear(s)];
 await c.semear('TRT',{estado:'CONCLUIDO'});await c.semearTrt(3,{origem:'MIGRACAO',estado:'CONCLUIDO'});

 // 1. Antes: a contagem por formulário e o que cada pessoa vê hoje.
 const contagem=await abertosPorFormulario(c),antes=await pedidos(c),vistos={};for(const s of Object.keys(LISTAS))vistos[s]=[await total(c,A,s),await total(c,B,s)];
 assert.deepEqual(vistos.TRT,[2,2]);
 const previa=ok(await c.op('ATE.VIRADA.CONSULTAR',M,{}));assert.deepEqual(daTela(previa),contagem,'a tela da virada conta o mesmo que as tabelas');assert.ok(previa.servicos.every(s=>s.pronto));

 // 2. Liga: nenhum pedido muda, ninguém recebe nada, a chefia vê tudo.
 ok(await c.virar());assert.equal(await pedidos(c),antes);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_itens')).n,0);
 assert.equal(await somaDosPaineis(c),soma(contagem));for(const quem of [T,C]){const x=await painel(c,quem);assert.equal(x.livres,x.total);}
 for(const quem of [A,B]){assert.deepEqual([ok(await c.op('ATE.FILA.MINHA',quem,{situacao:'FAZER'})).total,ok(await c.op('ATE.FILA.MINHA',quem,{situacao:'ESPERA'})).total],[0,0]);for(const s of Object.keys(LISTAS))assert.equal(await total(c,quem,s),0,s);}

 // 3. Pedido novo pelo portal do aluno, com destino direto; quem pediu lê só a data.
 ok(await c.destino('TRT','PESSOA',A));const novo=await c.trt();assert.equal((await c.item(novo)).pessoa,PESSOA[A]);contagem.TRT++;
 const doAluno=async()=>ok(await c.aluno('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:0,estado:''})).pedidos.find(x=>x.id===novo);
 const linha=await doAluno();assert.equal(linha.com_equipe_desde,AGORA);assert.ok(!JSON.stringify(linha).includes('Carla'));

 // 4. Os anteriores, com prévia e confirmação da chefia.
 const escolha={itens:p.TRT.map(x=>({origem:'SOL',id:x.id,servico:'TRT'})),pessoa_id:PESSOA[B],finalidade:'CUIDAR'},pv=ok(await c.op('ATE.ANTERIORES.PREVER',T,escolha));assert.equal(pv.quantidade,2);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_itens WHERE responsavel_pessoa_id=?1',PESSOA[B])).n,0,'a prévia não grava');
 ok(await c.op('ATE.ANTERIORES.ATRIBUIR',T,{...escolha,itens:pv.itens}));ok(await c.atribuir(p.DIP[0].id,A,T,{servico:'DIP',origem:'DIP'}));ok(await c.atribuir(p['BUSP.FINANCEIRO'][0].id,'FINANCEIRO',C,{servico:'BUSP.FINANCEIRO'}));
 assert.equal(await somaDosPaineis(c),soma(contagem));

 // 5. G-19: transferência de verdade. Quem passou não abre mais; quem recebeu abre, com o recado.
 ok(await c.transferir(novo,B,A,{recado:'Falta conferir o ingresso.'}));
 assert.deepEqual([(await c.op('TRT.PEDIDO.ABRIR',A,{id:novo})).motivo,ok(await c.op('TRT.PEDIDO.ABRIR',B,{id:novo})).id],['PEDIDO_NAO_ENCONTRADO',novo]);
 assert.deepEqual(ok(await c.op('ATE.FILA.MINHA',B,{situacao:'FAZER'})).pedidos.find(x=>x.id===novo).recado,'Falta conferir o ingresso.');
 assert.equal((await doAluno()).com_equipe_desde,AGORA,'trocar de mãos não reinicia o que o aluno lê');

 // 6. Conclui com aviso: sai a mensagem e a conclusão guarda setor e responsável.
 ok(await c.op('TRT.PEDIDO.CONCLUIR',B,{id:novo,versao:1,avisar:true}));contagem.TRT--;
 const [fim]=await c.conclusoes(novo);assert.deepEqual([fim.unidade_id,fim.responsavel_pessoa_id,fim.autor_pessoa_id],[SETOR.GRAD,PESSOA[B],PESSOA[B]]);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id=?1 AND finalidade='AVISO_CONCLUSAO'",novo)).n,1);
 assert.deepEqual(await abertosPorFormulario(c),contagem);assert.equal(await somaDosPaineis(c),soma(contagem));

 // 7. Volta: cada um vê o que via antes, os pedidos ficam como estão e as atribuições guardadas.
 const itens=JSON.stringify(await sql(c.db,'SELECT * FROM ate_itens ORDER BY origem_id,servico_codigo')),meio=await pedidos(c);ok(await c.virar(false));
 assert.equal(await pedidos(c),meio);assert.equal(JSON.stringify(await sql(c.db,'SELECT * FROM ate_itens ORDER BY origem_id,servico_codigo')),itens);
 for(const s of Object.keys(LISTAS))assert.deepEqual([await total(c,A,s),await total(c,B,s)],vistos[s],s);
 assert.equal(ok(await c.op('TRT.PEDIDO.ABRIR',A,{id:novo})).id,novo);assert.equal((await doAluno()).com_equipe_desde??null,null);
 const intervalo=await c.trt({email_contato:'dois@exemplo.invalid'});

 // 8. Liga de novo: o que foi atribuído volta a valer, e o que chegou no intervalo fica com a chefia.
 ok(await c.virar());const agora=await abertosPorFormulario(c);assert.equal(await somaDosPaineis(c),soma(agora));
 assert.equal(await total(c,B,'TRT'),2);assert.equal(await total(c,A,'TRT'),0);assert.equal(await total(c,A,'DIP'),1);
 assert.equal(agora.TRT,contagem.TRT+1);assert.equal(await c.item(intervalo),null);
 assert.deepEqual(ok(await c.op('ATE.VIRADA.CONSULTAR',M,{})).historico.map(h=>h.ligada),[1,0,1]);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_alcances_em_curso')).n,0);
});
