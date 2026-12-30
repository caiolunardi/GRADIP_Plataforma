-- =====================================================================
-- MIGRATION 0077_ace_areas_permissao.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/77_ace_areas_permissao.sql (sha256 17361e6d2835f8a08f7ec14864f96aaa16263929676b97617c1bc7e3bd3b09e3).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ace_areas_permissao
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Áreas que agrupam as permissões na ficha de Pessoas (por exemplo, Atendimento aos alunos). Só apresentação: não concedem nem retiram acesso.
-- @classe N0
-- @retencao Permanente; a área excluída fica marcada (excluida_em) e sai da tela.
-- @origem Administração mestre, a partir de quatro áreas iniciais semeadas nesta migration.
-- @consumidores Ficha de Pessoas (permissões ao cadastrar) e tela Gerenciar áreas.
-- @alteracao ACE.AREA.SALVAR, ACE.AREA.EXCLUIR e ACE.AREAS.ORDENAR.
-- @exclusao Não; ACE.AREA.EXCLUIR marca excluida_em e devolve as permissões da área para "Sem área".
CREATE TABLE ace_areas_permissao (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80 AND nome = trim(nome)), -- N0 | Nome exibido como título do grupo.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 0), -- N0 | Posição da área na ficha.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da criação (UTC).
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da última alteração (UTC).
  excluida_em TEXT NULL CHECK (excluida_em IS NULL OR excluida_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da exclusão; NULL = área em uso.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1) -- N0 | Concorrência otimista.
);
CREATE UNIQUE INDEX ace_areas_permissao_nome ON ace_areas_permissao (lower(nome)) WHERE excluida_em IS NULL; -- Duas áreas em uso não têm o mesmo nome.

-- @tabela ace_areas_permissao_menus
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Em que área cada menu do portal aparece na ficha. Menu sem linha ou com area_id NULL aparece em "Sem área".
-- @classe N0
-- @retencao Permanente; a linha muda de área, não é apagada.
-- @origem Administração mestre, a partir da distribuição inicial semeada nesta migration.
-- @consumidores Ficha de Pessoas e tela Gerenciar áreas.
-- @alteracao ACE.AREA.SALVAR (move menus para a área ou os devolve para "Sem área") e ACE.AREA.EXCLUIR.
-- @exclusao Não.
CREATE TABLE ace_areas_permissao_menus (
  menu_id TEXT NOT NULL PRIMARY KEY CHECK (length(menu_id) BETWEEN 2 AND 60 AND menu_id NOT GLOB '*[^a-z0-9-]*'), -- N0 | Identificador do menu do portal (catálogo shared/portal-acessos.mjs).
  area_id TEXT NULL REFERENCES ace_areas_permissao (id), -- N0 | Área do menu; NULL = "Sem área".
  ordem INTEGER NOT NULL DEFAULT 0 CHECK (typeof(ordem) = 'integer' AND ordem >= 0), -- N0 | Posição do menu dentro da área.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z') -- N0 | Instante da última mudança (UTC).
);
CREATE INDEX ace_areas_permissao_menus_area ON ace_areas_permissao_menus (area_id) WHERE area_id IS NOT NULL; -- Chave estrangeira; menus de uma área.

INSERT INTO ace_areas_permissao (id, nome, ordem, criada_em, atualizada_em) VALUES
  ('a7ea0001-0000-4000-8000-000000000001', 'Atendimento aos alunos', 0, '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z'),
  ('a7ea0001-0000-4000-8000-000000000002', 'Currículo e grade', 1, '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z'),
  ('a7ea0001-0000-4000-8000-000000000003', 'Financeiro', 2, '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z'),
  ('a7ea0001-0000-4000-8000-000000000004', 'Administração', 3, '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z');
