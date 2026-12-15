-- Prova de reconstrução conservadora de tabela-folha com FK pessoa -> e-mail.
-- NÃO reconstrua tabelas-pai referenciadas sem plano específico para FKs filhas.
BEGIN IMMEDIATE;
CREATE TABLE person_email__new (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES person(id) ON DELETE RESTRICT,
 email TEXT NOT NULL COLLATE NOCASE,
 kind TEXT NOT NULL CHECK(kind IN ('USP','CONTACT','OTHER')),
 valid_from TEXT NOT NULL, valid_until TEXT,
 is_primary INTEGER NOT NULL DEFAULT 0 CHECK(is_primary IN (0,1)),
 CHECK(valid_until IS NULL OR valid_until>valid_from)
) STRICT;
INSERT INTO person_email__new(id,person_id,email,kind,valid_from,valid_until,is_primary)
SELECT id,person_id,email,kind,valid_from,valid_until,0 FROM person_email;
DROP TABLE person_email;
ALTER TABLE person_email__new RENAME TO person_email;
CREATE UNIQUE INDEX person_email_active_uq ON person_email(email) WHERE valid_until IS NULL;
CREATE UNIQUE INDEX person_email_primary_uq ON person_email(person_id) WHERE valid_until IS NULL AND is_primary=1;
COMMIT;
PRAGMA foreign_key_check;
