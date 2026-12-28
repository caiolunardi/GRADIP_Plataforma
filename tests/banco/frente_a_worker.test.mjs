// CHAMADOS-IMP-A01. D1 descartável, token assinado pelo Google fictício do P3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ligarAdaptador, adaptador, pedir, CLIENTE_OAUTH, CONTA_EXECUCAO } from './apoio/p3.mjs';
import { AGORA, INICIO, P, uuid, um, enviar, retrato } from './apoio/cenario.mjs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';
import { conferirMarcas } from '../../worker/banco/modulos/int.mjs';
import { RELOGIO_DO_BANCO } from '../../worker/banco/unidade.mjs';

const rota = 'marcas/conferir';
const par = (i, id = 'gmail-' + i) => ({ chave: 'gradip_msg_' + uuid(i), valor: 'ENVIADA:' + id });
const consulta = marcas => ({ ambiente: 'homologacao', execucao_id: uuid(700), marcas });
const local = async t => {
  const c = await cenarioP3();
  t.after(() => c.fechar());
  await ligarAdaptador(c.db);
  return c;
};

test('AT-14A | autenticação, ambiente, escopo Gmail e contrato fechado, mesmo sem marcas conhecidas', async t => {
  const c = await local(t), corpo = consulta([par(1)]);
  const post = (b, extra) => adaptador(c, rota, b, extra);
  assert.equal((await pedir(c.api, 'GET', '/api/adaptador/' + rota)).status, 405);
  assert.equal((await pedir(c.api, 'POST', '/api/adaptador/' + rota, { corpo })).status, 401);
  assert.equal((await post(corpo, { aud: CLIENTE_OAUTH })).status, 401);
  assert.equal((await post(corpo, { email: 'outra@exemplo.invalid' })).status, 403);
  assert.equal((await post({ ...corpo, ambiente: 'producao' })).status, 403);
  await c.db.prepare("INSERT INTO int_clientes VALUES ('OUTRO_CLIENTE','Outro adaptador do teste',?1,1)").bind(CONTA_EXECUCAO).run();
  await c.db.prepare("INSERT INTO int_cliente_tipos VALUES ('OUTRO_CLIENTE','GMAIL.MENSAGEM.ENVIAR')").run();
  assert.equal((await post(corpo, { cliente: 'OUTRO_CLIENTE' })).status, 403);
  const m = par(1);
  for (const marcas of [null, [], [null], [m,m], [{ ...m, chave: 'gradip_msg_invalida' }], [{ ...m, chave: 'outra_' + uuid(1) }],
    [{ ...m, texto: 'extra' }], [par(1, '')], [par(1, 'a'.repeat(201))], [par(1, 'a b')], [par(1, 'a\n')],
    [{ ...m, valor: 'ENVIANDO' }], Array.from({ length: 501 }, (_, i) => par(i))]) {
    assert.equal((await post(consulta(marcas))).status, 400);
  }
  assert.equal((await post({ ...corpo, execucao_id: 'x' })).status, 400);
  assert.equal((await post({ ...corpo, limite: 1 })).status, 400);
  assert.equal((await post({ ...corpo, extra: 'x'.repeat(164000) })).corpo.erro, 'CORPO_GRANDE_DEMAIS');
  await c.db.prepare("UPDATE int_clientes SET ativo=0 WHERE codigo='ADAPTADOR_WORKSPACE'").run();
  assert.equal((await post(corpo)).status, 403);
  await ligarAdaptador(c.db);
  await c.db.prepare("DELETE FROM int_cliente_tipos WHERE cliente_codigo='ADAPTADOR_WORKSPACE' AND tipo_codigo='GMAIL.MENSAGEM.ENVIAR'").run();
  assert.equal((await post(corpo)).status, 403);
});

