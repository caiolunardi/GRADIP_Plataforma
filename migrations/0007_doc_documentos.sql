-- =====================================================================
-- MIGRATION 0007_doc_documentos.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/07_doc.sql (sha256 b6506e4d2383c80483de5b9f12eaaa6f6b799a09699c99681bc13de48e7605b0).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela doc_formatos
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Formatos de arquivo que a plataforma reconhece, conferidos pelo conteúdo (assinatura do arquivo), não pela extensão. Tabela de referência: módulo novo que precise de outro formato acrescenta uma linha, sem reconstruir doc_documentos.
-- @classe N0
-- @retencao Permanente.
-- @origem Colação 2.0 (PDF, JPEG ou PNG conferidos pelo conteúdo); documentos gerados no Google Docs pelo Gerenciador de Diplomas.
-- @consumidores doc_tipo_formatos, doc_documentos, conferência do envio.
-- @alteracao Migration de dados de referência, junto com o código que confere o formato novo.
-- @exclusao Nunca; formato em desuso fica com ativo = 0.
CREATE TABLE doc_formatos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 10 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código do formato.
  tipo_mime TEXT NOT NULL CHECK (length(tipo_mime) BETWEEN 3 AND 100 AND tipo_mime GLOB '?*/?*'), -- N0 | Tipo MIME.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 3 AND 200), -- N0 | Descrição.
  nativo_google INTEGER NOT NULL DEFAULT 0 CHECK (nativo_google IN (0, 1)), -- N0 | 1 = arquivo nativo do Google, só gerado pela plataforma (nunca recebido por envio).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceito em registro novo.
);

INSERT INTO doc_formatos (codigo, tipo_mime, descricao, nativo_google, ativo) VALUES
  ('PDF', 'application/pdf', 'Documento PDF', 0, 1),
  ('JPEG', 'image/jpeg', 'Imagem JPEG', 0, 1),
  ('PNG', 'image/png', 'Imagem PNG', 0, 1),
  ('GDOC', 'application/vnd.google-apps.document', 'Documento do Google Docs gerado a partir de modelo', 1, 1);

-- @tabela doc_tipos
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Tipos de documento aceitos e tamanho máximo (os formatos de cada tipo ficam em doc_tipo_formatos). Domínio aberto: novo tipo entra por linha.
-- @classe N0
-- @retencao Permanente.
-- @origem Colação 2.0 (Tipo RG | CERTIDAO; PDF, JPEG ou PNG pelo conteúdo, 10 MB cada); aba INFOS do Gerenciador de Diplomas, coluna A (tipos de arquivo, valores não vistos: lacuna L-04).
-- @consumidores doc_documentos, telas de envio, adaptador (nome do arquivo).
-- @alteracao Operação DOC.TIPO.SALVAR, auditada.
-- @exclusao Nunca; tipo em desuso fica com ativo = 0.
CREATE TABLE doc_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do tipo.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 120), -- N0 | Nome mostrado e usado no nome do arquivo.
  tamanho_maximo_bytes INTEGER NULL CHECK (tamanho_maximo_bytes IS NULL OR (typeof(tamanho_maximo_bytes) = 'integer' AND tamanho_maximo_bytes BETWEEN 1 AND 104857600)), -- N0 | Limite por arquivo; NULL = limite geral da API.
  classe_conteudo TEXT NOT NULL CHECK (classe_conteudo IN ('N1', 'N2', 'N3')), -- N0 | Classe do conteúdo do arquivo (documento digitalizado é N3 pela classificação do legado).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita envio novo.
);

-- @tabela doc_tipo_formatos
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Formatos aceitos para cada tipo de documento (no legado, a lista "PDF, JPEG ou PNG" do formulário da colação).
-- @classe N0
-- @retencao Permanente.
-- @origem Colação 2.0 (DOC-R01).
-- @consumidores Conferência do envio (DOC.ARQUIVO.RECEBER).
-- @alteracao DOC.TIPO.SALVAR.
-- @exclusao Sim, ao deixar de aceitar o formato para o tipo (documentos já registrados não mudam).
CREATE TABLE doc_tipo_formatos (
  tipo_codigo TEXT NOT NULL REFERENCES doc_tipos (codigo), -- N0 | Tipo de documento.
  formato_codigo TEXT NOT NULL REFERENCES doc_formatos (codigo), -- N0 | Formato aceito.
  PRIMARY KEY (tipo_codigo, formato_codigo)
);
CREATE INDEX doc_tipo_formatos_formato ON doc_tipo_formatos (formato_codigo); -- Chave estrangeira.

