-- =====================================================================
-- MIGRATION 0083_cha_chamados.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/83_cha.sql (sha256 9272df234ac26e658e2747a2ba1724f465f74c812f3762163164a90cbcead884).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('cha', 'Chamados', 'Atendimento', 'DOMINIO', 'Pedidos de "Outros assuntos": conversa entre quem pede e a equipe, arquivos, notas internas e desfecho, para o que não tem formulário próprio.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/dominios/atendimento/README.md', '2026-12-30T00:00:00.000Z');

-- @tabela ins_dias_sem_expediente
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Dias sem expediente, um calendário só para todos os setores. Sábado e domingo não entram aqui. Usado na conta de dias úteis (PRZ-R03).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Cálculo de prazo do módulo ate; tela Cargos.
-- @alteracao INS.DIAS.GRAVAR, só pelo mestre; retirar preenche retirado_em e não apaga.
-- @exclusao Nunca.
CREATE TABLE ins_dias_sem_expediente (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador.
  dia TEXT NOT NULL CHECK (dia GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N0 | Data no calendário de Brasília.
  descricao TEXT NOT NULL CHECK (length(trim(descricao)) BETWEEN 2 AND 120), -- N0 | Feriado, recesso ou outro motivo institucional.
  cadastrado_em TEXT NOT NULL CHECK (cadastrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC, relógio do banco).
  cadastro_execucao_id TEXT NOT NULL CHECK (length(cadastro_execucao_id) = 36 AND cadastro_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(cadastro_execucao_id, 9, 1) || substr(cadastro_execucao_id, 14, 1) || substr(cadastro_execucao_id, 19, 1) || substr(cadastro_execucao_id, 24, 1) = '----' AND length(replace(cadastro_execucao_id, '-', '')) = 32), -- N0 | Execução que cadastrou; aud_eventos diz quem foi.
  retirado_em TEXT NULL CHECK (retirado_em IS NULL OR retirado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando saiu do calendário; NULL = vale.
  retirada_execucao_id TEXT NULL CHECK (retirada_execucao_id IS NULL OR (length(retirada_execucao_id) = 36 AND retirada_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(retirada_execucao_id, 9, 1) || substr(retirada_execucao_id, 14, 1) || substr(retirada_execucao_id, 19, 1) || substr(retirada_execucao_id, 24, 1) = '----' AND length(replace(retirada_execucao_id, '-', '')) = 32)), -- N0 | Execução que retirou; aud_eventos diz quem foi.
  CHECK ((retirado_em IS NULL) = (retirada_execucao_id IS NULL))
);
CREATE UNIQUE INDEX ins_dias_sem_expediente_dia ON ins_dias_sem_expediente (dia) WHERE retirado_em IS NULL; -- Uma linha em vigor por dia; busca do cálculo de prazo.
CREATE TRIGGER ins_dias_sem_expediente_sem_exclusao BEFORE DELETE ON ins_dias_sem_expediente
BEGIN SELECT RAISE(ABORT, 'ins_dias_sem_expediente não aceita exclusão'); END;

-- @tabela ate_desfechos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Como um atendimento terminou. Fica em cada ciclo, e não no pedido, para que reabrir não troque o que já aconteceu (D-62, CHAMADOS-ARQ-02, seção 3.2).
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 4.3.
-- @consumidores Ciclos, conversa e avaliação.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_desfechos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Texto para a equipe.
  nome_publico TEXT NOT NULL CHECK (length(trim(nome_publico)) BETWEEN 2 AND 80), -- N0 | Texto que quem pediu lê.
  avaliavel INTEGER NOT NULL CHECK (avaliavel IN (0, 1)), -- N0 | 1 = quem pediu pode avaliar (SAT-R02).
  equipe_escolhe INTEGER NOT NULL CHECK (equipe_escolhe IN (0, 1)) -- N0 | 1 = a equipe escolhe ao concluir; 0 = só o sistema grava.
);

-- @tabela ate_ciclos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Cada abertura e cada reabertura de um atendimento, com início, primeira resposta, prazo e conclusão próprios. Reabrir cria o ciclo seguinte; o anterior não muda mais. Vale para qualquer origem; na etapa 2 só os chamados têm ciclo.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seções 5.1 e 13.2).
-- @consumidores Prazo, cobrança, fila, avaliação e relatórios.
-- @alteracao Enquanto aberto, só a primeira resposta, o prazo (pausa ou dia sem expediente, com o valor antigo em ate_prazos_historico) e a conclusão.
-- @exclusao Nunca.
-- @fk_sem_indice (servico_codigo), (desfecho_codigo): o ciclo é lido pelo pedido; nenhuma dessas linhas se apaga.
CREATE TABLE ate_ciclos (
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora, como em ate_itens.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | 1 na abertura; soma 1 a cada reabertura.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço que deu o prazo, no início do ciclo.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Abertura ou reabertura (UTC, relógio do banco).
  prazo_dias INTEGER NULL CHECK (prazo_dias IS NULL OR (typeof(prazo_dias) = 'integer' AND prazo_dias BETWEEN 1 AND 365)), -- N1 | Dias úteis prometidos no início; NULL = segue o calendário da cerimônia, sem data.
  prazo_original TEXT NULL CHECK (prazo_original IS NULL OR prazo_original GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Data prometida no início. Não muda.
  prazo_em TEXT NULL CHECK (prazo_em IS NULL OR prazo_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Data prometida em vigor, depois de pausas e de dias sem expediente. Em pausa, guarda a última.
  primeira_resposta_em TEXT NULL CHECK (primeira_resposta_em IS NULL OR primeira_resposta_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeira mensagem da equipe ou do parecerista neste ciclo.
  encerrado_em TEXT NULL CHECK (encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Conclusão; NULL = ciclo aberto.
  desfecho_codigo TEXT NULL REFERENCES ate_desfechos (codigo), -- N1 | Como terminou.
  reabrir_ate TEXT NULL CHECK (reabrir_ate IS NULL OR reabrir_ate GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Último dia em que responder reabre, com o valor do setor na conclusão.
  PRIMARY KEY (origem, origem_id, numero),
  CHECK ((encerrado_em IS NULL) = (desfecho_codigo IS NULL)),
  CHECK (reabrir_ate IS NULL OR encerrado_em IS NOT NULL),
  CHECK ((prazo_dias IS NULL) = (prazo_original IS NULL) AND (prazo_dias IS NULL) = (prazo_em IS NULL))
);
CREATE UNIQUE INDEX ate_ciclos_aberto ON ate_ciclos (origem, origem_id) WHERE encerrado_em IS NULL; -- Um ciclo aberto por pedido.
CREATE INDEX ate_ciclos_prazo ON ate_ciclos (prazo_em) WHERE encerrado_em IS NULL AND prazo_em IS NOT NULL; -- Prazos abertos: vencimento e recálculo por dia sem expediente.
CREATE INDEX ate_ciclos_encerrado ON ate_ciclos (origem, encerrado_em) WHERE encerrado_em IS NOT NULL; -- Conclusões de um período.
CREATE TRIGGER ate_ciclos_encerrado_nao_muda BEFORE UPDATE ON ate_ciclos WHEN OLD.encerrado_em IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'ciclo encerrado não muda'); END;
CREATE TRIGGER ate_ciclos_inicio_nao_muda BEFORE UPDATE ON ate_ciclos WHEN NEW.origem IS NOT OLD.origem OR NEW.origem_id IS NOT OLD.origem_id OR NEW.numero IS NOT OLD.numero OR NEW.servico_codigo IS NOT OLD.servico_codigo OR NEW.inicio_em IS NOT OLD.inicio_em OR NEW.prazo_dias IS NOT OLD.prazo_dias OR NEW.prazo_original IS NOT OLD.prazo_original OR (OLD.primeira_resposta_em IS NOT NULL AND NEW.primeira_resposta_em IS NOT OLD.primeira_resposta_em)
BEGIN SELECT RAISE(ABORT, 'o início do ciclo e a primeira resposta não mudam'); END;
CREATE TRIGGER ate_ciclos_sem_exclusao BEFORE DELETE ON ate_ciclos
BEGIN SELECT RAISE(ABORT, 'ate_ciclos não aceita exclusão'); END;

-- @tabela ate_pausas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Cada período em que o prazo ficou parado à espera de quem pediu, com os dias úteis que faltavam (PRZ-R07).
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Prazo e relatórios.
-- @alteracao Inserção no começo; o fim é preenchido uma vez.
-- @exclusao Nunca.
CREATE TABLE ate_pausas (
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo pausado.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | Ordem da pausa no ciclo.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando parou (UTC).
  saldo_dias INTEGER NULL CHECK (saldo_dias IS NULL OR (typeof(saldo_dias) = 'integer' AND saldo_dias >= 0)), -- N1 | Dias úteis que faltavam para o prazo; NULL = o prazo já tinha vencido, ou o pedido não tem data.
  saldo_previsao INTEGER NULL CHECK (saldo_previsao IS NULL OR (typeof(saldo_previsao) = 'integer' AND saldo_previsao >= 0)), -- N1 | O mesmo para a previsão informada; NULL = não havia, ou já tinha passado.
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando voltou a contar; NULL = parado agora.
  PRIMARY KEY (origem, origem_id, ciclo, numero),
  FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero),
  CHECK (fim_em IS NULL OR fim_em >= inicio_em)
);
CREATE UNIQUE INDEX ate_pausas_aberta ON ate_pausas (origem, origem_id) WHERE fim_em IS NULL; -- Uma pausa aberta por pedido; as pausas não se sobrepõem.
CREATE TRIGGER ate_pausas_so_fecha BEFORE UPDATE ON ate_pausas WHEN OLD.fim_em IS NOT NULL OR NEW.fim_em IS NULL OR NEW.origem IS NOT OLD.origem OR NEW.origem_id IS NOT OLD.origem_id OR NEW.ciclo IS NOT OLD.ciclo OR NEW.numero IS NOT OLD.numero OR NEW.inicio_em IS NOT OLD.inicio_em OR NEW.saldo_dias IS NOT OLD.saldo_dias OR NEW.saldo_previsao IS NOT OLD.saldo_previsao
BEGIN SELECT RAISE(ABORT, 'da pausa só se preenche o fim, uma vez'); END;
CREATE TRIGGER ate_pausas_sem_exclusao BEFORE DELETE ON ate_pausas
BEGIN SELECT RAISE(ABORT, 'ate_pausas não aceita exclusão'); END;

-- @tabela ate_previsoes
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Nova data informada pela equipe, com a frase a quem pediu. Vale a última do ciclo. A data prometida no início não se apaga (PRZ-R14).
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Página do pedido, cobrança e fila.
-- @alteracao Só inserção: pela equipe, ou pelo sistema na volta de uma pausa.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id): lida pelo pedido; pessoas não se apagam.
CREATE TABLE ate_previsoes (
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | Ordem no ciclo.
  data TEXT NOT NULL CHECK (data GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Nova data, um dia útil.
  frase TEXT NULL CHECK (frase IS NULL OR length(trim(frase)) BETWEEN 1 AND 500), -- N2 | Motivo que quem pediu lê; NULL quando a data só andou por causa de uma pausa.
  motivo TEXT NOT NULL CHECK (motivo IN ('INFORMADA', 'RETOMADA')), -- N0 | INFORMADA pela equipe; RETOMADA = a mesma previsão, recalculada na volta da pausa.
  autor_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem informou; NULL na retomada.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou; liga com aud_eventos.
  PRIMARY KEY (origem, origem_id, ciclo, numero),
  FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero),
  CHECK ((motivo = 'INFORMADA') = (frase IS NOT NULL) AND (motivo = 'INFORMADA') = (autor_pessoa_id IS NOT NULL))
);
CREATE TRIGGER ate_previsoes_sem_alteracao BEFORE UPDATE ON ate_previsoes
BEGIN SELECT RAISE(ABORT, 'ate_previsoes aceita só inclusão'); END;
CREATE TRIGGER ate_previsoes_sem_exclusao BEFORE DELETE ON ate_previsoes
BEGIN SELECT RAISE(ABORT, 'ate_previsoes aceita só inclusão'); END;

-- @tabela ate_cobrancas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Cada "Cobrar resposta" de quem pediu, só com o prazo vencido e fora do intervalo do setor (PRZ-R13).
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Ordem da fila, página do pedido e relatórios.
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE ate_cobrancas (
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo cobrado.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | Ordem no ciclo.
  proxima_em TEXT NOT NULL CHECK (proxima_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Primeiro dia em que cabe nova cobrança, com o intervalo do setor naquele momento.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou.
  PRIMARY KEY (origem, origem_id, ciclo, numero),
  FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)
);
CREATE TRIGGER ate_cobrancas_sem_alteracao BEFORE UPDATE ON ate_cobrancas
BEGIN SELECT RAISE(ABORT, 'ate_cobrancas aceita só inclusão'); END;
CREATE TRIGGER ate_cobrancas_sem_exclusao BEFORE DELETE ON ate_cobrancas
BEGIN SELECT RAISE(ABORT, 'ate_cobrancas aceita só inclusão'); END;

-- @tabela ate_prazos_historico
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Cada mudança da data prometida de um ciclo aberto, com o valor antigo e o motivo (PRZ-R04, PRZ-R07).
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seção 5.1).
-- @consumidores Histórico do pedido e relatórios.
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE ate_prazos_historico (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo.
  prazo_anterior TEXT NOT NULL CHECK (prazo_anterior GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Data que valia.
  prazo_novo TEXT NOT NULL CHECK (prazo_novo GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Data que passou a valer.
  motivo TEXT NOT NULL CHECK (motivo IN ('RETOMADA', 'DIA_SEM_EXPEDIENTE')), -- N0 | Por que mudou.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou.
  FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)
);
CREATE INDEX ate_prazos_historico_ciclo ON ate_prazos_historico (origem, origem_id, ciclo, id); -- Chave estrangeira; mudanças de um pedido na ordem.
CREATE INDEX ate_movimentos_recentes ON ate_movimentos (ocorrido_em) WHERE para_pessoa_id IS NOT NULL; -- Pedidos que passaram a alguém há pouco, para a rotina que prepara os avisos.
CREATE TRIGGER ate_prazos_historico_sem_alteracao BEFORE UPDATE ON ate_prazos_historico
BEGIN SELECT RAISE(ABORT, 'ate_prazos_historico aceita só inclusão'); END;
CREATE TRIGGER ate_prazos_historico_sem_exclusao BEFORE DELETE ON ate_prazos_historico
BEGIN SELECT RAISE(ABORT, 'ate_prazos_historico aceita só inclusão'); END;

-- @tabela ate_avaliacao_perguntas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Texto da pergunta de avaliação em cada versão. A avaliação guarda a versão que a pessoa leu.
-- @classe N0
-- @retencao Permanente.
-- @origem CHAMADOS-ARQ-02, seções 3.4 e 5.
-- @consumidores Página do pedido e leitura das avaliações.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_avaliacao_perguntas (
  versao INTEGER PRIMARY KEY CHECK (versao >= 1), -- N0 | Versão do texto.
  pergunta TEXT NOT NULL CHECK (length(pergunta) BETWEEN 5 AND 200), -- N0 | Em português.
  pergunta_en TEXT NOT NULL CHECK (length(pergunta_en) BETWEEN 5 AND 200), -- N0 | Em inglês.
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)) -- N0 | 1 = é a que a tela mostra.
);
CREATE UNIQUE INDEX ate_avaliacao_perguntas_ativa ON ate_avaliacao_perguntas (ativa) WHERE ativa = 1; -- Uma versão em uso.