test('AT-14A | D1, 500 marcas, só ENVIADA + CONCLUIDA, mesmo id e >35 dias, sem escrita nem dados da mensagem', async t => {
  const c = await local(t);
  const agora = (await um(c.db, "SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') AS hora")).hora;
  const data = dias => new Date(Date.parse(agora) - dias * 86400000).toISOString();
  const inserir = async (i, dias, estado = 'ENVIADA', tarefa = 'CONCLUIDA', tipo = 'GMAIL.MENSAGEM.ENVIAR') => {
    await c.db.batch([
      c.db.prepare(`INSERT INTO int_tarefas (id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,disponivel_em,criada_em,concluida_em)
        VALUES (?1,?2,'tst','int_mensagens',?3,?3,?4,?5,?5,?5)`).bind(uuid(i+1000),tipo,uuid(i),tarefa,data(50)),
      c.db.prepare(`INSERT INTO int_mensagens (id,modulo_codigo,finalidade,estado,assunto,corpo_texto,gmail_mensagem_id,tarefa_id,criada_em,enviada_em)
        VALUES (?1,'tst','TST.AVISO',?2,'Assunto privado','Texto privado',?3,?4,?5,?6)`).bind(uuid(i),estado,'gmail-'+i,uuid(i+1000),data(50),estado==='ENVIADA'?data(dias):null),
    ]);
  };
  await inserir(1,34); await inserir(2,35); await inserir(3,36); await inserir(4,40);
  await inserir(5,40,'ENVIO_INCERTO'); await inserir(6,40,'CANCELADA','CANCELADA');
  await inserir(7,40,'FALHOU','FALHA_DEFINITIVA'); await inserir(8,40,'ENVIADA','FALHA_DEFINITIVA');
  await inserir(9,40,'ENVIADA','CONCLUIDA','DRIVE.PASTA.CRIAR');
  const marcas = Array.from({length:500}, (_, i) => i < 9 ? par(i+1) : par(i+1,'x'.repeat(200)));
  marcas[3] = par(4,'Gmail-4');
  const antes = await retrato(c.db);
  // O relógio do Worker não pode envelhecer as marcas. Congelamos apenas o
  // now do SELECT no D1 para distinguir 35 dias exatos de 35 dias + 1 ms.
  c.moverWorker('2032-01-01T00:00:00.000Z');
  const fixo = hora => ({ prepare(sql) {
    assert.match(sql, /^\s*SELECT/i);
    assert.ok(sql.includes(RELOGIO_DO_BANCO));
    assert.ok(!sql.includes('gmail-3') && !sql.includes('?4'));
    return c.db.prepare(sql.replace(RELOGIO_DO_BANCO, "'" + hora + "'"));
  } });
  const noLimite = hora => conferirMarcas(fixo(hora),'ADAPTADOR_WORKSPACE',CONTA_EXECUCAO,consulta(marcas));
  assert.deepEqual((await noLimite(agora)).confirmadas, [par(3)]);
  assert.deepEqual((await noLimite(new Date(Date.parse(agora)+1).toISOString())).confirmadas, [par(2),par(3)]);
  marcas[1] = par(2,'outro-id');
  const r = await adaptador(c,rota,consulta(marcas));
  assert.equal(r.status,200);
  assert.equal(r.cabecalhos.get('cache-control'),'no-store');
  assert.deepEqual(r.corpo,{ resposta:'SUCESSO', execucao_id:uuid(700), confirmadas:[par(3)] });
  assert.deepEqual(await retrato(c.db),antes);
});

async function recibo(t) {
  const c = await local(t);
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'int','ADMINISTRADOR',?3,?3,?4)").bind(uuid(750),P.EQUIPE,INICIO,P.GESTOR).run();
  assert.equal((await enviar(c,c.quem.aluno,uuid(751))).resposta,'SUCESSO');
  const sim = servicosGoogle({props:{DESTINOS_PERMITIDOS:'um@exemplo.invalid'}});
  const { N, g } = carregarAdaptador(sim);
  g.agora = () => c.relogioW.agora;
  const chamar = async (rota,b) => (await adaptador(c,rota,b)).corpo;
  const reservar = async () => (await chamar('reservar',{execucao_id:crypto.randomUUID()})).tarefas;
  const concluir = (t,r) => chamar('concluir',{execucao_id:crypto.randomUUID(),tarefa_id:t.id,reserva_id:t.reserva_id,...r});
  const estado = () => um(c.db,`SELECT t.id,t.versao,t.estado,t.erro_codigo,t.payload_json,m.estado AS mensagem,m.gmail_mensagem_id
    FROM int_tarefas t JOIN int_mensagens m ON t.id=m.tarefa_id`);
  const reprocessar = async confirmar_reenvio => {
    const { id,versao } = await estado();
    return c.servico.alterar('INT.TAREFA.REPROCESSAR',{identidade:c.quem.equipe,execucao_id:crypto.randomUUID(),dados:{id,versao,confirmar_reenvio}});
  };
  return { c, sim, N, g, chamar, reservar, concluir, estado, reprocessar };
}

