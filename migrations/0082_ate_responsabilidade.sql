-- =====================================================================
-- MIGRATION 0082_ate_responsabilidade.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/82_ate_responsabilidade.sql (sha256 99d6944cbe04896c561948e7a07d04cd31b70f792642f213cc9219b246b0a511).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ate_itens
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Com quem está cada pedido ou processo em cada serviço. Sem linha, o pedido está sem responsável, na versão 0 (ATE-R02). A chave inclui o serviço porque um pedido de 2ª via do BUSP passa por dois serviços, de lados separados, e a identificação de cadastro é outra fila do mesmo pedido. Nunca guarda a situação do pedido (ATE-R12).
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Minha fila, painel da chefia, alcance dos pedidos (ESC-R01).
-- @alteracao Operações ATE de movimentação, sempre com a linha de ate_movimentos no mesmo batch; versão conferida (ATE-R04).
-- @exclusao Nunca; sem responsável é responsavel_pessoa_id NULL.
CREATE TABLE ate_itens (
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora: SOL = formulários, DIP = processos de diploma, CHA = chamados (reservado para a etapa 2).
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo; o serviço confere a existência na mesma gravação.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço em que este responsável responde pelo pedido.
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor em que o pedido está neste serviço.
  responsavel_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Responsável; NULL = "Sem responsável".
  desde_em TEXT NOT NULL CHECK (desde_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando está assim (UTC, relógio do banco).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista; soma 1 a cada movimentação.
  PRIMARY KEY (origem, origem_id, servico_codigo)
);
CREATE INDEX ate_itens_responsavel ON ate_itens (responsavel_pessoa_id, servico_codigo) WHERE responsavel_pessoa_id IS NOT NULL; -- Chave estrangeira; fila de uma pessoa.
CREATE INDEX ate_itens_servico ON ate_itens (servico_codigo, responsavel_pessoa_id); -- Chave estrangeira; pedidos de um serviço por responsável.
CREATE INDEX ate_itens_unidade ON ate_itens (unidade_id, servico_codigo); -- Chave estrangeira; pedidos de um setor.
CREATE TRIGGER ate_itens_sem_exclusao BEFORE DELETE ON ate_itens
BEGIN SELECT RAISE(ABORT, 'ate_itens não aceita exclusão'); END;

-- @tabela ate_movimentos_tipos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Tipos de movimentação, com o texto que aparece no histórico do pedido. Fica em tabela para crescer sem refazer o banco.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 13.2.
-- @consumidores Histórico do pedido.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_movimentos_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código do tipo.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Texto exibido.
  muda_responsavel INTEGER NOT NULL CHECK (muda_responsavel IN (0, 1)) -- N0 | 0 = só libera ou encerra consulta; o responsável continua o mesmo.
);

-- @tabela ate_lotes
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Uma gravação que moveu vários pedidos de uma vez, com o filtro usado e a finalidade. Cada pedido tem a própria linha em ate_movimentos (DIS-R06, HIS-R08).
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Histórico do pedido e do setor.
-- @alteracao Só inserção, no batch da operação em lote.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id): a tela lê o lote pelo setor; pessoas não se apagam.
CREATE TABLE ate_lotes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador, gerado pela tela.
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor dos pedidos; um lote não sai do setor.
  finalidade TEXT NOT NULL CHECK (finalidade IN ('MOVER', 'ANTERIORES_CUIDAR', 'ANTERIORES_CONSULTAR', 'ANTERIORES_RETIRAR', 'DIPLOMAS')), -- N0 | Para que serviu.
  quantidade INTEGER NOT NULL CHECK (typeof(quantidade) = 'integer' AND quantidade BETWEEN 1 AND 100), -- N0 | Pedidos movidos.
  filtro_json TEXT NULL CHECK (filtro_json IS NULL OR (json_valid(filtro_json) AND length(filtro_json) <= 2000)), -- N1 | Filtro da seleção: serviço, período, situação, etapa. Busca por nome ou número USP entra só como a marca de que foi usada, sem o texto.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução que gravou; liga com aud_eventos.
);
CREATE INDEX ate_lotes_unidade ON ate_lotes (unidade_id, registrado_em); -- Chave estrangeira; lotes de um setor, do mais recente para o mais antigo.
CREATE TRIGGER ate_lotes_sem_alteracao BEFORE UPDATE ON ate_lotes
BEGIN SELECT RAISE(ABORT, 'ate_lotes aceita só inclusão'); END;
CREATE TRIGGER ate_lotes_sem_exclusao BEFORE DELETE ON ate_lotes
BEGIN SELECT RAISE(ABORT, 'ate_lotes aceita só inclusão'); END;

