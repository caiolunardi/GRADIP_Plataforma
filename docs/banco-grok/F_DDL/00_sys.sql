-- =====================================================================
-- GRADIP — DDL independente (Grok) — domínio SISTEMA (sys_)
-- Dialeto: SQLite 3.4x / Cloudflare D1. Portável para PostgreSQL (ver C §8).
-- Convenção de instante: TEXT ISO 8601 UTC 'YYYY-MM-DDTHH:MM:SS.sssZ'.
-- Nenhum ID real de recurso Google é versionado: sys_recurso_externo é
-- preenchido apenas no banco de cada ambiente.
-- =====================================================================

CREATE TABLE sys_modulo (
  codigo        TEXT PRIMARY KEY CHECK (codigo GLOB '[A-Z]*' AND codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome          TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 120),
  descricao     TEXT,
  ativo         INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  criado_em     TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE sys_parametro (
  chave         TEXT PRIMARY KEY CHECK (chave NOT GLOB '*[^a-z0-9_.]*'),
  valor         TEXT NOT NULL,
  tipo          TEXT NOT NULL CHECK (tipo IN ('TEXTO','INTEIRO','DECIMAL','BOOLEANO','JSON','DURACAO_S')),
  descricao     TEXT NOT NULL,
  classificacao INTEGER NOT NULL DEFAULT 0 CHECK (classificacao BETWEEN 0 AND 4),
  versao        INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_por TEXT,                      -- pes_pessoa.id (sem FK: parâmetros existem antes de pessoas)
  CHECK (tipo <> 'JSON' OR json_valid(valor))
);

-- Chave lógica (herdada do ID_INDEX) -> referência real por ambiente.
CREATE TABLE sys_recurso_externo (
  id            TEXT PRIMARY KEY,
  chave         TEXT NOT NULL CHECK (chave NOT GLOB '*[^A-Z0-9_]*'),
  tipo          TEXT NOT NULL CHECK (tipo IN ('PLANILHA','PASTA','MODELO_DOC','PROJETO_APPS_SCRIPT','OUTRO')),
  ambiente      TEXT NOT NULL CHECK (ambiente IN ('LOCAL','HOMOLOGACAO','PRODUCAO')),
  referencia    TEXT NOT NULL,              -- ID do Drive etc. NUNCA em arquivo versionado
  ativo         INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  versao        INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em     TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (chave, ambiente)
);

-- Idempotência de comandos (SOL-02 / INV-07). A resposta é gravada no MESMO batch.
CREATE TABLE sys_idempotencia (
  escopo          TEXT NOT NULL,            -- ex.: 'sol.submeter', 'int.job.concluir'
  chave           TEXT NOT NULL CHECK (length(chave) BETWEEN 16 AND 128),
  hash_requisicao TEXT NOT NULL CHECK (length(hash_requisicao) = 64),
  resposta_json   TEXT NOT NULL CHECK (json_valid(resposta_json)),
  pessoa_id       TEXT,                     -- quem originou (pode ser NULL para integrações)
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  expira_em       TEXT NOT NULL CHECK (expira_em GLOB '????-??-??T??:??:??*Z'),
  PRIMARY KEY (escopo, chave)
);
CREATE INDEX ix_sys_idempotencia_expira ON sys_idempotencia (expira_em);

-- Asserção transacional: INSERT com ok<>1 aborta o batch inteiro sem deixar linha.
-- RAISE do SQLite exige mensagem literal: um gatilho por código conhecido + genérico.
CREATE VIEW sys_assercao AS SELECT 1 AS ok, 'NADA' AS codigo WHERE 0;

CREATE TRIGGER trg_sys_assercao_conflito INSTEAD OF INSERT ON sys_assercao
WHEN NEW.ok IS NOT 1 AND NEW.codigo = 'CONFLITO_VERSAO'
BEGIN SELECT RAISE(ABORT, 'CONFLITO_VERSAO'); END;

CREATE TRIGGER trg_sys_assercao_janela INSTEAD OF INSERT ON sys_assercao
WHEN NEW.ok IS NOT 1 AND NEW.codigo = 'JANELA_FECHADA'
BEGIN SELECT RAISE(ABORT, 'JANELA_FECHADA'); END;

CREATE TRIGGER trg_sys_assercao_autorizacao INSTEAD OF INSERT ON sys_assercao
WHEN NEW.ok IS NOT 1 AND NEW.codigo = 'NAO_AUTORIZADO'
BEGIN SELECT RAISE(ABORT, 'NAO_AUTORIZADO'); END;

CREATE TRIGGER trg_sys_assercao_duplicidade INSTEAD OF INSERT ON sys_assercao
WHEN NEW.ok IS NOT 1 AND NEW.codigo = 'DUPLICIDADE'
BEGIN SELECT RAISE(ABORT, 'DUPLICIDADE'); END;

CREATE TRIGGER trg_sys_assercao_generica INSTEAD OF INSERT ON sys_assercao
WHEN NEW.ok IS NOT 1 AND NEW.codigo NOT IN ('CONFLITO_VERSAO','JANELA_FECHADA','NAO_AUTORIZADO','DUPLICIDADE')
BEGIN SELECT RAISE(ABORT, 'ASSERCAO_FALHOU'); END;
