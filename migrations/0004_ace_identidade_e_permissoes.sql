-- =====================================================================
-- MIGRATION 0004_ace_identidade_e_permissoes.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/04_ace.sql (sha256 1bd0f67a9202b2f46f49ff9d8920a1a9e6a75c96ff9b7a191698bf822929c868).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ace_identidades
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Contas Google que já entraram na plataforma, identificadas pelo sujeito do token (claim sub), com o vínculo a uma pessoa ou, no caso das contas de setor, a uma unidade.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Identidade referenciada pela auditoria não é apagada.
-- @origem Novo. No legado a identidade é Session.getActiveUser().getEmail(); as contas de setor são as linhas TIPO = SETOR de SERVIDORES.
-- @consumidores ace_sessoes, aud_eventos (ator), sol_solicitacoes (quem enviou).
-- @alteracao Criada no primeiro login (ACE.SESSAO.INICIAR); vínculo manual e bloqueio pelas operações ACE.IDENTIDADE.VINCULAR e ACE.IDENTIDADE.BLOQUEAR.
-- @exclusao Não.
CREATE TABLE ace_identidades (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador interno (UUID).
  provedor TEXT NOT NULL CHECK (provedor IN ('GOOGLE')), -- N0 | Provedor de identidade. Só Google nesta proposta (decisão D-013 da plataforma).
  sujeito TEXT NOT NULL CHECK (length(sujeito) BETWEEN 1 AND 255), -- N2 | Claim sub do token: identificador estável da conta, que não muda se o e-mail mudar.
  email_login TEXT NOT NULL CHECK (length(email_login) BETWEEN 6 AND 254 AND email_login = lower(email_login)), -- N2 | E-mail verificado do último login.
  dominio_hospedado TEXT NULL CHECK (dominio_hospedado IS NULL OR length(dominio_hospedado) <= 253), -- N1 | Claim hd (domínio Google Workspace) do último login.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa dona da conta.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N1 | Unidade dona da conta de setor (não é pessoa).
  vinculacao TEXT NOT NULL CHECK (vinculacao IN ('PENDENTE', 'AUTOMATICA', 'MANUAL')), -- N1 | PENDENTE: sem pessoa nem unidade; AUTOMATICA: e-mail verificado igual a um único pes_emails; MANUAL: decidido pela equipe.
  primeiro_acesso_em TEXT NOT NULL CHECK (primeiro_acesso_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeiro login (UTC).
  ultimo_acesso_em TEXT NOT NULL CHECK (ultimo_acesso_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Último login (UTC); gravado no login, não a cada requisição.
  bloqueada_em TEXT NULL CHECK (bloqueada_em IS NULL OR bloqueada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Bloqueio da conta na plataforma (não afeta a conta Google).
  bloqueio_motivo TEXT NULL CHECK (bloqueio_motivo IS NULL OR length(bloqueio_motivo) <= 300), -- N1 | Motivo do bloqueio.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK (pessoa_id IS NULL OR unidade_id IS NULL),
  CHECK ((vinculacao = 'PENDENTE') = (pessoa_id IS NULL AND unidade_id IS NULL)),
  CHECK ((bloqueada_em IS NULL) = (bloqueio_motivo IS NULL))
);
CREATE UNIQUE INDEX ace_identidades_sujeito ON ace_identidades (provedor, sujeito); -- Uma linha por conta Google.
CREATE INDEX ace_identidades_pessoa ON ace_identidades (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira; contas de uma pessoa.
CREATE INDEX ace_identidades_unidade ON ace_identidades (unidade_id) WHERE unidade_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ace_identidades_email ON ace_identidades (email_login); -- Localizar a conta pelo e-mail (atendimento, revogação).

-- @tabela ace_sessoes
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Sessões abertas pelo Worker depois de validar o token Google. O navegador guarda só um token aleatório em cookie HttpOnly; o banco guarda o resumo SHA-256 dele.
-- @classe N4
-- @retencao Técnica: sessões encerradas ou expiradas podem ser apagadas depois do prazo de guarda (A VALIDAR INSTITUCIONALMENTE, DP-11); a auditoria guarda o essencial.
-- @origem Novo (no Apps Script a sessão é do Google).
-- @consumidores Worker (toda requisição autenticada), aud_eventos (sessão do evento).
-- @alteracao Criada no login; encerrada na saída, na expiração, na revogação de perfil ou no bloqueio da identidade.
-- @exclusao Permitida pela rotina de limpeza, só para sessões encerradas há mais do que o prazo de guarda e não referenciadas pela auditoria.
CREATE TABLE ace_sessoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador da sessão (UUID), citado na auditoria.
  identidade_id TEXT NOT NULL REFERENCES ace_identidades (id), -- N1 | Conta dona da sessão.
  token_hash TEXT NOT NULL UNIQUE CHECK (length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*'), -- N4 | SHA-256 do token do cookie. O token nunca é gravado.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Abertura (UTC).
  expira_em TEXT NOT NULL CHECK (expira_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Expiração absoluta (UTC).
  ultimo_uso_em TEXT NOT NULL CHECK (ultimo_uso_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Último uso, gravado no máximo uma vez a cada poucos minutos para poupar escritas.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Encerramento (UTC); NULL = ativa até expirar.
  motivo_encerramento TEXT NULL CHECK (motivo_encerramento IS NULL OR motivo_encerramento IN ('SAIDA', 'EXPIRACAO', 'REVOGACAO', 'BLOQUEIO')), -- N1 | Por que acabou.
  CHECK (criada_em < expira_em),
  CHECK ((encerrada_em IS NULL) = (motivo_encerramento IS NULL))
);
CREATE INDEX ace_sessoes_identidade ON ace_sessoes (identidade_id); -- Chave estrangeira; encerrar todas as sessões de uma conta.
CREATE INDEX ace_sessoes_expira ON ace_sessoes (expira_em) WHERE encerrada_em IS NULL; -- Limpeza de sessões vencidas.

-- @tabela ace_operacoes
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Catálogo das operações da API (MODULO.OBJETO.ACAO). Cada operação diz o que exige (público, conta institucional, perfil ou sistema), a natureza e a criticidade. O mesmo código identifica o evento na auditoria.
-- @classe N0
-- @retencao Permanente; operação descontinuada fica com ativa = 0 e nunca tem o código reaproveitado (regra AUD-R08, herdada do legado).
-- @origem Códigos OBJETO.ACAO do dicionário da auditoria do legado (docs/auditoria/MODELO.md, seção 4), acrescidos do prefixo do módulo.
-- @consumidores Worker (autorização), aud_eventos, ace_perfil_operacoes, documentação dos módulos.
-- @alteracao Só por migration, junto com o código que implementa a operação.
-- @exclusao Nunca.
CREATE TABLE ace_operacoes (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 5 AND 80 AND codigo GLOB '?*.?*.?*' AND codigo NOT GLOB '*[^A-Z0-9_.]*'), -- N0 | MODULO.OBJETO.ACAO, em maiúsculas.
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo dono da operação.
  natureza TEXT NOT NULL CHECK (natureza IN ('LEITURA', 'ALTERACAO', 'ACESSO', 'MANUTENCAO', 'INTEGRACAO')), -- N0 | Classe da operação (a auditoria do legado separa Acesso, Leitura, Alteração e Manutenção).
  exige TEXT NOT NULL CHECK (exige IN ('PUBLICO', 'CONTA_INSTITUCIONAL', 'PERFIL', 'SISTEMA')), -- N0 | PUBLICO: sem login; CONTA_INSTITUCIONAL: qualquer conta do domínio, sobre os próprios dados; PERFIL: atribuição ativa com a operação; SISTEMA: só rotinas internas e o adaptador.
  criticidade TEXT NOT NULL CHECK (criticidade IN ('BAIXA', 'MEDIA', 'ALTA')), -- N0 | Como no legado: alteração e recusa de acesso são altas.
  le_dado_restrito INTEGER NOT NULL DEFAULT 0 CHECK (le_dado_restrito IN (0, 1)), -- N0 | 1 = a leitura mostra dado N2/N3 de outra pessoa e sempre gera evento de auditoria.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 500), -- N0 | O que a operação faz.
  desde TEXT NOT NULL CHECK (desde GLOB '[0-9]*.[0-9]*.[0-9]*'), -- N0 | Versão do contrato do módulo em que surgiu.
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)), -- N0 | 0 = descontinuada (o código continua reservado).
  CHECK (codigo GLOB upper(modulo_codigo) || '.*'),
  CHECK (exige <> 'PUBLICO' OR natureza IN ('LEITURA', 'ACESSO'))
);
CREATE INDEX ace_operacoes_modulo ON ace_operacoes (modulo_codigo); -- Chave estrangeira; operações de um módulo.

-- @tabela ace_perfis
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Perfis de acesso de cada módulo. Mantém o par LEITOR/ADMINISTRADOR do legado e permite perfis próprios de um módulo.
-- @classe N0
-- @retencao Permanente.
-- @origem Abas de permissão do legado (PERMISSOES_DE_ACESSO: PESSOAS_IPUSP, GERENCIADOR_HABILITACOES, EMISSAO_DIPLOMAS, ESTRUTURA_CURRICULAR; PAINEL_SERVIDORES), coluna Perfil (LEITOR ou ADMINISTRADOR).
-- @consumidores ace_perfil_operacoes, ace_atribuicoes.
-- @alteracao Só por migration (natureza DADOS_REFERENCIA).
-- @exclusao Nunca; perfil em desuso fica com ativo = 0.
CREATE TABLE ace_perfis (
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo a que o perfil pertence.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do perfil (ex.: LEITOR, ADMINISTRADOR).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 120), -- N0 | Nome do perfil.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 500), -- N0 | O que o perfil permite.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = não aceita novas atribuições.
  PRIMARY KEY (modulo_codigo, codigo)
);

