-- =====================================================================
-- Domínio DOCUMENTOS (doc_) — o arquivo fica no Drive; o banco guarda
-- metadados, hash e vínculos. Nenhum conteúdo de documento no banco.
-- =====================================================================

CREATE TABLE doc_tipo (
  codigo          TEXT PRIMARY KEY CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome            TEXT NOT NULL,
  mimes_permitidos TEXT NOT NULL CHECK (json_valid(mimes_permitidos) AND json_type(mimes_permitidos) = 'array'),
  max_bytes       INTEGER NOT NULL CHECK (max_bytes BETWEEN 1 AND 104857600),
  classificacao   INTEGER NOT NULL CHECK (classificacao BETWEEN 0 AND 4),
  ativo           INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1))
);

CREATE TABLE doc_arquivo (
  id                 TEXT PRIMARY KEY,
  tipo_codigo        TEXT NOT NULL REFERENCES doc_tipo(codigo),
  armazenamento      TEXT NOT NULL DEFAULT 'DRIVE' CHECK (armazenamento IN ('DRIVE')),
  referencia_externa TEXT,                    -- ID do arquivo no Drive; preenchido pelo executor (job); nível 1
  nome_arquivo       TEXT NOT NULL CHECK (length(nome_arquivo) BETWEEN 1 AND 255),
  mime               TEXT NOT NULL,
  bytes              INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 104857600),
  sha256             TEXT NOT NULL CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
  classificacao      INTEGER NOT NULL CHECK (classificacao BETWEEN 0 AND 4),
  situacao           TEXT NOT NULL CHECK (situacao IN ('AGUARDANDO_UPLOAD','ARMAZENADO','REMOVIDO','FALHOU')),
  enviado_por        TEXT REFERENCES pes_pessoa(id),
  criado_em          TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  removido_em        TEXT CHECK (removido_em IS NULL OR removido_em GLOB '????-??-??T??:??:??*Z'),
  removido_por       TEXT REFERENCES pes_pessoa(id),
  motivo_remocao     TEXT,
  versao             INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK ((situacao = 'REMOVIDO') = (removido_em IS NOT NULL)),
  CHECK (situacao <> 'ARMAZENADO' OR referencia_externa IS NOT NULL)
);
CREATE INDEX ix_doc_arquivo_sha ON doc_arquivo (sha256);
-- Mime e tamanho conferidos contra o tipo
CREATE TRIGGER trg_doc_arquivo_tipo BEFORE INSERT ON doc_arquivo
WHEN NEW.bytes > (SELECT max_bytes FROM doc_tipo WHERE codigo = NEW.tipo_codigo)
  OR NOT EXISTS (SELECT 1 FROM doc_tipo t, json_each(t.mimes_permitidos) m WHERE t.codigo = NEW.tipo_codigo AND m.value = NEW.mime)
BEGIN SELECT RAISE(ABORT, 'DOCUMENTO_INVALIDO'); END;

CREATE TABLE doc_vinculo (
  id             TEXT PRIMARY KEY,
  arquivo_id     TEXT NOT NULL REFERENCES doc_arquivo(id),
  entidade_tipo  TEXT NOT NULL CHECK (entidade_tipo IN ('SOL_VERSAO','COL_PROCESSO','PES_PESSOA','GRD_GRADE','MIG_LOTE')),
  entidade_id    TEXT NOT NULL,
  origem         TEXT NOT NULL CHECK (origem IN ('ENVIADO','REUTILIZADO','GERADO','MIGRADO')),
  criado_por     TEXT REFERENCES pes_pessoa(id),
  criado_em      TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (arquivo_id, entidade_tipo, entidade_id)
);
CREATE INDEX ix_doc_vinculo_entidade ON doc_vinculo (entidade_tipo, entidade_id);

CREATE TABLE doc_modelo (
  codigo          TEXT PRIMARY KEY CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome            TEXT NOT NULL,
  recurso_chave   TEXT NOT NULL,              -- chave lógica em sys_recurso_externo (ex.: TEMPLATE_OFICIO_ID)
  versao_modelo   INTEGER NOT NULL DEFAULT 1 CHECK (versao_modelo >= 1),
  ativo           INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1))
);

CREATE TABLE doc_gerado (
  id              TEXT PRIMARY KEY,
  modelo_codigo   TEXT NOT NULL REFERENCES doc_modelo(codigo),
  versao_modelo   INTEGER NOT NULL,
  entidade_tipo   TEXT NOT NULL CHECK (entidade_tipo IN ('COL_PROCESSO','SOL_SOLICITACAO','PES_PESSOA','COL_COLACAO')),
  entidade_id     TEXT NOT NULL,
  arquivo_id      TEXT REFERENCES doc_arquivo(id),
  job_id          TEXT,                        -- int_job.id
  situacao        TEXT NOT NULL CHECK (situacao IN ('SOLICITADO','GERADO','FALHOU')),
  solicitado_por  TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK (situacao <> 'GERADO' OR arquivo_id IS NOT NULL)
);
