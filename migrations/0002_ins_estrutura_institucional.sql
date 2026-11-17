-- =====================================================================
-- MIGRATION 0002_ins_estrutura_institucional.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/02_ins.sql (sha256 35d959b05ed606d909306aad1e5802d1ac09e14d071a5b56fb6ba522b6af16f7).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ins_tipos_unidade
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Tipos de unidade organizacional (por exemplo departamento, serviço, órgão colegiado, órgão externo). Domínio aberto: novo tipo entra por linha, sem mudar o esquema.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo. O legado não tem cadastro de unidades; as siglas aparecem soltas (abas PSA/PSC/PSE/PST da planilha das secretarias, coluna departamento de DISCIPLINAS, Setor de SERVIDORES, órgãos dos ofícios).
-- @consumidores ins_unidades.
-- @alteracao Inclusão e desativação pela operação INS.TIPO_UNIDADE.SALVAR.
-- @exclusao Nunca; tipo em desuso fica com ativo = 0.
CREATE TABLE ins_tipos_unidade (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código estável do tipo, em maiúsculas.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 120), -- N0 | Nome do tipo.
  descricao TEXT NULL CHECK (descricao IS NULL OR length(descricao) <= 500), -- N0 | Quando usar o tipo.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita novas unidades deste tipo.
);

-- @tabela ins_unidades
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Unidades organizacionais: departamentos e serviços do IPUSP, outras unidades da USP e órgãos externos que aparecem como destino ou origem. Substitui siglas digitadas em vários lugares por uma referência.
-- @classe N0
-- @retencao Permanente; unidade extinta recebe encerrada_em.
-- @origem Novo. Siglas do legado: PSA, PSC, PSE, PST (abas da planilha das secretarias), unidade_sigla e departamento de DISCIPLINAS, Setor de SERVIDORES. Nome por extenso nem sempre existe no legado (nome NULL até ser completado).
-- @consumidores pes_vinculos, ace_identidades (contas de setor), ace_atribuicoes, ec_disciplinas, gh_grupos, módulos futuros (ofícios).
-- @alteracao Operação INS.UNIDADE.SALVAR, auditada. Mudança de sigla é alteração da mesma linha (o id não muda).
-- @exclusao Nunca; encerramento por encerrada_em.
CREATE TABLE ins_unidades (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  sigla TEXT NOT NULL CHECK (length(sigla) BETWEEN 1 AND 40 AND sigla = trim(sigla)), -- N0 | Sigla usada nos sistemas (ex.: PSA).
  nome TEXT NULL CHECK (nome IS NULL OR length(nome) BETWEEN 2 AND 200), -- N0 | Nome por extenso; NULL enquanto não confirmado.
  ambito TEXT NOT NULL CHECK (ambito IN ('IPUSP', 'USP', 'EXTERNO')), -- N0 | IPUSP: unidade do Instituto; USP: outra unidade da USP; EXTERNO: órgão fora da USP.
  tipo_codigo TEXT NOT NULL REFERENCES ins_tipos_unidade (codigo), -- N0 | Tipo da unidade.
  unidade_superior_id TEXT NULL REFERENCES ins_unidades (id) CHECK (unidade_superior_id IS NULL OR unidade_superior_id <> id), -- N0 | Unidade a que esta pertence (ex.: departamento → Instituto).
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??'), -- N0 | Data de extinção ou de fim do uso.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da última alteração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1) -- N0 | Controle de concorrência otimista.
);
CREATE UNIQUE INDEX ins_unidades_sigla ON ins_unidades (ambito, sigla); -- Uma sigla por âmbito; impede duas grafias da mesma unidade.
CREATE INDEX ins_unidades_superior ON ins_unidades (unidade_superior_id); -- Chave estrangeira; hierarquia.
CREATE INDEX ins_unidades_tipo ON ins_unidades (tipo_codigo); -- Chave estrangeira.

-- @tabela ins_cursos
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Cursos de graduação atendidos pelo Serviço de Graduação.
-- @classe N0
-- @retencao Permanente.
-- @origem REGRAS_CURRICULARES (curso_codigo), Estrutura Curricular (aba Currículos, coluna Curso; código do currículo começa pelos 5 dígitos do curso).
-- @consumidores ins_habilitacoes, pes_vinculos_aluno, ec_curriculos, rc_conjuntos.
-- @alteracao Operação INS.CURSO.SALVAR, auditada.
-- @exclusao Nunca.
CREATE TABLE ins_cursos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  codigo_jupiter TEXT NULL UNIQUE CHECK (codigo_jupiter IS NULL OR (length(codigo_jupiter) BETWEEN 1 AND 10 AND codigo_jupiter NOT GLOB '*[^0-9]*')), -- N0 | Código do curso no Júpiter (5 dígitos no código de currículo da Estrutura).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 200), -- N0 | Nome do curso.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Unidade responsável pelo curso.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = curso sem novos ingressos nem pedidos.
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1) -- N0 | Concorrência otimista.
);
CREATE INDEX ins_cursos_unidade ON ins_cursos (unidade_id); -- Chave estrangeira.

