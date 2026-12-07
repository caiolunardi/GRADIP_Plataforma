-- =====================================================================
-- MIGRATION 0071_gh_historico.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/71_gh_historico.sql (sha256 3741ecfedc3b4ea4c5fc77ba6ee3ba465ad39804f1de531ea3914e5e470bb6ee).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

ALTER TABLE gh_ciclos ADD COLUMN historico INTEGER NOT NULL DEFAULT 0 CHECK (historico IN (0, 1)); -- N0 | Grade já realizada, cadastrada pela Graduação como histórico: não é liberada aos departamentos e serve de prévia para o mesmo semestre do ano seguinte.

UPDATE ace_operacoes SET descricao = 'Graduação cria o ciclo de um semestre: a partir do que foi ministrado no último ciclo do mesmo semestre ou, sem ele, da Estrutura Curricular; ou cadastra uma grade já realizada como histórico.' WHERE codigo = 'GH.CICLO.CRIAR';
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.TURMA.INCLUIR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Graduação inclui uma disciplina da Estrutura Curricular no ciclo em preparação ou histórico.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('gh', 'OPERADOR', 'GH.TURMA.INCLUIR'), ('gh', 'PORTAL_GERENCIADO', 'GH.TURMA.INCLUIR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0071_gh_historico.sql', 'gh', 'EXPANSAO', 0, 'Marca de grade histórica em gh_ciclos e a operação GH.TURMA.INCLUIR. Não muda as regras das telas do docente e da secretaria.', 'ADR-B007', 'Decisão do Caio em 07/12/2026: a primeira grade vem da Estrutura; as seguintes partem do que foi ministrado na grade anterior do mesmo semestre, e a Graduação ajusta antes de liberar.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '9b8b28706018bcf39dda7377be538a9ac7939c3f3b035a53b308b133e93c6cb8');
