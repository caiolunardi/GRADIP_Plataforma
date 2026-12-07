-- =====================================================================
-- MIGRATION 0068_mix_matricula_intercambistas.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/68_mix.sql (sha256 0b4aa531d44b1d43456644e2741b1444fe9173c2c332fd6fb8a4d587bb7e5485).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- A unicidade de um serviço por módulo impedia duas janelas. O módulo mix é
-- a exceção explícita: inclusão e exclusão têm serviços e prazos próprios.
-- Os demais módulos continuam com no máximo um serviço.
DROP INDEX ins_servicos_modulo;
CREATE UNIQUE INDEX ins_servicos_modulo ON ins_servicos (modulo_codigo) WHERE modulo_codigo IS NOT NULL AND modulo_codigo <> 'mix'; -- Um serviço por módulo, exceto mix: inclusão e exclusão têm janelas próprias.

INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('mix', 'Matrícula dos intercambistas', 'Matrículas e Trancamentos', 'DOMINIO', 'Inclusão e exclusão de disciplinas pedidas por estudantes intercambistas, com janelas independentes e decisão da equipe por disciplina.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/dominios/matriculas/README.md', '2026-12-05T00:00:00.000Z');

INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('MIX', 'Matrícula dos intercambistas', 'mix', 'INT', 1, 'Pedido de inclusão ou de exclusão de disciplinas de estudante intercambista. Um envio, um protocolo, uma linha por disciplina.', 1);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('MIX', 'PENDENTE', 'Pendente', 'Pendente', 'ABERTA', 1, 1, 1, 'Alguma disciplina do envio ainda não foi decidida pela equipe.', 1),
  ('MIX', 'CONCLUIDO', 'Concluído', 'Concluído', 'ENCERRADA', 0, 0, 2, 'Todas as disciplinas do envio foram deferidas ou indeferidas. O sistema não reabre a decisão.', 1);

-- @tabela mix_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo mix
-- @finalidade Subtipo do pedido de matrícula dos intercambistas: inclusão ou exclusão, ligado ao serviço da janela correspondente.
-- @classe N2
-- @retencao A mesma do pedido (a validar institucionalmente; nenhuma peça do legado apaga linhas).
-- @origem Planilha dos pedidos do legado (uma linha por disciplina com o mesmo protocolo). Aqui o envio é um pedido e cada disciplina é um item.
-- @consumidores mix_itens, formulário do intercambista, gerenciador da equipe, Meus pedidos.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE mix_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL DEFAULT 'MIX' CHECK (tipo_codigo = 'MIX'), -- N0 | Fixo: o pedido é de matrícula de intercambista.
  modalidade TEXT NOT NULL CHECK (modalidade IN ('INCLUSAO', 'EXCLUSAO')), -- N0 | Inclusão ou exclusão, cada uma com a própria janela.
  servico_codigo TEXT NOT NULL REFERENCES ins_servicos (codigo), -- N0 | Serviço cuja janela autorizou o envio.
  ensaio INTEGER NOT NULL DEFAULT 0 CHECK (ensaio IN (0, 1)), -- N1 | 1 = apresentação, sem e-mail.
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo),
  CHECK ((modalidade = 'INCLUSAO' AND servico_codigo = 'MIX_INC') OR (modalidade = 'EXCLUSAO' AND servico_codigo = 'MIX_EXC'))
);
CREATE INDEX mix_pedidos_servico ON mix_pedidos (servico_codigo); -- Chave estrangeira.

