-- =====================================================================
-- MIGRATION 0062_dip_processos_diplomas.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/62_dip.sql (sha256 c49d04127545f1bc1743cd1bffd83965a6ca65e0560aa95b64cc713536cb9637).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela dip_etapas
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Etapas do processo de diploma, em ordem. A etapa atual é a primeira ainda não OK (DIP-R01).
-- @classe N0
-- @retencao Permanente.
-- @origem Colunas "Status — Dados Pessoais", "Status — Histórico Escolar" e "Status — Colação e Encerramento" da aba Diplomas.
-- @consumidores dip_processo_etapas, telas do Gerenciador de Diplomas.
-- @alteracao Só por migration.
-- @exclusao Nunca.
CREATE TABLE dip_etapas (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código da etapa.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 120), -- N0 | Nome para a equipe.
  ordem INTEGER NOT NULL UNIQUE CHECK (typeof(ordem) = 'integer' AND ordem >= 1) -- N0 | Ordem das etapas.
);

-- @tabela dip_processos
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Processo de conferência, colação e emissão de uma pessoa numa colação, com os dados de trabalho conferidos pela equipe (RG, contatos, procuração, antecipação, matrícula) e as marcas de documentos gerados e diploma expedido.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Aba Diplomas de EMISSAO_DIPLOMAS (Registro ID, Versão, Nome completo e Nº USP → pessoa, Colação (AAAAS), M/F → pes_pessoas, Nº RG, Telefone Celular, E-mail Alternativo, procuração, antecipada, Permanecerá Matriculado?, Ofício gerado?, Certificado gerado?, Diploma Expedido). O Registro ID é preservado como id. Nome do registro = o do cadastro (COL-R10): não há coluna de nome aqui.
-- @consumidores Gerenciador de Diplomas, encaminhamento da colação, geração de documentos. O aluno não lê o processo: "Meus pedidos" mostra o estado do pedido e a linha do tempo em sol (ARQUITETURA.md, seção 4, R5).
-- @alteracao Só o módulo dip: DIP.PROCESSO.ADICIONAR, encaminhamento (DIP.ENCAMINHAMENTO.EXECUTAR e DIP.ENCAMINHAMENTO.AUTOMATICO), DIP.PROCESSO.SALVAR, DIP.PROCESSO.CANCELAR.
-- @exclusao Não; cancelamento por cancelado_em (a exclusão do legado não apagava a pasta, DIP-R03).
CREATE TABLE dip_processos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Registro ID (UUID), preservado do legado.
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK(ensaio IN (0,1)), -- N1 | Ensaio permanece isolado mesmo após liberar o recebimento real.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Formando.
  colacao_periodo_id TEXT NOT NULL REFERENCES ins_periodos_letivos (id), -- N0 | Colação (AAAAS).
  solicitacao_id TEXT NULL UNIQUE REFERENCES col_pedidos (solicitacao_id), -- N1 | Pedido de colação que originou o processo; NULL quando a equipe incluiu sem pedido.
  origem TEXT NOT NULL CHECK (origem IN ('ENCAMINHAMENTO', 'EQUIPE', 'MIGRACAO')), -- N1 | Como o processo nasceu.
  rg_numero TEXT NULL CHECK (rg_numero IS NULL OR length(rg_numero) BETWEEN 1 AND 30), -- N2 | Nº RG conferido.
  telefone_celular TEXT NULL CHECK (telefone_celular IS NULL OR length(telefone_celular) BETWEEN 8 AND 30), -- N2 | Telefone.
  email_alternativo TEXT NULL CHECK (email_alternativo IS NULL OR length(email_alternativo) BETWEEN 6 AND 254), -- N2 | E-mail alternativo.
  por_procuracao INTEGER NOT NULL DEFAULT 0 CHECK (por_procuracao IN (0, 1)), -- N2 | Colação por procuração.
  procurador_nome TEXT NULL CHECK (procurador_nome IS NULL OR length(procurador_nome) BETWEEN 1 AND 500), -- N2 | Procurador(a) — Nome.
  procurador_documento TEXT NULL CHECK (procurador_documento IS NULL OR length(procurador_documento) BETWEEN 1 AND 30), -- N2 | Procurador(a) — RG/CIN.
  colacao_antecipada INTEGER NOT NULL DEFAULT 0 CHECK (colacao_antecipada IN (0, 1)), -- N2 | Colação antecipada.
  permanecera_matriculado INTEGER NULL CHECK (permanecera_matriculado IS NULL OR permanecera_matriculado IN (0, 1)), -- N2 | Permanecerá matriculado.
  oficio_gerado INTEGER NOT NULL DEFAULT 0 CHECK (oficio_gerado IN (0, 1)), -- N1 | "Ofício gerado?".
  certificado_gerado INTEGER NOT NULL DEFAULT 0 CHECK (certificado_gerado IN (0, 1)), -- N1 | "Certificado gerado?".
  diploma_expedido INTEGER NOT NULL DEFAULT 0 CHECK (diploma_expedido IN (0, 1)), -- N1 | "Diploma Expedido".
  diploma_expedido_em TEXT NULL CHECK (diploma_expedido_em IS NULL OR diploma_expedido_em GLOB '????-??-??'), -- N1 | Data da expedição, quando registrada (formato da coluna do legado a conferir, L-20).
  cancelado_em TEXT NULL CHECK (cancelado_em IS NULL OR cancelado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Cancelamento (no legado, exclusão da linha).
  motivo_cancelamento TEXT NULL CHECK (motivo_cancelamento IS NULL OR length(motivo_cancelamento) BETWEEN 3 AND 300), -- N1 | Motivo.
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Criação (UTC).
  criado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem incluiu; NULL no encaminhamento automático e na migração.
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última alteração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Versão do legado (Versão); concorrência otimista.
  CHECK (por_procuracao = 0 OR (procurador_nome IS NOT NULL AND procurador_documento IS NOT NULL)),
  CHECK (diploma_expedido_em IS NULL OR diploma_expedido = 1),
  CHECK ((cancelado_em IS NULL) = (motivo_cancelamento IS NULL)),
  CHECK (origem <> 'ENCAMINHAMENTO' OR solicitacao_id IS NOT NULL)
);
CREATE UNIQUE INDEX dip_processos_pessoa_colacao ON dip_processos (pessoa_id, colacao_periodo_id) WHERE cancelado_em IS NULL; -- Um processo vigente por pessoa e colação (COL-R11, imposto na 4.0.1 do legado).
CREATE INDEX dip_processos_colacao ON dip_processos (colacao_periodo_id); -- Chave estrangeira; processos de uma colação.
CREATE INDEX dip_processos_criado_por ON dip_processos (criado_por_pessoa_id) WHERE criado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela dip_processo_etapas
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Situação de cada etapa de um processo. Etapa sem linha = não começou. Qualquer linha da etapa DADOS_PESSOAIS significa que a equipe começou a conferência (D3, DIP-R02): o batch que grava a primeira marca col_pedidos.conferencia_iniciada_em, que fecha a correção do aluno, e o encaminhamento retém a correção que chegar depois (COL-R14).
-- @classe N1
-- @retencao A mesma do processo.
-- @origem Colunas de status da aba Diplomas: "OK" vira OK; outro texto vira EM_ANDAMENTO com o texto em observacao; vazio, nenhuma linha.
-- @consumidores Etapa atual (primeira não OK), filas do Gerenciador, encaminhamento (correção retida, COL-R14).
-- @alteracao DIP.ETAPA.SALVAR, auditada; a primeira linha de DADOS_PESSOAIS marca o pedido de colação ligado, no mesmo batch, pelo repositório de col.
-- @exclusao Não; desfazer volta a situação para EM_ANDAMENTO.
CREATE TABLE dip_processo_etapas (
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo.
  etapa_codigo TEXT NOT NULL REFERENCES dip_etapas (codigo), -- N0 | Etapa.
  situacao TEXT NOT NULL CHECK (situacao IN ('EM_ANDAMENTO', 'OK')), -- N1 | OK = etapa concluída.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 1000), -- N2 | Anotação da equipe sobre a etapa (o texto livre das colunas de status do legado).
  iniciada_em TEXT NOT NULL CHECK (iniciada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeira gravação (UTC).
  concluida_em TEXT NULL CHECK (concluida_em IS NULL OR concluida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando ficou OK (UTC).
  atualizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem gravou por último; NULL na migração.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  PRIMARY KEY (processo_id, etapa_codigo),
  CHECK ((situacao = 'OK') = (concluida_em IS NOT NULL))
);
CREATE INDEX dip_processo_etapas_etapa ON dip_processo_etapas (etapa_codigo, situacao); -- Chave estrangeira; filas por etapa.
CREATE INDEX dip_processo_etapas_autor ON dip_processo_etapas (atualizada_por_pessoa_id) WHERE atualizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela dip_habilitacoes
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Situação de cada habilitação no processo. Substitui o grupo de colunas repetido por habilitação da aba Diplomas (concluiu?, ano, cumpre requisitos, colação realizada, diploma emitido).
-- @classe N2
-- @retencao A mesma do processo.
-- @origem Colunas "{Bacharelado | Licenciatura | Formação de Psicólogo(a)} — concluiu?/ano", "— Cumpre Requisitos", "Colação {…} Realizada", "Diploma {…} Emitido", "Habilitação(ões) solicitada(s)" e "Habilitação(ões) Pendente(s)".
-- @consumidores Gerenciador, documentos gerados, análise de histórico.
-- @alteracao Cópia da versão no encaminhamento; DIP.HABILITACAO.SALVAR pela equipe.
-- @exclusao Não.
CREATE TABLE dip_habilitacoes (
  ativa INTEGER NOT NULL DEFAULT 1 CHECK(ativa IN (0,1)), -- N1 | Versão de trabalho; retirada preserva o histórico do pedido.
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo.
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação.
  situacao_declarada TEXT NOT NULL CHECK (situacao_declarada IN ('CONCLUIDA', 'PENDENTE')), -- N2 | O que o pedido declarou (ou a equipe registrou).
  ano_conclusao INTEGER NULL CHECK (ano_conclusao IS NULL OR (typeof(ano_conclusao) = 'integer' AND ano_conclusao BETWEEN 1900 AND 2200)), -- N2 | Ano de conclusão.
  analise_confirmada_id INTEGER NULL REFERENCES dip_analises_historico(id), -- N1 | Análise que sustenta a decisão; NULL na conferência manual motivada.
  cumpre_requisitos TEXT NULL CHECK (cumpre_requisitos IS NULL OR cumpre_requisitos IN ('APTO', 'NAO_APTO', 'CONFERIR')), -- N2 | Conclusão da conferência de requisitos (resultado da análise confirmado pela equipe).
  colacao_realizada INTEGER NOT NULL DEFAULT 0 CHECK (colacao_realizada IN (0, 1)), -- N2 | "Colação {…} Realizada".
  diploma_emitido INTEGER NOT NULL DEFAULT 0 CHECK (diploma_emitido IN (0, 1)), -- N2 | "Diploma {…} Emitido".
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última alteração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  PRIMARY KEY (processo_id, habilitacao_id),
  CHECK (situacao_declarada = 'CONCLUIDA' OR (colacao_realizada = 0 AND diploma_emitido = 0)),
  CHECK (diploma_emitido = 0 OR colacao_realizada = 1)
);
CREATE INDEX dip_habilitacoes_habilitacao ON dip_habilitacoes (habilitacao_id); -- Chave estrangeira.

-- @tabela dip_encaminhamentos
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Registro de cada tentativa de levar um pedido de colação (uma versão) ao processo de diploma: encaminhado, correção aplicada, correção retida ou bloqueado, com motivo. Bloqueio repetido com o mesmo motivo não gera linha nova.
-- @classe N1
-- @retencao A mesma do processo.
-- @origem Aba ENCAMINHAMENTOS de PEDIDOS_COLACAO (Gerenciador de Diplomas 4.1.0: Resultado, Motivo, Registro ID, Origem). Vários motivos de bloqueio do legado deixam de existir com chaves estrangeiras e unicidade (INTEGRIDADE_E_CONCORRENCIA.md, seção 8).
-- @consumidores Fila da equipe. O aluno vê o resultado pelo estado do pedido e pelo evento CORRECAO_RETIDA que o encaminhamento grava em sol_eventos, não por esta tabela (R5).
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE dip_encaminhamentos (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  solicitacao_id TEXT NOT NULL, -- N1 | Pedido de colação.
  versao INTEGER NOT NULL, -- N1 | Versão do pedido tratada.
  resultado TEXT NOT NULL CHECK (resultado IN ('ENCAMINHADO', 'CORRECAO_APLICADA', 'CORRECAO_RETIDA', 'BLOQUEADO')), -- N1 | Resultado.
  motivo_codigo TEXT NULL CHECK (motivo_codigo IS NULL OR (length(motivo_codigo) <= 60 AND motivo_codigo NOT GLOB '*[^A-Z0-9_]*')), -- N1 | Motivo (STATUS_PREENCHIDO, DIVERGENCIA_APONTADA, PROCESSO_SEM_PEDIDO_EXISTENTE...).
  processo_id TEXT NULL REFERENCES dip_processos (id), -- N1 | Processo criado ou corrigido.
  origem TEXT NOT NULL CHECK (origem IN ('AUTOMATICO', 'ADMINISTRADOR', 'MIGRACAO')), -- N1 | AUTOMATICO = reação ao envio, à correção ou à confirmação da identificação (DP-19, DIP.ENCAMINHAMENTO.AUTOMATICO); ADMINISTRADOR = ao abrir a página (D15).
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  execucao_id TEXT NULL REFERENCES aud_eventos (execucao_id), -- N1 | Evento de auditoria; NULL em linha migrada.
  FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao),
  CHECK (resultado IN ('ENCAMINHADO', 'CORRECAO_APLICADA') OR motivo_codigo IS NOT NULL),
  CHECK (resultado = 'BLOQUEADO' OR processo_id IS NOT NULL)
);
CREATE INDEX dip_encaminhamentos_solicitacao ON dip_encaminhamentos (solicitacao_id, versao); -- Chave estrangeira; histórico de um pedido.
CREATE INDEX dip_encaminhamentos_processo ON dip_encaminhamentos (processo_id) WHERE processo_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX dip_encaminhamentos_execucao ON dip_encaminhamentos (execucao_id) WHERE execucao_id IS NOT NULL; -- Chave estrangeira.

