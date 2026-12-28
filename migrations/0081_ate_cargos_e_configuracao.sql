-- =====================================================================
-- MIGRATION 0081_ate_cargos_e_configuracao.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/81_ate.sql (sha256 b0b45a44b8fc89b1470ebec3e0b8c6004f18e4e2e90f4779ee99c60423d08e5b).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('ate', 'Atendimento: cargos e configuração', 'Atendimento', 'DOMINIO', 'Chefias, substituições, setor de cada serviço, destinos, prazos e afastamentos dos setores, e a observação do alcance dos pedidos. Etapa 1A dos chamados: configura e mede, sem mover pedido nem mudar acesso.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/dominios/atendimento/README.md', '2026-12-28T00:00:00.000Z');

-- @tabela ate_servicos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Serviços que recebem pedidos e podem pertencer a um setor: os sete formulários, com a matrícula de intercambistas separada em inclusão e exclusão, os diplomas, a identificação de cadastro e a etapa financeira do BUSP.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, DIS-R01 e seção 12.
-- @consumidores Telas Cargos e Serviços e destinos; cálculo do destino previsto; observação do alcance.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_servicos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_.]*'), -- N0 | Código do serviço (TRT, MIX_INC, BUSP.FINANCEIRO).
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Nome exibido.
  menu_id TEXT NOT NULL CHECK (length(menu_id) BETWEEN 2 AND 60 AND menu_id NOT GLOB '*[^a-z0-9-]*'), -- N0 | Menu do portal que abre o serviço (catálogo shared/portal-acessos.mjs).
  lado TEXT NULL CHECK (lado IS NULL OR lado IN ('GRADUACAO', 'CONTABILIDADE')), -- N0 | Lado da 2ª via do BUSP a que o serviço pertence; NULL quando não há segregação (BUSP-R10).
  segue_calendario INTEGER NOT NULL DEFAULT 0 CHECK (segue_calendario IN (0, 1)), -- N0 | 1 = o prazo inicial segue o calendário da cerimônia (colação e diplomas).
  setor_inicial_sigla TEXT NULL CHECK (setor_inicial_sigla IS NULL OR length(setor_inicial_sigla) BETWEEN 1 AND 40), -- N0 | Sigla do setor que atende o serviço enquanto ninguém escolher outro; NULL = o mestre precisa escolher.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 0), -- N0 | Posição na tela.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = fora das telas e do cálculo.
);

-- @tabela ate_modos_destino
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Modos de destino de um pedido novo. Fica em tabela para aceitar outro modo no futuro sem mudar o esquema (DIS-R10).
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, DIS-R01 e DIS-R10.
-- @consumidores ATE.DESTINO.GRAVAR e tela Serviços e destinos.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_modos_destino (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código do modo.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Nome exibido.
  exige_pessoa INTEGER NOT NULL CHECK (exige_pessoa IN (0, 1)) -- N0 | 1 = o destino precisa de uma pessoa.
);

-- @tabela ate_parametros_tipos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Parâmetros numéricos que a chefia pode mudar no próprio setor, com o padrão e os limites. A 1A traz só o prazo do setor; os demais entram com a etapa que os usa.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 12.2.
-- @consumidores ATE.PARAMETRO.GRAVAR e tela Serviços e destinos.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_parametros_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código do parâmetro.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 80), -- N0 | Nome exibido.
  unidade_medida TEXT NOT NULL CHECK (unidade_medida IN ('DIAS_UTEIS', 'DIAS_CORRIDOS')), -- N0 | Como o número é contado.
  padrao INTEGER NOT NULL CHECK (typeof(padrao) = 'integer'), -- N0 | Valor usado enquanto o setor não escolher outro.
  minimo INTEGER NOT NULL CHECK (typeof(minimo) = 'integer' AND minimo >= 1), -- N0 | Menor valor aceito.
  maximo INTEGER NOT NULL CHECK (typeof(maximo) = 'integer'), -- N0 | Maior valor aceito.
  CHECK (minimo <= padrao AND padrao <= maximo)
);

-- @tabela ate_orgaos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Órgãos que dão parecer. A lista existe para o cadastro de pareceristas; o fluxo de pareceres é da etapa 2B.
-- @classe N0
-- @retencao Permanente.
-- @origem Arquitetura dos chamados, seção 6.4.
-- @consumidores ATE.PARECERISTA.GRAVAR e aba Pareceristas da tela Cargos.
-- @alteracao Só por migration.
-- @exclusao Não.
CREATE TABLE ate_orgaos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'), -- N0 | Código do órgão.
  nome TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 120), -- N0 | Nome exibido.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita cadastro novo.
);

