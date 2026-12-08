-- =====================================================================
-- MIGRATION 0075_doc_conferencia_no_uso.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/75_doc_conferencia_no_uso.sql (sha256 d57d98238bff42607158baa673fa76230de4495e06cea2531fbf719eb452996d).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.LEITURA.AUSENTE', 'doc', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador informa, até 5 minutos depois de usar um bilhete de leitura, que o arquivo não está no Drive ou está na lixeira; o documento fica INDISPONIVEL (nada é apagado), como na conferência diária.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0075_doc_conferencia_no_uso.sql', 'doc', 'EXPANSAO', 0, 'Operação DOC.LEITURA.AUSENTE: logo depois de consumir um bilhete de leitura, o adaptador informa que o arquivo não está no Drive (ou está na lixeira); o documento passa a INDISPONIVEL, como na conferência diária, e sai das sugestões de reutilização.', 'ADR-B006', 'DOC-R04 (nada é apagado), DOC-R05 (o arquivo não passa pelo Worker); decisão do Caio em 08/12/2026: conferir o Drive na hora do uso e numa rodada diária, não a cada login ou ficha aberta.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6a89d689eb5792141fbf84fe6450b59e031cf905cb2633d248d57d6f026e6dae');
