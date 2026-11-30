-- =====================================================================
-- MIGRATION 0003_pes_cadastro_unico.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/03_pes.sql (sha256 9a7c6655cac38ed9cbd6308a9f7e2c78af4a88138d1b5899f6c8c69d3d31cb5f).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela pes_tipos_vinculo
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Tipos de vínculo de uma pessoa com o Instituto. Domínio aberto: um vínculo novo (por exemplo, monitor ou estagiário) entra por linha.
-- @classe N0
-- @retencao Permanente.
-- @origem Os três cadastros do legado (alunos, docentes, servidores).
-- @consumidores pes_vinculos, ace (decisão de quem pode receber perfil), módulos de domínio.
-- @alteracao Só por migration de dados de referência (natureza DADOS_REFERENCIA).
-- @exclusao Nunca.
CREATE TABLE pes_tipos_vinculo (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código estável do vínculo.
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 2 AND 120), -- N0 | Nome do vínculo.
  descricao TEXT NULL CHECK (descricao IS NULL OR length(descricao) <= 500), -- N0 | O que o vínculo significa.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita novos vínculos deste tipo.
);

-- @tabela pes_generos_gramaticais
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Formas de concordância de gênero usadas nos documentos gerados (ofício, certificado). Tabela de referência para que a decisão DP-04 (forma neutra) entre por linha nova, sem reconstruir pes_pessoas.
-- @classe N0
-- @retencao Permanente.
-- @origem Coluna M / F de PLANILHA_DOCENTES e da aba Diplomas; gênero do(a) Secretário(a) Geral na aba INFOS.
-- @consumidores pes_pessoas, dip_signatarios, geração de documentos.
-- @alteracao Migration de dados de referência, junto com o código que gera o texto na forma nova.
-- @exclusao Nunca; forma em desuso fica com ativo = 0.
CREATE TABLE pes_generos_gramaticais (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 1 AND 10 AND codigo NOT GLOB '*[^A-Z]*'), -- N0 | Código (M, F).
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 3 AND 200), -- N0 | Como a concordância sai no texto.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não é atribuído a registro novo.
);

