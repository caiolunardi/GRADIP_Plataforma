// Unidade de trabalho do Worker no D1 local (pacote P2): guarda,
// classificação, registro no próprio batch, versão, repetição (CL-1, I-1),
// UUID (CL-3), módulo habilitado, catálogo e o instante da decisão
// (cenários C1, C2, C3, C12 e C13 sobre o núcleo, com o tipo fictício).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario, uuid, P, I, S, A, AGORA, PEDIDO, ENV_TESTE, CHAVE_FICTICIA, enviar, concluir, preparar, evento, pedido, retrato, relogio, sql, um, falha } from './apoio/cenario.mjs';
import { impressao, canonico } from '../../worker/banco/impressao.mjs';
import { conferirCatalogo } from '../../worker/banco/catalogo.mjs';
import { tst, tsx } from './apoio/modulo_tst.mjs';

const comCenario = (fn, opcoes) => async () => { const c = await cenario(opcoes); try { await fn(c); } finally { await c.fechar(); } };
const comPedido = (fn, opcoes) => comCenario(async (c) => { assert.equal((await enviar(c, c.quem.aluno, uuid(200))).resposta, 'SUCESSO'); await fn(c); }, opcoes);

test('C1a ACE-R09 AUD-R01: conclusão autorizada com a versão lida grava tudo num batch, com o instante da decisão', comPedido(async (c) => {
  const r = await concluir(c, uuid(201));
  assert.equal(r.resposta, 'SUCESSO'); assert.equal(r.instante, AGORA);
  assert.equal(r.resultado.estado_codigo, 'CONCLUIDO'); assert.equal(r.resultado.versao, 2);
  const e = await evento(c.db, uuid(201));
  assert.deepEqual([e.resultado, e.ocorrido_em, e.perfil_codigo, e.ator_pessoa_id], ['SUCESSO', AGORA, 'ADMINISTRADOR', P.EQUIPE]);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM sol_eventos WHERE execucao_id = ?1 AND tipo_evento_codigo = 'ESTADO_ALTERADO'", uuid(201))).n, 1);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_alteracoes WHERE evento_seq = ?1', e.seq)).n, 1);
  assert.equal((await retrato(c.db)).marcas, 0);
}));

test('C1b P8: versão superada dá CONFLITO registrado no mesmo batch, com o instante e o perfil, e nada do negócio muda', comPedido(async (c) => {
  await concluir(c, uuid(201));
  const antes = await retrato(c.db);
  const r = await concluir(c, uuid(202));
  assert.deepEqual([r.resposta, r.motivo], ['CONFLITO', 'VERSAO_SUPERADA']);
  const e = await evento(c.db, uuid(202));
  assert.deepEqual([e.resultado, e.motivo_codigo, e.ocorrido_em, e.perfil_codigo], ['CONFLITO', 'VERSAO_SUPERADA', AGORA, 'ADMINISTRADOR']);
  assert.deepEqual(JSON.parse(e.detalhe_json).condicoes_falsas, ['pedido_na_versao', 'estado_de_origem']);
  const depois = await retrato(c.db);
  assert.deepEqual({ ...depois, eventos: antes.eventos }, antes); assert.equal(depois.eventos, antes.eventos + 1);
  assert.equal((await pedido(c.db)).versao, 2);
}));

test('C1c CL-1: repetir a mesma execução devolve o registrado, sem reaplicar nada (SUCESSO e CONFLITO)', comPedido(async (c) => {
  await concluir(c, uuid(201)); await concluir(c, uuid(202));
  const antes = await retrato(c.db);
  const a = await concluir(c, uuid(201));
  assert.deepEqual([a.resposta, a.registrado, a.resultado.versao], ['REPETICAO', 'SUCESSO', 2]);
  const b = await concluir(c, uuid(202));
  assert.deepEqual([b.resposta, b.registrado, b.motivo], ['REPETICAO', 'CONFLITO', 'VERSAO_SUPERADA']);
  assert.deepEqual(await retrato(c.db), antes);
}));

test('C1d: estado final CONCLUIDO, versão 2, um sucesso por execução e nenhuma marca', comPedido(async (c) => {
  await concluir(c, uuid(201)); await concluir(c, uuid(202)); await concluir(c, uuid(201));
  const p = await pedido(c.db);
  assert.deepEqual([p.estado_codigo, p.versao], ['CONCLUIDO', 2]);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo = 'TST.PEDIDO.CONCLUIR' AND resultado = 'SUCESSO'")).n, 1);
  assert.equal((await retrato(c.db)).marcas, 0);
}));

test('I-1 CL-1 em sequência: a mesma chave com outro conteúdo, outra conta ou outra operação é recusada com tipo', comPedido(async (c) => {
  await concluir(c, uuid(201));
  const antes = await retrato(c.db);
  const conteudo = await concluir(c, uuid(201), 1, { extra: { nota: 'outra' } });
  assert.deepEqual([conteudo.resposta, conteudo.motivo], ['RECUSADO', 'CONTEUDO_DIVERGENTE']);
  const semPerfil = await concluir(c, uuid(201), 1, { quem: c.quem.leitor, opcoes: { forcar: { atribuicao: A.LEITOR } } });
  assert.equal(semPerfil.resposta, 'NEGADO'); // o leitor nem tem a operação: a autorização vem antes da repetição
  await c.db.prepare(`INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${uuid(37)}', '${P.GESTOR}', 'tst', 'ADMINISTRADOR', '2027-02-01T00:00:00.000Z', '2027-02-01T00:00:00.000Z', '${P.GESTOR}')`).run();
  const conta = await concluir(c, uuid(201), 1, { quem: c.quem.gestor });
  assert.deepEqual([conta.resposta, conta.motivo], ['RECUSADO', 'CHAVE_REAPROVEITADA']);
  const outraOp = await c.servico.alterar('TST.PEDIDO.FALHAR', { identidade: c.quem.equipe, execucao_id: uuid(201), dados: { id: PEDIDO, versao: 2 } });
  assert.deepEqual([outraOp.resposta, outraOp.motivo], ['RECUSADO', 'CHAVE_REAPROVEITADA']);
  const recusas = await sql(c.db, "SELECT motivo_codigo, json_extract(detalhe_json, '$.execucao_pedida') AS pedida, impressao_conteudo FROM aud_eventos WHERE resultado = 'RECUSADO' ORDER BY seq");
  assert.deepEqual(recusas.map((x) => [x.motivo_codigo, x.pedida]), [['CONTEUDO_DIVERGENTE', uuid(201)], ['CHAVE_REAPROVEITADA', uuid(201)], ['CHAVE_REAPROVEITADA', uuid(201)]]);
  const depois = await retrato(c.db);
  assert.equal(depois.sucessos, antes.sucessos); assert.equal((await pedido(c.db)).versao, 2);
  // Nada do registrado volta na recusa.
  assert.equal(conteudo.resultado, undefined);
}));

