-- =====================================================================
-- ENSAIO DO CONFRONTO DO MANDATO 03 — NÃO É PROPOSTA DE MÓDULO
-- Cópia descartável de docs/banco no commit fb9d607 (PR #13). Módulo
-- ofi sintético, escrito só para medir quanto um app novo, de processo
-- interno e sem solicitante, mexe no que já existe. Modelo lógico comum
-- aos três ensaios, tirado da ideia do legado (gerenciador de ofícios,
-- README de 16/10/2026): numeração por órgão emissor e ano, lote com
-- um número por destino, um rascunho de e-mail por destino, situação e
-- histórico. Dados fictícios.
-- Estado: ENSAIO. Futura migration: 0041_ofi_oficios.sql
-- =====================================================================

INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('ofi', 'Ofícios (ensaio)', 'Ofícios', 'DOMINIO', 'Ensaio do confronto: numeração por órgão emissor e ano, lote com um ofício por destino e rascunho de e-mail pela fila de tarefas.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/oficios/README.md', '2026-11-15T00:00:00.000Z');

-- @tabela ofi_contadores
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Último número usado por órgão emissor e ano. O número do ofício sai daqui, e não da linha de uma planilha.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba CONTADORES prevista na ideia do legado.
-- @consumidores Emissão de lote.
-- @alteracao Só a emissão de lote, no mesmo batch dos ofícios.
-- @exclusao Nunca.
CREATE TABLE ofi_contadores (
  orgao_unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Órgão emissor (CG, SVGRAD e CoC são unidades).
  ano INTEGER NOT NULL CHECK (typeof(ano) = 'integer' AND ano BETWEEN 2000 AND 2200), -- N0 | Ano da numeração.
  ultimo_sequencial INTEGER NOT NULL CHECK (typeof(ultimo_sequencial) = 'integer' AND ultimo_sequencial >= 0), -- N0 | Último número reservado; nunca diminui.
  PRIMARY KEY (orgao_unidade_id, ano)
);

-- @tabela ofi_lotes
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Emissão de um mesmo ofício para vários destinos: um número e um ofício por destino, ligados pelo lote.
-- @classe N1
-- @retencao A VALIDAR INSTITUCIONALMENTE.
-- @origem Coluna lote_id prevista na ideia do legado.
-- @consumidores Tela de ofícios, auditoria.
-- @alteracao Só inclusão, na emissão.
-- @exclusao Nunca.
CREATE TABLE ofi_lotes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*'), -- N1 | Identificador (UUID).
  orgao_unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Órgão emissor.
  assunto TEXT NOT NULL CHECK (length(assunto) BETWEEN 3 AND 300), -- N1 | Assunto comum aos ofícios do lote.
  emitido_em TEXT NOT NULL CHECK (emitido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da decisão (UTC).
  emitido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem emitiu.
  execucao_id TEXT NOT NULL UNIQUE REFERENCES aud_eventos (execucao_id) -- N1 | Evento de auditoria da emissão.
);
CREATE INDEX ofi_lotes_orgao ON ofi_lotes (orgao_unidade_id); -- Chave estrangeira.
CREATE INDEX ofi_lotes_pessoa ON ofi_lotes (emitido_por_pessoa_id); -- Chave estrangeira.

-- @tabela ofi_oficios
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Um ofício emitido: número no ano do órgão, número formal, destino, documento (quando houver) e situação.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE.
-- @origem Aba OFICIOS prevista na ideia do legado.
-- @consumidores Tela de ofícios, busca e alertas.
-- @alteracao Emissão (inclusão) e mudança de situação, com versão.
-- @exclusao Nunca; número cancelado fica com o motivo.
CREATE TABLE ofi_oficios (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*'), -- N1 | Identificador (UUID).
  lote_id TEXT NOT NULL REFERENCES ofi_lotes (id), -- N1 | Lote da emissão.
  orgao_unidade_id TEXT NOT NULL, -- N0 | Órgão emissor; com o ano, aponta o contador.
  ano INTEGER NOT NULL, -- N0 | Ano da numeração.
  sequencial INTEGER NOT NULL CHECK (typeof(sequencial) = 'integer' AND sequencial >= 1), -- N0 | Número no ano, tirado do contador.
  numero_formal TEXT NOT NULL UNIQUE CHECK (length(numero_formal) BETWEEN 5 AND 60), -- N0 | Número formal montado pelo serviço.
  assunto TEXT NOT NULL CHECK (length(assunto) BETWEEN 3 AND 300), -- N1 | Assunto.
  destino_unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Órgão de destino, quando cadastrado.
  destinatario_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa destinatária, quando cadastrada.
  destinatario_email TEXT NOT NULL CHECK (length(destinatario_email) BETWEEN 6 AND 254 AND destinatario_email = lower(destinatario_email)), -- N2 | Endereço do rascunho.
  documento_id TEXT NULL REFERENCES doc_documentos (id), -- N1 | Doc ou PDF do ofício; NULL até ser gerado ou anexado.
  situacao TEXT NOT NULL CHECK (situacao IN ('RASCUNHO', 'ENVIADO', 'RESPONDIDO', 'CANCELADO')), -- N1 | Situação prevista na ideia do legado.
  cancelamento_motivo TEXT NULL CHECK (cancelamento_motivo IS NULL OR length(cancelamento_motivo) BETWEEN 5 AND 500), -- N1 | Motivo do cancelamento.
  situacao_alterada_em TEXT NOT NULL CHECK (situacao_alterada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última mudança de situação (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  FOREIGN KEY (orgao_unidade_id, ano) REFERENCES ofi_contadores (orgao_unidade_id, ano),
  CHECK (destino_unidade_id IS NOT NULL OR destinatario_pessoa_id IS NOT NULL),
  CHECK ((situacao = 'CANCELADO') = (cancelamento_motivo IS NOT NULL))
);
CREATE UNIQUE INDEX ofi_oficios_numero ON ofi_oficios (orgao_unidade_id, ano, sequencial); -- Um número por órgão e ano; chave estrangeira do contador.
CREATE INDEX ofi_oficios_lote ON ofi_oficios (lote_id); -- Chave estrangeira; ofícios do lote.
CREATE INDEX ofi_oficios_destino ON ofi_oficios (destino_unidade_id) WHERE destino_unidade_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ofi_oficios_destinatario ON ofi_oficios (destinatario_pessoa_id) WHERE destinatario_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ofi_oficios_documento ON ofi_oficios (documento_id) WHERE documento_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ofi_oficios_situacao ON ofi_oficios (situacao, situacao_alterada_em); -- Alerta de ofício parado em rascunho.

-- @tabela ofi_expedicoes
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Pedido de rascunho de e-mail de cada ofício e o desfecho que a fila devolveu. A tarefa fica em int; o significado dela fica aqui.
-- @classe N1
-- @retencao A mesma do ofício.
-- @origem Coluna rascunho_gmail_id prevista na ideia do legado.
-- @consumidores Tela de ofícios, alertas.
-- @alteracao Inclusão na emissão; desfecho pela reação de ofi à conclusão da tarefa, no mesmo batch.
-- @exclusao Nunca.
CREATE TABLE ofi_expedicoes (
  oficio_id TEXT NOT NULL PRIMARY KEY REFERENCES ofi_oficios (id), -- N1 | Ofício (um rascunho por ofício).
  tarefa_id TEXT NOT NULL UNIQUE REFERENCES int_tarefas (id), -- N1 | Tarefa de criação do rascunho.
  situacao TEXT NOT NULL CHECK (situacao IN ('PEDIDA', 'RASCUNHO_CRIADO', 'FALHOU')), -- N1 | Desfecho visto pelo módulo.
  gmail_rascunho_id TEXT NULL CHECK (gmail_rascunho_id IS NULL OR length(gmail_rascunho_id) <= 200), -- N1 | Identificador devolvido pelo Gmail.
  erro_codigo TEXT NULL CHECK (erro_codigo IS NULL OR (length(erro_codigo) <= 60 AND erro_codigo NOT GLOB '*[^A-Z0-9_]*')), -- N1 | Erro devolvido, sem dado pessoal.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última mudança (UTC).
  CHECK ((situacao = 'RASCUNHO_CRIADO') = (gmail_rascunho_id IS NOT NULL)),
  CHECK ((situacao = 'FALHOU') = (erro_codigo IS NOT NULL))
);

-- @tabela ofi_tramites
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Linha do tempo de cada ofício (emitido, rascunho criado, expedição falhou, enviado, cancelado), ligada ao evento de auditoria.
-- @classe N1
-- @retencao A mesma do ofício.
-- @origem Aba HISTORICO prevista na ideia do legado.
-- @consumidores Tela de ofícios.
-- @alteracao Só inclusão.
-- @exclusao Nunca.
CREATE TABLE ofi_tramites (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  oficio_id TEXT NOT NULL REFERENCES ofi_oficios (id), -- N1 | Ofício.
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  evento TEXT NOT NULL CHECK (evento IN ('EMITIDO', 'RASCUNHO_CRIADO', 'EXPEDICAO_FALHOU', 'ENVIADO', 'RESPONDIDO', 'CANCELADO')), -- N1 | O que aconteceu.
  situacao_nova TEXT NOT NULL CHECK (situacao_nova IN ('RASCUNHO', 'ENVIADO', 'RESPONDIDO', 'CANCELADO')), -- N1 | Situação depois do trâmite.
  ator_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez; NULL quando foi o adaptador.
  execucao_id TEXT NOT NULL REFERENCES aud_eventos (execucao_id) -- N1 | Evento de auditoria da mesma operação.
);
CREATE INDEX ofi_tramites_oficio ON ofi_tramites (oficio_id, ocorrido_em); -- Chave estrangeira; linha do tempo do ofício.
CREATE INDEX ofi_tramites_ator ON ofi_tramites (ator_pessoa_id) WHERE ator_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ofi_tramites_execucao ON ofi_tramites (execucao_id); -- Chave estrangeira; trâmites de uma execução.

-- @tabela ofi_escopos_emissao
-- @dominio Ofícios (ensaio do confronto)
-- @modulo ofi
-- @finalidade Órgãos emissores pelos quais cada atribuição do perfil ADMINISTRADOR do ofi pode emitir. É a permissão por recurso do módulo, no mesmo padrão de gh_escopos_edicao na grade.
-- @classe N1
-- @retencao A da atribuição.
-- @origem Novo (ensaio do confronto).
-- @consumidores Autorização da emissão de lote.
-- @alteracao Operação de escopo própria do módulo, fora do ensaio.
-- @exclusao Sim, ao tirar o órgão do escopo (fica o evento de auditoria).
CREATE TABLE ofi_escopos_emissao (
  atribuicao_id TEXT NOT NULL REFERENCES ace_atribuicoes (id), -- N1 | Atribuição do perfil ADMINISTRADOR no ofi.
  orgao_unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Órgão emissor permitido.
  definido_em TEXT NOT NULL CHECK (definido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  definido_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu; NULL só na migração.
  PRIMARY KEY (atribuicao_id, orgao_unidade_id)
);
CREATE INDEX ofi_escopos_emissao_orgao ON ofi_escopos_emissao (orgao_unidade_id); -- Chave estrangeira.
CREATE INDEX ofi_escopos_emissao_definido_por ON ofi_escopos_emissao (definido_por_pessoa_id) WHERE definido_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed perfis, operações e tipo de tarefa do módulo ofi (só linhas em
-- tabelas de referência de outros módulos, como no cenário C8b).
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('ofi', 'LEITOR', 'Leitor de ofícios', 'Consulta ofícios, lotes e trâmites.', 1),
  ('ofi', 'ADMINISTRADOR', 'Emissão de ofícios', 'Emite lotes de ofícios e acompanha os rascunhos.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('OFI.LOTE.EMITIR', 'ofi', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Reserva um número por destino, grava os ofícios em rascunho e pede um rascunho de e-mail por destino, no mesmo batch.', '0.1.0', 0),
  ('OFI.OFICIOS.LISTAR', 'ofi', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista ofícios, lotes, expedições e trâmites.', '0.1.0', 0);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ofi', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'ofi' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ofi', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'ofi' AND exige = 'PERFIL' AND natureza = 'LEITURA';

INSERT INTO int_tipos_tarefa (codigo, descricao, idempotencia, max_tentativas, reserva_segundos, ativo) VALUES
  ('GMAIL.RASCUNHO.CRIAR', 'Cria um rascunho de e-mail na conta institucional, com o PDF anexado; não envia.', 'Rascunho criado com a propriedade gradipTarefa = id da tarefa; repetição devolve o rascunho existente.', 3, 300, 0);
