-- =====================================================================
-- Domínio GRADE HORÁRIA (grd_)
-- Fluxo departamental (grd_submissao) = PROPOSTO, pendente P-08.
-- =====================================================================

CREATE TABLE grd_grade (
  id             TEXT PRIMARY KEY,
  semestre_id    TEXT NOT NULL UNIQUE REFERENCES aca_semestre(id),     -- GRD-04: semestre por FK, não por nome de arquivo
  situacao       TEXT NOT NULL CHECK (situacao IN ('RASCUNHO','EM_PREENCHIMENTO','EM_REVISAO','PUBLICADA','ENCERRADA')),
  publicada_em   TEXT CHECK (publicada_em IS NULL OR publicada_em GLOB '????-??-??T??:??:??*Z'),
  versao         INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em      TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em  TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  CHECK (situacao NOT IN ('PUBLICADA','ENCERRADA') OR publicada_em IS NOT NULL)
);
CREATE TRIGGER trg_grd_grade_situacao BEFORE UPDATE OF situacao ON grd_grade
WHEN NOT (OLD.situacao = NEW.situacao
  OR (OLD.situacao='RASCUNHO' AND NEW.situacao='EM_PREENCHIMENTO')
  OR (OLD.situacao='EM_PREENCHIMENTO' AND NEW.situacao IN ('EM_REVISAO','RASCUNHO'))
  OR (OLD.situacao='EM_REVISAO' AND NEW.situacao IN ('PUBLICADA','EM_PREENCHIMENTO'))
  OR (OLD.situacao='PUBLICADA' AND NEW.situacao='ENCERRADA'))
BEGIN SELECT RAISE(ABORT, 'TRANSICAO_INVALIDA'); END;

CREATE TABLE grd_oferta (
  id              TEXT PRIMARY KEY,
  grade_id        TEXT NOT NULL REFERENCES grd_grade(id),
  disciplina_id   TEXT NOT NULL REFERENCES aca_disciplina(id),
  turma           TEXT NOT NULL CHECK (length(turma) BETWEEN 1 AND 20),
  unidade_id      TEXT NOT NULL REFERENCES org_unidade(id),
  modalidade      TEXT NOT NULL CHECK (modalidade IN ('TEORICA','PRATICA','TEORICO_PRATICA')),
  sera_oferecida  INTEGER NOT NULL CHECK (sera_oferecida IN (0,1)),
  vagas           INTEGER CHECK (vagas IS NULL OR vagas BETWEEN 0 AND 1000),
  observacao      TEXT CHECK (observacao IS NULL OR length(observacao) <= 1000),
  versao          INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  criado_em       TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??*Z'),
  atualizado_em   TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??*Z'),
  UNIQUE (grade_id, disciplina_id, turma)
);

CREATE TABLE grd_oferta_docente (
  oferta_id   TEXT NOT NULL REFERENCES grd_oferta(id),
  pessoa_id   TEXT NOT NULL REFERENCES pes_pessoa(id),
  papel       TEXT NOT NULL CHECK (papel IN ('RESPONSAVEL','COLABORADOR')),
  PRIMARY KEY (oferta_id, pessoa_id)
);

CREATE TABLE grd_horario (
  id          TEXT PRIMARY KEY,
  oferta_id   TEXT NOT NULL REFERENCES grd_oferta(id),
  dia_semana  INTEGER NOT NULL CHECK (dia_semana BETWEEN 1 AND 7),    -- 1 = segunda
  inicio      TEXT NOT NULL CHECK (inicio GLOB '[0-2][0-9]:[0-5][0-9]' AND inicio <= '23:59'),
  fim         TEXT NOT NULL CHECK (fim GLOB '[0-2][0-9]:[0-5][0-9]' AND fim <= '23:59'),
  sala        TEXT CHECK (sala IS NULL OR length(sala) <= 50),
  CHECK (fim > inicio),
  UNIQUE (oferta_id, dia_semana, inicio)
);
-- GRD-02: prática sem horário fixo
CREATE TRIGGER trg_grd_horario_pratica BEFORE INSERT ON grd_horario
WHEN (SELECT modalidade FROM grd_oferta WHERE id = NEW.oferta_id) = 'PRATICA'
BEGIN SELECT RAISE(ABORT, 'PRATICA_SEM_HORARIO_FIXO'); END;

