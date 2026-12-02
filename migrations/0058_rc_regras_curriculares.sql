-- =====================================================================
-- MIGRATION 0058_rc_regras_curriculares.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/11_rc.sql (sha256 36f75b581709aba597d087bcb725c9172973584fcf74a211c35d25513b181a8c).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela rc_campos_parser
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Campos que o leitor de histórico extrai do PDF e que os requisitos numéricos e grupos podem usar (por exemplo, créditos de obrigatórias). Domínio aberto, ligado à versão do leitor.
-- @classe N0
-- @retencao Permanente; campo em desuso fica com ativo = 0.
-- @origem Aba DICIONARIO de REGRAS_CURRICULARES (domínio do campo_parser) e HistoricoConfig.gs do Gerenciador de Diplomas.
-- @consumidores rc_requisitos_numericos, rc_grupos, leitor de histórico.
-- @alteracao Só por migration, junto com a versão do leitor que produz o campo.
-- @exclusao Nunca.
CREATE TABLE rc_campos_parser (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 60 AND codigo NOT GLOB '*[^a-zA-Z0-9_.]*'), -- N0 | Nome do campo como o leitor devolve, com o caminho por pontos do legado (creditosPorTipo.eletivas.aula).
  rotulo TEXT NOT NULL CHECK (length(rotulo) BETWEEN 2 AND 120), -- N0 | Rótulo para a equipe.
  descricao TEXT NULL CHECK (descricao IS NULL OR length(descricao) <= 500), -- N0 | O que o campo mede.
  tipo_credito TEXT NULL CHECK (tipo_credito IS NULL OR tipo_credito IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Tipo de crédito que o campo mede, quando é um dos três que compensam entre si (RC-R03); NULL para horas, médias e totais.
  desde_leitor TEXT NULL CHECK (desde_leitor IS NULL OR length(desde_leitor) <= 20), -- N0 | Versão do leitor que passou a produzir o campo.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não pode ser usado em regra nova.
);

