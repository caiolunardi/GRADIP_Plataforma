// Etapa 1B, parte 1: a virada das filas, o responsável de cada pedido e o
// histórico por onde ele passou (ATE-R02 a R06, R12, R13; HIS-R01, R06, R08).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,SETOR,PESSOA,em,sql,um,uuid,AGORA,P} from './apoio/ate_filas.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';

const semMarcas=async c=>{assert.equal((await um(c.db,'SELECT count(*) AS n FROM sis_execucoes_em_curso')).n,0);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_alcances_em_curso')).n,0,'a decisão de alcance não sobrevive ao batch');};
const contagem=c=>um(c.db,'SELECT (SELECT count(*) FROM ate_itens) AS itens,(SELECT count(*) FROM ate_movimentos) AS movimentos,(SELECT count(*) FROM ate_viradas) AS viradas');

test('virada: só o mestre, com chefia em cada serviço; guarda a contagem, não dá responsável a ninguém e volta sem perder o que foi atribuído',async t=>{
 const c=await cenario1B(t,{chefias:false,virada:false});
 const ids=[await c.trt(),...await c.semearTrt(3,{estado:'PENDENTE'}),...await c.semearTrt(2,{estado:'CONCLUIDO'})];
 assert.deepEqual(recusa(await c.virar(true,'TITULAR')),['NEGADO','SOMENTE_MESTRE']);
 assert.deepEqual(recusa(await c.virar()),['CONFLITO','SERVICO_SEM_CHEFIA']);
 ok((await c.chefia()).r);
 // O Financeiro ainda está sem setor com chefia: a tela diz qual falta.
 const situacao=ok(await c.op('ATE.VIRADA.CONSULTAR','MESTRE',{}));
 assert.deepEqual([situacao.ligada,situacao.versao,situacao.servicos.filter(s=>!s.pronto).map(s=>s.codigo)],[0,0,['BUSP.FINANCEIRO']]);
 assert.deepEqual(recusa(await c.virar()),['CONFLITO','SERVICO_SEM_CHEFIA']);
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{servico:'BUSP.FINANCEIRO',unidade_id:SETOR.CONT,id:c.novo(),versao:0}));
 // Serviço aberto a qualquer pessoa do setor não precisa de chefia (DIS-R11).
 ok(await c.destino('BUSP.FINANCEIRO','EQUIPE_DO_SETOR',null,{quem:'MESTRE',setor:SETOR.CONT}));
 const exec=c.novo(),virada=ok(await c.virar(true,'MESTRE',exec));
 assert.deepEqual([virada.versao,virada.ligada,virada.contagem],[1,1,{TRT:{fazer:4,espera:0}}]);
 assert.deepEqual(await contagem(c),{itens:0,movimentos:0,viradas:1},'nenhum pedido ganha responsável com a virada');
 // A mesma execução repetida devolve a mesma virada e não grava outra.
 const outra=await c.op('ATE.VIRADA.GRAVAR','MESTRE',{ligada:true,versao:0},exec);
 assert.equal(outra.resposta,'REPETICAO');assert.deepEqual(outra.resultado,virada);
 assert.deepEqual(recusa(await c.op('ATE.VIRADA.GRAVAR','MESTRE',{ligada:true,versao:0})),['CONFLITO','VERSAO_SUPERADA']);
 assert.deepEqual(recusa(await c.virar()),['CONFLITO','VIRADA_SEM_MUDANCA']);
 // Nenhum pedido se perde: os abertos somam o mesmo, todos sem responsável.
 const depois=ok(await c.op('ATE.VIRADA.CONSULTAR','MESTRE',{}));
 assert.deepEqual(depois.abertos.map(({servico,fazer,com_responsavel,sem_responsavel})=>({servico,fazer,com_responsavel,sem_responsavel})),[{servico:'TRT',fazer:4,com_responsavel:0,sem_responsavel:4}]);
 ok(await c.atribuir(ids[1],'SERVIDORA'));
 const antes=await sql(c.db,'SELECT * FROM ate_itens');
 ok(await c.virar(false));assert.deepEqual(await sql(c.db,'SELECT * FROM ate_itens'),antes,'voltar guarda as atribuições');
 assert.deepEqual(recusa(await c.atribuir(ids[2],'SERVIDORA')),['CONFLITO','FILAS_DESLIGADAS']);
 ok(await c.virar());assert.equal((await c.item(ids[1])).pessoa,PESSOA.SERVIDORA);
 await assert.rejects(c.db.prepare('UPDATE ate_viradas SET ligada=0').run(),/só inclusão/);
 await assert.rejects(c.db.prepare('DELETE FROM ate_viradas').run(),/só inclusão/);
 await semMarcas(c);
});

