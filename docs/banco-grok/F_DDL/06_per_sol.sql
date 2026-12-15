-- =====================================================================
-- Domínios PERÍODOS (per_) e SOLICITAÇÕES (sol_)
-- Núcleo genérico: novo tipo de pedido = dados (sol_tipo/estado/transicao),
-- sem alterar este DDL (provado em J_EXTENSIBILIDADE.md).
-- =====================================================================

CREATE TABLE sol_tipo (
  codigo               TEXT PRIMARY KEY CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome                 TEXT NOT NULL,
  modulo_codigo        TEXT NOT NULL REFERENCES sys_modulo(codigo),
  prefixo_protocolo    TEXT NOT NULL UNIQUE CHECK (prefixo_protocolo GLOB '[A-Z][A-Z]*' AND length(prefixo_protocolo) BETWEEN 2 AND 5),
  publico              TEXT NOT NULL CHECK (publico IN ('ALUNO','SERVIDOR','AMBOS')),
  modo_abertura        TEXT NOT NULL CHECK (modo_abertura IN ('CONTINUO','JANELA')),
  politica_duplicidade TEXT NOT NULL CHECK (politica_duplicidade IN ('PERMITIR','CONFIRMAR','BLOQUEAR')),
  estado_inicial       TEXT NOT NULL,
  max_itens_disciplina INTEGER NOT NULL DEFAULT 0 CHECK (max_itens_disciplina BETWEEN 0 AND 50),
  max_texto            INTEGER NOT NULL DEFAULT 4000 CHECK (max_texto BETWEEN 0 AND 20000),
  ativo                INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)),
  versao               INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em            TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em        TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z')
);

CREATE TABLE sol_estado (
  tipo_codigo  TEXT NOT NULL REFERENCES sol_tipo(codigo),
  codigo       TEXT NOT NULL CHECK (codigo NOT GLOB '*[^A-Z0-9_]*'),
  nome         TEXT NOT NULL,
  terminal     INTEGER NOT NULL DEFAULT 0 CHECK (terminal IN (0,1)),
  conta_como_pendente INTEGER NOT NULL DEFAULT 0 CHECK (conta_como_pendente IN (0,1)),
  ordem        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tipo_codigo, codigo),
  CHECK (NOT (terminal = 1 AND conta_como_pendente = 1))
);

CREATE TABLE sol_transicao (
  tipo_codigo      TEXT NOT NULL,
  de_codigo        TEXT NOT NULL,
  para_codigo      TEXT NOT NULL,
  permissao_codigo TEXT NOT NULL REFERENCES ace_permissao(codigo),
  exige_motivo     INTEGER NOT NULL DEFAULT 0 CHECK (exige_motivo IN (0,1)),
  PRIMARY KEY (tipo_codigo, de_codigo, para_codigo),
  FOREIGN KEY (tipo_codigo, de_codigo)   REFERENCES sol_estado(tipo_codigo, codigo),
  FOREIGN KEY (tipo_codigo, para_codigo) REFERENCES sol_estado(tipo_codigo, codigo),
  CHECK (de_codigo <> para_codigo)
);

CREATE TABLE per_janela (
  id            TEXT PRIMARY KEY,
  tipo_codigo   TEXT NOT NULL REFERENCES sol_tipo(codigo),
  semestre_id   TEXT NOT NULL REFERENCES aca_semestre(id),
  finalidade    TEXT NOT NULL CHECK (finalidade IN ('SUBMISSAO','RETIFICACAO')),
  abre_em       TEXT NOT NULL CHECK (abre_em GLOB '????-??-??T??:??:??*Z'),
  fecha_em      TEXT NOT NULL CHECK (fecha_em GLOB '????-??-??T??:??:??*Z'),
  observacao    TEXT,
  ativa         INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0,1)),
  versao        INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em     TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_por TEXT REFERENCES pes_pessoa(id),
  CHECK (fecha_em > abre_em)                     -- INV-13 / PER-02
);
CREATE INDEX ix_per_janela_tipo ON per_janela (tipo_codigo, finalidade, abre_em);
-- Janelas ativas do mesmo tipo/finalidade não se sobrepõem
CREATE TRIGGER trg_per_janela_sobreposicao_i BEFORE INSERT ON per_janela
WHEN NEW.ativa = 1 AND EXISTS (SELECT 1 FROM per_janela j WHERE j.tipo_codigo = NEW.tipo_codigo AND j.finalidade = NEW.finalidade
       AND j.ativa = 1 AND j.abre_em < NEW.fecha_em AND NEW.abre_em < j.fecha_em)