test('I-1 CL-1 em corrida: duas chamadas com a mesma execução, ao mesmo tempo', comPedido(async (c) => {
  const [a, b] = await Promise.all([concluir(c, uuid(201)), concluir(c, uuid(201))]);
  assert.deepEqual([a.resposta, b.resposta].sort(), ['REPETICAO', 'SUCESSO']);
  const [x, y] = await Promise.all([concluir(c, uuid(301), 2, { extra: { nota: 'a' } }), concluir(c, uuid(301), 2, { extra: { nota: 'b' } })]);
  const rs = [x, y].map((r) => r.resposta + (r.motivo ? `:${r.motivo}` : '')).sort();
  assert.deepEqual(rs, ['CONFLITO:ESTADO_NAO_PERMITE', 'RECUSADO:CONTEUDO_DIVERGENTE']);
  assert.equal((await pedido(c.db)).versao, 2); assert.equal((await retrato(c.db)).marcas, 0);
}));

test('SOL-R03 I-1 em sequência: a mesma chave de envio devolve o mesmo pedido; com outro conteúdo, é recusada', comPedido(async (c) => {
  const antes = await retrato(c.db);
  const mesmo = await enviar(c, c.quem.aluno, uuid(210));
  assert.deepEqual([mesmo.resposta, mesmo.registrado, mesmo.entidade, mesmo.resultado.protocolo], ['REPETICAO', 'SUCESSO', PEDIDO, 'TST-20271-00001']);
  const outro = await enviar(c, c.quem.aluno, uuid(211), { textos: { OBSERVACOES: 'outro texto' } });
  assert.deepEqual([outro.resposta, outro.motivo], ['RECUSADO', 'CHAVE_ENVIO_DIVERGENTE']);
  const depois = await retrato(c.db);
  assert.equal(depois.pedidos, antes.pedidos); assert.equal(depois.sequencias, antes.sequencias); assert.equal(depois.tarefas, antes.tarefas);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM aud_eventos WHERE motivo_codigo = 'CHAVE_ENVIO_DIVERGENTE'")).n, 1);
}));

test('SOL-R03 I-1 em corrida: dois envios com a mesma chave ao mesmo tempo', comCenario(async (c) => {
  const [a, b] = await Promise.all([enviar(c, c.quem.aluno, uuid(220)), enviar(c, c.quem.aluno, uuid(221))]);
  assert.deepEqual([a.resposta, b.resposta].sort(), ['REPETICAO', 'SUCESSO']);
  const [x, y] = await Promise.all([enviar(c, c.quem.aluno, uuid(222), { id: uuid(102), chave_envio: 'chave-ficticia-0002' }), enviar(c, c.quem.aluno, uuid(223), { id: uuid(103), chave_envio: 'chave-ficticia-0002', detalhe: 'B' })]);
  assert.deepEqual([x.resposta, y.resposta].sort(), ['RECUSADO', 'SUCESSO']);
  assert.equal([x, y].find((r) => r.resposta === 'RECUSADO').motivo, 'CHAVE_ENVIO_DIVERGENTE');
  const r = await retrato(c.db);
  assert.equal(r.pedidos, 2); assert.equal(JSON.parse(r.sequencias)[0].ultimo_numero, 2); assert.equal(r.marcas, 0);
}));

test('C3a SOL-R05: dois recebimentos geram TST-20271-00001 e TST-20271-00002, relidos do banco', comCenario(async (c) => {
  const a = await enviar(c, c.quem.aluno, uuid(220));
  const b = await enviar(c, c.quem.aluno, uuid(221), { id: uuid(102), chave_envio: 'chave-ficticia-0002' });
  assert.deepEqual([a.resultado.protocolo, b.resultado.protocolo], ['TST-20271-00001', 'TST-20271-00002']);
  assert.equal(a.resultado.protocolo, (await pedido(c.db)).protocolo);
}));

test('C3c C12k: envio com a sessão encerrada entre a checagem prévia e o batch é NEGADO no batch; nada nasce, nem tarefa', comCenario(async (c) => {
  const antes = await retrato(c.db);
  const pl = await preparar(c, 'TST.PEDIDO.ENVIAR', c.quem.aluno, uuid(230), { id: PEDIDO, chave_envio: 'chave-ficticia-0001', periodo: '20271' });
  await c.db.prepare(`UPDATE ace_sessoes SET encerrada_em = '${AGORA}', motivo_encerramento = 'SAIDA' WHERE id = ?1`).bind(S.ALUNO).run();
  const r = await c.servico.executar(pl.plano);
  assert.deepEqual([r.resposta, r.motivo, r.instante], ['NEGADO', 'SESSAO_INVALIDA', AGORA]);
  const depois = await retrato(c.db);
  assert.deepEqual([depois.pedidos, depois.tarefas, depois.mensagens, depois.sequencias], [antes.pedidos, antes.tarefas, antes.mensagens, antes.sequencias]);
  const e = await evento(c.db, uuid(230));
  assert.deepEqual([e.operacao_codigo, e.resultado, e.motivo_codigo, e.ocorrido_em], ['ACE.ACESSO.NEGAR', 'NEGADO', 'SESSAO_INVALIDA', AGORA]);
}));