test('chave: sem CHAMADOS_1B as operações recusam e nada é lido; a 1B não vale sem a 1A',async t=>{
 const c=await cenario1B(t,{virada:false});const id=await c.trt();
 for(const env of [{...ENV_1B,CHAMADOS_1B:undefined},{...ENV_1B,CHAMADOS_1B:'sim'},{...ENV_1B,CHAMADOS_1A:undefined}]){
  const s=criarServico({env,db:c.db,agora:()=>AGORA});
  for(const [op,dados] of [['ATE.VIRADA.CONSULTAR',{}],['ATE.VIRADA.GRAVAR',{ligada:true,versao:0}],['ATE.ITEM.ATRIBUIR',{origem:'SOL',id,servico:'TRT',versao:0,pessoa_id:PESSOA.SERVIDORA}],['ATE.ITEM.HISTORICO',{origem:'SOL',id,servico:'TRT'}]])
   assert.deepEqual(recusa(await s.alterar(op,{identidade:c.conta.MESTRE,execucao_id:c.novo(),dados})),['NEGADO','FUNCAO_DESLIGADA'],op);
 }
 assert.deepEqual(await contagem(c),{itens:0,movimentos:0,viradas:0});
});

test('atribuir: chefia ou mestre dá o pedido a quem pode atender; versão, situação e pessoa conferidas; o pedido não muda',async t=>{
 const c=await cenario1B(t);const [a,b,feito]=[await c.trt(),...(await c.semearTrt(1)),...(await c.semearTrt(1,{estado:'CONCLUIDO'}))];
 const pedido=()=>sql(c.db,'SELECT * FROM sol_solicitacoes ORDER BY id'),antes=await pedido(),eventos=await sql(c.db,'SELECT * FROM sol_eventos ORDER BY id');
 // Quem não chefia recebe a mesma resposta para pedido que existe e que não existe.
 for(const id of [a,uuid(777)])assert.deepEqual(recusa(await c.atribuir(id,'SERVIDORA','SERVIDORA')),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await c.atribuir(uuid(777),'SERVIDORA')),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 assert.deepEqual(recusa(await c.atribuir(a,'SERVIDORA','CONTADORA')),['NEGADO','PEDIDO_NAO_ENCONTRADO'],'a chefia de outro setor não alcança');
 assert.deepEqual(recusa(await c.atribuir(a,'SERVIDORA','TITULAR',{servico:'EXC'})),['NEGADO','PEDIDO_NAO_ENCONTRADO'],'o pedido é de outro serviço');
 assert.deepEqual(recusa(await c.atribuir(a,'SERVIDORA','SETOR')),['NEGADO','CONTA_DE_SETOR']);
 // Só recebe quem edita no setor (ATE-R03).
 assert.deepEqual(recusa(await c.atribuir(a,'CONTADORA')),['CONFLITO','PESSOA_SEM_ACESSO']);
 ok(await c.regras({pessoa:PESSOA.SERVIDOR},{'gerenciador-trancamento':1}));
 assert.deepEqual(recusa(await c.atribuir(a,'SERVIDOR')),['CONFLITO','PESSOA_SEM_ACESSO'],'só leitura não recebe pedido');
 assert.deepEqual(recusa(await c.atribuir(a,uuid(778))),['CONFLITO','PESSOA_SEM_ACESSO']);
 assert.deepEqual(recusa(await c.atribuir(feito,'SERVIDORA')),['CONFLITO','PEDIDO_CONCLUIDO']);
 assert.deepEqual(recusa(await c.atribuir(a,'SERVIDORA','TITULAR',{versao:3})),['CONFLITO','VERSAO_SUPERADA']);
 for(const recado of ['x'.repeat(1001),'\u0000',7])assert.equal((await c.atribuir(a,'SERVIDORA','TITULAR',{recado})).motivo,'CAMPO_INVALIDO');
 const exec=c.novo(),r=await c.atribuir(a,'SERVIDORA','TITULAR',{exec,recado:'  Aluna já ligou.  '});
 assert.deepEqual(ok(r),{id:a,versao:(await c.item(a)).versao});
 assert.equal((await c.item(a)).pessoa,PESSOA.SERVIDORA);
 const [m]=(await c.movimentos(a)).slice(-1);
 assert.deepEqual([m.para_pessoa_id,m.unidade_destino_id,m.autor_pessoa_id,m.cargo,m.autoridade,m.recado],[PESSOA.SERVIDORA,SETOR.GRAD,PESSOA.TITULAR,'TITULAR','CHEFIA','Aluna já ligou.']);
 assert.deepEqual(recusa(await c.atribuir(a,'SUBST')),['CONFLITO','PEDIDO_COM_RESPONSAVEL']);
 // Repetição segura: a mesma resposta da primeira vez e nenhuma linha a mais.
 const n=await contagem(c),rep=await c.op('ATE.ITEM.ATRIBUIR','TITULAR',{origem:'SOL',id:a,servico:'TRT',versao:m.versao-1,pessoa_id:PESSOA.SERVIDORA,recado:'  Aluna já ligou.  '},exec);
 assert.equal(rep.resposta,'REPETICAO');assert.deepEqual(rep.resultado,r.resultado);assert.deepEqual(await contagem(c),n);
 assert.equal((await c.op('ATE.ITEM.ATRIBUIR','TITULAR',{origem:'SOL',id:a,servico:'TRT',versao:m.versao-1,pessoa_id:PESSOA.SUBST},exec)).motivo,'CONTEUDO_DIVERGENTE');
 // O mestre também distribui, e a chefia pode ficar com o pedido.
 ok(await c.atribuir(b,'TITULAR'));assert.equal((await c.movimentos(b)).at(-1).tipo_codigo,'ANTERIOR_ATRIBUIDO');
 // ATE-R05: situação, datas, versão e histórico do pedido iguais.
 assert.deepEqual(await pedido(),antes);assert.deepEqual(await sql(c.db,'SELECT * FROM sol_eventos ORDER BY id'),eventos);
 await assert.rejects(c.db.prepare("UPDATE ate_movimentos SET recado='outro'").run(),/só inclusão/);
 await assert.rejects(c.db.prepare('DELETE FROM ate_movimentos').run(),/só inclusão/);
 await assert.rejects(c.db.prepare('DELETE FROM ate_itens').run(),/não aceita exclusão/);
 await semMarcas(c);
});

