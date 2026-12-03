-- =====================================================================
-- MIGRATION 0061_col_pedidos_colacao.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/61_col.sql (sha256 e56ea22c494c9249ac2f7ea0f64063dc7b9befb966e5a204a808bfbf86cbd478).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('COL', 'Pedido de colação de grau', 'col', 'PCG', 1, 'Pedido de colação de grau de uma colação (semestre AAAAS), com documentos. A falta de cadastro não impede protocolar no prazo (PCG-DEC-007).', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, identificacao_rejeitada, ordem, descricao, ativo) VALUES
  ('COL', 'RECEBIDO', 'Recebido', 'Recebido', 'ABERTA', 0, 1, 0, 1, 'Protocolado com identificação confirmada, ainda não levado ao Gerenciador de Diplomas. Com a DP-19 aprovada, dura até a reação do encaminhamento, logo depois do batch do fato (R5); pedido que fica aqui com a identificação confirmada é reação que falhou, retomada por DIP.ENCAMINHAMENTO.EXECUTAR.', 1),
  ('COL', 'AGUARDANDO_IDENTIFICACAO', 'Aguardando identificação', 'Cadastro em conferência', 'ABERTA', 1, 0, 0, 2, 'Protocolado com identificação pendente; está na fila do módulo Pessoas.', 1),
  ('COL', 'ENCAMINHADO', 'Encaminhado ao Gerenciador de Diplomas', 'Em análise pela equipe', 'ABERTA', 0, 0, 0, 3, 'Ligado a um processo de diploma; o andamento passa a ser o do processo.', 1),
  ('COL','CONCLUIDO','Diploma expedido','Atendimento concluído','ENCERRADA',0,0,0,6,'Todas as habilitações concluídas tiveram expedição confirmada pela equipe.',1),
  ('COL','CANCELADO','Processo cancelado','Processo cancelado pela equipe','ENCERRADA',0,0,0,7,'Cancelamento motivado do processo; documentos e histórico preservados.',1),
  ('COL', 'BLOQUEADO', 'Encaminhamento bloqueado', 'Em conferência', 'ABERTA', 1, 0, 0, 4, 'Não pôde ser encaminhado sozinho (por exemplo, já existe processo da pessoa nesta colação sem pedido); a equipe resolve.', 1),
  ('COL', 'REJEITADO_IDENTIFICACAO', 'Identificação rejeitada', 'Encerrado: você pode enviar um novo pedido', 'ENCERRADA', 0, 0, 1, 5, 'A equipe rejeitou a identificação com motivo, mostrado ao aluno (decisão de 11/11/2026, COL-R13).', 1);

-- @tabela col_pedidos
-- @dominio Colação de Grau
-- @modulo col
-- @finalidade Dados próprios do pedido de colação (subtipo de sol_solicitacoes): a colação pedida, a pasta provisória dos documentos e a marca de que a equipe começou a conferência, que fecha a correção do aluno (COL-R02).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba PROTOCOLOS de PEDIDOS_COLACAO (Colação, Pasta do protocolo); Protocolo ID vira o id do pedido. conferencia_iniciada_em: na migração, gravada pelo programa de dip junto com a etapa DADOS_PESSOAIS, quando "Status — Dados Pessoais" está preenchido na linha do Registro ID.
-- @consumidores col_versoes, dip_encaminhamentos, dip_processos; COL.FORMULARIO.ABRIR e COL.PEDIDO.CORRIGIR (correção ainda possível).
-- @alteracao Criação no envio; versao_conteudo_atual sobe a cada correção aceita. conferencia_iniciada_em é preenchida uma vez, pelo módulo dip através do repositório de col, no batch que grava a primeira linha da etapa DADOS_PESSOAIS do processo ligado (ARQUITETURA.md, seção 4, R5), e não volta (L-23).
-- @exclusao Não.
CREATE TABLE col_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido (Protocolo ID do legado).
  tipo_codigo TEXT NOT NULL DEFAULT 'COL' CHECK (tipo_codigo = 'COL'), -- N0 | Fixo (chave composta).
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK(ensaio IN (0,1)), -- N1 | Marca imutável de ensaio do recebimento; liberação posterior não o converte em pedido real.
  colacao_periodo_id TEXT NOT NULL REFERENCES ins_periodos_letivos (id), -- N0 | Colação pedida (semestre AAAAS).
  pasta_id TEXT NULL REFERENCES doc_pastas (id), -- N1 | Pasta provisória do pedido ("<protocolo> · <8 primeiros do id>", decisão de 11/11/2026).
  versao_conteudo_atual INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao_conteudo_atual) = 'integer' AND versao_conteudo_atual >= 1), -- N1 | Última versão do conteúdo enviada pelo aluno.
  conferencia_iniciada_em TEXT NULL CHECK (conferencia_iniciada_em IS NULL OR conferencia_iniciada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeira gravação da etapa DADOS_PESSOAIS no processo de diploma (DIP-R02), escrita por dip; preenchida, a correção do aluno é recusada (COL-R02).
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)
);
CREATE INDEX col_pedidos_colacao ON col_pedidos (colacao_periodo_id); -- Chave estrangeira; pedidos de uma colação. Um pedido ativo por conta e colação (COL-R04) é conferido por inserção guardada (INTEGRIDADE_E_CONCORRENCIA.md, seção 4).
CREATE INDEX col_pedidos_pasta ON col_pedidos (pasta_id) WHERE pasta_id IS NOT NULL; -- Chave estrangeira.

