-- =====================================================================
-- MIGRATION 0044_doc_bilhetes_de_envio.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/44_doc.sql (sha256 0fe7a22704f86f82e511160e20240b9309265215cd65acd56b090210cb73e7b0).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela doc_bilhetes
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Bilhete de uso único que autoriza o adaptador a receber da página um arquivo já registrado em doc_documentos (opção (c) da DP-08). O bilhete vai só à página, uma vez; o banco guarda o SHA-256 dele.
-- @classe N4
-- @retencao Técnica: o bilhete usado ou vencido não autoriza mais nada; prazo de guarda A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Novo (pacote P3, ensaio da DP-08). No legado, o arquivo vai do formulário ao Drive pelo próprio Apps Script.
-- @consumidores Adaptador (uso e conclusão), reconciliação (documento parado em AGUARDANDO_TRANSFERENCIA).
-- @alteracao Inserção por DOC.BILHETE.EMITIR; usado_em por DOC.BILHETE.USAR; concluido_em por DOC.BILHETE.CONCLUIR.
-- @exclusao Não.
CREATE TABLE doc_bilhetes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  documento_id TEXT NOT NULL UNIQUE REFERENCES doc_documentos (id), -- N1 | Documento que o bilhete deixa enviar; um bilhete por documento.
  token_hash TEXT NOT NULL UNIQUE CHECK (length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*'), -- N4 | SHA-256 do bilhete. O bilhete nunca é gravado.
  emitido_em TEXT NOT NULL CHECK (emitido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Emissão (UTC), pelo relógio do banco.
  expira_em TEXT NOT NULL CHECK (expira_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim da validade (UTC), exclusivo.
  usado_em TEXT NULL CHECK (usado_em IS NULL OR usado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Uso pelo adaptador (UTC); usado, não vale de novo.
  concluido_em TEXT NULL CHECK (concluido_em IS NULL OR concluido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Devolução do resultado pelo adaptador (UTC).
  CHECK (emitido_em < expira_em),
  CHECK (concluido_em IS NULL OR usado_em IS NOT NULL)
);

-- @seed operações do bilhete.
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.BILHETE.EMITIR', 'doc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Registra o documento que o titular vai enviar direto ao adaptador (tipo, nome, formato, tamanho e SHA-256 calculados na página) e emite o bilhete de uso único (ensaio da opção (c) da DP-08).', '0.1.0', 1),
  ('DOC.BILHETE.USAR', 'doc', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador apresenta o bilhete que recebeu com o arquivo; vale uma vez, dentro do prazo, e devolve o que o adaptador deve conferir.', '0.1.0', 1),
  ('DOC.BILHETE.CONCLUIR', 'doc', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador devolve o ID do arquivo gravado no Drive e o SHA-256 que calculou; o documento fica NO_DRIVE se o SHA-256 for o declarado, senão FALHA_TRANSFERENCIA.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0044_doc_bilhetes_de_envio.sql', 'doc', 'CRIACAO', 0, 'Cria doc_bilhetes, o bilhete de uso único do ensaio da opção (c) da DP-08 (arquivo enviado pela página direto ao adaptador, sem passar pela Cloudflare), e as operações DOC.BILHETE.EMITIR, DOC.BILHETE.USAR e DOC.BILHETE.CONCLUIR. Adotar a opção (c) continua sendo a DP-08.', 'ADR-B006', 'DOC-R01, INT-R06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'e894c65781556301320dbdd2838827b56a6f08d2cb0135681eba55aa26c7570b');
