-- Tratamento das reservas antigas antes da 0042 (pacote P3, mandato 10,
-- achado P3-NB-02 da auditoria do mandato 09).
--
-- A 0042 acrescenta int_tarefas.reserva_id com a regra "EM_EXECUCAO tem
-- reserva_id". Num banco do P2 com tarefa EM_EXECUCAO a coluna nasce NULL e
-- a migration falha (CHECK constraint failed). Este arquivo leva cada tarefa
-- EM_EXECUCAO com a reserva JÁ VENCIDA ao estado que a reserva seguinte do
-- P3 daria a ela (int.mjs, INT.TAREFA.RESERVAR), sem apagar nada:
--   * a tentativa aberta termina como RESERVA_VENCIDA (a linha fica);
--   * e-mail: a mensagem PRONTA vira ENVIO_INCERTO e a tarefa fica
--     FALHA_DEFINITIVA com ENVIO_INCERTO; nunca é reenviado (INT-R05);
--   * outro tipo no limite de tentativas: FALHA_DEFINITIVA com
--     TENTATIVAS_ESGOTADAS; abaixo do limite: PENDENTE, disponível já;
--   * evento AUD.MANUTENCAO.REGISTRAR (canal MANUTENCAO) e uma linha de
--     aud_alteracoes por estado mudado, gravadas ANTES das mudanças.
--
-- Só roda depois do preflight (p3_preflight.mjs) com resultado TRATAR, com o
-- adaptador parado. Recusa (o primeiro comando falha e nada muda) se:
--   * houver reserva AINDA VIGENTE: espere o fim dela (o preflight mostra
--     até quando) e rode o preflight de novo; nunca encurte a reserva;
--   * a 0042 já estiver registrada;
--   * o tratamento já tiver sido registrado neste banco (execucao_id fixo).
-- A recusa aparece como "NOT NULL constraint failed: int_tentativas.tarefa_id".
--
-- Ensaio local (o que o PR roda):
--   wrangler d1 execute BANCO --env homologacao --local --persist-to <pasta> --config wrangler.banco.jsonc --file docs/banco/homologacao/p3_reservas_antigas.sql
-- No D1 de homologação, quem roda é o responsável (D-040), com --remote e o
-- alvo conferido como no passo 2 do P3_HOMOLOGACAO.md.

-- Recusas (antes de qualquer escrita).
INSERT INTO int_tentativas (tarefa_id, numero, cliente_codigo, iniciada_em)
  SELECT NULL, NULL, NULL, NULL WHERE EXISTS (SELECT 1 FROM int_tarefas WHERE estado = 'EM_EXECUCAO' AND reservada_ate > strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    OR EXISTS (SELECT 1 FROM sis_migracoes_registro WHERE nome = '0042_int_reserva_por_tentativa.sql')
    OR EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2');

-- Registro da manutenção; ocorrido_em é o corte de todos os comandos abaixo.
INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, detalhe_json)
  SELECT 'a0000000-0000-4000-8000-0000000000f2', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'AUD.MANUTENCAO.REGISTRAR', 'SUCESSO', 'MANUTENCAO',
    json_object('motivo', 'Reservas vencidas do P2 levadas ao estado do P3 antes da 0042 (P3-NB-02)', 'arquivo', 'docs/banco/homologacao/p3_reservas_antigas.sql', 'versao', 1,
      'tarefas', (SELECT count(*) FROM int_tarefas WHERE estado = 'EM_EXECUCAO'),
      'emails', (SELECT count(*) FROM int_tarefas WHERE estado = 'EM_EXECUCAO' AND tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR'),
      'tentativas_abertas', (SELECT count(*) FROM int_tentativas WHERE resultado IS NULL AND tarefa_id IN (SELECT id FROM int_tarefas WHERE estado = 'EM_EXECUCAO')));

-- Trilha (antes das mudanças, para ler os valores anteriores).
INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo, valor_omitido)
  SELECT e.seq, 'int_tarefas', t.id, 'estado', 'ALTERACAO', t.estado,
    CASE WHEN t.tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' OR t.tentativas >= tt.max_tentativas THEN 'FALHA_DEFINITIVA' ELSE 'PENDENTE' END, 0
  FROM int_tarefas AS t JOIN int_tipos_tarefa AS tt ON tt.codigo = t.tipo_codigo
  JOIN aud_eventos AS e ON e.execucao_id = 'a0000000-0000-4000-8000-0000000000f2'
  WHERE t.estado = 'EM_EXECUCAO' AND t.reservada_ate <= e.ocorrido_em;
INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo, valor_omitido)
  SELECT e.seq, 'int_mensagens', m.id, 'estado', 'ALTERACAO', m.estado, 'ENVIO_INCERTO', 0
  FROM int_mensagens AS m JOIN int_tarefas AS t ON t.id = m.tarefa_id
  JOIN aud_eventos AS e ON e.execucao_id = 'a0000000-0000-4000-8000-0000000000f2'
  WHERE m.estado = 'PRONTA' AND t.tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' AND t.estado = 'EM_EXECUCAO' AND t.reservada_ate <= e.ocorrido_em;

-- A tentativa aberta termina como RESERVA_VENCIDA (nenhuma é apagada).
UPDATE int_tentativas SET terminada_em = (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2'),
    resultado = 'RESERVA_VENCIDA', erro_codigo = 'RESERVA_VENCIDA'
  WHERE resultado IS NULL AND tarefa_id IN (SELECT id FROM int_tarefas WHERE estado = 'EM_EXECUCAO'
    AND reservada_ate <= (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2'));

-- E-mail com a reserva vencida: envio sem confirmação (INT-R05).
UPDATE int_mensagens SET estado = 'ENVIO_INCERTO', versao = versao + 1
  WHERE estado = 'PRONTA' AND tarefa_id IN (SELECT id FROM int_tarefas WHERE estado = 'EM_EXECUCAO' AND tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR'
    AND reservada_ate <= (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2'));

-- A tarefa sai de EM_EXECUCAO como a reserva seguinte do P3 a deixaria.
UPDATE int_tarefas SET
    estado = CASE WHEN tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' OR tentativas >= (SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo) THEN 'FALHA_DEFINITIVA' ELSE 'PENDENTE' END,
    erro_codigo = CASE WHEN tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' THEN 'ENVIO_INCERTO'
      WHEN tentativas >= (SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo) THEN 'TENTATIVAS_ESGOTADAS' ELSE 'RESERVA_VENCIDA' END,
    erro_mensagem = NULL,
    concluida_em = CASE WHEN tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' OR tentativas >= (SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo)
      THEN (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2') END,
    disponivel_em = CASE WHEN tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' OR tentativas >= (SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo)
      THEN disponivel_em ELSE (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2') END,
    reservada_por = NULL, reservada_ate = NULL, versao = versao + 1
  WHERE estado = 'EM_EXECUCAO' AND reservada_ate <= (SELECT ocorrido_em FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f2');
