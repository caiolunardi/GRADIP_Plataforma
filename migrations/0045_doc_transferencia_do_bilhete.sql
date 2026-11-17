-- =====================================================================
-- MIGRATION 0045_doc_transferencia_do_bilhete.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/45_doc.sql (sha256 71f7660556bbc293726750df17e566949adc0870aa361e916fd1478e54058d06).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- Transferência aberta pela última apresentação do bilhete. Uma resposta de
-- conclusão de transferência vencida ou substituída não encontra o id.
ALTER TABLE doc_bilhetes ADD COLUMN transferencia_id TEXT NULL CHECK (transferencia_id IS NULL OR (length(transferencia_id) = 36 AND transferencia_id NOT GLOB '*[^0-9a-f-]*' AND substr(transferencia_id, 9, 1) || substr(transferencia_id, 14, 1) || substr(transferencia_id, 19, 1) || substr(transferencia_id, 24, 1) = '----' AND length(replace(transferencia_id, '-', '')) = 32)); -- N1 | Identificador (UUID) da transferência aberta pela última apresentação; NULL antes da primeira.
ALTER TABLE doc_bilhetes ADD COLUMN transferencia_ate TEXT NULL CHECK (transferencia_ate IS NULL OR transferencia_ate GLOB '????-??-??T??:??:??.???Z'); -- N1 | Fim (UTC, exclusivo) da transferência aberta; enquanto vale, outra apresentação é recusada.
ALTER TABLE doc_bilhetes ADD COLUMN tentativas INTEGER NOT NULL DEFAULT 0 CHECK (tentativas >= 0); -- N1 | Apresentações que abriram transferência; o Worker recusa depois do limite.
CREATE UNIQUE INDEX doc_bilhetes_transferencia ON doc_bilhetes (transferencia_id) WHERE transferencia_id IS NOT NULL; -- Uma transferência por bilhete; a conclusão acha o bilhete por ela.

-- @seed descrições das operações do bilhete, com a retomada.
UPDATE ace_operacoes SET descricao = 'O adaptador apresenta o bilhete que recebeu com o arquivo; dentro do prazo e do limite de tentativas, abre uma transferência curta e exclusiva para o mesmo documento e devolve o que o adaptador deve conferir; depois da conclusão, só confirma.' WHERE codigo = 'DOC.BILHETE.USAR';
UPDATE ace_operacoes SET descricao = 'O adaptador devolve, pela transferência ativa, o ID do arquivo gravado no Drive e o SHA-256 do que está gravado; o documento fica NO_DRIVE se o SHA-256 for o declarado, senão FALHA_TRANSFERENCIA. A repetição com a mesma transferência e o mesmo resultado só confirma.' WHERE codigo = 'DOC.BILHETE.CONCLUIR';

-- @seed rotina que dá destino às transferências que não podem mais ser
-- retomadas (bilhete vencido sem conclusão).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.BILHETES.ENCERRAR', 'doc', 'MANUTENCAO', 'SISTEMA', 'BAIXA', 0, 'Rotina diária que marca FALHA_TRANSFERENCIA, com a trilha, o documento cujo bilhete venceu sem conclusão; nada é apagado, e a reconciliação lista o caso para a equipe.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0045_doc_transferencia_do_bilhete.sql', 'doc', 'EXPANSAO', 0, 'Acrescenta a transferência do bilhete (doc_bilhetes.transferencia_id, transferencia_ate e tentativas) e a rotina DOC.BILHETES.ENCERRAR, para que uma falha depois da apresentação do bilhete seja retomada pelo mesmo documento, dentro do prazo, com exclusão entre apresentações simultâneas e conclusão só pela transferência ativa (achado P3-B-02 da auditoria do mandato 09).', 'ADR-B006', 'DOC-R01, INT-R06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'd34563670f5d2cf2570df7fd9281f26e49322c5fe1257371bc827bb4dcb0d12b');