test('C12k INT-R01: o recebimento cria a mensagem e a tarefa de envio no mesmo batch (recibo sem responder para, INT-R02)', comPedido(async (c) => {
  const m = await um(c.db, 'SELECT m.estado, m.responder_para, t.tipo_codigo, t.estado AS estado_tarefa, d.endereco FROM int_mensagens AS m JOIN int_tarefas AS t ON t.id = m.tarefa_id JOIN int_mensagem_destinatarios AS d ON d.mensagem_id = m.id');
  assert.deepEqual(m, { estado: 'PRONTA', responder_para: null, tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', estado_tarefa: 'PENDENTE', endereco: 'um@exemplo.invalid' });
}));

test('C2 C13f: escrita recusada depois de a guarda admitir desfaz o batch inteiro, inclusive a marca e o evento', comPedido(async (c) => {
  const antes = await retrato(c.db);
  const r = await c.servico.alterar('TST.PEDIDO.FALHAR', { identidade: c.quem.equipe, execucao_id: uuid(240), dados: { id: PEDIDO, versao: 1 } });
  // S-02 (auditoria de 02/12): o texto do motor não volta ao chamador.
  assert.equal(r.resposta, 'FALHA'); assert.equal(r.motivo, 'FALHA_NO_BANCO'); assert.doesNotMatch(JSON.stringify(r), /FOREIGN KEY|internal error/);
  assert.deepEqual(await retrato(c.db), antes);
  assert.equal(await evento(c.db, uuid(240)), null);
  const p = await pedido(c.db); assert.deepEqual([p.estado_codigo, p.versao], ['RECEBIDO', 1]);
}));

test('CL-3: execucao_id e UUIDs dos dados fora da forma são recusados antes do batch, com evento na chave nova', comPedido(async (c) => {
  for (const ruim of ['nao-e-uuid', 'ABCDEF00-0000-4000-8000-000000000250', uuid(250).slice(1), `${uuid(250).slice(0, 8)}x${uuid(250).slice(9)}`, 42]) {
    const r = await concluir(c, ruim);
    assert.deepEqual([r.resposta, r.motivo, r.antesDoBatch, r.registrada], ['RECUSADO', 'UUID_INVALIDO', true, true], String(ruim));
  }
  const d = await concluir(c, uuid(251), 1, { id: 'pedido-sem-forma' });
  assert.deepEqual([d.resposta, d.motivo], ['RECUSADO', 'UUID_INVALIDO']);
  const ev = await sql(c.db, "SELECT execucao_id, json_extract(detalhe_json, '$.campo') AS campo, json_extract(detalhe_json, '$.etapa') AS etapa FROM aud_eventos WHERE motivo_codigo = 'UUID_INVALIDO' ORDER BY seq");
  assert.equal(ev.length, 6); assert.deepEqual([...new Set(ev.map((e) => e.etapa))], ['antes_do_batch']);
  assert.deepEqual(ev.map((e) => e.campo), ['execucao_id', 'execucao_id', 'execucao_id', 'execucao_id', 'execucao_id', 'id']);
  assert.equal((await pedido(c.db)).versao, 1);
  // Última barreira: o CHECK do DDL recusa a mesma forma.
  assert.match(await falha(c.db, `INSERT INTO pes_pessoas (id, nome, nome_normalizado, origem, criada_em, atualizada_em) VALUES ('${uuid(9).toUpperCase().replace('0000-4', 'ABCD-4')}', 'X', 'x', 'EQUIPE', '${AGORA}', '${AGORA}')`), /CHECK/);
}));

test('I-1: HMAC-SHA-256 com chave fictícia, canônico e gravado na marca e no evento', comPedido(async (c) => {
  assert.equal(canonico({ b: 1, a: [true, null, 'x'] }), canonico({ a: [true, null, 'x'], b: 1 }));
  const h = await impressao(CHAVE_FICTICIA, 'TST.PEDIDO.CONCLUIR', { id: PEDIDO, versao: 1 });
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.notEqual(h, await impressao(`${CHAVE_FICTICIA}-outra`, 'TST.PEDIDO.CONCLUIR', { id: PEDIDO, versao: 1 }));
  assert.notEqual(h, await impressao(CHAVE_FICTICIA, 'TST.PEDIDO.FALHAR', { id: PEDIDO, versao: 1 }));
  await assert.rejects(impressao('curta', 'X.Y.Z', {}), /IMPRESSAO_CHAVE/);
  await concluir(c, uuid(201));
  assert.equal((await evento(c.db, uuid(201))).impressao_conteudo, h);
  assert.equal((await pedido(c.db)).envio_impressao, await impressao(CHAVE_FICTICIA, 'TST.PEDIDO.ENVIAR', { id: PEDIDO, chave_envio: 'chave-ficticia-0001', periodo: '20271', textos: { OBSERVACOES: 'texto fictício' }, detalhe: 'A' }));
}));

test('ADR-B009: controle positivo, com o módulo tst habilitado no ambiente o envio passa', comCenario(async (c) => {
  const r = await enviar(c, c.quem.aluno, uuid(260));
  assert.equal(r.resposta, 'SUCESSO');
}));
test('ADR-B009: sem tst em MODULOS_HABILITADOS, a operação do módulo é NEGADA (MODULO_NAO_HABILITADO)', comCenario(async (c) => {
  const antes = await retrato(c.db);
  const r = await enviar(c, c.quem.aluno, uuid(261));
  assert.deepEqual([r.resposta, r.motivo, r.antesDoBatch, r.instante], ['NEGADO', 'MODULO_NAO_HABILITADO', true, AGORA]);
  const e = await evento(c.db, uuid(261));
  assert.deepEqual([e.operacao_codigo, e.motivo_codigo, json(e).modulo, json(e).etapa], ['ACE.ACESSO.NEGAR', 'MODULO_NAO_HABILITADO', 'tst', 'antes_do_batch']);
  const d = await retrato(c.db); assert.equal(d.pedidos, antes.pedidos); assert.equal(d.eventos, antes.eventos + 1);
}, { env: { ...ENV_TESTE, MODULOS_HABILITADOS: 'sis,ins,pes,ace,int,aud,doc,sol,tsx' } }));
const json = (e) => JSON.parse(e.detalhe_json);

test('ADR-B009 AUD-R08: operação inativa em ace_operacoes é recusada na checagem prévia e, se desativada depois dela, no batch', comPedido(async (c) => {
  await c.db.prepare("UPDATE ace_operacoes SET ativa = 0 WHERE codigo = 'TSX.PEDIDO.ENVIAR'").run();
  const a = await c.servico.alterar('TSX.PEDIDO.ENVIAR', { identidade: c.quem.aluno, execucao_id: uuid(270), dados: { id: uuid(110), chave_envio: 'chave-ficticia-tsx' } });
  assert.deepEqual([a.resposta, a.motivo, a.antesDoBatch], ['NEGADO', 'OPERACAO_INATIVA', true]);
  const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', c.quem.equipe, uuid(271), { id: PEDIDO, versao: 1 });
  await c.db.prepare("UPDATE ace_operacoes SET ativa = 0 WHERE codigo = 'TST.PEDIDO.CONCLUIR'").run();
  const b = await c.servico.executar(pl.plano);
  assert.deepEqual([b.resposta, b.motivo, b.instante], ['NEGADO', 'PERFIL_SEM_OPERACAO', AGORA]);
  assert.equal((await pedido(c.db)).versao, 1);
}));

test('ADR-B009: o catálogo do código confere com ace_operacoes, e a divergência é apontada', comCenario(async (c) => {
  assert.deepEqual(await conferirCatalogo(c.db, c.servico.catalogo), []);
  await c.db.batch([c.db.prepare("UPDATE ace_operacoes SET natureza = 'MANUTENCAO' WHERE codigo = 'PES.EMAIL.SALVAR'"), c.db.prepare("UPDATE ace_operacoes SET ativa = 0 WHERE codigo = 'ACE.ATRIBUICAO.REVOGAR'"), c.db.prepare("DELETE FROM ace_perfil_operacoes WHERE operacao_codigo = 'TST.PEDIDO.FALHAR'"), c.db.prepare("DELETE FROM ace_operacoes WHERE codigo = 'TST.PEDIDO.FALHAR'")]);
  const p = await conferirCatalogo(c.db, c.servico.catalogo);
  assert.deepEqual(p.sort(), ['ACE.ATRIBUICAO.REVOGAR: inativa em ace_operacoes', 'PES.EMAIL.SALVAR: natureza MANUTENCAO no banco, ALTERACAO no código', 'TST.PEDIDO.FALHAR: não existe em ace_operacoes']);
}));

test('C12a: controle positivo com sessão aberta, conta ativa e atribuição vigente', comPedido(async (c) => {
  assert.equal((await concluir(c, uuid(280))).resposta, 'SUCESSO');
}));

test('C12b ACE-R06 ACE-R09: revogação confirmada entre a checagem prévia e o batch; a conclusão é NEGADA no batch e só o evento entra', comPedido(async (c) => {
  const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', c.quem.equipe, uuid(281), { id: PEDIDO, versao: 1 });
  assert.ok(pl.plano);
  const rev = await c.servico.alterar('ACE.ATRIBUICAO.REVOGAR', { identidade: c.quem.gestor, execucao_id: uuid(282), dados: { id: A.TST, versao: 1, motivo: 'Revogação fictícia de teste' } });
  assert.equal(rev.resposta, 'SUCESSO');
  const antes = await retrato(c.db);
  const r = await c.servico.executar(pl.plano);
  assert.deepEqual([r.resposta, r.motivo, r.instante], ['NEGADO', 'ATRIBUICAO_REVOGADA', AGORA]);
  assert.deepEqual(r.falsas, ['atribuicao_nao_revogada', 'sessao_aberta']);
  const d = await retrato(c.db); assert.deepEqual({ ...d, eventos: antes.eventos }, antes); assert.equal(d.eventos, antes.eventos + 1);
  assert.equal((await pedido(c.db)).versao, 1);
}));

test('C12e: repetição antes da revogação devolve o registrado; depois, NEGADO na chave livre, sem devolver nada', comPedido(async (c) => {
  await concluir(c, uuid(283));
  assert.equal((await concluir(c, uuid(283))).resposta, 'REPETICAO');
  await c.servico.alterar('ACE.ATRIBUICAO.REVOGAR', { identidade: c.quem.gestor, execucao_id: uuid(284), dados: { id: A.TST, versao: 1, motivo: 'Revogação fictícia de teste' } });
  await c.db.prepare(`INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES ('${uuid(57)}', '${I.EQUIPE}', '${'9'.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}')`).run();
  const { identidadeDeTeste } = await import('../../worker/banco/identidade.mjs');
  const nova = identidadeDeTeste(c.env, { conta: I.EQUIPE, sessao: uuid(57) });
  const r = await concluir(c, uuid(283), 1, { quem: nova, opcoes: { forcar: { atribuicao: A.TST } } });
  assert.deepEqual([r.resposta, r.motivo, r.resultado], ['NEGADO', 'ATRIBUICAO_REVOGADA', undefined]);
  const neg = await um(c.db, "SELECT execucao_id, json_extract(detalhe_json, '$.execucao_pedida') AS pedida FROM aud_eventos WHERE motivo_codigo = 'ATRIBUICAO_REVOGADA'");
  assert.notEqual(neg.execucao_id, uuid(283)); assert.equal(neg.pedida, uuid(283));
}));

const negadoNoBatch = async (c, ajuste, motivo, { exec = uuid(290), quem, opcoes, prepararAntes = true } = {}) => {
  let r;
  if (prepararAntes) {
    const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', quem ?? c.quem.equipe, exec, { id: PEDIDO, versao: 1 }, opcoes);
    assert.ok(pl.plano, `checagem prévia recusou: ${JSON.stringify(pl)}`);
    await ajuste();
    r = await c.servico.executar(pl.plano);
  } else { await ajuste(); r = await concluir(c, exec, 1, { quem, opcoes }); }
  assert.deepEqual([r.resposta, r.motivo], ['NEGADO', motivo]);
  assert.equal((await pedido(c.db)).versao, 1);
  return r;
};
const executarSql = (c, ...qs) => () => c.db.batch(qs.map((q) => c.db.prepare(q)));

test('C12f: atribuição vencida e atribuição que ainda não começou, no instante da decisão', comPedido(async (c) => {
  await negadoNoBatch(c, executarSql(c, `UPDATE ace_atribuicoes SET fim_em = '2027-03-01T11:00:00.000Z' WHERE id = '${A.TST}'`), 'ATRIBUICAO_FORA_DA_VIGENCIA');
  await executarSql(c, `UPDATE ace_atribuicoes SET fim_em = NULL WHERE id = '${A.TST}'`)();
  await negadoNoBatch(c, executarSql(c, `UPDATE ace_atribuicoes SET fim_em = NULL, inicio_em = '2027-03-02T00:00:00.000Z' WHERE id = '${A.TST}'`), 'ATRIBUICAO_FORA_DA_VIGENCIA', { exec: uuid(291) });
}));

test('C12g: sessão encerrada pela pessoa e sessão expirada', comPedido(async (c) => {
  await negadoNoBatch(c, executarSql(c, `UPDATE ace_sessoes SET encerrada_em = '${AGORA}', motivo_encerramento = 'SAIDA' WHERE id = '${S.EQUIPE}'`), 'SESSAO_INVALIDA');
  await executarSql(c, `UPDATE ace_sessoes SET encerrada_em = NULL, motivo_encerramento = NULL WHERE id = '${S.EQUIPE}'`)();
  await negadoNoBatch(c, executarSql(c, `UPDATE ace_sessoes SET expira_em = '2027-03-01T11:59:59.999Z' WHERE id = '${S.EQUIPE}'`), 'SESSAO_INVALIDA', { exec: uuid(292) });
}));

test('C12h: conta bloqueada com a sessão ainda aberta', comPedido(async (c) => {
  await negadoNoBatch(c, executarSql(c, `UPDATE ace_identidades SET bloqueada_em = '${AGORA}', bloqueio_motivo = 'Bloqueio fictício' WHERE id = '${I.EQUIPE}'`), 'CONTA_BLOQUEADA');
}));

test('C12i: perfil LEITOR, sem a operação, é NEGADO (antes do batch e dentro dele)', comPedido(async (c) => {
  const a = await concluir(c, uuid(293), 1, { quem: c.quem.leitor });
  assert.deepEqual([a.resposta, a.motivo, a.antesDoBatch], ['NEGADO', 'PERFIL_SEM_OPERACAO', true]);
  const b = await concluir(c, uuid(294), 1, { quem: c.quem.leitor, opcoes: { forcar: { atribuicao: A.LEITOR, agora: AGORA } } });
  assert.deepEqual([b.resposta, b.motivo], ['NEGADO', 'PERFIL_SEM_OPERACAO']);
}));

test('C12l: outra conta apresentando a atribuição vigente de outra pessoa', comPedido(async (c) => {
  const r = await concluir(c, uuid(295), 1, { quem: c.quem.leitor, opcoes: { forcar: { atribuicao: A.TST } } });
  assert.deepEqual([r.resposta, r.motivo], ['NEGADO', 'ATRIBUICAO_DE_OUTRA_CONTA']);
}));

test('C12j: escopo por recurso; o pedido RESERVADO fica fora (FORA_DO_ESCOPO)', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(200), { detalhe: 'RESERVADO' });
  const r = await concluir(c, uuid(296));
  assert.deepEqual([r.resposta, r.motivo], ['NEGADO', 'FORA_DO_ESCOPO']);
}));

