-- =====================================================================
-- MIGRATION 0067_busp_cancelamento.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/67_busp_cancelamento.sql (sha256 ed1c82d14ca5bb18a9bb964f60f7032a4f6f3ba33ed1cd2978647e7a2005a1d8).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('BUSP.ALUNO.CANCELAR', 'busp', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 1, 'O aluno cancela o próprio pedido: roubo ou furto só na análise; perda ou extravio só antes da confirmação do recolhimento, com a declaração de que não pagou.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0067_busp_cancelamento.sql', 'busp', 'EXPANSAO', 0, 'O aluno cancela o próprio pedido na janela aprovada em 05/12/2026. A reativação por pagamento identificado usa a confirmação já existente.', 'ADR-B007', 'BUSP-R05', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1d2697eafeb1e99a7e4c96ecd448c32cd52c079d7331e6ee9b19489cb65c3365');
