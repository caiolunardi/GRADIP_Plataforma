// Confronto do mandato 03, caso CC-E1 (extensão por módulo): o módulo
// sintético de ofícios aplicado à proposta GPT (PR #11, c0b6e15). Usa
// service.mjs, fixtures.mjs e plan.json da cópia intacta do laboratório e a
// migration 009 de ofi_gpt_009.mjs. Os auxiliares do serviço (guard,
// certain, assertUpdated, audit, changeOnce) não são exportados: o ensaio
// os reproduz com o mesmo SQL. Dados fictícios, SQLite em memória. Uso:
//   node --no-warnings ofi_gpt.mjs <lab intacto>
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migration009 } from './ofi_gpt_009.mjs';

const LAB = process.argv[2];
const svc = await import(pathToFileURL(join(LAB, 'service.mjs')).href);
const fx = await import(pathToFileURL(join(LAB, 'fixtures.mjs')).href);
const { testKey } = await import(pathToFileURL(join(LAB, 'routes.mjs')).href);
const plan = JSON.parse(readFileSync(join(LAB, 'plan.json'), 'utf8'));
const M009 = migration009(plan);
const PROPOSTA = 'GPT'; const SHA = 'c0b6e15a73be93c2c6cd3917c0bea8ad70a1f374';
const saida = [];
function registrar(caso, exercido, esperado, observado, passou) {
  const r = { proposta: PROPOSTA, sha: SHA, caso, exercido, esperado, observado, veredito: passou ? 'CONFORME' : 'NAO_CONFORME' };
  saida.push(r); console.log(JSON.stringify(r));
}
function adaptador(connection) {
  connection.exec('PRAGMA foreign_keys=ON');
  function execute({ sql, params }) { const st = connection.prepare(sql); if (st.columns().length) return { rows: st.all(...params), meta: null }; st.run(...params); return { rows: [], meta: null }; }
  return {
    async first(q) { return execute(q).rows[0] ?? null; },
    async batch(qs) { connection.exec('BEGIN IMMEDIATE'); try { const r = qs.map(execute); connection.exec('COMMIT'); return r; } catch (e) { connection.exec('ROLLBACK'); throw e; } },
  };
}
const { sql } = svc;
async function migrar(db, m) { await db.batch([...m.statements.map((s) => sql(s)), sql('INSERT INTO schema_migrations(version,sha256) VALUES(?,?)', m.id, m.sha256)]); }
const conn = new DatabaseSync(':memory:'); const db = adaptador(conn);
await migrar(db, plan.find((m) => m.id === '001')); await db.batch(fx.baseFixtures);
for (const id of ['002', '004', '005', '006']) await migrar(db, plan.find((m) => m.id === id));
await db.batch(fx.domainFixtures); await migrar(db, plan.find((m) => m.id === '007')); await migrar(db, plan.find((m) => m.id === '008'));
const um = (q, ...p) => Object.values(conn.prepare(q).get(...p) ?? { n: null })[0];
const todos = (q, ...p) => conn.prepare(q).all(...p);

// 1. Estrutura.
const mestre = () => new Map(todos("SELECT type, name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%'").map((x) => [`${x.type}:${x.name}`, x.sql]));
const linhas = () => new Map(todos("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").map((x) => [x.name, um(`SELECT count(*) FROM "${x.name}"`)]));
const m0 = mestre(); const l0 = linhas(); let erro = null;
try { await migrar(db, M009); } catch (e) { erro = e.message; }
const m1 = mestre(); const l1 = linhas();
const alterados = [...m0.keys()].filter((k) => m1.get(k) !== m0.get(k));
const novos = [...m1.keys()].filter((k) => !m0.has(k));
const fora = [...l1.keys()].filter((t) => !t.startsWith('office_') && l1.get(t) !== l0.get(t)).map((t) => `${t} +${l1.get(t) - (l0.get(t) ?? 0)}`);
registrar('CC-E1a', 'aplicar a migration 009 do ensaio depois de 001…008 com as fixtures do autor; comparar sqlite_schema objeto a objeto e as linhas por tabela',
  'nenhum objeto existente alterado; objetos novos só do módulo; fora do módulo, só linhas de referência',
  { erro, alterados, novos: { tabelas: novos.filter((k) => k.startsWith('table:')).length, indices: novos.filter((k) => k.startsWith('index:')).length, gatilhos: novos.filter((k) => k.startsWith('trigger:')).length, nomes: novos }, linhasForaDoModulo: fora,
    motivo: 'sem catálogo de capacidades, a capacidade office.issue só vale com a visão current_grant recriada (núcleo)' },
  erro === null && alterados.length === 0 && novos.every((k) => /office_/.test(k)));

