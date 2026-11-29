-- =====================================================================
-- MIGRATION 0049_ace_portal_real.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/49_ace_portal_real.sql (sha256 e65c747ebd5bbef8cadf576be72f113a2e74cc6cdf4e930e5563dff18bf5f977).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela ace_portal_acessos
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Configuração de seções e menus por pessoa ou setor.
-- @classe N2
-- @retencao Permanente; versões e autoria na auditoria.
-- @origem Administração mestre.
-- @consumidores Guarda das operações e menu do portal.
-- @alteracao ACE.PORTAL.CONFIGURAR.
-- @exclusao Não; regra ausente no JSON significa herdar.
CREATE TABLE ace_portal_acessos (
  id TEXT NOT NULL PRIMARY KEY, -- N1 | UUID da configuração.
  pessoa_id TEXT NULL UNIQUE REFERENCES pes_pessoas(id), -- N1 | Alvo pessoal.
  unidade_id TEXT NULL UNIQUE REFERENCES ins_unidades(id), -- N1 | Alvo institucional.
  regras_json TEXT NOT NULL CHECK(json_valid(regras_json) AND json_type(regras_json)='object'), -- N1 | Mapa de recursos para nível 0, 1 ou 2.
  versao INTEGER NOT NULL DEFAULT 1 CHECK(versao>=1), -- N1 | Concorrência otimista.
  atualizada_em TEXT NOT NULL, -- N1 | Instante do batch.
  atualizada_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id), -- N1 | Administração autora.
  CHECK((pessoa_id IS NOT NULL)+(unidade_id IS NOT NULL)=1)
);

CREATE INDEX ace_portal_acessos_autor ON ace_portal_acessos (atualizada_por_pessoa_id); -- Consulta do responsável pela configuração.

-- @tabela ins_contatos_setor
-- @dominio Núcleo — Institucional
-- @modulo ins
-- @finalidade Caixa institucional de um setor, distinta de pessoa.
-- @classe N2
-- @retencao Enquanto a unidade existir.
-- @origem Planilha de servidores.
-- @consumidores Ficha do setor e autenticação institucional.
-- @alteracao Importação conferida pelo operador.
-- @exclusao Não.
CREATE TABLE ins_contatos_setor (
  email TEXT NOT NULL PRIMARY KEY, -- N2 | Endereço institucional verificado no cadastro.
  unidade_id TEXT NOT NULL REFERENCES ins_unidades(id), -- N1 | Setor dono da caixa.
  registrado_em TEXT NOT NULL -- N1 | Instante da importação.
);
CREATE INDEX ins_contatos_setor_unidade ON ins_contatos_setor (unidade_id); -- Consulta dos contatos de um setor.

-- @tabela doc_pastas_importadas
-- @dominio Núcleo — Documentos
-- @modulo doc
-- @finalidade Preserva todas as pastas candidatas do legado, sem escolher divergências.
-- @classe N2
-- @retencao Permanente, como a referência da pasta.
-- @origem Planilhas fornecidas pelo responsável.
-- @consumidores Ficha administrativa e conferência da migração.
-- @alteracao Importação conferida; escolha da principal pela ficha.
-- @exclusao Não.
CREATE TABLE doc_pastas_importadas (
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id), -- N1 | Titular.
  drive_pasta_id TEXT NOT NULL, -- N2 | Referência do Drive, sem acesso ao arquivo.
  fonte_json TEXT NOT NULL CHECK(json_valid(fonte_json)), -- N2 | Referências das linhas de origem.
  registrada_em TEXT NOT NULL, -- N1 | Instante da carga.
  PRIMARY KEY(pessoa_id,drive_pasta_id)
);

-- @tabela pes_importacoes
-- @dominio Núcleo — Pessoas
-- @modulo pes
-- @finalidade Identifica o lote privado e permite retomar a importação sem duplicar.
-- @classe N1
-- @retencao Permanente.
-- @origem Operador da migração.
-- @consumidores Conferência e retomada do operador.
-- @alteracao Operador, com prova do alvo e backup anterior.
-- @exclusao Não.
CREATE TABLE pes_importacoes (
  id TEXT NOT NULL PRIMARY KEY, -- N1 | SHA-256 do lote privado.
  estado TEXT NOT NULL CHECK(estado IN ('IMPORTANDO','CONCLUIDA')), -- N1 | Estado da carga.
  pessoas INTEGER NOT NULL, -- N1 | Quantidade esperada.
  registrada_em TEXT NOT NULL, -- N1 | Início da carga.
  concluida_em TEXT NULL, -- N1 | Fecho conferido.
  responsavel_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id) -- N1 | Mestre preservado.
);
CREATE INDEX pes_importacoes_responsavel ON pes_importacoes (responsavel_pessoa_id); -- Consulta dos lotes do responsável.
ALTER TABLE pes_pessoas ADD COLUMN arquivada_em TEXT NULL; -- N1 | Arquivo técnico de persona fictícia referenciada por auditoria imutável.
ALTER TABLE trt_pedidos ADD COLUMN ensaio INTEGER NOT NULL DEFAULT 0 CHECK(ensaio IN (0,1)); -- N1 | Requerimento de apresentação, sem ato acadêmico.

INSERT INTO ace_perfis(modulo_codigo,codigo,nome,descricao)
 SELECT codigo,'PORTAL_GERENCIADO','Acesso por seção e menu','Operações condicionadas à matriz individual e do setor, conferida no batch.' FROM sis_modulos WHERE codigo IN ('pes','trt','gh','apr','fin','aud','hab','dip','ec');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo)
 SELECT modulo_codigo,'PORTAL_GERENCIADO',codigo FROM ace_operacoes WHERE exige='PERFIL' AND modulo_codigo IN ('pes','trt','gh','apr','fin','aud','hab','dip','ec');
INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde) VALUES
 ('ACE.PORTAL.CONSULTAR','ace','LEITURA','PERFIL','ALTA',1,'Consulta a matriz de acessos de uma pessoa ou setor; somente mestre.','0.3.0'),
 ('ACE.PORTAL.CONFIGURAR','ace','ALTERACAO','PERFIL','ALTA',0,'Salva matriz por seção/menu, com versão e revogação de sessões; somente mestre.','0.3.0');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES
 ('ace','ADMINISTRADOR','ACE.PORTAL.CONSULTAR'),('ace','ADMINISTRADOR','ACE.PORTAL.CONFIGURAR');
INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde) VALUES
 ('PES.IMPORTACAO.INICIAR','pes','MANUTENCAO','SISTEMA','ALTA',0,'Registra a carga privada autorizada, com backup e manutenção do portal.','0.3.0'),
 ('PES.IMPORTACAO.CONCLUIR','pes','MANUTENCAO','SISTEMA','ALTA',0,'Registra a conferência da carga e a preservação do administrador.','0.3.0');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0049_ace_portal_real.sql', 'ace', 'EXPANSAO', 0, 'Acrescenta permissões por pessoa e setor, contatos de setor, referências de importação e ensaios identificados; preserva dados e identidades.', 'ADR-B007', 'ACE-R09, PES-R08, DOC-R04', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '64a31f60aff81ad4500efef4a413f651aa96b148a619066a2710d3296fef6027');