-- @tabela doc_finalidades_pasta
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Para que serve cada pasta registrada. Tabela de referência: um módulo novo com estrutura própria de pastas (por exemplo, ofícios por órgão e ano) acrescenta a sua finalidade por linha.
-- @classe N0
-- @retencao Permanente.
-- @origem Pastas do legado: pasta da pessoa ("ID da Pasta" dos cadastros), pasta provisória do pedido de colação, pastas raiz do ID_INDEX.
-- @consumidores doc_pastas.
-- @alteracao Migration de dados de referência do módulo dono.
-- @exclusao Nunca; finalidade em desuso fica com ativo = 0.
CREATE TABLE doc_finalidades_pasta (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código da finalidade.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 300), -- N0 | Para que serve.
  modulo_codigo TEXT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo dono das pastas desta finalidade; NULL = uso comum.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não recebe pasta nova.
);
CREATE INDEX doc_finalidades_pasta_modulo ON doc_finalidades_pasta (modulo_codigo) WHERE modulo_codigo IS NOT NULL; -- Chave estrangeira.

INSERT INTO doc_finalidades_pasta (codigo, descricao, modulo_codigo, ativo) VALUES
  ('PESSOA', 'Pasta de uma pessoa, compartilhada entre processos e colações (DIP-R03).', NULL, 1),
  ('PROVISORIA_PEDIDO', 'Pasta de um pedido cujo solicitante ainda não tem pessoa confirmada.', 'sol', 1),
  ('RAIZ', 'Pasta configurada do ambiente, de onde as outras descendem (chaves de pasta do ID_INDEX).', NULL, 1);

-- @tabela doc_pastas
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Pastas do Drive conhecidas pela plataforma: a pasta de cada pessoa (o "ID da Pasta" dos cadastros do legado) e as pastas provisórias por pedido. O ID real do Drive é dado operacional (N1), nunca vai ao Git nem ao navegador.
-- @classe N1
-- @retencao A mesma dos documentos que contém.
-- @origem Coluna "ID da Pasta" de PLANILHA_ALUNOS (preenchida pelo Gerenciador de Diplomas), PLANILHA_DOCENTES e SERVIDORES; subpasta do protocolo da colação 2.0 em PASTA_PROVISORIOS_COLACAO ("<protocolo> · <8 primeiros do Protocolo ID>", decisão de 11/11/2026).
-- @consumidores doc_documentos, col_pedidos, adaptador (destino das tarefas).
-- @alteracao Criada pelo serviço de doc junto com a tarefa DRIVE.PASTA.CRIAR; o ID do Drive chega na conclusão da tarefa.
-- @exclusao Não. A plataforma nunca apaga pasta (regra DOC-R04, herdada da 4.0.1 do Gerenciador de Diplomas).
CREATE TABLE doc_pastas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  finalidade TEXT NOT NULL REFERENCES doc_finalidades_pasta (codigo), -- N1 | PESSOA: pasta da pessoa; PROVISORIA_PEDIDO: pasta de um pedido ainda sem pessoa confirmada; RAIZ: pasta configurada do ambiente; outras, do módulo dono.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Dona da pasta, quando finalidade = PESSOA.
  pasta_superior_id TEXT NULL REFERENCES doc_pastas (id) CHECK (pasta_superior_id IS NULL OR pasta_superior_id <> id), -- N1 | Pasta onde esta fica.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 200), -- N2 | Nome da pasta no Drive (pode conter nome e Nº USP, como no legado).
  drive_pasta_id TEXT NULL UNIQUE CHECK (drive_pasta_id IS NULL OR length(drive_pasta_id) BETWEEN 10 AND 200), -- N1 | ID da pasta no Drive; NULL até a tarefa de criação concluir.
  estado TEXT NOT NULL CHECK (estado IN ('AGUARDANDO_CRIACAO', 'NO_DRIVE', 'INDISPONIVEL')), -- N1 | INDISPONIVEL: a reconciliação não achou a pasta.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Registro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((finalidade = 'PESSOA') = (pessoa_id IS NOT NULL)),
  CHECK ((estado = 'AGUARDANDO_CRIACAO') = (drive_pasta_id IS NULL))
);
CREATE UNIQUE INDEX doc_pastas_pessoa ON doc_pastas (pessoa_id) WHERE finalidade = 'PESSOA'; -- Uma pasta por pessoa, compartilhada entre colações (DIP-R03).
CREATE INDEX doc_pastas_superior ON doc_pastas (pasta_superior_id); -- Chave estrangeira.
CREATE INDEX doc_pastas_finalidade ON doc_pastas (finalidade); -- Chave estrangeira.

