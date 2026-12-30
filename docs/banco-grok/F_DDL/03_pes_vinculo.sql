-- =====================================================================
-- Vínculos de pessoa (depende de org_ e aca_)
-- =====================================================================
CREATE TABLE pes_vinculo (
  id                  TEXT PRIMARY KEY,
  pessoa_id           TEXT NOT NULL REFERENCES pes_pessoa(id),
  categoria           TEXT NOT NULL CHECK (categoria IN ('ALUNO','DOCENTE','SERVIDOR','EXTERNO','INTERCAMBISTA')),
  unidade_id          TEXT REFERENCES org_unidade(id),
  curso_id            TEXT REFERENCES aca_curso(id),
  ingresso_semestre_id TEXT REFERENCES aca_semestre(id),
  valido_desde        TEXT NOT NULL CHECK (valido_desde GLOB '????-??-??T??:??:??*Z'),
  valido_ate          TEXT CHECK (valido_ate IS NULL OR valido_ate GLOB '????-??-??T??:??:??*Z'),
  origem              TEXT NOT NULL CHECK (origem IN ('MANUAL','MIGRACAO','AUTOCADASTRO','JUPITER')),
  versao              INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em           TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em       TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (categoria <> 'ALUNO' OR curso_id IS NOT NULL),
  CHECK (categoria <> 'ALUNO' OR ingresso_semestre_id IS NOT NULL),
  CHECK (valido_ate IS NULL OR valido_ate >= valido_desde)
);
CREATE INDEX ix_pes_vinculo_pessoa ON pes_vinculo (pessoa_id, categoria);