test('C13a C13h: atribuição vigente na checagem prévia (12:59:59, hora do Worker), fim às 13:00:00, decisão às 13:00:01 pelo relógio do banco', comPedido(async (c) => {
  await c.db.prepare(`UPDATE ace_atribuicoes SET fim_em = '2027-03-01T13:00:00.000Z' WHERE id = '${A.TST}'`).run();
  await relogio(c.db, '2027-03-01T13:00:01.000Z');
  const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', c.quem.equipe, uuid(300), { id: PEDIDO, versao: 1 }, { forcar: { agora: '2027-03-01T12:59:59.000Z' } });
  assert.ok(pl.plano, 'C13h: a checagem com a hora do Worker deixaria passar');
  const r = await c.servico.executar(pl.plano);
  assert.deepEqual([r.resposta, r.motivo, r.falsas, r.instante], ['NEGADO', 'ATRIBUICAO_FORA_DA_VIGENCIA', ['atribuicao_vigente'], '2027-03-01T13:00:01.000Z']);
  assert.equal((await evento(c.db, uuid(300))).ocorrido_em, '2027-03-01T13:00:01.000Z');
}));

test('C13b: a sessão expira às 13:00:00, entre a checagem prévia e a decisão, na conclusão e no envio do aluno', comPedido(async (c) => {
  await c.db.prepare(`UPDATE ace_sessoes SET expira_em = '2027-03-01T13:00:00.000Z' WHERE id IN ('${S.EQUIPE}', '${S.ALUNO}')`).run();
  await relogio(c.db, '2027-03-01T13:00:01.000Z');
  const f = { forcar: { agora: '2027-03-01T12:59:59.000Z' } };
  const a = await c.servico.alterar('TST.PEDIDO.CONCLUIR', { identidade: c.quem.equipe, execucao_id: uuid(301), dados: { id: PEDIDO, versao: 1 } }, f);
  const b = await enviar(c, c.quem.aluno, uuid(302), { id: uuid(102), chave_envio: 'chave-ficticia-0002' }, f);
  assert.deepEqual([a.resposta, a.motivo, b.resposta, b.motivo], ['NEGADO', 'SESSAO_INVALIDA', 'NEGADO', 'SESSAO_INVALIDA']);
}));

