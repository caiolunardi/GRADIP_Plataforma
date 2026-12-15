-- =====================================================================
-- Domínio ACADÊMICO (aca_)
-- =====================================================================

CREATE TABLE aca_semestre (
  id          TEXT PRIMARY KEY CHECK (id GLOB '[12][0-9][0-9][0-9]-[12]'),   -- '2027-1'
  ano         INTEGER NOT NULL CHECK (ano BETWEEN 2000 AND 2100),
  periodo     INTEGER NOT NULL CHECK (periodo IN (1,2)),
  inicio_data TEXT CHECK (inicio_data IS NULL OR inicio_data GLOB '????-??-??'),
  fim_data    TEXT CHECK (fim_data IS NULL OR fim_data GLOB '????-??-??'),
  CHECK (id = ano || '-' || periodo),
  CHECK (inicio_data IS NULL OR fim_data IS NULL OR fim_data > inicio_data)
);

CREATE TABLE aca_curso (
  id              TEXT PRIMARY KEY,
  codigo_jupiter  TEXT NOT NULL UNIQUE,
  nome            TEXT NOT NULL,
  unidade_id      TEXT NOT NULL REFERENCES org_unidade(id),
  ativo           INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1))
);

CREATE TABLE aca_habilitacao (
  id        TEXT PRIMARY KEY,
  curso_id  TEXT NOT NULL REFERENCES aca_curso(id),
  codigo    TEXT NOT NULL,
  nome      TEXT NOT NULL,
  tipo      TEXT NOT NULL CHECK (tipo IN ('BACHARELADO','LICENCIATURA','FORMACAO_PROFISSIONAL','OUTRA')),
  prioridade_grade INTEGER NOT NULL DEFAULT 100,    -- ACA-06 / P-12 (parametrizado, não fixo em código)
  ativo     INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  UNIQUE (curso_id, codigo)
);

CREATE TABLE aca_importacao (
  id              TEXT PRIMARY KEY,
  origem          TEXT NOT NULL CHECK (origem IN ('JUPITER_CSV','JUPITER_PDF','MIGRACAO_LEGADO')),
  arquivo_sha256  TEXT NOT NULL CHECK (length(arquivo_sha256) = 64),
  situacao        TEXT NOT NULL CHECK (situacao IN ('PREPARADA','ATIVADA','DESCARTADA')),
  resumo_json     TEXT CHECK (resumo_json IS NULL OR json_valid(resumo_json)),
  preparada_por   TEXT NOT NULL REFERENCES pes_pessoa(id),
  preparada_em    TEXT NOT NULL CHECK (preparada_em GLOB '????-??-??T??:??:??*Z'),
  decidida_por    TEXT REFERENCES pes_pessoa(id),
  decidida_em     TEXT CHECK (decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??*Z'),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK ((situacao = 'PREPARADA') = (decidida_em IS NULL))
);

CREATE TABLE aca_importacao_alteracao (
  id              TEXT PRIMARY KEY,
  importacao_id   TEXT NOT NULL REFERENCES aca_importacao(id),
  entidade_tipo   TEXT NOT NULL CHECK (entidade_tipo IN ('CURRICULO','DISCIPLINA','OFERTA_CURRICULAR','REQUISITO')),
  chave_natural   TEXT NOT NULL,
  operacao        TEXT NOT NULL CHECK (operacao IN ('INCLUIR','ALTERAR','REMOVER')),
  antes_json      TEXT CHECK (antes_json IS NULL OR json_valid(antes_json)),
  depois_json     TEXT CHECK (depois_json IS NULL OR json_valid(depois_json)),
  CHECK (operacao <> 'INCLUIR' OR antes_json IS NULL),
  CHECK (operacao <> 'REMOVER' OR depois_json IS NULL)
);

CREATE TABLE aca_curriculo (
  id                  TEXT PRIMARY KEY,
  habilitacao_id      TEXT NOT NULL REFERENCES aca_habilitacao(id),
  codigo_jupiter      TEXT NOT NULL,
  vigente_desde       TEXT NOT NULL REFERENCES aca_semestre(id),
  vigente_ate         TEXT REFERENCES aca_semestre(id),
  situacao            TEXT NOT NULL CHECK (situacao IN ('VIGENTE','EM_EXTINCAO','EXTINTO')),
  importacao_id       TEXT REFERENCES aca_importacao(id),
  versao              INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  UNIQUE (habilitacao_id, codigo_jupiter)
);

CREATE TABLE aca_disciplina (
  id                  TEXT PRIMARY KEY,
  codigo              TEXT NOT NULL CHECK (codigo NOT GLOB '*[^A-Z0-9]*' AND length(codigo) BETWEEN 3 AND 12),
  nome                TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 200),
  universo            TEXT NOT NULL CHECK (universo IN ('IP','IP_PARA_OUTRAS','OUTRA_PARA_IP','EXTERNA')),
  creditos_aula       INTEGER NOT NULL DEFAULT 0 CHECK (creditos_aula BETWEEN 0 AND 40),
  creditos_trabalho   INTEGER NOT NULL DEFAULT 0 CHECK (creditos_trabalho BETWEEN 0 AND 40),
  carga_horaria       INTEGER CHECK (carga_horaria IS NULL OR carga_horaria BETWEEN 0 AND 2000),
  unidade_responsavel_id TEXT REFERENCES org_unidade(id),
  situacao            TEXT NOT NULL CHECK (situacao IN ('ATIVA','FORA_ESTRUTURA','EXCLUIDA','SUBSTITUIDA')),
  substituida_por_id  TEXT REFERENCES aca_disciplina(id),
  versao              INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em           TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em       TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK ((situacao = 'SUBSTITUIDA') = (substituida_por_id IS NOT NULL)),
  CHECK (substituida_por_id IS NULL OR substituida_por_id <> id)
);
-- ACA-01 / INV-12
CREATE UNIQUE INDEX ux_aca_disciplina_codigo_vigente ON aca_disciplina (codigo) WHERE situacao <> 'SUBSTITUIDA';

