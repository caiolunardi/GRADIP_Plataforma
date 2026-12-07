-- =====================================================================
-- MIGRATION 0064_ec_estrutura_curricular.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/64_ec.sql (sha256 a3577d82ddcb2cca3e8976b71d2e5794f3409b22ebafbaeeb74bba189960cbf1).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

ALTER TABLE ec_disciplinas ADD COLUMN unidade_atendida_texto TEXT NULL CHECK(unidade_atendida_texto IS NULL OR length(unidade_atendida_texto)<=120); -- N0 | Unidade atendida como declarada no cadastro para outros cursos; não inventa vínculo institucional.
ALTER TABLE ec_disciplinas ADD COLUMN dados_jupiter INTEGER NOT NULL DEFAULT 0 CHECK(dados_jupiter IN(0,1)); -- N0 | Origem oficial separada dos ajustes; cadastro manual permanece independente.
UPDATE ec_disciplinas SET dados_jupiter=1 WHERE EXISTS(SELECT 1 FROM ec_ofertas o WHERE o.disciplina_id=ec_disciplinas.id);
ALTER TABLE ec_disciplinas ADD COLUMN uso_grade INTEGER GENERATED ALWAYS AS (CASE WHEN universo = 'EXTERNA' THEN 0 ELSE 1 END) VIRTUAL; -- N0 | Calculado pelo universo: só EXTERNA fica fora da grade horária (EC-R04).
ALTER TABLE ec_disciplinas ADD COLUMN unidade_id TEXT NULL REFERENCES ins_unidades (id); -- N0 | Unidade da USP que oferece a disciplina (unidade_sigla do legado); NULL = não informada.
ALTER TABLE ec_disciplinas ADD COLUMN departamento_id TEXT NULL REFERENCES ins_unidades (id) CHECK (departamento_id IS NULL OR departamento_tipo = 'DEPARTAMENTO'); -- N0 | Departamento, quando departamento_tipo = DEPARTAMENTO.
CREATE INDEX ec_disciplinas_departamento ON ec_disciplinas (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira; disciplinas de um departamento (grade).
CREATE INDEX ec_disciplinas_unidade ON ec_disciplinas (unidade_id) WHERE unidade_id IS NOT NULL; -- Chave estrangeira.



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
  departamento TEXT NULL CHECK(departamento IS NULL OR length(departamento)<=300), -- N0 | Departamento ajustado, sem sobrescrever a origem.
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
ALTER TABLE ec_importacoes ADD COLUMN detalhes_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(detalhes_json)); -- N0 | Indicador de livro fragmentado em ec_importacao_partes; leitura de registros antigos mantém o JSON legado.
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
-- @tabela ec_estado
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Revisão da origem e configuração da preparação, com versões separadas.
-- @classe N0
-- @retencao Permanente.
-- @origem Operações EC do portal.
-- @consumidores Estrutura Curricular, catálogo e preparação da grade.
-- @alteracao Módulo ec, com autorização e marca do batch.
-- @exclusao Nunca.
CREATE TABLE ec_estado (
  id INTEGER PRIMARY KEY CHECK(id=1), -- N0 | Registro único.
  revisao INTEGER NOT NULL DEFAULT 1 CHECK(revisao>=1), -- N0 | Incrementada por mudanças oficiais.
  config_versao INTEGER NOT NULL DEFAULT 1 CHECK(config_versao>=1), -- N0 | Controle da configuração.
  periodo_grade TEXT NULL REFERENCES ins_periodos_letivos(id) -- N0 | Referência acadêmica da preparação.
);
CREATE INDEX ec_estado_periodo ON ec_estado (periodo_grade) WHERE periodo_grade IS NOT NULL; -- Chave estrangeira da referência.
INSERT INTO ec_estado(id) VALUES(1);
-- @tabela ec_revisao_paginas
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Registro da entrega das páginas de valores PDF a quem confirma a importação.
-- @classe N1
-- @retencao Permanente.
-- @origem Operações EC do portal.
-- @consumidores Estrutura Curricular, catálogo e preparação da grade.
-- @alteracao Módulo ec, com autorização e marca do batch.
-- @exclusao Recibos vencidos são removidos pela próxima revisão.
CREATE TABLE ec_revisao_paginas (
  identidade_id TEXT NOT NULL REFERENCES ace_identidades(id), -- N1 | Conta que recebeu a página.
  assinatura TEXT NOT NULL CHECK(length(assinatura)=64), -- N1 | Prévia e pacote revisados.
  pagina INTEGER NOT NULL CHECK(pagina BETWEEN 0 AND 69), -- N0 | Página de cem valores.
  entregue_em TEXT NOT NULL, -- N1 | Hora de entrega.
  expira_em TEXT NOT NULL, -- N1 | Validade de seis horas.
  PRIMARY KEY(identidade_id,assinatura,pagina)
);
CREATE INDEX ec_revisao_paginas_expiracao ON ec_revisao_paginas (expira_em); -- Expiração dos recibos.
CREATE TRIGGER ec_disciplinas_b10_insert AFTER INSERT ON ec_disciplinas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_disciplinas_b10_delete AFTER DELETE ON ec_disciplinas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_disciplinas_b10_update AFTER UPDATE ON ec_disciplinas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_curriculos_b10_insert AFTER INSERT ON ec_curriculos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_curriculos_b10_delete AFTER DELETE ON ec_curriculos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_curriculos_b10_update AFTER UPDATE ON ec_curriculos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ofertas_b10_insert AFTER INSERT ON ec_ofertas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ofertas_b10_delete AFTER DELETE ON ec_ofertas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ofertas_b10_update AFTER UPDATE ON ec_ofertas BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_requisitos_b10_insert AFTER INSERT ON ec_requisitos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_requisitos_b10_delete AFTER DELETE ON ec_requisitos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_requisitos_b10_update AFTER UPDATE ON ec_requisitos BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;

