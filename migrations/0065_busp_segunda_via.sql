-- =====================================================================
-- MIGRATION 0065_busp_segunda_via.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/65_busp.sql (sha256 9bee05129f568aa361938da1b1629dfea53f7a7165bb28eeaaec0b3f2961f249).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('busp', '2ª via do BUSP', 'Benefícios e serviços', 'DOMINIO', 'Pedido de segunda via do Bilhete Único USP, da solicitação à retirada, com a Contabilidade no caso de perda ou extravio.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/dominios/busp/README.md', '2026-12-05T00:00:00.000Z');

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('BUSP', '2ª via do BUSP', 'busp', NULL, 0, 'Segunda via do Bilhete Único USP por roubo/furto ou perda/extravio. Defeito não gera pedido (BUSP-R01). Exige cadastro confirmado (BUSP-R04).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('BUSP', 'PENDENTE_ANALISE', 'Pendente de Análise', 'Pendente de análise', 'ABERTA', 1, 1, 1, 'Roubo ou furto recebido, com o boletim, aguardando a análise do Serviço de Graduação (BUSP-R02).', 1),
  ('BUSP', 'AGUARDANDO_FINANCEIRO', 'Aguardando Serviço Técnico de Apoio Financeiro', 'Aguardando o Serviço Técnico de Apoio Financeiro', 'ABERTA', 1, 0, 2, 'Perda ou extravio aguardando o recolhimento da Contabilidade (BUSP-R03).', 1),
  ('BUSP', 'PENDENTE_EMISSAO', 'Pendente de Emissão', 'Em emissão pelo Serviço de Graduação', 'ABERTA', 1, 0, 3, 'Recolhimento confirmado. A Graduação ainda vai registrar a emissão no Júpiter (BUSP-R07).', 1),
  ('BUSP', 'EMITIDO', 'Emitido', 'Emitido', 'ABERTA', 0, 0, 4, 'A Graduação registrou a emissão. O aviso de retirada é um passo seguinte, no mesmo estado (BUSP-R06).', 1),
  ('BUSP', 'CANCELADO', 'Cancelado', 'Cancelado', 'ENCERRADA', 0, 0, 5, 'Análise de roubo ou furto não aceita. A linha permanece. Perda ou extravio não se cancela por esta tela (BUSP-R05).', 1);

INSERT INTO sol_campos_texto (codigo, descricao, classe, ativo) VALUES
  ('CPF', 'CPF informado no pedido de 2ª via do BUSP, no formato 000.000.000-00.', 'N2', 1);

INSERT INTO doc_tipos (codigo, nome, tamanho_maximo_bytes, classe_conteudo, ativo) VALUES
  ('BUSP_BO', 'Boletim de ocorrência', 10485760, 'N3', 1),
  ('BUSP_RECIBO', 'Recibo do recolhimento', 10485760, 'N2', 1),
  ('BUSP_RECOLHIMENTO', 'Recolhimento', 10485760, 'N2', 1);
INSERT INTO doc_tipo_formatos (tipo_codigo, formato_codigo) VALUES
  ('BUSP_BO', 'PDF'), ('BUSP_BO', 'JPEG'), ('BUSP_BO', 'PNG'),
  ('BUSP_RECIBO', 'PDF'), ('BUSP_RECIBO', 'JPEG'), ('BUSP_RECIBO', 'PNG'),
  ('BUSP_RECOLHIMENTO', 'PDF'), ('BUSP_RECOLHIMENTO', 'JPEG'), ('BUSP_RECOLHIMENTO', 'PNG');

-- @tabela busp_pedidos
-- @dominio Benefícios e serviços
-- @modulo busp
-- @finalidade Dados do pedido de 2ª via que não cabem no núcleo: o caso, quem emitiu, quem confirmou o recolhimento e os carimbos de aviso e de cancelamento.
-- @classe N1
-- @retencao A mesma do pedido. Nada é apagado (BUSP-R05).
-- @origem Aba Pedidos da planilha SEGUNDA_VIA_BUSP do legado, colunas Tipo, Status, Data Emissão/Responsável, Aviso Retirada Enviado, Data Cancelamento/Responsável e Data Confirmação Financeiro.
-- @consumidores Formulário do aluno, gerenciador do Serviço de Graduação, Painel do BUSP da Contabilidade, Meus pedidos.
-- @alteracao Criação em BUSP.PEDIDO.ENVIAR. Carimbos em BUSP.PEDIDO.EMITIR, BUSP.PEDIDO.CANCELAR, BUSP.PEDIDO.AVISAR e BUSP.FINANCEIRO.CONFIRMAR, no mesmo batch do estado.
-- @exclusao Não.
CREATE TABLE busp_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL DEFAULT 'BUSP' CHECK (tipo_codigo = 'BUSP'), -- N0 | Fixo: o pedido é de 2ª via do BUSP.
  caso TEXT NOT NULL CHECK (caso IN ('ROUBO_FURTO', 'PERDA_EXTRAVIO')), -- N0 | Roubo/furto ou perda/extravio. Defeito não é gravado (BUSP-R01).
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK (ensaio IN (0, 1)), -- N1 | Pedido de ensaio, sem e-mail.
  emitido_em TEXT NULL CHECK (emitido_em IS NULL OR emitido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante em que a Graduação registrou a emissão (UTC).
  emitido_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou a emissão.
  aviso_emissao_em TEXT NULL CHECK (aviso_emissao_em IS NULL OR aviso_emissao_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante em que o aviso de emissão foi para a fila. NULL se a equipe não marcou o aviso.
  aviso_retirada_em TEXT NULL CHECK (aviso_retirada_em IS NULL OR aviso_retirada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Último aviso de retirada aceito na fila. O reenvio substitui o carimbo; o anterior fica na auditoria (BUSP-R08).
  aviso_retirada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem enviou o último aviso de retirada.
  aviso_reenvios INTEGER NOT NULL DEFAULT 0 CHECK (typeof(aviso_reenvios) = 'integer' AND aviso_reenvios >= 0), -- N1 | Quantas vezes o aviso de retirada foi reenviado.
  cancelado_em TEXT NULL CHECK (cancelado_em IS NULL OR cancelado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do cancelamento na análise (UTC).
  cancelado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem cancelou.
  motivo_cancelamento TEXT NULL CHECK (motivo_cancelamento IS NULL OR length(motivo_cancelamento) BETWEEN 1 AND 1000), -- N2 | Motivo interno do cancelamento. O aluno não é avisado por e-mail (BUSP-R05).
  confirmado_em TEXT NULL CHECK (confirmado_em IS NULL OR confirmado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da confirmação do recolhimento (UTC).
  confirmado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem confirmou o recolhimento na Contabilidade (BUSP-R07).
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo),
  CHECK ((emitido_em IS NULL) = (emitido_por_pessoa_id IS NULL)),
  CHECK ((aviso_retirada_em IS NULL) = (aviso_retirada_por_pessoa_id IS NULL)),
  CHECK ((cancelado_em IS NULL) = (cancelado_por_pessoa_id IS NULL)),
  CHECK ((confirmado_em IS NULL) = (confirmado_por_pessoa_id IS NULL))
);
CREATE UNIQUE INDEX busp_pedidos_tipo ON busp_pedidos (solicitacao_id, tipo_codigo); -- Chave estrangeira composta com o núcleo.
CREATE INDEX busp_pedidos_emitido_por ON busp_pedidos (emitido_por_pessoa_id) WHERE emitido_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX busp_pedidos_aviso_por ON busp_pedidos (aviso_retirada_por_pessoa_id) WHERE aviso_retirada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX busp_pedidos_cancelado_por ON busp_pedidos (cancelado_por_pessoa_id) WHERE cancelado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX busp_pedidos_confirmado_por ON busp_pedidos (confirmado_por_pessoa_id) WHERE confirmado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX busp_pedidos_caso ON busp_pedidos (caso, solicitacao_id); -- Filas por caso, junto do estado do pedido.

-- @tabela busp_configuracao
-- @dominio Benefícios e serviços
-- @modulo busp
-- @finalidade Uma linha só com o que muda sem publicação: e-mail do aviso de perda, taxa, local, horário, prazo e a dica da catraca. O formulário e os e-mails leem daqui; o valor não se repete no código.
-- @classe N0
-- @retencao Permanente. A linha não é apagada; local, horário, prazo e dica podem ficar vazios.
-- @origem Célula F2 da aba Permissoes e os textos repetidos no formulário legado (achado F13). Em 05/12/2026 o responsável confirmou a taxa de R$ 18,38 para perda ou extravio. Local, horário, prazo e dica nascem vazios.
-- @consumidores Formulário do aluno, aviso ao Serviço Técnico de Apoio Financeiro, tela de defeito.
-- @alteracao BUSP.CONFIGURACAO.SALVAR, pelo Serviço de Graduação ou pelo administrador.
-- @exclusao Não.
CREATE TABLE busp_configuracao (
  id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1), -- N0 | Linha única.
  email_financeiro TEXT NULL CHECK (email_financeiro IS NULL OR (length(email_financeiro) BETWEEN 6 AND 254 AND email_financeiro = lower(email_financeiro) AND instr(email_financeiro, '@') > 1)), -- N2 | Destino do aviso de perda ou extravio. Vazio: o pedido fica gravado e o gerenciador mostra que o aviso não saiu.
  taxa_texto TEXT NULL CHECK (taxa_texto IS NULL OR length(taxa_texto) BETWEEN 1 AND 200), -- N0 | Taxa de perda ou extravio mostrada ao aluno. O inicial é R$ 18,38. Roubo ou furto com boletim que menciona o BUSP é isento e não usa este valor.
  local_texto TEXT NULL CHECK (local_texto IS NULL OR length(local_texto) BETWEEN 1 AND 300), -- N0 | Onde retirar e onde tratar defeito. NULL enquanto a Graduação não informar.
  horario_texto TEXT NULL CHECK (horario_texto IS NULL OR length(horario_texto) BETWEEN 1 AND 200), -- N0 | Horário do balcão. NULL enquanto a Graduação não informar.
  prazo_texto TEXT NULL CHECK (prazo_texto IS NULL OR length(prazo_texto) BETWEEN 1 AND 200), -- N0 | Prazo médio informado ao aluno. NULL enquanto a Graduação não informar.
  dica_catraca_texto TEXT NULL CHECK (dica_catraca_texto IS NULL OR length(dica_catraca_texto) BETWEEN 1 AND 500), -- N0 | Dica da catraca. NULL até a Graduação gravar o texto. Não nasce preenchida.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última gravação (UTC).
  atualizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id) -- N1 | Quem gravou por último. NULL na criação da linha.
);
CREATE INDEX busp_configuracao_autor ON busp_configuracao (atualizada_por_pessoa_id) WHERE atualizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

INSERT INTO busp_configuracao (id, taxa_texto, versao, atualizada_em) VALUES (1, 'R$ 18,38', 1, '2026-12-05T00:00:00.000Z');

INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, ativo, criado_em) VALUES
  ('BUSP', '2ª via do BUSP', 'SAZONAL', 'busp', 1, '2026-12-05T00:00:00.000Z');

INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('busp', 'GRADUACAO', 'Serviço de Graduação', 'Analisa roubo ou furto, registra a emissão e avisa a retirada.', 1),
  ('busp', 'CONTABILIDADE', 'Contabilidade', 'Vê e confirma só os pedidos de perda ou extravio no Painel do BUSP.', 1),
  ('busp', 'LEITOR', 'Leitor da 2ª via', 'Consulta as filas do Serviço de Graduação, sem decidir.', 1);
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'busp', 'PORTAL_GERENCIADO', 'Acesso por seção e menu', 'O menu libera a tela. A operação da Contabilidade exige o perfil CONTABILIDADE, concedido junto com o menu.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'busp' AND codigo = 'PORTAL_GERENCIADO');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('BUSP.FORMULARIO.CONSULTAR', 'busp', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'O aluno vê se o período está aberto, os textos configurados e os próprios pedidos, sem CPF de volta.', '0.1.0', 1),
  ('BUSP.PEDIDO.ENVIAR', 'busp', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'ALTA', 1, 'Registra roubo/furto ou perda/extravio no cadastro confirmado da sessão. Defeito é recusado. Um pedido em aberto por pessoa.', '0.1.0', 1),
  ('BUSP.PEDIDOS.LISTAR', 'busp', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Filas do Serviço de Graduação, em ordem cronológica, com busca por protocolo, nome ou número USP.', '0.1.0', 1),
  ('BUSP.PEDIDO.ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'Abre o pedido para a Graduação, com CPF, observações e anexos.', '0.1.0', 1),
  ('BUSP.PEDIDO.EMITIR', 'busp', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Registra a emissão já feita no Júpiter. Roubo só sai da análise; perda só sai de pendente de emissão.', '0.1.0', 1),
  ('BUSP.PEDIDO.CANCELAR', 'busp', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cancela só a análise de roubo ou furto. Não apaga a linha nem avisa o aluno por e-mail.', '0.1.0', 1),
  ('BUSP.PEDIDO.AVISAR', 'busp', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Avisa que o cartão pode ser retirado. Reenvio só com confirmação explícita. O carimbo diz quem enviou.', '0.1.0', 1),
  ('BUSP.PAINEL.RESUMO', 'busp', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Contagens do painel: análise, emissão, aguardando a Contabilidade e emitidos sem aviso de retirada.', '0.1.0', 1),
  ('BUSP.CONFIGURACAO.CONSULTAR', 'busp', 'LEITURA', 'PERFIL', 'BAIXA', 1, 'Lê a configuração operacional, inclusive o e-mail da Contabilidade.', '0.1.0', 1),
  ('BUSP.CONFIGURACAO.SALVAR', 'busp', 'ALTERACAO', 'PERFIL', 'MEDIA', 1, 'Grava e-mail da Contabilidade e os textos de taxa, local, horário e prazo.', '0.1.0', 1),
  ('BUSP.FINANCEIRO.LISTAR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'Lista só perda ou extravio aguardando recolhimento e o histórico que a Contabilidade já confirmou, sem CPF na lista.', '0.1.0', 1),
  ('BUSP.FINANCEIRO.ABRIR', 'busp', 'LEITURA', 'PERFIL', 'ALTA', 1, 'Abre um pedido de perda ou extravio para a Contabilidade, com CPF no detalhe e sem identificador de arquivo.', '0.1.0', 1),
  ('BUSP.FINANCEIRO.CONFIRMAR', 'busp', 'ALTERACAO', 'PERFIL', 'ALTA', 1, 'Anexa recibo e recolhimento e passa o pedido a pendente de emissão no mesmo batch do e-mail ao aluno.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'busp', 'GRADUACAO', codigo FROM ace_operacoes WHERE modulo_codigo = 'busp' AND codigo NOT LIKE 'BUSP.FINANCEIRO.%' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'busp', 'CONTABILIDADE', codigo FROM ace_operacoes WHERE modulo_codigo = 'busp' AND codigo LIKE 'BUSP.FINANCEIRO.%';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'busp', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'busp' AND codigo IN ('BUSP.PEDIDOS.LISTAR', 'BUSP.PEDIDO.ABRIR', 'BUSP.PAINEL.RESUMO');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0065_busp_segunda_via.sql', 'busp', 'CRIACAO', 0, 'Cria o pedido da 2ª via do BUSP, os estados do trâmite, a configuração operacional e o serviço sazonal fechado até a equipe programar o período.', 'ADR-B007', 'BUSP-R01, BUSP-R02, BUSP-R03, BUSP-R04, BUSP-R05, BUSP-R06, BUSP-R07, BUSP-R08, BUSP-R09, BUSP-R10, DOC-R07, DOC-R09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'c229c32e6e57cbbb375ebf8ae3a9d00b60ab95e1245436baf5e22f935b4466ed');
