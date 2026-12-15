-- =====================================================================
-- Domínios INTEGRAÇÃO (int_) e NOTIFICAÇÃO (ntf_)
-- Outbox: int_job inserido no mesmo batch da mudança de negócio.
-- O executor Apps Script (D-004) puxa com lease e devolve resultado idempotente.
-- =====================================================================

CREATE TABLE int_job (
  id                  TEXT PRIMARY KEY,
  tipo                TEXT NOT NULL CHECK (tipo NOT GLOB '*[^A-Z0-9_]*'),
  chave_idempotencia  TEXT NOT NULL CHECK (length(chave_idempotencia) BETWEEN 8 AND 200),
  payload_json        TEXT NOT NULL CHECK (json_valid(payload_json)),
  entidade_tipo       TEXT,
  entidade_id         TEXT,
  estado              TEXT NOT NULL CHECK (estado IN ('PENDENTE','EM_EXECUCAO','CONCLUIDO','FALHOU','DESCARTADO')),
  tentativas          INTEGER NOT NULL DEFAULT 0 CHECK (tentativas >= 0),
  max_tentativas      INTEGER NOT NULL DEFAULT 5 CHECK (max_tentativas BETWEEN 1 AND 50),
  disponivel_em       TEXT NOT NULL CHECK (disponivel_em GLOB '????-??-??T??:??:??*Z'),
  lease_dono          TEXT,
  lease_ate           TEXT CHECK (lease_ate IS NULL OR lease_ate GLOB '????-??-??T??:??:??*Z'),
  resultado_json      TEXT CHECK (resultado_json IS NULL OR json_valid(resultado_json)),
  ultimo_erro         TEXT,
  versao              INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em           TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em       TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (tipo, chave_idempotencia),                                         -- INV-08
  CHECK ((estado = 'EM_EXECUCAO') = (lease_ate IS NOT NULL AND lease_dono IS NOT NULL)),
  CHECK (tentativas <= max_tentativas)
);
CREATE INDEX ix_int_job_fila ON int_job (estado, disponivel_em);
CREATE TRIGGER trg_int_job_transicao BEFORE UPDATE OF estado ON int_job
WHEN NOT (OLD.estado = NEW.estado
  OR (OLD.estado = 'PENDENTE'    AND NEW.estado IN ('EM_EXECUCAO','DESCARTADO'))
  OR (OLD.estado = 'EM_EXECUCAO' AND NEW.estado IN ('CONCLUIDO','PENDENTE','FALHOU'))
  OR (OLD.estado = 'FALHOU'      AND NEW.estado IN ('PENDENTE','DESCARTADO')))
BEGIN SELECT RAISE(ABORT, 'TRANSICAO_INVALIDA'); END;

CREATE TABLE int_tentativa (
  id            TEXT PRIMARY KEY,
  job_id        TEXT NOT NULL REFERENCES int_job(id),
  numero        INTEGER NOT NULL CHECK (numero >= 1),
  executor      TEXT NOT NULL,
  iniciado_em   TEXT NOT NULL CHECK (iniciado_em GLOB '????-??-??T??:??:??*Z'),
  terminado_em  TEXT CHECK (terminado_em IS NULL OR terminado_em GLOB '????-??-??T??:??:??*Z'),
  resultado     TEXT CHECK (resultado IS NULL OR resultado IN ('OK','ERRO','LEASE_EXPIRADO')),
  erro          TEXT,
  UNIQUE (job_id, numero)
);

CREATE TABLE int_reconciliacao (
  id            TEXT PRIMARY KEY,
  tipo          TEXT NOT NULL CHECK (tipo IN ('DRIVE_ARQUIVOS','EMAIL_ENVIOS','DOCUMENTOS_GERADOS','PLANILHA_ESPELHO')),
  iniciado_em   TEXT NOT NULL CHECK (iniciado_em GLOB '????-??-??T??:??:??*Z'),
  terminado_em  TEXT CHECK (terminado_em IS NULL OR terminado_em GLOB '????-??-??T??:??:??*Z'),
  situacao      TEXT NOT NULL CHECK (situacao IN ('EM_EXECUCAO','CONCLUIDA','FALHOU')),
  resumo_json   TEXT CHECK (resumo_json IS NULL OR json_valid(resumo_json))
);

CREATE TABLE int_divergencia (
  id                TEXT PRIMARY KEY,
  reconciliacao_id  TEXT NOT NULL REFERENCES int_reconciliacao(id),
  entidade_tipo     TEXT NOT NULL,
  entidade_id       TEXT NOT NULL,
  esperado_json     TEXT CHECK (esperado_json IS NULL OR json_valid(esperado_json)),
  observado_json    TEXT CHECK (observado_json IS NULL OR json_valid(observado_json)),
  situacao          TEXT NOT NULL CHECK (situacao IN ('ABERTA','RESOLVIDA','IGNORADA')),
  resolvido_por     TEXT REFERENCES pes_pessoa(id),
  resolvido_em      TEXT CHECK (resolvido_em IS NULL OR resolvido_em GLOB '????-??-??T??:??:??*Z'),
  motivo            TEXT,
  versao            INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK (situacao = 'ABERTA' OR (resolvido_por IS NOT NULL AND resolvido_em IS NOT NULL AND length(trim(motivo)) >= 5))
);

CREATE TABLE ntf_modelo (
  codigo         TEXT PRIMARY KEY CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  assunto        TEXT NOT NULL,
  corpo          TEXT NOT NULL,
  versao_modelo  INTEGER NOT NULL DEFAULT 1 CHECK (versao_modelo >= 1),
  ativo          INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1))
);

CREATE TABLE ntf_mensagem (
  id                        TEXT PRIMARY KEY,
  modelo_codigo             TEXT NOT NULL REFERENCES ntf_modelo(codigo),
  versao_modelo             INTEGER NOT NULL,
  destinatario_pessoa_id    TEXT REFERENCES pes_pessoa(id),
  destinatario_identificador_id TEXT REFERENCES pes_identificador(id),   -- endereço resolvido no envio
  destinatario_unidade_id   TEXT REFERENCES org_unidade(id),
  entidade_tipo             TEXT,
  entidade_id               TEXT,
  situacao                  TEXT NOT NULL CHECK (situacao IN ('PENDENTE','ENVIADA','FALHOU','CANCELADA')),
  job_id                    TEXT REFERENCES int_job(id),
  criado_em                 TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  enviado_em                TEXT CHECK (enviado_em IS NULL OR enviado_em GLOB '????-??-??T??:??:??*Z'),
  versao                    INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK (destinatario_identificador_id IS NOT NULL OR destinatario_unidade_id IS NOT NULL),
  CHECK ((situacao = 'ENVIADA') = (enviado_em IS NOT NULL))
);
