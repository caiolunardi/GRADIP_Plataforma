// Pacote P3, mandato 09 (D-045): autorização no servidor por operação, perfil
// e recurso, pela API com sessão real (cookie do login fictício). A checagem
// prévia só forma a resposta; a guarda do batch decide (ACE-R09). DP-02: a
// conta de setor só lê, no escopo da unidade, e nenhuma escrita dela passa,
// nem com uma atribuição de escrita dada por engano. C12 e C13 pela API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import { cenarioP3, pedir, entrar } from './apoio/p3.mjs';
import { AGORA, INICIO, I, P, A, UNIDADE, CURSO, uuid, um, sql } from './apoio/cenario.mjs';
import { autorizacaoPerfil, autorizacaoConta } from '../../worker/banco/unidade.mjs';

const comP3 = (fn) => async () => { const c = await cenarioP3(); try { await fn(c); } finally { await c.fechar(); } };
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const op = (c, codigo, cookie, exec, dados) => pedir(c.api, 'POST', `/api/operacoes/${codigo}`, { corpo: { execucao_id: exec, dados }, cookie });
const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const LOGIN = { equipe: { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' }, leitor: { sub: 'sub-ficticio-5', email: 'cinco@exemplo.invalid' }, setor: { sub: 'sub-ficticio-6', email: 'sem@exemplo.invalid' }, gestor: { sub: 'sub-ficticio-3', email: 'tres@exemplo.invalid' } };
const SALVAR = (versao = 1) => ({ id: P.OUTRA, nome: 'Pessoa Ficticia Seis Corrigida', versao });
const nomeDaOutra = async (db) => (await um(db, 'SELECT nome FROM pes_pessoas WHERE id = ?1', P.OUTRA)).nome;

// Conta de setor: a conta pendente I.SEM vinculada à unidade pela equipe
// (ACE.IDENTIDADE.VINCULAR), com LEITOR em pes e, por engano, ADMINISTRADOR em ins.
async function contaDeSetor(c) {
  const v = await c.servico.alterar('ACE.IDENTIDADE.VINCULAR', { identidade: c.quem.gestor, execucao_id: uuid(800), dados: { id: I.SEM, unidade_id: UNIDADE, versao: 1 } });
  assert.equal(v.resposta, 'SUCESSO', JSON.stringify(v));
  await c.db.batch([
    c.db.prepare("INSERT INTO ace_atribuicoes (id, unidade_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'pes', 'LEITOR', ?3, ?3, ?4)").bind(uuid(801), UNIDADE, INICIO, P.GESTOR),
    c.db.prepare("INSERT INTO ace_atribuicoes (id, unidade_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'ins', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(802), UNIDADE, INICIO, P.GESTOR),
    // A pessoa P.ALUNO tem vínculo ativo na unidade; P.OUTRA, não.
    c.db.prepare("INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, unidade_id, origem, registrado_em) VALUES (?1, ?2, 'SERVIDOR', ?3, 'EQUIPE', ?4)").bind(uuid(803), P.ALUNO, UNIDADE, INICIO),
  ]);
  return (await entrar(c, LOGIN.setor)).enviar;
}

test('ACE-R09 matriz de recusas pela API: perfil sem a operação, atribuição revogada ou vencida, conta bloqueada, sessão encerrada ou expirada; nada grava, a recusa fica com o instante', comP3(async (c) => {
  await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'pes', 'LEITOR', ?3, ?3, ?4)").bind(uuid(810), P.LEITOR, INICIO, P.GESTOR).run();
  const leitor = (await entrar(c, LOGIN.leitor)).enviar;
  const equipe = async () => (await entrar(c, LOGIN.equipe)).enviar;
  const casos = [
    ['perfil sem a operação (LEITOR)', async () => leitor, 'PERFIL_SEM_OPERACAO'],
    ['atribuição revogada', async () => { const k = await equipe(); await c.db.prepare("UPDATE ace_atribuicoes SET revogada_em = ?1, revogada_por_pessoa_id = ?2, motivo_revogacao = 'Revogação fictícia.' WHERE id = ?3").bind(AGORA, P.GESTOR, A.PES).run(); return k; }, 'PERFIL_SEM_OPERACAO', async () => c.db.prepare('UPDATE ace_atribuicoes SET revogada_em = NULL, revogada_por_pessoa_id = NULL, motivo_revogacao = NULL WHERE id = ?1').bind(A.PES).run()],
    ['atribuição vencida', async () => { const k = await equipe(); await c.db.prepare("UPDATE ace_atribuicoes SET fim_em = '2027-03-01T11:00:00.000Z' WHERE id = ?1").bind(A.PES).run(); return k; }, 'ATRIBUICAO_FORA_DA_VIGENCIA', async () => c.db.prepare('UPDATE ace_atribuicoes SET fim_em = NULL WHERE id = ?1').bind(A.PES).run()],
    ['conta bloqueada, sessão ainda aberta', async () => { const k = await equipe(); await c.db.prepare("UPDATE ace_identidades SET bloqueada_em = ?1, bloqueio_motivo = 'Bloqueio fictício.' WHERE id = ?2").bind(AGORA, I.EQUIPE).run(); return k; }, 'CONTA_BLOQUEADA', async () => c.db.prepare('UPDATE ace_identidades SET bloqueada_em = NULL, bloqueio_motivo = NULL WHERE id = ?1').bind(I.EQUIPE).run()],
    ['sessão encerrada (saída)', async () => { const k = await equipe(); await pedir(c.api, 'DELETE', '/api/sessao', { cookie: k }); return k; }, 'SESSAO_INVALIDA'],
    ['sessão expirada (relógio no fim exclusivo dos 480 min)', async () => { const k = await equipe(); await c.mover(mais(AGORA, 480 * 60000)); return k; }, 'SESSAO_INVALIDA', async () => c.mover(AGORA)],
  ];
  let n = 820;
  for (const [nome, preparar, motivo, desfazer] of casos) {
    const cookie = await preparar();
    const antes = (await um(c.db, 'SELECT count(*) AS n FROM aud_alteracoes')).n;
    const r = await op(c, 'PES.PESSOA.SALVAR', cookie, uuid(++n), SALVAR());
    assert.deepEqual([r.status, r.corpo.resposta, r.corpo.motivo], [403, 'NEGADO', motivo], nome);
    assert.equal(await nomeDaOutra(c.db), 'Pessoa Ficticia Seis', nome);
    assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_alteracoes')).n, antes, nome);
    const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(n));
    assert.deepEqual([e.operacao_codigo, e.resultado, e.motivo_codigo, e.ocorrido_em, e.canal], ['ACE.ACESSO.NEGAR', 'NEGADO', motivo, c.relogioW.agora, 'API'], nome);
    registrar({ suite: 'autorizacao', caso: nome, operacao: 'PES.PESSOA.SALVAR', esperado: motivo, obtido: r.corpo.motivo, http: r.status, evento: e.motivo_codigo, gravou_negocio: false });
    if (desfazer) await desfazer();
  }
  // Controle positivo com a mesma operação.
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  const ok = await op(c, 'PES.PESSOA.SALVAR', await equipe(), uuid(++n), SALVAR());
  assert.equal(ok.corpo.resposta, 'SUCESSO', JSON.stringify(ok.corpo));
  assert.equal(await nomeDaOutra(c.db), 'Pessoa Ficticia Seis Corrigida');
}));

test('DP-02: conta de setor não escreve, nem com atribuição de ADMINISTRADOR dada por engano; a recusa CONTA_DE_SETOR fica auditada', comP3(async (c) => {
  const setor = await contaDeSetor(c);
  const antes = await sql(c.db, 'SELECT count(*) AS n FROM ins_habilitacoes');
  const r = await op(c, 'INS.HABILITACAO.SALVAR', setor, uuid(830), { id: uuid(831), curso_id: CURSO, codigo_jupiter: null, nome: 'Habilitação Fictícia Nova', nome_curto: 'Fictícia' });
  assert.deepEqual([r.status, r.corpo.resposta, r.corpo.motivo], [403, 'NEGADO', 'CONTA_DE_SETOR'], JSON.stringify(r.corpo));
  assert.deepEqual(await sql(c.db, 'SELECT count(*) AS n FROM ins_habilitacoes'), antes);
  const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(830));
  assert.deepEqual([e.operacao_codigo, e.motivo_codigo, e.ator_identidade_id, e.ator_pessoa_id, JSON.parse(e.detalhe_json).operacao], ['ACE.ACESSO.NEGAR', 'CONTA_DE_SETOR', I.SEM, null, 'INS.HABILITACAO.SALVAR']);
  // A escrita de pes (só LEITOR) também não passa.
  assert.equal((await op(c, 'PES.PESSOA.SALVAR', setor, uuid(832), SALVAR())).corpo.motivo, 'PERFIL_SEM_OPERACAO');
  registrar({ suite: 'autorizacao', caso: 'DP-02 conta de setor com ADMINISTRADOR por engano', operacao: 'INS.HABILITACAO.SALVAR', esperado: 'CONTA_DE_SETOR', obtido: r.corpo.motivo, http: r.status, evento: e.motivo_codigo, gravou_negocio: false });
}));

