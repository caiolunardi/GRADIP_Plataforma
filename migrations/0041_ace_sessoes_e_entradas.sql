-- =====================================================================
-- MIGRATION 0041_ace_sessoes_e_entradas.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/41_ace.sql (sha256 27d0cfa4fe3780d400ea4b3322de77e55d7a5667c37faad413200b75439c3164).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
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
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0041_ace_sessoes_e_entradas.sql', 'ace', 'EXPANSAO', 0, 'Acrescenta o portal da sessão (ace_sessoes.portal), a tabela das entradas recusadas antes de existir conta (ace_entradas_recusadas) e a operação de expiração das sessões (ACE.SESSOES.EXPIRAR), para o login do pacote P3 (D-013, D-045).', 'ADR-B007', 'ACE-R01, ACE-R02, ACE-R06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'd9bdcefa629929dc05e2b3ef1bd615467e11a442f47a518dc6a424b4f315803e');
