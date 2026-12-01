-- =====================================================================
-- MIGRATION 0052_hab_abertura_habilitacoes.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/23_hab.sql (sha256 e013abe91e727eca3124680dd5c6d9eb827b44d90c7f6a5a71100b15a83f3f94).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('HAB', 'Abertura de habilitação', 'hab', NULL, 1, 'Pedido de abertura de habilitação (Bacharelado em Psicologia e/ou Licenciatura em Psicologia). Pedido pendente do mesmo programa exige confirmação explícita (HAB-R03).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('HAB', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Recebido e aguardando a equipe. Único critério de pendência, no painel e no gerenciador (HAB-R11).', 1),
  ('HAB', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Concluído pela equipe; a data é a do registro da conclusão. Reabrir é exceção para corrigir engano e vale a nova conclusão; o histórico guarda todas (HAB-R05).', 1),
  ('HAB', 'INDEFERIDO', 'Indeferido', 'Indeferido', 'ENCERRADA', 0, 0, 3, 'Indeferido pela equipe; o motivo vai ao aluno por e-mail na mesma transação (HAB-R10). Pode ser reaberto.', 1);

-- @tabela hab_programas
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Programas que o aluno pode pedir e a ordem em que aparecem (Bacharelado antes de Licenciatura, HAB-R04). habilitacao_id liga ao cadastro institucional quando ele existir.
-- @classe N0
-- @retencao Permanente.
-- @origem Formulário 2.0 (opções da pergunta "Deseja solicitar a abertura de qual programa?"); códigos 100 e 200 do Júpiter nos links das grades.
-- @consumidores Formulário, hab_pedido_programas, gerenciador, relatórios.
-- @alteracao Migration de dados de referência.
-- @exclusao Nunca; programa retirado fica com ativo = 0.
CREATE TABLE hab_programas (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 30 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código estável (BACHARELADO, LICENCIATURA).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 200), -- N0 | Nome exibido e usado no e-mail (texto do legado).
  ordem INTEGER NOT NULL UNIQUE CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Ordem de exibição e de gravação.
  habilitacao_id TEXT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação do cadastro institucional, quando cadastrada.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aparece mais no formulário.
);
CREATE INDEX hab_programas_habilitacao ON hab_programas (habilitacao_id); -- Chave estrangeira.

INSERT INTO hab_programas (codigo, nome, ordem, ativo) VALUES
  ('BACHARELADO', 'Bacharelado em Psicologia', 1, 1),
  ('LICENCIATURA', 'Licenciatura em Psicologia', 2, 1);

-- @tabela hab_pedidos
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Dados próprios do pedido de abertura de habilitação (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba "Respostas ao formulário 2" de ABERTURA_HABILITACOES: G ("Ano de ingresso"), H ("Realizou trancamento total de matrícula em algum semestre?"). Nome, Nº USP e F ("E-mail USP") vão para sol_solicitacoes; J para sol_textos_restritos; K (Situação) para o estado; Data de Conclusão para encerrado_em. Aba "2021 - 2022" entra só para leitura (HAB-R08).
-- @consumidores Gerenciador de Abertura de Habilitações, relatórios, Meus pedidos.
-- @alteracao Só na criação (HAB.PEDIDO.ENVIAR ou importação do histórico).
-- @exclusao Não.
CREATE TABLE hab_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (Registro ID do legado, quando houver).
  tipo_codigo TEXT NOT NULL DEFAULT 'HAB' CHECK (tipo_codigo = 'HAB'), -- N0 | Fixo (chave composta).
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado (o formulário aceita de 2000 ao ano atual).
  realizou_trancamento_total INTEGER NULL CHECK (realizou_trancamento_total IS NULL OR realizou_trancamento_total IN (0, 1)), -- N2 | Resposta Sim/Não; NULL só em linha migrada sem o valor.
  declarou_ciencia INTEGER NOT NULL DEFAULT 0 CHECK (declarou_ciencia IN (0, 1)), -- N1 | 1 = declarou ter lido as normas e prazos (sempre 1 no portal; o legado não guardava em todas as linhas).
  ciente_pedido_pendente INTEGER NOT NULL DEFAULT 0 CHECK (ciente_pedido_pendente IN (0, 1)), -- N1 | 1 = havia pedido pendente do mesmo programa e o aluno confirmou o novo envio (HAB-R03).
  origem_planilha TEXT NULL CHECK (origem_planilha IS NULL OR origem_planilha IN ('ATUAL', 'HISTORICO_2021_2022')), -- N1 | Aba de origem do pedido importado; NULL no pedido do portal. HISTORICO_2021_2022 é só leitura (HAB-R08).
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK (ensaio IN (0, 1)), -- N1 | Requerimento de apresentação, sem ato acadêmico.
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @tabela hab_pedido_programas
-- @dominio Habilitações
-- @modulo hab
-- @finalidade Programas pedidos (a coluna I do legado guarda os dois na mesma célula, separados por ", ").
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Coluna I de ABERTURA_HABILITACOES.
-- @consumidores Gerenciador, relatórios (contagem por programa, que pode passar do total de pedidos), conferência de pedido pendente do mesmo programa (HAB-R03).
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE hab_pedido_programas (
  solicitacao_id TEXT NOT NULL REFERENCES hab_pedidos (solicitacao_id), -- N1 | Pedido.
  programa_codigo TEXT NOT NULL REFERENCES hab_programas (codigo), -- N0 | Programa pedido.
  PRIMARY KEY (solicitacao_id, programa_codigo)
);
CREATE INDEX hab_pedido_programas_programa ON hab_pedido_programas (programa_codigo); -- Chave estrangeira; relatório por programa.

-- @seed serviço contínuo do módulo. O envio continua em ensaio (só a
-- identidade mestre) até HAB_LIBERADO=1 na configuração do Worker.
INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, ativo, criado_em) VALUES
  ('HAB', 'Abertura de habilitação', 'CONTINUO', 'hab', 1, '2026-12-01T00:00:00.000Z');

