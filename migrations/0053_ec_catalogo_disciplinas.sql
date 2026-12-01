-- =====================================================================
-- MIGRATION 0053_ec_catalogo_disciplinas.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/09_ec_catalogo_disciplinas.sql (sha256 2552d238e8b9e0b64bc1e9167fd47de36a7ee8dd8bd13dc0ae7053384bca2886).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ec_cargas
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Cada carga da planilha DISCIPLINAS feita pelo operador (não confundir com a importação do relatório do Júpiter, ec_importacoes, do B10): o arquivo (só o resumo SHA-256), as contagens do plano e quando foi aplicada (EC-R20).
-- @classe N0
-- @retencao Permanente.
-- @origem Operador (ImportarPessoas.ps1 -Disciplinas), depois do plano conferido pelo responsável.
-- @consumidores Gerenciador do catálogo (última importação), ec_disciplinas, ec_historico.
-- @alteracao Só inserção, pelo operador.
-- @exclusao Nunca.
CREATE TABLE ec_cargas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*'), -- N0 | UUID da carga.
  origem TEXT NOT NULL CHECK (origem IN ('PLANILHA_DISCIPLINAS')), -- N0 | De onde veio a carga.
  arquivo_sha256 TEXT NOT NULL CHECK (length(arquivo_sha256) = 64 AND arquivo_sha256 NOT GLOB '*[^0-9a-f]*'), -- N0 | Resumo do CSV exportado; o arquivo fica fora do banco e do Git.
  linhas INTEGER NOT NULL CHECK (typeof(linhas) = 'integer' AND linhas >= 0), -- N0 | Linhas de disciplina lidas no arquivo.
  novas INTEGER NOT NULL CHECK (typeof(novas) = 'integer' AND novas >= 0), -- N0 | Disciplinas criadas.
  alteradas INTEGER NOT NULL CHECK (typeof(alteradas) = 'integer' AND alteradas >= 0), -- N0 | Disciplinas com algum campo alterado.
  iguais INTEGER NOT NULL CHECK (typeof(iguais) = 'integer' AND iguais >= 0), -- N0 | Disciplinas sem mudança.
  recusadas INTEGER NOT NULL CHECK (typeof(recusadas) = 'integer' AND recusadas >= 0), -- N0 | Linhas que ficaram de fora como divergência do plano.
  importada_em TEXT NOT NULL CHECK (importada_em GLOB '????-??-??T??:??:??.???Z') -- N0 | Quando a carga foi gravada (UTC).
);