-- @tabela col_versoes
-- @dominio Colação de Grau
-- @modulo col
-- @finalidade Cada versão do conteúdo do pedido (envio e correções), com os dados declarados em colunas próprias. Correção sem nenhuma mudança é recusada (COL-R03); correção só com prazo aberto e conferência ainda não iniciada (D3, COL-R02).
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Aba VERSOES de PEDIDOS_COLACAO (Protocolo ID, Versão, Chave de envio, E-mail da sessão, Enviada em, Dados do pedido em JSON com as chaves do legado) e os campos do formulário que o legado leva à aba Diplomas.
-- @consumidores dip_encaminhamentos (versão encaminhada), COL.FORMULARIO.ABRIR (pedido ativo), COL.PEDIDO.ABRIR (equipe). A fila de identificação e Meus pedidos não leem esta tabela: os dados da identificação pendente ficam em sol_solicitacoes (R5).
-- @alteracao Só inserção (COL.PEDIDO.ENVIAR e COL.PEDIDO.CORRIGIR).
-- @exclusao Nunca.
CREATE TABLE col_versoes (
  observacoes TEXT NULL CHECK(observacoes IS NULL OR length(observacoes)<=4000), -- N3 | Texto declarado nesta versão, inclusive a retirada de texto anterior.
  divergencia INTEGER NOT NULL DEFAULT 0 CHECK(divergencia IN (0,1)), -- N1 | Divergência declarada pelo aluno; não confirma cadastro.
  solicitacao_id TEXT NOT NULL REFERENCES col_pedidos (solicitacao_id), -- N1 | Pedido.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | 1 no envio; +1 a cada correção.
  envio_impressao TEXT NOT NULL CHECK (length(envio_impressao)=64), -- N1 | Impressão da operação para idempotência.
  conteudo_impressao TEXT NOT NULL CHECK (length(conteudo_impressao)=64), -- N1 | Impressão dos dados e documentos declarados para recusar correção sem mudança.
  chave_envio TEXT NOT NULL UNIQUE CHECK (length(chave_envio) BETWEEN 8 AND 64), -- N1 | Chave da página para esta versão (a mesma chave devolve a mesma versão).
  enviada_em TEXT NOT NULL CHECK (enviada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do servidor (UTC).
  identidade_id TEXT NULL REFERENCES ace_identidades (id), -- N1 | Conta que enviou; NULL só em versão migrada.
  email_sessao TEXT NOT NULL CHECK (length(email_sessao) BETWEEN 6 AND 254 AND email_sessao = lower(email_sessao)), -- N2 | E-mail da sessão.
  nome_informado TEXT NULL CHECK (nome_informado IS NULL OR length(nome_informado) BETWEEN 1 AND 500), -- N2 | Nome digitado (sem cadastro confirmado).
  numero_usp_informado TEXT NULL CHECK (numero_usp_informado IS NULL OR (length(numero_usp_informado) BETWEEN 1 AND 15 AND numero_usp_informado NOT GLOB '*[^0-9]*')), -- N2 | Nº USP digitado.
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso (o formulário aceita 1950 até o ano seguinte, COL-R08).
  rg_numero TEXT NULL CHECK (rg_numero IS NULL OR length(rg_numero) BETWEEN 1 AND 30), -- N2 | Nº do RG ou CIN. Nunca vai no recibo (COL-R12).
  telefone_celular TEXT NULL CHECK (telefone_celular IS NULL OR length(telefone_celular) BETWEEN 8 AND 30), -- N2 | Telefone celular (obrigatório na API, COL-R07).
  email_alternativo TEXT NULL CHECK (email_alternativo IS NULL OR (length(email_alternativo) BETWEEN 6 AND 254 AND email_alternativo GLOB '?*@?*.?*')), -- N2 | E-mail alternativo (obrigatório na API, COL-R07).
  por_procuracao INTEGER NOT NULL DEFAULT 0 CHECK (por_procuracao IN (0, 1)), -- N2 | "Colação por Procuração?".
  procurador_nome TEXT NULL CHECK (procurador_nome IS NULL OR length(procurador_nome) BETWEEN 1 AND 500), -- N2 | Nome do procurador.
  procurador_documento TEXT NULL CHECK (procurador_documento IS NULL OR length(procurador_documento) BETWEEN 1 AND 30), -- N2 | RG/CIN do procurador.
  colacao_antecipada INTEGER NOT NULL DEFAULT 0 CHECK (colacao_antecipada IN (0, 1)), -- N2 | "Colação Antecipada?".
  permanecera_matriculado INTEGER NULL CHECK (permanecera_matriculado IS NULL OR permanecera_matriculado IN (0, 1)), -- N2 | "Permanecerá Matriculado?".
  PRIMARY KEY (solicitacao_id, versao),
  CHECK (por_procuracao = 0 OR (procurador_nome IS NOT NULL AND procurador_documento IS NOT NULL)),
  CHECK (por_procuracao = 1 OR (procurador_nome IS NULL AND procurador_documento IS NULL))
);
CREATE INDEX col_versoes_identidade ON col_versoes (identidade_id) WHERE identidade_id IS NOT NULL; -- Chave estrangeira.

-- @tabela col_versao_habilitacoes
-- @dominio Colação de Grau
-- @modulo col
-- @finalidade Situação declarada de cada habilitação numa versão do pedido: concluída (com ano) ou pendente. A chave impede declarar a mesma habilitação como concluída e pendente (COL-R05).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Campos do formulário levados à aba Diplomas: "Habilitação(ões) solicitada(s)", "{Bacharelado | Licenciatura | Formação de Psicólogo(a)} — concluiu?/ano", "Habilitação(ões) Pendente(s)" (texto separado por vírgula). A equivalência "solicitada = concluída" é conferida na migração.
-- @consumidores dip_habilitacoes (cópia no encaminhamento), conferência da equipe.
-- @alteracao Só inserção, com a versão.
-- @exclusao Nunca.
CREATE TABLE col_versao_habilitacoes (
  solicitacao_id TEXT NOT NULL, -- N1 | Pedido.
  versao INTEGER NOT NULL, -- N1 | Versão.
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação.
  situacao_declarada TEXT NOT NULL CHECK (situacao_declarada IN ('CONCLUIDA', 'PENDENTE')), -- N2 | O que o aluno declarou.
  ano_conclusao INTEGER NULL CHECK (ano_conclusao IS NULL OR (typeof(ano_conclusao) = 'integer' AND ano_conclusao BETWEEN 1900 AND 2200)), -- N2 | Ano de conclusão declarado.
  PRIMARY KEY (solicitacao_id, versao, habilitacao_id),
  FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao),
  CHECK (situacao_declarada = 'CONCLUIDA' OR ano_conclusao IS NULL)
);
CREATE INDEX col_versao_habilitacoes_habilitacao ON col_versao_habilitacoes (habilitacao_id); -- Chave estrangeira.

