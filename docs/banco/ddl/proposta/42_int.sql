-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P3; D-045, mandato 09)
-- GRADIP Plataforma · docs/banco · pacote P3 (17/11/2026)
-- Módulo int (Integrações) · camada TRANSVERSAL · mudança posterior à 0005
-- Estado: PROPOSTO. Migration: migrations/0042_int_reserva_por_tentativa.sql
-- Natureza: EXPANSAO · Pacote: P3 · ADR: ADR-B006 · Regras: INT-R01, INT-R05
-- Registro: Acrescenta o identificador da reserva por tentativa (int_tarefas.reserva_id e int_tentativas.reserva_id, condição I-4 do ADR-B006) e registra o cliente ADAPTADOR_WORKSPACE com os tipos de tarefa que ele executa; a conta de execução de cada ambiente fica fora do Git e entra pela operação INT.CLIENTE.SALVAR.
-- Reserva da I-4 (INTEGRACOES_GOOGLE.md, seção 3): cada reserva tem um
-- identificador novo; a conclusão só vale para a reserva ativa, conferida
-- no batch com o instante da decisão (fim da reserva exclusivo).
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