// 2. Dados do ambiente: órgão CG, vínculo e grants da equipe nele.
await db.batch([
  "INSERT INTO org_unit(id,code,name,parent_id) VALUES ('cg','CG','Comissao Ficticia','ip')",
  "INSERT INTO person(id,display_name) VALUES ('pa','Chefia Ficticia A'),('pb','Chefia Ficticia B')",
  "INSERT INTO affiliation(id,person_id,org_unit_id,role,starts_on,ends_on) VALUES ('f3cg','p3','cg','STAFF','2000-01-01',NULL)",
  "INSERT INTO auth_grant(id,account_id,unit_id,capability,issued_at,expires_at) VALUES ('office','staff','cg','office.issue','2000-01-01',NULL),('executor-cg','staff','cg','job.execute','2000-01-01',NULL)",
].map((s) => sql(s)));

// 3. Serviço do módulo no molde do autor (gate no batch, idempotency_record com HMAC, auditoria explícita).
const guard = (statement, ...params) => sql('INSERT INTO command_guard(failure) ' + statement, ...params);
const certain = (statement, ...params) => guard("SELECT CASE WHEN NOT EXISTS (" + statement + ") THEN 'AUTH' END", ...params);
const assertUpdated = () => guard("SELECT CASE WHEN changes()<>1 THEN 'VERSION' END");
const audit = (entity, id, operation, actor, grant, key, metadata) => sql('INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,after_json) VALUES(?,?,?,?,?,?,?)', entity, id, operation, actor, grant, key, JSON.stringify(metadata));
async function changeOnce(actor, operation, key, id, payload, gate, steps) {
  const fingerprint = await svc.payloadFingerprint(testKey, payload);
  const lookup = sql("SELECT result_ref,payload_sha256 FROM idempotency_record WHERE account_id=? AND operation=? AND idempotency_key=? AND status='SUCCEEDED'", actor, operation, key);
  const previa = (await db.batch([gate, lookup]))[1].rows[0];
  if (previa) { if (previa.payload_sha256 !== fingerprint) throw new svc.ContractError('IDEMPOTENCY_CONFLICT'); return { id: previa.result_ref, replay: true }; }
  await db.batch([gate, sql("INSERT INTO idempotency_record(id,account_id,operation,idempotency_key,payload_sha256,status,result_ref) VALUES(?,?,?,?,?,'SUCCEEDED',?)", JSON.stringify([actor, operation, key]), actor, operation, key, fingerprint, id), ...steps]);
  return { id, replay: false };
}
async function issueBatch(actor, { unit, grant, key, batch, letters, badEmailAt = null }) {
  const gate = certain("SELECT 1 FROM current_grant WHERE account_id=? AND id=? AND unit_id=? AND capability='office.issue'", actor, grant, unit);
  const k = letters.length;
  const steps = [
    sql('INSERT INTO office_counter(unit_id,year,last_number) VALUES(?,2027,?) ON CONFLICT(unit_id,year) DO UPDATE SET last_number=last_number+excluded.last_number', unit, k),
    sql('INSERT INTO office_batch(id,unit_id,subject,actor_account_id,grant_id,correlation_id) VALUES(?,?,?,?,?,?)', batch, unit, 'Grade horaria ficticia', actor, grant, key),
  ];
  letters.forEach((l, i) => {
    const n = `(c.last_number-${k}+${i + 1})`;
    steps.push(
      sql(`INSERT INTO office_letter(id,batch_id,unit_id,year,number,formal_number,subject,to_unit_id,to_person_id,to_email,document_id,status)
        SELECT ?,?,c.unit_id,c.year,${n},'Of.'||u.code||'/'||printf('%03d',${n})||'/IP/'||strftime('%d%m%Y','now'),?,?,?,?,NULL,'DRAFT' FROM office_counter c JOIN org_unit u ON u.id=c.unit_id WHERE c.unit_id=? AND c.year=2027`,
      l.id, batch, 'Grade horaria ficticia', l.toUnit, l.toPerson, i === badEmailAt ? 'Fora@Do.Padrao' : l.email, unit),
      sql("INSERT INTO office_dispatch(letter_id,state,external_idempotency_key) VALUES(?,'PENDING',?)", l.id, 'office-draft:' + l.id),
      sql("INSERT INTO office_history(letter_id,event,status,actor_account_id,correlation_id) VALUES(?,'ISSUED','DRAFT',?,?)", l.id, actor, key));
  });
  steps.push(audit('office_batch', batch, 'ISSUE', actor, grant, key, { letters: k }));
  return changeOnce(actor, 'office.issue', key, batch, [unit, grant, batch, letters.map((l) => [l.id, l.toUnit, l.toPerson, l.email])], gate, steps);
}
const escopo = ' AND EXISTS (SELECT 1 FROM office_letter l WHERE l.id=office_dispatch.letter_id AND l.unit_id=?)';
const claimDispatch = (actor, { letter, unit, grant, token, correlation }) => db.batch([
  certain("SELECT 1 FROM current_grant WHERE account_id=? AND id=? AND unit_id=? AND capability='job.execute'", actor, grant, unit),
  sql("UPDATE office_dispatch SET state='LEASED',lease_token=?,lease_until=datetime('now','+2 minutes'),attempt_count=attempt_count+1 WHERE letter_id=? AND state IN ('PENDING','RETRY')" + escopo, token, letter, unit), assertUpdated(),
  audit('office_dispatch', letter, 'CLAIM', actor, grant, correlation, { state: 'LEASED' })]);
