-- =====================================================================
-- SIMULAÇÃO — TESTE DE EXTENSIBILIDADE, CENÁRIO 3 (mudança destrutiva)
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- NÃO EXECUTAR EM NENHUM BANCO. Ilustra a CONTRAÇÃO de uma tabela que
-- outras referenciam (gh_grupos, referenciada por gh_linhas e
-- gh_escopos_edicao): retirar a coluna departamento_id, supondo que o
-- código já deixou de lê-la e gravá-la numa versão anterior (expandir e
-- contrair, MIGRACOES.md, seção 5).
-- Procedimento (MIGRACOES.md, seção 6): adiar a conferência das chaves
-- estrangeiras, copiar as linhas para uma tabela auxiliar, apagar a
-- tabela, recriá-la com o MESMO nome, reinserir as linhas e recriar os
-- índices. A receita comum (criar tabela nova, copiar, apagar a antiga e
-- renomear a nova) FALHA no fim da transação quando as chaves
-- estrangeiras estão ligadas, mesmo adiadas: conferido no SQLite 3.53
-- local. No D1 não se desliga a conferência de chaves estrangeiras; o
-- comportamento deste procedimento no D1 é o portão G-D1-02 do P1.
-- BEGIN e COMMIT só valem para o ensaio local: no D1 a transação é a da
-- própria migration (também a confirmar no G-D1-02).
-- Futura migration, se fosse real: 0042_gh_grupos_sem_departamento.sql
-- (CONTRACAO, irreversível sem cópia: reversivel = 0).
-- =====================================================================

BEGIN;
PRAGMA defer_foreign_keys = ON;

CREATE TABLE gh_grupos_copia AS SELECT codigo, nome_aba, prefixo_codigo, padrao, ordem, ativo FROM gh_grupos;
DROP TABLE gh_grupos;
CREATE TABLE gh_grupos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 20 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do grupo.
  nome_aba TEXT NOT NULL UNIQUE CHECK (length(nome_aba) BETWEEN 2 AND 60), -- N0 | Nome exibido.
  prefixo_codigo TEXT NULL UNIQUE CHECK (prefixo_codigo IS NULL OR (length(prefixo_codigo) = 3 AND prefixo_codigo NOT GLOB '*[^A-Z0-9]*')), -- N0 | Prefixo que leva ao grupo.
  padrao INTEGER NOT NULL DEFAULT 0 CHECK (padrao IN (0, 1)), -- N0 | Grupo padrão.
  ordem INTEGER NOT NULL UNIQUE CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Ordem.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | Ativo.
  CHECK ((padrao = 1) = (prefixo_codigo IS NULL))
);
INSERT INTO gh_grupos (codigo, nome_aba, prefixo_codigo, padrao, ordem, ativo)
  SELECT codigo, nome_aba, prefixo_codigo, padrao, ordem, ativo FROM gh_grupos_copia;
DROP TABLE gh_grupos_copia;
CREATE UNIQUE INDEX gh_grupos_padrao ON gh_grupos (padrao) WHERE padrao = 1; -- Recriado: índices somem com a tabela.

INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES
  ('0042_gh_grupos_sem_departamento.sql', 'gh', 'CONTRACAO', 0, 'Simulação: reconstrói gh_grupos sem departamento_id pelo procedimento de cópia auxiliar e reinserção.', NULL, NULL, '2026-11-12T00:00:00.000Z', '0000000000000000000000000000000000000000000000000000000000000000');

COMMIT;