CREATE TRIGGER ec_ajustes_disciplina_b10_insert AFTER INSERT ON ec_ajustes_disciplina BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ajustes_disciplina_b10_update AFTER UPDATE ON ec_ajustes_disciplina BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ajustes_disciplina_b10_delete AFTER DELETE ON ec_ajustes_disciplina BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ajustes_oferta_b10_insert AFTER INSERT ON ec_ajustes_oferta BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ajustes_oferta_b10_update AFTER UPDATE ON ec_ajustes_oferta BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_ajustes_oferta_b10_delete AFTER DELETE ON ec_ajustes_oferta BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_codigos_anteriores_b10_insert AFTER INSERT ON ec_codigos_anteriores BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_codigos_anteriores_b10_update AFTER UPDATE ON ec_codigos_anteriores BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE TRIGGER ec_codigos_anteriores_b10_delete AFTER DELETE ON ec_codigos_anteriores BEGIN UPDATE ec_estado SET revisao=revisao+1 WHERE id=1; END;
CREATE VIEW ec_vw_disciplinas_efetivas AS SELECT d.id,
  d.codigo, d.dados_jupiter, d.unidade_atendida_texto,
  coalesce(a.versao_jupiter,d.versao_jupiter) AS versao_jupiter,
  coalesce(a.nome,d.nome) AS nome,
  d.universo,
  coalesce(a.departamento,d.departamento) AS departamento,
  d.prefixo,
  coalesce(a.creditos_aula,d.creditos_aula) AS creditos_aula,
  coalesce(a.creditos_trabalho,d.creditos_trabalho) AS creditos_trabalho,
  CASE WHEN coalesce(a.creditos_aula,d.creditos_aula) IS NULL OR coalesce(a.creditos_trabalho,d.creditos_trabalho) IS NULL THEN NULL ELSE coalesce(a.creditos_aula,d.creditos_aula)+coalesce(a.creditos_trabalho,d.creditos_trabalho) END AS creditos_total,
  coalesce(a.ch_total,d.ch_total) AS ch_total,
  d.situacao,
  d.substituida_por_id,
  d.link_jupiter,
  d.origem_registro,
  d.importacao_id,
  d.criada_em,
  d.criada_por_pessoa_id,
  d.atualizada_em,
  d.atualizada_por_pessoa_id,
  d.versao,
  coalesce(a.departamento_tipo,d.departamento_tipo) AS departamento_tipo,
  coalesce(a.ce_estagio,d.ce_estagio) AS ce_estagio,
  coalesce(a.cp_praticas,d.cp_praticas) AS cp_praticas,
  coalesce(a.ext_extensao,d.ext_extensao) AS ext_extensao,
  coalesce(a.atpa,d.atpa) AS atpa,
  d.semestre_oferecimento,
  d.na_estrutura_atual,
  d.selecionada_para_grade,
  d.unidade_atendida_id,
  d.curso_atendido,
  d.modalidade,
  d.observacao_grade,
  d.observacao_interna,
  d.ativacao_jupiter,
  d.desativacao_jupiter,
  d.uso_grade,
  d.unidade_id,
  CASE WHEN a.departamento_tipo IS NOT NULL THEN a.departamento_id ELSE d.departamento_id END AS departamento_id,
  coalesce(a.oferta_ajustada,0) AS oferta_ajustada, a.semestre_oferecimento AS semestre_ajustado
  FROM ec_disciplinas d LEFT JOIN ec_ajustes_disciplina a ON a.disciplina_id=d.id;

INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde,ativa) VALUES
  ('EC.ESTRUTURA.CONSULTAR','ec','LEITURA','PERFIL','MEDIA',0,'Consulta estrutura, currículos, importações e preparação.','0.1.0',1),
  ('EC.ESTRUTURA.SALVAR','ec','ALTERACAO','PERFIL','MEDIA',0,'Salva ajustes sem sobrescrever o Júpiter.','0.1.0',1),
  ('EC.IMPORTACAO.PREVIA','ec','LEITURA','PERFIL','MEDIA',0,'Revalida pacote e calcula a prévia assinada.','0.1.0',1),
  ('EC.IMPORTACAO.REVISAO','ec','ALTERACAO','PERFIL','MEDIA',0,'Entrega e registra a página revisada pela conta.','0.1.0',1),
  ('EC.IMPORTACAO.APLICAR','ec','ALTERACAO','PERFIL','MEDIA',0,'Confirma a mesma prévia e importa atomicamente.','0.1.0',1),
  ('EC.LISTA_UNIDADE.PREVIA','ec','LEITURA','PERFIL','MEDIA',0,'Confere CSV por unidade.','0.1.0',1),
  ('EC.LISTA_UNIDADE.INCLUIR','ec','ALTERACAO','PERFIL','MEDIA',0,'Inclui as disciplinas escolhidas da prévia.','0.1.0',1),
  ('EC.DISCIPLINAS.MARCAR','ec','ALTERACAO','PERFIL','MEDIA',0,'Exclui, restaura ou seleciona a preparação em lote.','0.1.0',1),
  ('EC.DISCIPLINA.TROCAR_CODIGO','ec','ALTERACAO','PERFIL','MEDIA',0,'Distingue disciplina nova da troca que conserva identidade.','0.1.0',1),
  ('EC.PREPARACAO.PREVIA','ec','LEITURA','PERFIL','MEDIA',0,'Consulta os dados preparados sem executar o B11.','0.1.0',1),
  ('EC.CONFIGURACAO.SALVAR','ec','ALTERACAO','PERFIL','MEDIA',0,'Configura a referência da preparação.','0.1.0',1);
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) SELECT 'ec',p.codigo,o.codigo FROM ace_perfis p JOIN ace_operacoes o ON o.modulo_codigo='ec' WHERE p.modulo_codigo='ec' AND o.exige='PERFIL' AND p.codigo IN('ADMINISTRADOR','PORTAL_GERENCIADO') AND NOT EXISTS(SELECT 1 FROM ace_perfil_operacoes x WHERE x.modulo_codigo='ec' AND x.perfil_codigo=p.codigo AND x.operacao_codigo=o.codigo);
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES('ec','LEITOR','EC.ESTRUTURA.CONSULTAR');

-- @tabela ec_importacao_partes
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Livro completo da importação em fragmentos, sem truncar mudanças nem exceder o limite de uma célula do D1.
-- @classe N0
-- @retencao Permanente.
-- @origem Planejador da importação confirmada.
-- @consumidores Histórico paginado da estrutura.
-- @alteracao Só inserção no batch EC.IMPORTACAO.APLICAR.
-- @exclusao Nunca.
CREATE TABLE ec_importacao_partes (
  importacao_id TEXT NOT NULL REFERENCES ec_importacoes(id), -- N0 | Importação.
  numero INTEGER NOT NULL CHECK(numero>=0), -- N0 | Ordem do fragmento.
  conteudo TEXT NOT NULL CHECK(length(conteudo)<=200000), -- N0 | Fragmento de JSON; reconstrução por ordem, sem corte de informação.
  PRIMARY KEY(importacao_id,numero)
);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0064_ec_estrutura_curricular.sql', 'ec', 'EXPANSAO', 0, 'Estrutura Curricular, ajustes separados da origem, importações assinadas, revisão humana e preparação de dados da grade.', 'ADR-B004', 'EC-R01, EC-R09, EC-R10, EC-R14, EC-R15, EC-R16, EC-R17', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '001cbc32460c7e2fb773a9f32ab213c2b14ab305e6b1546d2767fc626a73704c');
