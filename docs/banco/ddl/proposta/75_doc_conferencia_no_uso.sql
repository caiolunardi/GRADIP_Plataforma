-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · Anexos: conferência com o Drive na hora do uso
-- Módulo doc · o adaptador avisa quando o arquivo de um bilhete de leitura não está no Drive.
-- Estado: PROPOSTO. Migration: migrations/0075_doc_conferencia_no_uso.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B006 · Regras: DOC-R04 (nada é apagado), DOC-R05 (o arquivo não passa pelo Worker); decisão do Caio em 08/12/2026: conferir o Drive na hora do uso e numa rodada diária, não a cada login ou ficha aberta.
-- Registro: Operação DOC.LEITURA.AUSENTE: logo depois de consumir um bilhete de leitura, o adaptador informa que o arquivo não está no Drive (ou está na lixeira); o documento passa a INDISPONIVEL, como na conferência diária, e sai das sugestões de reutilização.
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.LEITURA.AUSENTE', 'doc', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador informa, até 5 minutos depois de usar um bilhete de leitura, que o arquivo não está no Drive ou está na lixeira; o documento fica INDISPONIVEL (nada é apagado), como na conferência diária.', '0.1.0', 1);
