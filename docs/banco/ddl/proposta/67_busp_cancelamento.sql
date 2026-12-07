-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · B8
-- Módulo busp · cancelamento da 2ª via pelo aluno.
-- Estado: PROPOSTO. Migration: migrations/0067_busp_cancelamento.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: BUSP-R05
-- Registro: O aluno cancela o próprio pedido na janela aprovada em 05/12/2026. A reativação por pagamento identificado usa a confirmação já existente.

-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('BUSP.ALUNO.CANCELAR', 'busp', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 1, 'O aluno cancela o próprio pedido: roubo ou furto só na análise; perda ou extravio só antes da confirmação do recolhimento, com a declaração de que não pagou.', '0.1.0', 1);
