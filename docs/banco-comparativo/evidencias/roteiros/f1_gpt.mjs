// Confronto do mandato 03, caso CC-F1: as regras de f1_regras.json
// sondadas na proposta GPT (PR #11, c0b6e15), com o serviço de laboratório
// do próprio autor (revisao/lab: service.mjs, fixtures.mjs, routes.mjs e
// plan.json gerado por prepare.py) num SQLite em memória com dados
// fictícios. Uso:
//   node --no-warnings f1_gpt.mjs <caminho de revisao/lab>
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { linha } from './f1_regras.mjs';

const LAB = process.argv[2];
const svc = await import(pathToFileURL(join(LAB, 'service.mjs')).href);
const fx = await import(pathToFileURL(join(LAB, 'fixtures.mjs')).href);
const { testKey } = await import(pathToFileURL(join(LAB, 'routes.mjs')).href);
const plan = JSON.parse(readFileSync(join(LAB, 'plan.json'), 'utf8'));
const PROPOSTA = 'GPT'; const SHA = 'c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374';
const saida = []; const reg = (regra, x) => { const r = linha(PROPOSTA, SHA, regra, x); saida.push(r); console.log(JSON.stringify(r)); };
// Adaptador SQLite igual ao de run-sqlite.mjs do autor (o mesmo de cc_gpt.mjs).
function adaptador(connection) {
  connection.exec('PRAGMA foreign_keys=ON');
  function execute({ sql, params }) {
    const st = connection.prepare(sql);
    if (st.columns().length) return { rows: st.all(...params), meta: null };
    st.run(...params); return { rows: [], meta: null };
  }
  return {
    async first(q) { return execute(q).rows[0] ?? null; },
    async batch(qs) { connection.exec('BEGIN IMMEDIATE'); try { const r = qs.map(execute); connection.exec('COMMIT'); return r; } catch (e) { connection.exec('ROLLBACK'); throw e; } },
  };
}
const migracao = (id) => plan.find((m) => m.id === id);
async function migrar(db, id) { const m = migracao(id); await db.batch([...m.statements.map((s) => svc.sql(s)), svc.sql('INSERT INTO schema_migrations(version,sha256) VALUES(?,?)', m.id, m.sha256)]); }
async function novo() { // mesma sequência de suite.mjs (M01 a M04)
  const conn = new DatabaseSync(':memory:'); const db = adaptador(conn);
  await migrar(db, '001'); await db.batch(fx.baseFixtures);
  for (const id of ['002', '004', '005', '006']) await migrar(db, id);
  await db.batch(fx.domainFixtures); await migrar(db, '007'); await migrar(db, '008');
  return { conn, db };
}
const um = (conn, sql, ...p) => Object.values(conn.prepare(sql).get(...p) ?? { n: null })[0];
async function tentar(fn) { try { return { ok: true, r: await fn() }; } catch (e) { return { ok: false, erro: e instanceof svc.ContractError ? e.code : e.message }; } }
const enviar = (db, over = {}) => svc.submitRequest(db, 'alice', fx.submission('TOTAL_LEAVE', over), testKey);
let k = 0; const transitar = (db, id, over = {}) => svc.transitionRequest(db, 'staff', { id, unit: 'ip', grant: 'manage', key: 'f1:' + (++k), version: 1, next: 'COMPLETED', ...over }, testKey);
const ID = 'total_leave'; const SVC = 'revisao/lab/service.mjs'; const S006 = 'revisao/sql/006_integridade.sql'; const MATRIZ = 'MATRIZ_RASTREABILIDADE.md';

