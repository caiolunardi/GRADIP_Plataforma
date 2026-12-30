// Mandato 10, achado P3-NB-02: a 0042 num banco do P2 povoado, com o
// Wrangler local de verdade (sem conta). O banco nasce só com 0001 a 0008
// (configuração temporária com a pasta das migrations do P2), recebe os
// dados fictícios da homologação e tarefas do P2 em vários estados. Mostra:
// a 0042 falha com tarefa EM_EXECUCAO; o preflight para (reserva vigente) e
// manda tratar (só vencidas); o tratamento recusa enquanto há reserva
// vigente, depois leva as tarefas ao estado do P3 sem apagar tentativas nem
// reenviar e-mail; então 0041 em diante se aplicam. A reserva vigente vence
// pelo relógio, nunca encurtada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { RAIZ, CONFIG, wranglerLocal, pastaTemporaria } from './apoio/d1_local.mjs';
import { CONSULTA, avaliar, EXECUCAO_TRATAMENTO } from '../../docs/banco/homologacao/p3_preflight.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const PREFLIGHT = join(RAIZ, 'docs', 'banco', 'homologacao', 'p3_preflight.mjs');
const TRATAMENTO = join(RAIZ, 'docs', 'banco', 'homologacao', 'p3_reservas_antigas.sql');
const DADOS = join(RAIZ, 'docs', 'banco', 'homologacao', 'dados_ficticios.sql');
const VIGENCIA_S = 45;
const t = (n) => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const quando = (mod) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '${mod}')`;

const executar = (dir, args, config) => wranglerLocal(['d1', 'execute', 'BANCO', ...args], { persistir: dir, config });
const consultar = (dir, q) => { const r = executar(dir, ['--json', '--command', q]); assert.equal(r.status, 0, r.saida); return JSON.parse(r.stdout)[0].results; };
const preflight = (dir) => { const r = spawnSync(process.execPath, [PREFLIGHT, '--local', dir], { cwd: RAIZ, env: process.env, encoding: 'utf8', timeout: 300000 }); return { saida: r.status, v: JSON.parse(r.stdout) }; };

// Tarefas do P2: e-mail, pasta abaixo do limite e envio no limite com a
// reserva vencida; uma movimentação com a reserva vigente; uma pendente e
// uma concluída, que não mudam.
const CENARIO = `
INSERT INTO int_clientes (codigo, descricao, ativo) VALUES ('CLIENTE_P2_FICTICIO', 'Cliente fictício do ensaio da transição do P2.', 1);
INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, tentativas, disponivel_em, reservada_por, reservada_ate, criada_em, concluida_em) VALUES
  ('${t(1)}', 'GMAIL.MENSAGEM.ENVIAR', 'int', 'int_mensagens', '${t(11)}', 'p2-ficticia-email', 'EM_EXECUCAO', 1, ${quando('-2 hours')}, 'CLIENTE_P2_FICTICIO', ${quando('-1 hour')}, ${quando('-2 hours')}, NULL),
  ('${t(2)}', 'DRIVE.PASTA.CRIAR', 'doc', 'doc_pastas', '${t(12)}', 'p2-ficticia-pasta', 'EM_EXECUCAO', 1, ${quando('-2 hours')}, 'CLIENTE_P2_FICTICIO', ${quando('-1 hour')}, ${quando('-2 hours')}, NULL),
  ('${t(3)}', 'DRIVE.ARQUIVO.ENVIAR', 'doc', 'doc_documentos', '${t(13)}', 'p2-ficticia-envio', 'EM_EXECUCAO', (SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = 'DRIVE.ARQUIVO.ENVIAR'), ${quando('-2 hours')}, 'CLIENTE_P2_FICTICIO', ${quando('-1 hour')}, ${quando('-2 hours')}, NULL),
  ('${t(4)}', 'DRIVE.ARQUIVO.MOVER', 'doc', 'doc_documentos', '${t(14)}', 'p2-ficticia-mover', 'EM_EXECUCAO', 1, ${quando('-2 hours')}, 'CLIENTE_P2_FICTICIO', ${quando(`+${VIGENCIA_S} seconds`)}, ${quando('-2 hours')}, NULL),
  ('${t(5)}', 'DRIVE.PASTA.CRIAR', 'doc', 'doc_pastas', '${t(15)}', 'p2-ficticia-pendente', 'PENDENTE', 0, ${quando('-2 hours')}, NULL, NULL, ${quando('-2 hours')}, NULL),
  ('${t(6)}', 'DRIVE.PASTA.CRIAR', 'doc', 'doc_pastas', '${t(16)}', 'p2-ficticia-concluida', 'CONCLUIDA', 1, ${quando('-3 hours')}, NULL, NULL, ${quando('-3 hours')}, ${quando('-3 hours')});
