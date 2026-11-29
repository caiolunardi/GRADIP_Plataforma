-- =====================================================================
-- MIGRATION 0048_pes_gerenciador.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/48_pes_gerenciador.sql (sha256 2cceb913e7267a0eaa4ea2228781cbe8c7fa12aebd1c46dc0fbb616215cf18d5).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

ALTER TABLE pes_vinculos ADD COLUMN cargo TEXT NULL CHECK (cargo IS NULL OR length(cargo) BETWEEN 1 AND 200); -- N2 texto livre | Cargo ou função no vínculo; sem efeito automático nas permissões.
CREATE UNIQUE INDEX pes_emails_endereco_pessoa ON pes_emails (endereco, pessoa_id); -- Chave candidata para os contatos atuais da mesma pessoa.
-- Papéis dos contatos atuais, sem apagar endereços históricos (DP-23).
-- @tabela pes_contatos
-- @dominio Núcleo — Pessoas
-- @modulo pes
-- @finalidade Define os contatos atuais sem apagar os endereços históricos.
-- @classe N2
-- @retencao Permanente enquanto o cadastro existir; retenção institucional a validar.
-- @origem Gerenciador de Pessoas; complemento da arquitetura de cadastro único.
-- @consumidores Gerenciador de Pessoas e admissão ao portal beta.
-- @alteracao PES.FICHA.SALVAR no batch auditado.
-- @exclusao Não.
CREATE TABLE pes_contatos (
  pessoa_id TEXT NOT NULL PRIMARY KEY REFERENCES pes_pessoas (id), -- N1 | Pessoa dona dos contatos.
  email_usp TEXT NOT NULL, -- N2 | E-mail institucional atual, pertencente à mesma pessoa.
  email_alternativo TEXT NULL, -- N2 | E-mail alternativo atual; NULL quando não informado.
  FOREIGN KEY (email_usp, pessoa_id) REFERENCES pes_emails (endereco, pessoa_id),
  FOREIGN KEY (email_alternativo, pessoa_id) REFERENCES pes_emails (endereco, pessoa_id),
  CHECK (email_usp IS NOT email_alternativo)
);
CREATE INDEX pes_contatos_email_usp ON pes_contatos (email_usp, pessoa_id); -- FK do contato institucional; procura pelo e-mail atual.
CREATE INDEX pes_contatos_email_alternativo ON pes_contatos (email_alternativo, pessoa_id); -- FK do contato alternativo.
ALTER TABLE ace_atribuicoes ADD COLUMN escopo_unidade_id TEXT NULL REFERENCES ins_unidades (id); -- N1 | Setor que limita o acesso individual; distinto da unidade destinatária da atribuição.
CREATE INDEX ace_atribuicoes_escopo ON ace_atribuicoes (escopo_unidade_id) WHERE escopo_unidade_id IS NOT NULL; -- FK e consulta do escopo individual.

-- Cadastro não concede acesso. A pessoa mestre é fixada pelo operador após
-- identidade Google validada, nunca pelo e-mail que o navegador informar.
-- @tabela ace_mestres
-- @dominio Núcleo — Acesso
-- @modulo ace
-- @finalidade Fixa pessoa e identidade verificadas da administração mestre, protegidas contra remoção acidental.
-- @classe N2
-- @retencao Permanente enquanto o cadastro existir; retenção institucional a validar.
-- @origem Gerenciador de Pessoas; complemento da arquitetura de cadastro único.
-- @consumidores Guarda de perfis, ficha e preparo administrativo.
-- @alteracao Somente preparo explícito do operador após login Google conferido.
-- @exclusao Não.
CREATE TABLE ace_mestres (
  pessoa_id TEXT NOT NULL PRIMARY KEY REFERENCES pes_pessoas (id), -- N1 | Pessoa administradora da instância.
  identidade_id TEXT NOT NULL UNIQUE REFERENCES ace_identidades (id), -- N1 | Identidade Google conferida; não é credencial.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante do preparo explícito, UTC.
);

-- Os módulos futuros podem receber configuração de perfil; isso não
-- implementa seus fluxos nem habilita operações inexistentes.
INSERT INTO sis_modulos(codigo,nome,dominio,camada,descricao,estado,versao_contrato,documentacao,registrado_em) VALUES
 ('apr','Aproveitamento de estudos','Solicitações acadêmicas','DOMINIO','Configuração de acesso ao futuro fluxo de aproveitamento de estudos.','PLANEJADO','0.1.0','docs/pessoas/GERENCIADOR.md','2026-11-28T00:00:00.000Z'),
 ('fin','Rotinas financeiras','Integração entre setores','DOMINIO','Configuração de acesso aos futuros fluxos financeiros relacionados à graduação.','PLANEJADO','0.1.0','docs/pessoas/GERENCIADOR.md','2026-11-28T00:00:00.000Z');