-- @tabela rc_conjuntos
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Conjunto de regras de integralização de uma habilitação em um currículo, com estado (RASCUNHO, ATIVO, INATIVO), vigência e critério de seleção automática.
-- @classe N0
-- @retencao Permanente; conjunto nunca é apagado.
-- @origem Aba CURRICULOS de REGRAS_CURRICULARES (ruleset_id e demais colunas). O ruleset_id do legado é preservado como id (formato a confirmar, L-12).
-- @consumidores Contagem de créditos do aluno (só ATIVO, RC-R01), análise de histórico (DIP-R06), Painel da equipe (edição).
-- @alteracao RC.CONJUNTO.SALVAR (rascunho; conjunto ATIVO só por correção com motivo, RC-R09), RC.CONJUNTO.COPIAR, RC.CONJUNTO.ATIVAR (inativa o ATIVO do mesmo currículo, RC-R08) e RC.CONJUNTO.INATIVAR (também descarta rascunho, RC-R11), auditadas; correção de conjunto ATIVO grava revisão com cópia antes e depois (RC-R06). Carga da planilha pelo operador (RC-R12).
-- @exclusao Nunca.
CREATE TABLE rc_conjuntos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80 AND id = trim(id)), -- N0 | ruleset_id do legado (preservado) ou UUID para conjunto novo.
  habilitacao_id TEXT NOT NULL REFERENCES ins_habilitacoes (id), -- N0 | Habilitação (curso_codigo e habilitacao_codigo do legado).
  curriculo_codigo TEXT NULL REFERENCES ec_curriculos (codigo), -- N0 | Currículo (estrutura_curricular do legado; a migração confere que é o código de 12 dígitos, L-12).
  versao_regras TEXT NULL CHECK (versao_regras IS NULL OR length(versao_regras) <= 40), -- N0 | Coluna versao do legado (versão do conjunto, texto livre).
  vigencia_inicio TEXT NULL CHECK (vigencia_inicio IS NULL OR vigencia_inicio GLOB '????-??-??'), -- N0 | Início da vigência.
  vigencia_fim TEXT NULL CHECK (vigencia_fim IS NULL OR vigencia_fim GLOB '????-??-??'), -- N0 | Fim da vigência.
  estado TEXT NOT NULL CHECK (estado IN ('RASCUNHO', 'ATIVO', 'INATIVO')), -- N0 | status do legado.
  selecao_automatica INTEGER NOT NULL CHECK (selecao_automatica IN (0, 1)), -- N0 | SIM/NAO do legado.
  criterio_selecao TEXT NULL CHECK (criterio_selecao IS NULL OR length(criterio_selecao) <= 500), -- N0 | Critério de seleção, como no legado.
  semestres_minimos INTEGER NULL CHECK (semestres_minimos IS NULL OR semestres_minimos >= 1), -- N0 | Semestres mínimos.
  semestres_maximos INTEGER NULL CHECK (semestres_maximos IS NULL OR semestres_maximos >= 1), -- N0 | Semestres máximos.
  excedente_eletivas_compensa_livres INTEGER NULL CHECK (excedente_eletivas_compensa_livres IS NULL OR excedente_eletivas_compensa_livres IN (0, 1)), -- N0 | SIM/NAO/vazio do legado: eletivas excedentes viram livres (RC-R03).
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 2000), -- N0 | Observação interna da equipe; não vai ao aluno.
  origem TEXT NOT NULL CHECK (origem IN ('PLANILHA', 'PORTAL')), -- N0 | Onde o conjunto nasceu: carga da planilha REGRAS_CURRICULARES (RC-R12) ou gerenciador do portal.
  copiado_de_id TEXT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto de origem, quando criado por cópia (RC-R09).
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Criação (UTC).
  criado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem criou; NULL na carga da planilha.
  revisao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(revisao) = 'integer' AND revisao >= 1), -- N0 | Revisão do conjunto (sobe a cada correção; base do histórico de revisões).
  ultima_revisao_em TEXT NOT NULL CHECK (ultima_revisao_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última revisão (UTC).
  ultima_revisao_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem revisou; NULL na migração se o e-mail do legado não for de nenhuma pessoa.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista do conjunto inteiro: sobe a cada gravação no conjunto ou nos seus requisitos, grupos e disciplinas, e quem grava confere a que leu (o legado confere uma impressão de cada linha). A revisão (acima) só sobe na correção de conjunto ATIVO.
  CHECK (estado <> 'ATIVO' OR curriculo_codigo IS NOT NULL),
  CHECK (vigencia_inicio IS NULL OR vigencia_fim IS NULL OR vigencia_inicio <= vigencia_fim),
  CHECK (semestres_minimos IS NULL OR semestres_maximos IS NULL OR semestres_minimos <= semestres_maximos),
  UNIQUE (id, habilitacao_id)
);
CREATE INDEX rc_conjuntos_habilitacao ON rc_conjuntos (habilitacao_id, estado); -- Chave estrangeira; conjuntos de uma habilitação por estado (contagem de créditos e análise de histórico).
CREATE UNIQUE INDEX rc_conjuntos_ativo ON rc_conjuntos (habilitacao_id, curriculo_codigo) WHERE estado = 'ATIVO'; -- Um ATIVO por habilitação e currículo: ativar outro inativa este no mesmo batch (RC-R08). Currículos diferentes podem ter ATIVO ao mesmo tempo.
CREATE INDEX rc_conjuntos_curriculo ON rc_conjuntos (curriculo_codigo) WHERE curriculo_codigo IS NOT NULL; -- Chave estrangeira.
CREATE INDEX rc_conjuntos_revisor ON rc_conjuntos (ultima_revisao_por_pessoa_id) WHERE ultima_revisao_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX rc_conjuntos_copia ON rc_conjuntos (copiado_de_id) WHERE copiado_de_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX rc_conjuntos_criador ON rc_conjuntos (criado_por_pessoa_id) WHERE criado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela rc_requisitos_numericos
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Exigências numéricas de um conjunto (por exemplo, mínimo de créditos de um tipo), comparando um campo do leitor com um valor.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba REQUISITOS_NUMERICOS de REGRAS_CURRICULARES.
-- @consumidores Contagem de créditos, análise de histórico.
-- @alteracao RC.CONJUNTO.SALVAR (revisão do conjunto).
-- @exclusao Não; requisito retirado fica com ativo = 0.
CREATE TABLE rc_requisitos_numericos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80), -- N0 | requisito_id do legado ou UUID.
  conjunto_id TEXT NOT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto.
  criterio TEXT NOT NULL CHECK (length(criterio) BETWEEN 1 AND 60 AND criterio NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do critério (CRITERIO_NUMERICO do DICIONARIO no legado, por exemplo ELETIVAS_AULA).
  rotulo TEXT NOT NULL CHECK (length(rotulo) BETWEEN 2 AND 120), -- N0 | Rótulo do critério mostrado à equipe e ao aluno (rótulo do DICIONARIO no legado).
  campo_parser_codigo TEXT NOT NULL REFERENCES rc_campos_parser (codigo), -- N0 | Campo comparado.
  operador TEXT NOT NULL CHECK (operador IN ('>=', '>', '=', '<=', '<')), -- N0 | Comparação.
  valor REAL NOT NULL, -- N0 | Valor exigido.
  unidade TEXT NULL CHECK (unidade IS NULL OR length(unidade) <= 30), -- N0 | Unidade do valor, como texto (créditos, horas).
  obrigatorio INTEGER NOT NULL DEFAULT 1 CHECK (obrigatorio IN (0, 1)), -- N0 | SIM/NAO do legado.
  descricao TEXT NULL CHECK (descricao IS NULL OR length(descricao) <= 500), -- N0 | Descrição.
  ordem INTEGER NOT NULL DEFAULT 1 CHECK (ordem >= 0), -- N0 | Ordem de exibição.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | SIM/NAO.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 1000) -- N0 | Observação.
);
CREATE INDEX rc_requisitos_numericos_conjunto ON rc_requisitos_numericos (conjunto_id); -- Chave estrangeira.
CREATE INDEX rc_requisitos_numericos_campo ON rc_requisitos_numericos (campo_parser_codigo); -- Chave estrangeira.
CREATE UNIQUE INDEX rc_requisitos_numericos_criterio ON rc_requisitos_numericos (conjunto_id, criterio) WHERE ativo = 1; -- No máximo um requisito ativo por critério no conjunto (RC-R10).