BEGIN SELECT RAISE(ABORT, 'JANELA_SOBREPOSTA'); END;
CREATE TRIGGER trg_per_janela_sobreposicao_u BEFORE UPDATE ON per_janela
WHEN NEW.ativa = 1 AND EXISTS (SELECT 1 FROM per_janela j WHERE j.id <> NEW.id AND j.tipo_codigo = NEW.tipo_codigo AND j.finalidade = NEW.finalidade
       AND j.ativa = 1 AND j.abre_em < NEW.fecha_em AND NEW.abre_em < j.fecha_em)
BEGIN SELECT RAISE(ABORT, 'JANELA_SOBREPOSTA'); END;

-- Sequência de protocolo por tipo e semestre (SOL-03), incrementada no mesmo batch.
CREATE TABLE sol_protocolo_seq (
  tipo_codigo  TEXT NOT NULL REFERENCES sol_tipo(codigo),
  semestre_id  TEXT NOT NULL REFERENCES aca_semestre(id),
  ultimo       INTEGER NOT NULL CHECK (ultimo BETWEEN 0 AND 99999),
  PRIMARY KEY (tipo_codigo, semestre_id)
);

CREATE TABLE sol_solicitacao (
  id               TEXT PRIMARY KEY,
  tipo_codigo      TEXT NOT NULL REFERENCES sol_tipo(codigo),
  solicitante_id   TEXT NOT NULL REFERENCES pes_pessoa(id),
  semestre_id      TEXT NOT NULL REFERENCES aca_semestre(id),
  protocolo        TEXT NOT NULL UNIQUE CHECK (                        -- PREFIXO-AAAAS-NNNNN; padrões GLOB <= 50 bytes (limite do D1)
                     protocolo GLOB '[A-Z]*-[12][0-9][0-9][0-9][12]-*'
                     AND length(protocolo) = instr(protocolo, '-') + 11
                     AND substr(protocolo, -5) NOT GLOB '*[^0-9]*'),
  estado_codigo    TEXT NOT NULL,
  versao_conteudo  INTEGER NOT NULL DEFAULT 1 CHECK (versao_conteudo >= 1),
  submetida_em     TEXT NOT NULL CHECK (submetida_em GLOB '????-??-??T??:??:??*Z'),
  concluido_em     TEXT CHECK (concluido_em IS NULL OR concluido_em GLOB '????-??-??T??:??:??*Z'),
  origem           TEXT NOT NULL DEFAULT 'API' CHECK (origem IN ('API','MIGRACAO')),
  atualizado_por   TEXT NOT NULL REFERENCES pes_pessoa(id),
  motivo_transicao TEXT,
  versao           INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em        TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em    TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  FOREIGN KEY (tipo_codigo, estado_codigo) REFERENCES sol_estado(tipo_codigo, codigo)   -- INV-02
);
CREATE INDEX ix_sol_solicitacao_fila ON sol_solicitacao (tipo_codigo, estado_codigo, submetida_em);
CREATE INDEX ix_sol_solicitacao_solicitante ON sol_solicitacao (solicitante_id, tipo_codigo);

