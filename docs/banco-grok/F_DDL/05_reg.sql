-- =====================================================================
-- Domínio REGRAS CURRICULARES (reg_)
-- Ruleset ATIVO/INATIVO é imutável (REG-03: nada de exclusão física).
-- =====================================================================

CREATE TABLE reg_ruleset (
  id            TEXT PRIMARY KEY,
  curriculo_id  TEXT NOT NULL REFERENCES aca_curriculo(id),
  revisao       INTEGER NOT NULL CHECK (revisao >= 1),
  status        TEXT NOT NULL CHECK (status IN ('RASCUNHO','ATIVO','INATIVO')),
  descricao     TEXT,
  derivado_de_id TEXT REFERENCES reg_ruleset(id),
  ativado_em    TEXT CHECK (ativado_em IS NULL OR ativado_em GLOB '????-??-??T??:??:??*Z'),
  ativado_por   TEXT REFERENCES pes_pessoa(id),
  versao        INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em     TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (curriculo_id, revisao),
  CHECK (status = 'RASCUNHO' OR ativado_em IS NOT NULL)
);
-- INV-11
CREATE UNIQUE INDEX ux_reg_ruleset_ativo ON reg_ruleset (curriculo_id) WHERE status = 'ATIVO';

CREATE TABLE reg_grupo (
  id          TEXT PRIMARY KEY,
  ruleset_id  TEXT NOT NULL REFERENCES reg_ruleset(id),
  codigo      TEXT NOT NULL,
  nome        TEXT NOT NULL,
  descricao   TEXT,
  UNIQUE (ruleset_id, codigo)
);

CREATE TABLE reg_requisito_numerico (
  id          TEXT PRIMARY KEY,
  ruleset_id  TEXT NOT NULL REFERENCES reg_ruleset(id),
  grupo_id    TEXT REFERENCES reg_grupo(id),
  criterio    TEXT NOT NULL CHECK (criterio IN ('CREDITOS_AULA','CREDITOS_TRABALHO','CARGA_HORARIA','QTD_DISCIPLINAS')),
  operador    TEXT NOT NULL CHECK (operador IN ('>=','<=','=')),
  valor       REAL NOT NULL CHECK (valor >= 0),
  descricao   TEXT NOT NULL
);

CREATE TABLE reg_regra_disciplina (
  id            TEXT PRIMARY KEY,
  ruleset_id    TEXT NOT NULL REFERENCES reg_ruleset(id),
  disciplina_id TEXT NOT NULL REFERENCES aca_disciplina(id),
  grupo_id      TEXT REFERENCES reg_grupo(id),
  papel         TEXT NOT NULL CHECK (papel IN ('OBRIGATORIA','ELETIVA','LIVRE','EQUIVALENTE','NAO_CONTA')),
  observacao    TEXT,
  UNIQUE (ruleset_id, disciplina_id)
);

-- Análise de histórico: CONSULTIVA (COL-05); a decisão humana fica em col_processo.
-- Nível 3: não guarda o PDF nem o texto extraído, apenas resumo e hash.
CREATE TABLE reg_analise_historico (
  id                 TEXT PRIMARY KEY,
  pessoa_id          TEXT NOT NULL REFERENCES pes_pessoa(id),
  ruleset_id         TEXT NOT NULL REFERENCES reg_ruleset(id),
  processo_id        TEXT,                    -- col_processo.id (FK lógica, domínio posterior)
  resultado          TEXT NOT NULL CHECK (resultado IN ('APTO','NAO_APTO','CONFERIR')),
  resumo_json        TEXT NOT NULL CHECK (json_valid(resumo_json)),
  documento_sha256   TEXT CHECK (documento_sha256 IS NULL OR length(documento_sha256) = 64),
  motor_versao       TEXT NOT NULL,
  analisado_por      TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em          TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);
CREATE INDEX ix_reg_analise_pessoa ON reg_analise_historico (pessoa_id, criado_em);

-- Imutabilidade do conteúdo de ruleset não-rascunho (REG-03)
CREATE TRIGGER trg_reg_grupo_imutavel_i BEFORE INSERT ON reg_grupo
WHEN (SELECT status FROM reg_ruleset WHERE id = NEW.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_grupo_imutavel_u BEFORE UPDATE ON reg_grupo
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_grupo_imutavel_d BEFORE DELETE ON reg_grupo
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_reqnum_imutavel_i BEFORE INSERT ON reg_requisito_numerico
WHEN (SELECT status FROM reg_ruleset WHERE id = NEW.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_reqnum_imutavel_u BEFORE UPDATE ON reg_requisito_numerico
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_reqnum_imutavel_d BEFORE DELETE ON reg_requisito_numerico
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_regdisc_imutavel_i BEFORE INSERT ON reg_regra_disciplina
WHEN (SELECT status FROM reg_ruleset WHERE id = NEW.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_regdisc_imutavel_u BEFORE UPDATE ON reg_regra_disciplina
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
CREATE TRIGGER trg_reg_regdisc_imutavel_d BEFORE DELETE ON reg_regra_disciplina
WHEN (SELECT status FROM reg_ruleset WHERE id = OLD.ruleset_id) <> 'RASCUNHO'
BEGIN SELECT RAISE(ABORT, 'RULESET_IMUTAVEL'); END;
-- Transições de status do ruleset
CREATE TRIGGER trg_reg_ruleset_status BEFORE UPDATE OF status ON reg_ruleset
WHEN NOT ((OLD.status = NEW.status) OR (OLD.status = 'RASCUNHO' AND NEW.status = 'ATIVO') OR (OLD.status = 'ATIVO' AND NEW.status = 'INATIVO'))
BEGIN SELECT RAISE(ABORT, 'TRANSICAO_INVALIDA'); END;