test('concorrência: duas atribuições ao mesmo tempo, uma vale e a outra recebe conflito',async t=>{
 const c=await cenario1B(t);
 for(let i=0;i<4;i++){
  const [id]=await c.semearTrt(1);
  const r=await Promise.all([c.atribuir(id,'SERVIDORA','TITULAR',{versao:0}),c.atribuir(id,'SUBST','MESTRE',{versao:0})]);
  assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO']);
  const m=await c.movimentos(id);assert.equal(m.length,1);assert.equal(m[0].para_pessoa_id,(await c.item(id)).pessoa);
 }
});

test('histórico: quem alcança vê por onde o pedido passou; cargo e autoridade iguais no evento e na movimentação',async t=>{
 const c=await cenario1B(t);const [id]=await c.semearTrt(1);
 // Durante uma substituição, quem substitui distribui como SUBSTITUTA.
 const {r:_,id:titular}=await (async()=>({r:null,id:(await um(c.db,"SELECT id FROM ate_chefias WHERE unidade_id=?1 AND papel='TITULAR'",SETOR.GRAD)).id}))();
 ok((await c.substituir(titular,'SUBST',null,em(5))).r);
 const exec=c.novo();ok(await c.atribuir(id,'SERVIDORA','SUBST',{exec}));
 const e=await c.evento(exec),[m]=await c.movimentos(id);
 assert.deepEqual(e.detalhe.alcance,[{servico:'TRT',setor:SETOR.GRAD,cargo:'SUBSTITUTA',autoridade:'CHEFIA'}]);
 assert.deepEqual([m.autor_pessoa_id,m.cargo,m.autoridade,m.evento_seq],[e.ator_pessoa_id,'SUBSTITUTA','CHEFIA',e.seq]);
 const visto=ok(await c.op('ATE.ITEM.HISTORICO','SERVIDORA',{origem:'SOL',id,servico:'TRT'}));
 assert.deepEqual([visto.autoridade,visto.versao,visto.atual.responsavel,visto.movimentos.length],['RESPONSAVEL',1,'Carla Fictícia',1]);
 assert.deepEqual([visto.movimentos[0].texto,visto.movimentos[0].autor,visto.movimentos[0].setor_destino],['Atribuição de pedido anterior','Bruno Fictício','GRADIP']);
 for(const quem of ['SERVIDOR','CONTADORA'])assert.deepEqual(recusa(await c.op('ATE.ITEM.HISTORICO',quem,{origem:'SOL',id,servico:'TRT'})),['NEGADO','PEDIDO_NAO_ENCONTRADO'],quem);
 // O mestre alcança, e o acesso fica marcado como dele (ESC-R10).
 const ex=c.novo();ok(await c.op('ATE.ITEM.HISTORICO','MESTRE',{origem:'SOL',id,servico:'TRT'},ex));assert.equal((await c.evento(ex)).detalhe.alcance[0].autoridade,'MESTRE');
});

