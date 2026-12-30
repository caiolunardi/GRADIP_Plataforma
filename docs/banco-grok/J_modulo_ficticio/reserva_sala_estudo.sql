-- =====================================================================
-- MÓDULO FICTÍCIO — "Reserva de Sala de Estudo" (prova de extensibilidade)
-- NÃO é requisito real. Demonstra que um novo tipo de pedido entra apenas com:
--   (1) linhas de catálogo e (2) uma tabela de detalhe NOVA,
-- sem ALTER/DROP em nenhum objeto do núcleo.
-- =====================================================================

INSERT INTO sys_modulo (codigo, nome, descricao, ativo, criado_em)
VALUES ('RESERVA_SALA', 'Reserva de sala de estudo (fictício)', 'Módulo fictício de prova', 1, '2026-11-13T00:00:00.000Z');

INSERT INTO ace_permissao (codigo, recurso, operacao, descricao, sensivel, criado_em) VALUES
 ('reserva_sala.aprovar', 'reserva_sala', 'aprovar', 'Aprovar reserva (fictício)', 0, '2026-11-13T00:00:00.000Z');
INSERT INTO ace_papel (codigo, nome, descricao, ativo, criado_em)
VALUES ('GESTOR_SALAS', 'Gestor de salas (fictício)', 'Papel fictício', 1, '2026-11-13T00:00:00.000Z');
INSERT INTO ace_papel_permissao (papel_codigo, permissao_codigo) VALUES
 ('GESTOR_SALAS', 'reserva_sala.aprovar'), ('GESTOR_SALAS', 'solicitacao.ler');

INSERT INTO sol_tipo (codigo, nome, modulo_codigo, prefixo_protocolo, publico, modo_abertura, politica_duplicidade, estado_inicial,
                      max_itens_disciplina, max_texto, ativo, versao, criado_em, atualizado_em)
VALUES ('RESERVA_SALA_ESTUDO', 'Reserva de sala de estudo (fictício)', 'RESERVA_SALA', 'RSE', 'ALUNO', 'CONTINUO', 'BLOQUEAR', 'SOLICITADA',
        0, 500, 1, 1, '2026-11-13T00:00:00.000Z', '2026-11-13T00:00:00.000Z');
INSERT INTO sol_estado (tipo_codigo, codigo, nome, terminal, conta_como_pendente, ordem) VALUES
 ('RESERVA_SALA_ESTUDO', 'SOLICITADA', 'Solicitada', 0, 1, 1),
 ('RESERVA_SALA_ESTUDO', 'APROVADA',   'Aprovada',   1, 0, 2),
 ('RESERVA_SALA_ESTUDO', 'RECUSADA',   'Recusada',   1, 0, 3),
 ('RESERVA_SALA_ESTUDO', 'CANCELADA',  'Cancelada',  1, 0, 4);
INSERT INTO sol_transicao (tipo_codigo, de_codigo, para_codigo, permissao_codigo, exige_motivo) VALUES
 ('RESERVA_SALA_ESTUDO', 'SOLICITADA', 'APROVADA',  'reserva_sala.aprovar', 0),
 ('RESERVA_SALA_ESTUDO', 'SOLICITADA', 'RECUSADA',  'reserva_sala.aprovar', 1),
 ('RESERVA_SALA_ESTUDO', 'SOLICITADA', 'CANCELADA', 'solicitacao.cancelar_propria', 0);
INSERT INTO aud_dicionario_evento (codigo, categoria, criticidade, descricao, criado_em)
VALUES ('RESERVA_SALA.CONFLITO', 'SOLICITACAO', 'BAIXA', 'Conflito de reserva (fictício)', '2026-11-13T00:00:00.000Z');

-- Única DDL do módulo: tabela de detalhe NOVA, 1:1 com sol_solicitacao.
CREATE TABLE sol_det_reserva_sala_estudo (
  solicitacao_id  TEXT PRIMARY KEY REFERENCES sol_solicitacao(id),
  sala            TEXT NOT NULL CHECK (length(sala) BETWEEN 1 AND 30),
  inicio_em       TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??*Z'),
  fim_em          TEXT NOT NULL CHECK (fim_em GLOB '????-??-??T??:??:??*Z'),
  pessoas         INTEGER NOT NULL CHECK (pessoas BETWEEN 1 AND 12),
  CHECK (fim_em > inicio_em)
);
CREATE TRIGGER trg_sol_det_reserva_sala_estudo_sem_delete BEFORE DELETE ON sol_det_reserva_sala_estudo
BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