-- Estado inicial obrigatório (exceto migração, que preserva o estado mapeado)
CREATE TRIGGER trg_sol_estado_inicial BEFORE INSERT ON sol_solicitacao
WHEN NEW.origem = 'API' AND NEW.estado_codigo <> (SELECT estado_inicial FROM sol_tipo WHERE codigo = NEW.tipo_codigo)
BEGIN SELECT RAISE(ABORT, 'ESTADO_INICIAL_INVALIDO'); END;
-- Tipo inativo não recebe pedido novo
CREATE TRIGGER trg_sol_tipo_ativo BEFORE INSERT ON sol_solicitacao
WHEN NEW.origem = 'API' AND (SELECT ativo FROM sol_tipo WHERE codigo = NEW.tipo_codigo) <> 1
BEGIN SELECT RAISE(ABORT, 'TIPO_INATIVO'); END;
-- Campos de identidade imutáveis
CREATE TRIGGER trg_sol_identidade_imutavel BEFORE UPDATE ON sol_solicitacao
WHEN NEW.tipo_codigo <> OLD.tipo_codigo OR NEW.solicitante_id <> OLD.solicitante_id
  OR NEW.protocolo <> OLD.protocolo OR NEW.semestre_id <> OLD.semestre_id OR NEW.submetida_em <> OLD.submetida_em
BEGIN SELECT RAISE(ABORT, 'CAMPO_IMUTAVEL'); END;
-- INV-03: só transições cadastradas
CREATE TRIGGER trg_sol_transicao_valida BEFORE UPDATE OF estado_codigo ON sol_solicitacao
WHEN NEW.estado_codigo <> OLD.estado_codigo AND NOT EXISTS (
  SELECT 1 FROM sol_transicao t WHERE t.tipo_codigo = NEW.tipo_codigo AND t.de_codigo = OLD.estado_codigo AND t.para_codigo = NEW.estado_codigo)
BEGIN SELECT RAISE(ABORT, 'TRANSICAO_INVALIDA'); END;
-- Motivo obrigatório quando a transição exige
CREATE TRIGGER trg_sol_transicao_motivo BEFORE UPDATE OF estado_codigo ON sol_solicitacao
WHEN NEW.estado_codigo <> OLD.estado_codigo AND coalesce(length(trim(NEW.motivo_transicao)), 0) < 5 AND EXISTS (
  SELECT 1 FROM sol_transicao t WHERE t.tipo_codigo = NEW.tipo_codigo AND t.de_codigo = OLD.estado_codigo AND t.para_codigo = NEW.estado_codigo AND t.exige_motivo = 1)
BEGIN SELECT RAISE(ABORT, 'MOTIVO_OBRIGATORIO'); END;

CREATE TABLE sol_historico_estado (
  id              TEXT PRIMARY KEY,
  solicitacao_id  TEXT NOT NULL REFERENCES sol_solicitacao(id),
  de_codigo       TEXT,                         -- NULL na criação
  para_codigo     TEXT NOT NULL,
  autor_id        TEXT NOT NULL REFERENCES pes_pessoa(id),
  motivo          TEXT,
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z')
);
CREATE INDEX ix_sol_historico_solicitacao ON sol_historico_estado (solicitacao_id, criado_em);

-- Histórico gravado pelo próprio banco: impossível mudar estado sem deixar rastro.
CREATE TRIGGER trg_sol_historico_criacao AFTER INSERT ON sol_solicitacao
BEGIN
  INSERT INTO sol_historico_estado (id, solicitacao_id, de_codigo, para_codigo, autor_id, motivo, criado_em)
  VALUES (lower(hex(randomblob(16))), NEW.id, NULL, NEW.estado_codigo, NEW.atualizado_por, NEW.motivo_transicao, NEW.criado_em);
END;
CREATE TRIGGER trg_sol_historico_transicao AFTER UPDATE OF estado_codigo ON sol_solicitacao
WHEN NEW.estado_codigo <> OLD.estado_codigo
BEGIN
  INSERT INTO sol_historico_estado (id, solicitacao_id, de_codigo, para_codigo, autor_id, motivo, criado_em)
  VALUES (lower(hex(randomblob(16))), NEW.id, OLD.estado_codigo, NEW.estado_codigo, NEW.atualizado_por, NEW.motivo_transicao, NEW.atualizado_em);