-- @seed operações e perfis do módulo hab (aba GERENCIADOR_HABILITACOES
-- de PERMISSOES_DE_ACESSO no legado: LEITOR e ADMINISTRADOR).
-- O ADMINISTRADOR genérico de hab já nasce na 0048 (perfil sem
-- operações); aqui só se cria se faltar, e ele recebe as operações.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('hab', 'LEITOR', 'Leitor da abertura de habilitações', 'Consulta pedidos, histórico e relatórios.', 1);
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'hab', 'ADMINISTRADOR', 'Equipe da abertura de habilitações', 'Conclui, reabre, indefere, acrescenta notas e avisa o aluno.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'hab' AND codigo = 'ADMINISTRADOR');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('HAB.FORMULARIO.CONSULTAR', 'hab', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Consulta a disponibilidade, os próprios dados, os programas com pedido pendente e os vinte pedidos mais recentes da pessoa no portal do aluno.', '0.1.0', 1),
  ('HAB.PEDIDO.ENVIAR', 'hab', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido; havendo pedido pendente do mesmo programa, exige a confirmação explícita, conferida na mesma transação (HAB-R03).', '0.1.0', 1),
  ('HAB.PEDIDOS.LISTAR', 'hab', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos pendentes, concluídos e indeferidos, com busca e período; resumo de contagens para a central de notificações.', '0.1.0', 1),
  ('HAB.PEDIDO.ABRIR', 'hab', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido, inclusive as observações do aluno e as notas da equipe.', '0.1.0', 1),
  ('HAB.RELATORIO.GERAR', 'hab', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Relatório com a contagem total, por programa (a soma pode passar do total), por ano de ingresso e por ano e mês do pedido, sem dado pessoal.', '0.1.0', 1),
  ('HAB.PEDIDO.CONCLUIR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Conclui o pedido conferindo a versão; o instante do registro é a data de conclusão (HAB-R05).', '0.1.0', 1),
  ('HAB.PEDIDO.REABRIR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Reabre o pedido concluído ou indeferido para corrigir engano; a data atual é apagada e a anterior fica no histórico (HAB-R05).', '0.1.0', 1),
  ('HAB.PEDIDO.INDEFERIR', 'hab', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Indefere o pedido pendente conferindo a versão; o motivo, obrigatório, vai ao aluno por e-mail na mesma transação (HAB-R10).', '0.1.0', 1),
  ('HAB.NOTA.ACRESCENTAR', 'hab', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota interna da equipe (no legado, edição da coluna J); o aluno não vê.', '0.1.0', 1),
  ('HAB.ALUNO.AVISAR', 'hab', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria o aviso por e-mail; independe de concluir e não muda a data de conclusão; aviso já enviado exige confirmação (HAB-R06).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'hab', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'hab' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'hab', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'hab' AND exige = 'PERFIL' AND natureza = 'LEITURA';
-- O perfil gerenciado pela matriz do portal (0049) já existe para hab,
-- ainda sem operações; no DDL completo, a 49 vem depois e as acrescenta.
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT p.modulo_codigo, p.codigo, o.codigo FROM ace_perfis AS p JOIN ace_operacoes AS o ON o.modulo_codigo = p.modulo_codigo AND o.exige = 'PERFIL'
  WHERE p.modulo_codigo = 'hab' AND p.codigo = 'PORTAL_GERENCIADO';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0052_hab_abertura_habilitacoes.sql', 'hab', 'CRIACAO', 0, 'Cria o subtipo, os programas e o catálogo da abertura de habilitações e o serviço contínuo HAB, sem atribuir perfis a pessoas; preserva as migrations 0001–0051 aplicadas.', 'ADR-B007', 'HAB-R03, HAB-R04, HAB-R05, HAB-R06, HAB-R08, HAB-R10, HAB-R11', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1ee12bdbe1f6772e829eff3a3cf5e7a6923e4311c0f858246a092b505fb8f540');