-- @tabela ec_disciplinas
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Registro único de disciplinas (do IP, do IP para outras unidades, de outras unidades para o IP e externas). Todo módulo que cita disciplina guarda disciplina_id, não o código (EC-R01).
-- @classe N0
-- @retencao Permanente; disciplina nunca é apagada (Excluída e Substituída são situações).
-- @origem Aba DISCIPLINAS da planilha DISCIPLINAS (Estrutura 1.12.0, decisões de 15/10/2026). O id "disc_" + UUID é preservado.
-- @consumidores Formulários (EC.CATALOGO.CONSULTAR), gerenciador do catálogo; no B4/B5, exc_itens e trp_itens; no B10, ofertas, requisitos e grade.
-- @alteracao Importação pelo operador (com plano) e EC.DISCIPLINA.SALVAR (ficha e cadastro manual); a troca de código pela ficha guarda o código antigo em ec_codigos_anteriores (EC-R03).
-- @exclusao Nunca.
CREATE TABLE ec_disciplinas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 41 AND id GLOB 'disc_*' AND substr(id, 6) NOT GLOB '*[^0-9a-f-]*'), -- N0 | "disc_" + UUID, gerado uma vez, nunca muda nem é reaproveitado (EC-R01).
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código em uso no Júpiter (ex.: PSA0101). Único entre as não substituídas (EC-R02).
  versao_jupiter INTEGER NULL CHECK (versao_jupiter IS NULL OR (typeof(versao_jupiter) = 'integer' AND versao_jupiter >= 0)), -- N0 | Versão da disciplina no Júpiter (número entre parênteses no PDF).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 300), -- N0 | Nome no Júpiter.
  universo TEXT NOT NULL CHECK (universo IN ('IP', 'IP_PARA_OUTRAS', 'OUTRA_PARA_IP', 'EXTERNA')), -- N0 | Relação da disciplina com o IP (DICIONARIO da planilha).
  departamento TEXT NULL CHECK (departamento IS NULL OR length(departamento) BETWEEN 2 AND 60), -- N0 | Coluna departamento da planilha (PSA, PSC, PSE, PST, Interdepartamental ou Outra unidade), como texto; o vínculo com ins_unidades fica para o B10.
  prefixo TEXT NULL CHECK (prefixo IS NULL OR length(prefixo) BETWEEN 1 AND 10), -- N0 | Prefixo do código, como veio do Júpiter.
  creditos_aula INTEGER NULL CHECK (creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)), -- N0 | Créditos-aula; NULL = não informado (zero não é vazio, EC-R13).
  creditos_trabalho INTEGER NULL CHECK (creditos_trabalho IS NULL OR (typeof(creditos_trabalho) = 'integer' AND creditos_trabalho >= 0)), -- N0 | Créditos-trabalho.
  creditos_total INTEGER NULL CHECK (creditos_total IS NULL OR (typeof(creditos_total) = 'integer' AND creditos_total >= 0)), -- N0 | Total de créditos, como veio do Júpiter; na ficha, aula + trabalho.
  ch_total INTEGER NULL CHECK (ch_total IS NULL OR (typeof(ch_total) = 'integer' AND ch_total >= 0)), -- N0 | Horas no semestre (15 h por crédito-aula + 30 h por crédito-trabalho, EC-R05), como veio ou calculado na ficha.
  situacao TEXT NOT NULL CHECK (situacao IN ('ATIVA', 'FORA_DA_ESTRUTURA_ATUAL', 'EXCLUIDA', 'SUBSTITUIDA')), -- N0 | Situação na base (DICIONARIO da planilha). Só ATIVA aparece como disciplina em uso nos formulários (EC-R21).
  substituida_por_id TEXT NULL REFERENCES ec_disciplinas (id) CHECK (substituida_por_id IS NULL OR substituida_por_id <> id), -- N0 | Disciplina que substituiu esta (troca de código tratada como disciplina nova).
  link_jupiter TEXT NULL CHECK (link_jupiter IS NULL OR (link_jupiter GLOB 'https://*' AND length(link_jupiter) <= 500)), -- N0 | Página pública da disciplina no Júpiter.
  origem_registro TEXT NULL CHECK (origem_registro IS NULL OR length(origem_registro) <= 120), -- N0 | De onde a disciplina veio (Estrutura curricular (Júpiter), Lista de disciplinas por unidade (Júpiter), Cadastro manual).
  importacao_id TEXT NULL REFERENCES ec_cargas (id), -- N0 | Última carga da planilha que criou ou alterou a disciplina; NULL na disciplina só cadastrada ou alterada pela ficha.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Criação (UTC); na carga, a data de criação da planilha quando válida.
  criada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem criou pela ficha; NULL na importação.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última alteração (UTC).
  atualizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem alterou por último pela ficha; NULL na importação.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Quem vai gravar confere se ainda é a que leu; a importação também sobe a versão.
  CHECK ((situacao = 'SUBSTITUIDA') = (substituida_por_id IS NOT NULL))
);
CREATE UNIQUE INDEX ec_disciplinas_codigo ON ec_disciplinas (codigo) WHERE situacao <> 'SUBSTITUIDA'; -- Código único entre as não substituídas (EC-R02).
CREATE INDEX ec_disciplinas_codigo_todos ON ec_disciplinas (codigo); -- Busca pelo código, inclusive de substituídas.
CREATE INDEX ec_disciplinas_substituida ON ec_disciplinas (substituida_por_id) WHERE substituida_por_id IS NOT NULL; -- Chave estrangeira; cadeia de substituições.
CREATE INDEX ec_disciplinas_importacao ON ec_disciplinas (importacao_id) WHERE importacao_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_disciplinas_criada_por ON ec_disciplinas (criada_por_pessoa_id) WHERE criada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_disciplinas_atualizada_por ON ec_disciplinas (atualizada_por_pessoa_id) WHERE atualizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela ec_codigos_anteriores
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Códigos que a mesma disciplina já teve. Permite que os formulários aceitem o código antigo e o transformem no atual (EXC-R04, EC-R03).
-- @classe N0
-- @retencao Permanente.
-- @origem Coluna codigos_anteriores da planilha DISCIPLINAS (lista separada por vírgula, normalizada em linhas); troca de código pela ficha.
-- @consumidores Formulários (troca de código antigo pelo atual), busca do gerenciador.
-- @alteracao Importação pelo operador e EC.DISCIPLINA.SALVAR.
-- @exclusao Só pela ficha, quando a equipe retira um código anterior registrado por engano (fica no histórico).
CREATE TABLE ec_codigos_anteriores (
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código antigo.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando passou a ser antigo (na carga, o instante da carga).
  PRIMARY KEY (disciplina_id, codigo)
);
CREATE INDEX ec_codigos_anteriores_codigo ON ec_codigos_anteriores (codigo); -- Busca do código antigo; não é único (o mesmo código em duas disciplinas não é resolvido sozinho).