-- @tabela dip_processo_documentos
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Documentos do processo: os do pedido (levados à pasta da pessoa), os enviados pela equipe e os gerados (ofício, certificado). Upload da equipe nunca substitui arquivo existente (DIP-R08).
-- @classe N2
-- @retencao A mesma do processo.
-- @origem Pasta da pessoa no Drive; tipos da aba INFOS; arquivos "<tipo> - <nome> - <AAAAS>.<ext>" do legado.
-- @consumidores Gerenciador, análise de histórico, geração de documentos.
-- @alteracao Inserção no encaminhamento, no envio pela equipe e na geração; desvinculação por DIP.DOCUMENTO.DESVINCULAR (o documento continua registrado e no Drive).
-- @exclusao Só a ligação, pela desvinculação auditada.
CREATE TABLE dip_processo_documentos (
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo.
  documento_id TEXT NOT NULL REFERENCES doc_documentos (id), -- N1 | Documento.
  origem TEXT NOT NULL CHECK (origem IN ('PEDIDO', 'EQUIPE', 'GERADO', 'MIGRACAO')), -- N1 | De onde veio.
  retirado_em TEXT NULL, -- N1 | Desvinculação administrativa sem apagar arquivo ou vínculo histórico.
  vinculado_em TEXT NOT NULL CHECK (vinculado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  vinculado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem vinculou; NULL no encaminhamento automático e na migração.
  PRIMARY KEY (processo_id, documento_id)
);
CREATE INDEX dip_processo_documentos_documento ON dip_processo_documentos (documento_id); -- Chave estrangeira; impede tratar como livre um documento usado por outro processo.
CREATE INDEX dip_processo_documentos_autor ON dip_processo_documentos (vinculado_por_pessoa_id) WHERE vinculado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela dip_analises_historico
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Resultado da análise automática do histórico escolar, uma linha por habilitação e execução, só acrescentada; a confirmação da equipe é manual (DIP-R05 a DIP-R07). Motivos e dados extraídos ficam em JSON porque são a saída congelada do leitor, não dado consultado por campo.
-- @classe N3
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11); conjunto extenso de histórico acadêmico é alto impacto pela classificação do legado.
-- @origem Aba ANALISE_HISTORICO de REGRAS_CURRICULARES (execucao_id, analisado_em, registro_id, versao_registro, habilitacao_codigo, ruleset_id, parser_version, arquivo_id, arquivo_nome, arquivo_modificado_em, hash_sha256, status_reconciliacao, resultado, motivos_json, dados_extraidos_json, confirmado, confirmado_em, confirmado_por, observacao, ruleset_revisao, sessao_analise_id). nusp e nome não são copiados: vêm da pessoa do processo.
-- @consumidores Gerenciador de Diplomas (conferência de requisitos).
-- @alteracao Inserção por DIP.HISTORICO.ANALISAR; confirmação única por DIP.HISTORICO.CONFIRMAR.
-- @exclusao Nunca.
CREATE TABLE dip_analises_historico (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  execucao_analise_id TEXT NOT NULL CHECK (length(execucao_analise_id) BETWEEN 8 AND 64), -- N1 | Execução da análise (agrupa as habilitações de uma mesma leitura); execucao_id do legado.
  sessao_analise_id TEXT NULL CHECK (sessao_analise_id IS NULL OR length(sessao_analise_id) <= 64), -- N1 | Sessão de análise ligada ao id e à versão do processo (sem preenchimento retroativo no legado).
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo (registro_id do legado).
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id), -- N1 | Identidade canônica observada na análise, preservada após incorporação.
  pessoa_versao INTEGER NOT NULL CHECK(pessoa_versao>=1), -- N1 | Mudança de cadastro entre análise e confirmação exige nova leitura.
  versao_processo INTEGER NOT NULL CHECK (typeof(versao_processo) = 'integer' AND versao_processo >= 1), -- N1 | Versão do processo analisada.
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação analisada.
  conjunto_id TEXT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto de regras usado; NULL quando nenhum ou mais de um ATIVO (sem decisão automática, DIP-R06).
  conjunto_revisao INTEGER NULL CHECK (conjunto_revisao IS NULL OR conjunto_revisao >= 1), -- N0 | Revisão do conjunto usada.
  leitor_versao TEXT NOT NULL CHECK (length(leitor_versao) BETWEEN 1 AND 80), -- N0 | Versão do leitor de PDF (parser_version).
  motor_versao TEXT NOT NULL CHECK(length(motor_versao) BETWEEN 1 AND 80), -- N0 | Motor que avaliou esta análise.
  pdfjs_versao TEXT NOT NULL CHECK(length(pdfjs_versao) BETWEEN 1 AND 30), -- N0 | Biblioteca que extraiu o PDF.
  regras_json TEXT NOT NULL CHECK(json_valid(regras_json)), -- N0 | Cópia integral e imutável dos conjuntos candidatos capturados.
  resultado_json TEXT NOT NULL CHECK(json_valid(resultado_json)), -- N2 | Parecer completo, congelado.
  documento_id TEXT NULL REFERENCES doc_documentos (id), -- N1 | Histórico lido (arquivo_id do legado).
  arquivo_modificado_em TEXT NULL CHECK (arquivo_modificado_em IS NULL OR arquivo_modificado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Modificação do arquivo no Drive no momento da leitura.
  sha256 TEXT NULL CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')), -- N1 | Resumo do arquivo lido.
  reconciliacao TEXT NOT NULL CHECK (reconciliacao IN ('OK', 'ERRO_ASSOCIACAO_DOCUMENTO', 'HABILITACAO_FALTANDO', 'EXTRACAO_INCOMPLETA')), -- N1 | status_reconciliacao.
  resultado TEXT NOT NULL CHECK (resultado IN ('APTO', 'NAO_APTO', 'CONFERIR')), -- N2 | Resultado; valor ausente nunca vira zero nem cumprido (DIP-R05).
  motivos_json TEXT NULL CHECK (motivos_json IS NULL OR (json_valid(motivos_json) AND length(motivos_json) <= 100000)), -- N2 | Motivos do resultado.
  dados_extraidos_json TEXT NULL CHECK (dados_extraidos_json IS NULL OR (json_valid(dados_extraidos_json) AND length(dados_extraidos_json) <= 500000)), -- N3 | Dados extraídos do histórico.
  analisado_em TEXT NOT NULL CHECK (analisado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  confirmado INTEGER NOT NULL DEFAULT 0 CHECK (confirmado IN (0, 1)), -- N1 | Confirmação manual da equipe.
  confirmado_em TEXT NULL CHECK (confirmado_em IS NULL OR confirmado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da confirmação.
  confirmado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem confirmou.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 2000), -- N2 | Observação da confirmação.
  CHECK ((confirmado = 1) = (confirmado_em IS NOT NULL))
);
CREATE UNIQUE INDEX dip_analises_historico_execucao ON dip_analises_historico (execucao_analise_id, habilitacao_id); -- Uma linha por habilitação e execução.
CREATE INDEX dip_analises_historico_processo ON dip_analises_historico (processo_id, habilitacao_id); -- Chave estrangeira; análises de um processo.
CREATE INDEX dip_analises_historico_conjunto ON dip_analises_historico (conjunto_id) WHERE conjunto_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX dip_analises_historico_documento ON dip_analises_historico (documento_id) WHERE documento_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX dip_analises_historico_confirmador ON dip_analises_historico (confirmado_por_pessoa_id) WHERE confirmado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX dip_analises_historico_pessoa ON dip_analises_historico (pessoa_id); -- Chave estrangeira; cadastro observado pela análise.
CREATE INDEX dip_habilitacoes_analise ON dip_habilitacoes (analise_confirmada_id) WHERE analise_confirmada_id IS NOT NULL; -- Chave estrangeira da decisão acadêmica confirmada.
CREATE INDEX dip_analises_historico_habilitacao ON dip_analises_historico (habilitacao_id); -- Chave estrangeira.

-- @tabela dip_comunicacoes
-- @dominio Diplomas
-- @modulo dip
-- @finalidade E-mails enviados ao formando sobre o processo (colação, diploma). Substitui as colunas "E-mail Colação Enviado" e "E-mail Diploma Enviado".
-- @classe N1
-- @retencao A mesma do processo.
-- @origem Colunas de e-mail enviado da aba Diplomas.
-- @consumidores Gerenciador (já avisado?).
-- @alteracao Só inserção, com a mensagem; marcação migrada fica sem mensagem.
-- @exclusao Nunca.
CREATE TABLE dip_comunicacoes (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo.
  finalidade TEXT NOT NULL CHECK (finalidade IN ('COLACAO', 'DIPLOMA', 'OUTRA')), -- N1 | Assunto da comunicação.
  mensagem_id TEXT NULL UNIQUE REFERENCES int_mensagens (id), -- N1 | Mensagem; NULL só em marcação migrada do legado.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  origem TEXT NOT NULL CHECK (origem IN ('EQUIPE', 'MIGRACAO')), -- N1 | Origem.
  CHECK (origem = 'MIGRACAO' OR mensagem_id IS NOT NULL)
);
CREATE INDEX dip_comunicacoes_processo ON dip_comunicacoes (processo_id, finalidade); -- Chave estrangeira.

-- @tabela dip_notas
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Notas da equipe sobre o processo, só acrescentadas.
-- @classe N2
-- @retencao A mesma do processo.
-- @origem Novo (no legado, anotações vão para as colunas de status).
-- @consumidores Gerenciador.
-- @alteracao Só inserção (DIP.NOTA.ACRESCENTAR).
-- @exclusao Nunca.
CREATE TABLE dip_notas (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  processo_id TEXT NOT NULL REFERENCES dip_processos (id), -- N1 | Processo.
  texto TEXT NOT NULL CHECK (length(texto) BETWEEN 1 AND 4000), -- N2 | Texto.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Autor.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC).
);
CREATE INDEX dip_notas_processo ON dip_notas (processo_id, id); -- Chave estrangeira.
CREATE INDEX dip_notas_autor ON dip_notas (autor_pessoa_id); -- Chave estrangeira.

