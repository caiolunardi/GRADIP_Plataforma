// Confronto do mandato 03: casos comuns aplicados à proposta GPT (PR #11,
// c0b6e15). Usa o serviço de laboratório do próprio autor (revisao/lab:
// service.mjs, fixtures.mjs, routes.mjs, plan.json gerado por prepare.py)
// num SQLite temporário em memória, com dados fictícios. Uso:
//   node --no-warnings cc_gpt.mjs <caminho de revisao/lab>
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as K from './comum.mjs';

const LAB = process.argv[2];
const svc = await import(pathToFileURL(join(LAB, 'service.mjs')).href);
const fx = await import(pathToFileURL(join(LAB, 'fixtures.mjs')).href);
const { testKey } = await import(pathToFileURL(join(LAB, 'routes.mjs')).href);
const plan = JSON.parse(readFileSync(join(LAB, 'plan.json'), 'utf8'));
const PROPOSTA = 'GPT'; const SHA = 'c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374';
const resultados = [];
function registrar(caso, exercido, esperado, observado, passou, extra = {}) {
  const r = { proposta: PROPOSTA, sha: SHA, caso, exercido, esperado, observado, veredito: passou ? 'CONFORME' : 'NAO_CONFORME', ...extra };
  resultados.push(r); console.log(JSON.stringify(r));
}
// Adaptador SQLite igual ao de run-sqlite.mjs do autor.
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
// Mesma sequência do autor (suite.mjs, M01 a M04): 001, fixtures base, 002, 004, 005, 006, fixtures de domínio, 007, 008.
async function novo() {
  const conn = new DatabaseSync(':memory:'); const db = adaptador(conn);
  await migrar(db, '001'); await db.batch(fx.baseFixtures);
  for (const id of ['002', '004', '005', '006']) await migrar(db, id);
  await db.batch(fx.domainFixtures); await migrar(db, '007'); await migrar(db, '008');
  return { conn, db };
}
const um = (conn, sql, ...p) => Object.values(conn.prepare(sql).get(...p) ?? { n: null })[0];
const foto = (conn, id) => ({
  ...conn.prepare('SELECT status AS estado, version AS versao FROM academic_request WHERE id = ?').get(id),
  historico: um(conn, 'SELECT count(*) FROM request_history WHERE request_id = ?', id),
  sucessos: um(conn, 'SELECT count(*) FROM security_audit_event WHERE entity_id = ?', id),
  transitorio: um(conn, 'SELECT count(*) FROM command_guard'),
  tarefas: um(conn, 'SELECT count(*) FROM integration_job'),
  idempotencia: um(conn, 'SELECT count(*) FROM idempotency_record'),
  notas: um(conn, 'SELECT count(*) FROM request_restricted WHERE request_id = ?', id),
});
const NEGOCIO = ['estado', 'versao', 'historico', 'sucessos', 'transitorio', 'tarefas', 'idempotencia', 'notas'];
const semNegocio = (a, b) => NEGOCIO.every((k) => a[k] === b[k]);
async function tentar(fn) { try { return { ok: true, r: await fn() }; } catch (e) { return { ok: false, erro: e instanceof svc.ContractError ? e.code : e.message }; } }
const enviar = (db, over = {}) => svc.submitRequest(db, 'alice', fx.submission('TOTAL_LEAVE', over), testKey);
const transitar = (db, id, over = {}) => svc.transitionRequest(db, 'staff', { id, unit: 'ip', grant: 'manage', key: 'change:' + Math.random().toString(36).slice(2), version: 1, next: 'COMPLETED', ...over }, testKey);
const ID = 'total_leave';

