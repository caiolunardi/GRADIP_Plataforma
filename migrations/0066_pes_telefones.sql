-- =====================================================================
-- MIGRATION 0066_pes_telefones.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/66_pes_telefones.sql (sha256 0c05675c879886eafbc02323cf40819354f9c66cb06b13fbcbf3f8432b738f59).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

ALTER TABLE pes_contatos ADD COLUMN telefone TEXT NULL CHECK (telefone IS NULL OR length(telefone) BETWEEN 8 AND 20); -- N2 | Telefone informado pela administração. Opcional.
ALTER TABLE pes_contatos ADD COLUMN telefone_secundario TEXT NULL CHECK (telefone_secundario IS NULL OR length(telefone_secundario) BETWEEN 8 AND 20); -- N2 | Segundo telefone. Opcional e distinto do primeiro só na validação da ficha.
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0066_pes_telefones.sql', 'pes', 'EXPANSAO', 0, 'Acrescenta telefone e telefone secundário opcionais ao contato atual da pessoa, gravados na mesma ficha.', 'ADR-B007', 'PES-R08', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '884fe28f468dcfde7dd28055beed375adbc32432f05c0a61e23668511b7bb2f0');
