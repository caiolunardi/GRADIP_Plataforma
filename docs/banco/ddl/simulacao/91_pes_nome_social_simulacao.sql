-- =====================================================================
-- SIMULAÇÃO — TESTE DE EXTENSIBILIDADE, CENÁRIO 2 (mudança no núcleo)
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- NÃO EXECUTAR EM NENHUM BANCO. Ilustra uma EXPANSÃO no núcleo: se a
-- decisão DP-03 aprovar o nome social, ele entra como coluna opcional
-- nova de pes_pessoas, sem reconstruir a tabela e sem quebrar nenhum
-- consumidor (quem não conhece a coluna continua funcionando). Quais
-- documentos e telas passam a usar o nome social é regra a decidir
-- (DP-03), não deste arquivo.
-- Futura migration, se aprovada: 0041_pes_nome_social.sql (EXPANSAO).
-- =====================================================================

ALTER TABLE pes_pessoas ADD COLUMN nome_social TEXT NULL CHECK (nome_social IS NULL OR (length(trim(nome_social)) >= 1 AND length(nome_social) <= 500)); -- N2 | Nome social, quando a pessoa pedir (DP-03).

INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES
  ('0041_pes_nome_social.sql', 'pes', 'EXPANSAO', 1, 'Simulação: acrescenta nome_social (opcional) a pes_pessoas. Compensação testada: ALTER TABLE pes_pessoas DROP COLUMN nome_social, enquanto nenhum índice ou visão depender da coluna.', NULL, NULL, '2026-11-12T00:00:00.000Z', '0000000000000000000000000000000000000000000000000000000000000000');
