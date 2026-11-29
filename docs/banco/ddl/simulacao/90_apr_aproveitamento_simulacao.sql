-- Namespace sap reservado à simulação; apr agora é configuração real do portal.
-- =====================================================================
-- SIMULAÇÃO — TESTE DE EXTENSIBILIDADE (mandato, seção 15)
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- NÃO É PROPOSTA DE MÓDULO E NÃO DEVE SER EXECUTADA EM NENHUM BANCO.
-- Serviço hipotético "Aproveitamento de estudos" (sap), escolhido por
-- não existir no legado. Estados, regras e campos abaixo são
-- ILUSTRATIVOS, escritos só para exercitar o modelo: não descrevem norma
-- do IPUSP nem da USP e não podem ser citados como regra.
-- O que o teste verifica: um serviço novo, com tabelas, estados,
-- documentos, parecer de docente e relação com Pessoas, Unidades e
-- Disciplinas, entra SEM nenhum ALTER TABLE, CREATE TRIGGER ou
-- reconstrução de tabela existente: só tabelas novas com o prefixo do
-- módulo e linhas novas em tabelas de referência do núcleo.
-- Resultado e atritos encontrados: EXTENSIBILIDADE.md, seção 6.
-- =====================================================================

-- 1. Registro do módulo (linha em tabela de referência). O serviço e as
-- janelas não entram aqui: são dados de cada ambiente, que a equipe
-- cadastra pela tela apontando o módulo sap (INS-R06, ADR-B009).
INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('sap', 'Aproveitamento de estudos (simulação)', 'Matrículas e Trancamentos', 'DOMINIO', 'Módulo hipotético do teste de extensibilidade. Não existe no legado nem é proposto.', 'PLANEJADO', '0.1.0', 'docs/banco/EXTENSIBILIDADE.md', '2026-11-12T00:00:00.000Z');

-- 2. Tipo de solicitação e estados (ilustrativos). As transições ficam
-- no código do módulo, como em todos os tipos (ARQUITETURA.md, seção 5).
INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao, ativo) VALUES
  ('SAP', 'Aproveitamento de estudos (simulação)', 'sap', 'SAP', 0, 'Tipo hipotético do teste de extensibilidade: pedido de aproveitamento de estudos feitos fora do IP, com parecer por disciplina.', 0);

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('SAP', 'RECEBIDO', 'Recebido', 'Recebido', 'ABERTA', 1, 1, 1, 'Ilustrativo: a equipe confere e designa pareceristas.', 1),
  ('SAP', 'EM_PARECER', 'Em parecer', 'Em análise', 'ABERTA', 0, 0, 2, 'Ilustrativo: aguarda parecer dos docentes designados (não é pendência da equipe).', 1),
  ('SAP', 'PARECERES_EMITIDOS', 'Pareceres emitidos', 'Em análise', 'ABERTA', 1, 0, 3, 'Ilustrativo: todos os pareceres chegaram; a equipe registra a decisão.', 1),
  ('SAP', 'DECIDIDO', 'Decidido', 'Concluído', 'ENCERRADA', 0, 0, 4, 'Ilustrativo: decisão registrada para cada disciplina pedida.', 1);

-- 3. Pontos de extensão do núcleo usados por linha (sem mudar tabela):
-- campo de texto restrito novo, tipos de documento novos.
INSERT INTO sol_campos_texto (codigo, descricao, classe, ativo) VALUES
  ('CONTEXTO_ESTUDOS', 'Contexto que o aluno informa sobre os estudos anteriores (simulação).', 'N2', 1);

INSERT INTO doc_tipos (codigo, nome, tamanho_maximo_bytes, classe_conteudo, ativo) VALUES
  ('HISTORICO_ORIGEM', 'Histórico da instituição de origem', 10485760, 'N2', 1),
  ('PROGRAMA_DISCIPLINA', 'Programa da disciplina cursada', 10485760, 'N1', 1);
INSERT INTO doc_tipo_formatos (tipo_codigo, formato_codigo) VALUES
  ('HISTORICO_ORIGEM', 'PDF'),
  ('PROGRAMA_DISCIPLINA', 'PDF');

-- @tabela sap_pedidos
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Dados próprios do pedido (subtipo de sol_solicitacoes): de onde vêm os estudos.
-- @classe N2
-- @retencao A mesma do pedido (DP-11).
-- @origem Nenhuma (serviço hipotético).
-- @consumidores sap_estudos, telas do módulo.
-- @alteracao Só na criação (SAP.PEDIDO.ENVIAR).
-- @exclusao Não.
CREATE TABLE sap_pedidos (
  solicitacao_id TEXT NOT NULL PRIMARY KEY, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL DEFAULT 'SAP' CHECK (tipo_codigo = 'SAP'), -- N0 | Fixo (chave composta).
  instituicao_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Instituição de origem, quando cadastrada (ins_unidades com âmbito EXTERNO ou USP).
  instituicao_informada TEXT NULL CHECK (instituicao_informada IS NULL OR length(instituicao_informada) BETWEEN 2 AND 300), -- N2 | Nome digitado quando a instituição não está cadastrada.
  curso_origem TEXT NOT NULL CHECK (length(curso_origem) BETWEEN 2 AND 300), -- N2 | Curso de origem, como informado.
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo),
  CHECK (instituicao_id IS NOT NULL OR instituicao_informada IS NOT NULL)
);
CREATE INDEX sap_pedidos_instituicao ON sap_pedidos (instituicao_id) WHERE instituicao_id IS NOT NULL; -- Chave estrangeira.

