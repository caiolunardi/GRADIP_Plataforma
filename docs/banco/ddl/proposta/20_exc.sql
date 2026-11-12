-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo exc (Exclusão de disciplinas) · camada DOMINIO
-- Estado: PROPOSTO. Futura migration: 0020_exc_exclusao_disciplinas.sql
-- Subtipo de sol_solicitacoes. O legado grava uma linha por disciplina
-- (colunas A–T por posição) com o mesmo Pedido ID; aqui o pedido é uma
-- linha e cada disciplina é um item com situação própria. O gerenciador
-- do legado está fora do repositório (L-01): estados além de pendente e
-- concluído não são conhecidos e não foram inventados.
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, servico_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('EXC', 'Exclusão de disciplinas', 'exc', NULL, NULL, 1, 'Pedido de exclusão de matrícula em uma ou mais disciplinas do semestre. No legado qualquer conta @usp.br envia, sem conferência de vínculo (DP-06).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('EXC', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Alguma disciplina do pedido ainda não foi concluída pela equipe (EXC-R05).', 1),
  ('EXC', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Todas as disciplinas do pedido foram concluídas. Depois de processado, o pedido não volta (EXC-R08).', 1);

-- @tabela exc_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo exc
-- @finalidade Dados próprios do pedido de exclusão (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba "Respostas ao formulário 1" de EXCLUSAO_DISCIPLINAS: F (ano de ingresso), H (concluirá o curso), I (ciente → declaração em sol_solicitacoes), P (observações → sol_textos_restritos), L (Pedido ID → id do pedido).
-- @consumidores exc_itens, gerenciador da exclusão (fila da equipe).
-- @alteracao Só na criação (EXC.PEDIDO.ENVIAR).
-- @exclusao Não.
CREATE TABLE exc_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (o Pedido ID do legado, quando houver).
  tipo_codigo TEXT NOT NULL DEFAULT 'EXC' CHECK (tipo_codigo = 'EXC'), -- N0 | Fixo: garante, pela chave composta, que o pedido é de exclusão.
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado (o formulário aceita de 1950 ao ano atual, EXC-R10).
  concluira_curso_no_semestre INTEGER NULL CHECK (concluira_curso_no_semestre IS NULL OR concluira_curso_no_semestre IN (0, 1)), -- N2 | "Concluirá o curso neste semestre?" (Sim/Não).
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @tabela exc_pedido_habilitacoes
-- @dominio Matrículas e Trancamentos
-- @modulo exc
-- @finalidade Curso e habilitações declarados no pedido (a coluna G do legado guarda as opções numa célula, separadas por " + ").
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Coluna G de EXCLUSAO_DISCIPLINAS.
-- @consumidores Gerenciador da exclusão.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE exc_pedido_habilitacoes (
  solicitacao_id TEXT NOT NULL REFERENCES exc_pedidos (solicitacao_id), -- N1 | Pedido.
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação declarada.
  PRIMARY KEY (solicitacao_id, habilitacao_id)
);
CREATE INDEX exc_pedido_habilitacoes_habilitacao ON exc_pedido_habilitacoes (habilitacao_id); -- Chave estrangeira.

-- @tabela exc_itens
-- @dominio Matrículas e Trancamentos
-- @modulo exc
-- @finalidade Cada disciplina pedida, com turma e situação própria. O código e o nome são os do envio (código antigo já trocado pelo atual; nome do cadastro quando o código existe, senão o digitado, EXC-R04).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Colunas J ("CÓDIGO - Nome"), K (turma) e T (Situação) de cada linha do legado; linhas com o mesmo Pedido ID formam um pedido; linhas antigas sem Pedido ID são um pedido cada.
-- @consumidores Gerenciador da exclusão, Meus pedidos, aviso de disciplina já pedida (EXC-R06).
-- @alteracao Criação no envio; conclusão por EXC.ITEM.CONCLUIR. Quando o último item é concluído, o mesmo batch passa o pedido a CONCLUIDO (EXC-R05).
-- @exclusao Não.
CREATE TABLE exc_itens (
  solicitacao_id TEXT NOT NULL REFERENCES exc_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N1 | Posição no pedido (o limite de 6 disciplinas, EXC-R02, fica na API).
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina da base; NULL quando o código não estava no cadastro.
  codigo_no_envio TEXT NOT NULL CHECK (length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'), -- N1 | Código como ficou no envio.
  nome_no_envio TEXT NOT NULL CHECK (length(nome_no_envio) BETWEEN 1 AND 300), -- N1 | Nome como ficou no envio.
  turma TEXT NULL CHECK (turma IS NULL OR length(turma) <= 20), -- N1 | Turma (texto até 20, EXC-R09).
  situacao TEXT NOT NULL CHECK (situacao IN ('PENDENTE', 'CONCLUIDA')), -- N1 | Coluna T do legado ("concluído" = resolvido).
  concluida_em TEXT NULL CHECK (concluida_em IS NULL OR concluida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Conclusão (UTC).
  concluida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem concluiu; NULL em item migrado.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  PRIMARY KEY (solicitacao_id, ordem),
  CHECK ((situacao = 'CONCLUIDA') = (concluida_em IS NOT NULL))
);
CREATE UNIQUE INDEX exc_itens_codigo ON exc_itens (solicitacao_id, codigo_no_envio); -- Disciplina repetida no mesmo pedido é recusada (EXC-R03).
CREATE INDEX exc_itens_disciplina ON exc_itens (disciplina_id, situacao) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; aviso de disciplina em pedido pendente.
CREATE INDEX exc_itens_autor ON exc_itens (concluida_por_pessoa_id) WHERE concluida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed operações e perfis do módulo exc. O gerenciador do legado está
-- fora do repositório: perfis e operações da equipe são propostos.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('exc', 'LEITOR', 'Leitor da exclusão de disciplinas', 'Consulta os pedidos de exclusão.', 1),
  ('exc', 'ADMINISTRADOR', 'Equipe da exclusão de disciplinas', 'Conclui disciplinas e acrescenta notas.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('EXC.PEDIDO.ENVIAR', 'exc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido do aluno dentro da janela, com 1 a 6 disciplinas, idempotente pela chave de envio.', '0.1.0', 1),
  ('EXC.PEDIDOS.LISTAR', 'exc', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos de exclusão, em ordem de chegada.', '0.1.0', 1),
  ('EXC.PEDIDO.ABRIR', 'exc', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido, inclusive as observações do aluno.', '0.1.0', 1),
  ('EXC.ITEM.CONCLUIR', 'exc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Conclui uma disciplina do pedido; o último item conclui o pedido.', '0.1.0', 1),
  ('EXC.NOTA.ACRESCENTAR', 'exc', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota da equipe ao pedido.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'exc', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'exc' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'exc', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'exc' AND exige = 'PERFIL' AND natureza = 'LEITURA';
