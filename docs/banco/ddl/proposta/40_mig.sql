-- =====================================================================
-- PROPOSTA DE DDL — NÃO EXECUTAR EM NENHUM BANCO
-- GRADIP Plataforma · docs/banco · rodada 1 (12/11/2026)
-- Módulo mig (Migração do legado) · camada TRANSVERSAL
-- Estado: PROPOSTO. Futura migration: 0040_mig_migracao_legado.sql
-- Linhagem da carga das planilhas (MIG-R03): de qual fonte, lote e
-- linha veio cada registro, sem copiar o conteúdo da linha. Dado
-- ambíguo vira divergência para decisão humana (MIG-R04); correção
-- silenciosa é proibida (MIG-R01). A preparação dos dados brutos fica
-- fora deste banco (DP-18); aqui só ficam metadados, contagens e
-- linhagem. Nenhum dado real é carregado nesta rodada.
-- =====================================================================

-- @tabela mig_fontes
-- @dominio Migração
-- @modulo mig
-- @finalidade Catálogo das fontes do legado que podem ser migradas: planilha (pela chave lógica do ID_INDEX) e aba, como as colunas são lidas e o módulo de destino.
-- @classe N0
-- @retencao Permanente (documenta de onde vieram os dados).
-- @origem INVENTARIO_LEGADO.md (chaves do ID_INDEX e abas). Os IDs reais das planilhas não ficam aqui nem no Git: o adaptador os resolve pelo ID_INDEX.
-- @consumidores mig_lotes, relatórios de migração.
-- @alteracao MIG.FONTE.SALVAR.
-- @exclusao Nunca; fonte que não será migrada fica com ativa = 0.
CREATE TABLE mig_fontes (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 80 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código da fonte (ex.: ABERTURA_HABILITACOES_RESPOSTAS_2).
  chave_id_index TEXT NOT NULL CHECK (length(chave_id_index) BETWEEN 3 AND 80 AND chave_id_index NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Chave lógica no ID_INDEX do legado (ex.: ABERTURA_HABILITACOES).
  tipo_recurso TEXT NOT NULL CHECK (tipo_recurso IN ('PLANILHA', 'PASTA', 'DOCUMENTO')), -- N0 | Tipo do recurso no Drive.
  aba TEXT NULL CHECK (aba IS NULL OR length(aba) BETWEEN 1 AND 100), -- N0 | Título da aba lida; NULL quando a fonte é a pasta ou o arquivo inteiro.
  leitura_colunas TEXT NULL CHECK (leitura_colunas IS NULL OR leitura_colunas IN ('TITULO', 'POSICAO')), -- N0 | Como o legado lê as colunas: pelo título ou pela posição (posição é risco, L-06).
  modulo_destino_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo que recebe os dados.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 500), -- N0 | O que a fonte contém.
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)), -- N0 | 0 = não será migrada (arquivada ou só indexada).
  UNIQUE (chave_id_index, aba)
);
CREATE INDEX mig_fontes_modulo ON mig_fontes (modulo_destino_codigo); -- Chave estrangeira.