-- @tabela dip_signatarios
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Quem assina os documentos gerados (hoje, o(a) Secretário(a) Geral), com gênero para a concordância e período, preservando quem assinava antes.
-- @classe N1
-- @retencao Permanente.
-- @origem Aba INFOS de EMISSAO_DIPLOMAS, linha 2, colunas C e D (nome e gênero do(a) Secretário(a) Geral; o legado guarda só o atual).
-- @consumidores Geração de ofício e certificado.
-- @alteracao DIP.SIGNATARIO.SALVAR: encerra o atual e cria o novo no mesmo batch.
-- @exclusao Nunca.
CREATE TABLE dip_signatarios (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  cargo TEXT NOT NULL CHECK (cargo IN ('SECRETARIO_GERAL')), -- N0 | Cargo que assina.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 300), -- N1 | Nome como sai no documento (autoridade pública, não necessariamente cadastrada em pes).
  genero_gramatical TEXT NOT NULL REFERENCES pes_generos_gramaticais (codigo), -- N1 | Concordância do cargo no documento.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando vale (UTC).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Até quando valeu; NULL = atual.
  registrado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou.
  CHECK (fim_em IS NULL OR inicio_em < fim_em)
);
CREATE UNIQUE INDEX dip_signatarios_atual ON dip_signatarios (cargo) WHERE fim_em IS NULL; -- Um signatário atual por cargo.
CREATE INDEX dip_signatarios_autor ON dip_signatarios (registrado_por_pessoa_id) WHERE registrado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX dip_signatarios_genero ON dip_signatarios (genero_gramatical); -- Chave estrangeira.