test('DP-02 ACE-R09: a guarda do batch recusa CONTA_DE_SETOR mesmo quando a conta vira de setor depois da checagem prévia', comP3(async (c) => {
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  const pl = await c.servico.preparar('PES.PESSOA.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(840), dados: SALVAR() });
  assert.ok(pl.plano, JSON.stringify(pl));
  // Estado errado de propósito: a conta pessoal passa a apontar uma unidade
  // (a constraint só impede pessoa e unidade juntas; aqui a pessoa sai).
  await c.db.prepare("UPDATE ace_identidades SET pessoa_id = NULL, unidade_id = ?1, vinculacao = 'MANUAL' WHERE id = ?2").bind(UNIDADE, I.EQUIPE).run();
  await c.db.prepare("UPDATE ace_atribuicoes SET pessoa_id = NULL, unidade_id = ?1 WHERE id = ?2").bind(UNIDADE, A.PES).run();
  const r = await c.servico.executar(pl.plano);
  assert.deepEqual([r.resposta, r.motivo], ['NEGADO', 'CONTA_DE_SETOR']);
  assert.equal(await nomeDaOutra(c.db), 'Pessoa Ficticia Seis');
  assert.equal((await um(c.db, 'SELECT motivo_codigo FROM aud_eventos WHERE execucao_id = ?1', uuid(840))).motivo_codigo, 'CONTA_DE_SETOR');
}));

test('DP-02: a guarda de toda operação de escrita de perfil ou de conta tem a condição conta_pessoal; a de leitura, não', comP3(async (c) => {
  const escrita = []; const leitura = [];
  for (const [codigo, def] of c.servico.catalogo) {
    if (def.exige !== 'PERFIL' && def.exige !== 'CONTA_INSTITUCIONAL') continue;
    const classe = { modulo: def.modulo, natureza: def.natureza };
    const auth = def.exige === 'PERFIL' ? autorizacaoPerfil(codigo, def.escopo, classe) : autorizacaoConta(codigo, def.titular, classe);
    const tem = auth.some(([nome]) => nome === 'conta_pessoal');
    (['ALTERACAO', 'MANUTENCAO'].includes(def.natureza) ? escrita : leitura).push([codigo, tem]);
  }
  assert.ok(escrita.length >= 20, `${escrita.length} operações de escrita`);
  assert.deepEqual(escrita.filter(([, t]) => !t), []);
  assert.deepEqual(leitura.filter(([, t]) => t), []);
}));

test('DP-02: a conta de setor lê só as pessoas com vínculo ativo na unidade (ficha e busca)', comP3(async (c) => {
  const setor = await contaDeSetor(c);
  const dentro = await op(c, 'PES.PESSOA.ABRIR', setor, uuid(850), { id: P.ALUNO });
  assert.deepEqual([dentro.status, dentro.corpo.resultado.id], [200, P.ALUNO]);
  const fora = await op(c, 'PES.PESSOA.ABRIR', setor, uuid(851), { id: P.OUTRA });
  assert.deepEqual([fora.status, fora.corpo.motivo, fora.corpo.resultado], [403, 'FORA_DO_ESCOPO', undefined]);
  const busca = await op(c, 'PES.PESSOA.BUSCAR', setor, uuid(852), { termo: 'Pessoa Ficticia' });
  assert.deepEqual(busca.corpo.resultado.pessoas.map((p) => p.id), [P.ALUNO]);
  const e = await um(c.db, 'SELECT detalhe_json FROM aud_eventos WHERE execucao_id = ?1', uuid(852));
  assert.equal(JSON.parse(e.detalhe_json).resultados, 1);
  // A equipe (conta pessoal) vê todas.
  const equipe = (await entrar(c, LOGIN.equipe)).enviar;
  assert.equal((await op(c, 'PES.PESSOA.BUSCAR', equipe, uuid(853), { termo: 'Pessoa Ficticia' })).corpo.resultado.total, 6);
  registrar({ suite: 'autorizacao', caso: 'DP-02 escopo da unidade na ficha', operacao: 'PES.PESSOA.ABRIR', esperado: 'FORA_DO_ESCOPO', obtido: fora.corpo.motivo, http: fora.status, evento: 'FORA_DO_ESCOPO', gravou_negocio: false });
}));

// Batch com a mudança entre a checagem prévia e o lote: o banco do teste
// chama `acao` antes do primeiro batch grande (o da unidade de trabalho).
function comMudancaAntesDoBatch(c) {
  const entre = { acao: null };
  const db = new Proxy(c.db, { get(t, k) {
    if (k === 'batch') return async (st) => { if (entre.acao && st.length > 5) { const a = entre.acao; entre.acao = null; await a(); } return t.batch(st); };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
  } });
  return { db, entre };
}

test('C12 pela API: a atribuição revogada entre a checagem prévia e o batch é NEGADA no batch (ATRIBUICAO_REVOGADA); só o evento entra', async () => {
  const { criarApi } = await import('../../worker/banco/api.mjs');
  const { criarVerificador } = await import('../../worker/banco/google.mjs');
  const tst = await import('./apoio/modulo_tst.mjs');
  const c = await cenarioP3();
  try {
    const cookie = (await entrar(c, LOGIN.equipe)).enviar;
    await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
    const { db, entre } = comMudancaAntesDoBatch(c);
    const api = criarApi({ env: c.env, db, extras: [tst.tst, tst.tsx], verificador: criarVerificador({ buscar: c.g.buscar, agora: () => Date.parse(AGORA) }), agora: () => AGORA, novoUuid: (() => { let n = 70000; return () => uuid(++n); })() });
    entre.acao = () => c.db.prepare("UPDATE ace_atribuicoes SET revogada_em = ?1, revogada_por_pessoa_id = ?2, motivo_revogacao = 'Revogação entre a checagem e o batch.' WHERE id = ?3").bind(AGORA, P.GESTOR, A.PES).run();
    const r = await pedir(api, 'POST', '/api/operacoes/PES.PESSOA.SALVAR', { corpo: { execucao_id: uuid(860), dados: SALVAR() }, cookie });
    assert.deepEqual([r.status, r.corpo.resposta, r.corpo.motivo], [403, 'NEGADO', 'ATRIBUICAO_REVOGADA']);
    assert.equal(await nomeDaOutra(c.db), 'Pessoa Ficticia Seis');
    const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(860));
    assert.deepEqual([e.motivo_codigo, JSON.parse(e.detalhe_json).condicoes_falsas, e.perfil_codigo], ['ATRIBUICAO_REVOGADA', ['atribuicao_nao_revogada'], null]);
    registrar({ suite: 'autorizacao', caso: 'C12 revogação entre checagem prévia e batch (API)', operacao: 'PES.PESSOA.SALVAR', esperado: 'ATRIBUICAO_REVOGADA', obtido: r.corpo.motivo, http: r.status, evento: e.motivo_codigo, gravou_negocio: false });
  } finally { await c.fechar(); }
});

