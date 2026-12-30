-- =====================================================================
-- Domínio PESSOAS (pes_) e UNIDADES (org_)
-- =====================================================================

CREATE TABLE org_unidade (
  id              TEXT PRIMARY KEY,
  sigla           TEXT NOT NULL UNIQUE CHECK (length(sigla) BETWEEN 1 AND 20),
  nome            TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 200),
  tipo            TEXT NOT NULL CHECK (tipo IN ('UNIDADE','DEPARTAMENTO','SERVICO','SETOR','COMISSAO','UNIDADE_EXTERNA')),
  unidade_pai_id  TEXT REFERENCES org_unidade(id),
  ativo           INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em   TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (unidade_pai_id IS NULL OR unidade_pai_id <> id)
);

CREATE TABLE org_contato (
  id              TEXT PRIMARY KEY,
  unidade_id      TEXT NOT NULL REFERENCES org_unidade(id),
  tipo            TEXT NOT NULL CHECK (tipo IN ('EMAIL','TELEFONE','SALA')),
  valor           TEXT NOT NULL CHECK (length(valor) BETWEEN 1 AND 200),
  principal       INTEGER NOT NULL DEFAULT 0 CHECK (principal IN (0,1)),
  valido_ate      TEXT CHECK (valido_ate IS NULL OR valido_ate GLOB '????-??-??T??:??:??*Z'),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE pes_pessoa (
  id              TEXT PRIMARY KEY,
  nome_civil      TEXT NOT NULL CHECK (length(trim(nome_civil)) BETWEEN 2 AND 200),   -- nível 2
  nome_social     TEXT CHECK (nome_social IS NULL OR length(trim(nome_social)) BETWEEN 2 AND 200),
  tratamento      TEXT CHECK (tratamento IS NULL OR length(tratamento) <= 30),        -- P-05
  situacao        TEXT NOT NULL DEFAULT 'ATIVA' CHECK (situacao IN ('ATIVA','INATIVA','MESCLADA')),
  mesclada_em_id  TEXT REFERENCES pes_pessoa(id),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em   TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_por  TEXT REFERENCES pes_pessoa(id),
  CHECK ((situacao = 'MESCLADA') = (mesclada_em_id IS NOT NULL)),
  CHECK (mesclada_em_id IS NULL OR mesclada_em_id <> id)
);

-- Identificadores com vigência (INV-01): nº USP, e-mails, sub OIDC.
CREATE TABLE pes_identificador (
  id                TEXT PRIMARY KEY,
  pessoa_id         TEXT NOT NULL REFERENCES pes_pessoa(id),
  tipo              TEXT NOT NULL CHECK (tipo IN ('NUSP','EMAIL_USP','EMAIL_SECUNDARIO','EMAIL_CONTATO','GOOGLE_SUB')),
  valor_normalizado TEXT NOT NULL CHECK (length(valor_normalizado) BETWEEN 1 AND 254),
  uso_login         INTEGER NOT NULL DEFAULT 0 CHECK (uso_login IN (0,1)),
  verificado_em     TEXT CHECK (verificado_em IS NULL OR verificado_em GLOB '????-??-??T??:??:??*Z'),
  origem            TEXT NOT NULL CHECK (origem IN ('MANUAL','MIGRACAO','AUTOCADASTRO','OIDC','DECISAO_CADASTRO')),
  valido_desde      TEXT NOT NULL CHECK (valido_desde GLOB '????-??-??T??:??:??*Z'),
  valido_ate        TEXT CHECK (valido_ate IS NULL OR valido_ate GLOB '????-??-??T??:??:??*Z'),
  encerrado_por     TEXT REFERENCES pes_pessoa(id),
  motivo_encerramento TEXT,
  criado_em         TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (tipo <> 'NUSP' OR (valor_normalizado NOT GLOB '*[^0-9]*' AND length(valor_normalizado) <= 15)),
  CHECK (tipo NOT LIKE 'EMAIL%' OR (valor_normalizado = lower(valor_normalizado) AND valor_normalizado LIKE '_%@_%._%' AND valor_normalizado NOT LIKE '% %')),
  CHECK (uso_login = 0 OR tipo IN ('EMAIL_USP','EMAIL_SECUNDARIO','GOOGLE_SUB')),
  CHECK (valido_ate IS NULL OR valido_ate >= valido_desde)
);
CREATE UNIQUE INDEX ux_pes_identificador_vigente ON pes_identificador (tipo, valor_normalizado) WHERE valido_ate IS NULL;
CREATE INDEX ix_pes_identificador_pessoa ON pes_identificador (pessoa_id);