// ---------------- A. Autorização e vigência ----------------
{
  const { conn, db } = await novo(); await enviar(db); const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID)); const d = foto(conn, ID);
  registrar('CC-A0', 'transitionRequest PENDING→COMPLETED pela equipe (grant manage, unidade ip) com a versão 1', 'sucesso; v1→v2; +1 histórico; +1 auditoria',
    { ...x, antes: a, depois: d }, x.ok && d.estado === 'COMPLETED' && d.versao === 2 && d.historico === a.historico + 1 && d.sucessos === a.sucessos + 1 && d.transitorio === 0);
}
{
  const { conn, db } = await novo(); await enviar(db); const previa = (await svc.requestDetail(db, 'staff', ID)).version;
  conn.exec("UPDATE auth_grant SET revoked_at = CURRENT_TIMESTAMP WHERE id = 'manage'");
  const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID)); const d = foto(conn, ID);
  registrar('CC-A1', 'leitura autorizada (requestDetail); grant manage revogado; mesma transição', 'recusa AUTH_NOT_CURRENT no batch; nada do negócio muda (registro da recusa anotado à parte)',
    { previa, ...x, antes: a, depois: d, recusaAuditada: d.sucessos > a.sucessos }, !x.ok && x.erro.includes('AUTH_NOT_CURRENT') && semNegocio(a, d),
    { observacao: 'A recusa não deixa evento no banco (o batch é desfeito); SEGURANCA_TRANSACOES.md trata a trilha de recusa como canal separado.' });
}
{
  const { conn, db } = await novo(); await enviar(db); const fim = K.iso(Date.now() + 700);
  conn.exec(`INSERT INTO auth_grant(id,account_id,unit_id,capability,issued_at,expires_at) VALUES('manage-curto','staff','ip','request.manage','2000-01-01','${fim}')`);
  const previa = um(conn, "SELECT count(*) FROM current_grant WHERE id = 'manage-curto'"); const horaWorker = K.iso(Date.now());
  await K.dormir(1000);
  const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID, { grant: 'manage-curto' })); const d = foto(conn, ID);
  registrar('CC-A2', `grant com expires_at ${fim}; vigente na checagem (${horaWorker}); transição ~1 s depois (relógio do banco no batch)`, 'recusa; nada muda',
    { previa, ...x, antes: a, depois: d }, previa === 1 && !x.ok && x.erro.includes('AUTH_NOT_CURRENT') && semNegocio(a, d));
}
{
  const { conn, db } = await novo(); await enviar(db);
  // Fronteira de identidade emulada: token válido na entrada da requisição (verifyIdentity), com expiração 0,7 s depois.
  const exp = Date.now() + 700; const verificar = () => (Date.now() < exp ? 'staff' : null);
  const ator = verificar(); const identidade = await svc.hasIdentity(db, ator);
  await K.dormir(1000);
  const a = foto(conn, ID); const x = await tentar(() => svc.transitionRequest(db, ator, { id: ID, unit: 'ip', grant: 'manage', key: 'change:sessao', version: 1, next: 'COMPLETED' }, testKey)); const d = foto(conn, ID);
  registrar('CC-A3', `token/sessão válido na entrada (expira em ${K.iso(exp)}); batch ~1 s depois`, 'recusa por sessão expirada; nada muda',
    { atorNaEntrada: ator, identidade, ...x, antes: a, depois: d }, !x.ok && semNegocio(a, d),
    { observacao: 'service.mjs recebe a identidade validada em outra fronteira; não há sessão no banco, e o batch só confere conta, pessoa, vínculo e grant.' });
}
{
  const { conn, db } = await novo(); await enviar(db); const a = foto(conn, ID);
  const x = await tentar(() => svc.transitionRequest(db, 'reviewer', { id: ID, unit: 'ip', grant: 'restricted', key: 'change:leitor', version: 1, next: 'COMPLETED' }, testKey)); const d = foto(conn, ID);
  registrar('CC-A4a', 'transição pela conta reviewer com grant request.read_restricted (sem request.manage)', 'recusa; nada muda', x, !x.ok && x.erro.includes('AUTH_NOT_CURRENT') && semNegocio(a, d));
}
{
  const { conn, db } = await novo(); await enviar(db); const a = foto(conn, ID);
  const x = await tentar(() => svc.transitionRequest(db, 'outside', { id: ID, unit: 'other', grant: 'manage-other', key: 'change:outra', version: 1, next: 'COMPLETED' }, testKey));
  const y = await tentar(() => svc.transitionRequest(db, 'outside', { id: ID, unit: 'ip', grant: 'manage-other', key: 'change:outra2', version: 1, next: 'COMPLETED' }, testKey)); const d = foto(conn, ID);
  registrar('CC-A4b', 'transição por conta de outra unidade (grant manage-other, unidade other), informando a unidade dela e a do pedido', 'recusa nos dois; nada muda',
    { comUnidadeDela: x, comUnidadeDoPedido: y }, !x.ok && !y.ok && semNegocio(a, d));
}
{
  const { conn, db } = await novo(); await enviar(db); const k = 'change:repetida';
  await transitar(db, ID, { key: k }); const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID, { key: k })); const d = foto(conn, ID);
  registrar('CC-A5', 'mesma transição repetida com a mesma chave depois do sucesso', 'replay; nenhuma escrita nova', { ...x, antes: a, depois: d }, x.ok && x.r.replay === true && semNegocio(a, d));
}

