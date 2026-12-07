-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · cadastro de setores
-- Módulo ins · a unidade que o vínculo e as regras de setor já usam.
-- Estado: PROPOSTO. Migration: migrations/0069_ins_unidades_setores.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: Cadastro de setores sobre ins_unidades, sem tabela nova.
-- Registro: Registra os tipos administrativo e departamento acadêmico, as operações do administrador e a recusa de apagar unidade. Não cria setor e não muda a herança das regras.
-- Numeração: 0065 a 0067 são da B8. A 0068 é da B9 rebaseada (0068_mix_matricula_intercambistas.sql, branch cursor/b9-sobre-b8-c13d). Esta entrega usa 0069.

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
