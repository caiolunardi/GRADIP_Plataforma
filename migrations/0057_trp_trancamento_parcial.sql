-- =====================================================================
-- MIGRATION 0057_trp_trancamento_parcial.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/21_trp.sql (sha256 f1e03b69f69e648006c1e6c9f36528a9827ee58ebad3ae53f06a9f2e74eb87a4).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('TRP', 'Trancamento parcial de matrícula', 'trp', NULL, 1, 'Pedido de trancamento de matrícula em 1 a 6 disciplinas do semestre, em ordem de preferência (TRP-R01), cada uma decidida pela equipe (TRP-R06).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('TRP', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Alguma disciplina do pedido ainda não foi decidida pela equipe (TRP-R06). Único critério de pendência, no painel e no gerenciador.', 1),
  ('TRP', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Todas as disciplinas do pedido foram decididas (trancadas ou indeferidas). Reabrir uma disciplina para corrigir engano devolve o pedido a pendente (TRP-R08).', 1);

-- @tabela trp_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo trp
-- @finalidade Dados próprios do pedido de trancamento parcial (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Primeira aba de TRANCAMENTO_PARCIAL_MATRICULA, colunas pelo título: "Número de créditos-aula em que está matriculado(a)", "Após o trancamento, você ficará com menos de 12 créditos-aula?", "Você concluirá o curso neste semestre?". Justificativa vai para sol_textos_restritos; declaração "Declaro estar ciente..." para sol_solicitacoes.
-- @consumidores trp_itens, gerenciador do trancamento parcial, Meus pedidos.
-- @alteracao Só na criação (TRP.PEDIDO.ENVIAR ou importação do histórico).
-- @exclusao Não.
CREATE TABLE trp_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL DEFAULT 'TRP' CHECK (tipo_codigo = 'TRP'), -- N0 | Fixo: garante, pela chave composta, que o pedido é de trancamento parcial.
  creditos_matriculados INTEGER NULL CHECK (creditos_matriculados IS NULL OR (typeof(creditos_matriculados) = 'integer' AND creditos_matriculados BETWEEN 1 AND 99)), -- N2 | Créditos-aula em que está matriculado antes do trancamento (1 a 99, TRP-R02); NULL só em linha migrada sem o valor.
  ficara_abaixo_minimo_creditos INTEGER NULL CHECK (ficara_abaixo_minimo_creditos IS NULL OR ficara_abaixo_minimo_creditos IN (0, 1)), -- N2 | Resposta do aluno: ficará com menos de 12 créditos-aula (o número é texto da pergunta, não regra do banco).
  concluira_curso_no_semestre INTEGER NULL CHECK (concluira_curso_no_semestre IS NULL OR concluira_curso_no_semestre IN (0, 1)), -- N2 | "Você concluirá o curso neste semestre?".
  declarou_ciencia INTEGER NOT NULL DEFAULT 0 CHECK (declarou_ciencia IN (0, 1)), -- N1 | 1 = marcou "Ciente" na declaração (sempre 1 no portal).
  origem_planilha INTEGER NOT NULL DEFAULT 0 CHECK (origem_planilha IN (0, 1)), -- N1 | 1 = pedido importado da planilha do legado.
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK (ensaio IN (0, 1)), -- N1 | Requerimento de apresentação, sem ato acadêmico.
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @tabela trp_itens
-- @dominio Matrículas e Trancamentos
-- @modulo trp
-- @finalidade Cada disciplina pedida, na ordem de preferência, com decisão própria. O código e o nome são os do envio (código antigo já trocado pelo atual; nome do catálogo quando o código existe, senão o digitado).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Colunas "Disciplina 1" a "Disciplina 6" ("CÓDIGO - Nome") de TRANCAMENTO_PARCIAL_MATRICULA.
-- @consumidores Gerenciador do trancamento parcial, Meus pedidos, aviso ao aluno.
-- @alteracao Criação no envio; decisão por TRP.ITEM.DECIDIR e correção por TRP.ITEM.REABRIR, no mesmo batch da situação do pedido (TRP-R06, TRP-R08).
-- @exclusao Não.
CREATE TABLE trp_itens (
  solicitacao_id TEXT NOT NULL REFERENCES trp_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 6), -- N1 | Ordem de preferência (1 a 6, TRP-R01).
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina do catálogo; NULL quando o código não estava no catálogo.
  codigo_no_envio TEXT NOT NULL CHECK (length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'), -- N1 | Código como ficou no envio.
  nome_no_envio TEXT NOT NULL CHECK (length(nome_no_envio) BETWEEN 1 AND 300), -- N1 | Nome como ficou no envio.
  situacao TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (situacao IN ('PENDENTE', 'TRANCADA', 'INDEFERIDA')), -- N1 | Decisão da equipe sobre a disciplina (TRP-R06).
  decidida_em TEXT NULL CHECK (decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do registro da decisão (UTC); a correção apaga e a nova decisão vale (TRP-R08).
  decidida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem decidiu; NULL em item migrado ou decidido por conta de setor.
  motivo TEXT NULL CHECK (motivo IS NULL OR length(motivo) BETWEEN 10 AND 2000), -- N2 | Motivo do indeferimento, mostrado ao aluno no aviso e em Meus pedidos.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista da disciplina.
  PRIMARY KEY (solicitacao_id, ordem),
  CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL)),
  CHECK ((situacao = 'INDEFERIDA') = (motivo IS NOT NULL))
);
CREATE UNIQUE INDEX trp_itens_codigo ON trp_itens (solicitacao_id, codigo_no_envio); -- A mesma disciplina não aparece duas vezes no pedido (TRP-R01).
CREATE INDEX trp_itens_disciplina ON trp_itens (disciplina_id, situacao) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; aviso de disciplina em pedido pendente.
CREATE INDEX trp_itens_autor ON trp_itens (decidida_por_pessoa_id) WHERE decidida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed serviço sazonal do módulo: fechado até a equipe programar a
-- janela do trancamento parcial em Formulários e períodos. O envio
-- continua em ensaio (só a identidade mestre) até TRP_LIBERADO=1 no Worker.
INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, ativo, criado_em) VALUES
  ('TRP', 'Trancamento parcial de matrícula', 'SAZONAL', 'trp', 1, '2026-12-01T00:00:00.000Z');