// ---------------- B. Atomicidade ----------------
{
  const { conn, db } = await novo(); await enviar(db); const k = 'change:b1';
  conn.exec(`CREATE TRIGGER teste_falha_historico BEFORE INSERT ON request_history WHEN NEW.request_id = '${ID}' AND NEW.to_status = 'COMPLETED' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_HISTORICO'); END`);
  const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID, { key: k })); const d = foto(conn, ID); conn.exec('DROP TRIGGER teste_falha_historico');
  const y = await tentar(() => transitar(db, ID, { key: k })); const z = foto(conn, ID);
  registrar('CC-B1', 'gatilho de teste aborta a gravação do histórico (gatilho do UPDATE); depois, a mesma chave é refeita', 'rollback total; refazer dá sucesso uma vez',
    { primeira: x, antes: a, depoisDaFalha: d, refeita: y.ok, depoisDeRefazer: z }, !x.ok && semNegocio(a, d) && y.ok && z.versao === 2 && z.historico === a.historico + 1 && z.transitorio === 0);
}
{
  const { conn, db } = await novo(); await enviar(db); const k = 'change:b2';
  conn.exec("CREATE TRIGGER teste_falha_tarefa BEFORE INSERT ON integration_job WHEN NEW.kind = 'STATE_NOTICE' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_TAREFA'); END");
  const a = foto(conn, ID); const x = await tentar(() => transitar(db, ID, { key: k, notify: true })); const d = foto(conn, ID); conn.exec('DROP TRIGGER teste_falha_tarefa');
  const y = await tentar(() => transitar(db, ID, { key: k, notify: true })); const z = foto(conn, ID);
  registrar('CC-B2', 'transição com aviso (notify) e gatilho de teste que aborta a criação da tarefa STATE_NOTICE, depois do UPDATE e do histórico', 'rollback total; sem tarefa; refazer cria uma tarefa',
    { primeira: x, antes: a, depoisDaFalha: d, refeita: y.ok, depoisDeRefazer: z }, !x.ok && semNegocio(a, d) && y.ok && z.tarefas === a.tarefas + 1);
}

// ---------------- C. Idempotência e concorrência ----------------
const envio = (conn) => ({ pedidos: um(conn, "SELECT count(*) FROM academic_request WHERE kind = 'TOTAL_LEAVE'"), recibos: um(conn, "SELECT count(*) FROM integration_job WHERE kind = 'RECEIPT'"),
  auditoria: um(conn, "SELECT count(*) FROM security_audit_event WHERE entity_type = 'academic_request'"), idempotencia: um(conn, 'SELECT count(*) FROM idempotency_record') });
{
  const { conn, db } = await novo(); const r1 = await enviar(db); const r2 = await enviar(db); const n = envio(conn);
  registrar('CC-C1', 'envio de TOTAL_LEAVE repetido com a mesma chave e o mesmo conteúdo', 'replay com o mesmo id; um pedido, um recibo',
    { primeira: r1, segunda: { id: r2.id, replay: r2.replay }, depois: n, observacao: 'Protocolo e id vêm do cliente no laboratório (fixture FX:total_leave); o desenho futuro os gera no Worker.' },
    r2.replay === true && r1.id === r2.id && n.pedidos === 2 && n.recibos === 1, { nota: 'pedidos=2 conta o pedido histórico (TOTAL_LEAVE) da fixture do autor' });
}
{
  const { conn, db } = await novo(); await enviar(db); const a = envio(conn);
  const x = await tentar(() => enviar(db, { reason: 'Texto alternativo' })); const b = envio(conn);
  const corrida = await Promise.allSettled([enviar(db, { id: 'corrida', key: 'key:corrida', protocol: 'FX:corrida', reason: 'A', confirmDuplicate: true }), enviar(db, { id: 'corrida', key: 'key:corrida', protocol: 'FX:corrida', reason: 'B', confirmDuplicate: true })]);
  const z = envio(conn);
  registrar('CC-C2', 'mesma chave com conteúdo divergente; e duas requisições simultâneas com a mesma chave e conteúdos diferentes', 'recusa tipada de divergência; nenhuma escrita extra',
    { sequencial: x, corrida: corrida.map((s) => (s.status === 'fulfilled' ? { ok: true, replay: s.value.replay } : { ok: false, erro: s.reason instanceof svc.ContractError ? s.reason.code : s.reason.message })), antes: a, depoisSequencial: b, depoisCorrida: z },
    // Critério comum às três (ver cc_claude.mjs): divergência sequencial tipada e nada gravado; na corrida, sem escrita dupla.
    !x.ok && x.erro === 'IDEMPOTENCY_CONFLICT' && b.pedidos === a.pedidos && corrida.filter((s) => s.status === 'fulfilled').length <= 1 && z.pedidos <= a.pedidos + 1,
    { corridaTipada: corrida.some((s) => s.status === 'rejected' && (s.reason.code ?? '') === 'IDEMPOTENCY_CONFLICT') });
}
{
  const { conn, db } = await novo(); await enviar(db); const a = foto(conn, ID);
  const r = await Promise.allSettled([transitar(db, ID, { key: 'c3-a' }), transitar(db, ID, { key: 'c3-b', next: 'IN_REVIEW' })]); const d = foto(conn, ID);
  registrar('CC-C3', 'duas transições simultâneas com a mesma versão lida (1) e chaves diferentes', 'uma passa e a outra recebe conflito de versão tipado; um histórico',
    { resultados: r.map((s) => (s.status === 'fulfilled' ? 'OK' : (s.reason instanceof svc.ContractError ? s.reason.code : s.reason.message))), depois: d },
    r.filter((s) => s.status === 'fulfilled').length === 1 && r.some((s) => s.status === 'rejected' && /VERSION_CONFLICT/.test(s.reason.message)) && d.versao === 2 && d.historico === a.historico + 1);
}

