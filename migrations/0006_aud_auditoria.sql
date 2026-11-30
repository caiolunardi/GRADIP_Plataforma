-- =====================================================================
-- MIGRATION 0006_aud_auditoria.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/06_aud.sql (sha256 7952fca14f80eca6806fd8488c82987761b51c2b50c58a6cd9239c8cb517a54d).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela aud_eventos
-- @dominio Transversal — Auditoria
-- @modulo aud
-- @finalidade Quem fez o quê, quando, por qual canal e com que resultado: toda operação de alteração, toda recusa de acesso, toda leitura de dado restrito de outra pessoa e toda manutenção. Uma linha por execução de operação.
-- @classe N1
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Nada é apagado automaticamente (AUD-R07). O evento não guarda nome, Nº USP nem e-mail de aluno: o id leva ao registro (ADR-B005); termos de busca só se a DP-10 os mantiver.
-- @origem Abas EVENTOS_<ANO> das planilhas de auditoria do legado (AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES). As planilhas antigas ficam arquivadas no Drive (recomendação de DP-12).
-- @consumidores Leitores com perfil de aud, conferência do selo, módulos (linha do tempo de uma entidade).
-- @alteracao Só inserção, sempre pelo Worker, no mesmo batch da operação (AUD-R01, AUD-R02). Nenhuma atualização.
-- @exclusao Nunca (gatilho aud_eventos_sem_exclusao).
CREATE TABLE aud_eventos (
  seq INTEGER PRIMARY KEY, -- N1 | Número sequencial do evento (base do selo encadeado).
  execucao_id TEXT NOT NULL UNIQUE CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N1 | UUID da execução: a chave de repetição enviada pela página e conferida pelo Worker, ou gerada por ele; liga as linhas do batch e torna a execução idempotente (INTEGRIDADE_E_CONCORRENCIA.md, seção 3).
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da operação no servidor (UTC).
  operacao_codigo TEXT NOT NULL REFERENCES ace_operacoes (codigo), -- N0 | Operação executada (MODULO.OBJETO.ACAO).
  resultado TEXT NOT NULL CHECK (resultado IN ('SUCESSO', 'RECUSADO', 'CONFLITO', 'NEGADO', 'FALHA')), -- N1 | Como no legado: RECUSADO (validação), CONFLITO (alguém mudou antes), NEGADO (sem permissão); FALHA = erro do sistema.
  motivo_codigo TEXT NULL CHECK (motivo_codigo IS NULL OR (length(motivo_codigo) <= 60 AND motivo_codigo NOT GLOB '*[^A-Z0-9_]*')), -- N1 | Código do motivo de recusa ou falha (ex.: VERSAO_DESATUALIZADA, PRAZO_ENCERRADO).
  ator_identidade_id TEXT NULL REFERENCES ace_identidades (id), -- N1 | Conta que agiu; NULL = rotina do sistema ou migração.
  ator_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa por trás da conta no momento do evento.
  perfil_codigo TEXT NULL CHECK (perfil_codigo IS NULL OR length(perfil_codigo) <= 40), -- N1 | Perfil usado (o legado registra o perfil em cada linha).
  sessao_id TEXT NULL REFERENCES ace_sessoes (id), -- N1 | Sessão da requisição.
  canal TEXT NOT NULL CHECK (canal IN ('API', 'ADAPTADOR', 'ROTINA_AGENDADA', 'MIGRACAO', 'MANUTENCAO', 'REACAO')), -- N1 | Por onde veio. MANUTENCAO = intervenção registrada pelo procedimento de manutenção direta (GOVERNANCA.md, seção 6). REACAO = reação depois do batch de um fato de outro módulo (ARQUITETURA.md, seção 4, R5).
  causa_execucao_id TEXT NULL REFERENCES aud_eventos (execucao_id), -- N1 | Execução do fato que provocou esta reação; só no canal REACAO (INTEGRIDADE_E_CONCORRENCIA.md, seção 3.1).
  entidade_tabela TEXT NULL CHECK (entidade_tabela IS NULL OR (length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela NOT GLOB '*[^a-z0-9_]*')), -- N0 | Tabela da entidade principal afetada ou lida.
  entidade_id TEXT NULL CHECK (entidade_id IS NULL OR length(entidade_id) BETWEEN 1 AND 64), -- N1 | Chave da entidade.
  impressao_conteudo TEXT NULL CHECK (impressao_conteudo IS NULL OR (length(impressao_conteudo) = 64 AND impressao_conteudo NOT GLOB '*[^0-9a-f]*')), -- N1 | Impressão digital do conteúdo pedido nesta execução (HMAC-SHA-256 do conteúdo canônico, I-1), copiada da marca. Repetir a execução com outra impressão é recusado (CONTEUDO_DIVERGENTE), sem devolver o resultado registrado.
  detalhe_json TEXT NULL CHECK (detalhe_json IS NULL OR (json_valid(detalhe_json) AND length(detalhe_json) <= 4000)), -- N1 | Detalhes estruturados sem dado pessoal (contagens, códigos, versão anterior). Termos de busca só se a decisão DP-10 confirmar.
  CHECK ((entidade_tabela IS NULL) = (entidade_id IS NULL)),
  CHECK (ator_identidade_id IS NOT NULL OR canal IN ('ROTINA_AGENDADA', 'MIGRACAO', 'MANUTENCAO', 'ADAPTADOR', 'REACAO')),
  CHECK ((canal = 'REACAO') = (causa_execucao_id IS NOT NULL))
);
CREATE INDEX aud_eventos_entidade ON aud_eventos (entidade_tabela, entidade_id); -- Linha do tempo de um registro.
CREATE INDEX aud_eventos_ator ON aud_eventos (ator_pessoa_id, ocorrido_em); -- O que uma pessoa fez; chave estrangeira.
CREATE INDEX aud_eventos_ocorrido ON aud_eventos (ocorrido_em); -- Consulta por período e consolidação diária.
CREATE INDEX aud_eventos_operacao ON aud_eventos (operacao_codigo, ocorrido_em); -- Chave estrangeira; relatórios por operação (ex.: leituras de dado restrito).
CREATE INDEX aud_eventos_identidade ON aud_eventos (ator_identidade_id, seq) WHERE ator_identidade_id IS NOT NULL; -- Chave estrangeira; o que uma conta fez (investigação de conta comprometida).
CREATE INDEX aud_eventos_sessao ON aud_eventos (sessao_id) WHERE sessao_id IS NOT NULL; -- Chave estrangeira; eventos de uma sessão.
CREATE INDEX aud_eventos_causa ON aud_eventos (causa_execucao_id) WHERE causa_execucao_id IS NOT NULL; -- Chave estrangeira; reações provocadas por uma execução.