const finishDispatch = (actor, { letter, unit, grant, token, correlation, outcome, draft = null, error = null }) => db.batch([
  certain("SELECT 1 FROM current_grant WHERE account_id=? AND id=? AND unit_id=? AND capability='job.execute'", actor, grant, unit),
  sql("UPDATE office_dispatch SET state=?,lease_token=NULL,lease_until=NULL,draft_ref=?,last_error_code=? WHERE letter_id=? AND state='LEASED' AND lease_token=? AND julianday(lease_until)>julianday('now')" + escopo, outcome, draft, error, letter, token, unit), assertUpdated(),
  sql("INSERT INTO office_history(letter_id,event,status,actor_account_id,correlation_id) SELECT id,CASE ? WHEN 'DONE' THEN 'DRAFT_CREATED' ELSE 'DISPATCH_FAILED' END,status,?,? FROM office_letter WHERE id=?", outcome, actor, correlation, letter),
  audit('office_dispatch', letter, 'FINISH', actor, grant, correlation, { outcome, error })]);
async function tentar(fn) { try { return { ok: true, r: await fn() }; } catch (e) { return { ok: false, erro: e instanceof svc.ContractError ? e.code : e.message }; } }
const foto = () => ({ contador: um("SELECT last_number FROM office_counter WHERE unit_id='cg' AND year=2027"), lotes: um('SELECT count(*) FROM office_batch'), oficios: um('SELECT count(*) FROM office_letter'),
  semDocumento: um('SELECT count(*) FROM office_letter WHERE document_id IS NULL'), expedicoes: um('SELECT count(*) FROM office_dispatch'), tramites: um('SELECT count(*) FROM office_history'),
  eventos: um("SELECT count(*) FROM security_audit_event WHERE entity_type='office_batch'") });
