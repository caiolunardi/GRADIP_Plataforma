-- =====================================================================
-- MIGRATION 0055_ec_disciplinas_completas.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/09_ec_disciplinas_completas.sql (sha256 c10760a1ba1f1c1cb03e34f469b1cacff1de17de6c0f58a2cca01c14dc1c2a5b).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- Colunas da aba DISCIPLINAS que o catálogo mínimo não tinha.
ALTER TABLE ec_disciplinas ADD COLUMN departamento_tipo TEXT NULL CHECK (departamento_tipo IS NULL OR departamento_tipo IN ('DEPARTAMENTO', 'INTERDEPARTAMENTAL', 'OUTRA_UNIDADE')); -- N0 | Coluna departamento do legado: PSA/PSC/PSE/PST (DEPARTAMENTO), Interdepartamental ou Outra unidade.
ALTER TABLE ec_disciplinas ADD COLUMN ce_estagio INTEGER NULL CHECK (ce_estagio IS NULL OR (typeof(ce_estagio) = 'integer' AND ce_estagio >= 0)); -- N0 | Carga de estágio (horas presumidas, L-14).
ALTER TABLE ec_disciplinas ADD COLUMN cp_praticas INTEGER NULL CHECK (cp_praticas IS NULL OR (typeof(cp_praticas) = 'integer' AND cp_praticas >= 0)); -- N0 | Carga de práticas (horas presumidas, L-14).
ALTER TABLE ec_disciplinas ADD COLUMN ext_extensao INTEGER NULL CHECK (ext_extensao IS NULL OR (typeof(ext_extensao) = 'integer' AND ext_extensao >= 0)); -- N0 | Carga de extensão (horas presumidas, L-14).
ALTER TABLE ec_disciplinas ADD COLUMN atpa INTEGER NULL CHECK (atpa IS NULL OR (typeof(atpa) = 'integer' AND atpa >= 0)); -- N0 | ATPA (horas presumidas, L-14).
ALTER TABLE ec_disciplinas ADD COLUMN semestre_oferecimento TEXT NULL CHECK (semestre_oferecimento IS NULL OR (semestre_oferecimento IN ('PRIMEIRO', 'SEGUNDO', 'AMBOS') AND universo = 'IP_PARA_OUTRAS')); -- N0 | Só na disciplina do IP para outros cursos, que não tem oferta: semestre do ano informado no cadastro ("disciplina de semestre"). Na disciplina da estrutura, o semestre sai da oferta efetiva pelo período ideal, ou do ajuste da ficha (EC-R07, EC-R14).
ALTER TABLE ec_disciplinas ADD COLUMN na_estrutura_atual INTEGER NOT NULL DEFAULT 0 CHECK (na_estrutura_atual IN (0, 1)); -- N0 | 1 = veio na última importação do Júpiter.
ALTER TABLE ec_disciplinas ADD COLUMN selecionada_para_grade INTEGER NOT NULL DEFAULT 0 CHECK (selecionada_para_grade IN (0, 1)); -- N0 | "Adicionada à grade horária" (antes "Selecionada para a grade"). Só entra com semestre de oferecimento em vigor; excluir tira a marca (EC-R17).
ALTER TABLE ec_disciplinas ADD COLUMN unidade_atendida_id TEXT NULL REFERENCES ins_unidades (id) CHECK (unidade_atendida_id IS NULL OR universo = 'IP_PARA_OUTRAS'); -- N0 | Só IP_PARA_OUTRAS: unidade para a qual é ministrada.
ALTER TABLE ec_disciplinas ADD COLUMN curso_atendido TEXT NULL CHECK (curso_atendido IS NULL OR (length(curso_atendido) <= 200 AND universo = 'IP_PARA_OUTRAS')); -- N0 | Só IP_PARA_OUTRAS: curso da outra unidade (texto; cursos de outras unidades não são cadastrados).
ALTER TABLE ec_disciplinas ADD COLUMN modalidade TEXT NULL CHECK (modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')); -- N0 | Teórica ou Prática (coluna Modalidade da grade); NULL = não informada.
ALTER TABLE ec_disciplinas ADD COLUMN observacao_grade TEXT NULL CHECK (observacao_grade IS NULL OR length(observacao_grade) <= 2000); -- N0 | Vai para a grade das secretarias junto do nome.
ALTER TABLE ec_disciplinas ADD COLUMN observacao_interna TEXT NULL CHECK (observacao_interna IS NULL OR length(observacao_interna) <= 2000); -- N1 | Só para a equipe; nunca vai a secretarias nem alunos (EC-R08).
ALTER TABLE ec_disciplinas ADD COLUMN ativacao_jupiter TEXT NULL CHECK (ativacao_jupiter IS NULL OR length(ativacao_jupiter) <= 20); -- N0 | Ativação no Júpiter, no formato de origem (L-18).
ALTER TABLE ec_disciplinas ADD COLUMN desativacao_jupiter TEXT NULL CHECK (desativacao_jupiter IS NULL OR length(desativacao_jupiter) <= 20); -- N0 | Desativação no Júpiter, no formato de origem (L-18).
CREATE INDEX ec_disciplinas_unidade_atendida ON ec_disciplinas (unidade_atendida_id) WHERE unidade_atendida_id IS NOT NULL; -- Chave estrangeira.

-- @tabela ec_curriculos
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Currículos (estruturas curriculares) importados do Júpiter, um por habilitação e cadastro, com as cargas exigidas e a sucessão: o currículo substituído aponta o que o substituiu.
-- @classe N0
-- @retencao Permanente; currículo substituído fica com vigente = 0.
-- @origem Aba Currículos da ESTRUTURA_CURRICULAR (código de 12 dígitos = curso 5 + habilitação 4 + ano e semestre de cadastro 3, EC-R12). A coluna "Na base atual" ("Sim", ou "Não — substituído por <novo> em <data>", texto livre no legado) vira vigente, substituido_por_codigo e substituido_em.
-- @consumidores ec_ofertas, ec_requisitos, ec_ajustes_oferta (cadeia de sucessão, EC-R14), rc_conjuntos, contagem de créditos (por rc).
-- @alteracao Só pela importação (EC.IMPORTACAO.APLICAR).
-- @exclusao Nunca.
CREATE TABLE ec_curriculos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) = 12 AND codigo NOT GLOB '*[^0-9]*'), -- N0 | Código do currículo no Júpiter (12 dígitos).
  curso_id TEXT NOT NULL REFERENCES ins_cursos (id), -- N0 | Curso (5 primeiros dígitos).
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação (dígitos 6 a 9).
  cadastro_codigo TEXT GENERATED ALWAYS AS (substr(codigo, 10, 3)) VIRTUAL, -- N0 | Ano e semestre de cadastro (3 últimos dígitos, "Cadastrado em").
  situacao_jupiter TEXT NULL CHECK (situacao_jupiter IS NULL OR length(situacao_jupiter) <= 60), -- N0 | Situação no Júpiter, como veio.
  vigente INTEGER NOT NULL CHECK (vigente IN (0, 1)), -- N0 | "Na base atual": 1 = currículo em uso; 0 = fora de uso, substituído ou não.
  substituido_por_codigo TEXT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo mais novo, do mesmo curso e da mesma habilitação (conferido pela importação), que substituiu este; a oferta ajustada segue esta cadeia (EC-R14). NULL = em uso, ou fora de uso sem sucessor registrado.
  substituido_em TEXT NULL CHECK (substituido_em IS NULL OR substituido_em GLOB '????-??-??'), -- N0 | Data da substituição.
  aac_horas INTEGER NULL CHECK (aac_horas IS NULL OR (typeof(aac_horas) = 'integer' AND aac_horas >= 0)), -- N0 | Atividades Acadêmicas Complementares exigidas (h).
  aac_percentual REAL NULL CHECK (aac_percentual IS NULL OR aac_percentual >= 0), -- N0 | Percentual informado ao lado da AAC.
  ativacao TEXT NULL CHECK (ativacao IS NULL OR length(ativacao) <= 20), -- N0 | Ativação, no formato de origem.
  desativacao TEXT NULL CHECK (desativacao IS NULL OR length(desativacao) <= 20), -- N0 | Desativação, no formato de origem.
  duracao_ideal INTEGER NULL CHECK (duracao_ideal IS NULL OR (typeof(duracao_ideal) = 'integer' AND duracao_ideal >= 1)), -- N0 | Duração ideal (semestres).
  duracao_minima INTEGER NULL CHECK (duracao_minima IS NULL OR (typeof(duracao_minima) = 'integer' AND duracao_minima >= 1)), -- N0 | Duração mínima (semestres).
  duracao_maxima INTEGER NULL CHECK (duracao_maxima IS NULL OR (typeof(duracao_maxima) = 'integer' AND duracao_maxima >= 1)), -- N0 | Duração máxima (semestres).
  ch_aula_obrigatoria INTEGER NULL CHECK (ch_aula_obrigatoria IS NULL OR ch_aula_obrigatoria >= 0), -- N0 | Obrigatórias – aula (h).
  ch_trabalho_obrigatoria INTEGER NULL CHECK (ch_trabalho_obrigatoria IS NULL OR ch_trabalho_obrigatoria >= 0), -- N0 | Obrigatórias – trabalho (h).
  ch_obrigatoria INTEGER NULL CHECK (ch_obrigatoria IS NULL OR ch_obrigatoria >= 0), -- N0 | Obrigatórias – total (h).
  ch_aula_eletiva INTEGER NULL CHECK (ch_aula_eletiva IS NULL OR ch_aula_eletiva >= 0), -- N0 | Eletivas – aula (h).
  ch_trabalho_eletiva INTEGER NULL CHECK (ch_trabalho_eletiva IS NULL OR ch_trabalho_eletiva >= 0), -- N0 | Eletivas – trabalho (h).
  ch_eletiva INTEGER NULL CHECK (ch_eletiva IS NULL OR ch_eletiva >= 0), -- N0 | Eletivas – total (h).
  ch_aula_livre INTEGER NULL CHECK (ch_aula_livre IS NULL OR ch_aula_livre >= 0), -- N0 | Livres – aula (h).
  ch_trabalho_livre INTEGER NULL CHECK (ch_trabalho_livre IS NULL OR ch_trabalho_livre >= 0), -- N0 | Livres – trabalho (h).
  ch_livre INTEGER NULL CHECK (ch_livre IS NULL OR ch_livre >= 0), -- N0 | Livres – total (h).
  ch_disciplinas INTEGER NULL CHECK (ch_disciplinas IS NULL OR ch_disciplinas >= 0), -- N0 | CH em disciplinas (h).
  estagio_horas INTEGER NULL CHECK (estagio_horas IS NULL OR estagio_horas >= 0), -- N0 | Estágio (h).
  aex_apolo_horas INTEGER NULL CHECK (aex_apolo_horas IS NULL OR aex_apolo_horas >= 0), -- N0 | Atividades extensionistas registradas no Apolo (h).
  extensao_optativas_horas INTEGER NULL CHECK (extensao_optativas_horas IS NULL OR extensao_optativas_horas >= 0), -- N0 | Extensão em optativas (h).
  ch_disciplinas_mais_aac INTEGER NULL CHECK (ch_disciplinas_mais_aac IS NULL OR ch_disciplinas_mais_aac >= 0), -- N0 | CH disciplinas + AAC (h).
  extensao_total_horas INTEGER NULL CHECK (extensao_total_horas IS NULL OR extensao_total_horas >= 0), -- N0 | Extensão exigida (h).
  extensao_percentual REAL NULL CHECK (extensao_percentual IS NULL OR extensao_percentual >= 0), -- N0 | Extensão exigida (%).
  total_geral_horas INTEGER NULL CHECK (total_geral_horas IS NULL OR total_geral_horas >= 0), -- N0 | Total geral (h).
  informacoes_especificas TEXT NULL CHECK (informacoes_especificas IS NULL OR length(informacoes_especificas) <= 20000), -- N0 | Texto descritivo da habilitação, do relatório em PDF.
  atualizado_em TEXT NOT NULL CHECK (atualizado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última importação que mexeu no currículo (UTC).
  info_pdf_em TEXT NULL CHECK (info_pdf_em IS NULL OR info_pdf_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando as informações do PDF foram lidas (UTC).
  CHECK (vigente = 0 OR substituido_por_codigo IS NULL),
  CHECK (substituido_por_codigo IS NULL OR substituido_por_codigo <> codigo),
  CHECK ((substituido_por_codigo IS NULL) = (substituido_em IS NULL))
);
CREATE INDEX ec_curriculos_habilitacao ON ec_curriculos (habilitacao_id, vigente); -- Chave estrangeira; currículo vigente de uma habilitação.
CREATE INDEX ec_curriculos_curso ON ec_curriculos (curso_id); -- Chave estrangeira.
CREATE INDEX ec_curriculos_substituido ON ec_curriculos (substituido_por_codigo) WHERE substituido_por_codigo IS NOT NULL; -- Chave estrangeira; cadeia de sucessão (EC-R14).

-- @tabela ec_ofertas
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Disciplina em um currículo: tipo (obrigatória, eletiva, livre) e período ideal naquela habilitação.
-- @classe N0
-- @retencao Permanente (histórico do currículo).
-- @origem Aba "Disciplinas por habilitação" da ESTRUTURA_CURRICULAR e OFERTA_HABILITACAO da base DISCIPLINAS.
-- @consumidores Serviço da oferta efetiva de ec (tipo e semestre ideal principais, EC-R06; semestre de oferecimento, EC-R07; EC-R14), formulários.
-- @alteracao Só pela importação; correção manual fica em ec_ajustes_oferta.
-- @exclusao Pela importação, quando o Júpiter tira a disciplina do currículo (registrada em ec_alteracoes_importacao).
CREATE TABLE ec_ofertas (
  curriculo_codigo TEXT NOT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina.
  tipo TEXT NOT NULL CHECK (tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Obrigatória, Optativa eletiva ou Optativa livre nesta habilitação.
  periodo_ideal INTEGER NULL CHECK (periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)), -- N0 | Semestre do curso em que deve ser cursada.
  semestre_oferecimento INTEGER GENERATED ALWAYS AS (CASE WHEN periodo_ideal IS NULL THEN NULL WHEN periodo_ideal % 2 = 1 THEN 1 ELSE 2 END) VIRTUAL, -- N0 | Pelo período ideal: ímpar = 1º semestre, par = 2º (EC-R07).
  PRIMARY KEY (curriculo_codigo, disciplina_id)
);
CREATE INDEX ec_ofertas_disciplina ON ec_ofertas (disciplina_id); -- Chave estrangeira; currículos em que a disciplina aparece.

-- @tabela ec_requisitos
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Requisitos de cada disciplina em cada currículo. Requisitos com o mesmo grupo são alternativos ("ou"); grupos diferentes valem todos ("e") (EC-R11).
-- @classe N0
-- @retencao Permanente.
-- @origem Aba Requisitos da ESTRUTURA_CURRICULAR.
-- @consumidores Fichas de disciplina, formulários futuros.
-- @alteracao Só pela importação.
-- @exclusao Pela importação.
CREATE TABLE ec_requisitos (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  curriculo_codigo TEXT NOT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina que tem o requisito.
  requisito_codigo TEXT NOT NULL CHECK (length(requisito_codigo) BETWEEN 3 AND 12 AND requisito_codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código do requisito como veio do Júpiter.
  requisito_disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina requisito, quando está na base ("Requisito na estrutura?" = Sim).
  tipo_requisito TEXT NOT NULL CHECK (length(tipo_requisito) BETWEEN 3 AND 60), -- N0 | Como o Júpiter chama o vínculo (ex.: Requisito, Requisito fraco).
  versao_requisito INTEGER NULL CHECK (versao_requisito IS NULL OR versao_requisito >= 0), -- N0 | Versão do requisito.
  grupo INTEGER NULL CHECK (grupo IS NULL OR (typeof(grupo) = 'integer' AND grupo >= 0)), -- N0 | Grupo de alternativas; NULL = o arquivo não informou.
  relacao TEXT NOT NULL CHECK (relacao IN ('UNICO', 'OU', 'E', 'NAO_INFORMADO')), -- N0 | Único; "ou"; "e"; não informado (só CSV importado).
  FOREIGN KEY (curriculo_codigo, disciplina_id) REFERENCES ec_ofertas (curriculo_codigo, disciplina_id)
);
CREATE INDEX ec_requisitos_oferta ON ec_requisitos (curriculo_codigo, disciplina_id); -- Chave estrangeira; requisitos de uma oferta.
CREATE INDEX ec_requisitos_disciplina ON ec_requisitos (disciplina_id); -- Chave estrangeira.
CREATE INDEX ec_requisitos_requisito ON ec_requisitos (requisito_disciplina_id) WHERE requisito_disciplina_id IS NOT NULL; -- Chave estrangeira; de quem esta disciplina é requisito.

-- Curso de Psicologia (47012) e as três habilitações em uso, como
-- referência dos currículos da planilha (código do currículo = curso 5 +
-- habilitação 4 + cadastro 3, EC-R12). Só entram se ainda não houver o
-- mesmo código do Júpiter; a precedência (EC-R06) não toma uma ordem já
-- usada.
INSERT INTO ins_cursos (id, codigo_jupiter, nome, criado_em)
SELECT '7a0c1e47-0120-4c5a-9e31-470120000000', '47012', 'Psicologia', '2026-12-01T00:00:00.000Z'
WHERE NOT EXISTS (SELECT 1 FROM ins_cursos WHERE codigo_jupiter = '47012');
INSERT INTO ins_habilitacoes (id, curso_id, codigo_jupiter, nome, nome_curto, ordem_principal, criada_em)
SELECT h.id, c.id, h.codigo, h.nome, h.curto,
  CASE WHEN EXISTS (SELECT 1 FROM ins_habilitacoes AS o WHERE o.curso_id = c.id AND o.ordem_principal = h.ordem) THEN NULL ELSE h.ordem END,
  '2026-12-01T00:00:00.000Z'
FROM (SELECT '7a0c1e47-0120-4c5a-9e31-470120000001' AS id, '0000' AS codigo, 'Formação de Psicólogo(a)' AS nome, 'Psicólogo' AS curto, 1 AS ordem
  UNION ALL SELECT '7a0c1e47-0120-4c5a-9e31-470120000101', '0100', 'Bacharelado em Psicologia', 'Bacharelado', 2
  UNION ALL SELECT '7a0c1e47-0120-4c5a-9e31-470120000201', '0200', 'Licenciatura em Psicologia', 'Licenciatura', 3) AS h
JOIN ins_cursos AS c ON c.codigo_jupiter = '47012'
WHERE NOT EXISTS (SELECT 1 FROM ins_habilitacoes AS e WHERE e.curso_id = c.id AND e.codigo_jupiter = h.codigo);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0055_ec_disciplinas_completas.sql', 'ec', 'CRIACAO', 0, 'Acrescenta ao catálogo as cargas (estágio, práticas, extensão, ATPA), grade, modalidade, observações e ativação no Júpiter, e cria currículos, oferta por habilitação e requisitos, com o curso de Psicologia e as três habilitações como referência; não importa disciplinas.', 'ADR-B007', 'EC-R04, EC-R06, EC-R07, EC-R11, EC-R12, EC-R13, EC-R20, EC-R23', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6ddcbcf9d7913b16b3c86a08104d24a96506b53f8e3d3493272192056f4ff130');
