-- =====================================================================
-- MIGRATION 0056_exc_exclusao_disciplinas.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/20_exc.sql (sha256 26ac019d1af89e24f2139c56aac0804d0c404a20d2e98b7f892f387ce20b6818).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('EXC', 'Exclusão de disciplinas', 'exc', NULL, 1, 'Pedido de exclusão de matrícula em uma ou mais disciplinas do semestre, de 1 a 6 (EXC-R02), cada uma decidida pela equipe (EXC-R12).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('EXC', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Alguma disciplina do pedido ainda não foi decidida pela equipe (EXC-R05). Único critério de pendência, no painel e no gerenciador.', 1),
  ('EXC', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Todas as disciplinas do pedido foram decididas (excluídas ou indeferidas). Reabrir uma disciplina para corrigir engano devolve o pedido a pendente (EXC-R13).', 1);

-- @tabela exc_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo exc
-- @finalidade Dados próprios do pedido de exclusão (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba "Respostas ao formulário 1" de EXCLUSAO_DISCIPLINAS: F (ano de ingresso), H (concluirá o curso), I (ciente → declaração em sol_solicitacoes), P (observações → sol_textos_restritos), L (Pedido ID → id do pedido).
-- @consumidores exc_itens, gerenciador da exclusão (fila da equipe), Meus pedidos.
-- @alteracao Só na criação (EXC.PEDIDO.ENVIAR ou importação do histórico).
-- @exclusao Não.
CREATE TABLE exc_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (o Pedido ID do legado, quando houver).
  tipo_codigo TEXT NOT NULL DEFAULT 'EXC' CHECK (tipo_codigo = 'EXC'), -- N0 | Fixo: garante, pela chave composta, que o pedido é de exclusão.
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado (o formulário aceita de 1950 ao ano atual, EXC-R10).
  concluira_curso_no_semestre INTEGER NULL CHECK (concluira_curso_no_semestre IS NULL OR concluira_curso_no_semestre IN (0, 1)), -- N2 | "Concluirá o curso neste semestre?" (Sim/Não); NULL só em linha migrada sem o valor.
  declarou_ciencia INTEGER NOT NULL DEFAULT 0 CHECK (declarou_ciencia IN (0, 1)), -- N1 | 1 = declarou estar ciente das condições (sempre 1 no portal).
  origem_planilha INTEGER NOT NULL DEFAULT 0 CHECK (origem_planilha IN (0, 1)), -- N1 | 1 = pedido importado da planilha de respostas do legado.
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK (ensaio IN (0, 1)), -- N1 | Requerimento de apresentação, sem ato acadêmico.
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
-- @finalidade Cada disciplina pedida, com turma e decisão própria. O código e o nome são os do envio (código antigo já trocado pelo atual; nome do catálogo quando o código existe, senão o digitado, EXC-R04).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Colunas J ("CÓDIGO - Nome"), K (turma) e T (Situação) de cada linha do legado; linhas com o mesmo Pedido ID formam um pedido; linhas antigas sem Pedido ID são um pedido cada.
-- @consumidores Gerenciador da exclusão, Meus pedidos, aviso ao aluno, aviso de disciplina já pedida (EXC-R06).
-- @alteracao Criação no envio; decisão por EXC.ITEM.DECIDIR e correção por EXC.ITEM.REABRIR, no mesmo batch da situação do pedido (EXC-R05, EXC-R13).
-- @exclusao Não.
CREATE TABLE exc_itens (
  solicitacao_id TEXT NOT NULL REFERENCES exc_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 6), -- N1 | Posição no pedido (de 1 a 6 disciplinas, EXC-R02).
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina do catálogo; NULL quando o código não estava no catálogo.
  codigo_no_envio TEXT NOT NULL CHECK (length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'), -- N1 | Código como ficou no envio.
  nome_no_envio TEXT NOT NULL CHECK (length(nome_no_envio) BETWEEN 1 AND 300), -- N1 | Nome como ficou no envio.
  turma TEXT NULL CHECK (turma IS NULL OR length(turma) BETWEEN 1 AND 20), -- N1 | Turma (texto até 20, EXC-R09).
  situacao TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (situacao IN ('PENDENTE', 'EXCLUIDA', 'INDEFERIDA')), -- N1 | Decisão da equipe sobre a disciplina (EXC-R12); "concluído" do legado = EXCLUIDA.
  decidida_em TEXT NULL CHECK (decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do registro da decisão (UTC); a correção apaga e a nova decisão vale (EXC-R13).
  decidida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem decidiu; NULL em item migrado ou decidido por conta de setor.
  motivo TEXT NULL CHECK (motivo IS NULL OR length(motivo) BETWEEN 10 AND 2000), -- N2 | Motivo do indeferimento, mostrado ao aluno no aviso e em Meus pedidos.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista da disciplina.
  PRIMARY KEY (solicitacao_id, ordem),
  CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL)),
  CHECK ((situacao = 'INDEFERIDA') = (motivo IS NOT NULL))
);
CREATE UNIQUE INDEX exc_itens_codigo ON exc_itens (solicitacao_id, codigo_no_envio); -- Disciplina repetida no mesmo pedido é recusada (EXC-R03).
CREATE INDEX exc_itens_disciplina ON exc_itens (disciplina_id, situacao) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; aviso de disciplina em pedido pendente.
CREATE INDEX exc_itens_autor ON exc_itens (decidida_por_pessoa_id) WHERE decidida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed serviço sazonal do módulo: fechado até a equipe programar a
-- janela da retificação em Formulários e períodos. O envio continua em
-- ensaio (só a identidade mestre) até EXC_LIBERADO=1 no Worker.
INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, ativo, criado_em) VALUES
  ('EXC', 'Exclusão de disciplinas', 'SAZONAL', 'exc', 1, '2026-12-01T00:00:00.000Z');

