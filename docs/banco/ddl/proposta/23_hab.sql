-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo hab (Abertura de habilitações) · camada DOMINIO
-- Estado: PROPOSTO. Futura migration: 0023_hab_abertura_habilitacoes.sql
-- Subtipo de sol_solicitacoes. Nenhum documento normativo do processo
-- foi fornecido: as regras são comportamento implementado (CI) ou
-- proposta, como registra o próprio legado. A coluna J, que o aluno e a
-- equipe dividem, vira texto do aluno (sol_textos_restritos) e notas da
-- equipe (sol_notas).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('HAB', 'Abertura de habilitação', 'hab', NULL, 1, 'Pedido de abertura de habilitação (Bacharelado em Psicologia, Licenciatura em Psicologia).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('HAB', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Recebido e não concluído. No legado, qualquer situação que não contém "conclu" é pendente para o gerenciador (HAB-R01).', 1),
  ('HAB', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Concluído pela equipe. Reabrir e concluir de novo: o que se mostra como data de conclusão é a decisão DP-15; o histórico guarda todas.', 1);

-- @tabela hab_habilitacoes_ofertadas
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Habilitações que o aluno pode pedir e a ordem em que aparecem (Bacharelado antes de Licenciatura, HAB-R04). Hoje as opções estão escritas no formulário.
-- @classe N0
-- @retencao Permanente.
-- @origem Formulário 2.0 (opções da pergunta "Deseja solicitar a abertura de qual programa?").
-- @consumidores Formulário, hab_pedido_habilitacoes, relatórios.
-- @alteracao HAB.OFERTA.SALVAR.
-- @exclusao Nunca; opção retirada fica com ativa = 0.
CREATE TABLE hab_habilitacoes_ofertadas (
  habilitacao_id TEXT NOT NULL PRIMARY KEY REFERENCES ins_habilitacoes (id), -- N0 | Habilitação oferecida.
  ordem INTEGER NOT NULL UNIQUE CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Ordem de exibição e de gravação.
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)) -- N0 | 0 = não aparece mais no formulário.
);

-- @tabela hab_pedidos
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Dados próprios do pedido de abertura de habilitação (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba "Respostas ao formulário 2" de ABERTURA_HABILITACOES: F ("E-mail USP", destino do aviso), G ("Ano de ingresso"), H ("Realizou trancamento total de matrícula em algum semestre?"). L (Registro ID) vira o id do pedido; M (Versão) a versão; K (Situação) o estado; O (Data de Conclusão) encerrado_em; N (E-mail Enviado) sol_notificacoes. Aba "2021 - 2022" entra só para leitura (HAB-R08, títulos reais não vistos: L-03).
-- @consumidores Gerenciador de Abertura de Habilitações, relatórios.
-- @alteracao Só na criação (HAB.PEDIDO.ENVIAR).
-- @exclusao Não.
CREATE TABLE hab_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (Registro ID do legado).
  tipo_codigo TEXT NOT NULL DEFAULT 'HAB' CHECK (tipo_codigo = 'HAB'), -- N0 | Fixo (chave composta).
  email_aviso TEXT NULL CHECK (email_aviso IS NULL OR (length(email_aviso) BETWEEN 6 AND 254 AND email_aviso = lower(email_aviso))), -- N2 | Coluna F ("E-mail USP"), destino do aviso no legado; o formulário 2.0 grava nela o e-mail do login. Preenchido só em pedido migrado: no pedido novo, o aviso vai ao e-mail do pedido (sol_solicitacoes.email_envio).
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado.
  realizou_trancamento_total INTEGER NULL CHECK (realizou_trancamento_total IS NULL OR realizou_trancamento_total IN (0, 1)), -- N2 | Resposta Sim/Não.
  origem_aba TEXT NOT NULL DEFAULT 'ATUAL' CHECK (origem_aba IN ('ATUAL', 'HISTORICO_2021_2022')), -- N1 | HISTORICO_2021_2022 = pedido migrado da aba histórica, só leitura.
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @tabela hab_pedido_habilitacoes
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Habilitações pedidas (a coluna I do legado guarda as duas na mesma célula, separadas por ", ").
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Coluna I de ABERTURA_HABILITACOES.
-- @consumidores Gerenciador, relatórios (contagem por habilitação), conferência de pedido repetido do mesmo programa (HAB-R03).
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE hab_pedido_habilitacoes (
  solicitacao_id TEXT NOT NULL REFERENCES hab_pedidos (solicitacao_id), -- N1 | Pedido.
  habilitacao_id TEXT NOT NULL REFERENCES hab_habilitacoes_ofertadas (habilitacao_id), -- N0 | Habilitação pedida.
  PRIMARY KEY (solicitacao_id, habilitacao_id)
);
CREATE INDEX hab_pedido_habilitacoes_habilitacao ON hab_pedido_habilitacoes (habilitacao_id); -- Chave estrangeira; relatório por habilitação.

-- @seed operações e perfis do módulo hab (aba GERENCIADOR_HABILITACOES
-- de PERMISSOES_DE_ACESSO no legado: LEITOR e ADMINISTRADOR).
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('hab', 'LEITOR', 'Leitor da abertura de habilitações', 'Consulta pedidos, histórico e relatórios.', 1),
  ('hab', 'ADMINISTRADOR', 'Equipe da abertura de habilitações', 'Conclui, reabre, acrescenta notas e avisa o aluno.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('HAB.PEDIDO.ENVIAR', 'hab', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido; confirmação só se já houver pedido pendente do mesmo programa (HAB-R03).', '0.1.0', 1),
  ('HAB.PEDIDOS.LISTAR', 'hab', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Listas de pendentes e concluídos (PENDENTES.LISTAR e CONCLUIDOS.LISTAR do legado).', '0.1.0', 1),
  ('HAB.PEDIDO.ABRIR', 'hab', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido (PEDIDO.ABRIR do legado).', '0.1.0', 1),
  ('HAB.HISTORICO.BUSCAR', 'hab', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Busca no histórico, inclusive na aba 2021–2022.', '0.1.0', 1),
  ('HAB.RELATORIO.GERAR', 'hab', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Relatório com contagem por habilitação (cada habilitação pedida conta, por isso a soma pode passar do total).', '0.1.0', 1),
  ('HAB.PEDIDO.CONCLUIR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Conclui o pedido conferindo a versão.', '0.1.0', 1),
  ('HAB.PEDIDO.REABRIR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Reabre o pedido concluído.', '0.1.0', 1),
  ('HAB.NOTA.ACRESCENTAR', 'hab', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota da equipe (no legado, edição da coluna J).', '0.1.0', 1),
  ('HAB.ALUNO.AVISAR', 'hab', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria o aviso por e-mail; independe de concluir; aviso já enviado exige confirmação (HAB-R06).', '0.1.0', 1),
  ('HAB.OFERTA.SALVAR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Altera as habilitações oferecidas no formulário e a ordem.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'hab', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'hab' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'hab', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'hab' AND exige = 'PERFIL' AND natureza = 'LEITURA';