-- @tabela ate_consultas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Liberação só de leitura de um pedido ou processo para uma pessoa, com fim obrigatório. Não torna ninguém responsável (HIS-R05, HIS-R11).
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2).
-- @consumidores Alcance dos pedidos (ESC-R01), só em leitura; Pedidos anteriores.
-- @alteracao Inserção na liberação; o encerramento antecipa o fim e registra quem encerrou.
-- @exclusao Nunca.
-- @fk_sem_indice (liberada_por_pessoa_id), (encerrada_por_pessoa_id): quem liberou ou encerrou é lido a partir da linha; pessoas não se apagam.
CREATE TABLE ate_consultas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador.
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora, como em ate_itens.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço liberado.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem pode consultar.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início, inclusivo (UTC).
  fim_em TEXT NOT NULL CHECK (fim_em GLOB '????-??-??T??:??:??.???Z' AND fim_em >= inicio_em), -- N1 | Fim, exclusivo (UTC). Encerrada antes de valer, fim = início.
  liberada_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem liberou.
  lote_id TEXT NULL REFERENCES ate_lotes (id), -- N0 | Lote da liberação, quando houve.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando a chefia encerrou antes da data; NULL = terminou ou vai terminar sozinha.
  encerrada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem encerrou.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))
);
CREATE INDEX ate_consultas_pessoa ON ate_consultas (pessoa_id, servico_codigo, fim_em); -- Chave estrangeira; o que uma pessoa pode consultar agora.
CREATE INDEX ate_consultas_item ON ate_consultas (origem, origem_id, servico_codigo); -- Liberações de um pedido.
CREATE INDEX ate_consultas_servico ON ate_consultas (servico_codigo); -- Chave estrangeira.
CREATE INDEX ate_consultas_lote ON ate_consultas (lote_id) WHERE lote_id IS NOT NULL; -- Chave estrangeira.
CREATE TRIGGER ate_consultas_sem_exclusao BEFORE DELETE ON ate_consultas
BEGIN SELECT RAISE(ABORT, 'ate_consultas não aceita exclusão'); END;

