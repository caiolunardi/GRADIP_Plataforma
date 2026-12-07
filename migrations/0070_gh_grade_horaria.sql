-- =====================================================================
-- MIGRATION 0070_gh_grade_horaria.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/70_gh.sql (sha256 a2a5d97d5aac35816804bfaa91e8debe3aec4125c832df324f03eda00d8f7aba).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- A proposta 30_gh.sql (rodada 1, 13/11/2026) continua documentação de
-- domínio e não é aplicada. Estas tabelas seguem o guia de fluxo e
-- contratos decidido pelo Caio: uma turma por teórica (§6), encontros
-- semanais (§9.3), ficha compartilhada pelos ministrantes (§9.7),
-- entrega por departamento somente leitura depois do envio (§4) e aval
-- por departamento representado nas 470 (§9.10).
UPDATE sis_modulos SET estado = 'EM_DESENVOLVIMENTO', descricao = 'Grade de cada semestre: preparação pela Graduação, preenchimento pelos docentes, conferência e envio pelas secretarias, consolidação pela Graduação. Primeiro recorte: disciplinas teóricas.' WHERE codigo = 'gh';

-- @tabela gh_ciclos
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade Um ciclo de elaboração da grade por semestre letivo: preparação pela Graduação, liberação com prazo de envio e prorrogação.
-- @classe N1
-- @retencao Permanente (é a referência dos horários do mesmo semestre do ano seguinte).
-- @origem GH.CICLO.CRIAR, a partir da Estrutura Curricular do semestre (§6). Os horários das obrigatórias podem vir do ciclo do mesmo semestre do ano anterior.
-- @consumidores Telas do docente, da secretaria e da Graduação; operações GH.*.
-- @alteracao Liberação e prorrogação pela Graduação; revisao aumenta a cada mudança nas turmas, encontros, ministrantes, entregas e avais.
-- @exclusao Não.
CREATE TABLE gh_ciclos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  periodo_letivo_id TEXT NOT NULL UNIQUE REFERENCES ins_periodos_letivos (id), -- N0 | Semestre letivo do ciclo (AAAAS); um ciclo por semestre.
  situacao TEXT NOT NULL DEFAULT 'PREPARACAO' CHECK (situacao IN ('PREPARACAO', 'LIBERADO')), -- N0 | Preparação pela Graduação ou liberado aos departamentos.
  prazo_envio TEXT NULL CHECK (prazo_envio IS NULL OR prazo_envio GLOB '????-??-??T??:??:??.???Z'), -- N0 | Fim do prazo de envio departamental (UTC); a Graduação pode prorrogar.
  liberado_em TEXT NULL CHECK (liberado_em IS NULL OR liberado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Primeira liberação (UTC).
  liberado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem liberou.
  horarios_de_ciclo_id TEXT NULL REFERENCES gh_ciclos (id), -- N0 | Ciclo do mesmo semestre do ano anterior de onde vieram os horários das obrigatórias, quando houve.
  revisao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(revisao) = 'integer' AND revisao >= 1), -- N0 | Aumenta a cada mudança no ciclo; o envio departamental confere a revisão lida.
  revisao_fixos INTEGER NOT NULL DEFAULT 1 CHECK (typeof(revisao_fixos) = 'integer' AND revisao_fixos >= 1), -- N0 | Aumenta quando muda o horário ou a modalidade de uma obrigatória do Psicólogo; a gravação de optativa confere a revisão lida.
  criado_em TEXT NOT NULL CHECK (criado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da criação (UTC).
  criado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem criou.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista da liberação e da prorrogação.
  CHECK (situacao = 'PREPARACAO' OR (prazo_envio IS NOT NULL AND liberado_em IS NOT NULL)),
  CHECK (horarios_de_ciclo_id IS NULL OR horarios_de_ciclo_id <> id)
);
CREATE INDEX gh_ciclos_liberado_por ON gh_ciclos (liberado_por_pessoa_id) WHERE liberado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_ciclos_criado_por ON gh_ciclos (criado_por_pessoa_id) WHERE criado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_ciclos_horarios_de ON gh_ciclos (horarios_de_ciclo_id) WHERE horarios_de_ciclo_id IS NOT NULL; -- Chave estrangeira.