for (const caso of ['antes do envio','após envio','após envio e falha da segunda marca','após o banco confirmar']) {
  test('AT-14A | perda de conclusão e expiração ' + caso, async t => {
    const { c, sim, N, g, reservar, concluir, estado, reprocessar } = await recibo(t);
    const [tarefa] = await reservar();
    const antes = caso === 'antes do envio', confirmou = caso === 'após o banco confirmar';
    if (antes) await c.mover(tarefa.reservada_ate);
    const gravar = g.propriedades.gravar;
    if (caso.includes('segunda')) g.propriedades.gravar = (k,v) => { if (v.startsWith('ENVIADA:')) throw Error('quota'); gravar(k,v); };
    const r = N.executar(g,tarefa);
    assert.equal(r.resultado,antes?'INCERTO':'SUCESSO');
    if (confirmou) await concluir(tarefa,r); // a resposta se perdeu na volta
    await c.mover(tarefa.reservada_ate);
    assert.equal((await concluir(tarefa,r)).motivo,confirmou?'RESERVA_DIVERGENTE':'RESERVA_VENCIDA');
    assert.deepEqual(await reservar(),[]);
    const e = await estado();
    assert.deepEqual([e.estado,e.mensagem],confirmou?['CONCLUIDA','ENVIADA']:['FALHA_DEFINITIVA','ENVIO_INCERTO']);
    assert.equal((await reprocessar(false)).motivo,confirmou?'VERSAO_SUPERADA':'REENVIO_NAO_CONFIRMADO');
    assert.deepEqual(await reservar(),[]);
    assert.equal(sim.conta.enviados,antes?0:1);
  });
}

test('AT-14A | Gmail entrega e lança, autorização humana usada uma só vez, segunda marca falha e o callback se perde', async t => {
  const { c, sim, N, g, reservar, concluir, estado, reprocessar } = await recibo(t);
  const [inicial] = await reservar();
  const enviar = g.gmail.enviar;
  g.gmail.enviar = m => { enviar(m); throw Error('Resposta perdida'); };
  const incerto = N.executar(g,inicial);
  assert.equal(incerto.resultado,'INCERTO');
  assert.equal((await concluir(inicial,incerto)).resposta,'SUCESSO');
  assert.deepEqual(await reservar(),[]);
  assert.equal((await reprocessar(false)).motivo,'REENVIO_NAO_CONFIRMADO');
  assert.equal((await reprocessar(true)).resposta,'SUCESSO');
  g.gmail.enviar = enviar;
  const [autorizada] = await reservar();
  const gravar = g.propriedades.gravar;
  g.propriedades.gravar = (k,v) => { if (v.startsWith('ENVIADA:')) throw Error('quota'); gravar(k,v); };
  const sucesso = N.executar(g,autorizada);
  assert.deepEqual(simples(sucesso.retorno),{gmail_mensagem_id:'mensagem-ficticia-2'});
  assert.equal(N.executar(g,autorizada).resultado,'INCERTO');
  assert.equal(N.executar(g,{...autorizada,tentativas:2,reserva_id:crypto.randomUUID()}).resultado,'INCERTO');
  await c.mover(autorizada.reservada_ate);
  assert.deepEqual(await reservar(),[]);
  const e = await estado();
  assert.equal(e.mensagem,'ENVIO_INCERTO');
  assert.equal(JSON.parse(e.payload_json).reenvio_autorizado,undefined);
  assert.equal((await reprocessar(false)).motivo,'REENVIO_NAO_CONFIRMADO');
  assert.equal(sim.conta.enviados,2);
});