-- @tabela ate_movimentos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Histórico de mãos e de setores de cada pedido: quem era, quem ficou, de que setor saiu e em que setor ficou, quem fez, em que cargo e com qual autoridade. A última linha até uma conclusão diz com quem e em que setor o pedido estava, sem olhar a lotação atual de ninguém (ATE-R06, D-62).
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 13.2; CHAMADOS-ARQ-02, seção 3.1).
-- @consumidores Histórico do pedido, visão ate_vw_conclusoes e, na etapa 2, avaliação e relatórios.
-- @alteracao Só inserção, no batch da movimentação.
-- @exclusao Nunca.
-- @fk_sem_indice (tipo_codigo), (servico_codigo), (de_pessoa_id), (para_pessoa_id), (unidade_origem_id), (unidade_destino_id), (autor_pessoa_id), (consulta_id), (desfaz_id), (evento_seq): o histórico é lido pelo pedido ou pela sequência; nenhuma dessas linhas se apaga.
CREATE TABLE ate_movimentos (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora, como em ate_itens.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Versão do item depois desta linha.
  tipo_codigo TEXT NOT NULL REFERENCES ate_movimentos_tipos (codigo), -- N0 | O que aconteceu.
  de_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Responsável antes; NULL = sem responsável ou primeira entrada.
  para_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Responsável depois; NULL = sem responsável.
  unidade_origem_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Setor de onde saiu; NULL só na primeira entrada do pedido no serviço.
  unidade_destino_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor em que ficou, no momento da movimentação. É referência, e não a lotação de quem atende.
  autor_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez; NULL quando foi o próprio sistema.
  cargo TEXT NULL CHECK (cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')), -- N1 | Cargo em exercício do autor no setor do serviço, naquele momento; SUBSTITUTA = em substituição à chefia (CAR-R06).
  autoridade TEXT NOT NULL CHECK (autoridade IN ('RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'MESTRE', 'SISTEMA')), -- N1 | O que permitiu o ato; o mesmo valor do evento da execução.
  recado TEXT NULL CHECK (recado IS NULL OR length(trim(recado)) BETWEEN 1 AND 1000), -- N2 | Recado a quem recebe, opcional. Interno: não aparece para quem pediu.
  lote_id TEXT NULL REFERENCES ate_lotes (id), -- N0 | Lote, quando houve.
  consulta_id TEXT NULL REFERENCES ate_consultas (id), -- N0 | Liberação de consulta, nos tipos de consulta.
  desfaz_id INTEGER NULL REFERENCES ate_movimentos (id), -- N0 | Movimentação desfeita, no tipo DESFAZIMENTO.
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou; liga com aud_eventos.
  evento_seq INTEGER NOT NULL REFERENCES aud_eventos (seq), -- N0 | Número do evento em aud_eventos (seq). É a mesma numeração dos eventos do pedido e decide a ordem entre mover e concluir, mesmo com horários iguais.
  UNIQUE (origem, origem_id, servico_codigo, versao),
  CHECK (autoridade = 'SISTEMA' OR autor_pessoa_id IS NOT NULL),
  CHECK (autoridade <> 'CHEFIA' OR cargo IS NOT NULL),
  CHECK (unidade_origem_id IS NOT NULL OR (versao = 1 AND de_pessoa_id IS NULL))
);
CREATE INDEX ate_movimentos_item ON ate_movimentos (origem, origem_id, servico_codigo, evento_seq); -- Histórico de um pedido na ordem da auditoria.
CREATE INDEX ate_movimentos_lote ON ate_movimentos (lote_id) WHERE lote_id IS NOT NULL; -- Chave estrangeira; pedidos de um lote.
CREATE INDEX ate_movimentos_execucao ON ate_movimentos (execucao_id); -- Movimentações de uma execução.
CREATE TRIGGER ate_movimentos_sem_alteracao BEFORE UPDATE ON ate_movimentos
BEGIN SELECT RAISE(ABORT, 'ate_movimentos aceita só inclusão'); END;
CREATE TRIGGER ate_movimentos_sem_exclusao BEFORE DELETE ON ate_movimentos
BEGIN SELECT RAISE(ABORT, 'ate_movimentos aceita só inclusão'); END;

-- @tabela ate_avisos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Liga um aviso por e-mail à equipe ao pedido e à pessoa que o motivaram. É por aqui que o aviso que ainda não saiu é cancelado quando o pedido muda de mãos (AVI-R11). Os avisos a quem pediu continuam em sol_notificacoes e dip_comunicacoes.
-- @classe N1
-- @retencao A mesma da mensagem.
-- @origem Novo (arquitetura dos chamados, regra AVI-R11).
-- @consumidores Movimentações e reserva de tarefas do adaptador.
-- @alteracao Só inclusão, na gravação que cria a mensagem. Na etapa 1B nenhuma operação cria esses avisos.
-- @exclusao Nunca.
CREATE TABLE ate_avisos (
  mensagem_id TEXT NOT NULL PRIMARY KEY REFERENCES int_mensagens (id), -- N1 | Mensagem (pertence a um único pedido e a uma única pessoa).
  origem TEXT NOT NULL CHECK (origem IN ('SOL', 'DIP', 'CHA')), -- N0 | Onde o pedido mora, como em ate_itens.
  origem_id TEXT NOT NULL CHECK (length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) || substr(origem_id, 14, 1) || substr(origem_id, 19, 1) || substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32), -- N1 | Pedido ou processo.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço em que a pessoa responde pelo pedido.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | A quem o aviso é dirigido.
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC).
);
CREATE INDEX ate_avisos_item ON ate_avisos (origem, origem_id, servico_codigo, pessoa_id); -- Avisos de um pedido, conferidos a cada movimentação.
CREATE INDEX ate_avisos_pessoa ON ate_avisos (pessoa_id); -- Chave estrangeira.
CREATE INDEX ate_avisos_servico ON ate_avisos (servico_codigo); -- Chave estrangeira.
CREATE TRIGGER ate_avisos_sem_alteracao BEFORE UPDATE ON ate_avisos
BEGIN SELECT RAISE(ABORT, 'ate_avisos aceita só inclusão'); END;
CREATE TRIGGER ate_avisos_sem_exclusao BEFORE DELETE ON ate_avisos
BEGIN SELECT RAISE(ABORT, 'ate_avisos aceita só inclusão'); END;

-- Concluídos dos últimos dias, para achar os que ficaram sem aviso a quem pediu
-- sem ler todos os antigos a cada vez que alguém abre a própria fila.
CREATE INDEX sol_solicitacoes_concluidas ON sol_solicitacoes (tipo_codigo, estado_alterado_em) WHERE estado_codigo = 'CONCLUIDO'; -- Concluídos por serviço e data.

-- @tabela ate_viradas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Quando as filas entraram em vigor e quando voltaram atrás. Vale a última linha. A contagem de abertos por serviço no instante da virada permite provar que nenhum pedido se perdeu.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 18.4).
-- @consumidores Operações ATE da etapa 1B; "Abertos antes da virada" (HIS-R01).
-- @alteracao Só inserção, pela operação ATE.VIRADA.GRAVAR, só pelo mestre.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id): a tabela tem poucas linhas; pessoas não se apagam.
CREATE TABLE ate_viradas (
  versao INTEGER PRIMARY KEY CHECK (versao >= 1), -- N0 | Sequencial; também é a versão que a tela confere.
  ligada INTEGER NOT NULL CHECK (ligada IN (0, 1)), -- N0 | 1 = filas em vigor; 0 = comportamento anterior, com as atribuições guardadas.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC, relógio do banco).
  contagem_json TEXT NOT NULL CHECK (json_valid(contagem_json) AND length(contagem_json) <= 4000), -- N0 | Abertos por serviço no instante, só números.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez.
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32) -- N0 | Execução que gravou; liga com aud_eventos.
);
CREATE TRIGGER ate_viradas_sem_alteracao BEFORE UPDATE ON ate_viradas
BEGIN SELECT RAISE(ABORT, 'ate_viradas aceita só inclusão'); END;
CREATE TRIGGER ate_viradas_sem_exclusao BEFORE DELETE ON ate_viradas
BEGIN SELECT RAISE(ABORT, 'ate_viradas aceita só inclusão'); END;

