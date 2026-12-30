-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · grade publicada aos alunos
-- Módulo gh · retrato publicado da grade de um semestre, com publicação e retirada pela Graduação.
-- Estado: PROPOSTO. Migration: migrations/0079_gh_grade_publicada.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: GH-R08, GH-R12, GH-R15; DP-29. Pedido do responsável em 23/12/2026: grade horária pública, só para ver.
-- Registro: Cria gh_publicacoes (retrato do que os alunos veem, uma publicação vigente por ciclo) e as operações GH.GRADE.PUBLICAR e GH.GRADE.RETIRAR.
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
