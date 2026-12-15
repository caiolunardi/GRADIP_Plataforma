-- =====================================================================
-- Domínio AUDITORIA (aud_)
-- Evento + alterações gravados no MESMO batch da mudança (AUD-01).
-- Encadeamento SHA-256 feito por job assíncrono em aud_selo (AUD-03).
-- =====================================================================

CREATE TABLE aud_dicionario_evento (
  codigo       TEXT PRIMARY KEY CHECK (codigo GLOB '[A-Z]*.[A-Z]*' AND codigo NOT GLOB '*[^A-Z0-9_.]*'),
  categoria    TEXT NOT NULL CHECK (categoria IN ('ACESSO','CADASTRO','SOLICITACAO','DOCUMENTO','COLACAO','CURRICULO','GRADE','CONFIGURACAO','INTEGRACAO','MIGRACAO','SEGURANCA')),
  criticidade  TEXT NOT NULL CHECK (criticidade IN ('BAIXA','MEDIA','ALTA','CRITICA')),
  descricao    TEXT NOT NULL,
  criado_em    TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE aud_evento (
  id              TEXT PRIMARY KEY,
  codigo          TEXT NOT NULL REFERENCES aud_dicionario_evento(codigo),
  ator_tipo       TEXT NOT NULL CHECK (ator_tipo IN ('PESSOA','SISTEMA','INTEGRACAO','MIGRACAO')),
  ator_pessoa_id  TEXT REFERENCES pes_pessoa(id),
  sessao_id       TEXT REFERENCES ace_sessao(id),
  permissao_codigo TEXT,                         -- permissão que autorizou
  entidade_tipo   TEXT NOT NULL,
  entidade_id     TEXT,
  resultado       TEXT NOT NULL CHECK (resultado IN ('OK','RECUSADO','CONFLITO','ERRO','NEGADO')),
  correlacao_id   TEXT NOT NULL,                 -- liga eventos de uma mesma requisição/job
  origem          TEXT NOT NULL CHECK (origem IN ('API','CRON','EXECUTOR_INTEGRACAO','MIGRACAO','IMPORTACAO_LEGADO')),
  contexto_json   TEXT CHECK (contexto_json IS NULL OR json_valid(contexto_json)),
  hash_legado     TEXT,                          -- hash do núcleo Apps Script, importado sem recalcular
  ocorrido_em     TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??*Z'),   -- legado: instante original
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (ator_tipo <> 'PESSOA' OR ator_pessoa_id IS NOT NULL)
);
CREATE INDEX ix_aud_evento_entidade ON aud_evento (entidade_tipo, entidade_id, criado_em);
CREATE INDEX ix_aud_evento_ator ON aud_evento (ator_pessoa_id, criado_em);
CREATE INDEX ix_aud_evento_criado ON aud_evento (criado_em, id);

CREATE TABLE aud_alteracao (
  id          TEXT PRIMARY KEY,
  evento_id   TEXT NOT NULL REFERENCES aud_evento(id),
  campo       TEXT NOT NULL,
  antes       TEXT,
  depois      TEXT,
  mascarado   INTEGER NOT NULL DEFAULT 0 CHECK (mascarado IN (0,1)),   -- 1 = antes/depois são sha256 (AUD-07)
  CHECK (mascarado = 0 OR ((antes IS NULL OR length(antes) = 64) AND (depois IS NULL OR length(depois) = 64)))
);
CREATE INDEX ix_aud_alteracao_evento ON aud_alteracao (evento_id);

-- Selo encadeado: seq contínuo, preenchido uma única vez pelo job de selagem.
CREATE TABLE aud_selo (
  seq            INTEGER PRIMARY KEY CHECK (seq >= 1),
  evento_id      TEXT NOT NULL UNIQUE REFERENCES aud_evento(id),
  hash_anterior  TEXT NOT NULL CHECK (length(hash_anterior) = 64),
  hash           TEXT NOT NULL UNIQUE CHECK (length(hash) = 64),
  selado_em      TEXT NOT NULL CHECK (selado_em GLOB '????-??-??T??:??:??*Z')
);
-- seq sem lacunas e encadeado ao anterior
CREATE TRIGGER trg_aud_selo_sequencia BEFORE INSERT ON aud_selo
WHEN NEW.seq <> coalesce((SELECT max(seq) FROM aud_selo), 0) + 1
  OR NEW.hash_anterior <> coalesce((SELECT hash FROM aud_selo WHERE seq = NEW.seq - 1), '0000000000000000000000000000000000000000000000000000000000000000')
BEGIN SELECT RAISE(ABORT, 'SELO_FORA_DE_ORDEM'); END;