-- @seed operações e perfis do módulo exc. O ADMINISTRADOR genérico de
-- exc já nasce na 0048 (perfil sem operações); aqui só se cria se faltar,
-- e ele recebe as operações. O perfil gerenciado pela matriz do portal
-- (0049 não o criou para exc) nasce aqui.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('exc', 'LEITOR', 'Leitor da exclusão de disciplinas', 'Consulta pedidos, histórico e relatórios.', 1);
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'exc', 'ADMINISTRADOR', 'Equipe da exclusão de disciplinas', 'Decide as disciplinas, corrige decisões, acrescenta notas e avisa o aluno.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'exc' AND codigo = 'ADMINISTRADOR');
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'exc', 'PORTAL_GERENCIADO', 'Acesso por seção e menu', 'Operações condicionadas à matriz individual e do setor, conferida no batch.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'exc' AND codigo = 'PORTAL_GERENCIADO');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('EXC.FORMULARIO.CONSULTAR', 'exc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Consulta a disponibilidade, o encerramento da janela, os próprios dados, as habilitações e os vinte pedidos mais recentes da pessoa no portal do aluno.', '0.1.0', 1),
  ('EXC.PEDIDO.ENVIAR', 'exc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido do aluno dentro da janela, com 1 a 6 disciplinas distintas pelo catálogo, idempotente pela chave de envio.', '0.1.0', 1),
  ('EXC.PEDIDOS.LISTAR', 'exc', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos pendentes e concluídos, em ordem de chegada, com busca e período; resumo de contagens para a central de notificações.', '0.1.0', 1),
  ('EXC.PEDIDO.ABRIR', 'exc', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido com as disciplinas e decisões, as observações do aluno e as notas da equipe.', '0.1.0', 1),
  ('EXC.RELATORIO.GERAR', 'exc', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Relatório com a contagem de pedidos e de disciplinas por decisão, por disciplina e por ano e mês do pedido, sem dado pessoal.', '0.1.0', 1),
  ('EXC.ITEM.DECIDIR', 'exc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Registra a disciplina como excluída ou indeferida (motivo obrigatório), conferindo a versão; a última decisão conclui o pedido no mesmo batch (EXC-R05, EXC-R12).', '0.1.0', 1),
  ('EXC.ITEM.REABRIR', 'exc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Devolve a disciplina decidida a pendente para corrigir engano; o pedido concluído volta a pendente no mesmo batch (EXC-R13).', '0.1.0', 1),
  ('EXC.NOTA.ACRESCENTAR', 'exc', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota interna da equipe ao pedido; o aluno não vê.', '0.1.0', 1),
  ('EXC.ALUNO.AVISAR', 'exc', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria o aviso por e-mail com o resultado de cada disciplina (pedido concluído) ou uma mensagem livre; aviso já enviado exige confirmação (EXC-R14).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'exc', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'exc' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'exc', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'exc' AND exige = 'PERFIL' AND natureza = 'LEITURA';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'exc', 'PORTAL_GERENCIADO', codigo FROM ace_operacoes WHERE modulo_codigo = 'exc' AND exige = 'PERFIL';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0056_exc_exclusao_disciplinas.sql', 'exc', 'CRIACAO', 0, 'Cria o subtipo, as disciplinas do pedido com decisão por disciplina, o catálogo da exclusão de disciplinas e o serviço sazonal EXC (fechado até a equipe programar a janela), sem atribuir perfis a pessoas; preserva as migrations 0001–0055 aplicadas.', 'ADR-B007', 'EXC-R01, EXC-R02, EXC-R03, EXC-R04, EXC-R05, EXC-R06, EXC-R08, EXC-R09, EXC-R12, EXC-R13, EXC-R14', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'ee6275a39146470a98e130c5cc2fea0fe78e1dd76f8044d99b6180151136c7b1');