-- @tabela aud_alteracoes
-- @dominio Transversal — Auditoria
-- @modulo aud
-- @finalidade Antes e depois de cada campo alterado por um evento. Valor de campo N3 nunca é copiado; campo estruturado de identificação de aluno (nome, Nº USP, e-mail) também não, como no legado para esses campos (AUD-R04): fica só a marca de que mudou. Texto livre é a DP-21.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). O expurgo apaga os valores e preenche expurgado_em; a linha e o evento ficam.
-- @origem Abas ALTERACOES_<ANO> do legado (antes e depois de cada campo). Texto de observações antes e depois é gravado por decisão de 22/10/2026 para Habilitações (AUD-R05); a extensão aos demais módulos é a decisão DP-21.
-- @consumidores Leitores com perfil de aud; histórico de revisões dos módulos.
-- @alteracao Só inserção no mesmo batch do evento; a única atualização permitida é o expurgo de valores.
-- @exclusao Nunca.
CREATE TABLE aud_alteracoes (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  evento_seq INTEGER NOT NULL REFERENCES aud_eventos (seq), -- N1 | Evento a que a alteração pertence.
  tabela TEXT NOT NULL CHECK (length(tabela) BETWEEN 4 AND 64 AND tabela NOT GLOB '*[^a-z0-9_]*'), -- N0 | Tabela alterada.
  registro_id TEXT NOT NULL CHECK (length(registro_id) BETWEEN 1 AND 120), -- N1 | Chave do registro (chave composta serializada com "|").
  campo TEXT NOT NULL CHECK (length(campo) BETWEEN 1 AND 64 AND campo NOT GLOB '*[^a-z0-9_]*'), -- N0 | Coluna alterada.
  operacao_registro TEXT NOT NULL CHECK (operacao_registro IN ('INCLUSAO', 'ALTERACAO', 'EXCLUSAO')), -- N0 | O que aconteceu com o registro.
  valor_anterior TEXT NULL CHECK (valor_anterior IS NULL OR length(valor_anterior) <= 4000), -- N2 | Valor antes (texto); NULL em inclusão, omitido ou expurgado.
  valor_novo TEXT NULL CHECK (valor_novo IS NULL OR length(valor_novo) <= 4000), -- N2 | Valor depois (texto); NULL em exclusão, omitido ou expurgado.
  valor_omitido INTEGER NOT NULL DEFAULT 0 CHECK (valor_omitido IN (0, 1)), -- N0 | 1 = campo N3 ou de identificação de aluno: só a marca de alteração.
  expurgado_em TEXT NULL CHECK (expurgado_em IS NULL OR expurgado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando os valores foram apagados pelo prazo de guarda.
  CHECK (valor_omitido = 0 OR (valor_anterior IS NULL AND valor_novo IS NULL)),
  CHECK (expurgado_em IS NULL OR (valor_anterior IS NULL AND valor_novo IS NULL))
);
CREATE INDEX aud_alteracoes_evento ON aud_alteracoes (evento_seq); -- Chave estrangeira; alterações de um evento.
CREATE INDEX aud_alteracoes_registro ON aud_alteracoes (tabela, registro_id); -- Histórico de um registro.

-- @tabela aud_selos
-- @dominio Transversal — Auditoria
-- @modulo aud
-- @finalidade Selo encadeado dos eventos: hash SHA-256 de cada evento (com o resumo das suas alterações) somado ao hash do anterior. Calculado por rotina agendada no Worker, em ordem de seq, para não depender de função criptográfica dentro do SQL.
-- @classe N1
-- @retencao Permanente enquanto existir o evento.
-- @origem Colunas seq, hash e hash_alteracoes das abas EVENTOS do legado; verificarIntegridadeAuditoria refaz a corrente (AUD-R03).
-- @consumidores AUD.SELO.CONFERIR, exportação de âncoras.
-- @alteracao Só inserção, pela operação AUD.SELO.GERAR.
-- @exclusao Nunca.
CREATE TABLE aud_selos (
  evento_seq INTEGER NOT NULL PRIMARY KEY REFERENCES aud_eventos (seq), -- N1 | Evento selado.
  hash_anterior TEXT NOT NULL CHECK (length(hash_anterior) = 64 AND hash_anterior NOT GLOB '*[^0-9a-f]*'), -- N1 | Hash do evento anterior; 64 zeros no primeiro.
  hash_alteracoes TEXT NOT NULL CHECK (length(hash_alteracoes) = 64 AND hash_alteracoes NOT GLOB '*[^0-9a-f]*'), -- N1 | Resumo das linhas de aud_alteracoes do evento, calculado antes de qualquer expurgo.
  hash TEXT NOT NULL UNIQUE CHECK (length(hash) = 64 AND hash NOT GLOB '*[^0-9a-f]*'), -- N1 | SHA-256(formato canônico do evento + hash_alteracoes + hash_anterior).
  formato TEXT NOT NULL CHECK (formato GLOB 'aud-selo/[0-9]*' AND length(formato) <= 20), -- N0 | Versão do formato canônico (aud-selo/1 nesta proposta; INTEGRIDADE_E_CONCORRENCIA.md, seção 7). Formato novo não exige reconstruir a tabela.
  selado_em TEXT NOT NULL CHECK (selado_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante do cálculo (UTC).
);

-- @tabela aud_ancoras
-- @dominio Transversal — Auditoria
-- @modulo aud
-- @finalidade Registro das âncoras: o hash do último evento selado copiado periodicamente para fora do banco, de modo que uma restauração do banco ou uma edição direta não consiga reescrever a corrente sem deixar rastro. Adoção depende de DP-09.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo.
-- @consumidores AUD.SELO.CONFERIR.
-- @alteracao Inserção ao criar a tarefa de exportação; conclusão pela tarefa.
-- @exclusao Nunca.
CREATE TABLE aud_ancoras (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  evento_seq INTEGER NOT NULL UNIQUE REFERENCES aud_selos (evento_seq), -- N1 | Evento cujo hash foi exportado.
  hash TEXT NOT NULL CHECK (length(hash) = 64 AND hash NOT GLOB '*[^0-9a-f]*'), -- N1 | Cópia do hash exportado.
  tarefa_id TEXT NOT NULL UNIQUE REFERENCES int_tarefas (id), -- N1 | Tarefa AUD.ANCORA.EXPORTAR.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Criação (UTC).
);

-- @tabela aud_navegacao
-- @dominio Transversal — Auditoria
-- @modulo aud
-- @finalidade Eventos de uso enviados pela página (tela aberta, ajuda consultada, aparência), separados da auditoria administrativa: sem selo, com prazo de guarda próprio. Só existe se a decisão DP-10 mantiver na plataforma o "tudo é registrado" do legado.
-- @classe N1
-- @retencao Curta, A VALIDAR INSTITUCIONALMENTE (DP-10, DP-11).
-- @origem Eventos de origem "navegador" do legado (Navegação, Ajuda, Sistemas), enviados em lotes de até 50.
-- @consumidores Consolidação de uso, melhoria da interface, aberturas da tela das secretarias no painel de auditoria da grade (GH.AUDITORIA.CONSULTAR, GH-R14).
-- @alteracao Só inserção, pela operação AUD.NAVEGACAO.REGISTRAR. A identidade vem da sessão, nunca da página (AUD-R09).
-- @exclusao Pela rotina de limpeza, depois do prazo.
CREATE TABLE aud_navegacao (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  recebido_em TEXT NOT NULL CHECK (recebido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Chegada ao servidor (UTC).
  ocorrido_em TEXT NULL CHECK (ocorrido_em IS NULL OR ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Hora informada pela página (informativa).
  sessao_id TEXT NOT NULL REFERENCES ace_sessoes (id), -- N1 | Sessão do envio.
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo da tela.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_.]*'), -- N0 | Código do evento de página (ex.: TELA.ABRIR, AJUDA.FAQ).
  tela TEXT NULL CHECK (tela IS NULL OR length(tela) <= 80), -- N0 | Tela ou seção.
  detalhe_json TEXT NULL CHECK (detalhe_json IS NULL OR (json_valid(detalhe_json) AND length(detalhe_json) <= 1000)) -- N1 | Detalhes sem dado pessoal (largura da tela, aparência).
);
CREATE INDEX aud_navegacao_sessao ON aud_navegacao (sessao_id); -- Chave estrangeira; eventos de uma sessão.
CREATE INDEX aud_navegacao_recebido ON aud_navegacao (recebido_em); -- Consolidação e limpeza por data.
CREATE INDEX aud_navegacao_modulo ON aud_navegacao (modulo_codigo); -- Chave estrangeira.

-- Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a
-- garantia fica no Worker (único escritor) e na conferência do selo.
CREATE TRIGGER aud_eventos_sem_alteracao BEFORE UPDATE ON aud_eventos
BEGIN SELECT RAISE(ABORT, 'aud_eventos aceita só inclusão'); END;
CREATE TRIGGER aud_eventos_sem_exclusao BEFORE DELETE ON aud_eventos
BEGIN SELECT RAISE(ABORT, 'aud_eventos aceita só inclusão'); END;
CREATE TRIGGER aud_selos_sem_alteracao BEFORE UPDATE ON aud_selos
BEGIN SELECT RAISE(ABORT, 'aud_selos aceita só inclusão'); END;
CREATE TRIGGER aud_selos_sem_exclusao BEFORE DELETE ON aud_selos
BEGIN SELECT RAISE(ABORT, 'aud_selos aceita só inclusão'); END;
CREATE TRIGGER aud_alteracoes_so_expurgo BEFORE UPDATE ON aud_alteracoes
WHEN NOT (NEW.expurgado_em IS NOT NULL AND OLD.expurgado_em IS NULL
          AND NEW.valor_anterior IS NULL AND NEW.valor_novo IS NULL
          AND NEW.id = OLD.id AND NEW.evento_seq = OLD.evento_seq
          AND NEW.tabela = OLD.tabela AND NEW.registro_id = OLD.registro_id
          AND NEW.campo = OLD.campo AND NEW.operacao_registro = OLD.operacao_registro
          AND NEW.valor_omitido = OLD.valor_omitido)
BEGIN SELECT RAISE(ABORT, 'aud_alteracoes aceita só o expurgo de valores'); END;
CREATE TRIGGER aud_alteracoes_sem_exclusao BEFORE DELETE ON aud_alteracoes
BEGIN SELECT RAISE(ABORT, 'aud_alteracoes aceita só inclusão'); END;

-- @seed operações e perfis do módulo aud.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('aud', 'LEITOR', 'Leitor da auditoria', 'Consulta eventos e alterações. No legado, só a conta institucional abre a auditoria (decisão 5 de 20/10/2026); a lista de quem recebe este perfil é decisão do responsável.', 1),
  ('aud', 'ADMINISTRADOR', 'Administrador da auditoria', 'Confere o selo e executa o expurgo aprovado.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('AUD.EVENTOS.CONSULTAR', 'aud', 'LEITURA', 'PERFIL', 'ALTA', 1, 'Consulta eventos e alterações da auditoria.', '0.1.0', 1),
  ('AUD.SELO.GERAR', 'aud', 'MANUTENCAO', 'SISTEMA', 'MEDIA', 0, 'Rotina agendada que sela, em ordem, os eventos ainda sem selo.', '0.1.0', 1),
  ('AUD.SELO.CONFERIR', 'aud', 'MANUTENCAO', 'PERFIL', 'MEDIA', 0, 'Refaz a corrente de hashes e compara com as âncoras; aponta o primeiro evento divergente.', '0.1.0', 1),
  ('AUD.ANCORA.CRIAR', 'aud', 'MANUTENCAO', 'SISTEMA', 'MEDIA', 0, 'Rotina agendada que cria a tarefa de exportar o hash mais recente.', '0.1.0', 1),
  ('AUD.EXPURGO.EXECUTAR', 'aud', 'MANUTENCAO', 'PERFIL', 'ALTA', 0, 'Apaga valores de aud_alteracoes vencidos pelo prazo de guarda aprovado (só existe depois de DP-11).', '0.1.0', 0),
  ('AUD.NAVEGACAO.REGISTRAR', 'aud', 'ACESSO', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Recebe lote de eventos de página (até 50), com a identidade tirada da sessão.', '0.1.0', 1),
  ('AUD.MANUTENCAO.REGISTRAR', 'aud', 'MANUTENCAO', 'SISTEMA', 'ALTA', 0, 'Registro obrigatório de intervenção direta no banco (console ou migration), feito pelo procedimento de manutenção.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'aud', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'aud' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'aud', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'aud' AND exige = 'PERFIL' AND natureza = 'LEITURA';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0006_aud_auditoria.sql', 'aud', 'CRIACAO', 0, 'Cria o módulo aud (Auditoria) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/06_aud.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'c3639b52cc32714cedf6221fe435032621049f186fcf3efa4d06a817d4d0c01a');