-- @tabela col_documentos
-- @dominio Colação de Grau
-- @modulo col
-- @finalidade Documentos de cada versão do pedido. Documento não trocado numa correção é mantido (origem REUTILIZADO, apontando para o mesmo documento, DOC-R02).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Aba DOCUMENTOS de PEDIDOS_COLACAO (Protocolo ID, Versão, Tipo, Origem ENVIADO|REUTILIZADO, Documento de origem).
-- @consumidores Encaminhamento (mover para a pasta da pessoa), conferência da equipe.
-- @alteracao Só inserção, com a versão.
-- @exclusao Nunca.
CREATE TABLE col_documentos (
  solicitacao_id TEXT NOT NULL, -- N1 | Pedido.
  versao INTEGER NOT NULL, -- N1 | Versão.
  tipo_codigo TEXT NOT NULL REFERENCES doc_tipos (codigo), -- N0 | Tipo (RG, CERTIDAO).
  ordem INTEGER NOT NULL DEFAULT 1 CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N1 | Ordem dentro do tipo (até 5 arquivos por envio, DOC-R01, na API).
  documento_id TEXT NOT NULL REFERENCES doc_documentos (id), -- N1 | Documento.
  origem TEXT NOT NULL CHECK (origem IN ('ENVIADO', 'REUTILIZADO')), -- N1 | ENVIADO nesta versão ou REUTILIZADO da versão anterior do mesmo pedido.
  PRIMARY KEY (solicitacao_id, versao, tipo_codigo, ordem),
  FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao)
);
CREATE INDEX col_documentos_documento ON col_documentos (documento_id); -- Chave estrangeira; em que pedidos o documento aparece.
CREATE INDEX col_documentos_tipo ON col_documentos (tipo_codigo); -- Chave estrangeira.