-- @tabela rc_grupos
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Grupos de disciplinas de um conjunto: uma entre várias (ONE_OF), número mínimo (MIN_COUNT) ou créditos mínimos (MIN_CREDITS).
-- @classe N0
-- @retencao Permanente.
-- @origem Aba GRUPOS_REGRAS de REGRAS_CURRICULARES.
-- @consumidores rc_disciplinas_regra, contagem de créditos, análise de histórico.
-- @alteracao RC.CONJUNTO.SALVAR.
-- @exclusao Não; grupo retirado fica com ativo = 0.
CREATE TABLE rc_grupos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80), -- N0 | grupo_id do legado ou UUID.
  conjunto_id TEXT NOT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 200), -- N0 | nome_grupo.
  tipo_regra TEXT NOT NULL CHECK (tipo_regra IN ('ONE_OF', 'MIN_COUNT', 'MIN_CREDITS')), -- N0 | Tipo de regra do grupo.
  valor_minimo REAL NULL CHECK (valor_minimo IS NULL OR valor_minimo > 0), -- N0 | Mínimo exigido (quantidade ou créditos); ONE_OF sem valor vale 1.
  unidade TEXT NULL CHECK (unidade IS NULL OR length(unidade) <= 30), -- N0 | Unidade do mínimo.
  campo_soma TEXT NULL CHECK (campo_soma IS NULL OR campo_soma IN ('AULA', 'TRABALHO')), -- N0 | Créditos somados no grupo MIN_CREDITS: créditos-aula ou créditos-trabalho (o motor do legado só distingue estes dois).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | SIM/NAO.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 1000), -- N0 | Observação.
  UNIQUE (id, conjunto_id),
  CHECK (tipo_regra = 'ONE_OF' OR valor_minimo IS NOT NULL)
);
CREATE INDEX rc_grupos_conjunto ON rc_grupos (conjunto_id); -- Chave estrangeira.