-- @tabela ate_avaliacao_entradas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Por onde a avaliação chegou. Entrada nova é uma linha, sem refazer a tabela das avaliações (D-69).
-- @classe N0
-- @retencao Permanente.
-- @origem CHAMADOS-ARQ-02, seção 3.6.
-- @consumidores ate_avaliacoes.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_avaliacao_entradas (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80) -- N0 | Texto exibido.
);

-- @tabela ate_avaliacoes
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Nota de 1 a 5 e comentário de quem pediu, um por conclusão. Guarda só o fato: identidade, responsável, setor, assunto e desfecho são lidos do próprio pedido, pela visão das conclusões. Nunca aparece na ficha, na fila, nos avisos, na busca nem na auditoria (SAT-R12).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Novo (CHAMADOS-ARQ-02, seção 3.4; D-59 a D-69).
-- @consumidores Lista e planilha da chefia; resumo do próprio servidor; a própria pessoa.
-- @alteracao Só inserção, por quem pediu.
-- @exclusao Nunca.
-- @fk_sem_indice (entrada_codigo), (pergunta_versao): listas pequenas, que não se apagam.
CREATE TABLE ate_avaliacoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador.
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Origem administrativa do que foi avaliado, como em ate_itens. Não é o canal por onde o pedido entrou.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido avaliado.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Conclusão avaliada.
  nota INTEGER NOT NULL CHECK (typeof(nota) = 'integer' AND nota BETWEEN 1 AND 5), -- N2 | De 1 a 5. Quem não responde não gera linha.
  comentario TEXT NULL CHECK (comentario IS NULL OR length(trim(comentario)) BETWEEN 1 AND 1000), -- N2 | Opcional, sempre tratado como texto.
  avaliado_em TEXT NOT NULL CHECK (avaliado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  pergunta_versao INTEGER NOT NULL REFERENCES ate_avaliacao_perguntas (versao), -- N0 | Texto que a pessoa leu.
  entrada_codigo TEXT NOT NULL REFERENCES ate_avaliacao_entradas (codigo), -- N0 | Por onde a avaliação chegou.
  UNIQUE (origem, origem_id, ciclo)
);
CREATE INDEX ate_avaliacoes_data ON ate_avaliacoes (avaliado_em); -- Avaliações de um período.
CREATE TRIGGER ate_avaliacoes_sem_alteracao BEFORE UPDATE ON ate_avaliacoes
BEGIN SELECT RAISE(ABORT, 'ate_avaliacoes aceita só inclusão'); END;
CREATE TRIGGER ate_avaliacoes_sem_exclusao BEFORE DELETE ON ate_avaliacoes
BEGIN SELECT RAISE(ABORT, 'ate_avaliacoes aceita só inclusão'); END;

-- @tabela ate_avisos_modos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade O que quem pediu fica sabendo quando o pedido muda de mãos (arquitetura, seção 7.2).
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 7.2.
-- @consumidores ate_avisos_setor; página do pedido.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_avisos_modos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Texto exibido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 0) -- N0 | Posição na tela.
);

-- @tabela ate_avisos_setor
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Escolhas de aviso de cada setor: o que quem pediu fica sabendo na transferência e o resumo diário à chefia. Vale a versão mais nova do setor; sem linha, valem "Vê no pedido" e resumo desligado (AVI-R13).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seções 7.2 e 12.2).
-- @consumidores Transferência, resumo diário e configurações do setor.
-- @alteracao Só inserção: cada mudança é uma versão nova.
-- @exclusao Nunca.
-- @fk_sem_indice (transferencia_codigo), (definido_por_pessoa_id): poucas linhas; nenhuma se apaga.
CREATE TABLE ate_avisos_setor (
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Versão no setor.
  transferencia_codigo TEXT NOT NULL REFERENCES ate_avisos_modos (codigo), -- N0 | O que quem pediu fica sabendo.
  resumo_diario INTEGER NOT NULL CHECK (resumo_diario IN (0, 1)), -- N0 | 1 = um e-mail por dia útil à chefia, se houver pedido parado sem responsável.
  definido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  papel TEXT NOT NULL CHECK (papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA')), -- N1 | Em que papel.
  definido_em TEXT NOT NULL CHECK (definido_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Desde quando vale (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou.
  PRIMARY KEY (unidade_id, versao)
);
CREATE TRIGGER ate_avisos_setor_sem_alteracao BEFORE UPDATE ON ate_avisos_setor
BEGIN SELECT RAISE(ABORT, 'ate_avisos_setor aceita só inclusão'); END;
CREATE TRIGGER ate_avisos_setor_sem_exclusao BEFORE DELETE ON ate_avisos_setor
BEGIN SELECT RAISE(ABORT, 'ate_avisos_setor aceita só inclusão'); END;

-- @tabela ate_resumos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Dia em que o resumo de "Sem responsável" foi preparado para cada setor. Impede um segundo no mesmo dia (AVI-R13).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 7.3).
-- @consumidores ATE.ROTINA.RESUMIR.
-- @alteracao Só inserção, pela rotina.
-- @exclusao Nunca.
CREATE TABLE ate_resumos (
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  dia TEXT NOT NULL CHECK (dia GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N0 | Dia útil, no calendário de Brasília.
  quantidade INTEGER NOT NULL CHECK (typeof(quantidade) = 'integer' AND quantidade >= 1), -- N0 | Pedidos parados que o resumo contou.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução da rotina.
  PRIMARY KEY (unidade_id, dia)
);
CREATE TRIGGER ate_resumos_sem_alteracao BEFORE UPDATE ON ate_resumos
BEGIN SELECT RAISE(ABORT, 'ate_resumos aceita só inclusão'); END;
CREATE TRIGGER ate_resumos_sem_exclusao BEFORE DELETE ON ate_resumos
BEGIN SELECT RAISE(ABORT, 'ate_resumos aceita só inclusão'); END;

-- @tabela cha_entradas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade A chave dos chamados, em três posições: DESLIGADA, EQUIPE (a equipe configura, registra e atende) e ABERTA (quem pede também abre). Sem linha, desligada. Vale a última.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 18.4).
-- @consumidores Todas as operações do módulo; textos dos e-mails a quem pede.
-- @alteracao Só inserção, por CHA.ENTRADA.GRAVAR, só pelo mestre.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id): poucas linhas; pessoas não se apagam.
CREATE TABLE cha_entradas (
  versao INTEGER PRIMARY KEY CHECK (versao >= 1), -- N0 | Sequencial; também é a versão que a tela confere.
  posicao TEXT NOT NULL CHECK (posicao IN ('DESLIGADA', 'EQUIPE', 'ABERTA')), -- N0 | Posição da chave.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez.
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução que gravou.
);
CREATE TRIGGER cha_entradas_sem_alteracao BEFORE UPDATE ON cha_entradas
BEGIN SELECT RAISE(ABORT, 'cha_entradas aceita só inclusão'); END;
CREATE TRIGGER cha_entradas_sem_exclusao BEFORE DELETE ON cha_entradas
BEGIN SELECT RAISE(ABORT, 'cha_entradas aceita só inclusão'); END;

-- @tabela cha_sequencias_protocolo
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Último número de protocolo de cada semestre (CHA-AAAAS-NNNNN). Número usado não volta.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2); não depende de sol_tipos.
-- @consumidores Abertura e registro de chamado.
-- @alteracao Soma 1 na gravação do chamado.
-- @exclusao Nunca.
CREATE TABLE cha_sequencias_protocolo (
  periodo_chave TEXT NOT NULL PRIMARY KEY CHECK (length(periodo_chave) = 5 AND periodo_chave GLOB '[0-9][0-9][0-9][0-9][12]'), -- N0 | Ano e semestre da abertura, no calendário de Brasília.
  ultimo_numero INTEGER NOT NULL CHECK (typeof(ultimo_numero) = 'integer' AND ultimo_numero BETWEEN 0 AND 99999) -- N0 | Último número dado.
);
CREATE TRIGGER cha_sequencias_protocolo_so_cresce BEFORE UPDATE ON cha_sequencias_protocolo WHEN NEW.ultimo_numero <= OLD.ultimo_numero OR NEW.periodo_chave IS NOT OLD.periodo_chave
BEGIN SELECT RAISE(ABORT, 'a numeração do protocolo só cresce'); END;
CREATE TRIGGER cha_sequencias_protocolo_sem_exclusao BEFORE DELETE ON cha_sequencias_protocolo
BEGIN SELECT RAISE(ABORT, 'cha_sequencias_protocolo não aceita exclusão'); END;