const letters = [{ id: 'letter-a', toUnit: 'dep', toPerson: 'pa', email: 'chefia-a@example.invalid' }, { id: 'letter-b', toUnit: 'ip', toPerson: 'pb', email: 'chefia-b@example.invalid' }];
{
  const a = foto(); const x = await tentar(() => issueBatch('staff', { unit: 'cg', grant: 'office', key: 'office:k0', batch: 'batch-0', letters, badEmailAt: 1 })); const d = foto();
  registrar('CC-E1b', 'emissão de lote com 2 destinos em que a 2ª linha de ofício viola um CHECK, depois de contador, lote, 1º ofício, expedição e histórico', 'falha; nada fica', { ...x, antes: a, depois: d }, !x.ok && JSON.stringify(a) === JSON.stringify(d));
}
{
  const a = foto();
  const x1 = await tentar(() => issueBatch('staff', { unit: 'cg', grant: 'manage', key: 'office:k1', batch: 'batch-1', letters }));
  const x2 = await tentar(() => issueBatch('staff', { unit: 'ip', grant: 'office', key: 'office:k2', batch: 'batch-2', letters }));
  const d = foto();
  registrar('CC-E1c', "emissão com o grant 'manage' (request.manage, sem office.issue) e com o grant 'office' (unidade cg) pedindo a unidade ip", 'AUTH_NOT_CURRENT nos dois; nenhum número consumido',
    { semCapacidade: x1, outraUnidade: x2, antes: a, depois: d }, !x1.ok && /AUTH_NOT_CURRENT/.test(x1.erro) && !x2.ok && /AUTH_NOT_CURRENT/.test(x2.erro) && JSON.stringify(a) === JSON.stringify(d));
}
{
  const a = foto(); const x = await tentar(() => issueBatch('staff', { unit: 'cg', grant: 'office', key: 'office:k3', batch: 'batch-3', letters })); const d = foto();
  const numeros = todos('SELECT formal_number FROM office_letter ORDER BY number').map((r) => r.formal_number);
  const rr = await tentar(() => issueBatch('staff', { unit: 'cg', grant: 'office', key: 'office:k3', batch: 'batch-3', letters })); const d2 = foto();
  registrar('CC-E1d', "emissão autorizada (grant 'office', unidade cg) de lote com 2 destinos, sem documento; depois, a mesma chave repetida",
    'contador 2, 2 ofícios DRAFT sem documento com números 001 e 002, 2 expedições, 2 históricos, 1 evento; repetição devolve o registrado sem mudar nada',
    { ...x, numeros, antes: a, depois: d, repeticao: rr, depoisDaRepeticao: d2 },
    x.ok && d.contador === 2 && d.oficios === 2 && d.semDocumento === 2 && d.expedicoes === 2 && d.tramites === 2 && d.eventos === 1 && numeros.map((s) => s.split('/')[1]).join() === '001,002' && rr.ok && rr.r.replay === true && JSON.stringify(d) === JSON.stringify(d2));
}
{
  const p = (letter, token) => ({ letter, unit: 'cg', grant: 'executor-cg', token, correlation: 'run:' + token });
  const c1 = await tentar(() => claimDispatch('staff', p('letter-a', 'tok-a'))); const c2 = await tentar(() => claimDispatch('staff', p('letter-b', 'tok-b')));
  const ok = await tentar(() => finishDispatch('staff', { ...p('letter-a', 'tok-a'), outcome: 'DONE', draft: 'rascunho-ficticio-1' }));
  const fa = await tentar(() => finishDispatch('staff', { ...p('letter-b', 'tok-b'), outcome: 'DEAD', error: 'DESTINATARIO_RECUSADO' }));
  const rp = await tentar(() => finishDispatch('staff', { ...p('letter-b', 'tok-b'), outcome: 'DEAD', error: 'DESTINATARIO_RECUSADO' }));
  const estado = todos("SELECT l.formal_number, l.status, l.document_id, d.state, d.draft_ref, d.last_error_code FROM office_letter l JOIN office_dispatch d ON d.letter_id=l.id ORDER BY l.number");
  const trilha = todos(`SELECT l.formal_number, h.event, h.status, e.entity_type, e.operation FROM office_history h JOIN office_letter l ON l.id=h.letter_id
    JOIN security_audit_event e ON e.correlation_id=h.correlation_id AND (e.entity_type='office_batch' OR (e.entity_type='office_dispatch' AND e.entity_id=h.letter_id AND e.operation='FINISH')) ORDER BY l.number, h.id`);
  const fk = todos('PRAGMA foreign_key_check'); const integ = um('PRAGMA integrity_check');
  registrar('CC-E1e', "fila própria do módulo: reserva das 2 expedições pelo grant 'executor-cg' (job.execute); conclusão da 1ª (DONE) e falha da 2ª (DEAD, DESTINATARIO_RECUSADO); repetir a falha",
    'reservas e conclusões aceitas; 001 com rascunho e 002 DEAD, os dois DRAFT; trilha ISSUED → DRAFT_CREATED / DISPATCH_FAILED ligada aos eventos; repetição recusada sem efeito; FK e integridade ok',
    { reservas: [c1.ok, c2.ok], conclusao: ok.ok, falha: fa.ok, repeticao: rp, estado, trilha, fk: fk.length, integridade: integ,
      nota: "integration_job exige documento, pedido ou processo de diploma e o executor só aceita job ligado a pedido (jobScope): a fila foi duplicada no módulo" },
    c1.ok && c2.ok && ok.ok && fa.ok && !rp.ok && /VERSION_CONFLICT/.test(rp.erro) && estado[0].state === 'DONE' && estado[1].state === 'DEAD' && estado.every((e) => e.status === 'DRAFT' && e.document_id === null)
      && trilha.length === 4 && fk.length === 0 && integ === 'ok');
}
// Caminho alternativo, por inspeção: usar a fila compartilhada.
{
  const r = await tentar(() => db.batch([sql("INSERT INTO integration_job(id,kind,state,external_idempotency_key) VALUES('office-job','OFFICE_DRAFT','PENDING','office-job')")]));
  const dep = todos("SELECT name FROM sqlite_schema WHERE type='table' AND sql LIKE '%REFERENCES integration_job%'").map((x) => x.name);
  registrar('CC-E1f', 'tentar gravar na fila compartilhada um job sem documento, pedido nem processo de diploma (o caso do ofício sem documento)', 'recusa pelo CHECK; para aceitar, reconstruir integration_job e mudar jobScope no service.mjs',
    { ...r, tabelasQueReferenciamIntegrationJob: dep }, !r.ok && /CHECK/.test(r.erro));
}
console.error(`${saida.filter((r) => r.veredito === 'CONFORME').length}/${saida.length} conformes`);