-- @tabela rc_disciplinas_regra
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Disciplinas citadas por um conjunto: obrigatória exata ou membro de um grupo. Guarda o código como escrito na regra (o histórico em PDF traz códigos) e, quando a disciplina está na base, o disciplina_id.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba DISCIPLINAS de REGRAS_CURRICULARES (regra_disciplina_id, sigla, nome, tipo_regra, grupo_id, status_aceitos, ativo, ordem, observacao).
-- @consumidores Contagem de créditos, análise de histórico.
-- @alteracao RC.CONJUNTO.SALVAR.
-- @exclusao Não; regra retirada fica com ativo = 0.
CREATE TABLE rc_disciplinas_regra (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 80), -- N0 | regra_disciplina_id do legado ou UUID.
  conjunto_id TEXT NOT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'), -- N0 | Código como escrito na regra (sigla do legado).
  disciplina_id TEXT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina na base, quando existe; NULL = a regra cita disciplina fora da base.
  nome_informado TEXT NULL CHECK (nome_informado IS NULL OR length(nome_informado) <= 300), -- N0 | Nome escrito na regra (só quando disciplina_id é NULL).
  tipo_regra TEXT NOT NULL CHECK (tipo_regra IN ('OBRIGATORIA', 'GRUPO')), -- N0 | Obrigatória exata ou parte de grupo.
  grupo_id TEXT NULL, -- N0 | Grupo, quando tipo_regra = GRUPO (do mesmo conjunto: chave estrangeira composta).
  status_aceitos TEXT NULL CHECK (status_aceitos IS NULL OR length(status_aceitos) <= 100), -- N0 | Situações do histórico aceitas para cumprir a regra, como no legado; usado pela análise de histórico (B7), não pela contagem do aluno.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | SIM/NAO.
  ordem INTEGER NOT NULL DEFAULT 1 CHECK (ordem >= 0), -- N0 | Ordem de exibição.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 1000), -- N0 | Observação.
  FOREIGN KEY (grupo_id, conjunto_id) REFERENCES rc_grupos (id, conjunto_id),
  CHECK ((tipo_regra = 'GRUPO') = (grupo_id IS NOT NULL)),
  CHECK (disciplina_id IS NULL OR nome_informado IS NULL)
);
CREATE INDEX rc_disciplinas_regra_conjunto ON rc_disciplinas_regra (conjunto_id); -- Chave estrangeira.
CREATE INDEX rc_disciplinas_regra_grupo ON rc_disciplinas_regra (grupo_id, conjunto_id) WHERE grupo_id IS NOT NULL; -- Chave estrangeira composta.
CREATE INDEX rc_disciplinas_regra_disciplina ON rc_disciplinas_regra (disciplina_id) WHERE disciplina_id IS NOT NULL; -- Chave estrangeira; regras que citam a disciplina.
CREATE UNIQUE INDEX rc_disciplinas_regra_codigo ON rc_disciplinas_regra (conjunto_id, codigo) WHERE ativo = 1; -- A mesma disciplina aparece uma vez só, ativa, no conjunto (obrigatória ou num grupo).

