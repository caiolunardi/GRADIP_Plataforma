-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P3; mandato 10, achado P3-B-02)
-- GRADIP Plataforma · docs/banco · pacote P3 (17/11/2026)
-- Módulo doc (Documentos) · camada TRANSVERSAL · mudança posterior à 0044
-- Estado: PROPOSTO. Migration: migrations/0045_doc_transferencia_do_bilhete.sql
-- Natureza: EXPANSAO · Pacote: P3 · ADR: ADR-B006 · Regras: DOC-R01, INT-R06
-- Registro: Acrescenta a transferência do bilhete (doc_bilhetes.transferencia_id, transferencia_ate e tentativas) e a rotina DOC.BILHETES.ENCERRAR, para que uma falha depois da apresentação do bilhete seja retomada pelo mesmo documento, dentro do prazo, com exclusão entre apresentações simultâneas e conclusão só pela transferência ativa (achado P3-B-02 da auditoria do mandato 09).
-- O bilhete continua de uso único quanto ao efeito: um documento, um arquivo
-- no Drive. Cada apresentação abre uma transferência curta; a conclusão só
-- vale para a ativa, e a repetição depois da conclusão só confirma.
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
