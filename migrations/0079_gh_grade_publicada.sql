-- =====================================================================
-- MIGRATION 0079_gh_grade_publicada.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/79_gh_grade_publicada.sql (sha256 893a7a360431eb0f26753434ddf3ab4ea3eb4cca3f51c6c8d13ec6446aa2cb63).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela gh_publicacoes
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade Grade de um semestre como os alunos a veem: retrato das teóricas oferecidas com horário no momento da publicação. A edição da grade não muda o que já foi publicado.
-- @classe N1
-- @retencao Permanente.
-- @origem GH.GRADE.PUBLICAR, só pela Graduação.
-- @consumidores Consulta pública da grade (GET /api/catalogo/grade), sem login.
-- @alteracao Só a retirada: publicar de novo retira a anterior. O retrato não muda.
-- @exclusao Não.
CREATE TABLE gh_publicacoes (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  ciclo_id TEXT NOT NULL REFERENCES gh_ciclos (id), -- N0 | Ciclo publicado.
  turmas_json TEXT NOT NULL CHECK (json_valid(turmas_json) AND json_type(turmas_json) = 'array' AND json_array_length(turmas_json) > 0), -- N1 | Retrato: [{codigo, nome, tipo, semestre, grupo, creditos, docentes, encontros: [{dia 1–5, inicio, fim em minutos}]}]. Sem vagas, justificativas nem identificadores.
  publicada_em TEXT NOT NULL CHECK (publicada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  publicada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem publicou.
  retirada_em TEXT NULL CHECK (retirada_em IS NULL OR retirada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Retirada ou troca por publicação nova (UTC); NULL = vigente.
  retirada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem retirou ou trocou.
  CHECK (retirada_em IS NOT NULL OR retirada_por_pessoa_id IS NULL)
);
CREATE UNIQUE INDEX gh_publicacoes_vigente ON gh_publicacoes (ciclo_id) WHERE retirada_em IS NULL; -- Uma publicação vigente por ciclo.
CREATE INDEX gh_publicacoes_ciclo ON gh_publicacoes (ciclo_id); -- Chave estrangeira.
CREATE INDEX gh_publicacoes_publicada_por ON gh_publicacoes (publicada_por_pessoa_id) WHERE publicada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_publicacoes_retirada_por ON gh_publicacoes (retirada_por_pessoa_id) WHERE retirada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.GRADE.PUBLICAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Graduação publica aos alunos o retrato atual da grade de um semestre, no lugar do publicado antes.', '0.1.0', 1),
  ('GH.GRADE.RETIRAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Graduação retira da consulta pública a grade publicada de um semestre.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('gh', 'OPERADOR', 'GH.GRADE.PUBLICAR'), ('gh', 'OPERADOR', 'GH.GRADE.RETIRAR'),
  ('gh', 'PORTAL_GERENCIADO', 'GH.GRADE.PUBLICAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.GRADE.RETIRAR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0079_gh_grade_publicada.sql', 'gh', 'EXPANSAO', 0, 'Cria gh_publicacoes (retrato do que os alunos veem, uma publicação vigente por ciclo) e as operações GH.GRADE.PUBLICAR e GH.GRADE.RETIRAR.', 'ADR-B007', 'GH-R08, GH-R12, GH-R15; DP-29. Pedido do responsável em 23/12/2026: grade horária pública, só para ver.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '43fe5002639a2f1331601b0319d55301d2c753d2f6bf0dc13c0559e53ec18bb6');