-- @tabela sap_estudos
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Cada disciplina cursada fora que o aluno quer aproveitar.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Nenhuma (serviço hipotético).
-- @consumidores sap_correspondencias, pareceristas.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE sap_estudos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID v4).
  solicitacao_id TEXT NOT NULL REFERENCES sap_pedidos (solicitacao_id), -- N1 | Pedido.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N1 | Ordem no pedido.
  nome_disciplina TEXT NOT NULL CHECK (length(nome_disciplina) BETWEEN 2 AND 300), -- N2 | Nome da disciplina cursada.
  carga_horaria_horas INTEGER NULL CHECK (carga_horaria_horas IS NULL OR (typeof(carga_horaria_horas) = 'integer' AND carga_horaria_horas > 0)), -- N2 | Carga horária declarada.
  resultado_obtido TEXT NULL CHECK (resultado_obtido IS NULL OR length(resultado_obtido) <= 40), -- N2 | Nota ou conceito, como no histórico de origem.
  ano_conclusao INTEGER NULL CHECK (ano_conclusao IS NULL OR (typeof(ano_conclusao) = 'integer' AND ano_conclusao BETWEEN 1900 AND 2200)), -- N2 | Ano em que cursou.
  programa_documento_id TEXT NULL REFERENCES doc_documentos (id), -- N1 | Programa da disciplina enviado (doc_documentos, tipo PROGRAMA_DISCIPLINA).
  UNIQUE (solicitacao_id, ordem)
);
CREATE INDEX sap_estudos_programa ON sap_estudos (programa_documento_id) WHERE programa_documento_id IS NOT NULL; -- Chave estrangeira.

-- @tabela sap_correspondencias
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Relação N:N entre o que foi cursado e as disciplinas do IP pedidas (uma cursada pode valer por duas do IP e duas cursadas por uma do IP).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Nenhuma (serviço hipotético).
-- @consumidores sap_pareceres, relatórios por disciplina.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE sap_correspondencias (
  estudo_id TEXT NOT NULL REFERENCES sap_estudos (id), -- N1 | Disciplina cursada.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina do IP pedida (registro único de disciplinas, EC-R01).
  PRIMARY KEY (estudo_id, disciplina_id)
);
CREATE INDEX sap_correspondencias_disciplina ON sap_correspondencias (disciplina_id); -- Chave estrangeira; pedidos que citam a disciplina.