-- @tabela ec_historico
-- @dominio Estrutura Curricular
-- @modulo ec
-- @finalidade Cada criação e cada campo alterado de uma disciplina: quando, por quem e de onde (a aba HISTORICO da planilha). Serve à conferência da ficha; a trilha formal da ficha continua em aud_eventos.
-- @classe N0 (pessoa_id é N1)
-- @retencao Permanente.
-- @origem Importação pelo operador e EC.DISCIPLINA.SALVAR.
-- @consumidores Ficha da disciplina no gerenciador.
-- @alteracao Só inserção.
-- @exclusao Nunca.
CREATE TABLE ec_historico (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina.
  operacao TEXT NOT NULL CHECK (operacao IN ('CRIADA', 'ALTERADA')), -- N0 | Criação ou alteração de campo.
  campo TEXT NULL CHECK (campo IS NULL OR (length(campo) BETWEEN 2 AND 40 AND campo NOT GLOB '*[^a-z_]*')), -- N0 | Coluna alterada; NULL na criação.
  valor_anterior TEXT NULL CHECK (valor_anterior IS NULL OR length(valor_anterior) <= 2000), -- N0 | Valor antes (texto).
  valor_novo TEXT NULL CHECK (valor_novo IS NULL OR length(valor_novo) <= 2000), -- N0 | Valor depois (texto).
  origem TEXT NOT NULL CHECK (origem IN ('IMPORTACAO', 'FICHA')), -- N0 | De onde veio a mudança.
  importacao_id TEXT NULL REFERENCES ec_cargas (id), -- N0 | Carga, quando veio da importação.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem alterou pela ficha.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando (UTC).
  CHECK ((origem = 'IMPORTACAO') = (importacao_id IS NOT NULL)),
  CHECK (origem = 'FICHA' OR pessoa_id IS NULL),
  CHECK ((operacao = 'CRIADA') = (campo IS NULL))
);
CREATE INDEX ec_historico_disciplina ON ec_historico (disciplina_id, id); -- Chave estrangeira; histórico da ficha.
CREATE INDEX ec_historico_importacao ON ec_historico (importacao_id) WHERE importacao_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX ec_historico_pessoa ON ec_historico (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed operações e perfis do módulo ec. O ADMINISTRADOR (0048) e o
-- perfil do portal gerenciado (0049, menu "disciplinas") já existem
-- para ec, ainda sem operações; aqui recebem as do catálogo (no DDL
-- completo, a 09 vem antes da 48 e da 49: o ADMINISTRADOR só é criado
-- se faltar, e a 49 acrescenta as operações ao perfil gerenciado). O
-- LEITOR é novo e só consulta.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'ec', 'ADMINISTRADOR', 'Equipe do catálogo de disciplinas', 'Consulta, cadastra e altera disciplinas.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'ec' AND codigo = 'ADMINISTRADOR');
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'ec', 'LEITOR', 'Leitor do catálogo de disciplinas', 'Consulta o catálogo e as fichas das disciplinas.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'ec' AND codigo = 'LEITOR');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('EC.DISCIPLINAS.CONSULTAR', 'ec', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista o catálogo (busca por código, nome ou código anterior; filtros de universo e situação; paginação; resumo da última carga) ou abre a ficha com os códigos anteriores e o histórico.', '0.1.0', 1),
  ('EC.DISCIPLINA.SALVAR', 'ec', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cadastra ou altera a disciplina conferindo a versão; código único (EC-R02) e troca de código guardando o anterior (EC-R03).', '0.1.0', 1),
  ('EC.CATALOGO.CONSULTAR', 'ec', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Consulta restrita dos formulários: até dez códigos, devolvendo só código atual, nome, créditos e se está ativa; código anterior vira o atual (EC-R21).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ec', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'ec' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'ec', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'ec' AND exige = 'PERFIL' AND natureza = 'LEITURA';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT p.modulo_codigo, p.codigo, o.codigo FROM ace_perfis AS p JOIN ace_operacoes AS o ON o.modulo_codigo = p.modulo_codigo AND o.exige = 'PERFIL'
  WHERE p.modulo_codigo = 'ec' AND p.codigo = 'PORTAL_GERENCIADO';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0053_ec_catalogo_disciplinas.sql', 'ec', 'CRIACAO', 0, 'Cria o catálogo mínimo de disciplinas (código, nome, créditos, situação e códigos anteriores), o registro das importações e o histórico por campo, com as operações e o menu do catálogo; não importa disciplinas nem atribui perfis.', 'ADR-B007', 'EC-R01, EC-R02, EC-R03, EC-R05, EC-R13, EC-R20, EC-R21, EC-R22', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '4d775a377194e314d08f7dc8a72b18e2b906bf58ba02f265ccd98c31c67ee0c8');