-- Grade publicada/encerrada é imutável (GRD-07)
CREATE TRIGGER trg_grd_oferta_imutavel_i BEFORE INSERT ON grd_oferta
WHEN (SELECT situacao FROM grd_grade WHERE id = NEW.grade_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
CREATE TRIGGER trg_grd_oferta_imutavel_u BEFORE UPDATE ON grd_oferta
WHEN (SELECT situacao FROM grd_grade WHERE id = OLD.grade_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
CREATE TRIGGER trg_grd_horario_imutavel_i BEFORE INSERT ON grd_horario
WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = NEW.oferta_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
CREATE TRIGGER trg_grd_horario_imutavel_u BEFORE UPDATE ON grd_horario
WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = OLD.oferta_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
CREATE TRIGGER trg_grd_horario_imutavel_d BEFORE DELETE ON grd_horario
WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = OLD.oferta_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;

CREATE TABLE grd_submissao (
  id               TEXT PRIMARY KEY,
  grade_id         TEXT NOT NULL REFERENCES grd_grade(id),
  unidade_id       TEXT NOT NULL REFERENCES org_unidade(id),
  numero           INTEGER NOT NULL CHECK (numero >= 1),
  situacao         TEXT NOT NULL CHECK (situacao IN ('RASCUNHO','ENVIADA','AJUSTES_SOLICITADOS','CONFERIDA','RATIFICADA')),
  conteudo_sha256  TEXT CHECK (conteudo_sha256 IS NULL OR length(conteudo_sha256) = 64),
  enviado_por      TEXT REFERENCES pes_pessoa(id),
  enviado_em       TEXT CHECK (enviado_em IS NULL OR enviado_em GLOB '????-??-??T??:??:??*Z'),
  conferido_por    TEXT REFERENCES pes_pessoa(id),
  ratificado_por   TEXT REFERENCES pes_pessoa(id),
  ratificado_em    TEXT CHECK (ratificado_em IS NULL OR ratificado_em GLOB '????-??-??T??:??:??*Z'),
  versao           INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1),
  UNIQUE (grade_id, unidade_id, numero),
  CHECK (situacao = 'RASCUNHO' OR (enviado_por IS NOT NULL AND enviado_em IS NOT NULL AND conteudo_sha256 IS NOT NULL)),
  CHECK (situacao <> 'RATIFICADA' OR (ratificado_por IS NOT NULL AND ratificado_em IS NOT NULL)),
  CHECK (situacao NOT IN ('CONFERIDA','RATIFICADA') OR conferido_por IS NOT NULL)
);
CREATE TRIGGER trg_grd_submissao_ratificada BEFORE UPDATE ON grd_submissao
WHEN OLD.situacao = 'RATIFICADA'
BEGIN SELECT RAISE(ABORT, 'SUBMISSAO_RATIFICADA_IMUTAVEL'); END;

-- GRD-06: visão pública
CREATE VIEW vw_grade_publica AS
SELECT s.id AS semestre_id, d.codigo, d.nome, o.turma, oc.semestre_ideal, oc.tipo, h.dia_semana, h.inicio, h.fim, h.sala
  FROM grd_grade g
  JOIN aca_semestre s ON s.id = g.semestre_id
  JOIN grd_oferta o   ON o.grade_id = g.id AND o.sera_oferecida = 1 AND o.modalidade <> 'PRATICA'
  JOIN aca_disciplina d ON d.id = o.disciplina_id
  JOIN grd_horario h  ON h.oferta_id = o.id AND h.dia_semana BETWEEN 1 AND 5
  LEFT JOIN aca_oferta_curricular oc ON oc.disciplina_id = d.id
 WHERE g.situacao IN ('PUBLICADA','ENCERRADA')
   AND (oc.semestre_ideal IS NULL OR oc.semestre_ideal BETWEEN 1 AND 10);

-- GRD-01: conflitos (ELETIVA/LIVRE × OBRIGATORIA, mesmo semestre ideal e currículo, mesmo dia, horários sobrepostos).
-- Consultado pelo serviço; vira pendência — bloquear ou alertar é P-13.
CREATE VIEW vw_grade_conflito AS
SELECT g.id AS grade_id, oc1.curriculo_id, oc1.semestre_ideal, h1.dia_semana,
       o1.id AS oferta_obrigatoria_id, o2.id AS oferta_optativa_id
  FROM grd_grade g
  JOIN grd_oferta o1 ON o1.grade_id = g.id AND o1.sera_oferecida = 1
  JOIN grd_horario h1 ON h1.oferta_id = o1.id
  JOIN aca_oferta_curricular oc1 ON oc1.disciplina_id = o1.disciplina_id AND oc1.tipo = 'OBRIGATORIA'
  JOIN grd_oferta o2 ON o2.grade_id = g.id AND o2.sera_oferecida = 1 AND o2.id <> o1.id
  JOIN grd_horario h2 ON h2.oferta_id = o2.id AND h2.dia_semana = h1.dia_semana AND h2.inicio < h1.fim AND h1.inicio < h2.fim
  JOIN aca_oferta_curricular oc2 ON oc2.disciplina_id = o2.disciplina_id AND oc2.tipo IN ('ELETIVA','LIVRE')
       AND oc2.curriculo_id = oc1.curriculo_id AND oc2.semestre_ideal = oc1.semestre_ideal;
