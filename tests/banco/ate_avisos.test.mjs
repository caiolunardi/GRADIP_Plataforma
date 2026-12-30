// Etapa 1B, parte 5: e-mails e filas. O aviso à equipe que ainda não saiu é
// cancelado quando o pedido muda de mãos (AVI-R11, AT-14B), o banco confere de
// novo antes de entregar a tarefa ao adaptador, e a Central mostra o envio
// parado e o que não chegou (AUD-A01-02, INT-R08, arquitetura 13.6).
// A 1B não cria avisos à equipe: a fila daqui é de teste.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ENV_1B,ok,recusa,PESSOA,SETOR,em,sql,um,AGORA} from './apoio/ate_filas.mjs';
import {relogio} from './apoio/cenario.mjs';
import {CONTA_EXECUCAO} from './apoio/p3.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {identidadeDoAdaptador} from '../../worker/banco/identidade.mjs';
import {reconciliar} from '../../worker/banco/rotinas.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR',min=(n,base=AGORA)=>new Date(Date.parse(base)+n*60000).toISOString();
// A fila de teste: a mensagem, a tarefa de envio e a ligação com o pedido.
async function avisar(c,p,quem,{servico=p.servico,estado='PENDENTE',disponivel=AGORA}={}){
 const mensagem=c.novo(),tarefa=c.novo(),db=c.db,exec=estado==='EM_EXECUCAO';
 await db.batch([
  db.prepare("INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,disponivel_em,criada_em,reservada_por,reservada_ate,reserva_id) VALUES(?1,'GMAIL.MENSAGEM.ENVIAR','ate','int_mensagens',?2,'mensagem-'||?2,?3,?4,?4,CASE WHEN ?5=1 THEN 'ADAPTADOR_WORKSPACE' END,CASE WHEN ?5=1 THEN ?6 END,CASE WHEN ?5=1 THEN ?7 END)").bind(tarefa,mensagem,estado,disponivel,exec?1:0,min(5),c.novo()),
  db.prepare("INSERT INTO int_mensagens(id,modulo_codigo,finalidade,estado,assunto,corpo_texto,tarefa_id,criada_em) VALUES(?1,'ate','ATE.PEDIDO_COM_VOCE','PRONTA','Há um pedido com você','Abra a sua fila no portal.',?2,?3)").bind(mensagem,tarefa,disponivel),
  db.prepare("INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel,pessoa_id) VALUES(?1,'equipe@exemplo.invalid','PARA',?2)").bind(mensagem,PESSOA[quem]),
  db.prepare('INSERT INTO ate_avisos(mensagem_id,origem,origem_id,servico_codigo,pessoa_id,criado_em) VALUES(?1,?2,?3,?4,?5,?6)').bind(mensagem,p.origem,p.id,servico,PESSOA[quem],disponivel),
 ]);
 return {mensagem,tarefa};
}
const estado=async(c,a)=>{const x=await um(c.db,'SELECT t.estado AS tarefa,t.erro_codigo AS erro,m.estado AS mensagem FROM int_tarefas t JOIN int_mensagens m ON m.tarefa_id=t.id WHERE t.id=?1',a.tarefa);return [x.tarefa,x.mensagem,x.erro];};
const NA_FILA=['PENDENTE','PRONTA',null],CANCELADO=['CANCELADA','CANCELADA','PEDIDO_MUDOU_DE_MAOS'];
// O adaptador reserva o que estiver na fila, como faz de minuto em minuto.
const ligar=c=>c.db.prepare("UPDATE int_clientes SET conta_execucao=?1,ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'").bind(CONTA_EXECUCAO).run();
const DO_ADAPTADOR=identidadeDoAdaptador({cliente:'ADAPTADOR_WORKSPACE',contaExecucao:CONTA_EXECUCAO});
async function reservar(c,servico=c.servico){
 const candidatas=await sql(c.db,"SELECT id,versao FROM int_tarefas WHERE estado IN ('PENDENTE','FALHA_REPROCESSAVEL') ORDER BY criada_em,id LIMIT 10");
 return servico.alterar('INT.TAREFA.RESERVAR',{identidade:DO_ADAPTADOR,execucao_id:c.novo(),dados:{candidatas,reservas:candidatas.map(()=>c.novo())}});
}

