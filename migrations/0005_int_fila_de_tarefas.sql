-- =====================================================================
-- MIGRATION 0005_int_fila_de_tarefas.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/05_int.sql (sha256 295e16fe84562832615dcd27dff952c66d75cbe1456ac6d6f7a85efe6b8a5651).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela int_clientes
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Clientes autorizados a buscar e concluir tarefas (o adaptador Apps Script de cada ambiente). A conta de execução esperada é conferida no token de identidade que o adaptador apresenta.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo.
-- @consumidores Worker (autenticação do adaptador), int_tarefas, int_tentativas.
-- @alteracao O cliente (código e descrição) entra por migration; a conta de execução de cada ambiente é preenchida pela operação INT.CLIENTE.SALVAR, auditada, porque o valor real nunca vai para o Git (como serviços e janelas, ADR-B009).
-- @exclusao Nunca; cliente retirado fica com ativo = 0.
CREATE TABLE int_clientes (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do cliente (ex.: ADAPTADOR_WORKSPACE).
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 300), -- N0 | O que o cliente é.
  conta_execucao TEXT NULL CHECK (conta_execucao IS NULL OR (length(conta_execucao) BETWEEN 6 AND 254 AND conta_execucao = lower(conta_execucao))), -- N1 | E-mail da conta institucional que executa o adaptador; preenchido na configuração do ambiente.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = recusado.
);

-- @tabela int_tipos_tarefa
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Tipos de tarefa que o adaptador sabe executar, com limites de tentativa e de reserva e a forma de garantir que repetir a tarefa não duplica o efeito.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo. Operações hoje feitas direto pelo Apps Script: criar pasta, salvar arquivo, mover arquivo (moveTo), enviar e-mail, gerar documento por modelo.
-- @consumidores int_tarefas, adaptador.
-- @alteracao Só por migration (natureza DADOS_REFERENCIA), junto com a versão do adaptador.
-- @exclusao Nunca.
CREATE TABLE int_tipos_tarefa (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 5 AND 60 AND codigo GLOB '?*.?*.?*' AND codigo NOT GLOB '*[^A-Z0-9_.]*'), -- N0 | SERVICO.OBJETO.ACAO (ex.: DRIVE.ARQUIVO.MOVER).
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 500), -- N0 | O que a tarefa faz.
  idempotencia TEXT NOT NULL CHECK (length(idempotencia) BETWEEN 10 AND 500), -- N0 | Como o adaptador evita efeito duplicado ao repetir a tarefa.
  max_tentativas INTEGER NOT NULL CHECK (typeof(max_tentativas) = 'integer' AND max_tentativas BETWEEN 1 AND 20), -- N0 | Tentativas antes de FALHA_DEFINITIVA.
  reserva_segundos INTEGER NOT NULL CHECK (typeof(reserva_segundos) = 'integer' AND reserva_segundos BETWEEN 30 AND 3600), -- N0 | Tempo da reserva; vencida, a tarefa volta para a fila.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita tarefa nova.
);

-- @tabela int_cliente_tipos
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Quais tipos de tarefa cada cliente pode executar (menor privilégio também para o adaptador).
-- @classe N0
-- @retencao Permanente.
-- @origem Novo.
-- @consumidores Worker (reserva de tarefas).
-- @alteracao Só por migration.
-- @exclusao Por migration.
CREATE TABLE int_cliente_tipos (
  cliente_codigo TEXT NOT NULL REFERENCES int_clientes (codigo), -- N0 | Cliente.
  tipo_codigo TEXT NOT NULL REFERENCES int_tipos_tarefa (codigo), -- N0 | Tipo de tarefa permitido.
  PRIMARY KEY (cliente_codigo, tipo_codigo)
);
CREATE INDEX int_cliente_tipos_tipo ON int_cliente_tipos (tipo_codigo); -- Chave estrangeira.