-- @seed operações do módulo col. A equipe da colação é a do Gerenciador
-- de Diplomas: os perfis de dip recebem estas operações (25_dip.sql).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('COL.FORMULARIO.ABRIR', 'col', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Dados iniciais da página: colação aberta, identidade (sem motivo), pedido ativo desta colação, se a correção ainda é possível (conferencia_iniciada_em) e aviso de pedido rejeitado.', '0.1.0', 1),
  ('COL.PEDIDO.ENVIAR', 'col', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Protocola o pedido: prazo conferido uma vez com o instante do servidor, identificação, documentos e recibo; mesma chave devolve o mesmo protocolo. Publica o fato col.VERSAO_RECEBIDA (R5).', '0.1.0', 1),
  ('COL.PEDIDO.CORRIGIR', 'col', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Nova versão do pedido ativo da conta nesta colação, só com prazo aberto e conferência não iniciada (col_pedidos.conferencia_iniciada_em vazia); correção sem mudança é recusada. Publica o fato col.VERSAO_RECEBIDA (R5).', '0.1.0', 1),
  ('COL.PEDIDOS.LISTAR', 'col', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Lista os pedidos de colação para a equipe.', '0.1.0', 1),
  ('COL.DOCUMENTO.ABRIR','col','LEITURA','PERFIL','ALTA',1,'Lê um anexo do pedido e das suas versões, com autorização atual da equipe de diplomas.','0.1.0',1),
  ('COL.VERSAO.ABRIR','col','LEITURA','PERFIL','MEDIA',1,'Lê uma versão imutável do pedido e a relação de anexos daquela versão.','0.1.0',1),
  ('COL.PEDIDO.ABRIR', 'col', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido com versões, documentos e eventos.', '0.1.0', 1);

-- @tabela col_configuracao
-- @dominio Colação de Grau
-- @modulo col
-- @finalidade Semestre explícito de referência do recebimento; não é inferido do mês do envio.
-- @classe N0
-- @retencao Permanente, com histórico na auditoria.
-- @origem Configuração humana no Gerenciador de Diplomas.
-- @consumidores Formulário e gerenciador.
-- @alteracao COL.CONFIGURACAO.SALVAR com versão.
-- @exclusao Nunca.
CREATE TABLE col_configuracao (
  id INTEGER PRIMARY KEY CHECK(id=1), -- N0 | Uma configuração por ambiente.
  periodo_letivo_id TEXT NULL REFERENCES ins_periodos_letivos(id), -- N0 | Colação de referência; NULL até configurar.
  versao INTEGER NOT NULL DEFAULT 1 CHECK(versao>=1) -- N1 | Concorrência.
);
CREATE INDEX col_configuracao_periodo ON col_configuracao (periodo_letivo_id); -- Chave estrangeira da colação de referência.
INSERT INTO col_configuracao(id) VALUES(1);
INSERT INTO ins_servicos(codigo,nome,modulo_codigo,regime,ativo,criado_em) VALUES('COL','Pedido de Colação de Grau','col','SAZONAL',0,'2026-12-03T00:00:00.000Z');
INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde,ativa) VALUES
 ('COL.CONFIGURACAO.CONSULTAR','col','LEITURA','PERFIL','MEDIA',0,'Consulta o semestre de referência da colação.','0.1.0',1),
 ('COL.CONFIGURACAO.SALVAR','col','ALTERACAO','PERFIL','ALTA',0,'Configura o semestre de referência com versão, preservando os pedidos anteriores.','0.1.0',1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0061_col_pedidos_colacao.sql', 'col', 'EXPANSAO', 0, 'Pedido e versões de colação, com identificação provisória, documentos e prazo por semestre de referência.', 'ADR-B006', 'COL-R01, COL-R02, COL-R03, COL-R05, SOL-R02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6d6c3de8c7e6d012a44bb70942c569d8af594e7e8dfc2c79f9cc1f32a1240432');
