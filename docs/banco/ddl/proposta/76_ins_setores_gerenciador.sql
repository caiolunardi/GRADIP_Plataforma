-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · gerenciador de setores
-- Módulo ins · localização, telefone, exclusão de setor sem uso e acesso pelo menu Setores.
-- Estado: PROPOSTO. Migration: migrations/0076_ins_setores_gerenciador.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: Pedido do Caio em 08/12/2026: criar, editar e excluir setores com nome, sigla, localização, telefone e e-mail; o gerenciador aparece só para ele, que pode liberar a outros.
-- Registro: Acrescenta localização e telefone opcionais à unidade; troca a recusa total de apagar unidade por recusa quando a unidade tem qualquer uso (vínculo, conta, acesso, curso, disciplina, grade); cria INS.SETORES.EXCLUIR; liga as três operações de setores ao perfil de acesso por menu do módulo ins.
-- =====================================================================

ALTER TABLE ins_unidades ADD COLUMN localizacao TEXT NULL CHECK (localizacao IS NULL OR length(localizacao) BETWEEN 2 AND 200); -- N0 | Onde o setor fica (bloco, sala, andar). Opcional.
ALTER TABLE ins_unidades ADD COLUMN telefone TEXT NULL CHECK (telefone IS NULL OR length(telefone) BETWEEN 8 AND 40); -- N0 | Telefone do setor (ramal ou número externo). Opcional.

-- A 0069 recusava apagar qualquer unidade. O Caio pediu excluir setor
-- (08/12/2026): só sai a unidade que nada usa; a que já tem vínculo,
-- conta, acesso, curso, disciplina ou registro da grade continua sendo
-- desativada (encerrada_em), como antes. A caixa institucional do próprio
-- setor (ins_contatos_setor) é apagada junto pela operação, antes da unidade.
DROP TRIGGER ins_unidades_sem_exclusao;
CREATE TRIGGER ins_unidades_exclusao_sem_uso BEFORE DELETE ON ins_unidades
WHEN EXISTS (SELECT 1 FROM ins_unidades WHERE unidade_superior_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ins_cursos WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM pes_vinculos WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ace_identidades WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ace_atribuicoes WHERE unidade_id = OLD.id OR escopo_unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ace_admissoes WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ace_portal_acessos WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ins_contatos_setor WHERE unidade_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ec_disciplinas WHERE unidade_id = OLD.id OR departamento_id = OLD.id OR unidade_atendida_id = OLD.id)
  OR EXISTS (SELECT 1 FROM ec_ajustes_disciplina WHERE departamento_id = OLD.id)
  OR EXISTS (SELECT 1 FROM gh_turmas WHERE departamento_id = OLD.id)
  OR EXISTS (SELECT 1 FROM gh_ministrantes WHERE departamento_id = OLD.id)
  OR EXISTS (SELECT 1 FROM gh_entregas WHERE departamento_id = OLD.id)
  OR EXISTS (SELECT 1 FROM gh_avais WHERE departamento_id = OLD.id)
BEGIN SELECT RAISE(ABORT, 'ins_unidades: a unidade tem uso; desative o setor'); END;

UPDATE ace_operacoes SET descricao = 'Lista as unidades, inclusive as encerradas, com o uso de cada uma. Menu Setores (consulta).' WHERE codigo = 'INS.SETORES.CONSULTAR';
UPDATE ace_operacoes SET descricao = 'Cria, edita, desativa ou reativa uma unidade (nome, sigla, tipo, localização, telefone, e-mail). Menu Setores (alteração).' WHERE codigo = 'INS.SETORES.SALVAR';
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('INS.SETORES.EXCLUIR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Apaga uma unidade que nada usa, com a caixa institucional dela. Unidade com uso é recusada e continua podendo ser desativada. Menu Setores (alteração).', '0.2.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT o.modulo_codigo, p.codigo, o.codigo FROM ace_operacoes AS o JOIN ace_perfis AS p ON p.modulo_codigo = o.modulo_codigo
  WHERE o.codigo IN ('INS.SETORES.CONSULTAR', 'INS.SETORES.SALVAR', 'INS.SETORES.EXCLUIR') AND p.codigo IN ('ADMINISTRADOR', 'PORTAL_GERENCIADO')
  AND NOT EXISTS (SELECT 1 FROM ace_perfil_operacoes WHERE modulo_codigo = o.modulo_codigo AND perfil_codigo = p.codigo AND operacao_codigo = o.codigo);
