-- =====================================================================
-- Domínio MIGRAÇÃO (mig_) — linhagem de cada linha importada.
-- Nunca guarda o ID real da planilha: usa a chave lógica do ID_INDEX.
-- Nenhuma deduplicação silenciosa: conflito vira mig_divergencia.
-- =====================================================================

CREATE TABLE mig_lote (
  id              TEXT PRIMARY KEY,
  origem_chave    TEXT NOT NULL CHECK (origem_chave NOT GLOB '*[^A-Z0-9_]*'),   -- ex.: PLANILHA_ALUNOS
  aba             TEXT NOT NULL,
  extracao_sha256 TEXT NOT NULL CHECK (length(extracao_sha256) = 64),
  situacao        TEXT NOT NULL CHECK (situacao IN ('CARREGADO','VALIDADO','APLICADO','REVERTIDO','DESCARTADO')),
  linhas_lidas    INTEGER NOT NULL DEFAULT 0 CHECK (linhas_lidas >= 0),
  iniciado_por    TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  aplicado_em     TEXT CHECK (aplicado_em IS NULL OR aplicado_em GLOB '????-??-??T??:??:??*Z'),
  resumo_json     TEXT CHECK (resumo_json IS NULL OR json_valid(resumo_json)),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1)
);
CREATE TRIGGER trg_mig_lote_aplicar BEFORE UPDATE OF situacao ON mig_lote
WHEN NEW.situacao = 'APLICADO' AND OLD.situacao <> 'APLICADO'
 AND EXISTS (SELECT 1 FROM mig_divergencia d WHERE d.lote_id = NEW.id AND d.situacao = 'ABERTA' AND d.bloqueante = 1)
BEGIN SELECT RAISE(ABORT, 'DIVERGENCIA_BLOQUEANTE_ABERTA'); END;

CREATE TABLE mig_linha_origem (
  id              TEXT PRIMARY KEY,
  lote_id         TEXT NOT NULL REFERENCES mig_lote(id),
  linha_numero    INTEGER NOT NULL CHECK (linha_numero >= 1),
  chave_origem    TEXT,                          -- ex.: Registro ID / Protocolo ID / Pedido ID
  linha_sha256    TEXT NOT NULL CHECK (length(linha_sha256) = 64),
  entidade_tipo   TEXT,
  entidade_id     TEXT,
  situacao        TEXT NOT NULL CHECK (situacao IN ('IMPORTADA','DIVERGENTE','IGNORADA')),
  UNIQUE (lote_id, linha_numero),
  CHECK (situacao <> 'IMPORTADA' OR entidade_id IS NOT NULL)
);
CREATE INDEX ix_mig_linha_entidade ON mig_linha_origem (entidade_tipo, entidade_id);

CREATE TABLE mig_divergencia (
  id               TEXT PRIMARY KEY,
  lote_id          TEXT NOT NULL REFERENCES mig_lote(id),
  linha_origem_id  TEXT REFERENCES mig_linha_origem(id),
  codigo           TEXT NOT NULL CHECK (codigo IN ('DUPLICIDADE','VALOR_DESCONHECIDO','FORMATO_INVALIDO','REFERENCIA_AUSENTE','CONFLITO_IDENTIDADE','OUTRO')),
  descricao        TEXT NOT NULL,
  bloqueante       INTEGER NOT NULL DEFAULT 1 CHECK (bloqueante IN (0,1)),
  situacao         TEXT NOT NULL CHECK (situacao IN ('ABERTA','DECIDIDA')),
  decisao          TEXT,
  decidido_por     TEXT REFERENCES pes_pessoa(id),
  decidido_em      TEXT CHECK (decidido_em IS NULL OR decidido_em GLOB '????-??-??T??:??:??*Z'),
  versao           INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK (situacao = 'ABERTA' OR (decisao IS NOT NULL AND decidido_por IS NOT NULL AND decidido_em IS NOT NULL))
);

CREATE TABLE mig_mapa_valor (
  id            TEXT PRIMARY KEY,
  dominio       TEXT NOT NULL,                   -- ex.: 'ESTADO_EXCLUSAO'
  valor_legado  TEXT NOT NULL,                   -- valor exato normalizado (trim)
  valor_novo    TEXT NOT NULL,
  aprovado_por  TEXT NOT NULL REFERENCES pes_pessoa(id),
  aprovado_em   TEXT NOT NULL CHECK (aprovado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (dominio, valor_legado)
);
