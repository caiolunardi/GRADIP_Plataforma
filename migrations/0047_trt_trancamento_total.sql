-- =====================================================================
-- MIGRATION 0047_trt_trancamento_total.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/22_trt.sql (sha256 c73565fd15784d50862b8a9ee7983c50231e814095acc74d724d7b712f83776e).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('TRT', 'Trancamento total de matrícula', 'trt', NULL, 1, 'Pedido de trancamento total de matrícula a partir do semestre vigente. Pedido pendente anterior exige confirmação explícita (TRT-R01).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('TRT', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Recebido e aguardando a equipe.', 1),
  ('TRT', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Concluído pela equipe. Pode ser reaberto; reabrir apaga a data de conclusão atual, e o histórico guarda a anterior (TRT-R02).', 1);

-- @tabela trt_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo trt
-- @finalidade Dados próprios do pedido de trancamento total (subtipo de sol_solicitacoes).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba única de TRANCAMENTO_TOTAL_MATRICULA, colunas pelo título: "Ano de Ingresso", "E-mail para contato", a pergunta de confirmação (SIM) e a confirmação de pedido pendente (PEDIDO_PENDENTE). Nome, Nº USP e e-mail de login vão para sol_solicitacoes; justificativa para sol_textos_restritos.
-- @consumidores Gerenciador do trancamento total.
-- @alteracao Só na criação (TRT.PEDIDO.ENVIAR).
-- @exclusao Não.
CREATE TABLE trt_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (Registro ID do legado, quando houver).
  tipo_codigo TEXT NOT NULL DEFAULT 'TRT' CHECK (tipo_codigo = 'TRT'), -- N0 | Fixo (chave composta).
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado (o formulário aceita de 2000 ao ano atual, TRT-R04).
  email_contato TEXT NULL CHECK (email_contato IS NULL OR (length(email_contato) BETWEEN 6 AND 254 AND email_contato GLOB '?*@?*.?*')), -- N2 | "E-mail para contato": obrigatório no formulário (TRT-R08), recebe cópia do recibo quando é outro endereço (TRT-R09); NULL só em linha migrada sem o valor.
  confirmou_trancamento INTEGER NOT NULL CHECK (confirmou_trancamento = 1), -- N1 | Resposta SIM à pergunta de ciência e confirmação (TRT-R05); o pedido não existe sem ela.
  ciente_pedido_pendente INTEGER NOT NULL DEFAULT 0 CHECK (ciente_pedido_pendente IN (0, 1)), -- N1 | 1 = havia pedido pendente e o aluno confirmou que quer enviar outro (TRT-R01).
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);

-- @seed operações e perfis do módulo trt.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('trt', 'LEITOR', 'Leitor do trancamento total', 'Consulta os pedidos de trancamento total.', 1),
  ('trt', 'ADMINISTRADOR', 'Equipe do trancamento total', 'Conclui, reabre e avisa o aluno. No legado, o gerenciador em uso (1.0) não tem autorização no servidor: achado crítico registrado no repositório legado.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('TRT.FORMULARIO.CONSULTAR', 'trt', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Consulta a disponibilidade, os próprios dados e os vinte pedidos mais recentes da conta no portal do aluno.', '0.1.0', 1),
  ('TRT.PEDIDO.ENVIAR', 'trt', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe o pedido; havendo pedido pendente da mesma conta, exige a confirmação explícita, conferida na mesma transação.', '0.1.0', 1),
  ('TRT.PEDIDOS.LISTAR', 'trt', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos pendentes e concluídos.', '0.1.0', 1),
  ('TRT.PEDIDO.ABRIR', 'trt', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido, inclusive a justificativa.', '0.1.0', 1),
  ('TRT.HISTORICO.BUSCAR', 'trt', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Busca no histórico por nome, Nº USP ou e-mail, a partir de 2 caracteres (busca do gerenciador do legado).', '0.1.0', 1),
  ('TRT.RELATORIO.GERAR', 'trt', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Relatório com a contagem total, por ano de ingresso e por ano e mês da solicitação (relatório do gerenciador do legado), sem dado pessoal.', '0.1.0', 1),
  ('TRT.PEDIDO.CONCLUIR', 'trt', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Conclui o pedido conferindo a versão (TRT-R03).', '0.1.0', 1),
  ('TRT.PEDIDO.REABRIR', 'trt', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Reabre o pedido concluído; a data de conclusão atual é apagada e a anterior fica no histórico.', '0.1.0', 1),
  ('TRT.ALUNO.AVISAR', 'trt', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria a mensagem de aviso e a tarefa de envio; aviso já enviado ou incerto exige confirmação (TRT-R07).', '0.1.0', 1),
  ('TRT.NOTA.ACRESCENTAR', 'trt', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota da equipe.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trt', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'trt' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'trt', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'trt' AND exige = 'PERFIL' AND natureza = 'LEITURA';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0047_trt_trancamento_total.sql', 'trt', 'CRIACAO', 0, 'Cria o subtipo e o catálogo do piloto de trancamento total, sem abrir o serviço nem atribuir perfis; preserva as migrations 0001–0046 aplicadas.', 'ADR-B007', 'TRT-R01, TRT-R04, TRT-R05, TRT-R06, TRT-R08, TRT-R09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '1c7704a1b0d5b09ac96ff90deb582ed9bd20566ef7ed17c25741105eb27dccb7');