test('C13c: no instante exato da expiração da sessão e do fim da atribuição, NEGADO (fim exclusivo)', comPedido(async (c) => {
  await relogio(c.db, '2027-03-01T13:00:00.000Z');
  await c.db.prepare(`UPDATE ace_sessoes SET expira_em = '2027-03-01T13:00:00.000Z' WHERE id = '${S.EQUIPE}'`).run();
  const a = await concluir(c, uuid(303), 1, { opcoes: { forcar: { agora: '2027-03-01T12:59:59.000Z' } } });
  assert.deepEqual([a.resposta, a.motivo], ['NEGADO', 'SESSAO_INVALIDA']);
  await c.db.batch([c.db.prepare(`UPDATE ace_sessoes SET expira_em = '2027-03-01T20:00:00.000Z' WHERE id = '${S.EQUIPE}'`), c.db.prepare(`UPDATE ace_atribuicoes SET fim_em = '2027-03-01T13:00:00.000Z' WHERE id = '${A.TST}'`)]);
  const b = await concluir(c, uuid(304), 1, { opcoes: { forcar: { agora: '2027-03-01T12:59:59.000Z' } } });
  assert.deepEqual([b.resposta, b.motivo], ['NEGADO', 'ATRIBUICAO_FORA_DA_VIGENCIA']);
}));

