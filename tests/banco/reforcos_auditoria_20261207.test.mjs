// Reforços pedidos pelo responsável em 07/12/2026 sobre os informativos da
// auditoria de segurança e do banco (docs/auditorias/seguranca-banco-20261207):
//   I-2: o Worker confere a forma dos ids do Drive que o adaptador devolve;
//   I-1: gatilhos contra alterar ou apagar os registros "só inserção"
//        (migration 0072);
//   E-7: as rotinas agendadas do portal cabem no limite de CPU do plano Free.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { operacoes as operacoesInt } from '../../worker/banco/modulos/int.mjs';
import { prepararDip, regrasDip } from './apoio/diplomas.mjs';
import { um, falha, uuid, AGORA, CHAVE_FICTICIA } from './apoio/cenario.mjs';
import { cenarioP3, ENV_P3, entrar, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { CRON_FREQUENTE, CRON_DIARIO } from '../../worker/banco/rotinas.mjs';
import { rotinasDoPortal, MARCA_REAL, SELO_DO_PORTAL } from '../../laboratorio/trt-demo/worker.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

test('I-2: INT.TAREFA.CONCLUIR recusa id do Drive fora da forma no retorno', () => {
  const concluir = operacoesInt.find((o) => o.codigo === 'INT.TAREFA.CONCLUIR');
  const base = { tarefa_id: '00000000-0000-4000-8000-000000000001', reserva_id: '00000000-0000-4000-8000-000000000002', resultado: 'SUCESSO' };
  for (const campo of ['drive_pasta_id', 'drive_arquivo_id']) {
    for (const ruim of ["abc' or name contains '", 'javascript:alert(1)', 'curto', 'x'.repeat(201), 12345678901, null, '']) {
      assert.deepEqual(concluir.validar({ ...base, retorno: { [campo]: ruim, sha256: 'ab'.repeat(32) } }), { motivo: 'CAMPO_INVALIDO', campo: `retorno.${campo}` }, `${campo}=${ruim}`);
    }
    assert.equal(concluir.validar({ ...base, retorno: { [campo]: 'arquivo-ficticio_0123456789', sha256: 'ab'.repeat(32) } }), null);
  }
  // Os outros tipos (e-mail, âncora, conferência) não trazem id do Drive.
  assert.equal(concluir.validar({ ...base, retorno: { gmail_mensagem_id: 'mensagem-ficticia' } }), null);
  assert.equal(concluir.validar({ ...base, retorno: { evento_seq: 10, hash: 'ab'.repeat(32) } }), null);
  assert.equal(concluir.validar({ ...base, resultado: 'FALHA_DEFINITIVA', erro: { codigo: 'ARQUIVO_AUSENTE' } }), null);
});

const SO_INCLUSAO = ['col_versoes', 'col_versao_habilitacoes', 'col_documentos', 'dip_encaminhamentos', 'dip_comunicacoes', 'dip_notas', 'rc_revisoes',
  'ec_cargas', 'ec_historico', 'ec_importacoes', 'ec_importacao_curriculos', 'ec_alteracoes_importacao', 'ec_importacao_partes'];
const SO_SEM_ALTERACAO = ['sol_eventos', 'sol_notas', 'sol_decisoes_identificacao'];

test('I-1: toda tabela anotada "só inserção" e "exclusão nunca" tem os gatilhos, menos as exceções registradas', () => {
  const ddl = readFileSync(join(RAIZ, 'migrations', '0072_aud_imutabilidade.sql'), 'utf8');
  const anotadas = [];
  const pasta = join(RAIZ, 'migrations');
  for (const f of readdirSync(pasta).filter((n) => n.endsWith('.sql'))) {
    for (const m of readFileSync(join(pasta, f), 'utf8').matchAll(/-- @tabela (\w+)\n((?:--.*\n)+)/g)) {
      if (/-- @alteracao Só inserção/.test(m[2]) && /-- @exclusao Nunca/.test(m[2])) anotadas.push(m[1]);
    }
  }
  // A trilha já tinha gatilhos (0006); sol_notificacoes é alterada pelos
  // testes de prazo e fica de fora; os três do núcleo de pedidos só contra
  // alteração (a importação de pessoas apaga os pedidos de teste).
  const DA_0083 = ['ate_previsoes', 'ate_cobrancas', 'ate_prazos_historico', 'ate_avaliacoes', 'ate_avisos_setor', 'ate_resumos', 'cha_entradas', 'cha_mensagens', 'cha_mensagem_documentos', 'cha_internos_documentos', 'cha_notas_internas', 'cha_eventos', 'cha_classificacoes', 'cha_notificacoes', 'cha_pastas', 'cha_mensagem_prontas', 'cha_verificacoes'];
  const cobertas = new Set([...DA_0083, ...SO_INCLUSAO, ...SO_SEM_ALTERACAO, 'aud_eventos', 'aud_selos', 'aud_alteracoes', 'sis_migracoes_registro', 'sol_notificacoes', 'ate_historico', 'ate_lotes', 'ate_movimentos', 'ate_viradas']);
  // Tabela posterior à 0072: os dois gatilhos vêm na própria migration (0081 a 0083).
  for (const [arquivo, tabelas] of [['0081_ate_cargos_e_configuracao.sql', ['ate_historico']], ['0082_ate_responsabilidade.sql', ['ate_lotes', 'ate_movimentos', 'ate_viradas', 'ate_avisos']], ['0083_cha_chamados.sql', DA_0083]]) {
    const ate = readFileSync(join(RAIZ, 'migrations', arquivo), 'utf8');
    for (const tb of tabelas) for (const [nome, quando] of [['sem_alteracao', 'UPDATE'], ['sem_exclusao', 'DELETE']]) assert.match(ate, new RegExp(`CREATE TRIGGER ${tb}_${nome} BEFORE ${quando} ON ${tb}\\s+BEGIN SELECT RAISE\\(ABORT, '${tb} aceita só inclusão'\\); END;`));
  }
  assert.ok(anotadas.length >= 20, anotadas.join(','));
  assert.deepEqual(anotadas.filter((t) => !cobertas.has(t)), []);
  for (const t of SO_INCLUSAO) {
    assert.match(ddl, new RegExp(`CREATE TRIGGER ${t}_sem_alteracao BEFORE UPDATE ON ${t} BEGIN SELECT RAISE\\(ABORT, '${t} aceita só inclusão'\\); END;`));
    assert.match(ddl, new RegExp(`CREATE TRIGGER ${t}_sem_exclusao BEFORE DELETE ON ${t} BEGIN SELECT RAISE\\(ABORT, '${t} aceita só inclusão'\\); END;`));
  }
  for (const t of SO_SEM_ALTERACAO) {
    assert.match(ddl, new RegExp(`CREATE TRIGGER ${t}_sem_alteracao BEFORE UPDATE ON ${t} `));
    assert.doesNotMatch(ddl, new RegExp(`${t}_sem_exclusao`));
  }
});

test('I-1: no D1 local, o pedido da Colação e o encaminhamento a Diplomas não aceitam alteração nem exclusão', { timeout: 300000 }, async (t) => {
  const c = await prepararDip(t);
  await regrasDip(c);
  const gatilhos = new Set((await c.db.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all()).results.map((r) => r.name));
  for (const tb of SO_INCLUSAO) { assert.ok(gatilhos.has(`${tb}_sem_alteracao`), tb); assert.ok(gatilhos.has(`${tb}_sem_exclusao`), tb); }
  for (const tb of SO_SEM_ALTERACAO) { assert.ok(gatilhos.has(`${tb}_sem_alteracao`), tb); assert.ok(!gatilhos.has(`${tb}_sem_exclusao`), tb); }
  const comLinhas = [];
  for (const tb of [...SO_INCLUSAO, ...SO_SEM_ALTERACAO]) {
    const n = (await um(c.db, `SELECT count(*) AS n FROM ${tb}`)).n;
    if (!n) continue;
    comLinhas.push(tb);
    const coluna = (await c.db.prepare(`SELECT name FROM pragma_table_info('${tb}') ORDER BY cid LIMIT 1`).first()).name;
    assert.match(String(await falha(c.db, `UPDATE ${tb} SET ${coluna} = ${coluna}`)), new RegExp(`${tb} aceita só inclusão`), `UPDATE ${tb}`);
    if (SO_INCLUSAO.includes(tb)) assert.match(String(await falha(c.db, `DELETE FROM ${tb}`)), new RegExp(`${tb} aceita só inclusão`), `DELETE ${tb}`);
    assert.equal((await um(c.db, `SELECT count(*) AS n FROM ${tb}`)).n, n, tb);
  }
  // O envio da Colação e o encaminhamento a Diplomas passam por estas.
  for (const tb of ['col_versoes', 'col_versao_habilitacoes', 'col_documentos', 'dip_encaminhamentos', 'sol_eventos']) assert.ok(comLinhas.includes(tb), `${tb} sem linhas: ${comLinhas.join(',')}`);
});

test('E-7: cada execução agendada do portal faz pouco — sessões vencidas primeiro e um lote pequeno de selos', { timeout: 300000 }, async (t) => {
  const c = await cenarioP3({ env: ENV_P3 }); t.after(() => c.fechar());
  assert.equal((await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).status, 200);
  await c.db.exec('CREATE TABLE IF NOT EXISTS demo_congregacao (id INTEGER PRIMARY KEY, marca TEXT NOT NULL)');
  await c.db.prepare('INSERT INTO demo_congregacao (id, marca) VALUES (1, ?1)').bind(MARCA_REAL).run();
  // Uma fila de eventos sem selo, como a acumulada desde a abertura do portal.
  const st = [];
  for (let j = 0; j < 60; j++) st.push(c.db.prepare("INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal) VALUES (?1, ?2, 'ACE.SESSOES.EXPIRAR', 'SUCESSO', 'ROTINA_AGENDADA')").bind(uuid(760000 + j), AGORA));
  await c.db.batch(st);
  const env = { BANCO: c.db, PORTAL_REAL: '1', DEMO_PORTAL: 'EQUIPE', AMBIENTE: MARCA_REAL, IMPRESSAO_CHAVE: CHAVE_FICTICIA };
  await c.mover('2027-03-02T01:00:00.000Z');
  const selosAntes = (await um(c.db, 'SELECT count(*) AS n FROM aud_selos')).n;
  const f = await rotinasDoPortal(CRON_FREQUENTE, env, () => '2027-03-02T01:00:00.000Z');
  assert.deepEqual(f.resultados.map((r) => [r.operacao, r.resposta]), [['ACE.SESSOES.EXPIRAR', 'SUCESSO'], ['AUD.SELO.GERAR', 'SUCESSO']]);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_selos')).n - selosAntes, SELO_DO_PORTAL.lote);
  // A diária não sela sem as rotinas de integração.
  const d = await rotinasDoPortal(CRON_DIARIO, env, () => '2027-03-02T01:00:00.000Z');
  assert.deepEqual(d.resultados.map((r) => r.operacao), ['DOC.BILHETES.ENCERRAR', 'AUD.NAVEGACAO.EXPURGAR']);
  // Com os anexos abertos (ENVIO_DIRETO=1), a diária confere o Drive (08/12/2026), sem âncora nem selo.
  const comAnexos = await rotinasDoPortal(CRON_DIARIO, { ...env, ENVIO_DIRETO: '1' }, () => '2027-03-02T01:00:00.000Z');
  assert.deepEqual(comAnexos.resultados.map((r) => [r.operacao, r.resposta]), [['DOC.BILHETES.ENCERRAR', 'SUCESSO'], ['AUD.NAVEGACAO.EXPURGAR', 'SUCESSO'], ['INT.RECONCILIACAO.EXECUTAR', 'SUCESSO']]);
  // A fila anda a cada execução, até zerar.
  for (let i = 0; i < 15; i++) await rotinasDoPortal(CRON_FREQUENTE, env, () => '2027-03-02T01:00:00.000Z');
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM aud_eventos WHERE seq > (SELECT max(evento_seq) FROM aud_selos) AND operacao_codigo <> 'AUD.SELO.GERAR'")).n, 0);
});