-- @tabela ins_habilitacoes
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Habilitações de cada curso (Formação de Psicólogo(a), Bacharelado, Licenciatura). Referência única para pedidos, diplomas, regras curriculares e grade.
-- @classe N0
-- @retencao Permanente.
-- @origem HistoricoConfig.gs do Gerenciador de Diplomas (códigos "0", "100", "200"), Estrutura Curricular (código de habilitação de 4 dígitos dentro do currículo, ex.: 0100), aba Diplomas (grupos de colunas por habilitação), formulário de abertura de habilitação (Bacharelado em Psicologia, Licenciatura em Psicologia). Divergência de formato do código registrada em RISCOS_E_LACUNAS.md (L-07).
-- @consumidores pes (curso do aluno, indiretamente), exc, hab, col, dip, ec, rc, gh.
-- @alteracao Operação INS.HABILITACAO.SALVAR, auditada.
-- @exclusao Nunca.
CREATE TABLE ins_habilitacoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  curso_id TEXT NOT NULL REFERENCES ins_cursos (id), -- N0 | Curso a que a habilitação pertence.
  codigo_jupiter TEXT NULL CHECK (codigo_jupiter IS NULL OR (length(codigo_jupiter) = 4 AND codigo_jupiter NOT GLOB '*[^0-9]*')), -- N0 | Código da habilitação no Júpiter, sempre com 4 dígitos e os zeros à esquerda (DP-07, decidida pela D-041). As formas do legado (0, 100, 200) entram como equivalência na migração de dados, nunca nesta coluna.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 200), -- N0 | Nome oficial (ex.: Bacharelado em Psicologia).
  nome_curto TEXT NOT NULL CHECK (length(nome_curto) BETWEEN 2 AND 60), -- N0 | Rótulo curto usado nas telas e documentos (ex.: Bacharelado).
  ordem_principal INTEGER NULL CHECK (ordem_principal IS NULL OR (typeof(ordem_principal) = 'integer' AND ordem_principal >= 1)), -- N0 | Precedência para "tipo e semestre ideal principais" da disciplina: 1 = Psicólogo(a), 2 = Bacharelado, 3 = Licenciatura (regra EC-R06).
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)), -- N0 | 0 = não aceita novos pedidos.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1) -- N0 | Concorrência otimista.
);
CREATE UNIQUE INDEX ins_habilitacoes_codigo ON ins_habilitacoes (curso_id, codigo_jupiter) WHERE codigo_jupiter IS NOT NULL; -- Um código por curso. Índice parcial: suporte no D1 a confirmar no pacote P1 (alternativa em MODELO_LOGICO.md, seção 2.6).
CREATE UNIQUE INDEX ins_habilitacoes_ordem ON ins_habilitacoes (curso_id, ordem_principal) WHERE ordem_principal IS NOT NULL; -- A precedência não pode empatar.

-- @tabela ins_periodos_letivos
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Semestres letivos, usados como referência por janelas de serviço, colações, grades e pedidos. O identificador é o próprio semestre no formato AAAAS, que o legado já usa (Colação (AAAAS), PCG-AAAAS-NNNNN).
-- @classe N0
-- @retencao Permanente.
-- @origem PERIODOS (colunas M e N–Q), aba Diplomas (Colação AAAAS), nome do arquivo da planilha das secretarias, índice de grades anteriores (Semestre AAAA/S).
-- @consumidores ins_janelas, sol_solicitacoes, col_pedidos, dip_processos, gh_grades.
-- @alteracao Inclusão pela operação INS.PERIODO.SALVAR; as datas de retificação podem ser corrigidas.
-- @exclusao Nunca.
CREATE TABLE ins_periodos_letivos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 5 AND id NOT GLOB '*[^0-9]*' AND substr(id, 5, 1) IN ('1', '2')), -- N0 | Semestre no formato AAAAS (ex.: 20262 = 2º semestre de 2026).
  ano INTEGER NOT NULL CHECK (typeof(ano) = 'integer' AND ano BETWEEN 1900 AND 2200), -- N0 | Ano do semestre.
  semestre INTEGER NOT NULL CHECK (semestre IN (1, 2)), -- N0 | 1 ou 2.
  retificacao_inicio TEXT NULL CHECK (retificacao_inicio IS NULL OR retificacao_inicio GLOB '????-??-??'), -- N0 | Início do período de retificação de matrícula (PERIODOS, colunas N/P da linha da Exclusão).
  retificacao_fim TEXT NULL CHECK (retificacao_fim IS NULL OR retificacao_fim GLOB '????-??-??'), -- N0 | Fim do período de retificação (PERIODOS, colunas O/Q).
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (id = CAST(ano AS TEXT) || CAST(semestre AS TEXT)),
  CHECK (retificacao_inicio IS NULL OR retificacao_fim IS NULL OR retificacao_inicio <= retificacao_fim)
);

