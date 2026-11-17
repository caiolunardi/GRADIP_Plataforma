-- =====================================================================
-- MIGRATION 0043_aud_expurgo_da_navegacao.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/43_aud.sql (sha256 8db346d78c0da425ddc8cdc7283f89378190823318995be1fe882b8ffe18fb44).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @seed operação do expurgo da navegação.
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('AUD.NAVEGACAO.EXPURGAR', 'aud', 'MANUTENCAO', 'SISTEMA', 'BAIXA', 0, 'Rotina agendada que apaga os eventos de navegação recebidos há mais de 30 dias (DP-10, D-045); o evento da rotina guarda só a quantidade apagada.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0043_aud_expurgo_da_navegacao.sql', 'aud', 'DADOS_REFERENCIA', 0, 'Registra a operação AUD.NAVEGACAO.EXPURGAR, a rotina que apaga a navegação recebida há mais de 30 dias (DP-10, aprovada na D-045). A trilha administrativa continua sem expurgo automático (AUD-R07).', 'ADR-B007', 'AUD-R06, AUD-R09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'b86c6140efd9e71bfd403e890efdd023d1aaabb6c7593eb811cb0949a4c81f6e');