-- @tabela rc_revisoes
-- @dominio Estrutura Curricular — Regras
-- @modulo rc
-- @finalidade Cópia do conjunto inteiro antes e depois de cada correção de conjunto ATIVO, para o histórico de revisões (decisão 4 da auditoria do legado, RC-R06). Cópia em JSON porque é foto imutável de várias tabelas, não dado consultado por campo.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba AUDITORIA_REGRAS_CURRICULARES (snapshot_antes_json, snapshot_depois_json, revisão anterior e nova, motivo, evento_id).
-- @consumidores Tela de histórico de revisões.
-- @alteracao Só inserção, no mesmo batch da correção.
-- @exclusao Nunca.
CREATE TABLE rc_revisoes (
  conjunto_id TEXT NOT NULL REFERENCES rc_conjuntos (id), -- N0 | Conjunto.
  revisao INTEGER NOT NULL CHECK (typeof(revisao) = 'integer' AND revisao >= 1), -- N0 | Revisão nova.
  revisao_anterior INTEGER NULL CHECK (revisao_anterior IS NULL OR revisao_anterior >= 1), -- N0 | Revisão anterior.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  registrada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem corrigiu.
  motivo TEXT NOT NULL CHECK (length(motivo) BETWEEN 3 AND 1000), -- N0 | Motivo da correção.
  entidade_tipo TEXT NOT NULL CHECK (length(entidade_tipo) BETWEEN 3 AND 40), -- N0 | O que foi corrigido (conjunto, requisito, grupo, disciplina).
  entidade_id TEXT NOT NULL CHECK (length(entidade_id) BETWEEN 1 AND 80), -- N0 | Chave do item corrigido.
  copia_antes_json TEXT NULL CHECK (copia_antes_json IS NULL OR (json_valid(copia_antes_json) AND length(copia_antes_json) <= 200000)), -- N0 | Conjunto antes.
  copia_depois_json TEXT NOT NULL CHECK (json_valid(copia_depois_json) AND length(copia_depois_json) <= 200000), -- N0 | Conjunto depois.
  execucao_id TEXT NULL REFERENCES aud_eventos (execucao_id), -- N0 | Evento de auditoria da correção (o evento_id do legado); NULL em revisão migrada.
  PRIMARY KEY (conjunto_id, revisao)
);
CREATE INDEX rc_revisoes_autor ON rc_revisoes (registrada_por_pessoa_id) WHERE registrada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX rc_revisoes_execucao ON rc_revisoes (execucao_id) WHERE execucao_id IS NOT NULL; -- Chave estrangeira.

-- @seed campos que o leitor de histórico do Gerenciador de Diplomas
-- extrai do PDF (HistoricoParser do legado, objeto "totais"). Só estes
-- podem ser citados por requisito numérico.
INSERT INTO rc_campos_parser (codigo, rotulo, descricao, tipo_credito, desde_leitor, ativo) VALUES
  ('creditosPorTipo.obrigatorias.aula', 'Créditos-aula obrigatórios', 'Créditos-aula cumpridos em disciplinas obrigatórias.', 'OBRIGATORIA', 'legado', 1),
  ('creditosPorTipo.obrigatorias.trabalho', 'Créditos-trabalho obrigatórios', 'Créditos-trabalho cumpridos em disciplinas obrigatórias.', NULL, 'legado', 1),
  ('creditosPorTipo.eletivas.aula', 'Créditos-aula eletivos', 'Créditos-aula cumpridos em optativas eletivas.', 'ELETIVA', 'legado', 1),
  ('creditosPorTipo.eletivas.trabalho', 'Créditos-trabalho eletivos', 'Créditos-trabalho cumpridos em optativas eletivas.', NULL, 'legado', 1),
  ('creditosPorTipo.livres.aula', 'Créditos-aula livres', 'Créditos-aula cumpridos em optativas livres.', 'LIVRE', 'legado', 1),
  ('creditosPorTipo.livres.trabalho', 'Créditos-trabalho livres', 'Créditos-trabalho cumpridos em optativas livres.', NULL, 'legado', 1),
  ('creditosObtidos.aula', 'Créditos-aula obtidos (total)', 'Total de créditos-aula obtidos.', NULL, 'legado', 1),
  ('creditosObtidos.trabalho', 'Créditos-trabalho obtidos (total)', 'Total de créditos-trabalho obtidos.', NULL, 'legado', 1),
  ('creditosObtidos.total', 'Créditos obtidos (total)', 'Total de créditos obtidos.', NULL, 'legado', 1),
  ('cargaHorariaTotal', 'Carga horária total (h)', 'Carga horária total cumprida.', NULL, 'legado', 1),
  ('cargaHorariaEstagio', 'Carga horária de estágio (h)', 'Horas de estágio cumpridas.', NULL, 'legado', 1),
  ('cargaHorariaAAC', 'Atividades Acadêmicas Complementares (h)', 'Horas de AAC cumpridas.', NULL, 'legado', 1),
  ('cargaHorariaEXT', 'Atividades de extensão (h)', 'Horas de extensão cumpridas.', NULL, 'legado', 1),
  ('cargaHorariaCP', 'Componentes práticos (h)', 'Horas de práticas cumpridas.', NULL, 'legado', 1),
  ('mediaPonderadaFinal', 'Média ponderada final', 'Média ponderada do histórico.', NULL, 'legado', 1);