END;

-- Conteúdo submetido, imutável por versão (SOL-20)
CREATE TABLE sol_versao (
  id                TEXT PRIMARY KEY,
  solicitacao_id    TEXT NOT NULL REFERENCES sol_solicitacao(id),
  numero            INTEGER NOT NULL CHECK (numero >= 1),
  conteudo_json     TEXT NOT NULL CHECK (json_valid(conteudo_json)),
  conteudo_sha256   TEXT NOT NULL CHECK (length(conteudo_sha256) = 64),
  declaracoes_json  TEXT CHECK (declaracoes_json IS NULL OR json_valid(declaracoes_json)),   -- termo + versão aceitos (SOL-19)
  autor_id          TEXT NOT NULL REFERENCES pes_pessoa(id),
  criado_em         TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (solicitacao_id, numero)
);

CREATE TABLE sol_item_disciplina (
  id               TEXT PRIMARY KEY,
  solicitacao_id   TEXT NOT NULL REFERENCES sol_solicitacao(id),
  versao_numero    INTEGER NOT NULL CHECK (versao_numero >= 1),
  ordem            INTEGER NOT NULL CHECK (ordem BETWEEN 1 AND 50),
  disciplina_id    TEXT REFERENCES aca_disciplina(id),
  codigo_informado TEXT CHECK (codigo_informado IS NULL OR (codigo_informado NOT GLOB '*[^A-Z0-9]*' AND length(codigo_informado) BETWEEN 3 AND 12)),
  nome_informado   TEXT CHECK (nome_informado IS NULL OR length(nome_informado) BETWEEN 1 AND 150),
  turma            TEXT CHECK (turma IS NULL OR length(turma) BETWEEN 1 AND 20),
  CHECK (disciplina_id IS NOT NULL OR (codigo_informado IS NOT NULL AND nome_informado IS NOT NULL)),   -- SOL-13
  UNIQUE (solicitacao_id, versao_numero, ordem),
  FOREIGN KEY (solicitacao_id, versao_numero) REFERENCES sol_versao(solicitacao_id, numero)
);
-- SOL-12: sem disciplina repetida no mesmo pedido/versão
CREATE UNIQUE INDEX ux_sol_item_disciplina_unica ON sol_item_disciplina (solicitacao_id, versao_numero, coalesce(disciplina_id, 'COD:' || codigo_informado));
-- Limite de itens por tipo
CREATE TRIGGER trg_sol_item_limite BEFORE INSERT ON sol_item_disciplina
WHEN (SELECT count(*) FROM sol_item_disciplina i WHERE i.solicitacao_id = NEW.solicitacao_id AND i.versao_numero = NEW.versao_numero)
     >= (SELECT t.max_itens_disciplina FROM sol_solicitacao s JOIN sol_tipo t ON t.codigo = s.tipo_codigo WHERE s.id = NEW.solicitacao_id)
BEGIN SELECT RAISE(ABORT, 'LIMITE_ITENS'); END;

-- SOL-10: comentário do aluno separado da observação da equipe
CREATE TABLE sol_comentario (
  id              TEXT PRIMARY KEY,
  solicitacao_id  TEXT NOT NULL REFERENCES sol_solicitacao(id),
  autor_id        TEXT NOT NULL REFERENCES pes_pessoa(id),
  autor_tipo      TEXT NOT NULL CHECK (autor_tipo IN ('ALUNO','EQUIPE','SISTEMA')),
  visibilidade    TEXT NOT NULL CHECK (visibilidade IN ('PUBLICO_ALUNO','INTERNO')),
  texto           TEXT NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 4000),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (autor_tipo <> 'ALUNO' OR visibilidade = 'PUBLICO_ALUNO')
);
CREATE INDEX ix_sol_comentario_solicitacao ON sol_comentario (solicitacao_id, criado_em);

