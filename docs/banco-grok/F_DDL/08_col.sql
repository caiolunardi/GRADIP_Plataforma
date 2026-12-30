-- =====================================================================
-- Domínio COLAÇÃO E DIPLOMAS (col_)
-- Substitui as 34 colunas de EMISSAO_DIPLOMAS por processo + habilitação.
-- =====================================================================

CREATE TABLE col_colacao (
  id              TEXT PRIMARY KEY,
  semestre_id     TEXT NOT NULL UNIQUE REFERENCES aca_semestre(id),
  data_cerimonia  TEXT CHECK (data_cerimonia IS NULL OR data_cerimonia GLOB '????-??-??'),
  situacao        TEXT NOT NULL CHECK (situacao IN ('PLANEJADA','ABERTA','REALIZADA','ENCERRADA')),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em   TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE col_transicao (
  de_etapa    TEXT NOT NULL,
  para_etapa  TEXT NOT NULL,
  permissao_codigo TEXT NOT NULL REFERENCES ace_permissao(codigo),
  exige_motivo INTEGER NOT NULL DEFAULT 0 CHECK (exige_motivo IN (0,1)),
  PRIMARY KEY (de_etapa, para_etapa)
);

CREATE TABLE col_processo (
  id                  TEXT PRIMARY KEY,
  colacao_id          TEXT NOT NULL REFERENCES col_colacao(id),
  pessoa_id           TEXT NOT NULL REFERENCES pes_pessoa(id),
  etapa               TEXT NOT NULL CHECK (etapa IN ('DADOS_PESSOAIS','HISTORICO','COLACAO','DIPLOMA','ENCERRADO','CANCELADO')),
  decisao_historico   TEXT CHECK (decisao_historico IS NULL OR decisao_historico IN ('CUMPRE','NAO_CUMPRE')),  -- decisão humana (COL-05)
  dados_pessoais_ok_em TEXT CHECK (dados_pessoais_ok_em IS NULL OR dados_pessoais_ok_em GLOB '????-??-??T??:??:??*Z'),
  historico_ok_em     TEXT CHECK (historico_ok_em IS NULL OR historico_ok_em GLOB '????-??-??T??:??:??*Z'),
  colacao_ok_em       TEXT CHECK (colacao_ok_em IS NULL OR colacao_ok_em GLOB '????-??-??T??:??:??*Z'),
  diploma_expedido_em TEXT CHECK (diploma_expedido_em IS NULL OR diploma_expedido_em GLOB '????-??-??T??:??:??*Z'),
  motivo_transicao    TEXT,
  atualizado_por      TEXT NOT NULL REFERENCES pes_pessoa(id),
  versao              INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em           TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em       TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (colacao_id, pessoa_id)
);
CREATE INDEX ix_col_processo_etapa ON col_processo (colacao_id, etapa);
CREATE TRIGGER trg_col_processo_etapa_inicial BEFORE INSERT ON col_processo
WHEN NEW.etapa <> 'DADOS_PESSOAIS'
BEGIN SELECT RAISE(ABORT, 'ESTADO_INICIAL_INVALIDO'); END;
CREATE TRIGGER trg_col_processo_transicao BEFORE UPDATE OF etapa ON col_processo
WHEN NEW.etapa <> OLD.etapa AND NOT EXISTS (SELECT 1 FROM col_transicao t WHERE t.de_etapa = OLD.etapa AND t.para_etapa = NEW.etapa)
BEGIN SELECT RAISE(ABORT, 'TRANSICAO_INVALIDA'); END;
CREATE TRIGGER trg_col_processo_motivo BEFORE UPDATE OF etapa ON col_processo
WHEN NEW.etapa <> OLD.etapa AND coalesce(length(trim(NEW.motivo_transicao)), 0) < 5
 AND EXISTS (SELECT 1 FROM col_transicao t WHERE t.de_etapa = OLD.etapa AND t.para_etapa = NEW.etapa AND t.exige_motivo = 1)
BEGIN SELECT RAISE(ABORT, 'MOTIVO_OBRIGATORIO'); END;
-- Avançar de HISTORICO exige decisão humana registrada
CREATE TRIGGER trg_col_processo_decisao BEFORE UPDATE OF etapa ON col_processo
WHEN OLD.etapa = 'HISTORICO' AND NEW.etapa = 'COLACAO' AND coalesce(NEW.decisao_historico, '') <> 'CUMPRE'
BEGIN SELECT RAISE(ABORT, 'DECISAO_HISTORICO_AUSENTE'); END;

CREATE TABLE col_historico_etapa (
  id           TEXT PRIMARY KEY,
  processo_id  TEXT NOT NULL REFERENCES col_processo(id),
  de_etapa     TEXT,
  para_etapa   TEXT NOT NULL,
  autor_id     TEXT NOT NULL REFERENCES pes_pessoa(id),
  motivo       TEXT,
  criado_em    TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);
CREATE TRIGGER trg_col_historico_criacao AFTER INSERT ON col_processo
BEGIN
  INSERT INTO col_historico_etapa (id, processo_id, de_etapa, para_etapa, autor_id, motivo, criado_em)
  VALUES (lower(hex(randomblob(16))), NEW.id, NULL, NEW.etapa, NEW.atualizado_por, NEW.motivo_transicao, NEW.criado_em);
END;
CREATE TRIGGER trg_col_historico_transicao AFTER UPDATE OF etapa ON col_processo
WHEN NEW.etapa <> OLD.etapa
BEGIN
  INSERT INTO col_historico_etapa (id, processo_id, de_etapa, para_etapa, autor_id, motivo, criado_em)
  VALUES (lower(hex(randomblob(16))), NEW.id, OLD.etapa, NEW.etapa, NEW.atualizado_por, NEW.motivo_transicao, NEW.atualizado_em);
END;

CREATE TABLE col_processo_habilitacao (
  processo_id            TEXT NOT NULL REFERENCES col_processo(id),
  habilitacao_id         TEXT NOT NULL REFERENCES aca_habilitacao(id),
  conclusao_semestre_id  TEXT REFERENCES aca_semestre(id),
  cumpre_requisitos      TEXT CHECK (cumpre_requisitos IS NULL OR cumpre_requisitos IN ('SIM','NAO','CONFERIR')),
  colacao_realizada_em   TEXT CHECK (colacao_realizada_em IS NULL OR colacao_realizada_em GLOB '????-??-??T??:??:??*Z'),
  diploma_emitido_em     TEXT CHECK (diploma_emitido_em IS NULL OR diploma_emitido_em GLOB '????-??-??T??:??:??*Z'),
  versao                 INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  PRIMARY KEY (processo_id, habilitacao_id),
  CHECK (diploma_emitido_em IS NULL OR colacao_realizada_em IS NOT NULL)
);

CREATE TABLE col_decisao_cadastro (
  id                        TEXT PRIMARY KEY,
  solicitacao_id            TEXT NOT NULL REFERENCES sol_solicitacao(id),
  versao_numero             INTEGER NOT NULL,
  decisao                   TEXT NOT NULL CHECK (decisao IN ('VINCULAR','CRIAR','REJEITAR','DUPLICIDADE')),
  pessoa_id                 TEXT REFERENCES pes_pessoa(id),
  identificador_anterior_id TEXT REFERENCES pes_identificador(id),
  identificador_novo_id     TEXT REFERENCES pes_identificador(id),
  motivo                    TEXT CHECK (motivo IS NULL OR length(motivo) <= 300),
  decidido_por              TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em                 TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (decisao <> 'REJEITAR' OR length(trim(motivo)) >= 5),
  FOREIGN KEY (solicitacao_id, versao_numero) REFERENCES sol_versao(solicitacao_id, numero)
);

CREATE TABLE col_encaminhamento (
  id              TEXT PRIMARY KEY,
  solicitacao_id  TEXT NOT NULL UNIQUE REFERENCES sol_solicitacao(id),
  processo_id     TEXT REFERENCES col_processo(id),
  situacao        TEXT NOT NULL CHECK (situacao IN ('PENDENTE','ENCAMINHADO','FALHOU')),
  job_id          TEXT,
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em   TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (situacao <> 'ENCAMINHADO' OR processo_id IS NOT NULL)
);