test('AT-14B: transferir, devolver, lote e desfazer cancelam o aviso que ainda estava na fila, na mesma gravação, sem falha nem envio incerto',async t=>{
 const c=await cenario1B(t),ps=[];for(let i=0;i<4;i++){const p=await c.semear('TRT');ok(await c.atribuir(p.id,A));ps.push(p);}
 const [um1,dois,tres,quatro]=ps,av=[];for(const p of ps)av.push(await avisar(c,p,A));
 for(const q of ["UPDATE ate_avisos SET servico_codigo='HAB'",'DELETE FROM ate_avisos'])await assert.rejects(c.db.prepare(q).run(),/só inclusão/,q);
 const versao=async p=>(await c.item(p.id)).versao;
 // Uma recusa não cancela nada: o cancelamento é da mesma gravação.
 assert.deepEqual(recusa(await c.transferir(um1.id,B,T,{versao:9})),['CONFLITO','VERSAO_SUPERADA']);assert.deepEqual(await estado(c,av[0]),NA_FILA);
 ok(await c.transferir(um1.id,B,A));assert.deepEqual(await estado(c,av[0]),CANCELADO);
 for(const i of [1,2,3])assert.deepEqual(await estado(c,av[i]),NA_FILA,'o aviso dos outros pedidos continua');
 ok(await c.op('ATE.ITEM.DEVOLVER',A,{origem:'SOL',id:dois.id,servico:'TRT',versao:await versao(dois)}));assert.deepEqual(await estado(c,av[1]),CANCELADO);
 ok(await c.op('ATE.LOTE.MOVER',T,{pessoa_id:PESSOA[B],itens:await Promise.all([tres,quatro].map(async p=>({origem:'SOL',id:p.id,servico:'TRT',versao:await versao(p)})))}));
 for(const i of [2,3])assert.deepEqual(await estado(c,av[i]),CANCELADO);
 // Desfazer: sai o aviso de quem tinha recebido.
 const p=await c.semear('TRT'),exec=c.novo();ok(await c.atribuir(p.id,B,T,{exec}));const deB=await avisar(c,p,B);
 ok(await c.op('ATE.ITEM.DESFAZER',T,{execucao:exec}));assert.deepEqual(await estado(c,deB),CANCELADO);
 const m=await sql(c.db,"SELECT estado,count(*) AS n FROM int_mensagens WHERE modulo_codigo='ate' GROUP BY estado");assert.deepEqual(m,[{estado:'CANCELADA',n:5}]);
 assert.equal((await um(c.db,"SELECT count(*) AS n FROM int_tentativas")).n,0);
});

test('AT-14B: o aviso que o adaptador já reservou sai e é registrado como enviado; sem troca de responsável, nada é cancelado',async t=>{
 const c=await cenario1B(t);await ligar(c);const p=await c.semear('TRT');ok(await c.atribuir(p.id,A));const a=await avisar(c,p,A);
 ok(await reservar(c));assert.deepEqual(await estado(c,a),['EM_EXECUCAO','PRONTA',null]);
 ok(await c.transferir(p.id,B,A));assert.deepEqual(await estado(c,a),['EM_EXECUCAO','PRONTA',null],'nada muda no que já foi reservado');
 const reserva=(await um(c.db,'SELECT reserva_id FROM int_tarefas WHERE id=?1',a.tarefa)).reserva_id;
 ok(await c.servico.alterar('INT.TAREFA.CONCLUIR',{identidade:DO_ADAPTADOR,execucao_id:c.novo(),dados:{tarefa_id:a.tarefa,reserva_id:reserva,resultado:'SUCESSO',retorno:{gmail_mensagem_id:'gmail-ficticio-1'}}}));
 assert.deepEqual(await estado(c,a),['CONCLUIDA','ENVIADA',null]);
 // Sem troca de responsável, o aviso fica: a chefia agiu num pedido que está com a servidora.
 const q=await c.semear('TRT');ok(await c.atribuir(q.id,A));const b=await avisar(c,q,A);
 ok(await c.op('TRT.PEDIDO.CONCLUIR',T,{id:q.id,versao:1,avisar:false}));assert.equal((await c.item(q.id)).pessoa,PESSOA[A]);assert.deepEqual(await estado(c,b),NA_FILA);
});

