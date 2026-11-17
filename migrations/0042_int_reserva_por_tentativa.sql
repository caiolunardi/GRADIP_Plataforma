-- =====================================================================
-- MIGRATION 0042_int_reserva_por_tentativa.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/42_int.sql (sha256 1b7b9179f066e2fe9383c60e221947aeddf7df3f4a7d25105fa9da79797066a1).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- Reserva ativa da tarefa: existe só em EM_EXECUCAO. Uma resposta atrasada
-- de reserva vencida ou substituída não encontra o identificador.
ALTER TABLE int_tarefas ADD COLUMN reserva_id TEXT NULL CHECK (reserva_id IS NULL OR (length(reserva_id) = 36 AND reserva_id NOT GLOB '*[^0-9a-f-]*' AND substr(reserva_id, 9, 1) || substr(reserva_id, 14, 1) || substr(reserva_id, 19, 1) || substr(reserva_id, 24, 1) = '----' AND length(replace(reserva_id, '-', '')) = 32)) CHECK ((estado = 'EM_EXECUCAO') = (reserva_id IS NOT NULL)); -- N1 | Identificador (UUID) da reserva ativa, novo a cada tentativa (I-4); NULL fora de EM_EXECUCAO.
CREATE UNIQUE INDEX int_tarefas_reserva ON int_tarefas (reserva_id) WHERE reserva_id IS NOT NULL; -- Uma tarefa por reserva ativa; a conclusão acha a tarefa pela reserva.
ALTER TABLE int_tentativas ADD COLUMN reserva_id TEXT NULL CHECK (reserva_id IS NULL OR (length(reserva_id) = 36 AND reserva_id NOT GLOB '*[^0-9a-f-]*' AND substr(reserva_id, 9, 1) || substr(reserva_id, 14, 1) || substr(reserva_id, 19, 1) || substr(reserva_id, 24, 1) = '----' AND length(replace(reserva_id, '-', '')) = 32)); -- N1 | Identificador da reserva que abriu esta tentativa (I-4); NULL só em tentativa anterior à 0042.
CREATE UNIQUE INDEX int_tentativas_reserva ON int_tentativas (reserva_id) WHERE reserva_id IS NOT NULL; -- Uma tentativa por reserva.

-- @seed o cliente do adaptador. A conta de execução fica NULL: sem ela, a
-- guarda recusa toda reserva e conclusão (falha fechada) até a equipe
-- preencher o e-mail do ambiente por INT.CLIENTE.SALVAR (ADR-B009).
INSERT INTO int_clientes (codigo, descricao, conta_execucao, ativo) VALUES
  ('ADAPTADOR_WORKSPACE', 'Adaptador Apps Script do ambiente, executado pela conta de execução do Workspace (INTEGRACOES_GOOGLE.md, seção 2).', NULL, 1);
INSERT INTO int_cliente_tipos (cliente_codigo, tipo_codigo)
  SELECT 'ADAPTADOR_WORKSPACE', codigo FROM int_tipos_tarefa;
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0042_int_reserva_por_tentativa.sql', 'int', 'EXPANSAO', 0, 'Acrescenta o identificador da reserva por tentativa (int_tarefas.reserva_id e int_tentativas.reserva_id, condição I-4 do ADR-B006) e registra o cliente ADAPTADOR_WORKSPACE com os tipos de tarefa que ele executa; a conta de execução de cada ambiente fica fora do Git e entra pela operação INT.CLIENTE.SALVAR.', 'ADR-B006', 'INT-R01, INT-R05', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '81edcc57c1099b0dfd7eda3d3b200c5d75be059a478b3611f11e4563ab15e4db');
