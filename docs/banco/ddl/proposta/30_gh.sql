-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo gh (Grade horária) · camada DOMINIO
-- Estado: PROPOSTO. Futura migration: 0030_gh_grade_horaria.sql
-- Substitui a planilha das secretarias (GRADE_HORARIA_PREENCHIMENTO), o
-- índice das grades anteriores (INDEX_GRADE_HORARIA_VERSOES_ANTERIORES)
-- e o envio do Estrutura Curricular (EnvioGrade.gs). O semestre da
-- grade deixa de ser lido do nome do arquivo (GH-R09, L-16): é a chave
-- periodo_letivo_id. As validações de onEdit (Validacoes.gs) e a
-- proteção de hora em hora (Protecao.gs) viram conferência no servidor
-- a cada gravação (GH-R01, GH-R02, GH-R07). A planilha pode continuar
-- existindo como exportação, nunca como fonte.
-- O uso real das secretarias (caixa Cadastro, colunas T em diante, mais
-- de uma linha por disciplina) não está documentado: lacuna L-21.
-- =====================================================================

-- @tabela gh_grupos
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade As 6 abas da grade (PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades) e a regra que põe cada disciplina numa delas: os 3 primeiros caracteres do código (GH-R10).
-- @classe N0
-- @retencao Permanente.
-- @origem ENVIO_GRADE.ABAS e grupoDaGrade_ (EnvioGrade.gs do Estrutura Curricular, no main do legado).
-- @consumidores gh_linhas, gh_escopos_edicao, envio da grade, grade pública.
-- @alteracao Só por migration de dados de referência (aba nova é decisão do Serviço de Graduação).
-- @exclusao Nunca; grupo retirado fica com ativo = 0.
CREATE TABLE gh_grupos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 20 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do grupo (o mesmo do legado: PSA, PSC, PSE, PST, INTER, OUTRAS).
  nome_aba TEXT NOT NULL UNIQUE CHECK (length(nome_aba) BETWEEN 2 AND 60), -- N0 | Nome exibido (o nome da aba na planilha das secretarias).
  prefixo_codigo TEXT NULL UNIQUE CHECK (prefixo_codigo IS NULL OR (length(prefixo_codigo) = 3 AND prefixo_codigo NOT GLOB '*[^A-Z0-9]*')), -- N0 | Três primeiros caracteres do código da disciplina que levam a este grupo; NULL no grupo padrão.
  padrao INTEGER NOT NULL DEFAULT 0 CHECK (padrao IN (0, 1)), -- N0 | 1 = recebe as disciplinas cujo prefixo não está em nenhum outro grupo (Outras Unidades).
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento correspondente (PSA, PSC, PSE, PST); NULL nos grupos sem departamento.
  ordem INTEGER NOT NULL UNIQUE CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Ordem das abas no envio e na grade.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = não recebe disciplinas em envios novos.
  CHECK ((padrao = 1) = (prefixo_codigo IS NULL))
);
CREATE UNIQUE INDEX gh_grupos_padrao ON gh_grupos (padrao) WHERE padrao = 1; -- Um único grupo padrão.
CREATE INDEX gh_grupos_departamento ON gh_grupos (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira.

INSERT INTO gh_grupos (codigo, nome_aba, prefixo_codigo, padrao, departamento_id, ordem, ativo) VALUES
  ('PSA', 'PSA', 'PSA', 0, NULL, 1, 1),
  ('PSC', 'PSC', 'PSC', 0, NULL, 2, 1),
  ('PSE', 'PSE', 'PSE', 0, NULL, 3, 1),
  ('PST', 'PST', 'PST', 0, NULL, 4, 1),
  ('INTER', 'Interdepartamentais', '470', 0, NULL, 5, 1),
  ('OUTRAS', 'Outras Unidades', NULL, 1, NULL, 6, 1);

-- @tabela gh_grades
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade Uma grade por semestre. ATUAL = a que as secretarias preenchem e a página pública abre (no legado, a planilha da chave GRADE_HORARIA_PREENCHIMENTO); ENCERRADA = semestres anteriores (no legado, as cópias listadas no índice).
-- @classe N0 (as referências ao Drive são N1)
-- @retencao Permanente.
-- @origem Nome do arquivo da planilha das secretarias ("Grade Horária - 1º semestre de 2027") e linhas do índice das grades anteriores (Semestre AAAA/S, ID da cópia, Auditoria_ID). As grades anteriores entram pelo índice, sem as linhas; as colunas públicas das linhas entram depois, se a decisão DP-13 for aprovada.
-- @consumidores Grade pública, gh_linhas, envio da grade.
-- @alteracao GH.ENVIO.APLICAR (abre a grade do semestre e encerra a anterior no mesmo batch); migração.
-- @exclusao Nunca.
CREATE TABLE gh_grades (
  periodo_letivo_id TEXT NOT NULL PRIMARY KEY REFERENCES ins_periodos_letivos (id), -- N0 | Semestre da grade (AAAAS).
  situacao TEXT NOT NULL CHECK (situacao IN ('ATUAL', 'ENCERRADA')), -- N0 | Só uma grade é ATUAL por vez.
  origem TEXT NOT NULL CHECK (origem IN ('ENVIO', 'MIGRACAO')), -- N0 | ENVIO = aberta pela plataforma; MIGRACAO = veio da planilha ou do índice do legado.
  aberta_em TEXT NULL CHECK (aberta_em IS NULL OR aberta_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Primeiro envio do semestre (UTC); NULL em grade migrada sem essa informação.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando outra grade passou a ser a atual (no legado, "Grade encerrada" na auditoria do semestre anterior).
  copia_legado_drive_id TEXT NULL UNIQUE CHECK (copia_legado_drive_id IS NULL OR length(copia_legado_drive_id) BETWEEN 10 AND 200), -- N1 | ID da cópia de segurança no Drive (coluna B do índice), só em grade migrada.
  auditoria_legado_drive_id TEXT NULL UNIQUE CHECK (auditoria_legado_drive_id IS NULL OR length(auditoria_legado_drive_id) BETWEEN 10 AND 200), -- N1 | ID da planilha de auditoria do semestre no Drive (coluna C do índice), arquivada conforme DP-12.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (situacao = 'ENCERRADA' OR encerrada_em IS NULL),
  CHECK (situacao = 'ATUAL' OR encerrada_em IS NOT NULL OR origem = 'MIGRACAO'),
  CHECK (origem = 'MIGRACAO' OR aberta_em IS NOT NULL),
  CHECK (origem = 'MIGRACAO' OR (copia_legado_drive_id IS NULL AND auditoria_legado_drive_id IS NULL))
);
CREATE UNIQUE INDEX gh_grades_atual ON gh_grades (situacao) WHERE situacao = 'ATUAL'; -- Uma única grade atual.

-- @tabela gh_envios
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade Cada envio aplicado da estrutura curricular para a grade de um semestre. A prévia não é guardada: ela é recalculada sob a mesma leitura no momento de aplicar, e a assinatura tem de ser igual à que a pessoa conferiu (GH-R06; PREVIA_INVALIDA e PREVIA_DESATUALIZADA do legado).
-- @classe N0
-- @retencao Permanente.
-- @origem enviarGradeParaPreenchimento (EnvioGrade.gs): formato "grade-horaria-envio/1", SHA-256 do conteúdo canônico, contagens por aba. As etapas de arquivo (cópia, índice, fórmulas, renomeação) deixam de existir; o envio inteiro é um batch (sem ENVIO_INCOMPLETO).
-- @consumidores gh_linhas, auditoria, tela de envio do Estrutura Curricular.
-- @alteracao Só inclusão (GH.ENVIO.APLICAR).
-- @exclusao Não.
CREATE TABLE gh_envios (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  periodo_letivo_id TEXT NOT NULL REFERENCES ins_periodos_letivos (id), -- N0 | Semestre de destino.
  modo TEXT NOT NULL CHECK (modo IN ('ABERTURA', 'REENVIO')), -- N0 | ABERTURA = primeiro envio do semestre (encerra a grade atual anterior); REENVIO = novo envio para a grade já aberta (efeito sobre o que as secretarias preencheram: decisão DP-24).
  formato TEXT NOT NULL CHECK (formato GLOB 'grade-horaria-envio/[0-9]*' AND length(formato) <= 40), -- N0 | Versão do formato canônico da prévia.
  previa_assinatura TEXT NOT NULL CHECK (length(previa_assinatura) = 64 AND previa_assinatura NOT GLOB '*[^0-9a-f]*'), -- N0 | SHA-256 do conteúdo canônico conferido e aplicado.
  linhas_total INTEGER NOT NULL CHECK (typeof(linhas_total) = 'integer' AND linhas_total >= 0), -- N0 | Disciplinas enviadas (as contagens por grupo ficam no detalhe do evento de auditoria).
  precarga_periodo_letivo_id TEXT NULL REFERENCES gh_grades (periodo_letivo_id), -- N0 | Grade anterior usada na pré-carga (GH-R11: decisão de 15/10/2026, não implementada no legado).
  aplicado_em TEXT NOT NULL CHECK (aplicado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  aplicado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem enviou.
  execucao_id TEXT NOT NULL UNIQUE REFERENCES aud_eventos (execucao_id), -- N1 | Evento de auditoria do batch do envio.
  CHECK (precarga_periodo_letivo_id IS NULL OR precarga_periodo_letivo_id <> periodo_letivo_id)
);
CREATE INDEX gh_envios_periodo ON gh_envios (periodo_letivo_id, aplicado_em); -- Chave estrangeira; envios de um semestre em ordem.
CREATE INDEX gh_envios_precarga ON gh_envios (precarga_periodo_letivo_id) WHERE precarga_periodo_letivo_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_envios_aplicado_por ON gh_envios (aplicado_por_pessoa_id); -- Chave estrangeira.

-- @tabela gh_linhas
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade Uma disciplina na grade de um semestre: o que o envio gravou (foto, que não muda quando a estrutura muda depois) e o que a secretaria preenche.
-- @classe N0 (observacoes é N1)
-- @retencao Permanente (a grade de cada semestre é histórico público).
-- @origem Colunas B a S das 6 abas da planilha das secretarias, linhas 4 a 999: C, D, E, I e J vêm do envio; B, F, G, H, K, L, N a S, da secretaria; M (fim) é calculada. Colunas T em diante não entram (L-21). Notas de conflito da coluna K não são dados e não são migradas.
-- @consumidores Grade pública (GH.GRADE.CONSULTAR), telas das secretarias e da equipe, painel de auditoria da grade (preenchimento e não oferecidas, GH-R14), conferência de conflito (GH-R02).
-- @alteracao GH.LINHA.SALVAR (campos da secretaria, só em grade ATUAL, conferindo a versão e o grupo do escopo); GH.ENVIO.APLICAR (campos do envio e retirada).
-- @exclusao Nunca; linha que sai num reenvio fica com retirada_em.
CREATE TABLE gh_linhas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  periodo_letivo_id TEXT NOT NULL REFERENCES gh_grades (periodo_letivo_id), -- N0 | Grade.
  grupo_codigo TEXT NOT NULL REFERENCES gh_grupos (codigo), -- N0 | Aba (pelo prefixo do código no momento do envio, GH-R10).
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Posição no grupo (envio: Obrigatórias, Eletivas, Livres, sem tipo; depois semestre ideal e código, GH-R13).
  origem TEXT NOT NULL CHECK (origem IN ('ENVIO', 'MIGRACAO')), -- N0 | De onde a linha veio.
  envio_id TEXT NULL REFERENCES gh_envios (id), -- N0 | Último envio que gravou os campos do envio.
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina da base; NULL só em linha migrada cujo código não está na base (vira divergência da migração).
  codigo_no_envio TEXT NOT NULL CHECK (length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'), -- N0 | Coluna C.
  nome_no_envio TEXT NOT NULL CHECK (length(nome_no_envio) BETWEEN 2 AND 600), -- N0 | Coluna D: nome e, se houver, " – " + observação da grade.
  tipo_no_envio TEXT NULL CHECK (tipo_no_envio IS NULL OR tipo_no_envio IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Coluna E, da habilitação principal (GH-R13); NULL = disciplina do IP para outros cursos ou sem tipo.
  semestre_ideal_no_envio INTEGER NULL CHECK (semestre_ideal_no_envio IS NULL OR (typeof(semestre_ideal_no_envio) = 'integer' AND semestre_ideal_no_envio BETWEEN 1 AND 10)), -- N0 | Coluna I; NULL = do IP para outros cursos.
  creditos_aula INTEGER NULL CHECK (creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)), -- N0 | Coluna J; zero não é vazio.
  cadastro_marcado INTEGER NOT NULL DEFAULT 0 CHECK (cadastro_marcado IN (0, 1)), -- N0 | Coluna B (caixa "Cadastro" da secretaria; significado operacional não documentado, L-21).
  modalidade TEXT NULL CHECK (modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')), -- N0 | Coluna F. PRATICA leva a Horário Variável sem início (GH-R01, conferido no servidor).
  sera_oferecida INTEGER NULL CHECK (sera_oferecida IS NULL OR sera_oferecida IN (0, 1)), -- N0 | Coluna G (SIM/NÃO); NULL = não preenchida.
  dia TEXT NULL CHECK (dia IS NULL OR dia IN ('SEG', 'TER', 'QUA', 'QUI', 'SEX', 'HORARIO_VARIAVEL', 'NAO_OFERECIDA')), -- N0 | Coluna K.
  inicio TEXT NULL CHECK (inicio IS NULL OR (length(inicio) = 5 AND inicio GLOB '[0-2][0-9]:[0-5][0-9]')), -- N0 | Coluna L (HH:MM); NULL = vazio, "-- : --" ou "Não será oferecida". Os horários aceitos (GH-R05) ficam na API.
  fim TEXT NULL CHECK (fim IS NULL OR (length(fim) = 5 AND fim GLOB '[0-2][0-9]:[0-5][0-9]')), -- N0 | Coluna M: início + créditos-aula em horas (GH-R04), calculado pelo serviço.
  vagas_ip INTEGER NULL CHECK (vagas_ip IS NULL OR (typeof(vagas_ip) = 'integer' AND vagas_ip >= 0)), -- N0 | Coluna N (alunos do IP).
  vagas_livres_usp INTEGER NULL CHECK (vagas_livres_usp IS NULL OR (typeof(vagas_livres_usp) = 'integer' AND vagas_livres_usp >= 0)), -- N0 | Coluna O (livres USP).
  vagas_intercambistas INTEGER NULL CHECK (vagas_intercambistas IS NULL OR (typeof(vagas_intercambistas) = 'integer' AND vagas_intercambistas >= 0)), -- N0 | Coluna P.
  vagas_60_mais INTEGER NULL CHECK (vagas_60_mais IS NULL OR (typeof(vagas_60_mais) = 'integer' AND vagas_60_mais >= 0)), -- N0 | Coluna Q (programa 60+).
  observacoes TEXT NULL CHECK (observacoes IS NULL OR length(observacoes) <= 2000), -- N1 | Coluna R, texto livre da secretaria; não vai à página pública (a ficha pública do legado não mostra).
  sala TEXT NULL CHECK (sala IS NULL OR length(sala) <= 100), -- N0 | Coluna S, informativa; a página pública mostra "A definir" quando vazia.
  retirada_em TEXT NULL CHECK (retirada_em IS NULL OR retirada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | A disciplina saiu da grade num reenvio (UTC).
  retirada_por_envio_id TEXT NULL REFERENCES gh_envios (id), -- N0 | Reenvio que a retirou.
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última gravação (UTC).
  atualizada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem gravou por último; NULL em linha migrada.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista: duas secretarias na mesma linha não se sobrescrevem.
  CHECK (origem <> 'ENVIO' OR (envio_id IS NOT NULL AND disciplina_id IS NOT NULL)),
  CHECK (inicio IS NULL OR dia IN ('SEG', 'TER', 'QUA', 'QUI', 'SEX')),
  CHECK ((inicio IS NULL) = (fim IS NULL)),
  CHECK (fim IS NULL OR fim > inicio),
  CHECK ((retirada_em IS NULL) = (retirada_por_envio_id IS NULL))
);
CREATE INDEX gh_linhas_grade ON gh_linhas (periodo_letivo_id, grupo_codigo, ordem); -- Chave estrangeira; uma aba da grade em ordem.
CREATE UNIQUE INDEX gh_linhas_disciplina_envio ON gh_linhas (periodo_letivo_id, disciplina_id) WHERE retirada_em IS NULL AND origem = 'ENVIO'; -- Uma linha por disciplina enviada na grade (GH-R13); revisar se L-21 mostrar mais de uma linha por disciplina.
CREATE INDEX gh_linhas_grupo ON gh_linhas (grupo_codigo); -- Chave estrangeira.
CREATE INDEX gh_linhas_disciplina ON gh_linhas (disciplina_id) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; em que grades a disciplina apareceu.
CREATE INDEX gh_linhas_envio ON gh_linhas (envio_id) WHERE envio_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_linhas_retirada ON gh_linhas (retirada_por_envio_id) WHERE retirada_por_envio_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_linhas_atualizada_por ON gh_linhas (atualizada_por_pessoa_id) WHERE atualizada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela gh_linha_docentes
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade Docentes que ministram a disciplina naquela linha, em ordem (coluna H, lista vinda do cadastro de docentes).
-- @classe N1 (o nome do docente sai de pes_pessoas e é divulgado pela grade pública, como no legado: "Pessoal (função pública docente)")
-- @retencao Permanente, junto da grade.
-- @origem Coluna H ("Docente(s) ministrante(s)") e aba oculta DataBase (IMPORTRANGE da planilha de docentes). Nome que não corresponde a nenhuma pessoa vira divergência da migração.
-- @consumidores Grade pública, telas das secretarias.
-- @alteracao GH.LINHA.SALVAR.
-- @exclusao Sim, quando a secretaria tira o docente da linha (o histórico fica em aud_alteracoes).
CREATE TABLE gh_linha_docentes (
  linha_id TEXT NOT NULL REFERENCES gh_linhas (id), -- N0 | Linha da grade.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 20), -- N0 | Ordem de exibição.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Docente (pessoa com vínculo DOCENTE vigente, conferido pelo serviço).
  PRIMARY KEY (linha_id, ordem)
);
CREATE UNIQUE INDEX gh_linha_docentes_pessoa ON gh_linha_docentes (linha_id, pessoa_id); -- O mesmo docente não aparece duas vezes na linha.
CREATE INDEX gh_linha_docentes_por_pessoa ON gh_linha_docentes (pessoa_id); -- Chave estrangeira; disciplinas de um docente.

-- @tabela gh_escopos_edicao
-- @dominio Grade Horária
-- @modulo gh
-- @finalidade Grupos (abas) que cada atribuição do perfil SECRETARIA pode preencher (GH-R07). É a permissão por recurso: o perfil dá a operação, o escopo diz em quais abas.
-- @classe N1
-- @retencao A da atribuição.
-- @origem Aba Acesso da planilha das secretarias (uma linha por aba com os e-mails autorizados), aplicada pelo Protecao.gs de hora em hora.
-- @consumidores Autorização de GH.LINHA.SALVAR.
-- @alteracao GH.ESCOPO.SALVAR.
-- @exclusao Sim, ao tirar a aba do escopo (fica o evento de auditoria); a atribuição revogada já não vale, com ou sem escopo.
CREATE TABLE gh_escopos_edicao (
  atribuicao_id TEXT NOT NULL REFERENCES ace_atribuicoes (id), -- N1 | Atribuição do perfil SECRETARIA no módulo gh.
  grupo_codigo TEXT NOT NULL REFERENCES gh_grupos (codigo), -- N0 | Aba que pode ser preenchida.
  definido_em TEXT NOT NULL CHECK (definido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  definido_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu; NULL só na migração.
  PRIMARY KEY (atribuicao_id, grupo_codigo)
);
CREATE INDEX gh_escopos_edicao_grupo ON gh_escopos_edicao (grupo_codigo); -- Chave estrangeira; quem preenche uma aba.
CREATE INDEX gh_escopos_edicao_definido_por ON gh_escopos_edicao (definido_por_pessoa_id) WHERE definido_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @seed operações e perfis do módulo gh.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('gh', 'LEITOR', 'Leitor da grade horária', 'Consulta a grade completa de qualquer semestre, com observações e vagas, e a auditoria da grade (Comissão de Graduação no legado, GH-R14).', 1),
  ('gh', 'SECRETARIA', 'Secretaria de departamento', 'Preenche as linhas das abas do seu escopo na grade atual (gh_escopos_edicao).', 1),
  ('gh', 'ADMINISTRADOR', 'Administrador da grade horária', 'Envia a grade, define os escopos das secretarias e preenche qualquer aba.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.GRADE.CONSULTAR', 'gh', 'LEITURA', 'PUBLICO', 'BAIXA', 0, 'Grade pública de um semestre (atual ou encerrada) e lista de semestres: só código, nome, tipo, créditos-aula, dia, horário, docentes e sala, sem IDs de arquivo (GH-R08, GH-R12).', '0.1.0', 1),
  ('GH.LINHAS.CONSULTAR', 'gh', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Grade completa para a equipe e as secretarias, com observações, vagas e caixa Cadastro.', '0.1.0', 1),
  ('GH.LINHA.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Grava os campos da secretaria numa linha da grade atual, conferindo versão, escopo (GH-R07), Prática (GH-R01) e conflito com obrigatória (GH-R02).', '0.1.0', 1),
  ('GH.ENVIO.PREVIA', 'gh', 'LEITURA', 'PERFIL', 'MEDIA', 0, 'Monta a prévia do envio a partir da estrutura curricular (formato grade-horaria-envio/1) e devolve a assinatura, sem gravar.', '0.1.0', 1),
  ('GH.ENVIO.APLICAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Aplica o envio com a mesma assinatura num único batch: abre a grade do semestre e encerra a anterior, ou reenvia (DP-24).', '0.1.0', 1),
  ('GH.ESCOPO.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Define as abas que cada secretaria preenche (aba Acesso do legado).', '0.1.0', 1),
  ('GH.AUDITORIA.CONSULTAR', 'gh', 'LEITURA', 'PERFIL', 'BAIXA', 1, 'Auditoria da grade de um semestre, só leitura: edições com o valor anterior e o novo, histórico de cada disciplina e, se a DP-10 mantiver o registro de navegação, as aberturas da tela das secretarias; só eventos de operações de gh, pela leitura publicada de aud (GH-R14).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'gh', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'gh' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'gh', 'LEITOR', codigo FROM ace_operacoes WHERE codigo IN ('GH.LINHAS.CONSULTAR', 'GH.AUDITORIA.CONSULTAR'); -- A prévia do envio é de quem envia, como no legado.
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('gh', 'SECRETARIA', 'GH.LINHAS.CONSULTAR'),
  ('gh', 'SECRETARIA', 'GH.LINHA.SALVAR'),
  -- O botão "Enviar Grade para Preenchimento" fica nas telas do
  -- Estrutura Curricular (como no legado): o administrador da estrutura
  -- executa as operações de envio do módulo gh.
  ('ec', 'ADMINISTRADOR', 'GH.ENVIO.PREVIA'),
  ('ec', 'ADMINISTRADOR', 'GH.ENVIO.APLICAR');