test('AVI-R11, segunda defesa: antes de reservar, sai da fila o aviso de quem já não pode atender; os outros e-mails seguem',async t=>{
 const c=await cenario1B(t);await ligar(c);const p=await c.semear('TRT'),q=await c.semear('TRT');ok(await c.atribuir(p.id,A));ok(await c.atribuir(q.id,B));
 const deA=await avisar(c,p,A),deB=await avisar(c,q,B),aluno=await c.aviso(q,{estado:'PENDENTE'});
 // A pessoa perdeu a permissão hoje: a rotina que registra a volta a "Sem
 // responsável" ainda não passou, e o pedido continua no nome dela.
 ok(await c.regras({pessoa:PESSOA[A]},{'gerenciador-trancamento':0}));assert.equal((await c.item(p.id)).pessoa,PESSOA[A]);
 ok(await reservar(c));
 assert.deepEqual(await estado(c,deA),['CANCELADA','CANCELADA','PESSOA_SEM_ALCANCE']);
 assert.deepEqual(await estado(c,deB),['EM_EXECUCAO','PRONTA',null]);assert.deepEqual(await estado(c,aluno),['EM_EXECUCAO','PRONTA',null]);
 assert.deepEqual(await sql(c.db,'SELECT tarefa_id FROM int_tentativas ORDER BY tarefa_id'),[deB.tarefa,aluno.tarefa].sort().map(tarefa_id=>({tarefa_id})),'a tarefa cancelada não gasta tentativa');
 // Com as filas desligadas, todos com o menu alcançam: nada é cancelado aqui.
 const r=await c.semear('TRT'),deT=await avisar(c,r,A);ok(await c.virar(false));
 ok(await reservar(c));assert.deepEqual(await estado(c,deT),['EM_EXECUCAO','PRONTA',null]);
});

test('AUD-A01-02: e-mail na fila há mais de um dia gera uma divergência, uma vez só, sem mexer no envio',async t=>{
 const c=await cenario1B(t),p=await c.semear('TRT');
 const velho=await c.aviso(p,{estado:'PENDENTE',criada:min(-25*60)}),novo=await c.aviso(p,{estado:'PENDENTE',criada:min(-23*60)}),falhou=await c.aviso(p,{criada:min(-48*60)});
 const quais=()=>sql(c.db,"SELECT entidade_tabela,entidade_id,modulo_codigo,estado FROM int_divergencias WHERE codigo='EMAIL_PARADO'");
 await reconciliar(c.servico);const uma=[{entidade_tabela:'int_tarefas',entidade_id:velho.tarefa,modulo_codigo:'trt',estado:'ABERTA'}];
 assert.deepEqual(await quais(),uma);await reconciliar(c.servico);assert.deepEqual(await quais(),uma);
 assert.deepEqual(await estado(c,velho),NA_FILA);assert.deepEqual(await estado(c,novo),NA_FILA);assert.equal((await estado(c,falhou))[0],'FALHA_DEFINITIVA');
});

test('Central: o envio parado aparece para todos depois de 30 minutos e muda a marca que a tela confere',async t=>{
 const c=await cenario1B(t),p=await c.semear('TRT');ok(await c.atribuir(p.id,A));const a=await c.aviso(p,{estado:'PENDENTE'});
 const as=(quando,quem,codigo,dados)=>criarServico({env:ENV_1B,db:c.db,agora:()=>quando}).alterar(codigo,{identidade:c.conta[quem],execucao_id:c.novo(),dados}).then(ok);
 const minha=(quando,quem)=>as(quando,quem,'ATE.FILA.MINHA',{situacao:'FAZER'}),marca=(quando,quem,dados={})=>as(quando,quem,'ATE.NOVIDADE.CONSULTAR',dados).then(r=>r.marca);
 const antes=await minha(AGORA,B);assert.equal(antes.envios.parado_desde,null);assert.equal(await marca(AGORA,B),antes.marca);
 const painel=await as(AGORA,T,'ATE.PAINEL.CONSULTAR',{});assert.equal(await marca(AGORA,T,{setor:painel.setor}),painel.marca);
 await relogio(c.db,min(29));assert.equal((await minha(min(29),B)).envios.parado_desde,null);
 await relogio(c.db,min(30));const r=await minha(min(30),B);assert.equal(r.envios.parado_desde,AGORA);assert.equal(await marca(min(30),B),r.marca);assert.notEqual(r.marca,antes.marca);
 const depois=await as(min(30),T,'ATE.PAINEL.CONSULTAR',{});assert.equal(await marca(min(30),T,{setor:painel.setor}),depois.marca);assert.notEqual(depois.marca,painel.marca);
 assert.ok(!JSON.stringify(r.envios).includes(p.id),'não diz de qual pedido se trata');
 // Reservado e nunca devolvido também é parado; concluído, não.
 await c.db.prepare("UPDATE int_tarefas SET estado='EM_EXECUCAO',reservada_por='ADAPTADOR_WORKSPACE',reservada_ate=?2,reserva_id=?3 WHERE id=?1").bind(a.tarefa,min(5),c.novo()).run();
 assert.equal((await minha(min(30),B)).envios.parado_desde,null);await relogio(c.db,min(35));assert.equal((await minha(min(35),B)).envios.parado_desde,min(5));
});

