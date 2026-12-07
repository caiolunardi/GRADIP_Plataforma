-- =====================================================================
-- MIGRATION 0069_ins_unidades_setores.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/69_ins_unidades_setores.sql (sha256 cc2f3f6b839acdba555bfbaaca420342802dcac151198202b027bf97d9d5f0ec).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ins_tipos_unidade (codigo, nome) SELECT 'ADMINISTRATIVO', 'Administrativo' WHERE NOT EXISTS (SELECT 1 FROM ins_tipos_unidade WHERE codigo = 'ADMINISTRATIVO');
INSERT INTO ins_tipos_unidade (codigo, nome) SELECT 'DEPARTAMENTO_ACADEMICO', 'Departamento acadêmico' WHERE NOT EXISTS (SELECT 1 FROM ins_tipos_unidade WHERE codigo = 'DEPARTAMENTO_ACADEMICO');

CREATE TRIGGER ins_unidades_sem_exclusao BEFORE DELETE ON ins_unidades
BEGIN SELECT RAISE(ABORT, 'ins_unidades não aceita exclusão; desative o setor'); END;

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('INS.SETORES.CONSULTAR', 'ins', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Lista as unidades, inclusive as encerradas. Só o administrador mestre.', '0.2.0', 1),
  ('INS.SETORES.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria, edita ou encerra uma unidade. Não apaga a linha. Só o administrador mestre.', '0.2.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT modulo_codigo, 'ADMINISTRADOR', codigo FROM ace_operacoes AS o WHERE o.codigo IN ('INS.SETORES.CONSULTAR', 'INS.SETORES.SALVAR')
  AND NOT EXISTS (SELECT 1 FROM ace_perfil_operacoes WHERE modulo_codigo = o.modulo_codigo AND perfil_codigo = 'ADMINISTRADOR' AND operacao_codigo = o.codigo);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0069_ins_unidades_setores.sql', 'ins', 'EXPANSAO', 0, 'Registra os tipos administrativo e departamento acadêmico, as operações do administrador e a recusa de apagar unidade. Não cria setor e não muda a herança das regras.', 'ADR-B007', 'Cadastro de setores sobre ins_unidades, sem tabela nova.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '47daa38c03703947503a72d013716b234ecc2af296c9d50d2582826c893a9671');
