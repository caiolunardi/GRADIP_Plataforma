-- =====================================================================
-- MIGRATION 0050_ins_formularios.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/50_ins_formularios.sql (sha256 9db59836269276d7d2da9b3c8e24546e7babe3a60bb0da88a8cbc6ee52acf012).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_perfis(modulo_codigo,codigo,nome,descricao)
 VALUES('ins','PORTAL_GERENCIADO','Formulários por seção e menu','Consulta e configuração de recebimento condicionadas ao menu, com autorização no batch.');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES
 ('ins','PORTAL_GERENCIADO','INS.CADASTROS.CONSULTAR'),
 ('ins','PORTAL_GERENCIADO','INS.SERVICO.SALVAR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0050_ins_formularios.sql', 'ins', 'DADOS_REFERENCIA', 0, 'Acrescenta perfil gerenciado de configuração de formulários sem conceder acessos ou alterar serviços e janelas.', 'ADR-B007', 'ACE-R09, INS-R02, INS-R04', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'b369748c220a0c1b0c7bdd9b4d85c094d13becb55a41af41b338e2eb7ebac0aa');