-- @seed operações e perfis do módulo trp. ADMINISTRADOR e o perfil
-- gerenciado pela matriz do portal só se criam se faltarem.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('trp', 'LEITOR', 'Leitor do trancamento parcial', 'Consulta pedidos, histórico e relatórios.', 1);
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'trp', 'ADMINISTRADOR', 'Equipe do trancamento parcial', 'Decide as disciplinas, corrige decisões, acrescenta notas e avisa o aluno.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'trp' AND codigo = 'ADMINISTRADOR');
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'trp', 'PORTAL_GERENCIADO', 'Acesso por seção e menu', 'Operações condicionadas à matriz individual e do setor, conferida no batch.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'trp' AND codigo = 'PORTAL_GERENCIADO');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('TRP.FORMULARIO.CONSULTAR', 'trp', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Consulta a disponibilidade, a abertura e o encerramento da janela, os próprios dados e os vinte pedidos mais recentes da pessoa no portal do aluno.', '0.1.0', 1),
  ('TRP.PEDIDO.ENVIAR', 'trp', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido dentro da janela, com a declaração de ciência e 1 a 6 disciplinas distintas em ordem de preferência; mais de um pedido por aluno é permitido até o fim do prazo (TRP-R03); idempotente pela chave de envio.', '0.1.0', 1),
  ('TRP.PEDIDOS.LISTAR', 'trp', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos pendentes e concluídos, em ordem de chegada, com busca e período; resumo de contagens para a central de notificações.', '0.1.0', 1),
  ('TRP.PEDIDO.ABRIR', 'trp', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido com as disciplinas e decisões, a justificativa do aluno e as notas da equipe.', '0.1.0', 1),
  ('TRP.RELATORIO.GERAR', 'trp', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Relatório com a contagem de pedidos e de disciplinas por decisão, por disciplina e por ano e mês do pedido, sem dado pessoal.', '0.1.0', 1),
  ('TRP.ITEM.DECIDIR', 'trp', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Registra a disciplina como trancada ou indeferida (motivo obrigatório), conferindo a versão; a última decisão conclui o pedido no mesmo batch (TRP-R06).', '0.1.0', 1),
  ('TRP.ITEM.REABRIR', 'trp', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Devolve a disciplina decidida a pendente para corrigir engano; o pedido concluído volta a pendente no mesmo batch (TRP-R08).', '0.1.0', 1),
  ('TRP.NOTA.ACRESCENTAR', 'trp', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota interna da equipe ao pedido; o aluno não vê.', '0.1.0', 1),
  ('TRP.ALUNO.AVISAR', 'trp', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria o aviso por e-mail com o resultado de cada disciplina (pedido concluído) ou uma mensagem livre; aviso já enviado exige confirmação (TRP-R09).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trp', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'trp' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trp', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'trp' AND exige = 'PERFIL' AND natureza = 'LEITURA';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trp', 'PORTAL_GERENCIADO', codigo FROM ace_operacoes WHERE modulo_codigo = 'trp' AND exige = 'PERFIL';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0057_trp_trancamento_parcial.sql', 'trp', 'CRIACAO', 0, 'Cria o subtipo, as disciplinas do pedido em ordem de preferência com decisão por disciplina, o catálogo do trancamento parcial e o serviço sazonal TRP (fechado até a equipe programar a janela), sem atribuir perfis a pessoas; preserva as migrations 0001–0056 aplicadas.', 'ADR-B007', 'TRP-R01, TRP-R02, TRP-R03, TRP-R04, TRP-R05, TRP-R06, TRP-R07, TRP-R08, TRP-R09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1bfa076723edb6e4b0ba456c5657f9e65e811fa07ea1832f42e6fcb7ee676a0a');