-- @tabela gh_turmas
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade A turma de uma disciplina no ciclo, com a ficha compartilhada pelos ministrantes: oferta, horários em encontros, vagas por público, marcação de vagas conforme o oferecimento anterior e "turma aberta" no Júpiter.
-- @classe N1
-- @retencao Permanente.
-- @origem GH.CICLO.CRIAR copia da Estrutura Curricular o código, o nome, o grupo, o tipo e o semestre ideal (Formação de Psicólogo como referência, §9.1) e os créditos-aula. A ficha é preenchida pelos ministrantes, conferida pela secretaria e corrigida pela Graduação.
-- @consumidores Telas do docente, da secretaria e da Graduação; grade visual do ciclo.
-- @alteracao Pelos ministrantes e pela secretaria até o envio do departamento; depois, só pela Graduação (§4).
-- @exclusao Não.
CREATE TABLE gh_turmas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  ciclo_id TEXT NOT NULL REFERENCES gh_ciclos (id), -- N0 | Ciclo.
  disciplina_id TEXT NOT NULL REFERENCES ec_disciplinas (id), -- N0 | Disciplina da Estrutura Curricular.
  numero INTEGER NOT NULL DEFAULT 1 CHECK (typeof(numero) = 'integer' AND numero BETWEEN 1 AND 99), -- N0 | Turma da disciplina no ciclo; teórica tem uma (§6). Turmas paralelas continuam em aberto.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 3 AND 12), -- N0 | Código da disciplina na criação do ciclo.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 400), -- N0 | Nome da disciplina na criação do ciclo (com a observação da grade).
  grupo TEXT NOT NULL CHECK (grupo IN ('PSA', 'PSC', 'PSE', 'PST', 'INTER', 'OUTRAS')), -- N0 | Grupo da preparação da Estrutura (B10): departamento, interdepartamental 470 ou outras unidades.
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento dono (PSA, PSC, PSE, PST); NULL nas 470 e nas de outras unidades.
  modalidade TEXT NULL CHECK (modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')), -- N0 | Marcada pela Graduação antes de liberar; NULL = ainda não marcada.
  tipo TEXT NULL CHECK (tipo IS NULL OR tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Tipo de referência (Psicólogo, depois Bacharelado, depois Licenciatura).
  periodo_ideal INTEGER NULL CHECK (periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)), -- N0 | Semestre ideal de referência, para exibir e filtrar.
  tipo_psicologo TEXT NULL CHECK (tipo_psicologo IS NULL OR tipo_psicologo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')), -- N0 | Tipo na Formação de Psicólogo; NULL = não está no Psicólogo.
  periodo_psicologo INTEGER NULL CHECK (periodo_psicologo IS NULL OR (typeof(periodo_psicologo) = 'integer' AND periodo_psicologo BETWEEN 1 AND 20)), -- N0 | Semestre ideal no Psicólogo; usado no conflito (§9.1).
  creditos_aula INTEGER NULL CHECK (creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)), -- N0 | Créditos-aula: horas semanais da aula (§9.1).
  oferta TEXT NULL CHECK (oferta IS NULL OR oferta IN ('OFERECIDA', 'NAO_OFERECIDA')), -- N0 | Optativa: será ou não oferecida; NULL = sem resposta. Obrigatória: sempre OFERECIDA (§9.6).
  justificativa TEXT NULL CHECK (justificativa IS NULL OR length(justificativa) BETWEEN 1 AND 2000), -- N1 | Motivo da não oferta, levado à CG (§9.6).
  encontros_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(encontros_json) AND json_type(encontros_json) = 'array' AND json_array_length(encontros_json) <= 5 AND length(encontros_json) <= 400), -- N0 | Encontros semanais: [{dia 1–5, inicio, fim em minutos}] (§9.3).
  vagas_psicologia INTEGER NULL CHECK (vagas_psicologia IS NULL OR (typeof(vagas_psicologia) = 'integer' AND vagas_psicologia BETWEEN 0 AND 999)), -- N0 | Vagas para alunos de Psicologia; NULL = não informado (não é zero).
  vagas_fora INTEGER NULL CHECK (vagas_fora IS NULL OR (typeof(vagas_fora) = 'integer' AND vagas_fora BETWEEN 0 AND 999)), -- N0 | Vagas para alunos de fora.
  vagas_intercambistas INTEGER NULL CHECK (vagas_intercambistas IS NULL OR (typeof(vagas_intercambistas) = 'integer' AND vagas_intercambistas BETWEEN 0 AND 999)), -- N0 | Vagas para intercambistas.
  vagas_sessenta INTEGER NULL CHECK (vagas_sessenta IS NULL OR (typeof(vagas_sessenta) = 'integer' AND vagas_sessenta BETWEEN 0 AND 999)), -- N0 | Vagas para o Programa 60+.
  vagas_conforme_anterior INTEGER NOT NULL DEFAULT 0 CHECK (vagas_conforme_anterior IN (0, 1)), -- N0 | "Definir vagas conforme oferecimento anterior": só marcação; os campos de vagas ficam vazios (§9.4).
  vagas_registradas_em TEXT NULL CHECK (vagas_registradas_em IS NULL OR vagas_registradas_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando a Graduação registrou as vagas de uma turma marcada (§9.4).
  vagas_registradas_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou essas vagas.
  excecao_cg INTEGER NOT NULL DEFAULT 0 CHECK (excecao_cg IN (0, 1)), -- N0 | Aula na segunda à tarde autorizada pela CG; só a Graduação marca (§9.9).
  excecao_cg_registro TEXT NULL CHECK (excecao_cg_registro IS NULL OR length(excecao_cg_registro) BETWEEN 1 AND 300), -- N1 | Referência da autorização da CG (texto livre da Graduação).
  turma_aberta INTEGER NOT NULL DEFAULT 0 CHECK (turma_aberta IN (0, 1)), -- N0 | Graduação já lançou a turma no Júpiter (§2).
  turma_aberta_em TEXT NULL CHECK (turma_aberta_em IS NULL OR turma_aberta_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando marcou.
  turma_aberta_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem marcou.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista: avisa antes de sobrescrever a alteração de outra pessoa (§9.7).
  versao_departamental INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao_departamental) = 'integer' AND versao_departamental >= 1), -- N0 | Aumenta só com mudança feita por docente ou secretaria; o aval da 470 é sobre ela (§9.10).
  alterada_em TEXT NOT NULL CHECK (alterada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última alteração (UTC).
  alterada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem alterou por último.
  UNIQUE (ciclo_id, disciplina_id, numero),
  CHECK (tipo IS NOT 'OBRIGATORIA' OR oferta IS NOT 'NAO_OFERECIDA'),
  CHECK (justificativa IS NULL OR oferta = 'NAO_OFERECIDA'),
  CHECK (vagas_conforme_anterior = 0 OR (vagas_psicologia IS NULL AND vagas_fora IS NULL AND vagas_intercambistas IS NULL AND vagas_sessenta IS NULL)),
  CHECK (turma_aberta = 0 OR vagas_conforme_anterior = 0),
  CHECK ((turma_aberta = 1) = (turma_aberta_em IS NOT NULL)),
  CHECK (excecao_cg = 1 OR excecao_cg_registro IS NULL),
  CHECK ((grupo IN ('PSA', 'PSC', 'PSE', 'PST')) OR departamento_id IS NULL)
);
CREATE INDEX gh_turmas_disciplina ON gh_turmas (disciplina_id); -- Chave estrangeira.
CREATE INDEX gh_turmas_departamento ON gh_turmas (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira; turmas de um departamento.
CREATE INDEX gh_turmas_grupo ON gh_turmas (ciclo_id, grupo); -- Interdepartamentais e outras unidades do ciclo.
CREATE INDEX gh_turmas_vagas_por ON gh_turmas (vagas_registradas_por_pessoa_id) WHERE vagas_registradas_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_turmas_aberta_por ON gh_turmas (turma_aberta_por_pessoa_id) WHERE turma_aberta_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_turmas_alterada_por ON gh_turmas (alterada_por_pessoa_id) WHERE alterada_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela gh_ministrantes
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade Docente que se declarou ministrante da turma (ou que a secretaria registrou), com o departamento do vínculo docente no momento: dá o direito de editar a ficha (§9.7) e define os departamentos que conferem a 470 (§9.10).
-- @classe N1
-- @retencao Permanente.
-- @origem GH.PARTICIPACAO.SALVAR (o próprio docente), GH.MINISTRANTE.SALVAR (secretaria do departamento) e GH.TURMA.SALVAR (Graduação).
-- @consumidores Fichas, conferência, avais das 470, lista para o lançamento no Júpiter.
-- @alteracao A retirada marca retirada_em; não apaga a linha.
-- @exclusao Não.
CREATE TABLE gh_ministrantes (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  turma_id TEXT NOT NULL REFERENCES gh_turmas (id), -- N0 | Turma.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Docente.
  departamento_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Departamento do vínculo docente na declaração.
  declarado_em TEXT NOT NULL CHECK (declarado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  declarado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou (o próprio docente, a secretaria ou a Graduação).
  retirado_em TEXT NULL CHECK (retirado_em IS NULL OR retirado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Retirada da declaração (UTC); NULL = vigente.
  retirado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem retirou.
  CHECK ((retirado_em IS NULL) = (retirado_por_pessoa_id IS NULL))
);
CREATE UNIQUE INDEX gh_ministrantes_vigente ON gh_ministrantes (turma_id, pessoa_id) WHERE retirado_em IS NULL; -- Uma declaração vigente por docente e turma.
CREATE INDEX gh_ministrantes_turma ON gh_ministrantes (turma_id); -- Chave estrangeira.
CREATE INDEX gh_ministrantes_pessoa ON gh_ministrantes (pessoa_id); -- Chave estrangeira; turmas de um docente.
CREATE INDEX gh_ministrantes_departamento ON gh_ministrantes (departamento_id) WHERE departamento_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_ministrantes_declarado_por ON gh_ministrantes (declarado_por_pessoa_id) WHERE declarado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX gh_ministrantes_retirado_por ON gh_ministrantes (retirado_por_pessoa_id) WHERE retirado_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela gh_entregas
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade Envio da grade conferida de um departamento à Graduação. Depois dele, a entrega fica somente para leitura para a secretaria e os docentes do departamento (§4).
-- @classe N1
-- @retencao Permanente.
-- @origem GH.ENTREGA.ENVIAR, só pela secretaria do departamento, dentro do prazo e sem pendências (§9.4).
-- @consumidores Consolidação pela Graduação; trava de edição do departamento.
-- @alteracao Não.
-- @exclusao Não.
CREATE TABLE gh_entregas (
  ciclo_id TEXT NOT NULL REFERENCES gh_ciclos (id), -- N0 | Ciclo.
  departamento_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Departamento que enviou.
  enviada_em TEXT NOT NULL CHECK (enviada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante do envio (UTC).
  enviada_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Secretaria que enviou.
  revisao_ciclo INTEGER NOT NULL CHECK (typeof(revisao_ciclo) = 'integer' AND revisao_ciclo >= 1), -- N0 | Revisão do ciclo conferida no envio.
  turmas INTEGER NOT NULL CHECK (typeof(turmas) = 'integer' AND turmas >= 0), -- N0 | Turmas do departamento entregues (contagem do resumo).
  PRIMARY KEY (ciclo_id, departamento_id)
);
CREATE INDEX gh_entregas_departamento ON gh_entregas (departamento_id); -- Chave estrangeira.
CREATE INDEX gh_entregas_por ON gh_entregas (enviada_por_pessoa_id); -- Chave estrangeira.

-- @tabela gh_avais
-- @dominio Planejamento e Grade Horária
-- @modulo gh
-- @finalidade Aval de um departamento representado sobre a versão departamental de uma 470, dado no envio da sua grade (§9.10).
-- @classe N1
-- @retencao Permanente.
-- @origem GH.ENTREGA.ENVIAR grava um aval para cada 470 em que o departamento está representado pelos ministrantes.
-- @consumidores Consolidação: a 470 segue quando todos os departamentos representados deram aval e há aval sobre a versão atual.
-- @alteracao Não.
-- @exclusao Não.
CREATE TABLE gh_avais (
  turma_id TEXT NOT NULL REFERENCES gh_turmas (id), -- N0 | Turma 470.
  departamento_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Departamento que deu o aval.
  versao_departamental INTEGER NOT NULL CHECK (typeof(versao_departamental) = 'integer' AND versao_departamental >= 1), -- N0 | Versão departamental da ficha avalizada.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante (UTC).
  registrado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Secretaria que enviou.
  PRIMARY KEY (turma_id, departamento_id, versao_departamental)
);
CREATE INDEX gh_avais_departamento ON gh_avais (departamento_id); -- Chave estrangeira.
CREATE INDEX gh_avais_por ON gh_avais (registrado_por_pessoa_id); -- Chave estrangeira.

-- A revisão do ciclo muda com qualquer alteração das turmas e do que
-- depende delas. O envio departamental confere a revisão que validou.
CREATE TRIGGER gh_turmas_revisao_insert AFTER INSERT ON gh_turmas BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = NEW.ciclo_id; END;
CREATE TRIGGER gh_turmas_revisao_update AFTER UPDATE ON gh_turmas BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = NEW.ciclo_id; END;
CREATE TRIGGER gh_turmas_sem_exclusao BEFORE DELETE ON gh_turmas BEGIN SELECT RAISE(ABORT, 'gh_turmas não aceita exclusão'); END;
CREATE TRIGGER gh_ministrantes_revisao_insert AFTER INSERT ON gh_ministrantes BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = (SELECT ciclo_id FROM gh_turmas WHERE id = NEW.turma_id); END;
CREATE TRIGGER gh_ministrantes_revisao_update AFTER UPDATE ON gh_ministrantes BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = (SELECT ciclo_id FROM gh_turmas WHERE id = NEW.turma_id); END;
CREATE TRIGGER gh_ministrantes_sem_exclusao BEFORE DELETE ON gh_ministrantes BEGIN SELECT RAISE(ABORT, 'gh_ministrantes não aceita exclusão; marque retirado_em'); END;
CREATE TRIGGER gh_entregas_revisao_insert AFTER INSERT ON gh_entregas BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = NEW.ciclo_id; END;
CREATE TRIGGER gh_entregas_sem_alteracao BEFORE UPDATE ON gh_entregas BEGIN SELECT RAISE(ABORT, 'gh_entregas não aceita alteração'); END;
CREATE TRIGGER gh_entregas_sem_exclusao BEFORE DELETE ON gh_entregas BEGIN SELECT RAISE(ABORT, 'gh_entregas não aceita exclusão'); END;
CREATE TRIGGER gh_avais_revisao_insert AFTER INSERT ON gh_avais BEGIN UPDATE gh_ciclos SET revisao = revisao + 1 WHERE id = (SELECT ciclo_id FROM gh_turmas WHERE id = NEW.turma_id); END;
CREATE TRIGGER gh_avais_sem_alteracao BEFORE UPDATE ON gh_avais BEGIN SELECT RAISE(ABORT, 'gh_avais não aceita alteração'); END;
CREATE TRIGGER gh_avais_sem_exclusao BEFORE DELETE ON gh_avais BEGIN SELECT RAISE(ABORT, 'gh_avais não aceita exclusão'); END;

-- Operações. Cada uma confere no batch a pessoa e o objeto (§8, decisão
-- de 06/12/2026), além do menu do portal: o perfil PORTAL_GERENCIADO
-- recebe as operações uma a uma, e o escopo de cada uma exige o papel
-- sobre a turma ou o departamento (ministrante, secretaria do
-- departamento, Graduação).
INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('GH.DOCENTE.CONSULTAR', 'gh', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Docente: ciclo liberado, turmas do próprio departamento e 470, fichas em que é ministrante e grade visual.', '0.1.0', 1),
  ('GH.PARTICIPACAO.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Docente marca ou desmarca a própria participação como ministrante de uma turma teórica do seu departamento ou 470.', '0.1.0', 1),
  ('GH.FICHA.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Ministrante grava a ficha da optativa teórica: oferta, horário em encontros, vagas por público ou a marcação conforme o oferecimento anterior.', '0.1.0', 1),
  ('GH.DEPARTAMENTO.CONSULTAR', 'gh', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Secretaria: turmas do departamento e 470 representadas, pendências por disciplina, docentes do departamento e grade visual.', '0.1.0', 1),
  ('GH.CONFERENCIA.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Secretaria corrige a ficha de uma turma do departamento ou de uma 470 representada, antes do envio.', '0.1.0', 1),
  ('GH.MINISTRANTE.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Secretaria registra ou retira um docente do departamento como ministrante de turma do departamento ou de 470 representada.', '0.1.0', 1),
  ('GH.ENTREGA.ENVIAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Secretaria encaminha a grade conferida do departamento, no prazo e sem pendências; grava os avais das 470 representadas.', '0.1.0', 1),
  ('GH.GRADUACAO.CONSULTAR', 'gh', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Graduação: ciclos, todas as turmas, entregas, avais, pendências da Graduação e grade visual.', '0.1.0', 1),
  ('GH.CICLO.CRIAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Graduação cria o ciclo de um semestre com as disciplinas da Estrutura Curricular e os horários das obrigatórias do mesmo semestre do ano anterior.', '0.1.0', 1),
  ('GH.CICLO.LIBERAR', 'gh', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Graduação libera o ciclo aos departamentos com o prazo de envio ou prorroga o prazo.', '0.1.0', 1),
  ('GH.TURMA.SALVAR', 'gh', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Graduação prepara ou corrige uma turma: modalidade, horários, vagas, exceção da CG, ministrantes, não oferta e turma aberta.', '0.1.0', 1);
INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('gh', 'DOCENTE', 'GH.DOCENTE.CONSULTAR'), ('gh', 'DOCENTE', 'GH.PARTICIPACAO.SALVAR'), ('gh', 'DOCENTE', 'GH.FICHA.SALVAR'),
  ('gh', 'DEPARTAMENTO', 'GH.DEPARTAMENTO.CONSULTAR'), ('gh', 'DEPARTAMENTO', 'GH.CONFERENCIA.SALVAR'), ('gh', 'DEPARTAMENTO', 'GH.MINISTRANTE.SALVAR'), ('gh', 'DEPARTAMENTO', 'GH.ENTREGA.ENVIAR'),
  ('gh', 'OPERADOR', 'GH.GRADUACAO.CONSULTAR'), ('gh', 'OPERADOR', 'GH.CICLO.CRIAR'), ('gh', 'OPERADOR', 'GH.CICLO.LIBERAR'), ('gh', 'OPERADOR', 'GH.TURMA.SALVAR'),
  ('gh', 'PORTAL_GERENCIADO', 'GH.DOCENTE.CONSULTAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.PARTICIPACAO.SALVAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.FICHA.SALVAR'),
  ('gh', 'PORTAL_GERENCIADO', 'GH.DEPARTAMENTO.CONSULTAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.CONFERENCIA.SALVAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.MINISTRANTE.SALVAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.ENTREGA.ENVIAR'),
  ('gh', 'PORTAL_GERENCIADO', 'GH.GRADUACAO.CONSULTAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.CICLO.CRIAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.CICLO.LIBERAR'), ('gh', 'PORTAL_GERENCIADO', 'GH.TURMA.SALVAR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0070_gh_grade_horaria.sql', 'gh', 'CRIACAO', 0, 'Grade horária das disciplinas teóricas: ciclo por semestre letivo preparado pela Graduação a partir da Estrutura Curricular, uma turma por disciplina, horários em encontros, ministrantes declarados, entrega departamental somente leitura depois do envio e avais das 470. Não aplica a proposta 30_gh.sql.', 'ADR-B007', 'guia FLUXO_E_CONTRATOS_GRADE_HORARIA.md §§4–9 (DECIDIDO pelo Caio em 06/12/2026)', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '02b71c8dd0ff48bed9f3be52bd02e555ef73b6a05a1e6bc8d49eaf54ccde9df2');
