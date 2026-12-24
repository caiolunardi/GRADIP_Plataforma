-- =====================================================================
-- MIGRATION 0080_gh_edicao_no_semestre.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/80_gh_edicao_no_semestre.sql (sha256 96bdadf373fb296f78d3075338254c603f0af0a0ed482d382d55b6ba479736db).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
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
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0080_gh_edicao_no_semestre.sql', 'gh', 'EXPANSAO', 0, 'Marca de turma fechada em gh_turmas (quando, quem e por quê) e as operações GH.TURMA.FECHAR, GH.TURMA.REABRIR e GH.GRADE.CARREGAR.', 'ADR-B007', 'GH-R15, GH-R16, GH-R17. Pedido do responsável em 24/12/2026: a grade 2027/1 dos departamentos é a oficial, e a Graduação precisa abrir, fechar e alterar turma no meio do semestre.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6173f57cdef16f38c5ad32476a320e9b8c9c96a8766a3ed0f0df3b09a98d3832');