-- @tabela ate_servico_setores
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Qual setor atende cada serviço. Uma linha por versão; a vigente tem fim_em NULL. Sem linha, vale o setor inicial do serviço.
-- @classe N1
-- @retencao Permanente: a versão anterior é fechada, nunca apagada.
-- @origem Novo (arquitetura dos chamados, CFG-R04 e seção 12.1).
-- @consumidores Telas Cargos e Serviços e destinos; cálculo do destino previsto; observação do alcance.
-- @alteracao Só por ATE.SERVICO.SETOR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (definido_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem definiu.
CREATE TABLE ate_servico_setores (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço.
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor que atende.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Número da versão do serviço (concorrência otimista).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Desde quando vale (UTC, relógio do banco).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando outra versão tomou o lugar; NULL = vigente.
  definido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  UNIQUE (servico_codigo, versao)
);
CREATE UNIQUE INDEX ate_servico_setores_vigente ON ate_servico_setores (servico_codigo) WHERE fim_em IS NULL; -- Um serviço tem um setor de cada vez.
CREATE INDEX ate_servico_setores_unidade ON ate_servico_setores (unidade_id); -- Chave estrangeira; serviços de um setor.

-- @tabela ate_chefias
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Quem chefia cada setor e quem substitui, com vigência. Início inclusivo e fim exclusivo, pelo relógio do banco (CAR-R01 a CAR-R10).
-- @classe N1
-- @retencao Permanente: encerrar fecha a vigência e nada é apagado.
-- @origem Novo (arquitetura dos chamados, seção 2.5).
-- @consumidores Guarda das operações ATE; telas Cargos e Serviços e destinos; trava do Financeiro em ACE.PORTAL.CONFIGURAR; observação do alcance.
-- @alteracao ATE.CHEFIA.GRAVAR, ATE.CHEFIA.SUBSTITUIR e ATE.AFASTAMENTO.GRAVAR (substituição criada com o afastamento), no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (concedida_por_pessoa_id), (encerrada_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem concedeu ou encerrou.
CREATE TABLE ate_chefias (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  papel TEXT NOT NULL CHECK (papel IN ('TITULAR', 'SUBSTITUTA')), -- N0 | Titular ou substituta.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem ocupa: sempre uma pessoa (CAR-R09).
  titular_chefia_id TEXT NULL REFERENCES ate_chefias (id), -- N0 | Na substituição, a chefia substituída.
  nome_exibido TEXT NULL CHECK (nome_exibido IS NULL OR (nome_exibido = trim(nome_exibido) AND length(nome_exibido) BETWEEN 2 AND 80)), -- N1 | Nome do cargo na tela; texto livre, sem efeito em permissão (CAR-R08). NULL na substituição.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando vale (UTC), inclusivo.
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Até quando vale (UTC), exclusivo; NULL só na titular, sem término marcado.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando alguém encerrou antes da hora; NULL = segue o período.
  encerrada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem encerrou.
  concedida_em TEXT NOT NULL CHECK (concedida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando foi gravada (UTC).
  concedida_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem concedeu.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (fim_em IS NULL OR fim_em >= inicio_em),
  CHECK ((papel = 'TITULAR' AND titular_chefia_id IS NULL AND nome_exibido IS NOT NULL) OR (papel = 'SUBSTITUTA' AND titular_chefia_id IS NOT NULL AND fim_em IS NOT NULL AND nome_exibido IS NULL)),
  CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL)),
  CHECK (encerrada_em IS NULL OR fim_em IS NOT NULL)
);
CREATE INDEX ate_chefias_setor ON ate_chefias (unidade_id, papel, inicio_em); -- Chave estrangeira; chefia em exercício e histórico do setor.
CREATE INDEX ate_chefias_pessoa ON ate_chefias (pessoa_id, fim_em); -- Chave estrangeira; cargos de uma pessoa.
CREATE INDEX ate_chefias_titular ON ate_chefias (titular_chefia_id) WHERE titular_chefia_id IS NOT NULL; -- Chave estrangeira; substituições de uma chefia.
-- Duas titulares, ou duas substitutas, não ocupam o mesmo setor no mesmo
-- período (CAR-R01, G-04). Período vazio (encerrado antes de começar) não conta.
CREATE TRIGGER ate_chefias_sem_sobreposicao_inclusao BEFORE INSERT ON ate_chefias
WHEN (NEW.fim_em IS NULL OR NEW.fim_em > NEW.inicio_em) AND EXISTS (SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id = NEW.unidade_id AND c.papel = NEW.papel AND c.id <> NEW.id AND (c.fim_em IS NULL OR c.fim_em > c.inicio_em) AND c.inicio_em < coalesce(NEW.fim_em, '9999') AND NEW.inicio_em < coalesce(c.fim_em, '9999'))
BEGIN SELECT RAISE(ABORT, 'ate_chefias: período já ocupado no setor'); END;
CREATE TRIGGER ate_chefias_sem_sobreposicao_alteracao BEFORE UPDATE ON ate_chefias
WHEN (NEW.fim_em IS NULL OR NEW.fim_em > NEW.inicio_em) AND EXISTS (SELECT 1 FROM ate_chefias AS c WHERE c.unidade_id = NEW.unidade_id AND c.papel = NEW.papel AND c.id <> NEW.id AND (c.fim_em IS NULL OR c.fim_em > c.inicio_em) AND c.inicio_em < coalesce(NEW.fim_em, '9999') AND NEW.inicio_em < coalesce(c.fim_em, '9999'))
BEGIN SELECT RAISE(ABORT, 'ate_chefias: período já ocupado no setor'); END;
CREATE TRIGGER ate_chefias_sem_exclusao BEFORE DELETE ON ate_chefias
BEGIN SELECT RAISE(ABORT, 'ate_chefias não se apaga: encerre a vigência'); END;

-- @tabela ate_autorizacoes
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Autorizações pontuais dadas a uma pessoa, fora do cargo. Hoje só a de conferir a identidade de externos, que nenhuma operação usa antes da etapa 5.
-- @classe N1
-- @retencao Permanente: encerrar fecha a vigência.
-- @origem Novo (arquitetura dos chamados, seção 2.5).
-- @consumidores Aba Autorizações da tela Cargos.
-- @alteracao Só por ATE.AUTORIZACAO.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (concedida_por_pessoa_id), (encerrada_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem concedeu ou encerrou.
CREATE TABLE ate_autorizacoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem recebe: sempre uma pessoa (CAR-R09).
  tipo TEXT NOT NULL CHECK (tipo IN ('CONFERIR_IDENTIDADE')), -- N0 | O que a pessoa pode fazer. Responder ao solicitante é do parecerista e fica em ate_pareceristas.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Desde quando vale (UTC), inclusivo.
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Até quando vale (UTC), exclusivo; NULL = sem término marcado.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando alguém encerrou antes da hora.
  encerrada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem encerrou.
  concedida_em TEXT NOT NULL CHECK (concedida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando foi gravada (UTC).
  concedida_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem concedeu.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (fim_em IS NULL OR fim_em >= inicio_em),
  CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL)),
  CHECK (encerrada_em IS NULL OR fim_em IS NOT NULL)
);
CREATE INDEX ate_autorizacoes_pessoa ON ate_autorizacoes (pessoa_id, tipo, inicio_em); -- Chave estrangeira; autorizações de uma pessoa.