-- @tabela int_tarefas
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Caixa de saída transacional para o Google Workspace. A tarefa nasce no mesmo batch do fato que a exige; o adaptador reserva, executa e conclui. A referência à entidade de origem é polimórfica por ser infraestrutura (exceção registrada em MODELO_LOGICO.md, seção 2.9).
-- @classe N1
-- @retencao Técnica: tarefas concluídas podem ter payload_json apagado depois do prazo de guarda (A VALIDAR INSTITUCIONALMENTE, DP-11); a linha fica.
-- @origem Novo. Substitui as gravações diretas e fracionadas do Apps Script (lições A2, A3a e A3b do Gerenciador de Diplomas).
-- @consumidores Adaptador Apps Script, módulos que acompanham o resultado (doc, sol, col, dip), painel técnico.
-- @alteracao Só o módulo int, pelas operações INT.TAREFA.RESERVAR, INT.TAREFA.CONCLUIR, INT.TAREFA.REPROCESSAR e INT.TAREFA.CANCELAR. Os módulos criam tarefas chamando o serviço de int.
-- @exclusao Não.
CREATE TABLE int_tarefas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID); enviado ao adaptador como chave de idempotência.
  tipo_codigo TEXT NOT NULL REFERENCES int_tipos_tarefa (codigo), -- N0 | O que fazer.
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo que pediu; a reação dele grava o efeito da conclusão no mesmo batch (ARQUITETURA.md, seção 4, R5).
  entidade_tabela TEXT NOT NULL CHECK (length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela GLOB '[a-z]*_*' AND entidade_tabela NOT GLOB '*[^a-z0-9_]*'), -- N0 | Tabela da entidade que originou a tarefa.
  entidade_id TEXT NOT NULL CHECK (length(entidade_id) BETWEEN 1 AND 64), -- N1 | Chave da entidade na tabela de origem.
  chave_deduplicacao TEXT NOT NULL UNIQUE CHECK (length(chave_deduplicacao) BETWEEN 8 AND 200), -- N1 | Mesma intenção = mesma chave (ex.: tipo + documento + destino); impede tarefa duplicada.
  estado TEXT NOT NULL CHECK (estado IN ('PENDENTE', 'EM_EXECUCAO', 'CONCLUIDA', 'FALHA_REPROCESSAVEL', 'FALHA_DEFINITIVA', 'CANCELADA')), -- N1 | Ciclo da tarefa (INTEGRACOES_GOOGLE.md, seção 3).
  payload_json TEXT NULL CHECK (payload_json IS NULL OR (json_valid(payload_json) AND length(payload_json) <= 20000)), -- N2 | Parâmetros da tarefa (IDs de Drive, nomes de arquivo). Sem segredo; pode conter dado pessoal (nome do arquivo).
  resultado_json TEXT NULL CHECK (resultado_json IS NULL OR (json_valid(resultado_json) AND length(resultado_json) <= 4000)), -- N1 | Resultado devolvido (ex.: ID do arquivo criado).
  tentativas INTEGER NOT NULL DEFAULT 0 CHECK (typeof(tentativas) = 'integer' AND tentativas >= 0), -- N1 | Tentativas já feitas.
  disponivel_em TEXT NOT NULL CHECK (disponivel_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | A partir de quando pode ser reservada (espera crescente entre tentativas).
  reservada_por TEXT NULL REFERENCES int_clientes (codigo), -- N1 | Cliente que reservou.
  reservada_ate TEXT NULL CHECK (reservada_ate IS NULL OR reservada_ate GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim da reserva; vencida, outro ciclo pode reservar.
  erro_codigo TEXT NULL CHECK (erro_codigo IS NULL OR (length(erro_codigo) <= 60 AND erro_codigo NOT GLOB '*[^A-Z0-9_]*')), -- N1 | Código do último erro.
  erro_mensagem TEXT NULL CHECK (erro_mensagem IS NULL OR length(erro_mensagem) <= 500), -- N1 | Mensagem do último erro, sem dado pessoal nem ID completo.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Criação (UTC).
  concluida_em TEXT NULL CHECK (concluida_em IS NULL OR concluida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim (UTC), em CONCLUIDA, FALHA_DEFINITIVA ou CANCELADA.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista (reserva e conclusão).
  CHECK ((estado = 'EM_EXECUCAO') = (reservada_por IS NOT NULL AND reservada_ate IS NOT NULL)),
  CHECK ((estado IN ('CONCLUIDA', 'FALHA_DEFINITIVA', 'CANCELADA')) = (concluida_em IS NOT NULL))
);
CREATE INDEX int_tarefas_fila ON int_tarefas (estado, disponivel_em); -- Reserva: próximas tarefas pendentes ou reprocessáveis.
CREATE INDEX int_tarefas_entidade ON int_tarefas (entidade_tabela, entidade_id); -- Tarefas de uma entidade (acompanhamento).
CREATE INDEX int_tarefas_tipo ON int_tarefas (tipo_codigo); -- Chave estrangeira.
CREATE INDEX int_tarefas_modulo ON int_tarefas (modulo_codigo); -- Chave estrangeira.
CREATE INDEX int_tarefas_cliente ON int_tarefas (reservada_por) WHERE reservada_por IS NOT NULL; -- Chave estrangeira.

-- @tabela int_tentativas
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Histórico de cada tentativa de execução de uma tarefa, para diagnóstico e reconciliação.
-- @classe N1
-- @retencao Técnica, A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Novo.
-- @consumidores Painel técnico, reconciliação.
-- @alteracao Inserção ao reservar; atualização única ao terminar.
-- @exclusao Pela rotina de limpeza, depois do prazo de guarda.
CREATE TABLE int_tentativas (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  tarefa_id TEXT NOT NULL REFERENCES int_tarefas (id), -- N1 | Tarefa.
  numero INTEGER NOT NULL CHECK (typeof(numero) = 'integer' AND numero >= 1), -- N1 | Número da tentativa.
  cliente_codigo TEXT NOT NULL REFERENCES int_clientes (codigo), -- N1 | Quem executou.
  iniciada_em TEXT NOT NULL CHECK (iniciada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Reserva (UTC).
  terminada_em TEXT NULL CHECK (terminada_em IS NULL OR terminada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Resposta do adaptador (UTC).
  resultado TEXT NULL CHECK (resultado IS NULL OR resultado IN ('SUCESSO', 'FALHA_REPROCESSAVEL', 'FALHA_DEFINITIVA', 'RESERVA_VENCIDA')), -- N1 | Desfecho; NULL enquanto em execução.
  erro_codigo TEXT NULL CHECK (erro_codigo IS NULL OR (length(erro_codigo) <= 60 AND erro_codigo NOT GLOB '*[^A-Z0-9_]*')), -- N1 | Código do erro.
  erro_mensagem TEXT NULL CHECK (erro_mensagem IS NULL OR length(erro_mensagem) <= 500), -- N1 | Mensagem, sem dado pessoal.
  CHECK ((terminada_em IS NULL) = (resultado IS NULL))
);
CREATE UNIQUE INDEX int_tentativas_tarefa ON int_tentativas (tarefa_id, numero); -- Uma linha por tentativa; chave estrangeira.
CREATE INDEX int_tentativas_cliente ON int_tentativas (cliente_codigo); -- Chave estrangeira.

-- @tabela int_mensagens
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Mensagens de e-mail a enviar pelo Gmail institucional (recibos, avisos de conclusão e de rejeição). O envio é uma tarefa GMAIL.MENSAGEM.ENVIAR; esta tabela guarda o conteúdo e o estado que os módulos mostram.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Recomendação: apagar corpo e assunto depois do prazo de guarda e manter a linha.
-- @origem Envios diretos do legado (MailApp/GmailApp): recibos dos formulários da exclusão, dos trancamentos, da habilitação e da colação 2.0; avisos dos gerenciadores de trancamento total e de habilitações (coluna E-mail Enviado e reserva "ENVIANDO…"). Texto N3 do aluno não entra no corpo (DP-28).
-- @consumidores sol_notificacoes, dip_comunicacoes, adaptador.
-- @alteracao Só o módulo int. RASCUNHO e PRONTA podem ser editadas pelo módulo dono antes do envio; depois só o estado muda.
-- @exclusao Não.
CREATE TABLE int_mensagens (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo que pediu a mensagem.
  finalidade TEXT NOT NULL CHECK (length(finalidade) BETWEEN 5 AND 80 AND finalidade NOT GLOB '*[^A-Z0-9_.]*'), -- N0 | Código da finalidade (ex.: COL.RECIBO, TRT.AVISO_CONCLUSAO).
  estado TEXT NOT NULL CHECK (estado IN ('RASCUNHO', 'PRONTA', 'ENVIADA', 'FALHOU', 'ENVIO_INCERTO', 'CANCELADA')), -- N1 | ENVIO_INCERTO: o adaptador começou o envio e não confirmou; só a equipe decide reenviar (INT-R05).
  assunto TEXT NULL CHECK (assunto IS NULL OR length(assunto) <= 300), -- N2 | Assunto; NULL depois do expurgo.
  corpo_texto TEXT NULL CHECK (corpo_texto IS NULL OR length(corpo_texto) <= 20000), -- N2 | Corpo em texto; NULL depois do expurgo.
  corpo_html TEXT NULL CHECK (corpo_html IS NULL OR length(corpo_html) <= 60000), -- N2 | Corpo em HTML (opcional).
  responder_para TEXT NULL CHECK (responder_para IS NULL OR length(responder_para) <= 254), -- N1 | Endereço de resposta: NULL nos recibos, que saem como "não responder" (INT-R02); nos avisos da equipe, o endereço institucional do Serviço (INT-R07).
  tarefa_id TEXT NULL UNIQUE REFERENCES int_tarefas (id), -- N1 | Tarefa de envio.
  gmail_mensagem_id TEXT NULL CHECK (gmail_mensagem_id IS NULL OR length(gmail_mensagem_id) <= 200), -- N1 | Identificador devolvido pelo Gmail, quando houver.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Criação (UTC).
  enviada_em TEXT NULL CHECK (enviada_em IS NULL OR enviada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Confirmação do envio (UTC).
  expurgada_em TEXT NULL CHECK (expurgada_em IS NULL OR expurgada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando o conteúdo foi apagado pelo prazo de guarda.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((estado = 'ENVIADA') = (enviada_em IS NOT NULL)),
  CHECK (expurgada_em IS NULL OR (assunto IS NULL AND corpo_texto IS NULL AND corpo_html IS NULL)),
  CHECK (estado IN ('RASCUNHO', 'CANCELADA') OR expurgada_em IS NOT NULL OR (assunto IS NOT NULL AND corpo_texto IS NOT NULL))
);
CREATE INDEX int_mensagens_modulo ON int_mensagens (modulo_codigo, estado); -- Chave estrangeira; mensagens por estado.

-- @tabela int_mensagem_destinatarios
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Destinatários de cada mensagem, com o papel (PARA, CC, CCO) e, quando conhecida, a pessoa.
-- @classe N2
-- @retencao A mesma da mensagem.
-- @origem Novo.
-- @consumidores Adaptador (montagem do e-mail), atendimento ("o recibo foi para qual endereço?").
-- @alteracao Só antes do envio.
-- @exclusao Junto com o expurgo da mensagem, se a decisão DP-11 assim definir.
CREATE TABLE int_mensagem_destinatarios (
  mensagem_id TEXT NOT NULL REFERENCES int_mensagens (id), -- N1 | Mensagem.
  endereco TEXT NOT NULL CHECK (length(endereco) BETWEEN 6 AND 254 AND endereco = lower(endereco)), -- N2 | Endereço do destinatário.
  papel TEXT NOT NULL CHECK (papel IN ('PARA', 'CC', 'CCO')), -- N1 | Papel no envio.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa destinatária, quando conhecida.
  PRIMARY KEY (mensagem_id, endereco, papel)
);
CREATE INDEX int_mensagem_destinatarios_pessoa ON int_mensagem_destinatarios (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira; mensagens enviadas a uma pessoa.

-- @tabela int_divergencias
-- @dominio Transversal — Integrações
-- @modulo int
-- @finalidade Divergências encontradas pela reconciliação entre o banco e o Google (arquivo registrado que sumiu do Drive, pasta movida à mão, e-mail com envio incerto). Não corrige nada sozinha.
-- @classe N1
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Novo; generaliza o diagnóstico do legado (pedidos parados há mais de 15 minutos, conferência depois de gravar).
-- @consumidores Painel técnico, equipe responsável pelo módulo.
-- @alteracao Inserção pela reconciliação; resolução pela operação INT.DIVERGENCIA.RESOLVER.
-- @exclusao Não.
CREATE TABLE int_divergencias (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Tipo de divergência (ex.: ARQUIVO_AUSENTE, PASTA_FORA_DO_LUGAR).
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo afetado.
  entidade_tabela TEXT NOT NULL CHECK (length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela NOT GLOB '*[^a-z0-9_]*'), -- N0 | Tabela da entidade afetada.
  entidade_id TEXT NOT NULL CHECK (length(entidade_id) BETWEEN 1 AND 64), -- N1 | Chave da entidade.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 1000), -- N1 | O que foi encontrado, sem dado pessoal.
  detectada_em TEXT NOT NULL CHECK (detectada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Detecção (UTC).
  estado TEXT NOT NULL CHECK (estado IN ('ABERTA', 'RESOLVIDA', 'IGNORADA')), -- N1 | Situação.
  resolvida_em TEXT NULL CHECK (resolvida_em IS NULL OR resolvida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Resolução (UTC).
  resolvida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem resolveu.
  resolucao TEXT NULL CHECK (resolucao IS NULL OR length(resolucao) <= 1000), -- N1 | O que foi feito.
  CHECK ((estado = 'ABERTA') = (resolvida_em IS NULL)),
  CHECK (estado = 'ABERTA' OR (resolvida_por_pessoa_id IS NOT NULL AND resolucao IS NOT NULL))
);
CREATE INDEX int_divergencias_abertas ON int_divergencias (modulo_codigo, estado); -- Fila de divergências; chave estrangeira.
CREATE INDEX int_divergencias_entidade ON int_divergencias (entidade_tabela, entidade_id); -- Divergências de uma entidade.
CREATE INDEX int_divergencias_resolvida_por ON int_divergencias (resolvida_por_pessoa_id) WHERE resolvida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed int_tipos_tarefa: operações que o legado já faz no Google, mais a
-- conferência da reconciliação (INTEGRACOES_GOOGLE.md, seção 8).
INSERT INTO int_tipos_tarefa (codigo, descricao, idempotencia, max_tentativas, reserva_segundos, ativo) VALUES
  ('DRIVE.PASTA.CRIAR', 'Cria uma pasta no Drive dentro de uma pasta conhecida.', 'Antes de criar, procura na pasta de destino uma pasta com a propriedade gradipTarefa igual ao id da tarefa e devolve a existente.', 5, 120, 1),
  ('DRIVE.ARQUIVO.ENVIAR', 'Copia um arquivo da área temporária para uma pasta do Drive.', 'Arquivo criado com a propriedade gradipTarefa = id da tarefa; repetição devolve o arquivo já criado. SHA-256 conferido depois de gravar.', 5, 300, 1),
  ('DRIVE.ARQUIVO.MOVER', 'Move um arquivo para outra pasta (moveTo), mantendo o mesmo ID.', 'Se o arquivo já está na pasta de destino, conclui sem mover de novo.', 5, 120, 1),
  ('GMAIL.MENSAGEM.ENVIAR', 'Envia uma mensagem de int_mensagens pela conta institucional.', 'Registro ENVIANDO/ENVIADA por id de mensagem nas propriedades do adaptador antes e depois do envio; reserva vencida sem confirmação vira ENVIO_INCERTO, nunca reenvio automático.', 3, 300, 1),
  ('DOCS.DOCUMENTO.GERAR', 'Gera documento a partir de modelo do Google Docs (ofício, certificado, lista de formandos) e salva na pasta indicada.', 'Documento gerado com a propriedade gradipTarefa = id da tarefa; repetição devolve o existente.', 3, 300, 1),
  ('AUD.ANCORA.EXPORTAR', 'Grava fora do banco (planilha ou arquivo da conta institucional) o hash mais recente da corrente da auditoria.', 'Uma linha por âncora, com o número do evento; repetição não acrescenta linha nova para o mesmo número.', 5, 120, 1),
  ('DRIVE.CONFERENCIA.EXECUTAR', 'Confere no Drive uma página de pastas e arquivos registrados (existe, fora da lixeira, na pasta esperada) e devolve as diferenças para a reconciliação.', 'Só lê o Drive; repetir a mesma página devolve o mesmo resultado, e a reconciliação não registra de novo uma divergência já aberta para a mesma entidade.', 3, 300, 1);

-- @seed operações do módulo int.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('int', 'LEITOR', 'Leitor de integrações', 'Acompanha a fila de tarefas, as mensagens e as divergências.', 1),
  ('int', 'ADMINISTRADOR', 'Administrador de integrações', 'Reprocessa, cancela tarefas e resolve divergências.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('INT.TAREFA.RESERVAR', 'int', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador reserva as próximas tarefas que pode executar.', '0.1.0', 1),
  ('INT.TAREFA.CONCLUIR', 'int', 'INTEGRACAO', 'SISTEMA', 'MEDIA', 0, 'O adaptador devolve o resultado de uma tarefa reservada; no mesmo batch, a reação do módulo que pediu a tarefa grava o efeito nele (fato int.TAREFA_CONCLUIDA, R5).', '0.1.0', 1),
  ('INT.TAREFAS.CONSULTAR', 'int', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista tarefas, tentativas, mensagens e divergências.', '0.1.0', 1),
  ('INT.TAREFA.REPROCESSAR', 'int', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Devolve à fila uma tarefa em falha ou confirma o reenvio de mensagem com envio incerto.', '0.1.0', 1),
  ('INT.TAREFA.CANCELAR', 'int', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cancela tarefa que ainda não concluiu (pendente ou em falha reprocessável).', '0.1.0', 1),
  ('INT.DIVERGENCIA.RESOLVER', 'int', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Registra a resolução de uma divergência de reconciliação.', '0.1.0', 1),
  ('INT.CLIENTE.SALVAR', 'int', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Preenche ou troca a conta de execução de um cliente no ambiente (o adaptador) e o ativa ou desativa; o valor real nunca vai para o Git.', '0.1.0', 1),
  ('INT.RECONCILIACAO.EXECUTAR', 'int', 'MANUTENCAO', 'SISTEMA', 'MEDIA', 0, 'Rotina agendada que compara o banco com o Google e registra divergências.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'int', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'int' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'int', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'int' AND exige = 'PERFIL' AND natureza = 'LEITURA';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0005_int_fila_de_tarefas.sql', 'int', 'CRIACAO', 0, 'Cria o módulo int (Integrações) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/05_int.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'f0becfaee82481f9f897e8fcbda129942381a7b0945506f7d4ce66734a0cdc06');
