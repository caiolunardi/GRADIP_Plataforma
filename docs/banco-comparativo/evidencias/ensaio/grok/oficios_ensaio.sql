-- =====================================================================
-- ENSAIO DO CONFRONTO DO MANDATO 03 — módulo sintético de ofícios
-- aplicado à proposta Grok (PR #1, 1e6297b), no molde do módulo fictício
-- J_modulo_ficticio/reserva_sala_estudo.sql: linhas de catálogo e tabelas
-- NOVAS, com as proteções que gerar_protecoes.py daria às tabelas de
-- F_DDL (sem DELETE; versão; append-only no histórico). Processo interno,
-- sem solicitante: não passa por sol_solicitacao. Dados fictícios.
-- =====================================================================

INSERT INTO sys_modulo (codigo, nome, descricao, ativo, criado_em)
VALUES ('OFICIOS', 'Ofícios (ensaio)', 'Ensaio do confronto: numeração por órgão e ano, lote, rascunho de e-mail por destino', 1, '2026-11-15T00:00:00.000Z');

INSERT INTO ace_permissao (codigo, recurso, operacao, descricao, sensivel, criado_em) VALUES
 ('oficio.emitir', 'oficio', 'emitir', 'Emitir lote de ofícios (ensaio)', 0, '2026-11-15T00:00:00.000Z'),
 ('oficio.ler', 'oficio', 'ler', 'Consultar ofícios (ensaio)', 0, '2026-11-15T00:00:00.000Z');
INSERT INTO ace_papel (codigo, nome, descricao, ativo, criado_em) VALUES
 ('EMISSOR_OFICIOS', 'Emissor de ofícios (ensaio)', 'Papel do ensaio', 1, '2026-11-15T00:00:00.000Z'),
 ('LEITOR_OFICIOS', 'Leitor de ofícios (ensaio)', 'Papel do ensaio', 1, '2026-11-15T00:00:00.000Z');
INSERT INTO ace_papel_permissao (papel_codigo, permissao_codigo) VALUES
 ('EMISSOR_OFICIOS', 'oficio.emitir'), ('EMISSOR_OFICIOS', 'oficio.ler'), ('LEITOR_OFICIOS', 'oficio.ler');
-- A categoria do evento é lista fechada (CHECK de aud_dicionario_evento): o ensaio usa DOCUMENTO e INTEGRACAO.
INSERT INTO aud_dicionario_evento (codigo, categoria, criticidade, descricao, criado_em) VALUES
 ('OFICIO.LOTE_EMITIR', 'DOCUMENTO', 'MEDIA', 'Emissão de lote de ofícios (ensaio)', '2026-11-15T00:00:00.000Z'),
 ('OFICIO.EXPEDICAO_REGISTRAR', 'INTEGRACAO', 'BAIXA', 'Desfecho do rascunho de e-mail de um ofício (ensaio)', '2026-11-15T00:00:00.000Z');

CREATE TABLE ofi_contador (
  orgao_id   TEXT NOT NULL REFERENCES org_unidade(id),
  ano        INTEGER NOT NULL CHECK (ano BETWEEN 2000 AND 2200),
  ultimo     INTEGER NOT NULL CHECK (ultimo >= 0),
  PRIMARY KEY (orgao_id, ano)
);
CREATE TABLE ofi_lote (
  id             TEXT PRIMARY KEY,
  orgao_id       TEXT NOT NULL REFERENCES org_unidade(id),
  assunto        TEXT NOT NULL CHECK (length(assunto) BETWEEN 3 AND 300),
  emitido_por    TEXT NOT NULL REFERENCES pes_pessoa(id),
  emitido_em     TEXT NOT NULL CHECK (emitido_em GLOB '????-??-??T??:??:??*Z'),
  correlacao_id  TEXT NOT NULL
);
CREATE INDEX ix_ofi_lote_orgao ON ofi_lote (orgao_id);
CREATE TABLE ofi_oficio (
  id                      TEXT PRIMARY KEY,
  lote_id                 TEXT NOT NULL REFERENCES ofi_lote(id),
  orgao_id                TEXT NOT NULL,
  ano                     INTEGER NOT NULL,
  sequencial              INTEGER NOT NULL CHECK (sequencial >= 1),
  numero_formal           TEXT NOT NULL UNIQUE,
  assunto                 TEXT NOT NULL CHECK (length(assunto) BETWEEN 3 AND 300),
  destino_unidade_id      TEXT REFERENCES org_unidade(id),
  destinatario_pessoa_id  TEXT REFERENCES pes_pessoa(id),
  destinatario_email      TEXT NOT NULL CHECK (length(destinatario_email) BETWEEN 6 AND 254 AND destinatario_email = lower(destinatario_email)),
  arquivo_id              TEXT REFERENCES doc_arquivo(id),     -- doc_vinculo não aceita entidade nova (CHECK fechado)
  situacao                TEXT NOT NULL CHECK (situacao IN ('RASCUNHO','ENVIADO','RESPONDIDO','CANCELADO')),
  motivo_cancelamento     TEXT,
  versao                  INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em               TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em           TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  FOREIGN KEY (orgao_id, ano) REFERENCES ofi_contador(orgao_id, ano),
  UNIQUE (orgao_id, ano, sequencial),
  CHECK (destino_unidade_id IS NOT NULL OR destinatario_pessoa_id IS NOT NULL),
  CHECK ((situacao = 'CANCELADO') = (motivo_cancelamento IS NOT NULL))
);
CREATE INDEX ix_ofi_oficio_lote ON ofi_oficio (lote_id);
CREATE TABLE ofi_expedicao (
  oficio_id      TEXT PRIMARY KEY REFERENCES ofi_oficio(id),
  job_id         TEXT NOT NULL UNIQUE REFERENCES int_job(id),
  situacao       TEXT NOT NULL CHECK (situacao IN ('PEDIDA','RASCUNHO_CRIADO','FALHOU')),
  rascunho_id    TEXT,
  erro           TEXT,
  versao         INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  atualizado_em  TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK ((situacao = 'RASCUNHO_CRIADO') = (rascunho_id IS NOT NULL)),
  CHECK ((situacao = 'FALHOU') = (erro IS NOT NULL))
);
CREATE TABLE ofi_tramite (
  id              TEXT PRIMARY KEY,
  oficio_id       TEXT NOT NULL REFERENCES ofi_oficio(id),
  evento          TEXT NOT NULL CHECK (evento IN ('EMITIDO','RASCUNHO_CRIADO','EXPEDICAO_FALHOU','ENVIADO','RESPONDIDO','CANCELADO')),
  situacao_nova   TEXT NOT NULL CHECK (situacao_nova IN ('RASCUNHO','ENVIADO','RESPONDIDO','CANCELADO')),
  ator_pessoa_id  TEXT REFERENCES pes_pessoa(id),
  aud_evento_id   TEXT NOT NULL REFERENCES aud_evento(id),
  ocorrido_em     TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??*Z')
);
CREATE INDEX ix_ofi_tramite_oficio ON ofi_tramite (oficio_id, ocorrido_em);

-- Proteções do módulo, pelas mesmas regras de gerar_protecoes.py.
CREATE TRIGGER trg_ofi_contador_sem_delete BEFORE DELETE ON ofi_contador BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ofi_lote_sem_delete BEFORE DELETE ON ofi_lote BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ofi_oficio_sem_delete BEFORE DELETE ON ofi_oficio BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ofi_oficio_versao BEFORE UPDATE ON ofi_oficio WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_ofi_expedicao_sem_delete BEFORE DELETE ON ofi_expedicao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ofi_expedicao_versao BEFORE UPDATE ON ofi_expedicao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_ofi_tramite_sem_update BEFORE UPDATE ON ofi_tramite BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_ofi_tramite_sem_delete BEFORE DELETE ON ofi_tramite BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
