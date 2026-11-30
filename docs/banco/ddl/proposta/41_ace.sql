-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P3; D-045, mandato 09)
-- GRADIP Plataforma · docs/banco · pacote P3 (17/11/2026)
-- Módulo ace (Acesso) · camada NUCLEO · mudança posterior à 0004
-- Estado: PROPOSTO. Migration: migrations/0041_ace_sessoes_e_entradas.sql
-- Natureza: EXPANSAO · Pacote: P3 · ADR: ADR-B007 · Regras: ACE-R01, ACE-R02, ACE-R06
-- Registro: Acrescenta o portal da sessão (ace_sessoes.portal), a tabela das entradas recusadas antes de existir conta (ace_entradas_recusadas) e a operação de expiração das sessões (ACE.SESSOES.EXPIRAR), para o login do pacote P3 (D-013, D-045).
-- Login com conta Google conferido no Worker (AUTENTICACAO_E_PERMISSOES.md,
-- seção 2). O token aleatório da sessão fica no cookie; o banco guarda só
-- o SHA-256 dele (ace_sessoes.token_hash, da 0004).
-- =====================================================================

-- Portal em que a sessão foi aberta: aluno e equipe ficam em endereços
-- separados, cada um com o seu cookie e o seu prazo (D-012, D-014). NULL só
-- em sessão aberta antes desta migration.
ALTER TABLE ace_sessoes ADD COLUMN portal TEXT NULL CHECK (portal IS NULL OR portal IN ('ALUNO', 'EQUIPE')); -- N1 | Portal da sessão; o Worker recusa a sessão apresentada no outro portal.

-- @tabela ace_entradas_recusadas
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Login recusado antes de existir conta na plataforma: token do Google com assinatura válida, mas de outro cliente, vencido, com e-mail não verificado ou de domínio não permitido (ACE-R02). Não guarda e-mail nem sujeito: só o motivo, o portal e, na recusa por domínio, o domínio informado. Fica fora de aud_eventos porque o evento da trilha exige a conta que agiu no canal API; token malformado ou com assinatura inválida não é gravado (só o log do Worker, sem o token), para que tráfego forjado não gaste escrita.
-- @classe N1
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11); proposta: o prazo da navegação (30 dias, DP-10), por ser registro de uso sem conta.
-- @origem Novo (pacote P3). No legado, a conta fora do domínio nem chega ao Apps Script (publicação restrita ao domínio).
-- @consumidores Painel técnico (entradas recusadas por motivo), revisão de segurança.
-- @alteracao Só inserção, pelo Worker, na recusa do token (ACE.SESSAO.INICIAR).
-- @exclusao Pela rotina de limpeza, depois do prazo que a DP-11 fixar.
CREATE TABLE ace_entradas_recusadas (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  recebido_em TEXT NOT NULL CHECK (recebido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Chegada ao servidor (UTC), pelo relógio do banco.
  portal TEXT NOT NULL CHECK (portal IN ('ALUNO', 'EQUIPE')), -- N1 | Portal da tentativa.
  motivo_codigo TEXT NOT NULL CHECK (motivo_codigo IN ('EMISSOR_INCORRETO', 'CLIENTE_INCORRETO', 'TOKEN_EXPIRADO', 'EMAIL_NAO_VERIFICADO', 'DOMINIO_NAO_PERMITIDO')), -- N1 | Por que o token foi recusado.
  dominio_hospedado TEXT NULL CHECK (dominio_hospedado IS NULL OR length(dominio_hospedado) <= 253), -- N1 | Claim hd informado, só na recusa por domínio (NULL = conta sem domínio Workspace).
  CHECK (motivo_codigo = 'DOMINIO_NAO_PERMITIDO' OR dominio_hospedado IS NULL)
);
CREATE INDEX ace_entradas_recusadas_recebido ON ace_entradas_recusadas (recebido_em); -- Consulta por período e limpeza.

-- @seed operação de manutenção das sessões (ACE-R06: a sessão vencida fica
-- encerrada com o motivo; a guarda já a recusa pelo instante).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('ACE.SESSOES.EXPIRAR', 'ace', 'MANUTENCAO', 'SISTEMA', 'BAIXA', 0, 'Rotina agendada que encerra, com o motivo EXPIRACAO, as sessões vencidas que ninguém encerrou.', '0.1.0', 1);