test('C13 pela API: a atribuição termina às 12:00:00 e a sessão às 12:00:00; checagem prévia às 11:59:59 (Worker) e decisão às 12:00:01 (banco): NEGADO no batch', comP3(async (c) => {
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  await c.mover('2027-03-01T08:00:00.000Z');
  const cookie = (await entrar(c, LOGIN.equipe)).enviar;
  await c.db.prepare("UPDATE ace_atribuicoes SET fim_em = '2027-03-01T12:00:00.000Z' WHERE id = ?1").bind(A.PES).run();
  await c.mover('2027-03-01T12:00:01.000Z');
  c.moverWorker('2027-03-01T11:59:59.000Z');
  const r = await op(c, 'PES.PESSOA.SALVAR', cookie, uuid(870), SALVAR());
  assert.deepEqual([r.status, r.corpo.motivo, r.corpo.instante], [403, 'ATRIBUICAO_FORA_DA_VIGENCIA', '2027-03-01T12:00:01.000Z']);
  const e = await um(c.db, 'SELECT ocorrido_em, detalhe_json FROM aud_eventos WHERE execucao_id = ?1', uuid(870));
  assert.equal(e.ocorrido_em, '2027-03-01T12:00:01.000Z');
  assert.equal(JSON.parse(e.detalhe_json).etapa, undefined, 'recusa do batch, não da checagem prévia');
  // Sessão que expira entre a checagem e a decisão.
  await c.db.prepare('UPDATE ace_atribuicoes SET fim_em = NULL WHERE id = ?1').bind(A.PES).run();
  await c.db.prepare("UPDATE ace_sessoes SET expira_em = '2027-03-01T12:00:00.000Z' WHERE identidade_id = ?1 AND encerrada_em IS NULL").bind(I.EQUIPE).run();
  const s = await op(c, 'PES.PESSOA.SALVAR', cookie, uuid(871), SALVAR());
  assert.deepEqual([s.status, s.corpo.motivo], [403, 'SESSAO_INVALIDA']);
  assert.equal(await nomeDaOutra(c.db), 'Pessoa Ficticia Seis');
  registrar({ suite: 'autorizacao', caso: 'C13 vencimento entre checagem prévia (Worker) e batch (banco), API', operacao: 'PES.PESSOA.SALVAR', esperado: 'ATRIBUICAO_FORA_DA_VIGENCIA e SESSAO_INVALIDA', obtido: `${r.corpo.motivo} e ${s.corpo.motivo}`, http: r.status, evento: 'ATRIBUICAO_FORA_DA_VIGENCIA', gravou_negocio: false });
}));