-- @seed operações e perfis do módulo rc. ADMINISTRADOR e o perfil
-- gerenciado pela matriz do portal só se criam se faltarem.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('rc', 'LEITOR', 'Leitor das regras curriculares', 'Consulta conjuntos de regras e o histórico de revisões.', 1);
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'rc', 'ADMINISTRADOR', 'Administrador das regras curriculares', 'Edita, copia, ativa e inativa conjuntos de regras (papel do Painel dos servidores sobre REGRAS_CURRICULARES no legado).', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'rc' AND codigo = 'ADMINISTRADOR');
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo)
  SELECT 'rc', 'PORTAL_GERENCIADO', 'Acesso por seção e menu', 'Operações condicionadas à matriz individual e do setor, conferida no batch.', 1
  WHERE NOT EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = 'rc' AND codigo = 'PORTAL_GERENCIADO');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('RC.CONJUNTOS.CONSULTAR', 'rc', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista os conjuntos por habilitação e estado, ou abre um conjunto com requisitos, grupos, disciplinas, a lista de erros que impedem a ativação e o histórico de revisões.', '0.1.0', 1),
  ('RC.CONTAGEM.CONSULTAR', 'rc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Entrega ao navegador do aluno os conjuntos ATIVO, sem observações internas, para a contagem de créditos feita no navegador; nada do aluno vai ao servidor (RC-R01, RC-R07).', '0.1.0', 1),
  ('RC.CONJUNTO.SALVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou altera conjunto em RASCUNHO, com requisitos, grupos e disciplinas de regra, conferindo a versão; em conjunto ATIVO, só correção com motivo, sem mudar habilitação nem currículo, e com revisão (RC-R06, RC-R09).', '0.1.0', 1),
  ('RC.CONJUNTO.COPIAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria um conjunto em RASCUNHO copiando outro, como nova versão ou para outro currículo, com identificadores novos e seleção automática desligada; o de origem não muda (RC-R09).', '0.1.0', 1),
  ('RC.CONJUNTO.ATIVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Passa a ATIVO um RASCUNHO válido e com currículo, e inativa no mesmo batch o ATIVO da mesma habilitação e do mesmo currículo (RC-R08).', '0.1.0', 1),
  ('RC.CONJUNTO.INATIVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Passa um conjunto ATIVO a INATIVO, ou descarta um RASCUNHO; conjunto INATIVO não volta nem se edita (RC-R09, RC-R11).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'rc', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'rc' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'rc', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'rc' AND exige = 'PERFIL' AND natureza = 'LEITURA';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'rc', 'PORTAL_GERENCIADO', codigo FROM ace_operacoes WHERE modulo_codigo = 'rc' AND exige = 'PERFIL';
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0058_rc_regras_curriculares.sql', 'rc', 'CRIACAO', 0, 'Cria os conjuntos de regras de integralização (requisitos numéricos, grupos e disciplinas de regra), o histórico de revisões e os campos do leitor de histórico, com as operações do gerenciador e da contagem de créditos do aluno; não importa regras nem atribui perfis.', 'ADR-B007', 'RC-R01, RC-R02, RC-R03, RC-R06, RC-R07, RC-R08, RC-R09, RC-R10, RC-R11, RC-R12', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'de40f770bd257f38f2fe880b6ebc093b0b51fe8169fed0b11436885e9a2bb662');