-- @tabela ate_alcances_em_curso
-- @dominio Atendimento
-- @modulo ate
-- @finalidade A decisão de alcance da execução em curso, tomada uma vez por serviço no instante do banco. A guarda, a classificação, o evento, as escritas e as leituras do mesmo batch leem daqui, para que a autoridade que permitiu o ato seja uma só (ESC-R01, ressalva 03).
-- @classe N1
-- @retencao Nenhuma: a linha só existe dentro do batch.
-- @origem Novo (mandato da etapa 1B).
-- @consumidores Unidade de trabalho do Worker (worker/banco/unidade.mjs).
-- @alteracao Só inserção, logo depois da marca.
-- @exclusao Pela penúltima instrução do mesmo batch; se uma instrução falha, o rollback a desfaz.
-- @fk_sem_indice (servico_codigo), (unidade_id), (pessoa_id): a linha não sobrevive ao batch.
CREATE TABLE ate_alcances_em_curso (
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução em curso.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço decidido.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Setor vigente do serviço.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa da conta; NULL em conta de setor.
  cargo TEXT NULL CHECK (cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')), -- N1 | Cargo em exercício nesse setor.
  autoridade TEXT NULL CHECK (autoridade IS NULL OR autoridade IN ('RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'CONSULTA', 'MESTRE')), -- N1 | O que permite; NULL = não alcança.
  PRIMARY KEY (execucao_id, servico_codigo)
);

-- Pedidos de cada serviço, com a situação lida do próprio pedido (ATE-R01,
-- ATE-R12): FAZER = pede ação da equipe, ESPERA = aberto sem pedir ação,
-- CONCLUIDO. A 2ª via do BUSP aparece em dois serviços, cada um com a própria
-- situação, e a identificação (pendente ou já decidida pela equipe) é outra
-- fila do mesmo pedido. A coluna classe só serve para achar os abertos pelo
-- índice: todo pedido aberto ou em espera é ABERTA, e quem decide é situacao.
-- Os CAST deixam cada coluna com o mesmo tipo nas partes da união; sem isso o
-- banco lê a visão inteira para achar os pedidos de uma pessoa. São cinco
-- partes, o máximo que o D1 aceita numa união.
CREATE VIEW ate_vw_fila AS
SELECT 'SOL' AS origem, s.id AS origem_id,
  CASE s.tipo_codigo WHEN 'MIX' THEN (SELECT x.servico_codigo FROM mix_pedidos AS x WHERE x.solicitacao_id = s.id) ELSE s.tipo_codigo END AS servico_codigo,
  CASE WHEN e.classe = 'ENCERRADA' THEN 'CONCLUIDO'
    WHEN s.tipo_codigo = 'BUSP' AND s.estado_codigo = 'EMITIDO' THEN CASE WHEN EXISTS (SELECT 1 FROM busp_pedidos AS b WHERE b.solicitacao_id = s.id AND b.aviso_retirada_em IS NOT NULL) THEN 'CONCLUIDO' ELSE 'ESPERA' END
    WHEN s.estado_codigo IN ('AGUARDANDO_FINANCEIRO', 'AGUARDANDO_IDENTIFICACAO') THEN 'ESPERA'
    WHEN e.requer_acao_equipe = 1 THEN 'FAZER' ELSE 'ESPERA' END AS situacao,
  s.estado_codigo AS estado_codigo, e.rotulo AS estado_nome, s.recebido_em AS recebido_em, s.encerrado_em AS encerrado_em,
  CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END AS importado, s.solicitante_pessoa_id AS solicitante_pessoa_id, s.versao AS versao_pedido, e.classe AS classe
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE +e.tipo_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX', 'COL', 'BUSP')
UNION ALL
SELECT 'SOL', s.id, 'BUSP.FINANCEIRO',
  CASE WHEN s.estado_codigo = 'AGUARDANDO_FINANCEIRO' THEN 'FAZER' WHEN b.confirmado_em IS NULL AND s.estado_codigo = 'CANCELADO' AND b.cancelado_por_pessoa_id = s.solicitante_pessoa_id THEN 'ESPERA' ELSE 'CONCLUIDO' END,
  s.estado_codigo, e.rotulo, s.recebido_em, CAST(coalesce(b.confirmado_em, s.encerrado_em) AS TEXT), CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END, s.solicitante_pessoa_id, s.versao,
  CAST(CASE WHEN b.confirmado_em IS NULL OR s.estado_codigo = 'AGUARDANDO_FINANCEIRO' THEN 'ABERTA' ELSE 'ENCERRADA' END AS TEXT)
FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id = b.solicitacao_id JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE b.caso = 'PERDA_EXTRAVIO'
UNION ALL
SELECT 'SOL', s.id, 'SOL.IDENTIFICACAO', 'FAZER', s.estado_codigo, e.rotulo, s.recebido_em, CAST(NULL AS TEXT), CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END, s.solicitante_pessoa_id, s.versao, CAST('ABERTA' AS TEXT)
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE s.identificacao_estado = 'PENDENTE'
UNION ALL
SELECT 'SOL', s.id, 'SOL.IDENTIFICACAO', 'CONCLUIDO', s.estado_codigo, e.rotulo, s.recebido_em,
  CAST((SELECT max(h.ocorrido_em) FROM sol_eventos AS h WHERE h.solicitacao_id = s.id AND +h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA') AS TEXT), CASE s.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END, s.solicitante_pessoa_id, s.versao, CAST('ENCERRADA' AS TEXT)
FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE s.identificacao_estado <> 'PENDENTE' AND s.id IN (SELECT h.solicitacao_id FROM sol_eventos AS h WHERE h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA')
UNION ALL
SELECT 'DIP', p.id, 'DIP', CASE WHEN p.cancelado_em IS NOT NULL OR p.diploma_expedido = 1 THEN 'CONCLUIDO' ELSE 'FAZER' END,
  CAST(CASE WHEN p.cancelado_em IS NOT NULL THEN 'CANCELADO' WHEN p.diploma_expedido = 1 THEN 'EXPEDIDO' ELSE 'EM_ANDAMENTO' END AS TEXT),
  CAST(CASE WHEN p.cancelado_em IS NOT NULL THEN 'Cancelado' WHEN p.diploma_expedido = 1 THEN 'Diploma expedido' ELSE 'Em andamento' END AS TEXT),
  p.criado_em, CAST(coalesce(p.cancelado_em, CASE WHEN p.diploma_expedido = 1 THEN p.atualizado_em END) AS TEXT), CASE p.origem WHEN 'MIGRACAO' THEN 1 ELSE 0 END, p.pessoa_id, p.versao,
  CAST(CASE WHEN p.cancelado_em IS NOT NULL OR p.diploma_expedido = 1 THEN 'ENCERRADA' ELSE 'ABERTA' END AS TEXT)
FROM dip_processos AS p;

-- Cada conclusão de cada serviço, com o setor e o responsável daquele momento
-- (SA-01, ressalva 06). A ordem é a de aud_eventos.seq: vale a última
-- movimentação até a conclusão. Sem movimentação, o setor é o que o serviço
-- tinha naquela data, e não há responsável individual. Quem reabre e conclui
-- de novo gera outra linha; a primeira não muda.
CREATE VIEW ate_vw_conclusoes AS
SELECT c.origem AS origem, c.origem_id AS origem_id, c.servico_codigo AS servico_codigo, c.evento_seq AS evento_seq, c.concluido_em AS concluido_em,
  c.estado_codigo AS estado_codigo, c.autor_pessoa_id AS autor_pessoa_id, m.id AS movimento_id, m.para_pessoa_id AS responsavel_pessoa_id,
  coalesce(m.unidade_destino_id,
    (SELECT v.unidade_id FROM ate_servico_setores AS v WHERE v.servico_codigo = c.servico_codigo AND v.inicio_em <= c.concluido_em AND (v.fim_em IS NULL OR c.concluido_em < v.fim_em) ORDER BY v.versao DESC LIMIT 1),
    (SELECT u.id FROM ate_servicos AS z JOIN ins_unidades AS u ON u.ambito = 'IPUSP' AND u.sigla = z.setor_inicial_sigla AND u.encerrada_em IS NULL WHERE z.codigo = c.servico_codigo)) AS unidade_id
FROM (
  SELECT 'SOL' AS origem, h.solicitacao_id AS origem_id,
    CASE h.tipo_codigo WHEN 'MIX' THEN (SELECT x.servico_codigo FROM mix_pedidos AS x WHERE x.solicitacao_id = h.solicitacao_id) ELSE h.tipo_codigo END AS servico_codigo,
    coalesce(a.seq, 0) AS evento_seq, h.ocorrido_em AS concluido_em, h.estado_novo_codigo AS estado_codigo, h.ator_pessoa_id AS autor_pessoa_id
  FROM sol_eventos AS h JOIN sol_estados AS n ON n.tipo_codigo = h.tipo_codigo AND n.codigo = h.estado_novo_codigo
    LEFT JOIN sol_estados AS o ON o.tipo_codigo = h.tipo_codigo AND o.codigo = h.estado_anterior_codigo
    LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX', 'COL', 'BUSP') AND (n.classe = 'ENCERRADA' OR (h.tipo_codigo = 'BUSP' AND h.estado_novo_codigo = 'EMITIDO'))
    AND h.estado_anterior_codigo IS NOT h.estado_novo_codigo AND coalesce(o.classe, 'ABERTA') <> 'ENCERRADA'
  UNION ALL
  SELECT 'SOL', h.solicitacao_id, 'BUSP.FINANCEIRO', coalesce(a.seq, 0), h.ocorrido_em, h.estado_novo_codigo, h.ator_pessoa_id
  FROM sol_eventos AS h LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_codigo = 'BUSP' AND h.estado_novo_codigo = 'PENDENTE_EMISSAO' AND h.estado_anterior_codigo IN ('AGUARDANDO_FINANCEIRO', 'CANCELADO')
  UNION ALL
  SELECT 'SOL', h.solicitacao_id, 'SOL.IDENTIFICACAO', coalesce(a.seq, 0), h.ocorrido_em, h.estado_novo_codigo, h.ator_pessoa_id
  FROM sol_eventos AS h LEFT JOIN aud_eventos AS a ON a.execucao_id = h.execucao_id
  WHERE h.tipo_evento_codigo = 'IDENTIFICACAO_DECIDIDA'
  UNION ALL
  SELECT 'DIP', l.registro_id, 'DIP', a.seq, a.ocorrido_em, CASE l.campo WHEN 'cancelado_em' THEN 'CANCELADO' ELSE 'EXPEDIDO' END, a.ator_pessoa_id
  FROM aud_alteracoes AS l JOIN aud_eventos AS a ON a.seq = l.evento_seq
  WHERE l.tabela = 'dip_processos' AND l.operacao_registro = 'ALTERACAO' AND ((l.campo = 'diploma_expedido' AND l.valor_novo = '1') OR (l.campo = 'cancelado_em' AND l.valor_novo IS NOT NULL))
) AS c
LEFT JOIN ate_movimentos AS m ON m.id = (SELECT q.id FROM ate_movimentos AS q WHERE q.origem = c.origem AND q.origem_id = c.origem_id AND q.servico_codigo = c.servico_codigo AND q.evento_seq <= c.evento_seq ORDER BY q.evento_seq DESC, q.id DESC LIMIT 1);

-- @seed tipos de movimentação e operações da etapa 1B, parte 1. Nenhum responsável, movimentação, liberação ou virada.
INSERT INTO ate_movimentos_tipos (codigo, nome, muda_responsavel) VALUES
  ('ENTRADA', 'Entrou pelo destino configurado', 1),
  ('CRIACAO', 'Ficou com quem criou o processo', 1),
  ('ATRIBUICAO', 'A chefia atribuiu', 1),
  ('TRANSFERENCIA', 'Transferiu', 1),
  ('DEVOLUCAO', 'Devolveu à chefia', 1),
  ('REDISTRIBUICAO', 'A chefia redistribuiu', 1),
  ('FICOU_COM_CHEFIA', 'A chefia ficou com o pedido', 1),
  ('ATENDIMENTO', 'Ficou com quem atendeu', 1),
  ('DESFAZIMENTO', 'Desfez a movimentação', 1),
  ('MUDANCA_DE_SETOR', 'Mudou de setor', 1),
  ('PERDA_DE_ACESSO', 'Voltou a ficar sem responsável por perda de acesso', 1),
  ('ANTERIOR_ATRIBUIDO', 'Atribuição de pedido anterior', 1),
  ('ANTERIOR_RETIRADO', 'Retirada de atribuição', 1),
  ('CONSULTA_LIBERADA', 'Consulta liberada', 0),
  ('CONSULTA_ENCERRADA', 'Consulta encerrada', 0),
  ('INCORPORACAO', 'Cadastros da mesma pessoa foram unidos', 1);
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('ATE.VIRADA.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Situação das filas, abertos por serviço agora e na virada e o que falta para ligar; somente mestre.', '0.2.0', 1),
  ('ATE.VIRADA.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Põe as filas em vigor ou volta ao comportamento anterior, com a contagem de abertos do instante; somente mestre. Não dá responsável a nenhum pedido.', '0.2.0', 1),
  ('ATE.ITEM.ATRIBUIR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Dá um pedido aberto sem responsável a uma pessoa do setor com edição no serviço; chefia em exercício ou mestre. Não altera o pedido.', '0.2.0', 1),
  ('ATE.ITEM.HISTORICO', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Com quem o pedido está e por quais pessoas e setores passou; quem alcança o pedido.', '0.2.0', 1),
  ('ATE.ITEM.TRANSFERIR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Passa o pedido a outra pessoa do setor com edição no serviço, com recado opcional; o responsável ou a chefia em exercício. Não altera o pedido.', '0.2.0', 1),
  ('ATE.ITEM.DEVOLVER', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Devolve um pedido aberto a "Sem responsável", com recado opcional; o responsável ou a chefia em exercício.', '0.2.0', 1),
  ('ATE.ITEM.DESFAZER', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Desfaz a movimentação que a própria pessoa acabou de fazer, se ninguém mexeu depois.', '0.2.0', 1),
  ('ATE.LOTE.MOVER', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Move até cem pedidos abertos de um setor para uma pessoa ou para "Sem responsável", tudo ou nada; chefia em exercício ou mestre.', '0.2.0', 1),
  ('ATE.DESTINO.LISTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Quem pode receber pedidos dos serviços informados, com ausência e cobertura; a quantidade de cada pessoa só para a chefia.', '0.2.0', 1),
  ('ATE.FILA.MINHA', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Pedidos que estão com a pessoa da sessão, os da equipe quando o serviço é aberto ao setor e os liberados para consulta. Não aceita outra pessoa.', '0.2.0', 1),
  ('ATE.PAINEL.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Quantos pedidos abertos cada pessoa do setor tem e quantos estão sem responsável; só números, sem quem pediu. Chefia em exercício ou mestre.', '0.2.0', 1),
  ('ATE.FILA.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'A fila de uma pessoa do setor ou a dos pedidos sem responsável, uma por vez; chefia em exercício ou mestre.', '0.2.0', 1),
  ('ATE.NOVIDADE.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Diz se mudou algo no que a pessoa alcança, sem dizer o quê.', '0.2.0', 1),
  ('ATE.ANTERIORES.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abertos antes da virada por formulário, concluídos com filtro e processos de diploma por colação, só do setor; chefia em exercício ou mestre.', '0.2.0', 1),
  ('ATE.ANTERIORES.PREVER', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Prévia da atribuição de pedidos anteriores: quantos, de que tipo, para quem, para quê e o que fica de fora. Não grava.', '0.2.0', 1),
  ('ATE.ANTERIORES.ATRIBUIR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Atribui até cem pedidos anteriores conferidos na prévia, para cuidar ou só para consultar até uma data, tudo ou nada. Não altera o pedido.', '0.2.0', 1),
  ('ATE.ANTERIORES.RETIRAR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Encerra a responsabilidade ou a consulta de até cem pedidos; o histórico guarda o começo e o fim.', '0.2.0', 1),
  ('ATE.DIPLOMAS.ATRIBUIR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Atribui até cem processos de diploma conferidos na prévia; os pedidos de colação das mesmas pessoas só com a marca expressa. Não altera o processo.', '0.2.0', 1),
  ('ATE.VER_COMO.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'De quem o mestre pode ver as filas, com setor e cargo; somente mestre. A visão em si usa as operações de leitura, com a pessoa escolhida e sem gravar.', '0.2.0', 1),
  ('ATE.ROTINA.ACESSOS', 'ate', 'ALTERACAO', 'SISTEMA', 'MEDIA', 0, 'Rotina: registra a volta a "Sem responsável" dos pedidos abertos de quem perdeu o acesso ao serviço ou ao setor.', '0.2.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0082_ate_responsabilidade.sql', 'ate', 'EXPANSAO', 0, 'Acrescenta ao módulo ate o responsável de cada pedido e processo, o histórico de movimentações com setor de origem e de destino, os lotes, a liberação de consulta com prazo, a decisão de alcance da execução em curso, a ligação do aviso à equipe com o pedido e o registro da virada das filas. Cria as visões das filas e das conclusões. Só acrescenta: nas tabelas que já existem, entra um índice em sol_solicitacoes, e nada mais muda; nenhum pedido ganha responsável e nenhum acesso muda. As operações só respondem com a chave CHAMADOS_1B ligada no Worker.', 'ADR-B007', 'ATE-R01, ATE-R02, ATE-R03, ATE-R04, ATE-R05, ATE-R06, ATE-R12, ATE-R13, DIS-R06, HIS-R01, HIS-R05, HIS-R06, HIS-R08, ESC-R01, ESC-R10, CAR-R06, AVI-R11. Mandato da etapa 1B (docs/chamados/PROPOSTA_MANDATO_1B.md), autorizado pelo responsável em 29/12/2026, e D-62.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'f4b32007631c6b051bdcede5f148f6e3bba03194719ba65f3a742cdec182d1a8');