INSERT INTO int_tentativas (tarefa_id, numero, cliente_codigo, iniciada_em, terminada_em, resultado) VALUES
  ('${t(1)}', 1, 'CLIENTE_P2_FICTICIO', ${quando('-2 hours')}, NULL, NULL),
  ('${t(2)}', 1, 'CLIENTE_P2_FICTICIO', ${quando('-2 hours')}, NULL, NULL),
  ('${t(3)}', 1, 'CLIENTE_P2_FICTICIO', ${quando('-4 hours')}, ${quando('-4 hours')}, 'FALHA_REPROCESSAVEL'),
  ('${t(3)}', 2, 'CLIENTE_P2_FICTICIO', ${quando('-2 hours')}, NULL, NULL),
  ('${t(4)}', 1, 'CLIENTE_P2_FICTICIO', ${quando('-1 minute')}, NULL, NULL),
  ('${t(6)}', 1, 'CLIENTE_P2_FICTICIO', ${quando('-3 hours')}, ${quando('-3 hours')}, 'SUCESSO');
INSERT INTO int_mensagens (id, modulo_codigo, finalidade, estado, assunto, corpo_texto, tarefa_id, criada_em) VALUES
  ('${t(11)}', 'int', 'TST.RECIBO', 'PRONTA', 'Assunto fictício', 'Corpo fictício', '${t(1)}', ${quando('-2 hours')});