-- @tabela ins_servicos
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Serviços oferecidos a alunos com período de abertura (cada linha da planilha PERIODOS): regime sazonal ou contínuo, módulo que atende e, enquanto o serviço não estiver na plataforma, o endereço externo.
-- @classe N0
-- @retencao Permanente; serviço encerrado fica com ativo = 0.
-- @origem PERIODOS, colunas A (Indicador), B (Link) e C (Tipo). O indicador textual do legado vira nome_legado, usado só para a migração.
-- @consumidores ins_janelas, envio de pedidos (o tipo acha o serviço pelo seu módulo, INS-R06), painel do aluno (cards), painel da equipe.
-- @alteracao Operação INS.SERVICO.SALVAR, auditada. Dado de cada ambiente: nenhuma migration do esquema grava serviço (ADR-B009); na produção, a migração do legado os cria a partir da PERIODOS. A virada de um serviço para a plataforma é trocar o endereço externo pelo módulo.
-- @exclusao Nunca.
CREATE TABLE ins_servicos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código estável do serviço.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 200), -- N0 | Nome mostrado ao aluno.
  nome_legado TEXT NULL UNIQUE CHECK (nome_legado IS NULL OR length(nome_legado) BETWEEN 3 AND 200), -- N0 | Texto da coluna Indicador de PERIODOS (chave de correspondência na migração).
  regime TEXT NOT NULL CHECK (regime IN ('SAZONAL', 'CONTINUO')), -- N0 | SAZONAL: só dentro de uma janela; CONTINUO: aberto enquanto ativo.
  modulo_codigo TEXT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo da plataforma que atende o serviço (no máximo um serviço por módulo); NULL enquanto atendido fora dela.
  endereco_externo TEXT NULL CHECK (endereco_externo IS NULL OR (endereco_externo GLOB 'https://*' AND length(endereco_externo) <= 500)), -- N0 | Endereço do formulário ainda fora da plataforma (dado operacional; nunca no Git).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = card oculto e pedidos recusados.
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (modulo_codigo IS NULL OR endereco_externo IS NULL)
);
CREATE UNIQUE INDEX ins_servicos_modulo ON ins_servicos (modulo_codigo) WHERE modulo_codigo IS NOT NULL; -- Um serviço por módulo: é por ele que o envio de um pedido acha a janela do tipo (INS-R06).

-- @tabela ins_janelas
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Janelas de abertura de um serviço sazonal em um semestre. Uma linha por serviço e semestre, preservando o histórico que a planilha PERIODOS perde ao ser regravada.
-- @classe N0
-- @retencao Permanente.
-- @origem PERIODOS, colunas D–K (data e hora de abertura e fechamento por semestre) e M (semestre da colação). Comparação inclusiva nas duas pontas no legado (agora >= abertura e agora <= fechamento), regra INS-R02.
-- @consumidores sol_solicitacoes (prazo conferido no recebimento), painel do aluno, painel da equipe.
-- @alteracao Operação INS.JANELA.SALVAR (perfil ADMINISTRADOR de ins), auditada com antes e depois.
-- @exclusao Permitida só antes de qualquer pedido referenciar a janela (a chave estrangeira impede depois).
CREATE TABLE ins_janelas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  servico_codigo TEXT NOT NULL REFERENCES ins_servicos (codigo), -- N0 | Serviço aberto.
  periodo_letivo_id TEXT NOT NULL REFERENCES ins_periodos_letivos (id), -- N0 | Semestre de referência (na colação, o semestre da colação, que pode diferir do semestre em que a janela abre).
  abre_em TEXT NOT NULL CHECK (abre_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Abertura (UTC); vale a partir deste instante, inclusive.
  fecha_em TEXT NOT NULL CHECK (fecha_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Fechamento (UTC); vale até este instante, inclusive.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do cadastro (UTC).
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da última alteração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (abre_em < fecha_em)
);
CREATE UNIQUE INDEX ins_janelas_servico_periodo ON ins_janelas (servico_codigo, periodo_letivo_id); -- Uma janela por serviço e semestre (invariante INS-R03).
CREATE INDEX ins_janelas_periodo ON ins_janelas (periodo_letivo_id); -- Chave estrangeira.
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0002_ins_estrutura_institucional.sql', 'ins', 'CRIACAO', 0, 'Cria o módulo ins (Institucional) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/02_ins.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6f57284d60586aeea55aa06ffb32686a9fb2b599f3ecb73bacfcd6441e2f17e4');
