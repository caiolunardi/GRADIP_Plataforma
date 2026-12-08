-- =====================================================================
-- MIGRATION 0074_busp_equipe_abre_anexo.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/74_busp_equipe_abre_anexo.sql (sha256 0b877944d8b65bf22da20102770160507717627a94fa3889d337ae73a29126bb).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('BUSP.DOCUMENTO.ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'A Graduação abre, dentro do portal, um anexo do pedido: bilhete de leitura de 2 minutos consumido uma vez pelo adaptador, que lê o arquivo no Drive; a página confere tamanho e SHA-256.', '0.1.0', 1),
  ('BUSP.FINANCEIRO.DOCUMENTO_ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'A Contabilidade abre, dentro do portal, um anexo de pedido de perda ou extravio, pelo mesmo bilhete de leitura.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('busp', 'GRADUACAO', 'BUSP.DOCUMENTO.ABRIR'), ('busp', 'LEITOR', 'BUSP.DOCUMENTO.ABRIR'), ('busp', 'CONTABILIDADE', 'BUSP.FINANCEIRO.DOCUMENTO_ABRIR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0074_busp_equipe_abre_anexo.sql', 'busp', 'EXPANSAO', 0, 'Operações BUSP.DOCUMENTO.ABRIR (Graduação e leitor) e BUSP.FINANCEIRO.DOCUMENTO_ABRIR (Contabilidade, só perda ou extravio): bilhete de leitura de uso único consumido pelo adaptador (DOC.LEITURA.USAR); a página confere o SHA-256 e mostra o arquivo numa janela.', 'ADR-B006', 'DOC-R05 (o arquivo não passa pelo Worker), DOC-R09 (a Contabilidade vê só os anexos dos pedidos que atende); relato do Caio em 08/12/2026: a prévia do Drive dentro do portal pedia login do Google.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1d341a68523c9a8a7e0b5b5ce18f1b4d9d4410da81927a81cbc18914fda07c41');