test('Central: o que não chegou e o concluído sem aviso aparecem só para quem atende ou chefia; o mestre recebe só o número do portal',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 const [meu,dele,solto]=[await c.semear('TRT'),await c.semear('TRT',{estado:'CONCLUIDO',recebido:em(-5)}),await c.semear('HAB',{estado:'CONCLUIDO',recebido:em(-5)})];
 const mix=await c.semear('MIX_EXC'),dip=await c.semear('DIP'),busp=await c.semear('BUSP',{estado:'EMITIDO'}),velho=await c.semear('TRP',{estado:'CONCLUIDO',recebido:em(-60)}),fin=await c.semear('BUSP.FINANCEIRO');
 ok(await c.atribuir(meu.id,A));ok(await c.op('ATE.ANTERIORES.ATRIBUIR',T,{itens:[{origem:'SOL',id:dele.id,servico:'TRT',versao:0,versao_pedido:await c.versao(dele.id)}],pessoa_id:PESSOA[B],finalidade:'CUIDAR'}));ok(await c.atribuir(mix.id,A,T,{servico:'MIX_EXC'}));ok(await c.atribuir(dip.id,A,T,{servico:'DIP',origem:'DIP'}));
 for(const p of [meu,mix,dip])await c.aviso(p,{criada:min(-60)});
 const envios=async(quem)=>ok(await c.op('ATE.FILA.MINHA',quem,{situacao:'FAZER'})).envios;
 const s=(servico,falhas,falhas_estado,sem_aviso)=>({servico,falhas,falhas_estado,sem_aviso});
 assert.deepEqual(await envios(A),{parado_desde:null,servicos:[s('DIP',1,'EM_ANDAMENTO',0),s('MIX_EXC',1,'PENDENTE',0),s('TRT',1,'PENDENTE',0)],portal:null});
 assert.deepEqual(await envios(B),{parado_desde:null,servicos:[s('TRT',0,null,1)],portal:null});
 // A chefia vê o setor todo, também o que está sem responsável.
 assert.deepEqual((await envios(T)).servicos,[s('BUSP',0,null,1),s('DIP',1,'EM_ANDAMENTO',0),s('HAB',0,null,1),s('MIX_EXC',1,'PENDENTE',0),s('TRT',1,'PENDENTE',1)]);
 assert.deepEqual(await envios('CONTADORA'),{parado_desde:null,servicos:[],portal:null});
 assert.deepEqual(await envios('MESTRE'),{parado_desde:null,servicos:[],portal:3});
 // Um aviso novo que saiu tira o pedido da lista, e o aviso de conclusão também.
 await c.aviso(meu,{estado:'PENDENTE'});assert.deepEqual((await envios(A)).servicos.map(x=>x.servico),['DIP','MIX_EXC']);
 const conclusao=await c.aviso(dele,{estado:'PENDENTE'});await c.db.prepare("UPDATE sol_notificacoes SET finalidade='AVISO_CONCLUSAO' WHERE mensagem_id=?1").bind(conclusao.mensagem).run();assert.deepEqual((await envios(B)).servicos,[]);
 for(const p of [solto,velho,fin,busp])assert.ok(p.id);
 // "Ver como": os números são os da pessoa vista, sem o do portal.
 const v=await c.servico.alterar('ATE.FILA.MINHA',{identidade:c.conta.MESTRE,execucao_id:c.novo(),dados:{situacao:'FAZER'},ver_como:PESSOA[A]});assert.deepEqual([ok(v).envios.servicos.map(x=>x.servico),ok(v).envios.portal],[['DIP','MIX_EXC'],null]);
});
