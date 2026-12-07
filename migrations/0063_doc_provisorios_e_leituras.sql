-- =====================================================================
-- MIGRATION 0063_doc_provisorios_e_leituras.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/63_doc.sql (sha256 d0eed99e313d908a90273d1d06031e33451e8b17c5303e95f4cdb16ce6e2aaec).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela doc_pastas_solicitacoes
-- @dominio Documentos
-- @modulo doc
-- @finalidade Pasta provisória de cada solicitação, sem presumir a pessoa pelo número informado.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Primeiro anexo confirmado pelo adaptador.
-- @consumidores Envio direto e encaminhamento após identificação.
-- @alteracao Módulo doc; apenas inclusão.
-- @exclusao Nunca.
CREATE TABLE doc_pastas_solicitacoes (
  solicitacao_id TEXT PRIMARY KEY REFERENCES sol_solicitacoes(id), -- N1 | Pedido dono.
  pasta_id TEXT NOT NULL UNIQUE REFERENCES doc_pastas(id) -- N1 | Pasta provisória, nunca a de um número declarado.
);

-- @tabela doc_leituras
-- @dominio Documentos
-- @modulo doc
-- @finalidade Autoriza uma leitura privada de arquivo pela equipe; somente o hash do bilhete fica no banco.
-- @classe N1
-- @retencao Trilha técnica da leitura, sem conteúdo do arquivo.
-- @origem Abertura autorizada de documento do processo.
-- @consumidores Adaptador institucional, depois de conferir sessão, perfil e prazo.
-- @alteracao Criação pelo módulo doc; consumo único pelo adaptador.
-- @exclusao Não nesta entrega.
CREATE TABLE doc_leituras (
  id TEXT PRIMARY KEY, -- N1 | Identificador da leitura.
  documento_id TEXT NOT NULL REFERENCES doc_documentos(id), -- N1 | Arquivo autorizado.
  operacao_codigo TEXT NOT NULL REFERENCES ace_operacoes(codigo), -- N1 | Permissão que precisa continuar vigente no uso.
  documento_versao INTEGER NOT NULL, -- N1 | Alteração de vínculo ou estado invalida a leitura pendente.
  identidade_id TEXT NOT NULL REFERENCES ace_identidades(id), -- N1 | Conta autorizada na emissão.
  sessao_id TEXT NOT NULL REFERENCES ace_sessoes(id), -- N1 | Sessão que precisa continuar aberta no uso.
  token_hash TEXT NOT NULL UNIQUE CHECK(length(token_hash)=64), -- N1 | SHA-256 do bilhete aleatório.
  emitido_em TEXT NOT NULL, -- N1 | Instante do banco.
  expira_em TEXT NOT NULL, -- N1 | Prazo exclusivo.
  usado_em TEXT NULL -- N1 | Consumo único, mesmo que a leitura no Drive falhe.
);
CREATE INDEX doc_leituras_documento ON doc_leituras (documento_id); -- Chave estrangeira; leituras de um documento.
CREATE INDEX doc_leituras_identidade ON doc_leituras (identidade_id); -- Chave estrangeira; leituras de uma conta.
CREATE INDEX doc_leituras_sessao ON doc_leituras (sessao_id); -- Chave estrangeira; revogação e prazo da sessão.
CREATE INDEX doc_leituras_operacao ON doc_leituras (operacao_codigo); -- Chave estrangeira da permissão revalidada no consumo.
INSERT INTO doc_tipos(codigo,nome,tamanho_maximo_bytes,classe_conteudo,ativo) VALUES
 ('HISTORICO_PSI','Histórico Escolar Completo USP (Psicólogo)',10485760,'N3',1),
 ('HISTORICO_BACH','Histórico Escolar Completo USP (Bacharelado)',10485760,'N3',1),
 ('HISTORICO_LIC','Histórico Escolar Completo USP (Licenciatura)',10485760,'N3',1);
INSERT INTO doc_tipo_formatos(tipo_codigo,formato_codigo) VALUES('HISTORICO_PSI','PDF'),('HISTORICO_BACH','PDF'),('HISTORICO_LIC','PDF');
INSERT INTO doc_tipo_formatos(tipo_codigo,formato_codigo) VALUES('OFICIO_COLACAO','PDF'),('CERTIFICADO_CONCLUSAO','PDF');
INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde,ativa) VALUES
 ('DOC.LEITURA.USAR','doc','INTEGRACAO','SISTEMA','ALTA',1,'O adaptador consome bilhete de leitura emitido à equipe, com sessão e autorização ainda válidas.','0.1.0',1);

INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde,ativa) VALUES
 ('SOL.IDENTIFICACAO.ANEXO_ABRIR','sol','LEITURA','PERFIL','ALTA',1,'Lê um anexo atual do pedido pendente de identificação, sem escolher pessoa pela declaração.','0.1.0',1);
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES
 ('pes','ADMINISTRADOR','SOL.IDENTIFICACAO.ANEXO_ABRIR'),('pes','PORTAL_GERENCIADO','SOL.IDENTIFICACAO.ANEXO_ABRIR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0063_doc_provisorios_e_leituras.sql', 'doc', 'EXPANSAO', 0, 'Pastas de pedidos ainda sem pessoa confirmada e bilhetes de leitura da equipe com uso único e prazo curto; tipos dos históricos completos por habilitação.', 'ADR-B006', 'DOC-R02, DOC-R04, DOC-R08, COL-R05', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'd5bcb70b8d55e7d239406b3dcc678d8e515a6f94e8707f8bc60e04628bf53ec8');