-- @tabela doc_documentos
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Registro de cada arquivo recebido ou gerado: tipo, dono, formato, tamanho, SHA-256, onde está no Drive e em que estado de transferência. Arquivo nunca é sobrescrito, renomeado nem enviado à lixeira pela plataforma; substituição cria registro novo que aponta para o anterior.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11), inclusive a custódia de documentos civis.
-- @origem Aba DOCUMENTOS de PEDIDOS_COLACAO (Documento ID, Tipo, ID do arquivo, Origem, Documento de origem, SHA-256, Tamanho, Formato, Situação, Registrado em); arquivos da pasta do aluno usados pelo Gerenciador de Diplomas.
-- @consumidores col_documentos, dip_processo_documentos, dip_analises_historico, adaptador.
-- @alteracao Só o módulo doc: registro no envio, conclusão da transferência, conferência pela equipe, mudança de pasta (tarefa DRIVE.ARQUIVO.MOVER).
-- @exclusao Não (DOC-R04 e INT-R06).
CREATE TABLE doc_documentos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  tipo_codigo TEXT NOT NULL REFERENCES doc_tipos (codigo), -- N0 | Tipo do documento.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Titular; NULL enquanto o pedido de origem não tem pessoa confirmada.
  origem TEXT NOT NULL CHECK (origem IN ('ENVIO_TITULAR', 'ENVIO_EQUIPE', 'GERADO', 'MIGRACAO')), -- N1 | Quem trouxe o arquivo.
  nome_arquivo TEXT NOT NULL CHECK (length(nome_arquivo) BETWEEN 1 AND 255), -- N2 | Nome do arquivo no Drive (padrão do módulo; pode conter nome do titular).
  formato TEXT NOT NULL REFERENCES doc_formatos (codigo), -- N0 | Formato conferido pelo conteúdo (GDOC = documento gerado no Google Docs).
  tamanho_bytes INTEGER NULL CHECK (tamanho_bytes IS NULL OR (typeof(tamanho_bytes) = 'integer' AND tamanho_bytes > 0)), -- N1 | Tamanho; NULL em documento gerado.
  sha256 TEXT NULL CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')), -- N1 | Resumo do conteúdo recebido; NULL em documento gerado.
  estado TEXT NOT NULL CHECK (estado IN ('AGUARDANDO_TRANSFERENCIA', 'NO_DRIVE', 'FALHA_TRANSFERENCIA', 'INDISPONIVEL')), -- N1 | INDISPONIVEL: a reconciliação não achou o arquivo (nunca apagado pela plataforma).
  armazenamento_temporario_ref TEXT NULL CHECK (armazenamento_temporario_ref IS NULL OR length(armazenamento_temporario_ref) <= 300), -- N1 | Onde o arquivo espera a transferência (depende de DP-08); NULL depois da transferência.
  drive_arquivo_id TEXT NULL UNIQUE CHECK (drive_arquivo_id IS NULL OR length(drive_arquivo_id) BETWEEN 10 AND 200), -- N1 | ID do arquivo no Drive; o mesmo ID acompanha o arquivo quando ele é movido (moveTo).
  pasta_id TEXT NULL REFERENCES doc_pastas (id), -- N1 | Pasta atual (provisória do pedido ou da pessoa).
  substitui_documento_id TEXT NULL REFERENCES doc_documentos (id) CHECK (substitui_documento_id IS NULL OR substitui_documento_id <> id), -- N1 | Documento anterior do mesmo tipo que este substitui (o anterior continua registrado).
  recebido_em TEXT NOT NULL CHECK (recebido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Registro (UTC).
  transferido_em TEXT NULL CHECK (transferido_em IS NULL OR transferido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Chegada ao Drive (UTC).
  conferido_em TEXT NULL CHECK (conferido_em IS NULL OR conferido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Conferência pela equipe (UTC).
  conferido_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem conferiu.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((estado = 'NO_DRIVE') = (drive_arquivo_id IS NOT NULL AND transferido_em IS NOT NULL) OR estado = 'INDISPONIVEL'),
  CHECK (estado <> 'AGUARDANDO_TRANSFERENCIA' OR armazenamento_temporario_ref IS NOT NULL OR origem IN ('GERADO', 'MIGRACAO')),
  CHECK ((conferido_em IS NULL) = (conferido_por_pessoa_id IS NULL)),
  CHECK (origem NOT IN ('ENVIO_TITULAR', 'ENVIO_EQUIPE') OR (sha256 IS NOT NULL AND tamanho_bytes IS NOT NULL))
);
CREATE INDEX doc_documentos_pessoa ON doc_documentos (pessoa_id, tipo_codigo); -- Documentos de uma pessoa por tipo; chave estrangeira.
CREATE INDEX doc_documentos_tipo ON doc_documentos (tipo_codigo); -- Chave estrangeira.
CREATE INDEX doc_documentos_formato ON doc_documentos (formato); -- Chave estrangeira.
CREATE INDEX doc_documentos_pasta ON doc_documentos (pasta_id); -- Chave estrangeira; conteúdo de uma pasta.
CREATE INDEX doc_documentos_estado ON doc_documentos (estado) WHERE estado <> 'NO_DRIVE'; -- Fila de transferência e reconciliação.
CREATE INDEX doc_documentos_substitui ON doc_documentos (substitui_documento_id) WHERE substitui_documento_id IS NOT NULL; -- Chave estrangeira; cadeia de substituições.
CREATE INDEX doc_documentos_conferido_por ON doc_documentos (conferido_por_pessoa_id) WHERE conferido_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX doc_documentos_sha256 ON doc_documentos (sha256) WHERE sha256 IS NOT NULL; -- Mesmo conteúdo enviado de novo (reaproveitamento dentro do pedido).

-- @seed doc_tipos: tipos que o legado já usa. Os demais tipos da aba
-- INFOS entram pela migração depois de conferidos (L-04).
INSERT INTO doc_tipos (codigo, nome, tamanho_maximo_bytes, classe_conteudo, ativo) VALUES
  ('RG', 'RG ou CIN', 10485760, 'N3', 1),
  ('CERTIDAO', 'Certidão de nascimento', 10485760, 'N3', 1),
  ('HISTORICO_ESCOLAR', 'Histórico escolar completo', NULL, 'N3', 1);
INSERT INTO doc_tipo_formatos (tipo_codigo, formato_codigo) VALUES
  ('RG', 'PDF'), ('RG', 'JPEG'), ('RG', 'PNG'),
  ('CERTIDAO', 'PDF'), ('CERTIDAO', 'JPEG'), ('CERTIDAO', 'PNG'),
  ('HISTORICO_ESCOLAR', 'PDF');

-- @seed operações e perfis do módulo doc.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('doc', 'ADMINISTRADOR', 'Administrador de tipos de documento', 'Cadastra e desativa tipos de documento e seus limites.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.ARQUIVO.RECEBER', 'doc', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe um arquivo do titular na área temporária, confere formato pelo conteúdo, tamanho e quantidade, e calcula o SHA-256 (DOC-R01).', '0.1.0', 1),
  ('DOC.TIPO.SALVAR', 'doc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou altera tipo de documento.', '0.1.0', 1);
-- A chegada do arquivo ao Drive não é operação própria: é a reação de doc, no mesmo batch,
-- à conclusão das tarefas DRIVE.* que ele pediu (fato int.TAREFA_CONCLUIDA; ARQUITETURA.md, seção 4, R5).

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'doc', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'doc' AND exige = 'PERFIL';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0007_doc_documentos.sql', 'doc', 'CRIACAO', 0, 'Cria o módulo doc (Documentos) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/07_doc.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'dbc946aa930a1d4a64668e98095bd3bd018641054ff1f3f8fa5f1a4f66bfc40c');