test('AT-14A | falha antes de enviar volta à fila, falha depois do aceite conclui com o id real', async t => {
  const { c, sim, N, g, chamar, estado, reservar } = await recibo(t);
  const gravar = g.propriedades.gravar;
  g.propriedades.gravar = (k,v) => { if (k.startsWith('gradip_msg_')) throw Error('quota'); gravar(k,v); };
  await N.ciclo(g,chamar,() => crypto.randomUUID());
  const falha = await estado();
  assert.deepEqual([falha.estado,falha.erro_codigo,sim.conta.enviados],['FALHA_REPROCESSAVEL','MARCA_NAO_GRAVADA',0]);
  await c.mover(new Date(Date.parse(AGORA)+61000).toISOString());
  g.propriedades.gravar = (k,v) => { if (v.startsWith('ENVIADA:')) throw Error('quota'); gravar(k,v); };
  await N.ciclo(g,chamar,() => crypto.randomUUID());
  const fim = await estado();
  assert.deepEqual([fim.estado,fim.mensagem,fim.gmail_mensagem_id,sim.conta.enviados],['CONCLUIDA','ENVIADA','mensagem-ficticia-1',1]);
  assert.deepEqual(await reservar(),[]);
});

test('AT-14A | armazenamento cheio preserva o recibo pendente, liberação confirmada e replay depois da limpeza', async t => {
  const { c, sim, N, g, chamar, estado, reservar, reprocessar } = await recibo(t);
  for (let i=0;i<60;i++) sim.props.set('outra'+i,'é'.repeat(4000));
  await N.ciclo(g,chamar,() => crypto.randomUUID());
  assert.equal((await estado()).estado,'PENDENTE');
  assert.equal((await um(c.db,'SELECT count(*) n FROM int_tentativas')).n,0);
  sim.props.delete('outra0');
  await N.ciclo(g,chamar,() => crypto.randomUUID());
  assert.equal((await estado()).mensagem,'ENVIADA');
  const chave = [...sim.props.keys()].find(k => k.startsWith('gradip_msg_'));
  assert.ok(chave);
  await c.db.prepare("UPDATE int_mensagens SET enviada_em=strftime('%Y-%m-%dT%H:%M:%fZ','now','-36 days')").run();
  g.agora = () => '2027-03-02T12:00:00.000Z';
  await N.ciclo(g,chamar,() => crypto.randomUUID());
  assert.equal(sim.props.has(chave),false);
  assert.equal((await reprocessar(true)).motivo,'VERSAO_SUPERADA');
  assert.deepEqual(await reservar(),[]);
  assert.equal(sim.conta.enviados,1);
});

test('INT-R05 | autorização não sobrevive à falha reprocessável nem à volta manual à fila', async t => {
  const { c, sim, N, g, reservar, concluir, estado, reprocessar } = await recibo(t);
  const [inicial] = await reservar();
  sim.falhas.rascunho=1;
  await concluir(inicial,N.executar(g,inicial));
  assert.equal((await reprocessar(true)).resposta,'SUCESSO');
  const [autorizada] = await reservar();
  const gravar = g.propriedades.gravar;
  g.propriedades.gravar = () => { throw Error('quota'); };
  const falha = N.executar(g,autorizada);
  assert.equal(falha.erro.codigo,'MARCA_NAO_GRAVADA');
  assert.equal((await concluir(autorizada,falha)).resposta,'SUCESSO');
  assert.equal(JSON.parse((await estado()).payload_json).reenvio_autorizado,undefined);
  g.propriedades.gravar = gravar;
  await c.mover(new Date(Date.parse(AGORA)+61000).toISOString());
  const [retry] = await reservar();
  assert.equal(retry.payload.reenvio_autorizado,undefined);
  const incerto = N.executar(g,retry);
  assert.equal(incerto.resultado,'INCERTO');
  await concluir(retry,incerto);
  assert.equal((await reprocessar(false)).motivo,'REENVIO_NAO_CONFIRMADO');
  assert.equal(sim.conta.enviados,0);
  assert.equal((await reprocessar(true)).resposta,'SUCESSO');
  const [nova] = await reservar();
  await concluir(nova,N.executar(g,nova));
  assert.equal((await estado()).mensagem,'ENVIADA');
  assert.equal(sim.conta.enviados,1);
});