INSERT INTO ace_perfis(modulo_codigo,codigo,nome,descricao)
 SELECT codigo,'ADMINISTRADOR','Administrador','Administra as operações implementadas deste módulo.' FROM sis_modulos AS m
 WHERE NOT EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo=m.codigo AND codigo='ADMINISTRADOR');
INSERT INTO ace_perfis(modulo_codigo,codigo,nome,descricao) VALUES
 ('gh','DEPARTAMENTO','Secretaria de departamento','Grade na perspectiva do departamento, limitada ao setor atribuído.'),
 ('gh','DOCENTE','Docente','Participação docente na grade, limitada ao setor atribuído.'),
 ('gh','OPERADOR','Serviço de Graduação','Operação da grade no Serviço de Graduação.'),
 ('apr','OPERADOR','Atendimento','Operação do futuro fluxo de aproveitamento de estudos.'),
 ('apr','LEITOR','Consulta','Consulta do futuro fluxo de aproveitamento de estudos.'),
 ('fin','OPERADOR','Financeiro','Operação dos futuros fluxos financeiros.'),
 ('fin','LEITOR','Consulta','Consulta dos futuros fluxos financeiros.');
INSERT INTO ins_tipos_unidade(codigo,nome) SELECT 'SETOR','Setor' WHERE NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo='SETOR');

INSERT INTO ace_operacoes(codigo,modulo_codigo,natureza,exige,criticidade,le_dado_restrito,descricao,desde) VALUES
 ('PES.PORTAL.CONSULTAR','pes','LEITURA','CONTA_INSTITUCIONAL','MEDIA',0,'Consulta a própria habilitação ao portal dos servidores.','0.2.0'),
 ('PES.GERENCIADOR.CONSULTAR','pes','LEITURA','PERFIL','MEDIA',1,'Carrega metadados e permissões do gerenciador de pessoas.','0.2.0'),
 ('PES.PESSOAS.LISTAR','pes','LEITURA','PERFIL','MEDIA',1,'Lista pessoas com busca, filtro de vínculo, paginação e escopo.','0.2.0'),
 ('PES.FICHA.ABRIR','pes','LEITURA','PERFIL','MEDIA',1,'Abre ficha completa, inclusive a referência operacional da pasta autorizada.','0.2.0'),
 ('PES.FICHA.SALVAR','pes','ALTERACAO','PERFIL','ALTA',1,'Salva pessoa, contatos, vínculos e referência da pasta no mesmo batch.','0.2.0'),
 ('ACE.PERFIS.CONSULTAR','ace','LEITURA','PERFIL','ALTA',1,'Consulta a configuração individual de acessos; somente administração mestre.','0.2.0'),
 ('ACE.PERFIL.SALVAR','ace','ALTERACAO','PERFIL','ALTA',0,'Concede, substitui ou revoga um perfil individual com escopo e auditoria.','0.2.0'),
 ('INS.SETOR.SALVAR','ins','ALTERACAO','PERFIL','ALTA',0,'Cadastra ou edita um setor/departamento para os vínculos das pessoas.','0.2.0');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo)
 SELECT modulo_codigo,'ADMINISTRADOR',codigo FROM ace_operacoes AS o WHERE exige='PERFIL'
 AND NOT EXISTS(SELECT 1 FROM ace_perfil_operacoes WHERE modulo_codigo=o.modulo_codigo AND perfil_codigo='ADMINISTRADOR' AND operacao_codigo=o.codigo);
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES
 ('pes','LEITOR','PES.GERENCIADOR.CONSULTAR'),('pes','LEITOR','PES.PESSOAS.LISTAR'),('pes','LEITOR','PES.FICHA.ABRIR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0048_pes_gerenciador.sql', 'pes', 'EXPANSAO', 0, 'Completa a ficha de pessoas, o escopo individual de perfis e a administração mestre; preserva os cadastros e vínculos existentes.', 'ADR-B007', 'PES-R08, ACE-R09, DOC-R04', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '8eb0c5989cc826d9a1a8091527f027d51b78ff9cd7395488216c9cdcadfe76a6');
