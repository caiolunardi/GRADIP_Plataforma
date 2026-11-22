-- =====================================================================
-- MIGRATION 0046_ace_admissoes_gmail.sql · GRADIP Plataforma · banco, pacote P3
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/46_ace.sql (sha256 811dbe450cd51b53745911d7ff310c463216c3d17f7d72c4431e91438ba41ba9).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ace_admissoes
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Admissão de uma conta Gmail pessoal pela equipe (D-048): o e-mail verificado que pode entrar e a pessoa ou a unidade a que a conta fica vinculada. Até o primeiro acesso, a admissão não tem conta; no primeiro login válido, o Worker grava a conta criada (identidade_id), que fixa o sujeito Google. Uma admissão serve a uma conta só e não é reaproveitada.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Admissão usada fica, porque explica de onde veio o vínculo da conta.
-- @origem Novo (mandato 12). No legado não há conta fora do domínio institucional.
-- @consumidores Worker (login pela rota do Gmail, guarda do ACE.SESSAO.INICIAR), Gestor de acessos.
-- @alteracao Inserção por ACE.ADMISSAO.CONCEDER; identidade_id e consumida_em no primeiro acesso (ACE.SESSAO.INICIAR); revogada_em por ACE.ADMISSAO.REVOGAR, que também bloqueia a conta, se já existir; pessoa_id na incorporação do cadastro (DP-26), só enquanto não usada.
-- @exclusao Não.
CREATE TABLE ace_admissoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  email TEXT NOT NULL CHECK (length(email) BETWEEN 11 AND 74 AND email = lower(email) AND email = trim(email) AND email GLOB '?*@gmail.com' AND email NOT GLOB '*@*@*' AND email NOT GLOB '*[ ]*'), -- N2 | E-mail @gmail.com admitido, como o Google o devolve no token (minúsculas; pontos e "+" não são normalizados).
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa a que a conta fica vinculada.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N1 | Unidade, para conta de setor (DP-02: só lê).
  admitida_em TEXT NOT NULL CHECK (admitida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Admissão (UTC), pelo relógio do banco.
  admitida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem admitiu; NULL só na admissão inicial pelo procedimento de manutenção (GOVERNANCA.md, seção 6).
  identidade_id TEXT NULL REFERENCES ace_identidades (id), -- N1 | Conta criada no primeiro acesso; fixa o sujeito Google. NULL até lá.
  consumida_em TEXT NULL CHECK (consumida_em IS NULL OR consumida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeiro acesso (UTC).
  revogada_em TEXT NULL CHECK (revogada_em IS NULL OR revogada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Revogação (UTC); revogada, não admite mais ninguém.
  revogada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem revogou.
  motivo_revogacao TEXT NULL CHECK (motivo_revogacao IS NULL OR length(motivo_revogacao) <= 300), -- N1 | Motivo da revogação.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((pessoa_id IS NULL) <> (unidade_id IS NULL)),
  CHECK ((identidade_id IS NULL) = (consumida_em IS NULL)),
  CHECK ((revogada_em IS NULL) = (motivo_revogacao IS NULL))
);
CREATE UNIQUE INDEX ace_admissoes_email_vigente ON ace_admissoes (email) WHERE revogada_em IS NULL; -- Uma admissão vigente por e-mail.
CREATE UNIQUE INDEX ace_admissoes_identidade ON ace_admissoes (identidade_id) WHERE identidade_id IS NOT NULL; -- Uma conta por admissão e uma admissão por conta.
CREATE INDEX ace_admissoes_pessoa ON ace_admissoes (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira; incorporação do cadastro (DP-26).
CREATE INDEX ace_admissoes_unidade ON ace_admissoes (unidade_id) WHERE unidade_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ace_admissoes_admitida_por ON ace_admissoes (admitida_por_pessoa_id) WHERE admitida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ace_admissoes_revogada_por ON ace_admissoes (revogada_por_pessoa_id) WHERE revogada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed operações da admissão. O Gestor de acessos (ace.ADMINISTRADOR) recebe
-- as duas, como as outras operações de perfil do módulo (0004).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('ACE.ADMISSAO.CONCEDER', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Admite uma conta @gmail.com pelo e-mail verificado e diz a pessoa ou a unidade a que ela fica vinculada no primeiro acesso.', '0.1.0', 1),
  ('ACE.ADMISSAO.REVOGAR', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Revoga a admissão; se a conta já entrou, bloqueia a conta e encerra as sessões dela.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('ace', 'ADMINISTRADOR', 'ACE.ADMISSAO.CONCEDER'),
  ('ace', 'ADMINISTRADOR', 'ACE.ADMISSAO.REVOGAR');
-- A descrição do login da 0004 dizia que conta fora do domínio institucional
-- é recusada; com a D-048 ela entra pela rota do Gmail, se admitida.
UPDATE ace_operacoes SET descricao = 'Valida o token Google no servidor e abre sessão: conta de domínio Workspace permitido ou conta @gmail.com admitida (ace_admissoes); as demais são recusadas.' WHERE codigo = 'ACE.SESSAO.INICIAR';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0046_ace_admissoes_gmail.sql', 'ace', 'EXPANSAO', 0, 'Acrescenta a admissão de contas Gmail (ace_admissoes) e as operações ACE.ADMISSAO.CONCEDER e ACE.ADMISSAO.REVOGAR, para que uma conta @gmail.com só entre nos portais depois de admitida pela equipe, com o sujeito Google fixado no primeiro acesso (D-048, mandato 12).', 'ADR-B007', 'ACE-R01, ACE-R06, ACE-R07', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'f2157cd3fc20072fc6820129fcfc217537033ef2ddea2b3fbbd9fc0b01ab3b7e');