test('ressalva 03: ato exclusivo do mestre durante uma substituição registra os dois; a substituta comum é recusada sem alteração',async t=>{
 const c=await cenario1B(t,{virada:false});const titular=(await um(c.db,"SELECT id FROM ate_chefias WHERE unidade_id=?1 AND papel='TITULAR'",SETOR.GRAD)).id;
 ok((await c.substituir(titular,'MESTRE',null,em(5))).r);
 const exec=c.novo();ok(await c.virar(true,'MESTRE',exec));const e=await c.evento(exec);
 assert.deepEqual([e.ator_pessoa_id,e.detalhe.papel,e.detalhe.autoridade,e.detalhe.cargos],[PESSOA.MESTRE,'MESTRE','MESTRE',[{setor:SETOR.GRAD,cargo:'SUBSTITUTA'}]]);
 // Uma configuração do setor, na mesma substituição, sai pela chefia.
 const conf=c.novo(),r=await c.op('ATE.DESTINO.GRAVAR','MESTRE',{unidade_id:SETOR.GRAD,itens:[{id:c.novo(),versao:0,servico:'TRT',modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA}]},conf);ok(r);
 const d=(await c.evento(conf)).detalhe,h=await um(c.db,'SELECT papel,autor_pessoa_id FROM ate_historico WHERE execucao_id=?1',conf);
 assert.deepEqual([d.papel,d.autoridade,h.papel,h.autor_pessoa_id],['SUBSTITUTA','CHEFIA','SUBSTITUTA',PESSOA.MESTRE]);
 // Encerrada a substituição, outra pessoa substitui: não vira as filas nem mexe em cargo.
 const s=await um(c.db,"SELECT id,versao FROM ate_chefias WHERE papel='SUBSTITUTA'");ok(await c.op('ATE.CHEFIA.SUBSTITUIR','TITULAR',{acao:'ENCERRAR',id:s.id,versao:s.versao,unidade_id:SETOR.GRAD}));
 ok((await c.substituir(titular,'SUBST',null,em(5))).r);
 const antes=await sql(c.db,'SELECT * FROM ate_viradas'),cargos=await sql(c.db,'SELECT * FROM ate_chefias ORDER BY id');
 assert.deepEqual(recusa(await c.virar(false,'SUBST')),['NEGADO','SOMENTE_MESTRE']);
 assert.deepEqual([await sql(c.db,'SELECT * FROM ate_viradas'),await sql(c.db,'SELECT * FROM ate_chefias ORDER BY id')],[antes,cargos]);
});

test('cadastros unidos: os pedidos e as consultas seguem para quem fica, com a movimentação registrada',async t=>{
 const c=await cenario1B(t);const [id,outro]=await c.semearTrt(2);
 ok(await c.atribuir(id,'SERVIDORA'));ok(await c.atribuir(outro,'SUBST'));
 // O cadastro repetido não tem vínculo próprio, como na vida real.
 await c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-03-01',motivo_encerramento='Cadastro repetido' WHERE pessoa_id=?1").bind(PESSOA.SERVIDORA).run();
 const pes=await sql(c.db,'SELECT id,versao FROM pes_pessoas WHERE id IN (?1,?2)',PESSOA.SERVIDORA,PESSOA.SERVIDOR),v=k=>pes.find(p=>p.id===PESSOA[k]).versao;
 const r=await c.op('PES.PESSOA.INCORPORAR','MESTRE',{id:PESSOA.SERVIDORA,fica_id:PESSOA.SERVIDOR,versao:v('SERVIDORA'),versao_fica:v('SERVIDOR')});
 ok(r);
 assert.equal((await c.item(id)).pessoa,PESSOA.SERVIDOR);assert.equal((await c.item(outro)).pessoa,PESSOA.SUBST);
 const m=(await c.movimentos(id)).at(-1);assert.deepEqual([m.tipo_codigo,m.de_pessoa_id,m.para_pessoa_id,m.autoridade,m.versao],['INCORPORACAO',PESSOA.SERVIDORA,PESSOA.SERVIDOR,'MESTRE',2]);
});