{ // FL-01: estados de academic_request (comuns a todos os tipos) e volta direta a PENDING.
  const { conn, db } = await novo(); await enviar(db); await transitar(db, ID);
  const ddl = um(conn, "SELECT sql FROM sqlite_master WHERE name = 'academic_request'");
  const estados = (/status TEXT NOT NULL DEFAULT 'PENDING' CHECK\(status IN \(([^)]*)\)\)/.exec(ddl) ?? [, '?'])[1].replace(/'/g, '');
  const volta = await tentar(() => transitar(db, ID, { version: 2, next: 'PENDING' }));
  const reaberto = await tentar(() => transitar(db, ID, { version: 2, next: 'REOPENED' }));
  reg('FL-01', { onde: 'DDL (CHECK de academic_request, comum aos tipos) e gatilho request_update_guard', sondagem: 'estados; COMPLETED → PENDING; COMPLETED → REOPENED',
    observado: { estados, voltaParaPending: volta, paraReopened: { ok: reaberto.ok } }, classe: estados === 'PENDING,COMPLETED' ? 'FIEL' : 'DIVERGENTE',
    fonte: `historico/pacote-2026-11-14/sql/001_baseline.sql L97; ${S006} L109–115` });
}
{ // FL-02: concluir e reabrir (REOPENED).
  const { conn, db } = await novo(); await enviar(db); await transitar(db, ID);
  const concluido = um(conn, 'SELECT completed_at FROM academic_request WHERE id = ?', ID);
  const re = await tentar(() => transitar(db, ID, { version: 2, next: 'REOPENED' }));
  const depois = conn.prepare('SELECT status, completed_at FROM academic_request WHERE id = ?').get(ID);
  reg('FL-02', { onde: 'serviço (completed_at nulo fora de COMPLETED) e gatilho COMPLETION_DATE', sondagem: 'conclusão; reabertura (REOPENED)',
    observado: { completedAt: concluido, reabertura: re.ok, depois: { ...depois } }, classe: re.ok && depois.completed_at === null ? 'FIEL' : 'DIVERGENTE',
    fonte: `${SVC} L167; ${S006} L107` });
}
{ // FL-03: ciência.
  const { db } = await novo(); const x = await tentar(() => enviar(db, { id: 'f3', key: 'key:f3', protocol: 'FX:f3', acknowledged: false }));
  reg('FL-03', { onde: 'serviço (validateSubmission) e DDL (CHECK acknowledged = 1)', sondagem: 'envio com acknowledged false', observado: x,
    classe: !x.ok && x.erro === 'DOMAIN_INPUT_INVALID' ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L54–57; ${S006} L124–126` });
}
{ // FL-04: pedido pendente.
  const { db } = await novo(); await enviar(db);
  const sem = await tentar(() => enviar(db, { id: 'f4', key: 'key:f4', protocol: 'FX:f4' }));
  const com = await tentar(() => enviar(db, { id: 'f4', key: 'key:f4', protocol: 'FX:f4', confirmDuplicate: true }));
  reg('FL-04', { onde: 'batch (guarda DUPLICATE de command_guard)', sondagem: 'segundo pedido pendente sem e com confirmação', observado: { semConfirmacao: sem, comConfirmacao: { ok: com.ok } },
    classe: !sem.ok && sem.erro === 'DUPLICATE_CONFIRMATION_REQUIRED' && com.ok ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L129–131; ${MATRIZ} L21 (TRT-01)` });
}
{ // FL-05: ano de ingresso.
  const { db } = await novo(); const x = await tentar(() => enviar(db, { id: 'f5', key: 'key:f5', protocol: 'FX:f5', entranceYear: 1990 }));
  const proximo = await tentar(() => enviar(db, { id: 'f5b', key: 'key:f5b', protocol: 'FX:f5b', entranceYear: new Date().getUTCFullYear() + 1 }));
  reg('FL-05', { onde: 'serviço (validateSubmission); DDL aceita de 1900 a 2200', sondagem: 'ano 1990; ano seguinte ao atual', observado: { ano1990: x, anoSeguinte: proximo },
    classe: !x.ok && !proximo.ok ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L60–63; ${S006} L129` });
}
{ // FL-06: e-mail de contato.
  const { conn } = await novo();
  const colunas = ['academic_request', 'request_declaration', 'request_restricted'].flatMap((t) => conn.prepare(`PRAGMA table_xinfo("${t}")`).all().map((c) => `${t}.${c.name}`)).filter((c) => /mail|contact|contato/i.test(c));
  reg('FL-06', { onde: 'não modelado; o autor registra a lacuna', sondagem: 'colunas de e-mail ou contato no pedido e nos subtipos', observado: { colunas },
    classe: colunas.length === 0 ? 'LACUNA' : 'FIEL', fonte: `${MATRIZ} L21 (TRT-01: "E-mail de contato por solicitação ainda lacuna")` });
}
{ // FL-07: recibo como tarefa no batch do envio.
  const { conn, db } = await novo(); await enviar(db);
  const jobs = conn.prepare('SELECT kind FROM integration_job WHERE request_id = ?').all(ID).map((x) => x.kind);
  reg('FL-07', { onde: 'batch do envio (integration_job RECEIPT)', sondagem: 'um envio', observado: { tarefas: jobs }, classe: jobs.join() === 'RECEIPT' ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L155` });
}
{ // FL-08: aviso opcional; segundo aviso depois de reabrir e concluir de novo.
  const { conn, db } = await novo(); await enviar(db);
  const jobs = () => conn.prepare("SELECT kind FROM integration_job WHERE request_id = ? AND kind = 'STATE_NOTICE'").all(ID).length;
  await transitar(db, ID, { notify: false }); const semAviso = jobs();
  await transitar(db, ID, { version: 2, next: 'REOPENED' }); const c2 = await tentar(() => transitar(db, ID, { version: 3, notify: true })); const umAviso = jobs();
  await transitar(db, ID, { version: 4, next: 'REOPENED' }); const c3 = await tentar(() => transitar(db, ID, { version: 5, notify: true })); const doisAvisos = jobs();
  reg('FL-08', { onde: 'batch da transição (integration_job STATE_NOTICE quando notify)', sondagem: 'conclusão sem aviso; reabrir e concluir com aviso, duas vezes, sem confirmação de reenvio',
    observado: { semAviso, depoisDoPrimeiroAviso: umAviso, depoisDoSegundoAviso: doisAvisos, segunda: c2.ok, terceira: c3.ok, nota: 'o autor liga a confirmação de reenvio à reconciliação do executor' },
    classe: semAviso === 0 && doisAvisos === 2 ? 'DIVERGENTE' : 'FIEL', fonte: `${SVC} L170–173; ${MATRIZ} L22 (TRT-02)` });
}
{ // FL-09: versão.
  const { db } = await novo(); await enviar(db); const a = await tentar(() => transitar(db, ID)); const b = await tentar(() => transitar(db, ID));
  reg('FL-09', { onde: 'batch (VERSION de command_guard)', sondagem: 'duas conclusões com a versão 1', observado: { primeira: a.ok, segunda: b },
    classe: a.ok && !b.ok && b.erro === 'VERSION_CONFLICT' ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L166–168; ${MATRIZ} L22 (TRT-02)` });
}
{ // FL-10: sem janela.
  const { conn, db } = await novo(); const x = await tentar(() => enviar(db));
  reg('FL-10', { onde: 'serviço e gatilho request_insert_guard dispensam janela para TOTAL_LEAVE', sondagem: 'envio sem janela', observado: { envio: x.ok, janela: um(conn, 'SELECT window_id FROM academic_request WHERE id = ?', ID) },
    classe: x.ok ? 'FIEL' : 'DIVERGENTE', fonte: `${SVC} L59; ${S006} L85–95; ${MATRIZ} L21 (TRT-01)` });
}
{ // FL-11: autorização na transição.
  const { db } = await novo(); await enviar(db);
  const x = await tentar(() => svc.transitionRequest(db, 'reviewer', { id: ID, unit: 'ip', grant: 'restricted', key: 'f1:leitor', version: 1, next: 'COMPLETED' }, testKey));
  reg('FL-11', { onde: 'batch (gate de current_grant e gatilho request_update_guard)', sondagem: 'conclusão por conta sem request.manage', observado: x,
    classe: !x.ok && x.erro === 'AUTH_NOT_CURRENT' ? 'DIFERENCA_DELIBERADA' : 'DIVERGENTE', fonte: `${SVC} L165–166; ${S006} L98–101 (o autor não liga a diferença ao achado do legado)` });
}
{ // FL-12: histórico.
  const { conn, db } = await novo(); await enviar(db); await transitar(db, ID);
  const hist = um(conn, 'SELECT count(*) FROM request_history WHERE request_id = ?', ID);
  reg('FL-12', { onde: 'gatilhos request_insert_audit e request_update_audit', sondagem: 'envio e conclusão', observado: { historico: hist }, classe: hist === 2 ? 'DIFERENCA_DELIBERADA' : 'DIVERGENTE',
    fonte: 'historico/pacote-2026-11-14/sql/001_baseline.sql L229, L271–284' });
}
const cont = {}; for (const r of saida) cont[r.classe] = (cont[r.classe] ?? 0) + 1;
console.log(JSON.stringify({ resumo: { proposta: PROPOSTA, sha: SHA, caso: 'CC-F1', regras: saida.length, classes: cont,
  ambiente: { node: process.version, sqlite: new DatabaseSync(':memory:').prepare('SELECT sqlite_version() AS v').get().v } } }));
