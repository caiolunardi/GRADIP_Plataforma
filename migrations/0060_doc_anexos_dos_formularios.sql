-- =====================================================================
-- MIGRATION 0060_doc_anexos_dos_formularios.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/60_doc.sql (sha256 002f5a14a175c7236bf073f5f4f5c2e106c84bd1e0db18a25845e0fd271620b2).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @seed bilhete do anexo de um pedido já gravado (DOC-R11).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.ANEXO.LIBERAR', 'doc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'O titular pede o bilhete de um anexo do próprio pedido, registrado no envio do formulário, dentro do prazo do anexo; uma nova chamada troca o bilhete, salvo durante uma transferência em curso (DOC-R11).', '0.1.0', 1);
UPDATE ace_operacoes SET descricao = 'O titular consulta os próprios documentos enviados pelos formulários: nome, tipo, tamanho, situação, protocolo do pedido e se a pasta dele está pronta para receber (DOC-R08, DOC-R10, DOC-R11). Nunca devolve ID do Drive.' WHERE codigo = 'DOC.DOCUMENTOS.CONSULTAR';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0060_doc_anexos_dos_formularios.sql', 'doc', 'EXPANSAO', 0, 'Anexos só pelos campos dos formulários (DOC-R11): o envio do pedido registra cada anexo com o nome definitivo ("Rótulo do campo - Nome completo - protocolo.ext") e a ligação ao pedido; a página pede o bilhete de cada anexo do pedido gravado (DOC.ANEXO.LIBERAR) e manda o arquivo direto ao adaptador.', 'ADR-B006', 'DOC-R04, DOC-R10, DOC-R11', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'df18759106ddde0e411da789f029460b31faca4d2ef866975c21286c231d1800');