-- @tabela sap_pareceres
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Parecer de um docente sobre uma disciplina do IP pedida. Nova designação para a mesma disciplina substitui a anterior, que fica registrada.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Nenhuma (serviço hipotético).
-- @consumidores sap_decisoes, tela do parecerista (só os pareceres designados a ele).
-- @alteracao SAP.PARECERISTA.DESIGNAR (equipe); SAP.PARECER.EMITIR (só o docente designado, conferido pelo serviço).
-- @exclusao Não.
CREATE TABLE sap_pareceres (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID v4).
  solicitacao_id TEXT NOT NULL REFERENCES sap_pedidos (solicitacao_id), -- N1 | Pedido.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina do IP em análise.
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento que indicou o parecerista (foto no momento da designação).
  parecerista_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Docente designado (vínculo DOCENTE vigente, conferido pelo serviço).
  designado_em TEXT NOT NULL CHECK (designado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  designado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem designou.
  resultado TEXT NULL CHECK (resultado IS NULL OR resultado IN ('FAVORAVEL', 'DESFAVORAVEL')), -- N2 | NULL até o parecer ser emitido.
  texto TEXT NULL CHECK (texto IS NULL OR length(texto) BETWEEN 1 AND 4000), -- N2 | Fundamentação do parecer.
  emitido_em TEXT NULL CHECK (emitido_em IS NULL OR emitido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  substituido_em TEXT NULL CHECK (substituido_em IS NULL OR substituido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Designação substituída por outra (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((resultado IS NULL) = (emitido_em IS NULL)),
  CHECK (resultado IS NULL OR texto IS NOT NULL),
  CHECK (substituido_em IS NULL OR emitido_em IS NULL)
);
CREATE UNIQUE INDEX sap_pareceres_vigente ON sap_pareceres (solicitacao_id, disciplina_id) WHERE substituido_em IS NULL; -- Uma designação vigente por disciplina do pedido.
CREATE INDEX sap_pareceres_disciplina ON sap_pareceres (disciplina_id); -- Chave estrangeira.
CREATE INDEX sap_pareceres_departamento ON sap_pareceres (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX sap_pareceres_parecerista ON sap_pareceres (parecerista_pessoa_id, emitido_em); -- Chave estrangeira; fila do docente (emitido_em NULL = a fazer).
CREATE INDEX sap_pareceres_designado_por ON sap_pareceres (designado_por_pessoa_id); -- Chave estrangeira.

-- @tabela sap_decisoes
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Decisão registrada pela equipe para cada disciplina do IP pedida, com o parecer em que se baseou.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Nenhuma (serviço hipotético).
-- @consumidores Aviso ao aluno, relatórios.
-- @alteracao SAP.DECISAO.REGISTRAR, que muda o estado do pedido no mesmo batch.
-- @exclusao Não.
CREATE TABLE sap_decisoes (
  solicitacao_id TEXT NOT NULL REFERENCES sap_pedidos (solicitacao_id), -- N1 | Pedido.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina do IP.
  resultado TEXT NOT NULL CHECK (resultado IN ('SAPOVEITADA', 'NAO_SAPOVEITADA')), -- N2 | Decisão.
  parecer_id TEXT NOT NULL REFERENCES sap_pareceres (id), -- N1 | Parecer emitido em que a decisão se baseia (o serviço confere que é o vigente e que foi emitido).
  decidido_em TEXT NOT NULL CHECK (decidido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  decidido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou.
  PRIMARY KEY (solicitacao_id, disciplina_id)
);
CREATE INDEX sap_decisoes_disciplina ON sap_decisoes (disciplina_id); -- Chave estrangeira.
CREATE UNIQUE INDEX sap_decisoes_parecer ON sap_decisoes (parecer_id); -- Chave estrangeira; um parecer sustenta uma decisão.
CREATE INDEX sap_decisoes_decidido_por ON sap_decisoes (decidido_por_pessoa_id); -- Chave estrangeira.

-- @tabela sap_documentos
-- @dominio Matrículas e Trancamentos
-- @modulo sap
-- @finalidade SIMULAÇÃO. Documentos do pedido (histórico de origem), ligados ao registro único de documentos.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Nenhuma (serviço hipotético).
-- @consumidores Equipe, pareceristas.
-- @alteracao Só na criação.
-- @exclusao Não.
CREATE TABLE sap_documentos (
  solicitacao_id TEXT NOT NULL REFERENCES sap_pedidos (solicitacao_id), -- N1 | Pedido.
  documento_id TEXT NOT NULL REFERENCES doc_documentos (id), -- N1 | Documento.
  PRIMARY KEY (solicitacao_id, documento_id)
);
CREATE INDEX sap_documentos_documento ON sap_documentos (documento_id); -- Chave estrangeira.

-- 4. Perfis e operações. PARECERISTA é permissão por linha: o perfil dá
-- a operação; o serviço só aceita parecer cujo parecerista é a pessoa da
-- sessão (o mesmo padrão do escopo das secretarias na grade horária).
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('sap', 'LEITOR', 'Leitor do aproveitamento (simulação)', 'Consulta pedidos, pareceres e decisões.', 1),
  ('sap', 'PARECERISTA', 'Parecerista (simulação)', 'Vê e emite só os pareceres designados a ele.', 1),
  ('sap', 'ADMINISTRADOR', 'Equipe do aproveitamento (simulação)', 'Designa pareceristas, registra decisões e avisa o aluno.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('SAP.PEDIDO.ENVIAR', 'sap', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 0, 'Simulação: recebe o pedido com estudos, correspondências e documentos num batch.', '0.1.0', 0),
  ('SAP.PEDIDOS.LISTAR', 'sap', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Simulação: fila de pedidos.', '0.1.0', 0),
  ('SAP.PEDIDO.ABRIR', 'sap', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Simulação: abre um pedido completo.', '0.1.0', 0),
  ('SAP.PARECERISTA.DESIGNAR', 'sap', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Simulação: designa docente para uma disciplina do pedido.', '0.1.0', 0),
  ('SAP.PARECERES.LISTAR', 'sap', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Simulação: pareceres designados ao docente da sessão.', '0.1.0', 0),
  ('SAP.PARECER.EMITIR', 'sap', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Simulação: o docente designado emite o parecer.', '0.1.0', 0),
  ('SAP.DECISAO.REGISTRAR', 'sap', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Simulação: registra a decisão por disciplina e muda o estado.', '0.1.0', 0),
  ('SAP.ALUNO.AVISAR', 'sap', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Simulação: cria o aviso ao aluno (sol_notificacoes e int_mensagens).', '0.1.0', 0);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'sap', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'sap' AND exige = 'PERFIL' AND codigo NOT IN ('SAP.PARECER.EMITIR', 'SAP.PARECERES.LISTAR');
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'sap', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'sap' AND exige = 'PERFIL' AND natureza = 'LEITURA' AND codigo <> 'SAP.PARECERES.LISTAR';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('sap', 'PARECERISTA', 'SAP.PARECERES.LISTAR'),
  ('sap', 'PARECERISTA', 'SAP.PARECER.EMITIR');

-- 5. Tipo de tarefa e mensagens: nenhum novo. O aviso ao docente usa
-- int_mensagens (finalidade é texto livre em código) e a tarefa
-- GMAIL.MENSAGEM.ENVIAR já existente; o aviso ao aluno usa
-- sol_notificacoes com finalidade AVISO.