CREATE TABLE aca_disciplina_codigo (
  id              TEXT PRIMARY KEY,
  disciplina_id   TEXT NOT NULL REFERENCES aca_disciplina(id),
  codigo          TEXT NOT NULL,
  valido_ate      TEXT REFERENCES aca_semestre(id),
  origem          TEXT NOT NULL CHECK (origem IN ('JUPITER','MANUAL','MIGRACAO')),
  UNIQUE (disciplina_id, codigo)
);
CREATE INDEX ix_aca_disciplina_codigo_codigo ON aca_disciplina_codigo (codigo);

CREATE TABLE aca_oferta_curricular (
  id              TEXT PRIMARY KEY,
  curriculo_id    TEXT NOT NULL REFERENCES aca_curriculo(id),
  disciplina_id   TEXT NOT NULL REFERENCES aca_disciplina(id),
  tipo            TEXT NOT NULL CHECK (tipo IN ('OBRIGATORIA','ELETIVA','LIVRE')),
  semestre_ideal  INTEGER CHECK (semestre_ideal IS NULL OR semestre_ideal BETWEEN 1 AND 12),
  origem          TEXT NOT NULL CHECK (origem IN ('JUPITER','MIGRACAO')),
  importacao_id   TEXT REFERENCES aca_importacao(id),
  UNIQUE (curriculo_id, disciplina_id)
);

CREATE TABLE aca_requisito (
  id                       TEXT PRIMARY KEY,
  curriculo_id             TEXT NOT NULL REFERENCES aca_curriculo(id),
  disciplina_id            TEXT NOT NULL REFERENCES aca_disciplina(id),
  requisito_disciplina_id  TEXT NOT NULL REFERENCES aca_disciplina(id),
  tipo                     TEXT NOT NULL CHECK (tipo IN ('PRE','CO','FRACO')),
  UNIQUE (curriculo_id, disciplina_id, requisito_disciplina_id, tipo),
  CHECK (disciplina_id <> requisito_disciplina_id)
);

-- ACA-03: camada de ajuste; o dado oficial nunca é sobrescrito.
CREATE TABLE aca_ajuste_manual (
  id              TEXT PRIMARY KEY,
  entidade_tipo   TEXT NOT NULL CHECK (entidade_tipo IN ('DISCIPLINA','OFERTA_CURRICULAR','REQUISITO')),
  entidade_id     TEXT NOT NULL,
  campo           TEXT NOT NULL,
  valor_json      TEXT NOT NULL CHECK (json_valid(valor_json)),
  motivo          TEXT NOT NULL CHECK (length(motivo) BETWEEN 5 AND 1000),
  autor_id        TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  revogado_em     TEXT CHECK (revogado_em IS NULL OR revogado_em GLOB '????-??-??T??:??:??*Z'),
  revogado_por    TEXT REFERENCES pes_pessoa(id),
  CHECK ((revogado_em IS NULL) = (revogado_por IS NULL))
);
CREATE UNIQUE INDEX ux_aca_ajuste_ativo ON aca_ajuste_manual (entidade_tipo, entidade_id, campo) WHERE revogado_em IS NULL;