-- @tabela cha_origens
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Quem abriu o chamado e por onde. Entrada nova é uma linha, sem refazer a tabela dos chamados (D-69).
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 13.2; CHAMADOS-ARQ-02, seção 3.6.
-- @consumidores cha_chamados.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE cha_origens (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Texto exibido à equipe.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = nenhuma operação aceita ainda.
);

-- @tabela cha_canais
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Por onde chegou o pedido que a equipe registrou. Opcional na tela.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 13.2.
-- @consumidores cha_chamados.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE cha_canais (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Texto exibido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 0) -- N0 | Posição na tela.
);

-- @tabela cha_autores_tipos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade De que lado vem cada mensagem da conversa.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 13.2.
-- @consumidores cha_mensagens.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE cha_autores_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80) -- N0 | Texto exibido.
);

-- @tabela cha_naturezas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade O que cada mensagem é na conversa: abertura, resposta, pergunta, complemento ou reabertura.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 13.2.
-- @consumidores cha_mensagens.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE cha_naturezas (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80) -- N0 | Texto exibido.
);

-- @tabela cha_eventos_tipos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Tipos de acontecimento de um chamado, com o texto do histórico da equipe e se quem pediu vê a linha.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seções 4.4 e 13.2.
-- @consumidores cha_eventos.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE cha_eventos_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 120), -- N0 | Texto no histórico da equipe.
  nome_publico TEXT NULL CHECK (nome_publico IS NULL OR length(trim(nome_publico)) BETWEEN 2 AND 120) -- N0 | Texto que quem pediu lê; NULL = só a equipe vê.
);

-- @tabela cha_assuntos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Do que trata um chamado. Cada assunto é também um serviço de ate_servicos, com o nome, o setor, o destino e o prazo; aqui ficam a orientação e o público.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seções 12.3 e 13.2).
-- @consumidores Tela "Outros assuntos", registro pela equipe e configurações do setor.
-- @alteracao CHA.ASSUNTO.GRAVAR, pela chefia em exercício no setor do assunto ou pelo mestre; versão conferida.
-- @exclusao Nunca; assunto fora de uso fica com ativo = 0.
CREATE TABLE cha_assuntos (
  codigo TEXT NOT NULL PRIMARY KEY REFERENCES ate_servicos (codigo) CHECK (codigo GLOB 'CHA.[A-Z]*'), -- N0 | Código do serviço, com o prefixo CHA. É o que vai no endereço da tela.
  orientacao TEXT NULL CHECK (orientacao IS NULL OR length(trim(orientacao)) BETWEEN 2 AND 600), -- N0 | O que a pessoa lê antes de escrever.
  publico TEXT NOT NULL CHECK (publico IN ('CADASTRO', 'TODOS', 'EQUIPE')), -- N0 | CADASTRO = quem tem cadastro; TODOS = também quem não tem, a partir da etapa 5; EQUIPE = só para classificar.
  restrito INTEGER NOT NULL DEFAULT 0 CHECK (restrito IN (0, 1)), -- N0 | 1 = só as pessoas de cha_assunto_pessoas podem receber.
  fixo INTEGER NOT NULL DEFAULT 0 CHECK (fixo IN (0, 1)), -- N0 | 1 = existe sempre e não se desativa (CHA-R04).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = não se escolhe mais; os pedidos que o usam continuam.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  alterado_em TEXT NOT NULL CHECK (alterado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última mudança (UTC).
  CHECK (fixo = 0 OR (ativo = 1 AND restrito = 0 AND publico = 'TODOS'))
);
CREATE UNIQUE INDEX cha_assuntos_fixo ON cha_assuntos (fixo) WHERE fixo = 1; -- Um assunto que existe sempre.
CREATE TRIGGER cha_assuntos_sem_exclusao BEFORE DELETE ON cha_assuntos
BEGIN SELECT RAISE(ABORT, 'assunto não se apaga, só se desativa'); END;

-- @tabela cha_assunto_formularios
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Formulários próprios que a tela oferece antes de abrir um chamado do assunto (CHA-R05).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 12.3).
-- @consumidores Tela "Outros assuntos".
-- @alteracao CHA.ASSUNTO.GRAVAR troca a lista do assunto.
-- @exclusao Sim, na troca da lista; a trilha de alterações guarda o que havia.
CREATE TABLE cha_assunto_formularios (
  assunto_codigo TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Assunto.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo) CHECK (servico_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX_INC', 'MIX_EXC', 'COL', 'BUSP')), -- N0 | Formulário oferecido.
  PRIMARY KEY (assunto_codigo, servico_codigo)
);
CREATE INDEX cha_assunto_formularios_servico ON cha_assunto_formularios (servico_codigo); -- Chave estrangeira.

-- @tabela cha_assunto_pessoas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Quem pode receber os pedidos de um assunto restrito. Limita, não dá permissão: a pessoa continua precisando do acesso ao serviço.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Alcance e destinos dos chamados.
-- @alteracao Inserção ao incluir; a retirada preenche o fim.
-- @exclusao Nunca.
-- @fk_sem_indice (incluida_por_pessoa_id), (retirada_por_pessoa_id): lida pelo assunto; pessoas não se apagam.
CREATE TABLE cha_assunto_pessoas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador.
  assunto_codigo TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Assunto restrito.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem pode receber.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando (UTC).
  incluida_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem incluiu.
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando saiu; NULL = vale.
  retirada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem retirou.
  CHECK ((fim_em IS NULL) = (retirada_por_pessoa_id IS NULL))
);
CREATE UNIQUE INDEX cha_assunto_pessoas_vigente ON cha_assunto_pessoas (assunto_codigo, pessoa_id) WHERE fim_em IS NULL; -- Uma inclusão em vigor por pessoa e assunto.
CREATE INDEX cha_assunto_pessoas_pessoa ON cha_assunto_pessoas (pessoa_id); -- Chave estrangeira.
CREATE TRIGGER cha_assunto_pessoas_sem_exclusao BEFORE DELETE ON cha_assunto_pessoas
BEGIN SELECT RAISE(ABORT, 'cha_assunto_pessoas não aceita exclusão'); END;

