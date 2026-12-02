-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P4; anexos dos formulários)
-- GRADIP Plataforma · docs/banco · pacote P4 (02/12/2026)
-- Módulo doc (Documentos) · camada TRANSVERSAL · mudança posterior à 0059
-- Estado: PROPOSTO. Migration: migrations/0060_doc_anexos_dos_formularios.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B006 · Regras: DOC-R04, DOC-R10, DOC-R11
-- Registro: Anexos só pelos campos dos formulários (DOC-R11): o envio do pedido registra cada anexo com o nome definitivo ("Rótulo do campo - Nome completo - protocolo.ext") e a ligação ao pedido; a página pede o bilhete de cada anexo do pedido gravado (DOC.ANEXO.LIBERAR) e manda o arquivo direto ao adaptador.
-- O envio avulso (DOC.BILHETE.EMITIR) continua no catálogo para os ensaios,
-- mas sai da lista de operações do portal real.
-- =====================================================================

-- @seed bilhete do anexo de um pedido já gravado (DOC-R11).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.ANEXO.LIBERAR', 'doc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'O titular pede o bilhete de um anexo do próprio pedido, registrado no envio do formulário, dentro do prazo do anexo; uma nova chamada troca o bilhete, salvo durante uma transferência em curso (DOC-R11).', '0.1.0', 1);
UPDATE ace_operacoes SET descricao = 'O titular consulta os próprios documentos enviados pelos formulários: nome, tipo, tamanho, situação, protocolo do pedido e se a pasta dele está pronta para receber (DOC-R08, DOC-R10, DOC-R11). Nunca devolve ID do Drive.' WHERE codigo = 'DOC.DOCUMENTOS.CONSULTAR';
