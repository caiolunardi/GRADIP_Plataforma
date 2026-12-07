-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · B11 (grade horária): grade anterior como prévia
-- Módulo gh · grade já realizada cadastrada como histórico e inclusão de disciplina na preparação.
-- Estado: PROPOSTO. Migration: migrations/0071_gh_historico.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: Decisão do Caio em 07/12/2026: a primeira grade vem da Estrutura; as seguintes partem do que foi ministrado na grade anterior do mesmo semestre, e a Graduação ajusta antes de liberar.
-- Registro: Marca de grade histórica em gh_ciclos e a operação GH.TURMA.INCLUIR. Não muda as regras das telas do docente e da secretaria.
-- =====================================================================

ALTER TABLE gh_ciclos ADD COLUMN historico INTEGER NOT NULL DEFAULT 0 CHECK (historico IN (0, 1)); -- N0 | Grade já realizada, cadastrada pela Graduação como histórico: não é liberada aos departamentos e serve de prévia para o mesmo semestre do ano seguinte.

UPDATE ace_operacoes SET descricao = 'Graduação cria o ciclo de um semestre: a partir do que foi ministrado no último ciclo do mesmo semestre ou, sem ele, da Estrutura Curricular; ou cadastra uma grade já realizada como histórico.' WHERE codigo = 'GH.CICLO.CRIAR';
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.TURMA.INCLUIR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Graduação inclui uma disciplina da Estrutura Curricular no ciclo em preparação ou histórico.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('gh', 'OPERADOR', 'GH.TURMA.INCLUIR'), ('gh', 'PORTAL_GERENCIADO', 'GH.TURMA.INCLUIR');