-- @tabela ate_pareceristas
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Quem pode dar parecer por um órgão, com mandato. A 1A só guarda o cadastro; pedir e dar parecer é da etapa 2B (seção 6.4).
-- @classe N1
-- @retencao Permanente: encerrar fecha a vigência.
-- @origem Novo (arquitetura dos chamados, seção 6.4).
-- @consumidores Aba Pareceristas da tela Cargos.
-- @alteracao Só por ATE.PARECERISTA.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (cadastrada_por_pessoa_id), (encerrada_por_pessoa_id), (responde_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem cadastrou, encerrou ou autorizou.
CREATE TABLE ate_pareceristas (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  orgao_codigo TEXT NOT NULL REFERENCES ate_orgaos (codigo), -- N0 | Órgão.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem dá parecer: sempre uma pessoa (CAR-R09).
  condicao TEXT NOT NULL CHECK (condicao IN ('TITULAR', 'SUBSTITUTA')), -- N0 | Titular, ou substituta de uma titular.
  titular_id TEXT NULL REFERENCES ate_pareceristas (id), -- N0 | Na substituta, a titular substituída.
  responde_solicitante INTEGER NOT NULL DEFAULT 0 CHECK (responde_solicitante IN (0, 1)), -- N0 | 1 = pode responder ao solicitante, quando o servidor também autorizar no pedido.
  responde_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem autorizou a resposta.
  responde_em TEXT NULL CHECK (responde_em IS NULL OR responde_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando a resposta foi autorizada (UTC).
  afastada_inicio_em TEXT NULL CHECK (afastada_inicio_em IS NULL OR afastada_inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início do afastamento da titular (UTC), inclusivo; sem motivo.
  afastada_fim_em TEXT NULL CHECK (afastada_fim_em IS NULL OR afastada_fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim do afastamento da titular (UTC), exclusivo.
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início do mandato (UTC), inclusivo.
  fim_em TEXT NOT NULL CHECK (fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim do mandato (UTC), exclusivo.
  encerrada_em TEXT NULL CHECK (encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando alguém encerrou antes da hora.
  encerrada_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem encerrou.
  cadastrada_em TEXT NOT NULL CHECK (cadastrada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando foi gravada (UTC).
  cadastrada_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem cadastrou.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (fim_em >= inicio_em),
  CHECK ((condicao = 'SUBSTITUTA') = (titular_id IS NOT NULL)),
  CHECK ((responde_solicitante = 1) = (responde_por_pessoa_id IS NOT NULL)),
  CHECK ((responde_por_pessoa_id IS NULL) = (responde_em IS NULL)),
  CHECK ((afastada_inicio_em IS NULL) = (afastada_fim_em IS NULL)),
  CHECK (afastada_inicio_em IS NULL OR (condicao = 'TITULAR' AND afastada_fim_em > afastada_inicio_em)),
  CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))
);
CREATE INDEX ate_pareceristas_orgao ON ate_pareceristas (orgao_codigo, inicio_em); -- Chave estrangeira; pareceristas de um órgão.
CREATE INDEX ate_pareceristas_pessoa ON ate_pareceristas (pessoa_id); -- Chave estrangeira; cadastros de uma pessoa.
CREATE INDEX ate_pareceristas_titular ON ate_pareceristas (titular_id) WHERE titular_id IS NOT NULL; -- Chave estrangeira; substitutas de uma titular.

-- @tabela ate_destinos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Para quem vai o pedido novo de cada serviço, no setor que o atende. Uma linha por versão; sem linha, a chefia distribui (CFG-R02).
-- @classe N1
-- @retencao Permanente: a versão anterior é fechada, nunca apagada.
-- @origem Novo (arquitetura dos chamados, DIS-R01 a DIS-R03).
-- @consumidores Tela Serviços e destinos; cálculo do destino previsto; observação do alcance.
-- @alteracao Só por ATE.DESTINO.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (modo_codigo), (definido_por_pessoa_id): modo é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu.
CREATE TABLE ate_destinos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço.
  modo_codigo TEXT NOT NULL REFERENCES ate_modos_destino (codigo), -- N0 | Modo do destino.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa do destino direto; NULL quando a chefia distribui.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Número da versão no setor e serviço (concorrência otimista).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Desde quando vale (UTC, relógio do banco).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando outra versão tomou o lugar; NULL = vigente.
  definido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  UNIQUE (unidade_id, servico_codigo, versao),
  CHECK ((modo_codigo = 'CHEFIA_DISTRIBUI' AND pessoa_id IS NULL) OR modo_codigo <> 'CHEFIA_DISTRIBUI')
);
CREATE UNIQUE INDEX ate_destinos_vigente ON ate_destinos (unidade_id, servico_codigo) WHERE fim_em IS NULL; -- Um destino vigente por setor e serviço.
CREATE INDEX ate_destinos_servico ON ate_destinos (servico_codigo, inicio_em); -- Chave estrangeira; destino de um serviço numa data.
CREATE INDEX ate_destinos_pessoa ON ate_destinos (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira; destinos de uma pessoa.

-- @tabela ate_prazos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Prazo de cada serviço no setor. Uma linha por versão; sem linha, vale o do setor ou, em colação e diplomas, o calendário da cerimônia. A contagem dos dias é da etapa 4.
-- @classe N0
-- @retencao Permanente: a versão anterior é fechada, nunca apagada.
-- @origem Novo (arquitetura dos chamados, PRZ-R01).
-- @consumidores Tela Serviços e destinos.
-- @alteracao Só por ATE.PRAZO.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (servico_codigo), (definido_por_pessoa_id): serviço é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu.
CREATE TABLE ate_prazos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  servico_codigo TEXT NOT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço.
  modo TEXT NOT NULL CHECK (modo IN ('SETOR', 'PROPRIO', 'CALENDARIO')), -- N0 | O do setor, próprio ou calendário da cerimônia.
  dias_uteis INTEGER NULL CHECK (dias_uteis IS NULL OR (typeof(dias_uteis) = 'integer' AND dias_uteis BETWEEN 1 AND 365)), -- N0 | Dias úteis do prazo próprio.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Número da versão no setor e serviço (concorrência otimista).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Desde quando vale (UTC, relógio do banco).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando outra versão tomou o lugar; NULL = vigente.
  definido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  UNIQUE (unidade_id, servico_codigo, versao),
  CHECK ((modo = 'PROPRIO') = (dias_uteis IS NOT NULL))
);
CREATE UNIQUE INDEX ate_prazos_vigente ON ate_prazos (unidade_id, servico_codigo) WHERE fim_em IS NULL; -- Um prazo vigente por setor e serviço.

-- @tabela ate_parametros
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Parâmetros numéricos do setor. Uma linha por versão; sem linha, vale o padrão de ate_parametros_tipos (CFG-R02).
-- @classe N0
-- @retencao Permanente: a versão anterior é fechada, nunca apagada.
-- @origem Novo (arquitetura dos chamados, seção 12.2).
-- @consumidores Tela Serviços e destinos.
-- @alteracao Só por ATE.PARAMETRO.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (parametro_codigo), (definido_por_pessoa_id): parâmetro é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu.
CREATE TABLE ate_parametros (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor.
  parametro_codigo TEXT NOT NULL REFERENCES ate_parametros_tipos (codigo), -- N0 | Parâmetro.
  valor INTEGER NOT NULL CHECK (typeof(valor) = 'integer' AND valor >= 1), -- N0 | Valor escolhido.
  versao INTEGER NOT NULL CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Número da versão no setor e parâmetro (concorrência otimista).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Desde quando vale (UTC, relógio do banco).
  fim_em TEXT NULL CHECK (fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Quando outra versão tomou o lugar; NULL = vigente.
  definido_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem definiu.
  UNIQUE (unidade_id, parametro_codigo, versao)
);
CREATE UNIQUE INDEX ate_parametros_vigente ON ate_parametros (unidade_id, parametro_codigo) WHERE fim_em IS NULL; -- Um valor vigente por setor e parâmetro.

-- @tabela ate_afastamentos
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Períodos em que uma pessoa do setor está fora e quem cobre os pedidos novos dela. Sem motivo, porque é dado pessoal (DIS-R04).
-- @classe N1
-- @retencao Permanente: encerrar fecha a vigência.
-- @origem Novo (arquitetura dos chamados, DIS-R04 e CAR-R07).
-- @consumidores Tela Serviços e destinos; cálculo do destino previsto.
-- @alteracao Só por ATE.AFASTAMENTO.GRAVAR, no batch da auditoria.
-- @exclusao Não.
-- @fk_sem_indice (registrado_por_pessoa_id), (encerrado_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem registrou ou encerrou.
CREATE TABLE ate_afastamentos (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N0 | Identificador (UUID).
  unidade_id TEXT NOT NULL REFERENCES ins_unidades (id), -- N0 | Setor em que foi registrado.
  pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem está fora.
  cobertura_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem cobre a fila; NULL = os pedidos novos ficam sem responsável.
  substituicao_id TEXT NULL REFERENCES ate_chefias (id), -- N0 | Quando quem se afasta é a chefia titular, a substituição que cobre o período (CAR-R07).
  inicio_em TEXT NOT NULL CHECK (inicio_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Início (UTC), inclusivo.
  fim_em TEXT NOT NULL CHECK (fim_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Fim (UTC), exclusivo.
  encerrado_em TEXT NULL CHECK (encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando alguém encerrou antes da hora.
  encerrado_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem encerrou.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Quando foi gravado (UTC).
  registrado_por_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem registrou.
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N0 | Concorrência otimista.
  CHECK (fim_em >= inicio_em),
  CHECK (cobertura_pessoa_id IS NULL OR cobertura_pessoa_id <> pessoa_id),
  CHECK ((encerrado_em IS NULL) = (encerrado_por_pessoa_id IS NULL))
);
CREATE INDEX ate_afastamentos_setor ON ate_afastamentos (unidade_id, fim_em); -- Chave estrangeira; afastamentos atuais do setor.
CREATE INDEX ate_afastamentos_pessoa ON ate_afastamentos (pessoa_id, fim_em); -- Chave estrangeira; ausência de uma pessoa numa data.
CREATE INDEX ate_afastamentos_cobertura ON ate_afastamentos (cobertura_pessoa_id) WHERE cobertura_pessoa_id IS NOT NULL; -- Chave estrangeira; coberturas de uma pessoa.
CREATE INDEX ate_afastamentos_substituicao ON ate_afastamentos (substituicao_id) WHERE substituicao_id IS NOT NULL; -- Chave estrangeira; afastamentos que dependem de uma substituição.

-- @tabela ate_historico
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Histórico legível de cargos e configuração: quem fez, em que papel, o que era, o que ficou e desde quando vale (CFG-R03, CAR-R06, CAR-R10). A auditoria continua em aud_eventos e aud_alteracoes.
-- @classe N1
-- @retencao Permanente.
-- @origem Novo (arquitetura dos chamados, seção 12.5).
-- @consumidores Histórico das telas Cargos e Serviços e destinos.
-- @alteracao Só inserção, no batch da operação ATE.
-- @exclusao Nunca.
-- @fk_sem_indice (autor_pessoa_id), (servico_codigo), (pessoa_id): a tela lê o histórico pelo setor ou pelo registro; pessoas e serviços não se apagam.
CREATE TABLE ate_historico (
  id INTEGER PRIMARY KEY, -- N0 | Sequencial.
  execucao_id TEXT NOT NULL CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N0 | Execução que gravou; liga com aud_eventos.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da gravação (UTC, relógio do banco).
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem fez.
  papel TEXT NOT NULL CHECK (papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA')), -- N1 | Em que papel fez; SUBSTITUTA = em substituição à chefia.
  registro TEXT NOT NULL CHECK (registro IN ('CHEFIA', 'SUBSTITUICAO', 'SERVICO_SETOR', 'AUTORIZACAO', 'PARECERISTA', 'DESTINO', 'PRAZO', 'PARAMETRO', 'AFASTAMENTO')), -- N0 | O que mudou.
  registro_id TEXT NOT NULL CHECK (length(registro_id) = 36 AND registro_id NOT GLOB '*[^0-9a-f-]*' AND substr(registro_id, 9, 1) || substr(registro_id, 14, 1) || substr(registro_id, 19, 1) || substr(registro_id, 24, 1) = '----' AND length(replace(registro_id, '-', '')) = 32), -- N0 | Identificador da linha gravada.
  acao TEXT NOT NULL CHECK (acao IN ('INCLUIU', 'ALTEROU', 'ENCERROU', 'INCORPOROU')), -- N0 | O que foi feito.
  unidade_id TEXT NULL REFERENCES ins_unidades (id), -- N0 | Setor, quando há.
  servico_codigo TEXT NULL REFERENCES ate_servicos (codigo), -- N0 | Serviço, quando há.
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa de quem trata a mudança, quando há.
  anterior_json TEXT NULL CHECK (anterior_json IS NULL OR (json_valid(anterior_json) AND length(anterior_json) <= 2000)), -- N1 | Valores antes; só códigos, identificadores, datas e o nome do cargo.
  novo_json TEXT NOT NULL CHECK (json_valid(novo_json) AND length(novo_json) <= 2000), -- N1 | Valores depois; só códigos, identificadores, datas e o nome do cargo.
  vale_desde TEXT NOT NULL CHECK (vale_desde GLOB '????-??-??T??:??:??.???Z') -- N1 | Desde quando a mudança vale (UTC).
);
CREATE INDEX ate_historico_setor ON ate_historico (unidade_id, id); -- Chave estrangeira; histórico de um setor, do mais recente para o mais antigo.
CREATE INDEX ate_historico_registro ON ate_historico (registro, registro_id); -- Histórico de um cargo ou configuração.
CREATE TRIGGER ate_historico_sem_alteracao BEFORE UPDATE ON ate_historico
BEGIN SELECT RAISE(ABORT, 'ate_historico aceita só inclusão'); END;
CREATE TRIGGER ate_historico_sem_exclusao BEFORE DELETE ON ate_historico
BEGIN SELECT RAISE(ABORT, 'ate_historico aceita só inclusão'); END;

-- @tabela ate_observacoes
-- @dominio Atendimento
-- @modulo ate
-- @finalidade Contagem diária do que o alcance futuro (ESC-R01 a ESC-R10) decidiria em cada operação que hoje já responde. Não guarda pedido, pessoa, nome, e-mail nem texto; a última execução leva ao evento da auditoria.
-- @classe N0
-- @retencao Durante a etapa 1A; o expurgo é decidido com a virada da 1B.
-- @origem Novo (mandato CHAMADOS-IMP-1A01, seção 3.4).
-- @consumidores ATE.OBSERVACAO.CONSULTAR e aba Observação da tela Cargos.
-- @alteracao Inserção e soma depois da resposta da operação observada, fora do batch dela; uma falha aqui não muda a resposta.
-- @exclusao Não.
CREATE TABLE ate_observacoes (
  dia TEXT NOT NULL CHECK (dia GLOB '????-??-??'), -- N0 | Dia em Brasília.
  operacao_codigo TEXT NOT NULL REFERENCES ace_operacoes (codigo), -- N0 | Operação observada.
  servico_codigo TEXT NOT NULL CHECK (length(servico_codigo) BETWEEN 1 AND 40 AND servico_codigo NOT GLOB '*[^A-Z_.-]*'), -- N0 | Serviço do pedido; "-" quando não há um só.
  decisao TEXT NOT NULL CHECK (decisao IN ('PERMITIRIA', 'FILTRARIA', 'RECUSARIA', 'SEM_DADOS', 'JA_NEGADO')), -- N0 | O que o alcance futuro faria.
  motivo TEXT NOT NULL CHECK (length(motivo) BETWEEN 3 AND 60 AND motivo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do motivo.
  papel TEXT NOT NULL CHECK (papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA', 'SERVIDOR', 'CONTA_DE_SETOR')), -- N0 | Em que condição a conta agiu, sem dizer quem.
  resposta_atual TEXT NOT NULL CHECK (length(resposta_atual) BETWEEN 3 AND 20 AND resposta_atual NOT GLOB '*[^A-Z_]*'), -- N0 | O que o portal respondeu de verdade.
  quantidade INTEGER NOT NULL DEFAULT 1 CHECK (typeof(quantidade) = 'integer' AND quantidade >= 1), -- N0 | Vezes no dia.
  primeira_em TEXT NOT NULL CHECK (primeira_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Primeira vez no dia (UTC).
  ultima_em TEXT NOT NULL CHECK (ultima_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Última vez no dia (UTC).
  ultima_execucao_id TEXT NOT NULL CHECK (length(ultima_execucao_id) = 36 AND ultima_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(ultima_execucao_id, 9, 1) || substr(ultima_execucao_id, 14, 1) || substr(ultima_execucao_id, 19, 1) || substr(ultima_execucao_id, 24, 1) = '----' AND length(replace(ultima_execucao_id, '-', '')) = 32), -- N0 | Última execução contada; leva ao evento restrito da auditoria.
  PRIMARY KEY (dia, operacao_codigo, servico_codigo, decisao, motivo, papel, resposta_atual)
);
CREATE INDEX ate_observacoes_operacao ON ate_observacoes (operacao_codigo, dia); -- Chave estrangeira; dias de uma operação.
CREATE INDEX ate_observacoes_decisao ON ate_observacoes (decisao, dia); -- Recusas previstas por período.

-- Setor vigente de cada serviço: a versão aberta ou, sem escolha, o setor
-- inicial do serviço, se ele existir e estiver ativo. setor NULL = o mestre
-- ainda precisa escolher.
CREATE VIEW ate_vw_servico_setor AS SELECT s.codigo AS servico_codigo,
  coalesce(v.unidade_id, (SELECT u.id FROM ins_unidades AS u WHERE u.ambito = 'IPUSP' AND u.sigla = s.setor_inicial_sigla AND u.encerrada_em IS NULL)) AS unidade_id,
  coalesce(v.versao, 0) AS versao,
  v.inicio_em AS inicio_em,
  CASE WHEN v.id IS NULL THEN 1 ELSE 0 END AS inicial
  FROM ate_servicos AS s LEFT JOIN ate_servico_setores AS v ON v.servico_codigo = s.codigo AND v.fim_em IS NULL
  WHERE s.ativo = 1;

-- @seed serviços, modos, parâmetro, órgão e operações do módulo ate. Nenhuma pessoa, setor ou permissão.
INSERT INTO ate_servicos (codigo, nome, menu_id, lado, segue_calendario, setor_inicial_sigla, ordem) VALUES
  ('TRT', 'Trancamento total', 'gerenciador-trancamento', NULL, 0, 'GRADIP', 0),
  ('TRP', 'Trancamento parcial', 'gerenciador-trancamento-parcial', NULL, 0, 'GRADIP', 1),
  ('EXC', 'Exclusão de disciplinas', 'gerenciador-exclusao', NULL, 0, 'GRADIP', 2),
  ('HAB', 'Habilitações', 'gerenciador-habilitacoes', NULL, 0, 'GRADIP', 3),
  ('MIX_INC', 'Intercambistas: inclusão de disciplinas', 'gerenciador-intercambio', NULL, 0, 'GRADIP', 4),
  ('MIX_EXC', 'Intercambistas: exclusão de disciplinas', 'gerenciador-intercambio', NULL, 0, 'GRADIP', 5),
  ('COL', 'Colação de grau', 'diplomas', NULL, 1, 'GRADIP', 6),
  ('DIP', 'Diplomas', 'diplomas', NULL, 1, 'GRADIP', 7),
  ('BUSP', '2ª via do BUSP', 'gerenciador-busp', 'GRADUACAO', 0, 'GRADIP', 8),
  ('BUSP.FINANCEIRO', '2ª via do BUSP: etapa da Contabilidade', 'painel-financeiro', 'CONTABILIDADE', 0, NULL, 9),
  ('SOL.IDENTIFICACAO', 'Identificação de cadastro dos formulários', 'pessoas', NULL, 0, 'GRADIP', 10);
INSERT INTO ate_modos_destino (codigo, nome, exige_pessoa) VALUES
  ('CHEFIA_DISTRIBUI', 'A chefia distribui', 0),
  ('PESSOA', 'Direto para uma pessoa', 1);
INSERT INTO ate_parametros_tipos (codigo, nome, unidade_medida, padrao, minimo, maximo) VALUES
  ('PRAZO_SETOR', 'Prazo do setor', 'DIAS_UTEIS', 10, 1, 365);
INSERT INTO ate_orgaos (codigo, nome) VALUES
  ('COMISSAO_GRADUACAO', 'Comissão de Graduação');

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('ATE.CARGOS.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Lista chefias, substituições, setor de cada serviço, pareceristas e autorizações, com os setores sem chefia em exercício; somente mestre.', '0.1.0', 1),
  ('ATE.CARGOS.MEUS', 'ate', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Diz à pessoa da sessão os cargos que ela ocupa, vai ocupar ou ocupou há pouco.', '0.1.0', 1),
  ('ATE.CHEFIA.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Concede, altera ou encerra a chefia de um setor; somente mestre. Recusa quem tem o menu exclusivo do outro lado do BUSP.', '0.1.0', 1),
  ('ATE.CHEFIA.SUBSTITUIR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Indica, altera ou encerra a substituição da chefia, com início e fim; titular em exercício ou mestre. Quem substitui não indica outra pessoa.', '0.1.0', 1),
  ('ATE.SERVICO.SETOR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Define qual setor atende um serviço; somente mestre.', '0.1.0', 1),
  ('ATE.AUTORIZACAO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Dá, altera ou encerra a autorização pessoal para conferir identidade; somente mestre.', '0.1.0', 1),
  ('ATE.PARECERISTA.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Cadastra, altera ou encerra um parecerista de um órgão; somente mestre. Não abre pedido de parecer.', '0.1.0', 1),
  ('ATE.CONFIG.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Configuração do setor: destinos, prazos, afastamentos, padrões, destino previsto e histórico; chefia em exercício ou mestre.', '0.1.0', 1),
  ('ATE.DESTINO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Define para quem vai o pedido novo de cada serviço do setor; chefia em exercício ou mestre. Não move pedido.', '0.1.0', 1),
  ('ATE.PRAZO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Define o prazo de cada serviço do setor; chefia em exercício ou mestre. Não altera pedido aberto.', '0.1.0', 1),
  ('ATE.PARAMETRO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Define um parâmetro numérico do setor, como o prazo padrão; chefia em exercício ou mestre.', '0.1.0', 1),
  ('ATE.AFASTAMENTO.GRAVAR', 'ate', 'ALTERACAO', 'PERFIL', 'MEDIA', 0, 'Registra, altera ou encerra o afastamento de uma pessoa do setor e quem cobre; chefia em exercício ou mestre. Afastar a chefia exige substituição.', '0.1.0', 1),
  ('ATE.OBSERVACAO.CONSULTAR', 'ate', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Contagem do que o alcance futuro permitiria, filtraria ou recusaria, por dia, operação e motivo; somente mestre.', '0.1.0', 1);
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0081_ate_cargos_e_configuracao.sql', 'ate', 'EXPANSAO', 0, 'Cria o módulo ate (atendimento) só com a parte da etapa 1A: chefias e substituições, autorizações pontuais, pareceristas, setor de cada serviço, destino, prazo e parâmetro por setor, afastamentos, histórico próprio e a contagem da observação do alcance. Só acrescenta: nenhuma tabela existente muda, nenhum pedido ganha responsável e nenhum acesso é concedido. As operações só respondem com a chave CHAMADOS_1A ligada no Worker.', 'ADR-B007', 'CAR-R01, CAR-R03, CAR-R04, CAR-R05, CAR-R06, CAR-R07, CAR-R08, CAR-R09, CAR-R10, CAR-R11, DIS-R01, DIS-R02, DIS-R03, DIS-R04, DIS-R09, DIS-R10, CFG-R02, CFG-R03, CFG-R04, CFG-R05, CFG-R06, PRZ-R01, ESC-R01, BUSP-R10. Mandato CHAMADOS-IMP-1A01, de 27/12/2026.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '6867cc71e57fa81a993da9c825d7cec41dd020df0272f87b184d2f6e1daa9a68');
