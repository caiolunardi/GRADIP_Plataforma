-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo rc (Regras curriculares) · camada DOMINIO
-- Estado: PROPOSTO. Futura migration: 0011_rc_regras_curriculares.sql
-- Conjuntos de regras de integralização (rulesets) usados na contagem
-- de créditos do aluno e na análise de histórico do Gerenciador de
-- Diplomas. A aba DICIONARIO do legado (tabela única de domínios) é
-- substituída por CHECK nos domínios fechados e por rc_campos_parser no
-- único domínio aberto; ANALISE_HISTORICO passa ao módulo dip, que é
-- quem a grava no legado.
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
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 60 AND codigo NOT GLOB '*[^a-zA-Z0-9_]*'), -- N0 | Nome do campo como o leitor devolve (formato preservado do legado).
  rotulo TEXT NOT NULL CHECK (length(rotulo) BETWEEN 2 AND 120), -- N0 | Rótulo para a equipe.
  descricao TEXT NULL CHECK (descricao IS NULL OR length(descricao) <= 500), -- N0 | O que o campo mede.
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
-- @alteracao RC.CONJUNTO.SALVAR (rascunho; conjunto ATIVO só por correção com motivo, RC-R09), RC.CONJUNTO.COPIAR, RC.CONJUNTO.ATIVAR (inativa o ATIVO do mesmo currículo, RC-R08) e RC.CONJUNTO.INATIVAR, auditadas; correção de conjunto ATIVO grava revisão com cópia antes e depois (RC-R06).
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
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 2000), -- N0 | Observação.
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
  criterio TEXT NOT NULL CHECK (length(criterio) BETWEEN 1 AND 200), -- N0 | Nome do critério.
  campo_parser_codigo TEXT NOT NULL REFERENCES rc_campos_parser (codigo), -- N0 | Campo comparado.
  operador TEXT NOT NULL CHECK (operador IN ('>=', '>', '=', '<=', '<')), -- N0 | Comparação.
  valor REAL NOT NULL, -- N0 | Valor exigido.
  unidade TEXT NULL CHECK (unidade IS NULL OR length(unidade) <= 30), -- N0 | Unidade do valor (domínio do legado a levantar, L-13).
  obrigatorio INTEGER NOT NULL CHECK (obrigatorio IN (0, 1)), -- N0 | SIM/NAO.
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
  valor_minimo REAL NULL CHECK (valor_minimo IS NULL OR valor_minimo >= 0), -- N0 | Mínimo exigido (quantidade ou créditos).
  unidade TEXT NULL CHECK (unidade IS NULL OR length(unidade) <= 30), -- N0 | Unidade do mínimo.
  campo_soma TEXT NULL CHECK (campo_soma IS NULL OR length(campo_soma) <= 60), -- N0 | Campo somado (créditos-aula, créditos-trabalho...), como no legado.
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
  status_aceitos TEXT NULL CHECK (status_aceitos IS NULL OR length(status_aceitos) <= 100), -- N0 | Situações do histórico aceitas para cumprir a regra, como no legado (formato a levantar, L-13).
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

-- @seed operações e perfis do módulo rc.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('rc', 'LEITOR', 'Leitor das regras curriculares', 'Consulta conjuntos de regras e o histórico de revisões.', 1),
  ('rc', 'ADMINISTRADOR', 'Administrador das regras curriculares', 'Edita, ativa e inativa conjuntos de regras (papel do Painel dos servidores sobre REGRAS_CURRICULARES no legado).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('RC.CONJUNTOS.CONSULTAR', 'rc', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lista conjuntos, requisitos, grupos e revisões.', '0.1.0', 1),
  ('RC.CONJUNTO.VALIDAR', 'rc', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Confere se o conjunto pode ser ativado e devolve a lista de erros, sem gravar; a ativação confere de novo (RC-R08).', '0.1.0', 1),
  ('RC.CONTAGEM.CONSULTAR', 'rc', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Entrega ao navegador do aluno os conjuntos ATIVO para a contagem de créditos, feita no navegador; nada do aluno vai ao servidor (RC-R07).', '0.1.0', 1),
  ('RC.CONJUNTO.SALVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria ou altera conjunto em RASCUNHO, com requisitos, grupos e disciplinas de regra; em conjunto ATIVO, só correção com motivo, sem mudar currículo, seleção automática nem critério, e com revisão (RC-R06, RC-R09).', '0.1.0', 1),
  ('RC.CONJUNTO.COPIAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Cria um conjunto em RASCUNHO copiando outro, como nova versão ou para outro currículo, com identificadores novos e seleção automática desligada; o de origem não muda (RC-R09).', '0.1.0', 1),
  ('RC.CONJUNTO.ATIVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Passa a ATIVO um RASCUNHO válido e com currículo, e inativa no mesmo batch o ATIVO da mesma habilitação e do mesmo currículo (RC-R08).', '0.1.0', 1),
  ('RC.CONJUNTO.INATIVAR', 'rc', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Passa um conjunto ATIVO a INATIVO; conjunto INATIVO não volta nem se edita (RC-R09).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'rc', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'rc' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'rc', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'rc' AND exige = 'PERFIL' AND natureza = 'LEITURA';
