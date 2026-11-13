-- =====================================================================
-- Domínio ACESSO (ace_) — D-013: OIDC no backend, permissão por
-- papel/recurso/operação, revogação. Negação por padrão (ACE-06 proposto).
-- =====================================================================

CREATE TABLE ace_papel (
  codigo      TEXT PRIMARY KEY CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome        TEXT NOT NULL,
  descricao   TEXT NOT NULL,
  ativo       INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  criado_em   TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE ace_permissao (
  codigo      TEXT PRIMARY KEY,                       -- '<recurso>.<operacao>'
  recurso     TEXT NOT NULL CHECK (recurso NOT GLOB '*[^a-z0-9_]*'),
  operacao    TEXT NOT NULL CHECK (operacao NOT GLOB '*[^a-z0-9_]*'),
  descricao   TEXT NOT NULL,
  sensivel    INTEGER NOT NULL DEFAULT 0 CHECK (sensivel IN (0,1)),  -- leitura auditada
  criado_em   TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (codigo = recurso || '.' || operacao)
);

CREATE TABLE ace_papel_permissao (
  papel_codigo     TEXT NOT NULL REFERENCES ace_papel(codigo),
  permissao_codigo TEXT NOT NULL REFERENCES ace_permissao(codigo),
  PRIMARY KEY (papel_codigo, permissao_codigo)
);

CREATE TABLE ace_atribuicao (
  id              TEXT PRIMARY KEY,
  pessoa_id       TEXT NOT NULL REFERENCES pes_pessoa(id),
  papel_codigo    TEXT NOT NULL REFERENCES ace_papel(codigo),
  escopo_tipo     TEXT NOT NULL CHECK (escopo_tipo IN ('GLOBAL','UNIDADE','SOL_TIPO')),
  escopo_ref      TEXT,                               -- org_unidade.id ou sol_tipo.codigo
  valido_desde    TEXT NOT NULL CHECK (valido_desde GLOB '????-??-??T??:??:??*Z'),
  valido_ate      TEXT CHECK (valido_ate IS NULL OR valido_ate GLOB '????-??-??T??:??:??*Z'),
  motivo          TEXT NOT NULL CHECK (length(motivo) BETWEEN 3 AND 500),
  concedido_por   TEXT REFERENCES pes_pessoa(id),     -- NULL só na carga inicial (migração)
  concedido_em    TEXT NOT NULL CHECK (concedido_em GLOB '????-??-??T??:??:??*Z'),
  revogado_em     TEXT CHECK (revogado_em IS NULL OR revogado_em GLOB '????-??-??T??:??:??*Z'),
  revogado_por    TEXT REFERENCES pes_pessoa(id),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  CHECK ((escopo_tipo = 'GLOBAL') = (escopo_ref IS NULL)),
  CHECK ((revogado_em IS NULL) = (revogado_por IS NULL)),
  CHECK (valido_ate IS NULL OR valido_ate > valido_desde)
);
CREATE UNIQUE INDEX ux_ace_atribuicao_ativa
  ON ace_atribuicao (pessoa_id, papel_codigo, escopo_tipo, coalesce(escopo_ref, '*')) WHERE revogado_em IS NULL;
CREATE INDEX ix_ace_atribuicao_pessoa ON ace_atribuicao (pessoa_id) WHERE revogado_em IS NULL;

-- Sessão do Worker: guarda apenas o HASH do identificador de sessão; nunca o token OIDC.
CREATE TABLE ace_sessao (
  id              TEXT PRIMARY KEY,
  pessoa_id       TEXT NOT NULL REFERENCES pes_pessoa(id),
  sessao_hash     TEXT NOT NULL UNIQUE CHECK (length(sessao_hash) = 64),
  emissor         TEXT NOT NULL,                      -- 'https://accounts.google.com'
  identificador_id TEXT NOT NULL REFERENCES pes_identificador(id),
  criada_em       TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??*Z'),
  expira_em       TEXT NOT NULL CHECK (expira_em GLOB '????-??-??T??:??:??*Z'),
  ultimo_uso_em   TEXT CHECK (ultimo_uso_em IS NULL OR ultimo_uso_em GLOB '????-??-??T??:??:??*Z'),
  revogada_em     TEXT CHECK (revogada_em IS NULL OR revogada_em GLOB '????-??-??T??:??:??*Z'),
  motivo_revogacao TEXT,
  CHECK (expira_em > criada_em)
);
CREATE INDEX ix_ace_sessao_pessoa ON ace_sessao (pessoa_id) WHERE revogada_em IS NULL;

-- Visão de autorização efetiva (consultada pelo Worker a cada requisição).
-- Recebe o instante pela comparação externa: o Worker filtra valido_desde/valido_ate com :agora.
CREATE VIEW ace_permissao_efetiva AS
SELECT a.pessoa_id, pp.permissao_codigo, a.escopo_tipo, a.escopo_ref, a.valido_desde, a.valido_ate, a.id AS atribuicao_id
  FROM ace_atribuicao a
  JOIN ace_papel p            ON p.codigo = a.papel_codigo AND p.ativo = 1
  JOIN ace_papel_permissao pp ON pp.papel_codigo = a.papel_codigo
 WHERE a.revogado_em IS NULL;
