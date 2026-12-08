-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · Anexos: o aluno vê e troca o próprio anexo no portal
-- Módulo doc · leitura do anexo que o aluno mandou num pedido, sem acesso ao Drive, e troca enquanto o pedido não foi analisado.
-- Estado: PROPOSTO. Migration: migrations/0072_doc_aluno_abre_anexo.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B006 · Regras: DOC-R08 (aluno sem acesso ao Drive); decisão do Caio em 08/12/2026: o aluno vê o arquivo numa janela do portal, carregado do Drive pelo adaptador, como os comprovantes do Licita; e troca o anexo enquanto o pedido está no estado inicial, sem apagar o antigo (DOC-R04).
-- Registro: Operação DOC.DOCUMENTO.ABRIR: o titular abre, dentro do portal, um anexo que mandou num pedido, por bilhete de leitura de uso único consumido pelo adaptador (DOC.LEITURA.USAR). Nunca devolve ID do Drive. Operação DOC.ANEXO.TROCAR: o titular manda outro arquivo no lugar de um anexo enquanto o pedido está no estado inicial; o antigo fica, marcado pelo substituto.
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.DOCUMENTO.ABRIR', 'doc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'ALTA', 1, 'O titular abre, dentro do portal, um anexo que mandou num pedido: bilhete de leitura de 2 minutos, consumido uma vez pelo adaptador, que lê o arquivo no Drive; a página confere tamanho e SHA-256. O aluno continua sem acesso ao Drive (DOC-R08) e nunca recebe o ID do arquivo.', '0.1.0', 1);
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.ANEXO.TROCAR', 'doc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'O titular manda outro arquivo no lugar de um anexo do pedido enquanto o pedido está no estado inicial (ninguém da equipe mexeu). O anexo antigo não é apagado (DOC-R04): fica no Drive e no banco, marcado pelo substituto (substitui_documento_id). A Colação usa a própria correção por versão.', '0.1.0', 1);
UPDATE ace_operacoes SET descricao = 'O adaptador consome bilhete de leitura emitido à equipe ou ao titular do anexo, com sessão e autorização ainda válidas.' WHERE codigo = 'DOC.LEITURA.USAR';
