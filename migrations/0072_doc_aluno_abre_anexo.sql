-- =====================================================================
-- MIGRATION 0072_doc_aluno_abre_anexo.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/72_doc_aluno_abre_anexo.sql (sha256 57ce867f4185dd7c7c4c6b39c4809449caf769722e5ca6ac316590079f2a2a70).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.DOCUMENTO.ABRIR', 'doc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'ALTA', 1, 'O titular abre, dentro do portal, um anexo que mandou num pedido: bilhete de leitura de 2 minutos, consumido uma vez pelo adaptador, que lê o arquivo no Drive; a página confere tamanho e SHA-256. O aluno continua sem acesso ao Drive (DOC-R08) e nunca recebe o ID do arquivo.', '0.1.0', 1);
UPDATE ace_operacoes SET descricao = 'O adaptador consome bilhete de leitura emitido à equipe ou ao titular do anexo, com sessão e autorização ainda válidas.' WHERE codigo = 'DOC.LEITURA.USAR';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0072_doc_aluno_abre_anexo.sql', 'doc', 'EXPANSAO', 0, 'Operação DOC.DOCUMENTO.ABRIR: o titular abre, dentro do portal, um anexo que mandou num pedido, por bilhete de leitura de uso único consumido pelo adaptador (DOC.LEITURA.USAR). Nunca devolve ID do Drive.', 'ADR-B006', 'DOC-R08 (aluno sem acesso ao Drive); decisão do Caio em 08/12/2026: o aluno vê o arquivo numa janela do portal, carregado do Drive pelo adaptador, como os comprovantes do Licita.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '8672363ae729bdd59d6be71a0fec0d9c3bdbafe201b486c90f7c129171e20dc8');