-- @tabela cha_chamados
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Cada pedido de "Outros assuntos", aberto por quem pede ou registrado pela equipe. Fonte única da situação. Não usa sol_solicitacoes. O desfecho fica no ciclo (ate_ciclos), e a conversa, em cha_mensagens.
-- @classe N2
-- @retencao A mesma dos demais pedidos (a validar institucionalmente); nada se apaga.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Pedidos de quem pediu, conversa da equipe, filas e avaliação.
-- @alteracao Operações CHA, sempre com a versão conferida e um evento em cha_eventos.
-- @exclusao Nunca (PRZ-R18).
-- @fk_sem_indice (origem_codigo), (canal_codigo), (registrado_por_pessoa_id): listas pequenas ou lidas a partir da linha; nada disso se apaga.
CREATE TABLE cha_chamados (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador, usado no endereço da página.
  protocolo TEXT NOT NULL UNIQUE CHECK (length(protocolo) = 15 AND protocolo GLOB 'CHA-?????-?????' AND substr(protocolo, 5, 5) || substr(protocolo, 11, 5) NOT GLOB '*[^0-9]*'), -- N1 | CHA-AAAAS-NNNNN.
  chave_envio TEXT NOT NULL UNIQUE CHECK (length(chave_envio) = 36 AND chave_envio NOT GLOB '*[^0-9a-f-]*' AND substr(chave_envio, 9, 1) || substr(chave_envio, 14, 1) || substr(chave_envio, 19, 1) || substr(chave_envio, 24, 1) = '----' AND length(replace(chave_envio, '-', '')) = 32), -- N1 | Chave da tela: repetir o envio devolve o mesmo pedido (CHA-R02).
  envio_impressao TEXT NOT NULL CHECK (length(envio_impressao) = 64), -- N1 | Impressão do conteúdo enviado, para reconhecer a repetição.
  origem_codigo TEXT NOT NULL REFERENCES cha_origens (codigo), -- N0 | Quem abriu e por onde. Não é a origem administrativa das filas, que aqui é sempre CHA.
  canal_codigo TEXT NULL REFERENCES cha_canais (codigo), -- N0 | Por onde chegou o que a equipe registrou.
  solicitante_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem pediu, quando tem cadastro.
  identidade_id TEXT NULL REFERENCES ace_identidades (id), -- N1 | Conta que abriu; NULL no registro pela equipe.
  nome_informado TEXT NULL CHECK (nome_informado IS NULL OR length(trim(nome_informado)) BETWEEN 2 AND 200), -- N2 | Nome digitado pela equipe para quem não tem cadastro.
  email_contato TEXT NULL CHECK (email_contato IS NULL OR (length(email_contato) BETWEEN 3 AND 254 AND email_contato LIKE '%_@_%')), -- N2 | Contato de quem não tem cadastro, se foi informado. Não recebe aviso automático (AVI-R06).
  registrado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem digitou, no registro pela equipe. Nunca é quem pediu.
  assunto_codigo TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Assunto atual; as trocas ficam em cha_classificacoes.
  resumo TEXT NOT NULL CHECK (length(trim(resumo)) BETWEEN 3 AND 120), -- N2 | Uma linha. Não vai a e-mail, log nem título de página (CHA-R16).
  situacao TEXT NOT NULL CHECK (situacao IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')), -- N1 | As quatro situações da seção 4.1.
  area_aguardada TEXT NULL CHECK (area_aguardada IS NULL OR length(trim(area_aguardada)) BETWEEN 2 AND 120), -- N1 | Área que se espera agora, se foi informada; cada espera fica também no evento.
  lembrete_em TEXT NULL CHECK (lembrete_em IS NULL OR lembrete_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'), -- N1 | Dia em que o pedido volta a "Para fazer" por conta própria.
  aguardando_desde TEXT NULL CHECK (aguardando_desde IS NULL OR aguardando_desde GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando espera (UTC).
  ciclo INTEGER NOT NULL DEFAULT 1 CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo atual, em ate_ciclos.
  ultima_mensagem INTEGER NOT NULL DEFAULT 0 CHECK (typeof(ultima_mensagem) = 'integer' AND ultima_mensagem >= 0), -- N1 | Número da última mensagem; a resposta confere este número (CHA-R09).
  principal_id TEXT NULL REFERENCES cha_chamados (id) CHECK (principal_id IS NULL OR principal_id <> id), -- N1 | Pedido principal, quando este foi encerrado como duplicado. Só a equipe vê.
  relacionado_origem TEXT NULL CHECK (relacionado_origem IS NULL OR relacionado_origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde mora o pedido sobre o qual se pergunta.
  relacionado_id TEXT NULL CHECK (relacionado_id IS NULL OR (length(relacionado_id) = 36 AND relacionado_id NOT GLOB '*[^0-9a-f-]*' AND substr(relacionado_id, 9, 1) || substr(relacionado_id, 14, 1) || substr(relacionado_id, 19, 1) || substr(relacionado_id, 24, 1) = '----' AND length(replace(relacionado_id, '-', '')) = 32)), -- N1 | Pedido sobre o qual se pergunta, ou o anterior já fechado (PRZ-R16).
  recebido_em TEXT NOT NULL CHECK (recebido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Abertura (UTC, relógio do banco).
  situacao_alterada_em TEXT NOT NULL CHECK (situacao_alterada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última mudança de situação (UTC).
  encerrado_em TEXT NULL CHECK (encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Conclusão em vigor; volta a NULL ao reabrir.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista; soma 1 a cada mudança.
  CHECK ((situacao = 'ENCERRADO') = (encerrado_em IS NOT NULL)),
  CHECK ((situacao IN ('AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA')) = (aguardando_desde IS NOT NULL)),
  CHECK (situacao = 'AGUARDANDO_AREA' OR (area_aguardada IS NULL AND lembrete_em IS NULL)),
  CHECK ((relacionado_origem IS NULL) = (relacionado_id IS NULL)),
  CHECK (solicitante_pessoa_id IS NOT NULL OR nome_informado IS NOT NULL),
  CHECK ((origem_codigo = 'EQUIPE') = (registrado_por_pessoa_id IS NOT NULL)),
  CHECK (canal_codigo IS NULL OR origem_codigo = 'EQUIPE')
);
CREATE INDEX cha_chamados_solicitante ON cha_chamados (solicitante_pessoa_id, recebido_em) WHERE solicitante_pessoa_id IS NOT NULL; -- Chave estrangeira; pedidos de uma pessoa.
CREATE INDEX cha_chamados_conta ON cha_chamados (identidade_id, recebido_em) WHERE identidade_id IS NOT NULL; -- Chave estrangeira; pedidos de uma conta.
CREATE INDEX cha_chamados_assunto ON cha_chamados (assunto_codigo, situacao, recebido_em); -- Chave estrangeira; fila de um assunto.
CREATE INDEX cha_chamados_abertos ON cha_chamados (recebido_em) WHERE situacao <> 'ENCERRADO'; -- Abertos, para as filas e a trava de desligar.
CREATE INDEX cha_chamados_encerrados ON cha_chamados (encerrado_em) WHERE situacao = 'ENCERRADO'; -- Concluídos de um período.
CREATE INDEX cha_chamados_lembrete ON cha_chamados (lembrete_em) WHERE situacao = 'AGUARDANDO_AREA'; -- Esperas de outra área, para a rotina do lembrete.
CREATE INDEX cha_chamados_principal ON cha_chamados (principal_id) WHERE principal_id IS NOT NULL; -- Chave estrangeira; duplicados de um pedido.
CREATE INDEX cha_chamados_relacionado ON cha_chamados (relacionado_origem, relacionado_id) WHERE relacionado_id IS NOT NULL; -- Perguntas sobre um pedido.
CREATE TRIGGER cha_chamados_entrada_nao_muda BEFORE UPDATE ON cha_chamados WHEN NEW.id IS NOT OLD.id OR NEW.protocolo IS NOT OLD.protocolo OR NEW.chave_envio IS NOT OLD.chave_envio OR NEW.origem_codigo IS NOT OLD.origem_codigo OR NEW.recebido_em IS NOT OLD.recebido_em OR NEW.registrado_por_pessoa_id IS NOT OLD.registrado_por_pessoa_id OR NEW.resumo IS NOT OLD.resumo OR NEW.versao < OLD.versao OR NEW.ultima_mensagem < OLD.ultima_mensagem OR NEW.ciclo < OLD.ciclo
BEGIN SELECT RAISE(ABORT, 'o que entrou no chamado não muda'); END;
CREATE TRIGGER cha_chamados_sem_exclusao BEFORE DELETE ON cha_chamados
BEGIN SELECT RAISE(ABORT, 'chamado não se apaga'); END;

-- @tabela cha_mensagens
-- @dominio Atendimento
-- @modulo cha
-- @finalidade A conversa pública de cada chamado, numerada. Tudo o que está aqui quem pediu lê; nota interna fica em outra tabela.
-- @classe N2
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Página do pedido e conversa da equipe.
-- @alteracao Só inserção (CHA-R06).
-- @exclusao Nunca.
-- @fk_sem_indice (autor_tipo), (natureza_codigo), (autor_pessoa_id): a conversa é lida pelo chamado; nenhuma dessas linhas se apaga.
CREATE TABLE cha_mensagens (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador, a que os arquivos se ligam.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | Ordem na conversa.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo em que foi escrita.
  autor_tipo TEXT NOT NULL REFERENCES cha_autores_tipos (codigo), -- N1 | De que lado vem.
  autor_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem escreveu; NULL para conta sem cadastro e para o sistema. Quem pediu nunca lê o nome de quem atende (AVI-R12).
  funcao_publica TEXT NULL CHECK (funcao_publica IS NULL OR length(trim(funcao_publica)) BETWEEN 2 AND 120), -- N0 | O que quem pediu lê no lugar do nome.
  natureza_codigo TEXT NOT NULL REFERENCES cha_naturezas (codigo), -- N1 | O que a mensagem é.
  texto TEXT NOT NULL CHECK (length(trim(texto)) >= 1 AND length(texto) <= 4000), -- N2 | Texto da mensagem.
  enviada_em TEXT NOT NULL CHECK (enviada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou; liga com aud_eventos.
  UNIQUE (chamado_id, numero)
);
CREATE TRIGGER cha_mensagens_sem_alteracao BEFORE UPDATE ON cha_mensagens
BEGIN SELECT RAISE(ABORT, 'cha_mensagens aceita só inclusão'); END;
CREATE TRIGGER cha_mensagens_sem_exclusao BEFORE DELETE ON cha_mensagens
BEGIN SELECT RAISE(ABORT, 'cha_mensagens aceita só inclusão'); END;

-- @tabela cha_mensagem_documentos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Arquivos de cada mensagem pública. Arquivo sem linha aqui não chega a quem pediu (CHA-R08).
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Conversa, pasta do Drive e leitura de arquivo.
-- @alteracao Só inserção, na gravação da mensagem.
-- @exclusao Nunca.
CREATE TABLE cha_mensagem_documentos (
  documento_id TEXT NOT NULL PRIMARY KEY REFERENCES doc_documentos (id), -- N1 | Arquivo.
  mensagem_id TEXT NOT NULL REFERENCES cha_mensagens (id), -- N1 | Mensagem que o levou.
  natureza TEXT NOT NULL DEFAULT 'PESSOAL' CHECK (natureza IN ('PESSOAL', 'COMUM')) -- N1 | PESSOAL é o padrão; COMUM = modelo ou orientação (CHA-R18).
);
CREATE INDEX cha_mensagem_documentos_mensagem ON cha_mensagem_documentos (mensagem_id); -- Chave estrangeira; arquivos de uma mensagem.
CREATE TRIGGER cha_mensagem_documentos_sem_alteracao BEFORE UPDATE ON cha_mensagem_documentos
BEGIN SELECT RAISE(ABORT, 'cha_mensagem_documentos aceita só inclusão'); END;
CREATE TRIGGER cha_mensagem_documentos_sem_exclusao BEFORE DELETE ON cha_mensagem_documentos
BEGIN SELECT RAISE(ABORT, 'cha_mensagem_documentos aceita só inclusão'); END;

-- @tabela cha_internos_documentos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Arquivos de trabalho da equipe num chamado. Nenhuma operação de quem pediu lê esta tabela. Usada a partir da etapa 3.
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seções 8.4 e 13.2).
-- @consumidores Conversa da equipe.
-- @alteracao Só inserção.
-- @exclusao Nunca.
-- @fk_sem_indice (anexado_por_pessoa_id): lida pelo chamado; pessoas não se apagam.
CREATE TABLE cha_internos_documentos (
  documento_id TEXT NOT NULL PRIMARY KEY REFERENCES doc_documentos (id), -- N1 | Arquivo.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  anexado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem anexou.
  anexado_em TEXT NOT NULL CHECK (anexado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução que gravou.
);
CREATE INDEX cha_internos_documentos_chamado ON cha_internos_documentos (chamado_id); -- Chave estrangeira; arquivos internos de um chamado.
CREATE TRIGGER cha_internos_documentos_sem_alteracao BEFORE UPDATE ON cha_internos_documentos
BEGIN SELECT RAISE(ABORT, 'cha_internos_documentos aceita só inclusão'); END;
CREATE TRIGGER cha_internos_documentos_sem_exclusao BEFORE DELETE ON cha_internos_documentos
BEGIN SELECT RAISE(ABORT, 'cha_internos_documentos aceita só inclusão'); END;

-- @tabela cha_notas_internas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Notas que só a equipe lê. Não tem coluna de visibilidade de propósito: nenhuma consulta pode torná-la pública (CHA-R07).
-- @classe N2
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Conversa da equipe.
-- @alteracao Só inserção.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id): lida pelo chamado; pessoas não se apagam.
CREATE TABLE cha_notas_internas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem escreveu.
  texto TEXT NOT NULL CHECK (length(trim(texto)) >= 1 AND length(texto) <= 4000), -- N2 | Texto da nota.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução que gravou.
);
CREATE INDEX cha_notas_internas_chamado ON cha_notas_internas (chamado_id, registrada_em); -- Chave estrangeira; notas de um chamado na ordem.
CREATE TRIGGER cha_notas_internas_sem_alteracao BEFORE UPDATE ON cha_notas_internas
BEGIN SELECT RAISE(ABORT, 'cha_notas_internas aceita só inclusão'); END;
CREATE TRIGGER cha_notas_internas_sem_exclusao BEFORE DELETE ON cha_notas_internas
BEGIN SELECT RAISE(ABORT, 'cha_notas_internas aceita só inclusão'); END;

-- @tabela cha_eventos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Tudo o que aconteceu com cada chamado, na ordem da auditoria. É o histórico e o ponto de comparação de "mudou algo". Nunca leva texto de mensagem nem de nota.
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Histórico, visão das conclusões, novidades e relatórios.
-- @alteracao Só inserção.
-- @exclusao Nunca.
-- @fk_sem_indice (tipo_codigo), (assunto_codigo), (ator_pessoa_id), (mensagem_id), (evento_seq): o histórico é lido pelo chamado; nenhuma dessas linhas se apaga.
CREATE TABLE cha_eventos (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  tipo_codigo TEXT NOT NULL REFERENCES cha_eventos_tipos (codigo), -- N1 | O que aconteceu.
  situacao_anterior TEXT NULL CHECK (situacao_anterior IS NULL OR situacao_anterior IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')), -- N1 | Situação antes; NULL na abertura.
  situacao_nova TEXT NOT NULL CHECK (situacao_nova IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')), -- N1 | Situação depois.
  assunto_codigo TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Assunto naquele momento.
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo naquele momento.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Versão do chamado depois do acontecimento.
  mensagem_id TEXT NULL REFERENCES cha_mensagens (id), -- N1 | Mensagem gravada junto, se houve.
  detalhe TEXT NULL CHECK (detalhe IS NULL OR length(trim(detalhe)) BETWEEN 1 AND 200), -- N1 | Área aguardada, data informada ou motivo do envio que falhou. Nunca texto de mensagem.
  ator_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez; NULL para conta sem cadastro e para o sistema.
  cargo TEXT NULL CHECK (cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')), -- N1 | Cargo em exercício de quem fez, no setor do assunto.
  autoridade TEXT NOT NULL CHECK (autoridade IN ('SOLICITANTE', 'RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'MESTRE', 'PARECERISTA', 'SISTEMA')), -- N1 | O que permitiu o ato.
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou.
  evento_seq INTEGER NOT NULL REFERENCES aud_eventos (seq) -- N0 | Número do evento na auditoria; dá a ordem entre mover e concluir.
);
CREATE INDEX cha_eventos_chamado ON cha_eventos (chamado_id, id); -- Chave estrangeira; histórico de um chamado na ordem.
CREATE INDEX cha_eventos_conclusoes ON cha_eventos (ocorrido_em) WHERE situacao_nova = 'ENCERRADO'; -- Conclusões de um período.
CREATE TRIGGER cha_eventos_sem_alteracao BEFORE UPDATE ON cha_eventos
BEGIN SELECT RAISE(ABORT, 'cha_eventos aceita só inclusão'); END;
CREATE TRIGGER cha_eventos_sem_exclusao BEFORE DELETE ON cha_eventos
BEGIN SELECT RAISE(ABORT, 'cha_eventos aceita só inclusão'); END;

-- @tabela cha_classificacoes
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Cada troca de assunto de um chamado, com o anterior e o novo. Não altera ciclo nem prazo (CHA-R12).
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Histórico do chamado e relatórios.
-- @alteracao Só inserção.
-- @exclusao Nunca.
-- @fk_sem_indice (assunto_anterior), (assunto_novo), (autor_pessoa_id), (evento_seq): lida pelo chamado; nada disso se apaga.
CREATE TABLE cha_classificacoes (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  assunto_anterior TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Antes.
  assunto_novo TEXT NOT NULL REFERENCES cha_assuntos (codigo), -- N0 | Depois.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem trocou.
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou.
  evento_seq INTEGER NOT NULL REFERENCES aud_eventos (seq), -- N0 | Número do evento na auditoria.
  CHECK (assunto_anterior <> assunto_novo)
);
CREATE INDEX cha_classificacoes_chamado ON cha_classificacoes (chamado_id, id); -- Chave estrangeira; trocas de um chamado na ordem.
CREATE TRIGGER cha_classificacoes_sem_alteracao BEFORE UPDATE ON cha_classificacoes
BEGIN SELECT RAISE(ABORT, 'cha_classificacoes aceita só inclusão'); END;
CREATE TRIGGER cha_classificacoes_sem_exclusao BEFORE DELETE ON cha_classificacoes
BEGIN SELECT RAISE(ABORT, 'cha_classificacoes aceita só inclusão'); END;

-- @tabela cha_notificacoes
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Liga cada e-mail a quem pediu ao chamado e ao ciclo que o motivaram. É por aqui que se sabe se o aviso saiu, se falhou e a qual conclusão pertence o convite de avaliação (ressalvas 01 e 02).
-- @classe N1
-- @retencao A mesma da mensagem.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Conversa da equipe, reenvio e leitura das avaliações.
-- @alteracao Só inserção, na gravação que cria a mensagem.
-- @exclusao Nunca.
CREATE TABLE cha_notificacoes (
  mensagem_id TEXT NOT NULL PRIMARY KEY REFERENCES int_mensagens (id), -- N1 | Mensagem de e-mail.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  finalidade TEXT NOT NULL CHECK (length(finalidade) BETWEEN 3 AND 40 AND finalidade NOT GLOB '*[^A-Z_]*'), -- N0 | Qual aviso é (RECIBO, RESPOSTA, PERGUNTA, CONCLUSAO...).
  ciclo INTEGER NOT NULL CHECK (typeof(ciclo) = 'integer' AND ciclo >= 1), -- N1 | Ciclo do aviso.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC, relógio do banco).
);
CREATE INDEX cha_notificacoes_chamado ON cha_notificacoes (chamado_id, finalidade, ciclo); -- Chave estrangeira; avisos de um chamado.
CREATE TRIGGER cha_notificacoes_sem_alteracao BEFORE UPDATE ON cha_notificacoes
BEGIN SELECT RAISE(ABORT, 'cha_notificacoes aceita só inclusão'); END;
CREATE TRIGGER cha_notificacoes_sem_exclusao BEFORE DELETE ON cha_notificacoes
BEGIN SELECT RAISE(ABORT, 'cha_notificacoes aceita só inclusão'); END;

-- @tabela cha_pastas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade A pasta do Drive de cada chamado, uma por chamado, criada no primeiro arquivo e fora das pastas dos alunos.
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seções 8.3 e 13.2).
-- @consumidores Envio de arquivo.
-- @alteracao Só inserção, na conclusão do primeiro arquivo.
-- @exclusao Nunca.
CREATE TABLE cha_pastas (
  chamado_id TEXT NOT NULL PRIMARY KEY REFERENCES cha_chamados (id), -- N1 | Chamado.
  pasta_id TEXT NOT NULL UNIQUE REFERENCES doc_pastas (id) -- N1 | Pasta.
);
CREATE TRIGGER cha_pastas_sem_alteracao BEFORE UPDATE ON cha_pastas
BEGIN SELECT RAISE(ABORT, 'cha_pastas aceita só inclusão'); END;
CREATE TRIGGER cha_pastas_sem_exclusao BEFORE DELETE ON cha_pastas
BEGIN SELECT RAISE(ABORT, 'cha_pastas aceita só inclusão'); END;

-- @tabela cha_vistos
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Até que mensagem alguém da equipe já abriu, para mostrar "Resposta nova" e "Complemento". Não é indicador de produção e não guarda quem abriu.
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Fila.
-- @alteracao Só cresce, quando a equipe abre a conversa.
-- @exclusao Nunca.
CREATE TABLE cha_vistos (
  chamado_id TEXT NOT NULL PRIMARY KEY REFERENCES cha_chamados (id), -- N1 | Chamado.
  ultima_mensagem INTEGER NOT NULL CHECK (typeof(ultima_mensagem) = 'integer' AND ultima_mensagem >= 1), -- N1 | Última mensagem aberta.
  visto_em TEXT NOT NULL CHECK (visto_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC, relógio do banco).
);

-- @tabela cha_prontas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Respostas prontas de cada setor, inseridas no rascunho pela equipe. Mudar uma não altera mensagem já enviada.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seções 12.2 e 13.2).
-- @consumidores Conversa da equipe e configurações do setor.
-- @alteracao CHA.PRONTA.GRAVAR, pela chefia em exercício ou pelo mestre; versão conferida.
-- @exclusao Nunca; fora de uso fica com ativa = 0.
CREATE TABLE cha_prontas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador.
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  titulo TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 2 AND 80), -- N0 | Nome na lista.
  texto TEXT NOT NULL CHECK (length(trim(texto)) >= 1 AND length(texto) <= 4000), -- N0 | Texto inserido.
  assunto_codigo TEXT NULL REFERENCES cha_assuntos (codigo), -- N0 | Assunto em que aparece primeiro; NULL = todos.
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)), -- N0 | 0 = não aparece mais.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  alterada_em TEXT NOT NULL CHECK (alterada_em GLOB '????-??-??T??:??:??.???Z') -- N0 | Última mudança (UTC).
);
CREATE INDEX cha_prontas_setor ON cha_prontas (unidade_id, ativa); -- Chave estrangeira; respostas de um setor.
CREATE INDEX cha_prontas_assunto ON cha_prontas (assunto_codigo) WHERE assunto_codigo IS NOT NULL; -- Chave estrangeira.
CREATE TRIGGER cha_prontas_sem_exclusao BEFORE DELETE ON cha_prontas
BEGIN SELECT RAISE(ABORT, 'resposta pronta não se apaga, só se desativa'); END;

-- @tabela cha_mensagem_prontas
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Quais respostas prontas entraram no rascunho de uma mensagem enviada, e em que versão. Serve para conhecer a demanda, não para medir servidor (D-69).
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (CHAMADOS-ARQ-02, seção 3.5).
-- @consumidores Relatórios.
-- @alteracao Só inserção, na gravação da mensagem.
-- @exclusao Nunca.
CREATE TABLE cha_mensagem_prontas (
  mensagem_id TEXT NOT NULL REFERENCES cha_mensagens (id), -- N1 | Mensagem enviada.
  pronta_id TEXT NOT NULL REFERENCES cha_prontas (id), -- N0 | Resposta pronta usada.
  pronta_versao INTEGER NOT NULL CHECK (typeof(pronta_versao) = 'integer' AND pronta_versao >= 1), -- N0 | Versão do texto naquele momento.
  PRIMARY KEY (mensagem_id, pronta_id)
);
CREATE INDEX cha_mensagem_prontas_pronta ON cha_mensagem_prontas (pronta_id); -- Chave estrangeira.
CREATE TRIGGER cha_mensagem_prontas_sem_alteracao BEFORE UPDATE ON cha_mensagem_prontas
BEGIN SELECT RAISE(ABORT, 'cha_mensagem_prontas aceita só inclusão'); END;
CREATE TRIGGER cha_mensagem_prontas_sem_exclusao BEFORE DELETE ON cha_mensagem_prontas
BEGIN SELECT RAISE(ABORT, 'cha_mensagem_prontas aceita só inclusão'); END;

-- @tabela cha_verificacoes
-- @dominio Atendimento
-- @modulo cha
-- @finalidade Cada verificação contra robôs aceita num chamado que passou do ritmo. A contagem recomeça dali (CMP-R09).
-- @classe N1
-- @retencao A mesma do chamado.
-- @origem Novo (arquitetura dos chamados, seção 5.3).
-- @consumidores Controle de ritmo dos envios de quem pediu.
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE cha_verificacoes (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  chamado_id TEXT NOT NULL REFERENCES cha_chamados (id), -- N1 | Chamado.
  verificada_em TEXT NOT NULL CHECK (verificada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução do envio.
);
CREATE INDEX cha_verificacoes_chamado ON cha_verificacoes (chamado_id, verificada_em); -- Chave estrangeira; última verificação de um chamado.
CREATE TRIGGER cha_verificacoes_sem_alteracao BEFORE UPDATE ON cha_verificacoes
BEGIN SELECT RAISE(ABORT, 'cha_verificacoes aceita só inclusão'); END;
CREATE TRIGGER cha_verificacoes_sem_exclusao BEFORE DELETE ON cha_verificacoes
BEGIN SELECT RAISE(ABORT, 'cha_verificacoes aceita só inclusão'); END;

-- Os pedidos de cada serviço, agora com os chamados. É a mesma visão da etapa
-- 1B, com mais uma origem. O D1 aceita cinco partes numa união: a quinta passa
-- a reunir diplomas e chamados numa subconsulta. Na situação do chamado,
-- aguardar quem pediu ou outra área é ESPERA; vencido o prazo ou chegado o
-- lembrete, a rotina devolve o pedido a "Para fazer". Os CASTs deixam cada
-- coluna com o mesmo tipo em todas as partes: sem isso, a busca por um pedido
-- leria todos (conferido em ate_painel).
DROP VIEW ate_vw_fila;
CREATE VIEW ate_vw_fila AS
SELECT CAST('SOL' AS TEXT) AS origem, s.id AS origem_id,
  CAST(CASE s.tipo_codigo WHEN 'MIX' THEN (SELECT x.servico_codigo FROM mix_pedidos AS x WHERE x.solicitacao_id = s.id) ELSE s.tipo_codigo END AS TEXT) AS servico_codigo,
  CAST(CASE WHEN e.classe = 'ENCERRADA' THEN 'CONCLUIDO'
    WHEN s.tipo_codigo = 'BUSP' AND s.estado_codigo = 'EMITIDO' THEN CASE WHEN EXISTS (SELECT 1 FROM busp_pedidos AS b WHERE b.solicitacao_id = s.id AND b.aviso_retirada_em IS NOT NULL) THEN 'CONCLUIDO' ELSE 'ESPERA' END
    WHEN s.estado_codigo IN ('AGUARDANDO_FINANCEIRO', 'AGUARDANDO_IDENTIFICACAO') THEN 'ESPERA'
    WHEN e.requer_acao_equipe = 1 THEN 'FAZER' ELSE 'ESPERA' END AS TEXT) AS situacao,
  s.estado_codigo AS estado_codigo, e.rotulo AS estado_nome, s.recebido_em AS recebido_em, s.encerrado_em AS encerrado_em,
  CAST(CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS INTEGER) AS importado, s.solicitante_pessoa_id AS solicitante_pessoa_id, s.versao AS versao_pedido, e.classe AS classe
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE +e.tipo_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX', 'COL', 'BUSP')
UNION ALL
SELECT CAST('SOL' AS TEXT), s.id, CAST('BUSP.FINANCEIRO' AS TEXT),
  CAST(CASE WHEN s.estado_codigo = 'AGUARDANDO_FINANCEIRO' THEN 'FAZER' WHEN b.confirmado_em IS NULL AND s.estado_codigo = 'CANCELADO' AND b.cancelado_por_pessoa_id = s.solicitante_pessoa_id THEN 'ESPERA' ELSE 'CONCLUIDO' END AS TEXT),
  s.estado_codigo, e.rotulo, s.recebido_em, CAST(coalesce(b.confirmado_em, s.encerrado_em) AS TEXT), CAST(CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS INTEGER), s.solicitante_pessoa_id, s.versao,
  CAST(CASE WHEN b.confirmado_em IS NULL OR s.estado_codigo = 'AGUARDANDO_FINANCEIRO' THEN 'ABERTA' ELSE 'ENCERRADA' END AS TEXT)
FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id = b.solicitacao_id JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE b.caso = 'PERDA_EXTRAVIO'
UNION ALL
SELECT CAST('SOL' AS TEXT), s.id, CAST('SOL.IDENTIFICACAO' AS TEXT), CAST('FAZER' AS TEXT), s.estado_codigo, e.rotulo, s.recebido_em, CAST(NULL AS TEXT), CAST(CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS INTEGER), s.solicitante_pessoa_id, s.versao, CAST('ABERTA' AS TEXT)
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE s.identificacao_estado = 'PENDENTE'
UNION ALL
SELECT CAST('SOL' AS TEXT), s.id, CAST('SOL.IDENTIFICACAO' AS TEXT), CAST('CONCLUIDO' AS TEXT), s.estado_codigo, e.rotulo, s.recebido_em,
  CAST((SELECT max(h.ocorrido_em) FROM sol_eventos AS h WHERE h.solicitacao_id = s.id AND +h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA') AS TEXT), CAST(CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS INTEGER), s.solicitante_pessoa_id, s.versao, CAST('ENCERRADA' AS TEXT)
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE s.identificacao_estado <> 'PENDENTE' AND s.id IN (SELECT h.solicitacao_id FROM sol_eventos AS h WHERE h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA')
UNION ALL
SELECT z.origem, z.origem_id, z.servico_codigo, z.situacao, z.estado_codigo, z.estado_nome, z.recebido_em, z.encerrado_em, CAST(z.importado AS INTEGER), z.solicitante_pessoa_id, z.versao_pedido, z.classe FROM (
  SELECT CAST('DIP' AS TEXT) AS origem, p.id AS origem_id, CAST('DIP' AS TEXT) AS servico_codigo, CAST(CASE WHEN p.cancelado_em IS NOT NULL OR p.diploma_expedido = 1 THEN 'CONCLUIDO' ELSE 'FAZER' END AS TEXT) AS situacao,
    CAST(CASE WHEN p.cancelado_em IS NOT NULL THEN 'CANCELADO' WHEN p.diploma_expedido = 1 THEN 'EXPEDIDO' ELSE 'EM_ANDAMENTO' END AS TEXT) AS estado_codigo,
    CAST(CASE WHEN p.cancelado_em IS NOT NULL THEN 'Cancelado' WHEN p.diploma_expedido = 1 THEN 'Diploma expedido' ELSE 'Em andamento' END AS TEXT) AS estado_nome,
    p.criado_em AS recebido_em, CAST(coalesce(p.cancelado_em, CASE WHEN p.diploma_expedido = 1 THEN p.atualizado_em END) AS TEXT) AS encerrado_em, CAST(CASE p.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS INTEGER) AS importado, p.pessoa_id AS solicitante_pessoa_id, p.versao AS versao_pedido,
    CAST(CASE WHEN p.cancelado_em IS NOT NULL OR p.diploma_expedido = 1 THEN 'ENCERRADA' ELSE 'ABERTA' END AS TEXT) AS classe
  FROM dip_processos AS p
  UNION ALL
  SELECT CAST('CHA' AS TEXT), c.id, c.assunto_codigo, CAST(CASE c.situacao WHEN 'ABERTO' THEN 'FAZER' WHEN 'ENCERRADO' THEN 'CONCLUIDO' ELSE 'ESPERA' END AS TEXT),
    c.situacao, CAST(CASE c.situacao WHEN 'ABERTO' THEN 'Aberto' WHEN 'AGUARDANDO_SOLICITANTE' THEN 'Aguardando solicitante' WHEN 'AGUARDANDO_AREA' THEN 'Outra área' ELSE 'Concluído' END AS TEXT),
    c.recebido_em, c.encerrado_em, CAST(0 AS INTEGER), c.solicitante_pessoa_id, c.versao,
    CAST(CASE c.situacao WHEN 'ENCERRADO' THEN 'ENCERRADA' ELSE 'ABERTA' END AS TEXT)
  FROM cha_chamados AS c
) AS z;

-- Cada conclusão de cada serviço, com o setor e o responsável daquele momento,
-- agora também a de cada ciclo dos chamados. A coluna ciclo diz qual conclusão
-- do chamado é; nas outras origens fica vazia até a etapa 4. Reabrir, mudar o
-- assunto ou transferir depois não muda a linha da primeira conclusão
-- (ressalva 06).
DROP VIEW ate_vw_conclusoes;
CREATE VIEW ate_vw_conclusoes AS
SELECT c.origem AS origem, c.origem_id AS origem_id, c.servico_codigo AS servico_codigo, c.evento_seq AS evento_seq, c.concluido_em AS concluido_em,
  c.estado_codigo AS estado_codigo, c.autor_pessoa_id AS autor_pessoa_id, m.id AS movimento_id, m.para_pessoa_id AS responsavel_pessoa_id,
  coalesce(m.unidade_destino_id,
    (SELECT v.unidade_id FROM ate_servico_setores AS v WHERE v.servico_codigo = c.servico_codigo AND v.inicio_em <= c.concluido_em AND (v.fim_em IS NULL OR c.concluido_em < v.fim_em) ORDER BY v.versao DESC LIMIT 1),
    (SELECT u.id FROM ate_servicos AS z JOIN ins_unidades AS u ON u.ambito = 'IPUSP' AND u.sigla = z.setor_inicial_sigla AND u.encerrada_em IS NULL WHERE z.codigo = c.servico_codigo)) AS unidade_id,
  c.ciclo AS ciclo
FROM (
  SELECT 'SOL' AS origem, h.solicitacao_id AS origem_id,
    CASE h.tipo_codigo WHEN 'MIX' THEN (SELECT x.servico_codigo FROM mix_pedidos AS x WHERE x.solicitacao_id = h.solicitacao_id) ELSE h.tipo_codigo END AS servico_codigo,
    coalesce(a.seq, 0) AS evento_seq, h.ocorrido_em AS concluido_em, h.estado_novo_codigo AS estado_codigo, h.ator_pessoa_id AS autor_pessoa_id, CAST(NULL AS INTEGER) AS ciclo
  FROM sol_eventos AS h JOIN sol_estados AS n ON n.tipo_codigo = h.tipo_codigo AND n.codigo = h.estado_novo_codigo
    LEFT JOIN sol_estados AS o ON o.tipo_codigo = h.tipo_codigo AND o.codigo = h.estado_anterior_codigo
    LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX', 'COL', 'BUSP') AND (n.classe = 'ENCERRADA' OR (h.tipo_codigo = 'BUSP' AND h.estado_novo_codigo = 'EMITIDO'))
    AND h.estado_anterior_codigo IS NOT h.estado_novo_codigo AND coalesce(o.classe, 'ABERTA') <> 'ENCERRADA'
  UNION ALL
  SELECT 'SOL', h.solicitacao_id, 'BUSP.FINANCEIRO', coalesce(a.seq, 0), h.ocorrido_em, h.estado_novo_codigo, h.ator_pessoa_id, CAST(NULL AS INTEGER)
  FROM sol_eventos AS h LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_codigo = 'BUSP' AND h.estado_novo_codigo = 'PENDENTE_EMISSAO' AND h.estado_anterior_codigo IN ('AGUARDANDO_FINANCEIRO', 'CANCELADO')
  UNION ALL
  SELECT 'SOL', h.solicitacao_id, 'SOL.IDENTIFICACAO', coalesce(a.seq, 0), h.ocorrido_em, h.estado_novo_codigo, h.ator_pessoa_id, CAST(NULL AS INTEGER)
  FROM sol_eventos AS h LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA'
  UNION ALL
  SELECT 'DIP', l.registro_id, 'DIP', a.seq, a.ocorrido_em, CASE l.campo WHEN 'cancelado_em' THEN 'CANCELADO' ELSE 'EXPEDIDO' END, a.ator_pessoa_id, CAST(NULL AS INTEGER)
  FROM aud_alteracoes AS l JOIN aud_eventos AS a ON a.seq = l.evento_seq
  WHERE l.tabela = 'dip_processos' AND l.operacao_registro = 'ALTERACAO' AND ((l.campo = 'diploma_expedido' AND l.valor_novo = '1') OR (l.campo = 'cancelado_em' AND l.valor_novo IS NOT NULL))
  UNION ALL
  SELECT 'CHA', h.chamado_id, h.assunto_codigo, h.evento_seq, h.ocorrido_em, (SELECT k.desfecho_codigo FROM ate_ciclos AS k WHERE k.origem = 'CHA' AND k.origem_id = h.chamado_id AND k.numero = h.ciclo), h.ator_pessoa_id, h.ciclo
  FROM cha_eventos AS h
  WHERE h.situacao_nova = 'ENCERRADO' AND h.situacao_anterior IS NOT 'ENCERRADO'
) AS c
LEFT JOIN ate_movimentos AS m ON m.id = (SELECT q.id FROM ate_movimentos AS q WHERE q.origem = c.origem AND q.origem_id = c.origem_id AND q.servico_codigo = c.servico_codigo AND q.evento_seq <= c.evento_seq ORDER BY q.evento_seq DESC, q.id DESC LIMIT 1);

-- @seed módulo de pastas, desfechos, textos e listas dos chamados, os assuntos de partida (inativos até a chave sair de DESLIGADA) e as operações da etapa 2. Nenhum chamado, configuração de setor ou dia sem expediente.
INSERT INTO doc_finalidades_pasta (codigo, descricao, modulo_codigo, ativo) VALUES
  ('CHAMADO', 'Pasta de um chamado, com os arquivos da conversa, fora das pastas dos alunos.', 'cha', 1);
INSERT INTO ate_movimentos_tipos (codigo, nome, muda_responsavel) VALUES
  ('REGISTRO', 'Ficou com quem registrou o pedido', 1),
  ('MUDANCA_DE_ASSUNTO', 'Mudou de assunto', 1);
INSERT INTO ate_desfechos (codigo, nome, nome_publico, avaliavel, equipe_escolhe) VALUES
  ('ATENDIDO', 'Atendido', 'Concluído', 1, 1),
  ('ORIENTADO', 'Orientado', 'Concluído', 1, 1),
  ('NAO_ATENDIDO', 'Não atendido', 'Concluído', 1, 1),
  ('DUPLICADO', 'Duplicado', 'Concluído', 0, 1),
  ('CANCELADO', 'Cancelado pelo solicitante', 'Cancelado', 1, 0),
  ('SEM_RESPOSTA', 'Sem resposta', 'Concluído', 0, 0);
INSERT INTO ate_parametros_tipos (codigo, nome, unidade_medida, padrao, minimo, maximo) VALUES
  ('COBRANCA', 'Intervalo entre cobranças', 'DIAS_UTEIS', 5, 1, 60),
  ('REABERTURA', 'Prazo para reabrir', 'DIAS_CORRIDOS', 10, 1, 90),
  ('LEMBRETE_AREA', 'Lembrete de outra área', 'DIAS_UTEIS', 5, 1, 60);
INSERT INTO ate_avaliacao_perguntas (versao, pergunta, pergunta_en, ativa) VALUES
  (1, 'Como foi o atendimento que você recebeu?', 'How was the service you received?', 1);
INSERT INTO ate_avaliacao_entradas (codigo, nome) VALUES
  ('PORTAL', 'Página do pedido, no portal');
INSERT INTO ate_avisos_modos (codigo, nome, ordem) VALUES
  ('NAO_INFORMA', 'Não é informado', 0),
  ('VE_NO_PEDIDO', 'Vê no pedido', 1),
  ('VE_E_EMAIL', 'Vê no pedido e recebe e-mail', 2);
INSERT INTO cha_origens (codigo, nome, ativo) VALUES
  ('PORTAL_INTERNO', 'Portal, com cadastro', 1),
  ('PORTAL_EXTERNO', 'Portal, sem cadastro', 0),
  ('EQUIPE', 'Registrado pela equipe', 1);
INSERT INTO cha_canais (codigo, nome, ordem) VALUES
  ('BALCAO', 'Balcão', 0),
  ('TELEFONE', 'Telefone', 1),
  ('WHATSAPP', 'WhatsApp', 2),
  ('EMAIL', 'E-mail', 3),
  ('OUTRO', 'Outro', 4);
INSERT INTO cha_autores_tipos (codigo, nome) VALUES
  ('SOLICITANTE', 'Quem pediu'),
  ('EQUIPE', 'Equipe'),
  ('PARECERISTA', 'Parecerista'),
  ('SISTEMA', 'Sistema');
INSERT INTO cha_naturezas (codigo, nome) VALUES
  ('ABERTURA', 'Abertura'),
  ('RESPOSTA', 'Resposta'),
  ('PERGUNTA', 'Pergunta'),
  ('COMPLEMENTO', 'Complemento'),
  ('REABERTURA', 'Reabertura');
INSERT INTO cha_eventos_tipos (codigo, nome, nome_publico) VALUES
  ('ABERTO', 'Quem pediu abriu o pedido', 'Você abriu o pedido'),
  ('REGISTRADO', 'A equipe registrou o pedido', 'O pedido foi registrado pela equipe'),
  ('RESPONDIDO', 'A equipe respondeu', NULL),
  ('PERGUNTADO', 'A equipe perguntou e aguarda quem pediu', 'O prazo parou até a sua resposta'),
  ('RESPOSTA_RECEBIDA', 'Quem pediu respondeu', 'Você respondeu e o prazo voltou a contar'),
  ('COMPLEMENTADO', 'Quem pediu acrescentou informação', NULL),
  ('COBRADO', 'Quem pediu cobrou a resposta', 'Você cobrou a resposta'),
  ('AGUARDA_AREA', 'Passou a aguardar outra área', NULL),
  ('RETOMADO', 'Voltou a "Para fazer"', NULL),
  ('LEMBRETE', 'Voltou a "Para fazer" pelo lembrete ou pelo prazo', NULL),
  ('PREVISAO', 'A equipe informou nova data', 'A equipe informou uma nova data'),
  ('ANOTADO', 'Nota interna', NULL),
  ('ASSUNTO', 'Mudou de assunto', NULL),
  ('CONCLUIDO', 'A equipe concluiu', 'O pedido foi concluído'),
  ('CANCELADO', 'Quem pediu cancelou', 'Você cancelou o pedido'),
  ('REABERTO', 'Quem pediu reabriu', 'Você reabriu o pedido'),
  ('REABERTO_EQUIPE', 'A equipe reabriu', 'A equipe reabriu o pedido'),
  ('EMAIL_ENVIADO', 'O e-mail saiu', NULL),
  ('EMAIL_FALHOU', 'O e-mail não saiu', NULL);
INSERT INTO ate_servicos (codigo, nome, menu_id, lado, segue_calendario, setor_inicial_sigla, ordem, ativo) VALUES
  ('CHA.FORMADO', 'Documento de quem já se formou', 'gerenciador-chamados', NULL, 0, 'GRADIP', 20, 0),
  ('CHA.CANCELAMENTO', 'Cancelamento de matrícula', 'gerenciador-chamados', NULL, 0, 'GRADIP', 21, 0),
  ('CHA.ENCERRAMENTO', 'Encerramento de habilitação', 'gerenciador-chamados', NULL, 0, 'GRADIP', 22, 0),
  ('CHA.DISCIPLINA', 'Trancamento ou exclusão de disciplina', 'gerenciador-chamados', NULL, 0, 'GRADIP', 23, 0),
  ('CHA.MATRICULA', 'Matrícula em disciplina', 'gerenciador-chamados', NULL, 0, 'GRADIP', 24, 0),
  ('CHA.REQUISITOS', 'Requisitos e créditos', 'gerenciador-chamados', NULL, 0, 'GRADIP', 25, 0),
  ('CHA.OUTRO', 'Outro assunto, ou não sei', 'gerenciador-chamados', NULL, 0, 'GRADIP', 99, 0);
INSERT INTO cha_assuntos (codigo, orientacao, publico, restrito, fixo, ativo, alterado_em) VALUES
  ('CHA.FORMADO', 'Diploma, histórico e atestado de quem já se formou costumam sair direto no sistema Alumni da USP. Se o que você precisa não está lá, conte aqui.', 'CADASTRO', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.CANCELAMENTO', 'Cancelar a matrícula encerra o seu vínculo com a USP. Conte o que aconteceu e o que você precisa.', 'CADASTRO', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.ENCERRAMENTO', 'Diga qual habilitação você quer encerrar e a partir de qual semestre.', 'CADASTRO', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.DISCIPLINA', 'Este pedido tem formulário próprio. Use o formulário, ou siga aqui se a sua dúvida é outra.', 'CADASTRO', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.MATRICULA', NULL, 'EQUIPE', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.REQUISITOS', NULL, 'EQUIPE', 0, 0, 1, '2026-12-30T00:00:00.000Z'),
  ('CHA.OUTRO', 'Conte com as suas palavras. A equipe encaminha para quem resolve.', 'TODOS', 0, 1, 1, '2026-12-30T00:00:00.000Z');
INSERT INTO cha_assunto_formularios (assunto_codigo, servico_codigo) VALUES
  ('CHA.DISCIPLINA', 'TRP'),
  ('CHA.DISCIPLINA', 'EXC');
INSERT INTO ace_areas_permissao_menus (menu_id, area_id, ordem, atualizada_em)
  SELECT 'gerenciador-chamados', (SELECT area_id FROM ace_areas_permissao_menus WHERE menu_id = 'gerenciador-trancamento'), 20, '2026-12-30T00:00:00.000Z';
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('CHA.ENTRADA.CONSULTAR', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Posição da chave dos chamados, quantos estão abertos e o que falta para mudar; somente mestre.', '0.1.0', 1),
  ('CHA.ENTRADA.GRAVAR', 'cha', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Muda a chave dos chamados entre desligada, só a equipe e aberta; somente mestre. Não desliga com chamado aberto.', '0.1.0', 1),
  ('CHA.CONFIG.CONSULTAR', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Assuntos, respostas prontas e avisos do setor; chefia em exercício ou mestre.', '0.1.0', 1),
  ('CHA.ASSUNTO.GRAVAR', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria ou altera um assunto do setor: nome, orientação, público, formulário indicado, restrição e se está em uso; chefia em exercício ou mestre.', '0.1.0', 1),
  ('CHA.PRONTA.GRAVAR', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria, altera ou tira de uso uma resposta pronta do setor; chefia em exercício ou mestre. Não altera mensagem já enviada.', '0.1.0', 1),
  ('CHA.FORMULARIO.CONSULTAR', 'cha', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Diz se "Outros assuntos" está aberto e lista os assuntos do público da pessoa, com a orientação e o formulário indicado.', '0.1.0', 1),
  ('CHA.PEDIDO.ENVIAR', 'cha', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 0, 'Abre um chamado, com protocolo e data prometida. Repetir o envio devolve o mesmo.', '0.1.0', 1),
  ('CHA.PEDIDO.CONSULTAR', 'cha', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Os próprios chamados, ou um deles com a conversa pública, a data e o que a pessoa pode fazer agora. Não lê nota, parecer nem arquivo interno.', '0.1.0', 1),
  ('CHA.PEDIDO.RESPONDER', 'cha', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 0, 'Responde a uma pergunta da equipe, e o prazo volta a contar, ou reabre um chamado concluído dentro do prazo.', '0.1.0', 1),
  ('CHA.PEDIDO.COMPLEMENTAR', 'cha', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Acrescenta informação ou arquivo a um chamado aberto, sem mudar data, situação nem responsável.', '0.1.0', 1),
  ('CHA.PEDIDO.COBRAR', 'cha', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Registra a cobrança de um chamado vencido, fora do intervalo do setor.', '0.1.0', 1),
  ('CHA.PEDIDO.CANCELAR', 'cha', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 0, 'Cancela o próprio chamado ainda aberto. Nada se apaga.', '0.1.0', 1),
  ('CHA.CHAMADO.CONSULTAR', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'O chamado inteiro, com conversa, notas, histórico e o que a pessoa pode fazer; quem alcança o chamado.', '0.1.0', 1),
  ('CHA.CHAMADO.DESTINO', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Para quem passou um chamado que estava com quem pergunta; só o nome, e só dentro do mesmo setor.', '0.1.0', 1),
  ('CHA.REGISTRO.CONSULTAR', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'O que o registro pela equipe precisa: assuntos, canais e a busca de quem pediu pelo nome ou número USP.', '0.1.0', 1),
  ('CHA.CHAMADO.REGISTRAR', 'cha', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Registra um pedido que chegou por outro canal; fica com quem registrou, que nunca é quem pediu.', '0.1.0', 1),
  ('CHA.CHAMADO.RESPONDER', 'cha', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Envia mensagem a quem pediu e, na mesma gravação, aguarda a resposta ou conclui. Retida se chegou mensagem que a pessoa não viu.', '0.1.0', 1),
  ('CHA.CHAMADO.PREVISAO', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Informa a quem pediu uma nova data e o motivo; a data prometida no início fica guardada.', '0.1.0', 1),
  ('CHA.CHAMADO.ANOTAR', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Grava uma nota que só a equipe lê.', '0.1.0', 1),
  ('CHA.CHAMADO.AGUARDAR_AREA', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Põe o chamado à espera de outra área, com lembrete. O prazo continua contando.', '0.1.0', 1),
  ('CHA.CHAMADO.RETOMAR', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Traz o chamado de volta a "Para fazer".', '0.1.0', 1),
  ('CHA.CHAMADO.ENCERRAR', 'cha', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Conclui sem mensagem nova, com o desfecho. Retida se chegou mensagem que a pessoa não viu.', '0.1.0', 1),
  ('CHA.CHAMADO.REABRIR', 'cha', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Reabre um chamado concluído pela equipe; começa outro ciclo, e o anterior não muda.', '0.1.0', 1),
  ('CHA.CHAMADO.MUDAR_ASSUNTO', 'cha', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Muda o assunto e, se for pedido, o responsável, numa gravação só. Não altera protocolo, conversa, data nem prazo.', '0.1.0', 1),
  ('CHA.ANEXO.ABRIR', 'cha', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Emite o bilhete de leitura de um arquivo da conversa; quem alcança o chamado, conferido de novo na entrega.', '0.1.0', 1),
  ('CHA.ROTINA.LEMBRAR', 'cha', 'ALTERACAO', 'SISTEMA', 'MEDIA', 0, 'Rotina: devolve a "Para fazer" o chamado que esperava outra área, no dia do lembrete ou depois que o prazo vence.', '0.1.0', 1),
  ('ATE.AVISO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Define o que quem pediu fica sabendo na transferência e liga ou desliga o resumo diário do setor; chefia em exercício ou mestre.', '0.3.0', 1),
  ('ATE.NOTIFICACAO.REENVIAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Põe de novo na fila o e-mail que não saiu, de um pedido que a pessoa alcança. Envio incerto pede confirmação; e-mail enviado nunca volta.', '0.3.0', 1),
  ('ATE.AVALIACAO.ENVIAR', 'ate', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Grava a nota e o comentário de quem pediu sobre uma conclusão, uma vez só.', '0.3.0', 1),
  ('ATE.AVALIACAO.LISTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Avaliações do setor com filtros, sem protocolo e sem nome de quem avaliou; chefia em exercício ou mestre.', '0.3.0', 1),
  ('ATE.AVALIACAO.EXPORTAR', 'ate', 'LEITURA', 'PERFIL', 'ALTA', 1, 'A mesma lista em planilha; chefia em exercício ou mestre.', '0.3.0', 1),
  ('ATE.AVALIACAO.RESUMIR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'O próprio resumo: quantas respostas e quantas de cada nota, a partir de cinco, sem comentário nem pedido.', '0.3.0', 1),
  ('ATE.ROTINA.AVISAR', 'ate', 'ALTERACAO', 'SISTEMA', 'MEDIA', 0, 'Rotina: prepara, dez minutos depois do fato, os avisos por e-mail de transferência, de pedido que já está com a equipe e do início de substituição ou cobertura.', '0.3.0', 1),
  ('ATE.ROTINA.RESUMIR', 'ate', 'ALTERACAO', 'SISTEMA', 'MEDIA', 0, 'Rotina: prepara o resumo diário de pedidos sem responsável dos setores que o ligaram, um por dia útil.', '0.3.0', 1),
  ('INS.DIAS.CONSULTAR', 'ins', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Dias sem expediente em vigor; quem tem cargo de chefia ou o mestre.', '0.3.0', 1),
  ('INS.DIAS.GRAVAR', 'ins', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Inclui ou retira um dia sem expediente e recalcula os prazos abertos de todos os setores; somente mestre.', '0.3.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0083_cha_chamados.sql', 'cha', 'EXPANSAO', 0, 'Cria o módulo cha (chamados), com assuntos, conversa, arquivos, notas internas, eventos e a chave de entrada em três posições, que nasce desligada. No módulo ate, cria os ciclos com prazo, as pausas, as previsões, as cobranças e a avaliação do atendimento, que valem para qualquer origem. No módulo ins, os dias sem expediente. Refaz as visões das filas e das conclusões para incluir os chamados. Só acrescenta; os assuntos entram inativos.', 'ADR-B007', 'CHA-R01, CHA-R02, CHA-R03, CHA-R04, CHA-R06, CHA-R07, CHA-R08, CHA-R09, CHA-R10, CHA-R12, CHA-R14, CHA-R15, CHA-R19, PRZ-R01, PRZ-R03, PRZ-R04, PRZ-R07, PRZ-R13, PRZ-R14, PRZ-R15, PRZ-R18, CMP-R01, CMP-R09, AVI-R13, SAT-R01, SAT-R03, SAT-R04. Decisões D-59 a D-69.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'ba438e9824a743c2e5c7ccab12a61ab078937b00e7554acc1cbaaffd5a7d44af');