-- @tabela pes_pessoas
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Cadastro único de pessoas físicas (alunos, docentes, servidores). Todo módulo que precisa de uma pessoa guarda pessoa_id; nenhum módulo guarda nome, Nº USP ou e-mail como chave.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Registro de pessoa referenciado por processo acadêmico não é apagado; incorporação de duplicidade preserva a linha.
-- @origem PLANILHA_ALUNOS (Número USP, Nome do Aluno), PLANILHA_DOCENTES (N. USP, NOME, M / F), SERVIDORES (N.USP, NOME, linhas TIPO = SERVIDOR). "Mesma pessoa" no legado: Nº USP + nome (alunos), nome + e-mail (docentes) — vira conferência de duplicidade na migração, não chave.
-- @consumidores Todos os módulos (por pessoa_id).
-- @alteracao Só o módulo pes grava (regra PES-R08, um escritor por recurso), pelas operações PES.PESSOA.SALVAR e PES.PESSOA.INCORPORAR, e a decisão de identificação de solicitações (SOL.IDENTIFICACAO.DECIDIR) pode criar pessoa chamando o serviço de pes.
-- @exclusao Não. Duplicidade resolvida por incorporação (incorporada_por_id), regra PES-R04.
CREATE TABLE pes_pessoas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID); sozinho não identifica ninguém.
  nome TEXT NOT NULL CHECK (length(trim(nome)) >= 1 AND length(nome) <= 500), -- N2 | Nome civil completo, como no cadastro. Limite de 500 caracteres do Gerenciador de Pessoas (PES-R05).
  nome_normalizado TEXT NOT NULL CHECK (length(nome_normalizado) <= 500 AND nome_normalizado = lower(nome_normalizado)), -- N2 | Nome em minúsculas e sem acentos, mantido pela API, para busca e para conferência de duplicidade.
  numero_usp TEXT NULL UNIQUE CHECK (numero_usp IS NULL OR (length(numero_usp) BETWEEN 1 AND 15 AND numero_usp NOT GLOB '*[^0-9]*')), -- N2 | Nº USP, só dígitos, até 15 (PES-R01). Único entre pessoas; NULL quando a pessoa não tem.
  genero_gramatical TEXT NULL REFERENCES pes_generos_gramaticais (codigo), -- N2 | Concordância de gênero em documentos (coluna M/F do legado). Forma neutra: decisão pendente DP-04.
  origem TEXT NOT NULL CHECK (origem IN ('MIGRACAO', 'EQUIPE', 'DECISAO_IDENTIFICACAO')), -- N1 | Como o registro nasceu.
  incorporada_por_id TEXT NULL REFERENCES pes_pessoas (id) CHECK (incorporada_por_id IS NULL OR incorporada_por_id <> id), -- N1 | Preenchido quando a linha era duplicata: aponta para o registro que permanece.
  incorporada_em TEXT NULL CHECK (incorporada_em IS NULL OR incorporada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da incorporação (UTC).
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do cadastro (UTC).
  atualizada_em TEXT NOT NULL CHECK (atualizada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da última alteração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK ((incorporada_por_id IS NULL) = (incorporada_em IS NULL))
);
CREATE INDEX pes_pessoas_nome ON pes_pessoas (nome_normalizado); -- Busca por prefixo do nome e conferência de duplicidade. Busca por trecho varre a tabela (ver MODELO_LOGICO.md, seção 6).
CREATE INDEX pes_pessoas_incorporada ON pes_pessoas (incorporada_por_id) WHERE incorporada_por_id IS NOT NULL; -- Chave estrangeira; localizar duplicatas incorporadas.
CREATE INDEX pes_pessoas_genero ON pes_pessoas (genero_gramatical) WHERE genero_gramatical IS NOT NULL; -- Chave estrangeira.

-- @tabela pes_emails
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Endereços de e-mail de cada pessoa. Um endereço pertence a uma única pessoa, o que elimina o caso "e-mail repetido no cadastro" do legado e permite vincular o login Google à pessoa.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem PLANILHA_ALUNOS (eMail, eMail Secundario), PLANILHA_DOCENTES (E-mail, eMail Secundario), SERVIDORES (E-MAIL, eMail Secundario). O legado procura o login também no e-mail secundário (formulários de trancamento e exclusão).
-- @consumidores ace (vinculação automática da identidade Google), int (destinatário de avisos), módulos de domínio.
-- @alteracao Operações PES.EMAIL.SALVAR e PES.EMAIL.REMOVER, auditadas; a troca de e-mail na decisão de identificação (D7 do plano da colação) também passa por aqui.
-- @exclusao Permitida pela operação PES.EMAIL.REMOVER; o valor anterior fica na auditoria.
CREATE TABLE pes_emails (
  endereco TEXT NOT NULL PRIMARY KEY CHECK (length(endereco) BETWEEN 6 AND 254 AND endereco = lower(trim(endereco)) AND endereco GLOB '?*@?*.?*' AND endereco NOT GLOB '* *'), -- N2 | Endereço normalizado (minúsculas, sem espaços). Chave: o mesmo endereço não pode estar em duas pessoas.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa dona do endereço.
  tipo TEXT NOT NULL CHECK (tipo IN ('INSTITUCIONAL', 'OUTRO')), -- N1 | INSTITUCIONAL: domínio da USP (definido na configuração da API); OUTRO: qualquer outro.
  principal INTEGER NOT NULL DEFAULT 0 CHECK (principal IN (0, 1)), -- N1 | 1 = endereço usado por padrão nos avisos (o "eMail" do legado).
  verificado_em TEXT NULL CHECK (verificado_em IS NULL OR verificado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Primeiro login Google com este endereço (prova de posse).
  origem TEXT NOT NULL CHECK (origem IN ('MIGRACAO', 'EQUIPE', 'LOGIN_GOOGLE', 'DECISAO_IDENTIFICACAO')), -- N1 | Como o endereço entrou.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do registro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1) -- N1 | Concorrência otimista.
);
CREATE INDEX pes_emails_pessoa ON pes_emails (pessoa_id); -- Chave estrangeira; e-mails de uma pessoa.
CREATE UNIQUE INDEX pes_emails_principal ON pes_emails (pessoa_id) WHERE principal = 1; -- No máximo um endereço principal por pessoa.

-- @tabela pes_vinculos
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Vínculos de uma pessoa com o Instituto ao longo do tempo (aluno, docente, servidor), com unidade e período. Uma pessoa pode ter mais de um vínculo (por exemplo, servidor que também é aluno).
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11). Vínculo encerrado não é apagado.
-- @origem Pertencer a PLANILHA_ALUNOS, PLANILHA_DOCENTES ou SERVIDORES; coluna Setor de SERVIDORES (unidade). O legado não registra início nem fim de vínculo (NULL na migração).
-- @consumidores ace (quem pode receber perfil), sol (conferência do solicitante), gh (docentes da grade), módulos de domínio.
-- @alteracao Operações PES.VINCULO.SALVAR e PES.VINCULO.ENCERRAR, auditadas.
-- @exclusao Não; encerramento por encerrado_em.
CREATE TABLE pes_vinculos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa vinculada.
  tipo_codigo TEXT NOT NULL REFERENCES pes_tipos_vinculo (codigo), -- N1 | Tipo do vínculo.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N1 | Departamento ou setor (Setor de SERVIDORES); NULL quando não se aplica ou não é conhecido.
  inicio TEXT NULL CHECK (inicio IS NULL OR inicio GLOB '????-??-??'), -- N2 | Início do vínculo, quando conhecido.
  encerrado_em TEXT NULL CHECK (encerrado_em IS NULL OR encerrado_em GLOB '????-??-??'), -- N2 | Fim do vínculo; NULL = ativo.
  motivo_encerramento TEXT NULL CHECK (motivo_encerramento IS NULL OR length(motivo_encerramento) <= 300), -- N2 | Motivo informado pela equipe.
  origem TEXT NOT NULL CHECK (origem IN ('MIGRACAO', 'EQUIPE', 'DECISAO_IDENTIFICACAO')), -- N1 | Como o vínculo nasceu.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do registro (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  CHECK (inicio IS NULL OR encerrado_em IS NULL OR inicio <= encerrado_em),
  CHECK ((encerrado_em IS NULL) OR (motivo_encerramento IS NOT NULL) OR (origem = 'MIGRACAO'))
);
CREATE INDEX pes_vinculos_pessoa ON pes_vinculos (pessoa_id); -- Chave estrangeira; vínculos de uma pessoa.
CREATE INDEX pes_vinculos_unidade ON pes_vinculos (unidade_id) WHERE unidade_id IS NOT NULL; -- Chave estrangeira; pessoas de uma unidade.
CREATE UNIQUE INDEX pes_vinculos_ativo ON pes_vinculos (pessoa_id, tipo_codigo) WHERE encerrado_em IS NULL; -- Um vínculo ativo por pessoa e tipo (o legado guarda um ingresso por aluno). Decidido pela D-041 (DP-22).
CREATE INDEX pes_vinculos_tipo ON pes_vinculos (tipo_codigo); -- Chave estrangeira; contagens por tipo.

