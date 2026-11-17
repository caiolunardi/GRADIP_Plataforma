-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P3; D-045, mandato 09)
-- GRADIP Plataforma · docs/banco · pacote P3 (17/11/2026)
-- Módulo aud (Auditoria) · camada TRANSVERSAL · mudança posterior à 0006
-- Estado: PROPOSTO. Migration: migrations/0043_aud_expurgo_da_navegacao.sql
-- Natureza: DADOS_REFERENCIA · Pacote: P3 · ADR: ADR-B007 · Regras: AUD-R06, AUD-R09
-- Registro: Registra a operação AUD.NAVEGACAO.EXPURGAR, a rotina que apaga a navegação recebida há mais de 30 dias (DP-10, aprovada na D-045). A trilha administrativa continua sem expurgo automático (AUD-R07).
-- DP-10 (D-045): navegação selecionada por 30 dias, contados da chegada ao
-- servidor (aud_navegacao.recebido_em), sem termos, parâmetros de URL nem
-- tokens. O selo e a âncora (DP-09) usam as operações da 0006.
-- =====================================================================

-- @seed operação do expurgo da navegação.
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('AUD.NAVEGACAO.EXPURGAR', 'aud', 'MANUTENCAO', 'SISTEMA', 'BAIXA', 0, 'Rotina agendada que apaga os eventos de navegação recebidos há mais de 30 dias (DP-10, D-045); o evento da rotina guarda só a quantidade apagada.', '0.1.0', 1);
