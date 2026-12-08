-- =====================================================================
-- MIGRATION 0076_ins_setores_gerenciador.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/76_ins_setores_gerenciador.sql (sha256 1f01301141aeb68cea018acb36170bbcb189ad41660a5cde0f60ec463357f8c4).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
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
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0076_ins_setores_gerenciador.sql', 'ins', 'EXPANSAO', 0, 'Acrescenta localização e telefone opcionais à unidade; troca a recusa total de apagar unidade por recusa quando a unidade tem qualquer uso (vínculo, conta, acesso, curso, disciplina, grade); cria INS.SETORES.EXCLUIR; liga as três operações de setores ao perfil de acesso por menu do módulo ins.', 'ADR-B007', 'Pedido do Caio em 08/12/2026: criar, editar e excluir setores com nome, sigla, localização, telefone e e-mail; o gerenciador aparece só para ele, que pode liberar a outros.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1bae8acf70a931ac95e64130915f2f8f9bb6147891b413c0b17196c719fc15fd');