-- @tabela mix_itens
-- @dominio Matrículas e Trancamentos
-- @modulo mix
-- @finalidade Cada disciplina do envio, com decisão própria. O identificador nasce na gravação do pedido.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Colunas H, I, L e M da planilha dos pedidos. O código ou o nome digitado fica em codigo_informado; a comparação usa a chave normalizada.
-- @consumidores Formulário (lista do próprio aluno), gerenciador, aviso ao aluno.
-- @alteracao Criação no envio; decisão pela equipe, só enquanto pendente.
-- @exclusao Não.
CREATE TABLE mix_itens (
  solicitacao_id TEXT NOT NULL REFERENCES mix_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 15), -- N1 | Posição no envio.
  codigo_informado TEXT NOT NULL CHECK (length(codigo_informado) BETWEEN 1 AND 80), -- N1 | Código ou nome como ficou depois da limpeza.
  chave TEXT NOT NULL CHECK (length(chave) BETWEEN 1 AND 80), -- N1 | Forma comparável: sem acento, minúsculas, espaços simples.
  turma TEXT NULL CHECK (turma IS NULL OR length(turma) BETWEEN 1 AND 20), -- N1 | Turma, quando informada.
  situacao TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (situacao IN ('PENDENTE', 'DEFERIDO', 'INDEFERIDO')), -- N1 | Decisão da equipe. Pendente, deferido ou indeferido.
  decidida_em TEXT NULL CHECK (decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da decisão (UTC).
  decidida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem decidiu. Nulo em conta de setor sem pessoa.
  motivo TEXT NULL CHECK (motivo IS NULL OR length(motivo) BETWEEN 1 AND 500), -- N2 | Motivo do indeferimento, mostrado ao aluno.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista da disciplina.
  PRIMARY KEY (solicitacao_id, ordem),
  CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL)),
  CHECK ((situacao = 'INDEFERIDO') = (motivo IS NOT NULL))
);
CREATE INDEX mix_itens_chave ON mix_itens (chave, situacao); -- Disciplinas já pedidas da mesma pessoa.
CREATE INDEX mix_itens_autor ON mix_itens (decidida_por_pessoa_id) WHERE decidida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

INSERT INTO ins_servicos (codigo, nome, nome_legado, regime, modulo_codigo, ativo, criado_em) VALUES
  ('MIX_INC', 'Matrícula dos Intercambistas - Inclusão', 'Matrícula dos Intercambistas - Inclusão', 'SAZONAL', 'mix', 1, '2026-12-05T00:00:00.000Z'),
  ('MIX_EXC', 'Matrícula dos Intercambistas - Exclusão', 'Matrícula dos Intercambistas - Exclusão', 'SAZONAL', 'mix', 1, '2026-12-05T00:00:00.000Z');

INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('mix', 'LEITOR', 'Leitor da matrícula dos intercambistas', 'Consulta pedidos pendentes e concluídos.', 1),
  ('mix', 'ADMINISTRADOR', 'Equipe da matrícula dos intercambistas', 'Decide cada disciplina e avisa o aluno.', 1),
  ('mix', 'PORTAL_GERENCIADO', 'Acesso por seção e menu', 'Operações condicionadas à matriz individual e do setor, conferida no batch.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('MIX.FORMULARIO.CONSULTAR', 'mix', 'LEITURA', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Consulta as duas janelas, os próprios dados e as disciplinas do próprio aluno.', '0.1.0', 1),
  ('MIX.PEDIDO.ENVIAR', 'mix', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Recebe inclusão ou exclusão dentro da janela da modalidade, em nome da conta autenticada.', '0.1.0', 1),
  ('MIX.PEDIDOS.LISTAR', 'mix', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de inclusões e exclusões pendentes, concluídos e contagens de disciplinas e de alunos.', '0.1.0', 1),
  ('MIX.PEDIDO.ABRIR', 'mix', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Abre um pedido com as disciplinas, o protocolo e as observações.', '0.1.0', 1),
  ('MIX.DECISOES.SALVAR', 'mix', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Grava o deferimento ou o indeferimento das disciplinas ainda pendentes do pedido e avisa o aluno.', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'mix', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'mix' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'mix', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'mix' AND exige = 'PERFIL' AND natureza = 'LEITURA';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'mix', 'PORTAL_GERENCIADO', codigo FROM ace_operacoes WHERE modulo_codigo = 'mix' AND exige = 'PERFIL';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0068_mix_matricula_intercambistas.sql', 'mix', 'CRIACAO', 0, 'Matrícula dos intercambistas com duas janelas independentes (inclusão e exclusão) no módulo mix, pedidos por disciplina e decisão da equipe. As migrations 0065, 0066 e 0067 são da B8.', 'ADR-B007', '—', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '7553a69a9fe5dbb3d0669efaa5389950c671d785b8c27801f60890db27a2eccd');