-- @tabela ace_perfil_operacoes
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Operações permitidas a cada perfil. Um perfil pode incluir operação de outro módulo quando a tela de um módulo executa operação de outro (ex.: fila de identificação do módulo Pessoas, que decide solicitações).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo; no legado a regra está no código (LEITOR vê, ADMINISTRADOR grava).
-- @consumidores Worker (autorização).
-- @alteracao Só por migration.
-- @exclusao Por migration, quando o perfil deixa de ter a operação (fica na auditoria do esquema).
CREATE TABLE ace_perfil_operacoes (
  modulo_codigo TEXT NOT NULL, -- N0 | Módulo do perfil.
  perfil_codigo TEXT NOT NULL, -- N0 | Perfil.
  operacao_codigo TEXT NOT NULL REFERENCES ace_operacoes (codigo), -- N0 | Operação permitida.
  PRIMARY KEY (modulo_codigo, perfil_codigo, operacao_codigo),
  FOREIGN KEY (modulo_codigo, perfil_codigo) REFERENCES ace_perfis (modulo_codigo, codigo)
);
CREATE INDEX ace_perfil_operacoes_operacao ON ace_perfil_operacoes (operacao_codigo); -- Chave estrangeira; quem pode executar uma operação.

-- @tabela ace_atribuicoes
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Quem tem qual perfil em qual módulo, desde quando e até quando. Atribuição é dada a uma pessoa (nunca a um e-mail solto) ou, se a decisão DP-02 permitir, a uma conta de setor.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Atribuição revogada não é apagada: é a prova de quem podia fazer o quê.
-- @origem Abas de permissão do legado: N. USP, Nome, e-mail, Observação, Perfil. No legado, e-mail repetido fica com o menor perfil e coringa ou grupo não dá acesso (regras ACE-R03 e ACE-R04).
-- @consumidores Worker (autorização), saudação da equipe (observação), auditoria.
-- @alteracao ACE.ATRIBUICAO.CONCEDER e ACE.ATRIBUICAO.REVOGAR, auditadas. A revogação encerra as sessões da pessoa na mesma transação (ACE-R06).
-- @exclusao Não.
CREATE TABLE ace_atribuicoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa que recebe o perfil.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N1 | Conta de setor que recebe o perfil (só se DP-02 permitir).
  modulo_codigo TEXT NOT NULL, -- N0 | Módulo.
  perfil_codigo TEXT NOT NULL, -- N0 | Perfil no módulo.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 200), -- N1 | Função ou cargo exibido na saudação (coluna Observação do legado).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início da validade (UTC).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim planejado (UTC); NULL = sem prazo.
  concedida_em TEXT NOT NULL CHECK (concedida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da concessão (UTC).
  concedida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem concedeu; NULL apenas na migração.
  revogada_em TEXT NULL CHECK (revogada_em IS NULL OR revogada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Revogação (UTC); NULL = vigente.
  revogada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem revogou.
  motivo_revogacao TEXT NULL CHECK (motivo_revogacao IS NULL OR length(motivo_revogacao) <= 300), -- N1 | Motivo da revogação.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  FOREIGN KEY (modulo_codigo, perfil_codigo) REFERENCES ace_perfis (modulo_codigo, codigo),
  CHECK ((pessoa_id IS NULL) <> (unidade_id IS NULL)),
  CHECK (fim_em IS NULL OR inicio_em < fim_em),
  CHECK ((revogada_em IS NULL) = (revogada_por_pessoa_id IS NULL)),
  CHECK (revogada_em IS NULL OR motivo_revogacao IS NOT NULL)
);
CREATE UNIQUE INDEX ace_atribuicoes_vigente_pessoa ON ace_atribuicoes (pessoa_id, modulo_codigo) WHERE revogada_em IS NULL AND pessoa_id IS NOT NULL; -- Um perfil vigente por pessoa e módulo: acaba com a repetição que o legado resolvia pelo menor perfil.
CREATE UNIQUE INDEX ace_atribuicoes_vigente_unidade ON ace_atribuicoes (unidade_id, modulo_codigo) WHERE revogada_em IS NULL AND unidade_id IS NOT NULL; -- Idem para conta de setor.
CREATE INDEX ace_atribuicoes_perfil ON ace_atribuicoes (modulo_codigo, perfil_codigo); -- Chave estrangeira; quem tem um perfil.
CREATE INDEX ace_atribuicoes_concedida_por ON ace_atribuicoes (concedida_por_pessoa_id) WHERE concedida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ace_atribuicoes_revogada_por ON ace_atribuicoes (revogada_por_pessoa_id) WHERE revogada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed ace_perfis e ace_operacoes dos módulos do núcleo (ins, pes, ace). Os
-- demais módulos registram os seus no próprio arquivo. Códigos de perfil
-- herdados do legado; operações propostas (contrato 0.1.0).
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('ins', 'LEITOR', 'Leitor do cadastro institucional', 'Consulta unidades, cursos, habilitações, serviços e janelas.', 1),
  ('ins', 'ADMINISTRADOR', 'Administrador do cadastro institucional', 'Cadastra unidades, cursos e habilitações e abre ou fecha as janelas dos serviços (papel do Painel dos servidores sobre PERIODOS no legado).', 1),
  ('pes', 'LEITOR', 'Leitor de Pessoas', 'Consulta o cadastro de pessoas, e-mails e vínculos.', 1),
  ('pes', 'ADMINISTRADOR', 'Administrador de Pessoas', 'Corrige o cadastro, incorpora duplicidades e decide a fila de identificação das solicitações (papel do Gerenciador de Pessoas no legado).', 1),
  ('ace', 'LEITOR', 'Leitor de acessos', 'Consulta quem tem qual perfil.', 1),
  ('ace', 'ADMINISTRADOR', 'Gestor de acessos', 'Concede e revoga perfis, vincula e bloqueia contas.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('INS.CADASTROS.CONSULTAR', 'ins', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista unidades, cursos, habilitações, serviços e janelas para a equipe.', '0.1.0', 1),
  ('INS.SERVICOS.CONSULTAR', 'ins', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Mostra ao aluno os serviços e se cada um está aberto (cards do Painel de Solicitações).', '0.1.0', 1),
  ('INS.UNIDADE.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou corrige unidade organizacional.', '0.1.0', 1),
  ('INS.TIPO_UNIDADE.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou desativa tipo de unidade.', '0.1.0', 1),
  ('INS.CURSO.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou corrige curso.', '0.1.0', 1),
  ('INS.HABILITACAO.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou corrige habilitação.', '0.1.0', 1),
  ('INS.PERIODO.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria semestre letivo ou corrige o período de retificação.', '0.1.0', 1),
  ('INS.SERVICO.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria, corrige ou desativa serviço.', '0.1.0', 1),
  ('INS.JANELA.SALVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Abre, corrige ou fecha a janela de um serviço num semestre.', '0.1.0', 1),
  ('PES.PESSOA.BUSCAR', 'pes', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Busca pessoas por nome, Nº USP ou e-mail (a busca roda no servidor; o navegador não recebe o cadastro inteiro).', '0.1.0', 1),
  ('PES.PESSOA.ABRIR', 'pes', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre a ficha de uma pessoa.', '0.1.0', 1),
  ('PES.PESSOA.SALVAR', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria pessoa ou corrige nome, Nº USP ou gênero gramatical.', '0.1.0', 1),
  ('PES.PESSOA.INCORPORAR', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Marca registro duplicado como incorporado a outro e transfere e-mails e vínculos.', '0.1.0', 1),
  ('PES.EMAIL.SALVAR', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Acrescenta e-mail ou troca o principal.', '0.1.0', 1),
  ('PES.EMAIL.REMOVER', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Remove e-mail de uma pessoa.', '0.1.0', 1),
  ('PES.VINCULO.SALVAR', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou corrige vínculo (inclui curso e ingresso do aluno).', '0.1.0', 1),
  ('PES.VINCULO.ENCERRAR', 'pes', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Encerra vínculo com data e motivo.', '0.1.0', 1),
  ('PES.PROPRIO.CONSULTAR', 'pes', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Mostra à pessoa os próprios dados de cadastro.', '0.1.0', 1),
  ('ACE.SESSAO.INICIAR', 'ace', 'ACESSO', 'PUBLICO', 'MEDIA', 0, 'Valida o token Google no servidor e abre sessão; conta fora do domínio institucional é recusada.', '0.1.0', 1),
  ('ACE.SESSAO.ENCERRAR', 'ace', 'ACESSO', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Encerra a própria sessão.', '0.1.0', 1),
  ('ACE.ACESSO.NEGAR', 'ace', 'ACESSO', 'SISTEMA', 'ALTA', 0, 'Evento de recusa: conta sem perfil, perfil sem a operação ou sessão inválida (ACESSO.NEGAR e PERMISSAO.RECUSAR do legado).', '0.1.0', 1),
  ('ACE.ATRIBUICOES.CONSULTAR', 'ace', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Lista quem tem qual perfil.', '0.1.0', 1),
  ('ACE.ATRIBUICAO.CONCEDER', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Concede perfil a uma pessoa.', '0.1.0', 1),
  ('ACE.ATRIBUICAO.REVOGAR', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Revoga perfil e encerra as sessões da pessoa.', '0.1.0', 1),
  ('ACE.IDENTIDADE.VINCULAR', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Vincula manualmente uma conta Google a uma pessoa ou unidade.', '0.1.0', 1),
  ('ACE.IDENTIDADE.BLOQUEAR', 'ace', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Bloqueia ou desbloqueia uma conta na plataforma.', '0.1.0', 1);

-- ADMINISTRADOR recebe todas as operações de perfil do próprio módulo;
-- LEITOR, só as de leitura.
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT modulo_codigo, 'ADMINISTRADOR', codigo FROM ace_operacoes
  WHERE modulo_codigo IN ('ins', 'pes', 'ace') AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT modulo_codigo, 'LEITOR', codigo FROM ace_operacoes
  WHERE modulo_codigo IN ('ins', 'pes', 'ace') AND exige = 'PERFIL' AND natureza = 'LEITURA';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0004_ace_identidade_e_permissoes.sql', 'ace', 'CRIACAO', 0, 'Cria o módulo ace (Acesso) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/04_ace.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6536d06cedef46c4824530f65d542360ee4f6aa9980c2e7607559d458b597d46');