test('C13d: a atribuição começa no instante da decisão (início inclusivo): SUCESSO', comPedido(async (c) => {
  await relogio(c.db, '2027-03-01T13:00:00.000Z');
  await c.db.prepare(`UPDATE ace_atribuicoes SET inicio_em = '2027-03-01T13:00:00.000Z' WHERE id = '${A.TST}'`).run();
  const r = await concluir(c, uuid(305), 1, { opcoes: { forcar: { agora: '2027-03-01T13:00:00.000Z' } } });
  assert.deepEqual([r.resposta, r.instante], ['SUCESSO', '2027-03-01T13:00:00.000Z']);
}));

test('C13e: as mesmas guardas nos caminhos de escrita do núcleo (pes, ace, ins e doc; o envio de sol está no C13b)', comCenario(async (c) => {
  await c.db.prepare(`UPDATE ace_sessoes SET encerrada_em = '${AGORA}', motivo_encerramento = 'SAIDA' WHERE id IN ('${S.EQUIPE}', '${S.GESTOR}', '${S.ALUNO}')`).run();
  const casos = [
    ['PES.PESSOA.SALVAR', c.quem.equipe, { id: uuid(120), nome: 'Pessoa Ficticia Nova' }],
    ['PES.EMAIL.SALVAR', c.quem.equipe, { pessoa_id: P.ALUNO, endereco: 'novo@exemplo.invalid', tipo: 'OUTRO' }],
    ['ACE.ATRIBUICAO.REVOGAR', c.quem.gestor, { id: A.TST, versao: 1, motivo: 'Teste fictício' }],
    ['INS.HABILITACAO.SALVAR', c.quem.equipe, { id: uuid(121), curso_id: uuid(61), codigo_jupiter: '0100', nome: 'Habilitação fictícia', nome_curto: 'Fictícia' }],
    ['DOC.ARQUIVO.RECEBER', c.quem.aluno, { arquivos: [{ id: uuid(122), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', conteudo_base64: Buffer.from('%PDF-1.4 ficticio').toString('base64') }] }],
  ];
  for (const [codigo, quem, dados] of casos) {
    const r = await c.servico.alterar(codigo, { identidade: quem, execucao_id: uuid(310 + casos.findIndex((x) => x[0] === codigo)), dados });
    assert.deepEqual([r.resposta, r.motivo], ['NEGADO', 'SESSAO_INVALIDA'], codigo);
  }
}));

test('C13g: sem o relógio controlado, o instante vem do relógio do banco (entre leituras do mesmo relógio, não a hora do Worker), em UTC com milissegundos, igual na classificação e nas datas gravadas', comPedido(async (c) => {
  await relogio(c.db, null);
  await c.db.prepare(`UPDATE ace_atribuicoes SET inicio_em = '2026-01-01T00:00:00.000Z' WHERE id = '${A.TST}'`).run();
  // Mandato 13 (P3-M12-N-01): a origem é conferida pelo próprio relógio do
  // banco, lido antes e depois do batch; a hora do JavaScript não é limite.
  // A hora do Worker (checagem prévia) fica uma hora atrás, de propósito: o
  // instante da decisão não pode ser ela.
  const relogioDoBanco = async () => (await um(c.db, "SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AS t")).t;
  const doWorker = new Date(Date.now() - 3600e3).toISOString();
  const antes = await relogioDoBanco();
  const r = await concluir(c, uuid(320), 1, { opcoes: { forcar: { agora: doWorker } } });
  const depois = await relogioDoBanco();
  assert.equal(r.resposta, 'SUCESSO'); assert.match(r.instante, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
  assert.ok(antes <= r.instante && r.instante <= depois, `${antes} <= ${r.instante} <= ${depois}`);
  assert.ok(Date.parse(r.instante) - Date.parse(doWorker) > 1800e3, 'o instante não é a hora do Worker');
  assert.equal((await evento(c.db, uuid(320))).ocorrido_em, r.instante);
  assert.equal((await pedido(c.db)).estado_alterado_em, r.instante);
}));

test('ACE-R01 P3: sem identidade emitida pelo teste local, o serviço não escreve nada', comPedido(async (c) => {
  const antes = await retrato(c.db);
  const r = await c.servico.alterar('TST.PEDIDO.CONCLUIR', { identidade: { conta: I.EQUIPE, sessao: S.EQUIPE }, execucao_id: uuid(330), dados: { id: PEDIDO, versao: 1 } });
  assert.deepEqual([r.resposta, r.motivo], ['FALHA', 'IDENTIDADE_NAO_RESOLVIDA']);
  assert.deepEqual(await retrato(c.db), antes);
}));

test('catálogo do código: módulos fictícios ficam fora sem extras e são recusados fora do teste local', async () => {
  const { criarServico } = await import('../../worker/banco/servico.mjs');
  assert.throws(() => criarServico({ env: { ...ENV_TESTE, AMBIENTE: 'homologacao' }, db: {}, extras: [tst, tsx] }), /teste local/);
  const s = criarServico({ env: { ...ENV_TESTE, AMBIENTE: 'homologacao' }, db: {} });
  assert.equal([...s.catalogo.keys()].some((k) => k.startsWith('TST.')), false);
  assert.equal((await s.preparar('PES.PESSOA.SALVAR', { identidade: { conta: I.EQUIPE, sessao: S.EQUIPE }, execucao_id: uuid(1), dados: {} })).motivo, 'IDENTIDADE_NAO_RESOLVIDA');
  assert.equal((await s.preparar('XYZ.NADA.FAZER', { execucao_id: uuid(1) })).motivo, 'OPERACAO_DESCONHECIDA');
});

// ---------------------------------------------------------------- rodada 048
test('SOL-R03 rodada 048: a chave de envio de outra conta é RECUSADA (CHAVE_EM_USO), com evento e sem devolver pedido nem protocolo; a mesma conta repete', comPedido(async (c) => {
  const antes = await retrato(c.db);
  const mesma = await enviar(c, c.quem.aluno, uuid(1210));
  assert.deepEqual([mesma.resposta, mesma.registrado, mesma.entidade, mesma.resultado.protocolo], ['REPETICAO', 'SUCESSO', PEDIDO, 'TST-20271-00001']);
  // Outra conta, sessão válida, mesmo conteúdo (mesma impressão) e mesma chave.
  const outra = await enviar(c, c.quem.dup, uuid(1211));
  assert.deepEqual([outra.resposta, outra.motivo], ['RECUSADO', 'CHAVE_EM_USO']);
  assert.equal(outra.entidade, undefined); assert.equal(outra.resultado, undefined);
  assert.doesNotMatch(JSON.stringify(outra), /TST-20271|00000000-0000-4000-8000-000000000101/);
  // Outra conta com outro conteúdo: a mesma recusa, nunca CHAVE_ENVIO_DIVERGENTE.
  const outraDivergente = await enviar(c, c.quem.dup, uuid(1212), { textos: { OBSERVACOES: 'outro texto' } });
  assert.deepEqual([outraDivergente.resposta, outraDivergente.motivo], ['RECUSADO', 'CHAVE_EM_USO']);
  // A mesma conta com outro conteúdo continua CHAVE_ENVIO_DIVERGENTE.
  const divergente = await enviar(c, c.quem.aluno, uuid(1213), { textos: { OBSERVACOES: 'outro texto' } });
  assert.deepEqual([divergente.resposta, divergente.motivo], ['RECUSADO', 'CHAVE_ENVIO_DIVERGENTE']);
  const depois = await retrato(c.db);
  assert.deepEqual([depois.pedidos, depois.sequencias, depois.tarefas, depois.mensagens, depois.marcas], [antes.pedidos, antes.sequencias, antes.tarefas, antes.mensagens, 0]);
  const eventos = await sql(c.db, "SELECT resultado, motivo_codigo, ator_identidade_id, entidade_id, json_extract(detalhe_json, '$.execucao_pedida') AS pedida FROM aud_eventos WHERE motivo_codigo IN ('CHAVE_EM_USO', 'CHAVE_ENVIO_DIVERGENTE') ORDER BY seq");
  assert.deepEqual(eventos.map((e) => [e.resultado, e.motivo_codigo, e.ator_identidade_id, e.pedida]), [['RECUSADO', 'CHAVE_EM_USO', I.DUP, uuid(1211)], ['RECUSADO', 'CHAVE_EM_USO', I.DUP, uuid(1212)], ['RECUSADO', 'CHAVE_ENVIO_DIVERGENTE', I.ALUNO, uuid(1213)]]);
  assert.equal(await evento(c.db, uuid(1211)), null, 'a recusa vai na chave nova, que aponta a pedida');
}));

test('SOL-R03 rodada 048 em corrida: a mesma chave por duas contas ao mesmo tempo dá um pedido e uma recusa CHAVE_EM_USO', comCenario(async (c) => {
  const [a, b] = await Promise.all([enviar(c, c.quem.aluno, uuid(1220)), enviar(c, c.quem.dup, uuid(1221))]);
  const respostas = [a, b].map((r) => `${r.resposta}${r.motivo ? `/${r.motivo}` : ''}`).sort();
  assert.deepEqual(respostas, ['RECUSADO/CHAVE_EM_USO', 'SUCESSO']);
  const r = await retrato(c.db);
  assert.equal(r.pedidos, 1); assert.equal(JSON.parse(r.sequencias)[0].ultimo_numero, 1); assert.equal(r.marcas, 0);
}));

test('ACE-R09 rodada 048: a classe da operação em ace_operacoes diferente da do código recusa no batch, mesmo mudada depois da preparação', comCenario(async (c) => {
  // Divergência já presente: recusada na checagem prévia, sem pedido.
  await c.db.prepare("UPDATE ace_operacoes SET exige = 'PERFIL' WHERE codigo = 'TST.PEDIDO.ENVIAR'").run();
  const previa = await enviar(c, c.quem.aluno, uuid(1230));
  assert.deepEqual([previa.resposta, previa.motivo, previa.antesDoBatch], ['NEGADO', 'OPERACAO_DIVERGENTE_DO_CATALOGO', true]);
  assert.equal((await retrato(c.db)).pedidos, 0);
  // Divergência entre a preparação e o batch: o batch recusa, nada nasce.
  await c.db.prepare("UPDATE ace_operacoes SET exige = 'CONTA_INSTITUCIONAL' WHERE codigo = 'TST.PEDIDO.ENVIAR'").run();
  for (const [n, mudanca] of [[1231, "exige = 'PERFIL'"], [1232, "natureza = 'MANUTENCAO'"]]) {
    const pl = await preparar(c, 'TST.PEDIDO.ENVIAR', c.quem.aluno, uuid(n), { id: PEDIDO, chave_envio: 'chave-ficticia-0001', periodo: '20271', textos: { OBSERVACOES: 'texto fictício' } });
    assert.ok(pl.plano);
    await c.db.prepare(`UPDATE ace_operacoes SET ${mudanca} WHERE codigo = 'TST.PEDIDO.ENVIAR'`).run();
    const r = await c.servico.executar(pl.plano);
    assert.deepEqual([r.resposta, r.motivo, r.falsas], ['NEGADO', 'OPERACAO_DIVERGENTE_DO_CATALOGO', ['operacao_conforme']], mudanca);
    const depois = await retrato(c.db);
    assert.deepEqual([depois.pedidos, depois.tarefas, depois.marcas], [0, 0, 0]);
    assert.equal((await evento(c.db, uuid(n))).motivo_codigo, 'OPERACAO_DIVERGENTE_DO_CATALOGO');
    await c.db.prepare("UPDATE ace_operacoes SET exige = 'CONTA_INSTITUCIONAL', natureza = 'ALTERACAO' WHERE codigo = 'TST.PEDIDO.ENVIAR'").run();
  }
  // Classe PERFIL: o módulo dono trocado no banco também recusa no batch.
  assert.equal((await enviar(c, c.quem.aluno, uuid(1233))).resposta, 'SUCESSO');
  const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', c.quem.equipe, uuid(1234), { id: PEDIDO, versao: 1 });
  await c.db.prepare("UPDATE ace_operacoes SET exige = 'CONTA_INSTITUCIONAL' WHERE codigo = 'TST.PEDIDO.CONCLUIR'").run();
  const r = await c.servico.executar(pl.plano);
  assert.deepEqual([r.resposta, r.motivo], ['NEGADO', 'OPERACAO_DIVERGENTE_DO_CATALOGO']);
  assert.equal((await pedido(c.db)).estado_codigo, 'RECEBIDO');
}));

test('ACE-R09 rodada 048: a preparação escolhe a atribuição válida quando convive com uma candidata futura ou fora do escopo; o batch revalida', comCenario(async (c) => {
  // Candidata futura em outro módulo cujo perfil inclui a operação.
  await enviar(c, c.quem.sem, uuid(1240), { id: uuid(1180), chave_envio: 'chave-ficticia-sel', nome_informado: 'Pessoa Ficticia Sete' });
  await c.db.batch([
    c.db.prepare("INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES ('tst', 'ADMINISTRADOR', 'SOL.IDENTIFICACAO.DECIDIR'), ('pes', 'ADMINISTRADOR', 'TST.PEDIDO.CONCLUIR')"),
    c.db.prepare(`UPDATE ace_atribuicoes SET inicio_em = '2027-06-01T00:00:00.000Z' WHERE id = '${A.TST}'`),
  ]);
  const d = await c.servico.alterar('SOL.IDENTIFICACAO.DECIDIR', { identidade: c.quem.equipe, execucao_id: uuid(1241), dados: { id: uuid(1181), solicitacao_id: uuid(1180), decisao: 'VINCULADA', pessoa_id: P.OUTRA, versao: 1 } });
  assert.equal(d.resposta, 'SUCESSO', JSON.stringify(d));
  assert.equal((await evento(c.db, uuid(1241))).perfil_codigo, 'ADMINISTRADOR');
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_eventos WHERE resultado = ?1', 'NEGADO')).n, 0);
  // Candidata fora do escopo do recurso: A.TST (de volta vigente) não alcança o
  // pedido RESERVADO; A.PES, com a observação RESERVADOS, alcança.
  await c.db.batch([
    c.db.prepare(`UPDATE ace_atribuicoes SET inicio_em = '2027-02-01T00:00:00.000Z' WHERE id = '${A.TST}'`),
    c.db.prepare(`UPDATE ace_atribuicoes SET observacao = 'RESERVADOS' WHERE id = '${A.PES}'`),
  ]);
  await enviar(c, c.quem.aluno, uuid(1242), { detalhe: 'RESERVADO' });
  const pl = await preparar(c, 'TST.PEDIDO.CONCLUIR', c.quem.equipe, uuid(1243), { id: PEDIDO, versao: 1 });
  assert.equal(pl.plano?.uw.p.atribuicao, A.PES, JSON.stringify(pl));
  // Revogada depois da preparação: o batch recusa (ACE-R09), sem efeito.
  await c.db.prepare(`UPDATE ace_atribuicoes SET revogada_em = '${AGORA}', revogada_por_pessoa_id = '${P.GESTOR}', motivo_revogacao = 'Revogação fictícia' WHERE id = '${A.PES}'`).run();
  const revogada = await c.servico.executar(pl.plano);
  assert.deepEqual([revogada.resposta, revogada.motivo], ['NEGADO', 'ATRIBUICAO_REVOGADA']);
  assert.equal((await pedido(c.db)).estado_codigo, 'RECEBIDO');
  // Sem candidata válida: a recusa aponta a condição da mais recente.
  const semValida = await concluir(c, uuid(1244));
  assert.deepEqual([semValida.resposta, semValida.motivo], ['NEGADO', 'FORA_DO_ESCOPO']);
  // Com a candidata válida de volta, a conclusão passa pela A.PES.
  await c.db.prepare(`INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, observacao, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${uuid(1190)}', '${P.EQUIPE}', 'pes', 'ADMINISTRADOR', 'RESERVADOS', '2027-02-01T00:00:00.000Z', '${AGORA}', '${P.GESTOR}')`).run();
  const ok = await concluir(c, uuid(1245));
  assert.equal(ok.resposta, 'SUCESSO', JSON.stringify(ok));
  assert.equal((await pedido(c.db)).estado_codigo, 'CONCLUIDO');
}));
