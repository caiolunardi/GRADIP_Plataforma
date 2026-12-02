-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION (pacote P4; conexão dos anexos)
-- GRADIP Plataforma · docs/banco · pacote P4 (01/12/2026)
-- Módulo doc (Documentos) · camada TRANSVERSAL · mudança posterior à 0045
-- Estado: PROPOSTO. Migration: migrations/0059_doc_anexos_na_pasta_do_aluno.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B006 · Regras: DOC-R05, DOC-R07, DOC-R08, DOC-R10
-- Registro: Liga o envio direto à pasta do aluno no Drive do GRADIP (DOC-R07, DOC-R10): finalidade RAIZ_ALUNOS (a pasta dos alunos, uma só), tipo DOCUMENTO_ALUNO, ligação do anexo ao pedido (doc_solicitacao_documentos) e a consulta dos próprios documentos pelo aluno (DOC.DOCUMENTOS.CONSULTAR, só nome e situação, DOC-R08).
-- O arquivo continua indo da página direto ao adaptador (DP-08 c). O que
-- muda é o destino: em vez da pasta de teste do adaptador, a pasta do
-- aluno, achada, reaproveitada ou criada dentro da pasta dos alunos.
-- =====================================================================

-- @seed a pasta dos alunos: a pasta do Drive do GRADIP onde ficam as pastas
-- de cada aluno. O ID entra pelo operador (configuração privada), nunca
-- pelo Git.
INSERT INTO doc_finalidades_pasta (codigo, descricao, modulo_codigo, ativo) VALUES
  ('RAIZ_ALUNOS', 'Pasta dos alunos no Drive do GRADIP, onde ficam as pastas de cada aluno (DOC-R07).', NULL, 1);
CREATE UNIQUE INDEX doc_pastas_raiz_alunos ON doc_pastas (finalidade) WHERE finalidade = 'RAIZ_ALUNOS'; -- Uma pasta dos alunos por ambiente.

-- @tabela doc_solicitacao_documentos
-- @dominio Transversal — Documentos
-- @modulo doc
-- @finalidade Anexos de cada pedido: o documento que o aluno (ou um setor parceiro, DOC-R09) enviou para um pedido. O módulo do formulário liga os anexos no envio do pedido; a equipe abre o pedido e vê os anexos.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Novo. No legado, o formulário grava o arquivo na pasta do pedido ou do aluno e guarda o ID na linha da planilha.
-- @consumidores Módulos dos formulários (envio e abertura do pedido), gerenciadores.
-- @alteracao Inserção pelo módulo do formulário, na mesma escrita do pedido.
-- @exclusao Não (DOC-R04).
CREATE TABLE doc_solicitacao_documentos (
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacoes (id), -- N1 | Pedido.
  documento_id TEXT NOT NULL UNIQUE REFERENCES doc_documentos (id), -- N1 | Anexo; cada documento pertence a um pedido só.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 50), -- N1 | Ordem em que o anexo aparece no pedido.
  ligado_em TEXT NOT NULL CHECK (ligado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da ligação (UTC).
  PRIMARY KEY (solicitacao_id, documento_id)
);
CREATE INDEX doc_solicitacao_documentos_documento ON doc_solicitacao_documentos (documento_id); -- Chave estrangeira.

-- @seed tipo genérico dos anexos do aluno (comprovantes, B.O., declarações).
INSERT INTO doc_tipos (codigo, nome, tamanho_maximo_bytes, classe_conteudo, ativo) VALUES
  ('DOCUMENTO_ALUNO', 'Documento enviado pelo aluno', 10485760, 'N3', 1);
INSERT INTO doc_tipo_formatos (tipo_codigo, formato_codigo) VALUES
  ('DOCUMENTO_ALUNO', 'PDF'), ('DOCUMENTO_ALUNO', 'JPEG'), ('DOCUMENTO_ALUNO', 'PNG');

-- @seed consulta dos próprios documentos (DOC-R08: nome e situação, sem ID do Drive).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('DOC.DOCUMENTOS.CONSULTAR', 'doc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'O titular consulta os próprios documentos enviados: nome, tipo, tamanho, situação e se a pasta dele está pronta para receber (DOC-R08, DOC-R10). Nunca devolve ID do Drive.', '0.1.0', 1);