-- @tabela pes_vinculos_aluno
-- @dominio Núcleo — Gestão de Pessoas
-- @modulo pes
-- @finalidade Dados próprios do vínculo de aluno (subtipo de pes_vinculos): curso e ingresso.
-- @classe N2
-- @retencao A mesma do vínculo.
-- @origem PLANILHA_ALUNOS, coluna Ingresso (AAAA/1 ou AAAA/2). No autocadastro do legado, ingresso vazio virava "ano/1" (lacuna L-17): a migração não trata o semestre desses casos como confirmado.
-- @consumidores sol (dados declarados x cadastro), exc, trt, hab, col, dip, rc (contagem de créditos).
-- @alteracao Junto com o vínculo (PES.VINCULO.SALVAR).
-- @exclusao Junto com o vínculo (nunca, na prática).
CREATE TABLE pes_vinculos_aluno (
  vinculo_id TEXT NOT NULL PRIMARY KEY REFERENCES pes_vinculos (id), -- N1 | Vínculo de aluno (subtipo).
  curso_id TEXT NULL REFERENCES ins_cursos (id), -- N2 | Curso do aluno; NULL quando o legado não informa (o legado presume o curso de Psicologia).
  ingresso_ano INTEGER NULL CHECK (ingresso_ano IS NULL OR (typeof(ingresso_ano) = 'integer' AND ingresso_ano BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso. Os limites de cada formulário (1950, 2000, ano atual) ficam na API.
  ingresso_semestre INTEGER NULL CHECK (ingresso_semestre IS NULL OR ingresso_semestre IN (1, 2)), -- N2 | Semestre de ingresso (PES-R06).
  ingresso_semestre_confirmado INTEGER NOT NULL DEFAULT 1 CHECK (ingresso_semestre_confirmado IN (0, 1)), -- N1 | 0 = semestre herdado de autocadastro do legado, possivelmente presumido (L-17).
  CHECK (ingresso_semestre IS NULL OR ingresso_ano IS NOT NULL)
);
CREATE INDEX pes_vinculos_aluno_curso ON pes_vinculos_aluno (curso_id) WHERE curso_id IS NOT NULL; -- Chave estrangeira; alunos por curso.

-- @seed pes_generos_gramaticais: as duas formas que o legado usa.
INSERT INTO pes_generos_gramaticais (codigo, descricao, ativo) VALUES
  ('M', 'Concordância no masculino', 1),
  ('F', 'Concordância no feminino', 1);

-- @seed pes_tipos_vinculo: os três cadastros do legado.
INSERT INTO pes_tipos_vinculo (codigo, nome, descricao, ativo) VALUES
  ('ALUNO', 'Aluno', 'Pessoa com matrícula em curso atendido pelo Serviço de Graduação (PLANILHA_ALUNOS no legado).', 1),
  ('DOCENTE', 'Docente', 'Docente do Instituto (PLANILHA_DOCENTES no legado).', 1),
  ('SERVIDOR', 'Servidor', 'Servidor técnico-administrativo (SERVIDORES, linhas TIPO = SERVIDOR, no legado).', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0003_pes_cadastro_unico.sql', 'pes', 'CRIACAO', 0, 'Cria o módulo pes (Pessoas) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/03_pes.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'e84e023af0a9ed79cdc6f8183eacdb3c5a18fed82cd6f15ecc1375890d9bffc8');