`;

test('P3-NB-02: banco do P2 povoado com tarefa EM_EXECUCAO; a 0042 falha sem preflight; o preflight para com reserva vigente e manda tratar as vencidas; o tratamento preserva tentativas e o e-mail incerto; 0041 a 0046 se aplicam', { timeout: 900000 }, async () => {
  const base = pastaTemporaria('transicao');
  try {
    // Configuração temporária: a mesma do repositório com a pasta só do P2.
    const p2 = join(base, 'migrations-p2');
    mkdirSync(p2);
    for (const f of readdirSync(join(RAIZ, 'migrations')).filter((f) => /^000[1-8]_/.test(f))) cpSync(join(RAIZ, 'migrations', f), join(p2, f));
    const configP2 = join(base, 'wrangler.p2.jsonc');
    writeFileSync(configP2, readFileSync(CONFIG, 'utf8').replace(/"main": "worker\/banco\/index.mjs"/, `"main": ${JSON.stringify(join(RAIZ, 'worker', 'banco', 'index.mjs'))}`).replaceAll('"migrations_dir": "migrations"', `"migrations_dir": ${JSON.stringify(p2)}`));
    const dir = join(base, 'estado');
    const ap = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir, config: configP2 });
    assert.equal(ap.status, 0, ap.saida);
    assert.deepEqual(consultar(dir, 'SELECT count(*) AS n FROM sis_migracoes_registro'), [{ n: 8 }]);
    assert.equal(executar(dir, ['--file', DADOS]).status, 0);
    const cenario = join(base, 'cenario.sql');
    writeFileSync(cenario, CENARIO);
    const ce = executar(dir, ['--file', cenario]);
    assert.equal(ce.status, 0, ce.saida);
    const tentativasAntes = consultar(dir, 'SELECT tarefa_id, numero, iniciada_em FROM int_tentativas ORDER BY tarefa_id, numero');

    // Sem preflight: a 0042 falha no CHECK (numa cópia).
    const copia = join(base, 'copia');
    cpSync(dir, copia, { recursive: true });
    const direto = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: copia });
    assert.notEqual(direto.status, 0);
    assert.match(direto.saida, /CHECK constraint failed/);
    registrar({ suite: 'transicao', caso: 'P3-NB-02 0042 sem preflight, com tarefa EM_EXECUCAO', esperado: 'falha no CHECK', obtido: 'CHECK constraint failed' });

    // Caminho recusado: reserva vigente.
    const parada = preflight(dir);
    assert.deepEqual([parada.saida, parada.v.situacao, parada.v.vigentes, parada.v.vencidas, parada.v.emails], [3, 'PARADA', 1, 3, 1], JSON.stringify(parada.v));
    const recusa = executar(dir, ['--file', TRATAMENTO]);
    assert.notEqual(recusa.status, 0);
    assert.match(recusa.saida, /NOT NULL constraint failed: int_tentativas\.tarefa_id/);
    assert.deepEqual(consultar(dir, `SELECT (SELECT count(*) FROM aud_eventos WHERE execucao_id = '${EXECUCAO_TRATAMENTO}') AS ev, (SELECT count(*) FROM int_tarefas WHERE estado = 'EM_EXECUCAO') AS em, (SELECT count(*) FROM int_tentativas WHERE resultado IS NULL) AS abertas`), [{ ev: 0, em: 4, abertas: 4 }]);
    registrar({ suite: 'transicao', caso: 'P3-NB-02 preflight e tratamento com reserva vigente', esperado: 'PARADA (saída 3) e tratamento recusado sem escrita', obtido: `${parada.v.situacao} (saída ${parada.saida}), tratamento recusado` });

    // A reserva vence pelo relógio (sem encurtar): espera o fim dela.
    const fim = Date.parse(parada.v.ultima_reserva_ate);
    while (Date.now() <= fim + 1000) await esperar(Math.min(5000, fim + 1500 - Date.now()));
    const tratar = preflight(dir);
    assert.deepEqual([tratar.saida, tratar.v.situacao, tratar.v.vigentes, tratar.v.vencidas], [4, 'TRATAR', 0, 4]);
    const tr = executar(dir, ['--file', TRATAMENTO]);
    assert.equal(tr.status, 0, tr.saida);
    const ok = preflight(dir);
    assert.deepEqual([ok.saida, ok.v.situacao, ok.v.em_execucao, ok.v.tratamento_registrado], [0, 'OK', 0, 1]);
    assert.notEqual(executar(dir, ['--file', TRATAMENTO]).status, 0, 'o tratamento não roda duas vezes');

    // Caminho permitido: 0041 a 0048 se aplicam; 0047 é TRT e 0048 é o gerenciador de Pessoas.
    const resto = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir });
    assert.equal(resto.status, 0, resto.saida);
    assert.deepEqual(consultar(dir, "SELECT group_concat(substr(nome, 1, 4), ',') AS n FROM (SELECT nome FROM sis_migracoes_registro WHERE nome > '0040' ORDER BY nome)"), [{ n: '0041,0042,0043,0044,0045,0046,0047,0048,0049,0050,0051,0052,0053,0054,0055,0056,0057,0058,0059,0060,0061,0062,0063,0064,0065,0066,0067,0068,0069,0070,0071,0072,0073,0074,0075,0076,0077,0078,0079,0080,0081,0082,0083' }]);
    assert.deepEqual(consultar(dir,"SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='trt_pedidos'"),[{n:1}]);
    assert.equal(preflight(dir).v.situacao, 'JA_APLICADA');

    const tarefas = consultar(dir, 'SELECT id, estado, erro_codigo, tentativas, reservada_por, reserva_id, concluida_em IS NOT NULL AS concluida, versao FROM int_tarefas ORDER BY id');
    assert.deepEqual(tarefas.map((x) => [x.id, x.estado, x.erro_codigo, x.reservada_por, x.reserva_id, x.concluida, x.versao]), [
      [t(1), 'FALHA_DEFINITIVA', 'ENVIO_INCERTO', null, null, 1, 2],
      [t(2), 'PENDENTE', 'RESERVA_VENCIDA', null, null, 0, 2],
      [t(3), 'FALHA_DEFINITIVA', 'TENTATIVAS_ESGOTADAS', null, null, 1, 2],
      [t(4), 'PENDENTE', 'RESERVA_VENCIDA', null, null, 0, 2],
      [t(5), 'PENDENTE', null, null, null, 0, 1],
      [t(6), 'CONCLUIDA', null, null, null, 1, 1],
    ]);
    assert.deepEqual(consultar(dir, 'SELECT estado, gmail_mensagem_id, enviada_em FROM int_mensagens'), [{ estado: 'ENVIO_INCERTO', gmail_mensagem_id: null, enviada_em: null }], 'o e-mail fica incerto e não é reenviado');
    const tentativas = consultar(dir, 'SELECT tarefa_id, numero, iniciada_em, resultado FROM int_tentativas ORDER BY tarefa_id, numero');
    assert.deepEqual(tentativas.map(({ resultado, ...x }) => x), tentativasAntes, 'nenhuma tentativa apagada');
    assert.deepEqual(tentativas.map((x) => x.resultado), ['RESERVA_VENCIDA', 'RESERVA_VENCIDA', 'FALHA_REPROCESSAVEL', 'RESERVA_VENCIDA', 'RESERVA_VENCIDA', 'SUCESSO']);
    const [ev] = consultar(dir, `SELECT canal, operacao_codigo, json_extract(detalhe_json, '$.tarefas') AS tarefas, json_extract(detalhe_json, '$.emails') AS emails, (SELECT count(*) FROM aud_alteracoes WHERE evento_seq = aud_eventos.seq) AS alteracoes FROM aud_eventos WHERE execucao_id = '${EXECUCAO_TRATAMENTO}'`);
    assert.deepEqual(ev, { canal: 'MANUTENCAO', operacao_codigo: 'AUD.MANUTENCAO.REGISTRAR', tarefas: 4, emails: 1, alteracoes: 5 });
    registrar({ suite: 'transicao', caso: 'P3-NB-02 reservas vencidas tratadas e 0041 a 0046 aplicadas', esperado: 'TRATAR, tratamento, OK, migrations aplicadas; e-mail ENVIO_INCERTO; tentativas preservadas', obtido: `${tratar.v.situacao}, ${ok.v.situacao}, ${tarefas.map((x) => x.estado).join('/')}, ${tentativas.length} tentativas` });
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('P3-NB-02: avaliação do preflight (unidade)', () => {
  assert.match(CONSULTA, /reservada_ate > strftime/);
  const agora = '2027-03-01T12:00:00.000Z';
  const caso = (r) => avaliar({ tem_0042: 0, em_execucao: 0, vigentes: 0, vencidas: 0, emails: 0, ultima_reserva_ate: null, tratamento_registrado: 0, agora, ...r });
  assert.deepEqual([caso({}).situacao, caso({ em_execucao: 3, vigentes: 1, vencidas: 2, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' }).saida, caso({ em_execucao: 2, vencidas: 2, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' }).saida, caso({ tem_0042: 1 }).situacao], ['OK', 3, 4, 'JA_APLICADA']);
});