INSERT INTO ace_areas_permissao_menus (menu_id, area_id, ordem, atualizada_em) VALUES
  ('gerenciador-trancamento', 'a7ea0001-0000-4000-8000-000000000001', 0, '2026-12-09T00:00:00.000Z'),
  ('gerenciador-trancamento-parcial', 'a7ea0001-0000-4000-8000-000000000001', 1, '2026-12-09T00:00:00.000Z'),
  ('gerenciador-exclusao', 'a7ea0001-0000-4000-8000-000000000001', 2, '2026-12-09T00:00:00.000Z'),
  ('gerenciador-busp', 'a7ea0001-0000-4000-8000-000000000001', 3, '2026-12-09T00:00:00.000Z'),
  ('gerenciador-intercambio', 'a7ea0001-0000-4000-8000-000000000001', 4, '2026-12-09T00:00:00.000Z'),
  ('gerenciador-habilitacoes', 'a7ea0001-0000-4000-8000-000000000001', 5, '2026-12-09T00:00:00.000Z'),
  ('diplomas', 'a7ea0001-0000-4000-8000-000000000001', 6, '2026-12-09T00:00:00.000Z'),
  ('aproveitamento', 'a7ea0001-0000-4000-8000-000000000001', 7, '2026-12-09T00:00:00.000Z'),
  ('disciplinas', 'a7ea0001-0000-4000-8000-000000000002', 0, '2026-12-09T00:00:00.000Z'),
  ('regras-curriculares', 'a7ea0001-0000-4000-8000-000000000002', 1, '2026-12-09T00:00:00.000Z'),
  ('estrutura', 'a7ea0001-0000-4000-8000-000000000002', 2, '2026-12-09T00:00:00.000Z'),
  ('grade', 'a7ea0001-0000-4000-8000-000000000002', 3, '2026-12-09T00:00:00.000Z'),
  ('fluxo-grade', 'a7ea0001-0000-4000-8000-000000000002', 4, '2026-12-09T00:00:00.000Z'),
  ('fluxo-grade-docente', 'a7ea0001-0000-4000-8000-000000000002', 5, '2026-12-09T00:00:00.000Z'),
  ('fluxo-grade-revisao', 'a7ea0001-0000-4000-8000-000000000002', 6, '2026-12-09T00:00:00.000Z'),
  ('fluxo-grade-consolidacao', 'a7ea0001-0000-4000-8000-000000000002', 7, '2026-12-09T00:00:00.000Z'),
  ('painel-financeiro', 'a7ea0001-0000-4000-8000-000000000003', 0, '2026-12-09T00:00:00.000Z'),
  ('financeiro', 'a7ea0001-0000-4000-8000-000000000003', 1, '2026-12-09T00:00:00.000Z'),
  ('pessoas', 'a7ea0001-0000-4000-8000-000000000004', 0, '2026-12-09T00:00:00.000Z'),
  ('setores', 'a7ea0001-0000-4000-8000-000000000004', 1, '2026-12-09T00:00:00.000Z'),
  ('formularios', 'a7ea0001-0000-4000-8000-000000000004', 2, '2026-12-09T00:00:00.000Z');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('ACE.AREAS.CONSULTAR', 'ace', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista as áreas de permissão e os menus de cada uma; somente mestre.', '0.3.0', 1),
  ('ACE.AREA.SALVAR', 'ace', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Cria ou edita uma área de permissão (nome e menus); menu marcado sai da área anterior. Não muda acesso; somente mestre.', '0.3.0', 1),
  ('ACE.AREA.EXCLUIR', 'ace', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Exclui uma área de permissão; os menus dela vão para "Sem área". Não muda acesso; somente mestre.', '0.3.0', 1),
  ('ACE.AREAS.ORDENAR', 'ace', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Muda a ordem das áreas de permissão na ficha; somente mestre.', '0.3.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('ace', 'ADMINISTRADOR', 'ACE.AREAS.CONSULTAR'), ('ace', 'ADMINISTRADOR', 'ACE.AREA.SALVAR'), ('ace', 'ADMINISTRADOR', 'ACE.AREA.EXCLUIR'), ('ace', 'ADMINISTRADOR', 'ACE.AREAS.ORDENAR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0077_ace_areas_permissao.sql', 'ace', 'EXPANSAO', 0, 'Cria as áreas de permissão e a posição de cada menu do portal numa área, com quatro áreas iniciais; cria ACE.AREAS.CONSULTAR, ACE.AREA.SALVAR, ACE.AREA.EXCLUIR e ACE.AREAS.ORDENAR, só da administração mestre. As áreas só organizam a tela: não concedem nem retiram acesso.', 'ADR-B007', 'Pedido do Caio em 09/12/2026: agrupar as permissões da ficha em áreas que o administrador cria, edita e exclui, com as permissões dentro.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '131f4ab8547d50c68cd981039da38417d4300b409db672b05eecf1506f50ccfc');