-- @seed etapas, tipos de documento gerado, perfis e operações de dip.
INSERT INTO dip_etapas (codigo, nome, ordem) VALUES
  ('DADOS_PESSOAIS', 'Dados pessoais', 1),
  ('HISTORICO_ESCOLAR', 'Histórico escolar', 2),
  ('COLACAO_ENCERRAMENTO', 'Colação e encerramento', 3);


INSERT INTO doc_tipos (codigo, nome, tamanho_maximo_bytes, classe_conteudo, ativo) VALUES
  ('OFICIO_COLACAO', 'Ofício', NULL, 'N2', 1),
  ('CERTIFICADO_CONCLUSAO', 'Certificado', NULL, 'N2', 1);
INSERT INTO doc_tipo_formatos (tipo_codigo, formato_codigo) VALUES
  ('OFICIO_COLACAO', 'GDOC'),
  ('CERTIFICADO_CONCLUSAO', 'GDOC');

INSERT OR IGNORE INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('dip', 'LEITOR', 'Leitor do Gerenciador de Diplomas', 'Vê processos, pedidos de colação e documentos (decisão de 05/11/2026).', 1),
  ('dip', 'ADMINISTRADOR', 'Equipe de diplomas', 'Grava, gera documentos, envia e-mails e cancela processos (decisão de 05/11/2026; aba EMISSAO_DIPLOMAS de PERMISSOES_DE_ACESSO no legado).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DIP.PROCESSOS.LISTAR', 'dip', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Lista processos por colação e etapa.', '0.1.0', 1),
  ('DIP.PROCESSO.ABRIR', 'dip', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um processo com habilitações, etapas, documentos e análises.', '0.1.0', 1),
  ('DIP.DOCUMENTO.ABRIR', 'dip', 'LEITURA', 'PERFIL', 'ALTA', 1, 'Abre um documento do processo (documento civil, histórico).', '0.1.0', 1),
  ('DIP.PROCESSO.ADICIONAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Inclui processo sem pedido (adicionarAluno do legado), recusando duplicidade de pessoa e colação.', '0.1.0', 1),
  ('DIP.PROCESSO.SALVAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Corrige dados de trabalho do processo conferindo a versão.', '0.1.0', 1),
  ('DIP.PROCESSO.CANCELAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cancela o processo com motivo; nada é apagado no Drive.', '0.1.0', 1),
  ('DIP.ETAPA.SALVAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Grava a situação de uma etapa; a primeira linha de DADOS_PESSOAIS marca no mesmo batch, pelo repositório de col, o início da conferência no pedido de colação ligado (COL-R02, R5).', '0.1.0', 1),
  ('DIP.HABILITACAO.SALVAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Grava conclusão, requisitos, colação realizada e diploma emitido de uma habilitação.', '0.1.0', 1),
  ('DIP.DOCUMENTO.RETOMAR','dip','ALTERACAO','PERFIL','ALTA',0,'Renova o bilhete de arquivo pendente do processo sem mudar bytes, documento ou versão.','0.1.0',1),
  ('DIP.DOCUMENTO.ENVIAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Equipe envia documento; nunca substitui o existente: cria registro novo que aponta para o anterior.', '0.1.0', 1),
  ('DIP.DOCUMENTO.DESVINCULAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Retira a ligação de um documento com o processo; o arquivo fica no Drive.', '0.1.0', 1),
  ('DIP.DOCUMENTO.GERAR', 'dip', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Pede a geração de ofício ou certificado pelo modelo (tarefa DOCS.DOCUMENTO.GERAR).', '0.1.0', 1),
  ('DIP.ALUNO.AVISAR', 'dip', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cria o e-mail de colação ou de diploma e a tarefa de envio.', '0.1.0', 1),
  ('DIP.HISTORICO.ANALISAR', 'dip', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Lê o histórico em PDF e grava o resultado por habilitação.', '0.1.0', 1),
  ('DIP.HISTORICO.CONFIRMAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Confirma o resultado de uma análise.', '0.1.0', 1),
  ('DIP.PEDIDO.VINCULAR','dip','ALTERACAO','PERFIL','ALTA',0,'Resolve encaminhamento bloqueado vinculando explicitamente pedido confirmado ao processo da mesma pessoa e colação, preservando conferência iniciada.','0.1.0',1),
  ('DIP.ENCAMINHAMENTO.EXECUTAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Leva ao processo os pedidos de colação elegíveis (identificação confirmada ou aprovada, maior versão recebida). Com a DP-19, reprocessa o que a reação automática não fez.', '0.1.0', 1),
  ('DIP.ENCAMINHAMENTO.AUTOMATICO','dip','ALTERACAO','SISTEMA','ALTA',0,'Encaminhamento após confirmar o fato, com causa de sucesso conferida, sem desfazer protocolo nem identificação (DP-19).','0.1.0',1),
  ('DIP.SIGNATARIO.SALVAR', 'dip', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Troca o signatário dos documentos gerados.', '0.1.0', 1),
  ('DIP.NOTA.ACRESCENTAR', 'dip', 'ALTERACAO', 'PERFIL', 'BAIXA', 0, 'Acrescenta nota ao processo.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'dip', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo IN ('dip', 'col') AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'dip', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo IN ('dip', 'col') AND exige = 'PERFIL' AND natureza = 'LEITURA';

-- @tabela dip_configuracao
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Modelos de documentos e dados da cerimônia, configurados pela equipe autorizada.
-- @classe N1
-- @retencao Permanente, com histórico na auditoria.
-- @origem Configuração do operador/equipe; sem identificadores reais no código.
-- @consumidores Geração documental e convocação.
-- @alteracao DIP.CONFIGURACAO.SALVAR com versão.
-- @exclusao Nunca.
CREATE TABLE dip_configuracao (
  id INTEGER PRIMARY KEY CHECK(id=1), -- N0 | Modelos globais do ambiente.
  modelo_certificado TEXT NULL, -- N1 | ID do modelo Google Docs autorizado.
  modelo_oficio TEXT NULL, -- N1 | ID do modelo Google Docs autorizado.
  versao INTEGER NOT NULL DEFAULT 1 CHECK(versao>=1) -- N1 | Concorrência dos modelos.
);
-- @tabela dip_cerimonias
-- @dominio Diplomas
-- @modulo dip
-- @finalidade Dados aprovados da cerimônia por colação; uma mudança na colação atual não altera os dados usados por processos de outra colação.
-- @classe N0
-- @retencao Permanente, com trilha de configuração.
-- @origem Configuração explícita da equipe, sem inferir o semestre da data.
-- @consumidores Certificados, ofícios e convocação do período correspondente.
-- @alteracao DIP.CONFIGURACAO.SALVAR com versões de modelo e cerimônia.
-- @exclusao Nunca.
CREATE TABLE dip_cerimonias (
  periodo_id TEXT PRIMARY KEY REFERENCES ins_periodos_letivos(id), -- N0 | Colação acadêmica, que pode ter cerimônia no ano seguinte.
  data_colacao TEXT NULL CHECK(data_colacao IS NULL OR data_colacao GLOB '????-??-??'), -- N0 | Data aprovada.
  hora_colacao TEXT NULL CHECK(hora_colacao IS NULL OR hora_colacao GLOB '??:??'), -- N0 | Hora civil de Brasília.
  local_colacao TEXT NULL CHECK(local_colacao IS NULL OR length(local_colacao)<=500), -- N0 | Local aprovado.
  instrucoes TEXT NULL CHECK(instrucoes IS NULL OR length(instrucoes)<=2000), -- N0 | Orientações da convocação.
  versao INTEGER NOT NULL DEFAULT 1 CHECK(versao>=1) -- N1 | Concorrência da cerimônia.
);
INSERT INTO dip_configuracao(id) VALUES(1);
INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde,ativa) VALUES
 ('DIP.RESUMO.CONSULTAR','dip','LEITURA','PERFIL','BAIXA',0,'Conta pendências operacionais sem transportar nomes ou documentos.','0.1.0',1),
 ('DIP.CONFIGURACAO.CONSULTAR','dip','LEITURA','PERFIL','MEDIA',0,'Consulta modelos e dados aprovados para a cerimônia.','0.1.0',1),
 ('DIP.CONFIGURACAO.SALVAR','dip','ALTERACAO','PERFIL','ALTA',0,'Configura modelos e cerimônia com versão, sem gerar nem enviar documentos.','0.1.0',1),
 ('DIP.RELATORIO.GERAR','dip','LEITURA','PERFIL','MEDIA',1,'Dados para lista de formandos e relatórios, sob a autorização atual.','0.1.0',1);
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo)
 SELECT 'dip','ADMINISTRADOR',codigo FROM ace_operacoes WHERE codigo IN ('DIP.RESUMO.CONSULTAR','DIP.CONFIGURACAO.CONSULTAR','DIP.CONFIGURACAO.SALVAR','DIP.RELATORIO.GERAR');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES('dip','LEITOR','DIP.CONFIGURACAO.CONSULTAR'),('dip','LEITOR','DIP.RESUMO.CONSULTAR'),('dip','LEITOR','DIP.RELATORIO.GERAR');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo)
 SELECT 'dip','PORTAL_GERENCIADO',codigo FROM ace_operacoes WHERE modulo_codigo IN ('dip','col') AND exige='PERFIL';
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo)
 SELECT 'pes','PORTAL_GERENCIADO',codigo FROM ace_operacoes WHERE codigo IN ('SOL.IDENTIFICACAO.FILA_CONSULTAR','SOL.IDENTIFICACAO.DECIDIR')
 AND NOT EXISTS(SELECT 1 FROM ace_perfil_operacoes WHERE modulo_codigo='pes' AND perfil_codigo='PORTAL_GERENCIADO' AND operacao_codigo=ace_operacoes.codigo);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0062_dip_processos_diplomas.sql', 'dip', 'EXPANSAO', 0, 'Processos e conferências de diplomas, análises com regras congeladas, documentos e comunicações rastreáveis.', 'ADR-B006', 'DIP-R01, DIP-R02, DIP-R03, DIP-R05, DIP-R06, DIP-R07, COL-R11', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '2ca349d86e45df4449af82b9c93e15bf840968b98f219e1ae662c8b70d9623eb');
