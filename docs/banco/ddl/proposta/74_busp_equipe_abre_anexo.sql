-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · BUSP: a equipe abre o anexo dentro do portal
-- Módulo busp · leitura do anexo por bilhete, no lugar da prévia do Drive num iframe.
-- Estado: PROPOSTO. Migration: migrations/0074_busp_equipe_abre_anexo.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B006 · Regras: DOC-R05 (o arquivo não passa pelo Worker), DOC-R09 (a Contabilidade vê só os anexos dos pedidos que atende); relato do Caio em 08/12/2026: a prévia do Drive dentro do portal pedia login do Google.
-- Registro: Operações BUSP.DOCUMENTO.ABRIR (Graduação e leitor) e BUSP.FINANCEIRO.DOCUMENTO_ABRIR (Contabilidade, só perda ou extravio): bilhete de leitura de uso único consumido pelo adaptador (DOC.LEITURA.USAR); a página confere o SHA-256 e mostra o arquivo numa janela.
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('BUSP.DOCUMENTO.ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'A Graduação abre, dentro do portal, um anexo do pedido: bilhete de leitura de 2 minutos consumido uma vez pelo adaptador, que lê o arquivo no Drive; a página confere tamanho e SHA-256.', '0.1.0', 1),
  ('BUSP.FINANCEIRO.DOCUMENTO_ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'A Contabilidade abre, dentro do portal, um anexo de pedido de perda ou extravio, pelo mesmo bilhete de leitura.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('busp', 'GRADUACAO', 'BUSP.DOCUMENTO.ABRIR'), ('busp', 'LEITOR', 'BUSP.DOCUMENTO.ABRIR'), ('busp', 'CONTABILIDADE', 'BUSP.FINANCEIRO.DOCUMENTO_ABRIR');
