-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo trp (Trancamento parcial de matrícula) · camada DOMINIO
-- Estado: PROPOSTO, INCOMPLETO de propósito. Futura migration:
-- 0021_trp_trancamento_parcial.sql
-- O formulário grava "pendente"; o que o gerenciador grava depois não é
-- conhecido (gerenciador fora do repositório, lacuna L-01). Só o estado
-- inicial é registrado. O módulo não entra em desenvolvimento antes de
-- levantar com o Serviço de Graduação os estados finais e as regras de
-- análise (RISCOS_E_LACUNAS.md).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, servico_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('TRP', 'Trancamento parcial de matrícula', 'trp', NULL, NULL, 1, 'Pedido de trancamento de matrícula em até 6 disciplinas, em ordem de preferência. O legado lê o cadastro só para preencher a página e aceita aluno não cadastrado (DP-06).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('TRP', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Recebido e aguardando a equipe (o formulário grava "pendente" em "Situação do Pedido"). Estados seguintes: lacuna L-01.', 1);

-- @tabela trp_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo trp
-- @finalidade Dados próprios do pedido de trancamento parcial (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Primeira aba de TRANCAMENTO_PARCIAL_MATRICULA, colunas pelo título: "Número de créditos-aula em que está matriculado(a)", "Após o trancamento, você ficará com menos de 12 créditos-aula?", "Você concluirá o curso neste semestre?". Justificativa vai para sol_textos_restritos; declaração "Declaro estar ciente..." para sol_solicitacoes.
-- @consumidores trp_itens, gerenciador do trancamento parcial.
-- @alteracao Só na criação (TRP.PEDIDO.ENVIAR).
-- @exclusao Não.
CREATE TABLE trp_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL DEFAULT 'TRP' CHECK (tipo_codigo = 'TRP'), -- N0 | Fixo (chave composta).
  creditos_matriculados INTEGER NOT NULL CHECK (typeof(creditos_matriculados) = 'integer' AND creditos_matriculados BETWEEN 1 AND 99), -- N2 | Créditos-aula em que está matriculado (1 a 99, TRP-R02).
  ficara_abaixo_minimo_creditos INTEGER NOT NULL CHECK (ficara_abaixo_minimo_creditos IN (0, 1)), -- N2 | Resposta à pergunta do formulário sobre ficar com menos de 12 créditos-aula (o número é texto da pergunta, não regra do banco).
  concluira_curso_no_semestre INTEGER NOT NULL CHECK (concluira_curso_no_semestre IN (0, 1)), -- N2 | "Você concluirá o curso neste semestre?".
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @tabela trp_itens
-- @dominio Matrículas e Trancamentos
-- @modulo trp
-- @finalidade Disciplinas pedidas, em ordem de preferência. O legado guarda em colunas repetidas (Disciplina 1 a 6, "CÓDIGO - Nome"); aqui é uma linha por disciplina, sem limite estrutural.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Colunas "Disciplina 1" a "Disciplina 6" de TRANCAMENTO_PARCIAL_MATRICULA.
-- @consumidores Gerenciador do trancamento parcial.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE trp_itens (
  solicitacao_id TEXT NOT NULL REFERENCES trp_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N1 | Ordem de preferência (o limite de 6, TRP-R01, fica na API).
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina da base; NULL quando o código não estava no cadastro.
  codigo_no_envio TEXT NOT NULL CHECK (length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'), -- N1 | Código como ficou no envio.
  nome_no_envio TEXT NOT NULL CHECK (length(nome_no_envio) BETWEEN 1 AND 300), -- N1 | Nome como ficou no envio.
  PRIMARY KEY (solicitacao_id, ordem)
);
CREATE UNIQUE INDEX trp_itens_codigo ON trp_itens (solicitacao_id, codigo_no_envio); -- A mesma disciplina não aparece duas vezes no pedido.
CREATE INDEX trp_itens_disciplina ON trp_itens (disciplina_id) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira.

-- @seed operações e perfis do módulo trp (só as conhecidas).
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('trp', 'LEITOR', 'Leitor do trancamento parcial', 'Consulta os pedidos de trancamento parcial.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('TRP.PEDIDO.ENVIAR', 'trp', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido dentro da janela (sazonal ou contínua), com a declaração de ciência; mais de um pedido por aluno é permitido até o fim do prazo (TRP-R03).', '0.1.0', 1),
  ('TRP.PEDIDOS.LISTAR', 'trp', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos de trancamento parcial.', '0.1.0', 1),
  ('TRP.PEDIDO.ABRIR', 'trp', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido, inclusive a justificativa.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trp', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'trp' AND exige = 'PERFIL' AND natureza = 'LEITURA';