-- @tabela mig_lotes
-- @dominio Migração
-- @modulo mig
-- @finalidade Cada passada de migração sobre uma fonte: diagnóstico (só lê e conta), ensaio (grava num banco de ensaio) ou execução (grava no banco de destino), com o resumo do instantâneo lido.
-- @classe N1
-- @retencao Permanente.
-- @origem Padrão do legado para migrações (diagnóstico, simulação e execução explícita: migração do Registro ID das habilitações, migrarDisciplinasParaBaseUnica).
-- @consumidores mig_origens, mig_divergencias, relatório de aceite da migração.
-- @alteracao MIG.LOTE.EXECUTAR (inclui e encerra o lote).
-- @exclusao Não.
CREATE TABLE mig_lotes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  fonte_codigo TEXT NOT NULL REFERENCES mig_fontes (codigo), -- N0 | Fonte lida.
  modo TEXT NOT NULL CHECK (modo IN ('DIAGNOSTICO', 'ENSAIO', 'EXECUCAO')), -- N0 | DIAGNOSTICO não grava dados de domínio; ENSAIO só no banco de ensaio (DP-18); EXECUCAO no banco de destino.
  fonte_sha256 TEXT NOT NULL CHECK (length(fonte_sha256) = 64 AND fonte_sha256 NOT GLOB '*[^0-9a-f]*'), -- N1 | SHA-256 do arquivo exportado da fonte que o lote leu (identifica o instantâneo sem guardá-lo).
  fonte_exportada_em TEXT NOT NULL CHECK (fonte_exportada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da exportação lida (UTC).
  regras TEXT NULL CHECK (regras IS NULL OR length(regras) <= 500), -- N0 | Regras aplicadas na transformação (ex.: MIG-R01, MIG-R05, PES-R03).
  substitui_lote_id TEXT NULL REFERENCES mig_lotes (id) CHECK (substitui_lote_id IS NULL OR substitui_lote_id <> id), -- N1 | Lote anterior da mesma fonte que este refaz.
  estado TEXT NOT NULL CHECK (estado IN ('EM_ANDAMENTO', 'CONCLUIDO', 'INTERROMPIDO', 'FALHOU')), -- N1 | Situação.
  linhas_lidas INTEGER NOT NULL DEFAULT 0 CHECK (typeof(linhas_lidas) = 'integer' AND linhas_lidas >= 0), -- N1 | Linhas da fonte lidas.
  linhas_gravadas INTEGER NOT NULL DEFAULT 0 CHECK (typeof(linhas_gravadas) = 'integer' AND linhas_gravadas >= 0), -- N1 | Linhas que viraram registros.
  linhas_ignoradas INTEGER NOT NULL DEFAULT 0 CHECK (typeof(linhas_ignoradas) = 'integer' AND linhas_ignoradas >= 0), -- N1 | Linhas que não são registro pela regra do legado (ex.: sem Nome, HAB-R02).
  divergencias INTEGER NOT NULL DEFAULT 0 CHECK (typeof(divergencias) = 'integer' AND divergencias >= 0), -- N1 | Divergências abertas pelo lote.
  iniciado_em TEXT NOT NULL CHECK (iniciado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início (UTC).
  concluido_em TEXT NULL CHECK (concluido_em IS NULL OR concluido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim (UTC).
  executado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem rodou o lote.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 1000), -- N1 | Notas do lote, sem dado pessoal.
  CHECK ((estado = 'EM_ANDAMENTO') = (concluido_em IS NULL)),
  CHECK (modo <> 'DIAGNOSTICO' OR linhas_gravadas = 0)
);
CREATE INDEX mig_lotes_fonte ON mig_lotes (fonte_codigo, iniciado_em); -- Chave estrangeira; lotes de uma fonte em ordem.
CREATE INDEX mig_lotes_substitui ON mig_lotes (substitui_lote_id) WHERE substitui_lote_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX mig_lotes_executado_por ON mig_lotes (executado_por_pessoa_id); -- Chave estrangeira.
CREATE UNIQUE INDEX mig_lotes_execucao_unica ON mig_lotes (fonte_codigo, fonte_sha256) WHERE modo = 'EXECUCAO' AND estado = 'CONCLUIDO'; -- Uma execução concluída por instantâneo da fonte: repetir a mesma execução é recusado (MIG-R06).
CREATE UNIQUE INDEX mig_lotes_em_andamento ON mig_lotes (fonte_codigo) WHERE estado = 'EM_ANDAMENTO'; -- Um lote em andamento por fonte: dois lotes nunca gravam a mesma fonte ao mesmo tempo (MIG-R06).

-- @tabela mig_origens
-- @dominio Migração
-- @modulo mig
-- @finalidade Linhagem: cada registro migrado aponta o lote e a linha da fonte de onde veio (MIG-R03). Um registro pode vir de várias linhas (ex.: um pedido da Exclusão com uma linha por disciplina) e uma linha pode gerar vários registros.
-- @classe N1
-- @retencao Permanente (enquanto o registro existir; prazos de DP-11).
-- @origem Gerada pelo próprio lote.
-- @consumidores Conferência e aceite da migração, investigação de divergências.
-- @alteracao Só inclusão.
-- @exclusao Não.
CREATE TABLE mig_origens (
  id INTEGER PRIMARY KEY, -- N1 | Número sequencial.
  lote_id TEXT NOT NULL REFERENCES mig_lotes (id), -- N1 | Lote que gravou o registro.
  tabela_destino TEXT NOT NULL CHECK (length(tabela_destino) BETWEEN 4 AND 64 AND tabela_destino NOT GLOB '*[^a-z0-9_]*'), -- N0 | Tabela do registro gravado (referência polimórfica de infraestrutura, MODELO_LOGICO.md §2.9).
  registro_id TEXT NOT NULL CHECK (length(registro_id) BETWEEN 1 AND 64), -- N1 | Chave do registro gravado.
  linha_origem INTEGER NULL CHECK (linha_origem IS NULL OR (typeof(linha_origem) = 'integer' AND linha_origem >= 1)), -- N1 | Número da linha na aba de origem; NULL quando o registro foi derivado de várias linhas sem uma principal.
  chave_origem TEXT NULL CHECK (chave_origem IS NULL OR length(chave_origem) BETWEEN 1 AND 100), -- N1 | Identificador do registro na fonte (Registro ID, Pedido ID, protocolo). Nunca Nº USP, e-mail ou nome.
  gravado_em TEXT NOT NULL CHECK (gravado_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC).
);
CREATE INDEX mig_origens_registro ON mig_origens (tabela_destino, registro_id); -- De onde veio um registro.
CREATE INDEX mig_origens_lote ON mig_origens (lote_id, linha_origem); -- Chave estrangeira; o que um lote gravou.

CREATE TRIGGER mig_origens_sem_alteracao BEFORE UPDATE ON mig_origens
BEGIN
  SELECT RAISE(ABORT, 'mig_origens aceita só inclusão');
END;

CREATE TRIGGER mig_origens_sem_exclusao BEFORE DELETE ON mig_origens
BEGIN
  SELECT RAISE(ABORT, 'mig_origens aceita só inclusão');
END;

-- @tabela mig_divergencias
-- @dominio Migração
-- @modulo mig
-- @finalidade Problemas que a migração não resolve sozinha (MIG-R04): código de disciplina desconhecido, pessoa não encontrada ou ambígua, valor fora do domínio, duplicidade, conflito entre fontes. Cada uma exige decisão registrada (MIG-R01).
-- @classe N1
-- @retencao Permanente.
-- @origem Gerada pelo lote. Não copia o valor da célula: aponta fonte, linha e coluna, e a equipe consulta a planilha arquivada (minimização).
-- @consumidores Equipe da migração, relatório de aceite.
-- @alteracao MIG.DIVERGENCIA.RESOLVER.
-- @exclusao Não.
CREATE TABLE mig_divergencias (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  lote_id TEXT NOT NULL REFERENCES mig_lotes (id), -- N1 | Lote que encontrou.
  linha_origem INTEGER NULL CHECK (linha_origem IS NULL OR (typeof(linha_origem) = 'integer' AND linha_origem >= 1)), -- N1 | Linha na aba de origem.
  coluna_origem TEXT NULL CHECK (coluna_origem IS NULL OR length(coluna_origem) BETWEEN 1 AND 120), -- N0 | Título (ou letra) da coluna.
  chave_origem TEXT NULL CHECK (chave_origem IS NULL OR length(chave_origem) BETWEEN 1 AND 100), -- N1 | Identificador do registro na fonte, quando houver.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Tipo (ex.: DISCIPLINA_DESCONHECIDA, PESSOA_NAO_ENCONTRADA, PESSOA_AMBIGUA, VALOR_FORA_DO_DOMINIO, DUPLICIDADE, CONFLITO_ENTRE_FONTES).
  regra_codigo TEXT NULL CHECK (regra_codigo IS NULL OR (length(regra_codigo) BETWEEN 6 AND 12 AND regra_codigo GLOB '[A-Z]*-R[0-9]*')), -- N0 | Regra envolvida (ex.: PES-R03).
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 1000), -- N1 | O que foi encontrado, sem dado pessoal.
  estado TEXT NOT NULL CHECK (estado IN ('ABERTA', 'RESOLVIDA', 'ACEITA')), -- N1 | RESOLVIDA = corrigida com decisão registrada; ACEITA = segue como está, com justificativa.
  resolucao TEXT NULL CHECK (resolucao IS NULL OR length(resolucao) <= 1000), -- N1 | Decisão tomada, sem dado pessoal.
  resolvida_em TEXT NULL CHECK (resolvida_em IS NULL OR resolvida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  resolvida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem decidiu.
  tabela_destino TEXT NULL CHECK (tabela_destino IS NULL OR (length(tabela_destino) BETWEEN 4 AND 64 AND tabela_destino NOT GLOB '*[^a-z0-9_]*')), -- N0 | Tabela do registro afetado pela decisão, se houver.
  registro_id TEXT NULL CHECK (registro_id IS NULL OR length(registro_id) BETWEEN 1 AND 64), -- N1 | Registro afetado.
  CHECK ((estado = 'ABERTA') = (resolvida_em IS NULL)),
  CHECK (estado = 'ABERTA' OR (resolvida_por_pessoa_id IS NOT NULL AND resolucao IS NOT NULL)),
  CHECK ((tabela_destino IS NULL) = (registro_id IS NULL))
);
CREATE INDEX mig_divergencias_lote ON mig_divergencias (lote_id, estado); -- Chave estrangeira; abertas de um lote.
CREATE INDEX mig_divergencias_abertas ON mig_divergencias (codigo) WHERE estado = 'ABERTA'; -- Fila de decisões por tipo.
CREATE INDEX mig_divergencias_resolvida_por ON mig_divergencias (resolvida_por_pessoa_id) WHERE resolvida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela mig_equivalencias
-- @dominio Migração
-- @modulo mig
-- @finalidade Tabela de equivalência de valores de texto do legado para códigos e chaves da plataforma (ex.: "Bacharelado em Psicologia" → habilitação; "Concluído" → CONCLUIDO; "Segunda-Feira" → SEG). Só para domínios sem dado pessoal: pessoas são encontradas pelas regras de PES-R03 no ensaio, nunca por tabela de nomes.
-- @classe N0
-- @retencao Permanente.
-- @origem Levantamento dos valores distintos de cada coluna no diagnóstico.
-- @consumidores Lotes de migração.
-- @alteracao MIG.EQUIVALENCIA.SALVAR.
-- @exclusao Não; equivalência errada é corrigida e o lote refeito (substitui_lote_id).
CREATE TABLE mig_equivalencias (
  dominio TEXT NOT NULL CHECK (length(dominio) BETWEEN 3 AND 60 AND dominio NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Domínio (ex.: HABILITACAO_TEXTO, SITUACAO_HAB, DIA_SEMANA).
  valor_legado_normalizado TEXT NOT NULL CHECK (length(valor_legado_normalizado) BETWEEN 1 AND 500 AND valor_legado_normalizado = lower(trim(valor_legado_normalizado))), -- N0 | Valor do legado normalizado (minúsculas, sem espaço nas pontas).
  valor_legado_exemplo TEXT NOT NULL CHECK (length(valor_legado_exemplo) BETWEEN 1 AND 500), -- N0 | O valor como apareceu.
  valor_plataforma TEXT NOT NULL CHECK (length(valor_plataforma) BETWEEN 1 AND 64), -- N0 | Código ou chave na plataforma.
  observacao TEXT NULL CHECK (observacao IS NULL OR length(observacao) <= 500), -- N0 | Justificativa.
  definida_em TEXT NOT NULL CHECK (definida_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  definida_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  PRIMARY KEY (dominio, valor_legado_normalizado)
);
CREATE INDEX mig_equivalencias_definida_por ON mig_equivalencias (definida_por_pessoa_id); -- Chave estrangeira.

-- @seed operações e perfis do módulo mig.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('mig', 'LEITOR', 'Leitor da migração', 'Acompanha lotes, linhagem e divergências.', 1),
  ('mig', 'ADMINISTRADOR', 'Responsável pela migração', 'Executa lotes, define equivalências e decide divergências.', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('MIG.LOTES.CONSULTAR', 'mig', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Lotes, contagens, linhagem e divergências (sem dado pessoal).', '0.1.0', 1),
  ('MIG.FONTE.SALVAR', 'mig', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cadastra ou desativa uma fonte do legado.', '0.1.0', 1),
  ('MIG.LOTE.EXECUTAR', 'mig', 'MANUTENCAO', 'PERFIL', 'ALTA', 0, 'Roda um lote em modo diagnóstico, ensaio ou execução; execução só com o aceite registrado do ensaio.', '0.1.0', 1),
  ('MIG.EQUIVALENCIA.SALVAR', 'mig', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Define a equivalência de um valor de texto do legado.', '0.1.0', 1),
  ('MIG.DIVERGENCIA.RESOLVER', 'mig', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Resolve ou aceita uma divergência com decisão registrada (MIG-R01).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'mig', 'ADMINISTRADOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'mig' AND exige = 'PERFIL';
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT 'mig', 'LEITOR', codigo FROM ace_operacoes WHERE modulo_codigo = 'mig' AND exige = 'PERFIL' AND natureza = 'LEITURA';
