// Confronto do mandato 03, caso CC-E1: migration 009 do módulo sintético de
// ofícios para a proposta GPT (PR #11, c0b6e15), no estilo das migrations do
// autor (tabelas STRICT, histórico append-only por gatilho). O núcleo não
// tem catálogo de capacidades: a capacidade nova só vale se a visão
// current_grant (migration 006) for recriada com ela. A fila compartilhada
// (integration_job) exige exatamente um de documento, pedido ou processo de
// diploma e o executor (claimJob/finishJob) só aceita job ligado a pedido:
// o ensaio usa uma fila própria do módulo (office_dispatch).
import { createHash } from 'node:crypto';

export function migration009(plan) {
  const base = plan.find((m) => m.id === '006').statements.find((s) => s.startsWith('CREATE VIEW current_grant'));
  if (!base.includes("'job.execute')")) throw new Error('visão current_grant diferente da esperada');
  const statements = [
    `CREATE TABLE office_counter (
 unit_id TEXT NOT NULL REFERENCES org_unit(id), year INTEGER NOT NULL CHECK(year BETWEEN 2000 AND 2200),
 last_number INTEGER NOT NULL CHECK(last_number>=0), PRIMARY KEY(unit_id,year)
) STRICT;`,
    `CREATE TABLE office_batch (
 id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id),
 subject TEXT NOT NULL CHECK(length(subject) BETWEEN 3 AND 300),
 actor_account_id TEXT NOT NULL REFERENCES auth_account(id), grant_id TEXT NOT NULL REFERENCES auth_grant(id),
 correlation_id TEXT NOT NULL, issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;`,
    `CREATE TABLE office_letter (
 id TEXT PRIMARY KEY, batch_id TEXT NOT NULL REFERENCES office_batch(id),
 unit_id TEXT NOT NULL, year INTEGER NOT NULL, number INTEGER NOT NULL CHECK(number>=1),
 formal_number TEXT NOT NULL UNIQUE, subject TEXT NOT NULL,
 to_unit_id TEXT REFERENCES org_unit(id), to_person_id TEXT REFERENCES person(id),
 to_email TEXT NOT NULL CHECK(length(to_email) BETWEEN 6 AND 254 AND to_email=lower(to_email)),
 document_id TEXT REFERENCES document_object(id),
 status TEXT NOT NULL CHECK(status IN ('DRAFT','SENT','ANSWERED','CANCELLED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 FOREIGN KEY(unit_id,year) REFERENCES office_counter(unit_id,year),
 UNIQUE(unit_id,year,number),
 CHECK(to_unit_id IS NOT NULL OR to_person_id IS NOT NULL)
) STRICT;`,
    'CREATE INDEX office_letter_batch ON office_letter(batch_id);',
    `CREATE TABLE office_dispatch (
 letter_id TEXT PRIMARY KEY REFERENCES office_letter(id),
 state TEXT NOT NULL CHECK(state IN ('PENDING','LEASED','DONE','RETRY','DEAD')),
 attempt_count INTEGER NOT NULL DEFAULT 0 CHECK(attempt_count>=0),
 lease_token TEXT, lease_until TEXT, external_idempotency_key TEXT NOT NULL UNIQUE,
 draft_ref TEXT, last_error_code TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK((state='LEASED')=(lease_token IS NOT NULL AND lease_until IS NOT NULL))
) STRICT;`,
    `CREATE TABLE office_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT, letter_id TEXT NOT NULL REFERENCES office_letter(id),
 event TEXT NOT NULL CHECK(event IN ('ISSUED','DRAFT_CREATED','DISPATCH_FAILED','SENT','ANSWERED','CANCELLED')),
 status TEXT NOT NULL, actor_account_id TEXT NOT NULL REFERENCES auth_account(id),
 correlation_id TEXT NOT NULL, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;`,
    'CREATE INDEX office_history_letter ON office_history(letter_id,id);',
    "CREATE TRIGGER office_history_no_update BEFORE UPDATE ON office_history BEGIN SELECT RAISE(ABORT,'HISTORY_APPEND_ONLY'); END;",
    "CREATE TRIGGER office_history_no_delete BEFORE DELETE ON office_history BEGIN SELECT RAISE(ABORT,'HISTORY_APPEND_ONLY'); END;",
    'DROP VIEW current_grant;',
    base.replace("'job.execute')", "'job.execute','office.issue')"),
  ];
  const texto = statements.join('\n\n') + '\n';
  return { id: '009', name: '009_ofi_ensaio.sql', sha256: createHash('sha256').update(texto).digest('hex'), statements, texto };
}