// ---------------- D. Evolução e migração ----------------
const LINHAS = 40; const INVALIDAS = [7, 19, 33];
const fonte = Array.from({ length: LINHAS }, (_, i) => ({ linha: i + 2, chave: `TT-FICT-${String(i + 1).padStart(4, '0')}`, ingresso: INVALIDAS.includes(i + 1) ? 1890 : 2015 + (i % 8),
  status: i % 3 === 0 ? 'Concluído' : 'Pendente', carimbo: `2025-01-${String((i % 28) + 1).padStart(2, '0')} 12:00:00` }));
const hash = K.sha(JSON.stringify(fonte));
// Aplicação ao núcleo escrita para o confronto (o laboratório só faz o staging: migration.mjs, stageExclusionFixture).
// O gatilho request_insert_guard exige estado inicial e grant vigente: o pedido entra PENDING pela conta da equipe e o concluído recebe um UPDATE.
async function carga(db, { falharNaLinha = null } = {}) {
  const lote = 'trt:' + hash; const q = [svc.sql("INSERT INTO migration_batch(id,source_key,source_snapshot_sha256,state) VALUES(?,?,?,'APPLIED')", lote, 'TRT_FICTICIA', hash)];
  fonte.forEach((f, i) => {
    if (falharNaLinha === f.linha) { q.push(svc.sql('INSERT INTO tabela_inexistente_falha_de_teste VALUES (1)')); return; }
    const digest = K.sha(JSON.stringify(f));
    if (INVALIDAS.includes(i + 1)) { q.push(svc.sql("INSERT INTO migration_lineage(batch_id,source_tab,source_row_key,source_row_digest,outcome,reason) VALUES(?,?,?,?,'REJECTED','ENTRANCE_YEAR_OUT_OF_RANGE')", lote, 'Respostas', f.chave, digest)); return; }
    const id = 'mig:' + f.chave;
    q.push(svc.sql("INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,submitted_at,last_actor_account_id,last_grant_id,last_correlation_id) VALUES(?,?,?,?,?,?,'staff','manage',?)", id, 'ip', i % 2 ? 'p1' : 'p2', 'TOTAL_LEAVE', 'MIG-' + f.chave, f.carimbo, lote));
    q.push(svc.sql('INSERT INTO request_declaration(request_id,acknowledged,duplicate_confirmed,entrance_year) VALUES(?,1,1,?)', id, f.ingresso));
    if (f.status === 'Concluído') q.push(svc.sql("UPDATE academic_request SET status='COMPLETED',completed_at=?,version=version+1,last_correlation_id=? WHERE id=?", f.carimbo, lote, id));
    q.push(svc.sql("INSERT INTO migration_lineage(batch_id,source_tab,source_row_key,source_row_digest,destination_table,destination_id,outcome,reason) VALUES(?,?,?,?,'academic_request',?,'IMPORTED','MAPPED')", lote, 'Respostas', f.chave, digest, id));
  });
  try { await db.batch(q); return null; } catch (e) { return e.message; }
}
{
  const { conn, db } = await novo();
  const contar = () => ({ migrados: um(conn, "SELECT count(*) FROM academic_request WHERE id LIKE 'mig:%'"), linhagem: um(conn, "SELECT count(*) FROM migration_lineage WHERE outcome = 'IMPORTED'"),
    rejeitadas: um(conn, "SELECT count(*) FROM migration_lineage WHERE outcome = 'REJECTED'"), lotes: um(conn, 'SELECT count(*) FROM migration_batch') });
  const e1 = await carga(db, { falharNaLinha: fonte[LINHAS - 2].linha }); const c1 = contar(); const e2 = await carga(db); const c2 = contar(); const e3 = await carga(db); const c3 = contar();
  // Histórico dos pedidos migrados: linhas de request_history e quantas guardam a data da fonte (critério comum às três).
  const hist = conn.prepare(`SELECT count(*) AS n, coalesce(sum(h.at IN (r.submitted_at, r.completed_at)), 0) AS comDataDoLegado, min(h.at) AS de, max(h.at) AS ate
    FROM request_history h JOIN academic_request r ON r.id = h.request_id WHERE r.id LIKE 'mig:%'`).get();
  const concl = conn.prepare("SELECT submitted_at, completed_at FROM academic_request WHERE id = 'mig:TT-FICT-0001'").get();
  registrar('CC-D1-carga', `carga fictícia de ${LINHAS} linhas do TT (3 inválidas) com migration_batch e migration_lineage; falha injetada; carga; reaplicação do mesmo instantâneo`,
    'falha: nada fica; carga: 37 pedidos + 37 linhagens + 3 rejeitadas; reaplicação: recusada sem duplicar; histórico dos migrados com a data do legado',
    { falha: { erro: e1, depois: c1 }, carga: { erro: e2, depois: c2 }, reaplicacao: { erro: e3, depois: c3, barradaPor: "PK de migration_batch, cujo id o carregador deriva do sha256 do instantâneo ('trt:' + hash)" }, historicoMigrado: hist, pedidoMigrado: concl },
    !!e1 && c1.migrados === 0 && !e2 && c2.migrados === 37 && c2.rejeitadas === 3 && !!e3 && c3.migrados === 37
      && hist.n > 0 && hist.comDataDoLegado === hist.n,
    { observacao: 'request_insert_guard só aceita pedido novo PENDING, versão 1, por conta com grant vigente: o pedido migrado entra como ato da conta da equipe e o concluído precisa de UPDATE, que grava histórico e auditoria com a data da carga (CURRENT_TIMESTAMP), não a do legado; só submitted_at e completed_at guardam a data original.' });
  await transitar(db, 'historical', { key: 'd-hist' }).catch(() => null);
  const t = 'academic_request'; const antes = K.retrato(conn, t); const objsAntes = K.objetosDe(conn, t); const defAntes = conn.prepare('SELECT sql FROM sqlite_master WHERE name = ?').get(t).sql;
  const ALVO = "kind IN ('HABILITATION','EXCLUSION','PARTIAL_LEAVE','TOTAL_LEAVE','DEGREE')";
  const nova = defAntes.replace(ALVO, "kind IN ('HABILITATION','EXCLUSION','PARTIAL_LEAVE','TOTAL_LEAVE','DEGREE','OFFICE_LETTER')");
  const fechoT = K.fecho(conn, t);
  const eRen = K.falha(conn, K.scriptRenomeando(conn, t, nova.replace(/^CREATE TABLE academic_request/, 'CREATE TABLE "academic_request__nova"'))); const aposRen = K.retrato(conn, t);
  const eRev = K.falha(conn, K.scriptMesmoNome(conn, t, nova, { falhaTardia: true })); const aposRev = K.retrato(conn, t);
  const defAposRev = conn.prepare('SELECT sql FROM sqlite_master WHERE name = ?').get(t).sql;
  const registro = `INSERT INTO schema_migrations(version,sha256) VALUES('009','${K.sha(nova)}')`;
  const eOk = K.falha(conn, K.scriptMesmoNome(conn, t, nova, { extra: registro })); const depois = K.retrato(conn, t); const objsDepois = K.objetosDe(conn, t); const conf = K.conferencias(conn);
  const pos = await tentar(async () => { await enviar(db, { id: 'pos', key: 'key:pos', protocol: 'FX:pos', confirmDuplicate: true }); return transitar(db, 'pos', { key: 'pos-t' }); });
  // Valor novo aceito (critério comum às três): pedido PENDING do kind novo, pela conta da equipe com grant vigente.
  // O serviço ainda não conhece o kind (requestKinds e validateSubmission), por isso o INSERT é direto.
  const valorNovo = K.falha(conn, "INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,submitted_at,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('evo:1','ip','p1','OFFICE_LETTER','EVO-1',CURRENT_TIMESTAMP,'staff','manage','evo:1')");
  // Reaplicação da migration (anotada à parte, nas três): o ledger recusa e desfaz a reconstrução inteira.
  const antesReap = K.retrato(conn, t); const eReap = K.falha(conn, K.scriptMesmoNome(conn, t, nova, { extra: registro })); const aposReap = K.retrato(conn, t);
  // Sondagem comum (anotada à parte): INSERT direto com o valor novo já em estado final. Por último, porque pode ficar no banco.
  const estadoFinal = K.falha(conn, "INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,submitted_at,status,completed_at,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('evo:2','ip','p1','OFFICE_LETTER','EVO-2',CURRENT_TIMESTAMP,'COMPLETED',CURRENT_TIMESTAMP,'staff','manage','evo:2')");
  registrar('CC-D1-evolucao', `reconstrução de academic_request (filhas diretas ${K.filhas(conn, t).length}; fecho ${fechoT.length}) para ampliar o CHECK de kind, na base populada`,
    'receita comum falha sem efeito; falha tardia desfaz tudo; reconstrução preserva linhas, IDs e relações e recria índices e gatilhos; chaves conferidas; valor novo aceito; escrita do serviço intacta (reaplicação e estado final pela origem nova anotados à parte)',
    { receitaComum: { erro: eRen, nadaMudou: K.compararRetratos(antes, aposRen).iguais }, falhaTardia: { erro: eRev, nadaMudou: K.compararRetratos(antes, aposRev).iguais && defAposRev === defAntes },
      procedimentoMesmoNome: { erro: eOk, retratosIguais: K.compararRetratos(antes, depois).iguais, objetosAntes: objsAntes.length, objetosDepois: objsDepois.length, gatilhos: objsDepois.filter((o) => o.type === 'trigger').map((o) => o.name), conferencias: conf },
      valorNovo, escritaDoServicoDepois: pos.ok,
      registroDeMigracao: { existe: 'schema_migrations (PK version, sha256)', reaplicacao: { erro: eReap, semEfeito: K.compararRetratos(antesReap, aposReap).iguais } },
      estadoFinalPelaOrigemNova: estadoFinal ?? 'aceito', fecho: fechoT },
    !!eRen && K.compararRetratos(antes, aposRen).iguais && !!eRev && K.compararRetratos(antes, aposRev).iguais && defAposRev === defAntes && !eOk && K.compararRetratos(antes, depois).iguais
      && objsDepois.length === objsAntes.length && conf.foreign_key_check === 0 && conf.integrity_check === 'ok' && valorNovo === null && pos.ok,
    { observacao: `O procedimento próprio do autor (007: tabelas novas do fecho, cópia, rename) foi reexecutado no caso dele (grade_room com grade_slot, M03/M04). Para academic_request, o fecho tem ${fechoT.length} tabelas; aqui foi aplicado o procedimento de mesmo nome. Um kind novo também exige mudar requestKinds e validateSubmission em service.mjs.` });
}

// CC-F1 (fidelidade ao legado) saiu daqui: as mesmas regras do legado são
// sondadas nas três propostas por f1_claude.mjs, f1_grok.py e f1_gpt.mjs.
console.log(JSON.stringify({ resumo: { proposta: PROPOSTA, sha: SHA, total: resultados.length, conformes: resultados.filter((r) => r.veredito === 'CONFORME').length,
  naoConformes: resultados.filter((r) => r.veredito !== 'CONFORME').map((r) => r.caso), ambiente: { node: process.version, sqlite: new DatabaseSync(':memory:').prepare('SELECT sqlite_version() AS v').get().v } } }));