CREATE TABLE sol_habilitacao_pedida (
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacao(id),
  habilitacao_id TEXT NOT NULL REFERENCES aca_habilitacao(id),
  PRIMARY KEY (solicitacao_id, habilitacao_id)
);

-- ------------------------- Detalhes por tipo (1:1) -------------------------
CREATE TABLE sol_det_trancamento_parcial (
  solicitacao_id          TEXT PRIMARY KEY REFERENCES sol_solicitacao(id),
  creditos_matriculados   INTEGER NOT NULL CHECK (creditos_matriculados BETWEEN 1 AND 99),   -- SOL-17 (declarado)
  ficara_abaixo_minimo    INTEGER NOT NULL CHECK (ficara_abaixo_minimo IN (0,1)),
  concluira_no_semestre   INTEGER NOT NULL CHECK (concluira_no_semestre IN (0,1)),
  justificativa           TEXT CHECK (justificativa IS NULL OR length(justificativa) <= 4000)  -- nível 3
);

CREATE TABLE sol_det_trancamento_total (
  solicitacao_id    TEXT PRIMARY KEY REFERENCES sol_solicitacao(id),
  ano_ingresso      INTEGER NOT NULL CHECK (ano_ingresso BETWEEN 1950 AND 2100),
  email_contato_id  TEXT REFERENCES pes_identificador(id),
  justificativa     TEXT CHECK (justificativa IS NULL OR length(justificativa) <= 4000)        -- nível 3; P-11
);

CREATE TABLE sol_det_exclusao (
  solicitacao_id         TEXT PRIMARY KEY REFERENCES sol_solicitacao(id),
  ano_ingresso           INTEGER NOT NULL CHECK (ano_ingresso BETWEEN 1950 AND 2100),
  concluira_no_semestre  INTEGER NOT NULL CHECK (concluira_no_semestre IN (0,1)),
  observacoes            TEXT CHECK (observacoes IS NULL OR length(observacoes) <= 4000)
);

CREATE TABLE sol_det_colacao (
  solicitacao_id        TEXT PRIMARY KEY REFERENCES sol_solicitacao(id),
  colacao_id            TEXT NOT NULL,                      -- col_colacao.id (FK lógica: domínio posterior)
  chave_envio           TEXT NOT NULL UNIQUE CHECK (length(chave_envio) BETWEEN 16 AND 128),
  situacao_recebimento  TEXT NOT NULL CHECK (situacao_recebimento IN ('RECEBENDO','RECEBIDO')),
  situacao_cadastro     TEXT NOT NULL CHECK (situacao_cadastro IN ('CONFIRMADO','PENDENTE')),
  motivo_cadastro       TEXT CHECK (motivo_cadastro IS NULL OR motivo_cadastro IN
                          ('SEM_CADASTRO','EMAIL_REPETIDO','NUSP_VAZIO','NUSP_REPETIDO','NOME_VAZIO','CONFLITO_NUSP','DIVERGENCIA_APONTADA','CADASTRO_INDISPONIVEL')),
  observacoes_aluno     TEXT CHECK (observacoes_aluno IS NULL OR length(observacoes_aluno) <= 2000),
  versao                INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  atualizado_em         TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK ((situacao_cadastro = 'PENDENTE') = (motivo_cadastro IS NOT NULL))
);

-- Contadores de pendência (SOL-21): consulta única, sem "0 silencioso".
CREATE VIEW sol_pendencias_por_tipo AS
SELECT t.codigo AS tipo_codigo, t.nome, count(s.id) AS pendentes
  FROM sol_tipo t
  LEFT JOIN sol_estado e     ON e.tipo_codigo = t.codigo AND e.conta_como_pendente = 1
  LEFT JOIN sol_solicitacao s ON s.tipo_codigo = e.tipo_codigo AND s.estado_codigo = e.codigo
 GROUP BY t.codigo, t.nome;
