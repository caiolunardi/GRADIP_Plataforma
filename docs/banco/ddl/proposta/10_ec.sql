-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo ec (Estrutura curricular) · camada DOMINIO, dona de registro
-- compartilhado (disciplinas)
-- Estado: PROPOSTO. Futura migration: 0010_ec_estrutura_curricular.sql
-- Junta a base única DISCIPLINAS (Estrutura 1.12.0) e as abas da
-- planilha ESTRUTURA_CURRICULAR. Dado do Júpiter e ajuste manual ficam
-- em camadas separadas (EC-R09): a importação regrava só a camada do
-- Júpiter; o ajuste fica em ec_ajustes_disciplina; a visão
-- ec_vw_disciplinas_efetivas junta as duas.
-- =====================================================================

-- @tabela ec_disciplinas
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Registro único de disciplinas (do IP, do IP para outros cursos, de outras unidades para o IP e externas). Todo módulo que cita disciplina guarda disciplina_id, não o código (EC-R01).
-- @classe N0 (observacao_interna é N1)
-- @retencao Permanente; disciplina nunca é apagada (Excluída e Substituída são situações).
-- @origem Aba DISCIPLINAS da planilha DISCIPLINAS (Estrutura 1.12.0, decisões de 15/10/2026), que consolida as abas Disciplinas e "Disciplinas para outros cursos" da ESTRUTURA_CURRICULAR. O id "disc_" + UUID é preservado.
-- @consumidores exc_itens, trp_itens, rc_disciplinas_regra, gh_linhas, ec_ofertas, ec_requisitos, formulários (busca por código).
-- @alteracao Importação do Júpiter (EC.IMPORTACAO.APLICAR) para os campos do Júpiter; EC.DISCIPLINA.SALVAR (ficha e cadastro manual), EC.DISCIPLINAS.MARCAR (exclusão, restauração e marca da grade, em lote) e EC.LISTA_UNIDADE.INCLUIR para os campos próprios da base; troca de código por EC.DISCIPLINA.TROCAR_CODIGO (EC-R03).
-- @exclusao Nunca.
CREATE TABLE ec_disciplinas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 41 AND id GLOB 'disc_*' AND substr(id, 6) NOT GLOB '*[^0-9a-f-]*'), -- N0 | "disc_" + UUID, gerado uma vez, nunca muda nem é reaproveitado (EC-R01).
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código em uso no Júpiter (ex.: PSA0101). Único entre as não substituídas (EC-R02).
  versao_jupiter INTEGER NULL CHECK (versao_jupiter IS NULL OR (typeof(versao_jupiter) = 'integer' AND versao_jupiter >= 0)), -- N0 | Versão da disciplina no Júpiter (número entre parênteses no PDF).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 300), -- N0 | Nome no Júpiter.
  universo TEXT NOT NULL CHECK (universo IN ('IP', 'IP_PARA_OUTRAS', 'OUTRA_PARA_IP', 'EXTERNA')), -- N0 | Relação da disciplina com o IP (DICIONARIO da base).
  uso_grade INTEGER GENERATED ALWAYS AS (CASE WHEN universo = 'EXTERNA' THEN 0 ELSE 1 END) VIRTUAL, -- N0 | Calculado pelo universo: só EXTERNA fica fora da grade horária (EC-R04).
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Unidade da USP que oferece a disciplina (unidade_sigla do legado); NULL = não informada.
  departamento_tipo TEXT NULL CHECK (departamento_tipo IS NULL OR departamento_tipo IN ('DEPARTAMENTO', 'INTERDEPARTAMENTAL', 'OUTRA_UNIDADE')), -- N0 | Coluna departamento do legado: PSA/PSC/PSE/PST (DEPARTAMENTO), Interdepartamental ou Outra unidade.
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento, quando departamento_tipo = DEPARTAMENTO.
  prefixo TEXT NULL CHECK (prefixo IS NULL OR length(prefixo) BETWEEN 1 AND 10), -- N0 | Prefixo do código, como veio do Júpiter.
  creditos_aula INTEGER NULL CHECK (creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)), -- N0 | Créditos-aula; NULL = não informado (zero não é vazio, EC-R13).
  creditos_trabalho INTEGER NULL CHECK (creditos_trabalho IS NULL OR (typeof(creditos_trabalho) = 'integer' AND creditos_trabalho >= 0)), -- N0 | Créditos-trabalho.
  creditos_total INTEGER NULL CHECK (creditos_total IS NULL OR (typeof(creditos_total) = 'integer' AND creditos_total >= 0)), -- N0 | Total de créditos, como veio do Júpiter.
  ch_total INTEGER NULL CHECK (ch_total IS NULL OR (typeof(ch_total) = 'integer' AND ch_total >= 0)), -- N0 | Horas no semestre (15 h por crédito-aula + 30 h por crédito-trabalho, EC-R05), como veio ou calculado na inclusão.
  ce_estagio INTEGER NULL CHECK (ce_estagio IS NULL OR (typeof(ce_estagio) = 'integer' AND ce_estagio >= 0)), -- N0 | Carga de estágio (horas presumidas, L-14).
  cp_praticas INTEGER NULL CHECK (cp_praticas IS NULL OR (typeof(cp_praticas) = 'integer' AND cp_praticas >= 0)), -- N0 | Carga de práticas (horas presumidas, L-14).
  ext_extensao INTEGER NULL CHECK (ext_extensao IS NULL OR (typeof(ext_extensao) = 'integer' AND ext_extensao >= 0)), -- N0 | Carga de extensão (horas presumidas, L-14).
  atpa INTEGER NULL CHECK (atpa IS NULL OR (typeof(atpa) = 'integer' AND atpa >= 0)), -- N0 | ATPA (horas presumidas, L-14).
  semestre_oferecimento TEXT NULL CHECK (semestre_oferecimento IS NULL OR semestre_oferecimento IN ('PRIMEIRO', 'SEGUNDO', 'AMBOS')), -- N0 | Só na disciplina do IP para outros cursos, que não tem oferta: semestre do ano informado no cadastro ("disciplina de semestre"). Na disciplina da estrutura, o semestre sai da oferta efetiva pelo período ideal, ou do ajuste da ficha (EC-R07, EC-R14).
  na_estrutura_atual INTEGER NOT NULL DEFAULT 0 CHECK (na_estrutura_atual IN (0, 1)), -- N0 | 1 = veio na última importação do Júpiter.
  selecionada_para_grade INTEGER NOT NULL DEFAULT 0 CHECK (selecionada_para_grade IN (0, 1)), -- N0 | "Adicionada à grade horária" (antes "Selecionada para a grade"). Só entra com semestre de oferecimento em vigor; excluir tira a marca (EC-R17).
  unidade_atendida_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Só IP_PARA_OUTRAS: unidade para a qual é ministrada.
  curso_atendido TEXT NULL CHECK (curso_atendido IS NULL OR length(curso_atendido) <= 200), -- N0 | Só IP_PARA_OUTRAS: curso da outra unidade (texto; cursos de outras unidades não são cadastrados).
  modalidade TEXT NULL CHECK (modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')), -- N0 | Teórica ou Prática (coluna Modalidade da grade); NULL = não informada.
  observacao_grade TEXT NULL CHECK (observacao_grade IS NULL OR length(observacao_grade) <= 2000), -- N0 | Vai para a grade das secretarias junto do nome.
  observacao_interna TEXT NULL CHECK (observacao_interna IS NULL OR length(observacao_interna) <= 2000), -- N1 | Só para a equipe; nunca vai a secretarias nem alunos (EC-R08).
  situacao TEXT NOT NULL CHECK (situacao IN ('ATIVA', 'FORA_DA_ESTRUTURA_ATUAL', 'EXCLUIDA', 'SUBSTITUIDA')), -- N0 | Situação na base (DICIONARIO do legado). EXCLUIDA não apaga nada: tira a disciplina da grade em preparação e da consulta dos leitores (EC-R17).
  substituida_por_id TEXT NULL REFERENCES ec_disciplinas (id) CHECK (substituida_por_id IS NULL OR substituida_por_id <> id), -- N0 | Disciplina que substituiu esta (troca de código tratada como disciplina nova).
  ativacao_jupiter TEXT NULL CHECK (ativacao_jupiter IS NULL OR length(ativacao_jupiter) <= 20), -- N0 | Ativação no Júpiter, no formato de origem (L-18).
  desativacao_jupiter TEXT NULL CHECK (desativacao_jupiter IS NULL OR length(desativacao_jupiter) <= 20), -- N0 | Desativação no Júpiter, no formato de origem (L-18).
  link_jupiter TEXT NULL CHECK (link_jupiter IS NULL OR (link_jupiter GLOB 'https://*' AND length(link_jupiter) <= 500)), -- N0 | Página pública da disciplina no Júpiter.
  origem_registro TEXT NULL CHECK (origem_registro IS NULL OR length(origem_registro) <= 120), -- N0 | De onde a disciplina veio (ex.: Lista de disciplinas por unidade (Júpiter), Cadastro manual); domínio a levantar (L-13).
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Criação (UTC).
  criada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem criou; NULL na importação automática e na migração.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última alteração (UTC).
  atualizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem alterou por último.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | A "revisao" do legado: quem vai gravar confere se ainda é a que leu. A ficha grava junto os ajustes e a oferta ajustada, e a importação também sobe a versão.
  CHECK ((situacao = 'SUBSTITUIDA') = (substituida_por_id IS NOT NULL)),
  CHECK (departamento_tipo = 'DEPARTAMENTO' OR departamento_id IS NULL),
  CHECK (universo = 'IP_PARA_OUTRAS' OR (unidade_atendida_id IS NULL AND curso_atendido IS NULL)),
  CHECK (universo = 'IP_PARA_OUTRAS' OR semestre_oferecimento IS NULL)
);
CREATE UNIQUE INDEX ec_disciplinas_codigo ON ec_disciplinas (codigo) WHERE situacao <> 'SUBSTITUIDA'; -- Código único entre as não substituídas (EC-R02).
CREATE INDEX ec_disciplinas_codigo_todos ON ec_disciplinas (codigo); -- Busca pelo código, inclusive de substituídas.
CREATE INDEX ec_disciplinas_substituida ON ec_disciplinas (substituida_por_id) WHERE substituida_por_id IS NOT NULL; -- Chave estrangeira; cadeia de substituições.
CREATE INDEX ec_disciplinas_departamento ON ec_disciplinas (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira; disciplinas de um departamento (grade).
CREATE INDEX ec_disciplinas_unidade ON ec_disciplinas (unidade_id) WHERE unidade_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_disciplinas_unidade_atendida ON ec_disciplinas (unidade_atendida_id) WHERE unidade_atendida_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_disciplinas_criada_por ON ec_disciplinas (criada_por_pessoa_id) WHERE criada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_disciplinas_atualizada_por ON ec_disciplinas (atualizada_por_pessoa_id) WHERE atualizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela ec_codigos_anteriores
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Códigos que a mesma disciplina já teve. Permite que os formulários aceitem o código antigo e o transformem no atual (EXC-R04).
-- @classe N0
-- @retencao Permanente.
-- @origem Coluna codigos_anteriores de DISCIPLINAS (lista separada por vírgula, normalizada em linhas).
-- @consumidores Formulários (troca de código antigo pelo atual).
-- @alteracao EC.DISCIPLINA.TROCAR_CODIGO, quando a troca é "mesma disciplina".
-- @exclusao Nunca.
CREATE TABLE ec_codigos_anteriores (
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código antigo.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando passou a ser antigo (na migração, o instante da migração).
  PRIMARY KEY (disciplina_id, codigo)
);
CREATE INDEX ec_codigos_anteriores_codigo ON ec_codigos_anteriores (codigo); -- Busca do código antigo; não é único (o mesmo código em duas disciplinas não é resolvido sozinho).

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

-- @tabela ec_ajustes_oferta
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Oferta ajustada pela equipe: os vínculos currículo, tipo e período que valem no lugar da oferta do Júpiter inteira, quando ec_ajustes_disciplina.oferta_ajustada = 1 (EC-R14). A lista guardada não é reescrita pela importação: o vínculo de currículo substituído é associado ao sucessor na leitura, pelo serviço da oferta efetiva.
-- @classe N0
-- @retencao Permanente.
-- @origem Coluna oferta_ajustada de OFERTA_HABILITACAO (base DISCIPLINAS) e coluna "Oferta ajustada" da aba "Ajustes manuais" (lista de vínculos currículo · tipo · período, no formato interno do legado), uma linha por vínculo.
-- @consumidores Serviço da oferta efetiva de ec (ficha, filtros, semestre de oferecimento, lista para a grade, envio da grade).
-- @alteracao EC.DISCIPLINA.SALVAR, auditada, que grava a lista inteira junto com a marca oferta_ajustada, no mesmo batch.
-- @exclusao Por EC.DISCIPLINA.SALVAR, quando a lista muda ou volta à oferta do Júpiter; o antes fica na auditoria.
CREATE TABLE ec_ajustes_oferta (
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina.
  curriculo_codigo TEXT NOT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo do vínculo, como foi gravado; pode já ter sido substituído (EC-R14). Não depende de o Júpiter listar a disciplina nesse currículo.
  tipo TEXT NOT NULL CHECK (tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Tipo nesta habilitação.
  periodo_ideal INTEGER NULL CHECK (periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)), -- N0 | Semestre do curso; NULL = sem período.
  alterado_em TEXT NOT NULL CHECK (alterado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  alterado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem gravou; NULL na migração.
  PRIMARY KEY (disciplina_id, curriculo_codigo)
);
CREATE INDEX ec_ajustes_oferta_curriculo ON ec_ajustes_oferta (curriculo_codigo); -- Chave estrangeira; vínculos de um currículo.
CREATE INDEX ec_ajustes_oferta_autor ON ec_ajustes_oferta (alterado_por_pessoa_id) WHERE alterado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela ec_ajustes_disciplina
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Correções da equipe sobre os campos do Júpiter de uma disciplina (campo NULL = vale o do Júpiter, EC-R09), o semestre de oferecimento escolhido na ficha e a marca de oferta ajustada (EC-R14).
-- @classe N0
-- @retencao Permanente.
-- @origem Aba "Ajustes manuais" da ESTRUTURA_CURRICULAR, pela base DISCIPLINAS (nome, departamento, créditos, cargas, versão, semestre de oferecimento, oferta ajustada). O código ajustado vira o código da disciplina, como na migração 1.12.0 (EC-R03); "Excluída" e "Adicionada à grade horária" viram situacao e selecionada_para_grade de ec_disciplinas.
-- @consumidores ec_vw_disciplinas_efetivas, serviço da oferta efetiva, formulários.
-- @alteracao EC.DISCIPLINA.SALVAR, auditada.
-- @exclusao Por EC.DISCIPLINA.SALVAR, quando não resta ajuste (voltar aos valores do Júpiter); o antes fica na auditoria.
CREATE TABLE ec_ajustes_disciplina (
  disciplina_id TEXT NOT NULL PRIMARY KEY REFERENCES ec_disciplinas (id), -- N0 | Disciplina ajustada.
  nome TEXT NULL CHECK (nome IS NULL OR length(nome) BETWEEN 2 AND 300), -- N0 | Nome ajustado.
  departamento_tipo TEXT NULL CHECK (departamento_tipo IS NULL OR departamento_tipo IN ('DEPARTAMENTO', 'INTERDEPARTAMENTAL', 'OUTRA_UNIDADE')), -- N0 | Departamento ajustado (tipo).
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento ajustado.
  creditos_aula INTEGER NULL CHECK (creditos_aula IS NULL OR creditos_aula >= 0), -- N0 | Créditos-aula ajustados.
  creditos_trabalho INTEGER NULL CHECK (creditos_trabalho IS NULL OR creditos_trabalho >= 0), -- N0 | Créditos-trabalho ajustados.
  ch_total INTEGER NULL CHECK (ch_total IS NULL OR ch_total >= 0), -- N0 | CH total ajustada (h).
  ce_estagio INTEGER NULL CHECK (ce_estagio IS NULL OR ce_estagio >= 0), -- N0 | Estágio ajustado.
  cp_praticas INTEGER NULL CHECK (cp_praticas IS NULL OR cp_praticas >= 0), -- N0 | Práticas ajustadas.
  ext_extensao INTEGER NULL CHECK (ext_extensao IS NULL OR ext_extensao >= 0), -- N0 | Extensão ajustada.
  atpa INTEGER NULL CHECK (atpa IS NULL OR atpa >= 0), -- N0 | ATPA ajustada.
  versao_jupiter INTEGER NULL CHECK (versao_jupiter IS NULL OR versao_jupiter >= 0), -- N0 | Versão ajustada.
  semestre_oferecimento TEXT NULL CHECK (semestre_oferecimento IS NULL OR semestre_oferecimento IN ('PRIMEIRO', 'SEGUNDO', 'AMBOS')), -- N0 | Semestre escolhido na ficha; prevalece sobre o calculado pela oferta (EC-R07).
  oferta_ajustada INTEGER NOT NULL DEFAULT 0 CHECK (oferta_ajustada IN (0, 1)), -- N0 | 1 = vale a lista de ec_ajustes_oferta no lugar da oferta do Júpiter inteira; lista vazia = retirada intencional de todas as habilitações (EC-R14).
  alterado_em TEXT NOT NULL CHECK (alterado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  alterado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem ajustou; NULL na migração.
  CHECK (departamento_tipo = 'DEPARTAMENTO' OR departamento_id IS NULL)
);
CREATE INDEX ec_ajustes_disciplina_departamento ON ec_ajustes_disciplina (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_ajustes_disciplina_autor ON ec_ajustes_disciplina (alterado_por_pessoa_id) WHERE alterado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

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

-- @tabela ec_importacoes
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Cada importação aplicada de arquivo do Júpiter (CSV ou PDF), com o resumo e a assinatura da prévia confirmada (EC-R10). O arquivo é lido no navegador de quem importa e nunca chega ao servidor: o Worker recebe só os dados extraídos.
-- @classe N1
-- @retencao Permanente.
-- @origem Aba Importações da ESTRUTURA_CURRICULAR (id, data e hora, quem importou, arquivo, formato, leitura, modo, currículos, contagens, resumo).
-- @consumidores Histórico da estrutura, auditoria.
-- @alteracao Só inserção, no batch da aplicação (EC.IMPORTACAO.APLICAR), junto com os dados.
-- @exclusao Nunca.
CREATE TABLE ec_importacoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) BETWEEN 8 AND 64), -- N0 | Identificador (UUID na plataforma; o do legado é preservado na migração).
  realizada_em TEXT NOT NULL CHECK (realizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  realizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem importou; NULL só na migração se o e-mail do legado não for de nenhuma pessoa.
  arquivo_nome TEXT NOT NULL CHECK (length(arquivo_nome) BETWEEN 1 AND 255), -- N0 | Nome do arquivo lido.
  formato TEXT NOT NULL CHECK (formato IN ('CSV', 'PDF')), -- N0 | Formato.
  leitura TEXT NULL CHECK (leitura IS NULL OR length(leitura) <= 60), -- N0 | Como o arquivo foi lido (coluna Leitura do legado).
  modo TEXT NOT NULL CHECK (modo IN ('COMPLETA', 'COMPLEMENTO')), -- N0 | Completa: o arquivo definiu a estrutura; Complemento: o PDF só acrescentou o que o CSV não tem.
  previa_assinatura TEXT NOT NULL CHECK (length(previa_assinatura) = 64 AND previa_assinatura NOT GLOB '*[^0-9a-f]*'), -- N0 | SHA-256 da prévia confirmada; aplicar exige a mesma prévia.
  valores_revisados INTEGER NOT NULL DEFAULT 0 CHECK (valores_revisados >= 0), -- N0 | Valores que só o PDF traz, lidos por OCR, que quem importou confirmou ter conferido (EC-R15); 0 em CSV e em PDF com texto.
  disciplinas INTEGER NOT NULL DEFAULT 0 CHECK (disciplinas >= 0), -- N0 | Contagens do resumo.
  novas INTEGER NOT NULL DEFAULT 0 CHECK (novas >= 0), -- N0 | Disciplinas novas.
  alteradas INTEGER NOT NULL DEFAULT 0 CHECK (alteradas >= 0), -- N0 | Alteradas.
  sairam INTEGER NOT NULL DEFAULT 0 CHECK (sairam >= 0), -- N0 | Saíram da estrutura.
  voltaram INTEGER NOT NULL DEFAULT 0 CHECK (voltaram >= 0), -- N0 | Voltaram.
  ofertas_alteradas INTEGER NOT NULL DEFAULT 0 CHECK (ofertas_alteradas >= 0), -- N0 | Ofertas alteradas.
  requisitos INTEGER NOT NULL DEFAULT 0 CHECK (requisitos >= 0), -- N0 | Requisitos lidos.
  avisos INTEGER NOT NULL DEFAULT 0 CHECK (avisos >= 0), -- N0 | Avisos da leitura.
  resumo TEXT NULL CHECK (resumo IS NULL OR length(resumo) <= 4000) -- N0 | Resumo legível.
);
CREATE INDEX ec_importacoes_autor ON ec_importacoes (realizada_por_pessoa_id) WHERE realizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE UNIQUE INDEX ec_importacoes_assinatura ON ec_importacoes (previa_assinatura); -- A mesma prévia não é aplicada duas vezes (EC-R10); a assinatura cobre o estado da base comparado, então reimportar o mesmo arquivo dá outra.

-- @tabela ec_importacao_curriculos
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Currículos cobertos por uma importação (a coluna Currículos do legado, normalizada).
-- @classe N0
-- @retencao Permanente.
-- @origem Aba Importações, coluna Currículos.
-- @consumidores Histórico da estrutura.
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE ec_importacao_curriculos (
  importacao_id TEXT NOT NULL REFERENCES ec_importacoes (id), -- N0 | Importação.
  curriculo_codigo TEXT NOT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo.
  PRIMARY KEY (importacao_id, curriculo_codigo)
);
CREATE INDEX ec_importacao_curriculos_curriculo ON ec_importacao_curriculos (curriculo_codigo); -- Chave estrangeira.

-- @tabela ec_alteracoes_importacao
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade O que cada importação mudou, campo a campo.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba Alterações da ESTRUTURA_CURRICULAR (importação, data e hora, código, nome, o que mudou, habilitação, campo, antes, depois).
-- @consumidores Histórico da estrutura, conferência.
-- @alteracao Só inserção, na aplicação da importação.
-- @exclusao Nunca.
CREATE TABLE ec_alteracoes_importacao (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  importacao_id TEXT NOT NULL REFERENCES ec_importacoes (id), -- N0 | Importação.
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina afetada (NULL em mudança só de currículo).
  curriculo_codigo TEXT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo afetado, quando a mudança é de oferta.
  tipo TEXT NOT NULL CHECK (length(tipo) BETWEEN 3 AND 60), -- N0 | O que mudou (nova, alterada, saiu, voltou, oferta alterada).
  campo TEXT NULL CHECK (campo IS NULL OR length(campo) <= 60), -- N0 | Campo alterado.
  antes TEXT NULL CHECK (antes IS NULL OR length(antes) <= 2000), -- N0 | Valor anterior.
  depois TEXT NULL CHECK (depois IS NULL OR length(depois) <= 2000) -- N0 | Valor novo.
);
CREATE INDEX ec_alteracoes_importacao_importacao ON ec_alteracoes_importacao (importacao_id); -- Chave estrangeira.
CREATE INDEX ec_alteracoes_importacao_disciplina ON ec_alteracoes_importacao (disciplina_id) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; histórico de uma disciplina.
CREATE INDEX ec_alteracoes_importacao_curriculo ON ec_alteracoes_importacao (curriculo_codigo) WHERE curriculo_codigo IS NOT NULL; -- Chave estrangeira.

-- Campos de cada disciplina como a equipe os vê: Júpiter + ajustes (EC-R09).
-- A oferta, o tipo e o semestre ideal principais (EC-R06) e o semestre de
-- oferecimento (EC-R07) não estão aqui: dependem da oferta efetiva, que
-- segue a cadeia de sucessão dos currículos e marca vínculos a revisar
-- (EC-R14). Ela é calculada pelo serviço de ec, coberto por teste, como no
-- legado (calculada a cada leitura, sem reescrever a lista guardada).
-- Visões: suporte no D1 a confirmar no pacote P1.
CREATE VIEW ec_vw_disciplinas_efetivas AS
SELECT
  d.id, d.codigo, d.universo, d.uso_grade, d.situacao, d.selecionada_para_grade,
  coalesce(a.nome, d.nome) AS nome,
  coalesce(a.departamento_tipo, d.departamento_tipo) AS departamento_tipo,
  CASE WHEN a.departamento_tipo IS NOT NULL THEN a.departamento_id ELSE d.departamento_id END AS departamento_id,
  coalesce(a.creditos_aula, d.creditos_aula) AS creditos_aula,
  coalesce(a.creditos_trabalho, d.creditos_trabalho) AS creditos_trabalho,
  coalesce(a.ch_total, d.ch_total) AS ch_total,
  coalesce(a.ce_estagio, d.ce_estagio) AS ce_estagio,
  coalesce(a.cp_praticas, d.cp_praticas) AS cp_praticas,
  coalesce(a.ext_extensao, d.ext_extensao) AS ext_extensao,
  coalesce(a.atpa, d.atpa) AS atpa,
  coalesce(a.versao_jupiter, d.versao_jupiter) AS versao_jupiter,
  coalesce(a.oferta_ajustada, 0) AS oferta_ajustada,
  d.modalidade, d.observacao_grade
FROM ec_disciplinas AS d
LEFT JOIN ec_ajustes_disciplina AS a ON a.disciplina_id = d.id;

-- @seed operações e perfis do módulo ec.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('ec', 'LEITOR', 'Leitor da estrutura curricular', 'Consulta disciplinas, currículos, ofertas, requisitos e importações.', 1),
  ('ec', 'ADMINISTRADOR', 'Administrador da estrutura curricular', 'Importa do Júpiter, ajusta disciplinas e ofertas e seleciona disciplinas para a grade (aba ESTRUTURA_CURRICULAR de PERMISSOES_DE_ACESSO no legado).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('EC.DISCIPLINAS.CONSULTAR', 'ec', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista e abre disciplinas com a oferta efetiva, requisitos, currículos e importações (com observação interna); o leitor não vê as excluídas (EC-R17).', '0.1.0', 1),
  ('EC.CATALOGO.CONSULTAR', 'ec', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Catálogo reduzido para os formulários dos alunos: código, nome e créditos-aula (sem observação interna).', '0.1.0', 1),
  ('EC.IMPORTACAO.PREVIA', 'ec', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Revalida os dados extraídos no navegador do arquivo do Júpiter, compara com a base e devolve a prévia assinada, com a lista dos valores lidos por OCR a conferir; não grava (EC-R10, EC-R15).', '0.1.0', 1),
  ('EC.IMPORTACAO.APLICAR', 'ec', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Aplica a prévia confirmada num único batch, gravando só o que mudou; recusa se a assinatura recalculada mudou (PREVIA_DESATUALIZADA) ou se a conferência dos valores lidos por OCR não foi confirmada (EC-R10, EC-R15).', '0.1.0', 1),
  ('EC.LISTA_UNIDADE.PREVIA', 'ec', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Revalida a Lista de disciplinas por unidade do Júpiter (CSV decodificado no navegador) e devolve a prévia assinada: disciplinas ainda não cadastradas e linhas ignoradas com o motivo; não grava (EC-R16).', '0.1.0', 1),
  ('EC.LISTA_UNIDADE.INCLUIR', 'ec', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Inclui num batch as disciplinas escolhidas da prévia confirmada, como do IP para outros cursos e fora da grade; PREVIA_DESATUALIZADA se a base mudou (EC-R16).', '0.1.0', 1),
  ('EC.DISCIPLINA.SALVAR', 'ec', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Grava numa operação o que a ficha mudou: campos próprios, ajuste sobre os campos do Júpiter, oferta ajustada e marca da grade; voltar ao Júpiter é gravar o ajuste vazio (EC-R09, EC-R14). Também cria disciplina fora da estrutura.', '0.1.0', 1),
  ('EC.DISCIPLINA.TROCAR_CODIGO', 'ec', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Troca de código como mesma disciplina (código antigo guardado) ou como disciplina nova (antiga Substituída).', '0.1.0', 1),
  ('EC.DISCIPLINAS.MARCAR', 'ec', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Ação em lote sobre as disciplinas escolhidas: excluir, restaurar, adicionar à grade ou remover da grade, num batch, item por item conferido (EC-R17).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ec', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'ec' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ec', 'LEITOR', codigo FROM ace_operacoes WHERE codigo = 'EC.DISCIPLINAS.CONSULTAR'; -- As prévias são de quem importa, como no legado.
