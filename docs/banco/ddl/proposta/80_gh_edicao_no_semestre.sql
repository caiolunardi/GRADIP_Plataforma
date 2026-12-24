-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · B11 (grade horária): edição durante o semestre
-- Módulo gh · fechar e reabrir turma e carregar a grade dos departamentos.
-- Estado: PROPOSTO. Migration: migrations/0080_gh_edicao_no_semestre.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: GH-R15, GH-R16, GH-R17. Pedido do responsável em 24/12/2026: a grade 2027/1 dos departamentos é a oficial, e a Graduação precisa abrir, fechar e alterar turma no meio do semestre.
-- Registro: Marca de turma fechada em gh_turmas (quando, quem e por quê) e as operações GH.TURMA.FECHAR, GH.TURMA.REABRIR e GH.GRADE.CARREGAR.
-- =====================================================================

ALTER TABLE gh_turmas ADD COLUMN fechada_em TEXT NULL CHECK (fechada_em IS NULL OR fechada_em GLOB '????-??-??T??:??:??.???Z'); -- N0 | Turma fechada pela Graduação depois de oferecida (UTC); sai da grade, e a ficha fica guardada. NULL = não fechada.
ALTER TABLE gh_turmas ADD COLUMN fechada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id); -- N1 | Quem fechou.
ALTER TABLE gh_turmas ADD COLUMN fechada_motivo TEXT NULL CHECK (fechada_motivo IS NULL OR (fechada_em IS NOT NULL AND length(fechada_motivo) BETWEEN 1 AND 300)); -- N1 | Motivo do fechamento; não aparece para os alunos.
CREATE INDEX gh_turmas_fechada_por ON gh_turmas (fechada_por_pessoa_id) WHERE fechada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

UPDATE ace_operacoes SET descricao = 'Graduação inclui uma disciplina da Estrutura Curricular no ciclo em preparação, histórico ou já publicado aos alunos.' WHERE codigo = 'GH.TURMA.INCLUIR';
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.TURMA.FECHAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Graduação fecha uma turma oferecida, com motivo; a ficha fica guardada.', '0.1.0', 1),
  ('GH.TURMA.REABRIR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Graduação reabre uma turma fechada, com a ficha que ela tinha.', '0.1.0', 1),
  ('GH.GRADE.CARREGAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Graduação leva ao ciclo ainda não publicado a grade que os departamentos preencheram na planilha, sem trocar o que já foi preenchido.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'gh', p.codigo, o.codigo FROM ace_operacoes AS o JOIN ace_perfis AS p ON p.modulo_codigo = 'gh'
  WHERE o.codigo IN ('GH.TURMA.FECHAR', 'GH.TURMA.REABRIR', 'GH.GRADE.CARREGAR') AND p.codigo IN ('OPERADOR', 'PORTAL_GERENCIADO');
