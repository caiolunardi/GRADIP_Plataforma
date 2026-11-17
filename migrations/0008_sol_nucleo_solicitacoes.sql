-- =====================================================================
-- MIGRATION 0008_sol_nucleo_solicitacoes.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/08_sol.sql (sha256 3f8039a074221c4e50b3738d6bc639ccd7d0a08cbac0819cb52bf9515dbf0b43).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela sol_tipos
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Tipos de solicitação, cada um de um módulo de domínio, com as escolhas que variam por tipo: prefixo de protocolo e se aceita pedido com identificação pendente. O prazo do tipo é o do serviço do seu módulo (ins_servicos.modulo_codigo, INS-R06), que é dado de cada ambiente e por isso não é coluna deste catálogo (ADR-B009).
-- @classe N0
-- @retencao Permanente.
-- @origem Formulários do legado (um por tipo). O único protocolo existente é o da colação (PCG).
-- @consumidores sol_solicitacoes, sol_estados, sol_sequencias_protocolo, painel do aluno, painel da equipe.
-- @alteracao Só por migration do módulo dono do tipo.
-- @exclusao Nunca.
CREATE TABLE sol_tipos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 10 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do tipo (ex.: EXC, COL).
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 120), -- N0 | Nome do tipo.
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo dono do subtipo e das transições.
  prefixo_protocolo TEXT NULL UNIQUE CHECK (prefixo_protocolo IS NULL OR (length(prefixo_protocolo) = 3 AND prefixo_protocolo NOT GLOB '*[^A-Z]*')), -- N0 | Prefixo do número de protocolo; NULL = tipo sem protocolo (decisão DP-05).
  aceita_identificacao_pendente INTEGER NOT NULL CHECK (aceita_identificacao_pendente IN (0, 1)), -- N0 | 1 = o pedido é protocolado mesmo sem cadastro confirmado (SOL-R02; para os tipos além da colação, decisão DP-06).
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 1000), -- N0 | O que o tipo de pedido é.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não aceita pedido novo.
);
CREATE INDEX sol_tipos_modulo ON sol_tipos (modulo_codigo); -- Chave estrangeira.

-- @tabela sol_estados
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Estados possíveis de cada tipo de solicitação, com rótulo para a equipe, rótulo para o aluno, classe (aberta ou encerrada) e se o estado pede ação da equipe. A coluna requer_acao_equipe é o critério único de pendência (SOL-R07, DP-14), no lugar dos contadores por posição do legado.
-- @classe N0
-- @retencao Permanente; estado em desuso fica com ativo = 0.
-- @origem Coluna Situação de cada planilha do legado ("pendente", "Concluído", "concluído") e estados da colação 2.0 (Recebimento, Cadastro, Encaminhamento).
-- @consumidores sol_solicitacoes, sol_eventos, telas, contadores de pendência.
-- @alteracao Só por migration do módulo dono do tipo.
-- @exclusao Nunca.
CREATE TABLE sol_estados (
  tipo_codigo TEXT NOT NULL REFERENCES sol_tipos (codigo), -- N0 | Tipo de solicitação.
  codigo TEXT NOT NULL CHECK (length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do estado.
  rotulo TEXT NOT NULL CHECK (length(rotulo) BETWEEN 2 AND 80), -- N0 | Rótulo para a equipe.
  rotulo_publico TEXT NOT NULL CHECK (length(rotulo_publico) BETWEEN 2 AND 120), -- N0 | Rótulo para o aluno (o formulário da colação nunca diz "deferido"; SOL-R01).
  classe TEXT NOT NULL CHECK (classe IN ('ABERTA', 'ENCERRADA')), -- N0 | ABERTA: pedido ativo; ENCERRADA: ciclo terminado (pode ser reaberto se o módulo permitir).
  requer_acao_equipe INTEGER NOT NULL CHECK (requer_acao_equipe IN (0, 1)), -- N0 | 1 = conta como pendência da equipe.
  inicial INTEGER NOT NULL DEFAULT 0 CHECK (inicial IN (0, 1)), -- N0 | 1 = estado de um pedido recém-recebido com identificação confirmada; é também o estado para onde a confirmação da identificação leva o pedido.
  identificacao_rejeitada INTEGER NOT NULL DEFAULT 0 CHECK (identificacao_rejeitada IN (0, 1)), -- N0 | 1 = estado para onde a rejeição da identificação leva o pedido. O serviço de sol escolhe pelo papel, nunca pelo código (ARQUITETURA.md, seção 4, R5); tipo sem esse estado não aceita a rejeição enquanto a DP-06 não decidir.
  ordem INTEGER NOT NULL CHECK (typeof(ordem) = 'integer' AND ordem >= 1), -- N0 | Ordem de exibição.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 500), -- N0 | Quando o pedido está neste estado.
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), -- N0 | 0 = não é mais atribuído (pode existir em pedido antigo).
  PRIMARY KEY (tipo_codigo, codigo),
  CHECK (classe = 'ABERTA' OR inicial = 0),
  CHECK (classe = 'ENCERRADA' OR identificacao_rejeitada = 0)
);
CREATE UNIQUE INDEX sol_estados_inicial ON sol_estados (tipo_codigo) WHERE inicial = 1; -- Um estado inicial por tipo.
CREATE UNIQUE INDEX sol_estados_identificacao_rejeitada ON sol_estados (tipo_codigo) WHERE identificacao_rejeitada = 1; -- No máximo um estado de identificação rejeitada por tipo.

-- @tabela sol_tipos_evento
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Tipos de evento da linha do tempo de uma solicitação.
-- @classe N0
-- @retencao Permanente.
-- @origem Aba EVENTOS de PEDIDOS_COLACAO (PROTOCOLO_CRIADO, CORRECAO_INICIADA, RECEBIDO, CORRECAO_RECEBIDA, RECIBO_ENVIADO, RECIBO_FALHOU) e ações dos gerenciadores (concluir, reabrir, avisar).
-- @consumidores sol_eventos.
-- @alteracao Só por migration.
-- @exclusao Nunca.
CREATE TABLE sol_tipos_evento (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do evento.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 300), -- N0 | O que aconteceu.
  visivel_titular_padrao INTEGER NOT NULL CHECK (visivel_titular_padrao IN (0, 1)) -- N0 | 1 = aparece em "Meus pedidos" salvo indicação em contrário.
);

-- @tabela sol_motivos_identificacao
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Motivos de um pedido entrar com identificação pendente. O motivo nunca vai para a página nem para o recibo (SOL-R06).
-- @classe N0
-- @retencao Permanente.
-- @origem Coluna "Motivo do cadastro" de PROTOCOLOS (colação 2.0). Motivos que o cadastro único torna impossíveis ficam com ativo = 0, só para pedidos migrados.
-- @consumidores sol_solicitacoes, fila de identificação (módulo Pessoas).
-- @alteracao Só por migration.
-- @exclusao Nunca.
CREATE TABLE sol_motivos_identificacao (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do motivo.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 300), -- N0 | O que a equipe precisa conferir.
  ativo INTEGER NOT NULL CHECK (ativo IN (0, 1)) -- N0 | 0 = só aparece em pedido migrado do legado.
);

-- @tabela sol_sequencias_protocolo
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Último número de protocolo usado por tipo e semestre. Gera PCG-AAAAS-NNNNN sem depender de RETURNING: o batch incrementa o contador e insere o pedido lendo o contador (INTEGRIDADE_E_CONCORRENCIA.md, seção 5). Número nunca é reaproveitado.
-- @classe N0
-- @retencao Permanente.
-- @origem Protocolo da colação 2.0 (COL-R01).
-- @consumidores Serviço de sol (criação de pedido).
-- @alteracao Só incremento, no mesmo batch da criação do pedido.
-- @exclusao Nunca.
CREATE TABLE sol_sequencias_protocolo (
  tipo_codigo TEXT NOT NULL REFERENCES sol_tipos (codigo), -- N0 | Tipo.
  periodo_chave TEXT NOT NULL CHECK (length(periodo_chave) = 5 AND periodo_chave NOT GLOB '*[^0-9]*'), -- N0 | Semestre AAAAS do protocolo (na colação, o semestre da colação).
  ultimo_numero INTEGER NOT NULL CHECK (typeof(ultimo_numero) = 'integer' AND ultimo_numero BETWEEN 0 AND 99999), -- N0 | Último número emitido; o próximo é este + 1.
  PRIMARY KEY (tipo_codigo, periodo_chave)
);

-- @tabela sol_solicitacoes
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Supertipo de todo pedido: protocolo, chave de envio (idempotência), conta que enviou, pessoa solicitante quando confirmada, dados declarados enquanto a identificação está pendente, semestre, janela, instante de recebimento (usado no prazo) e estado atual.
-- @classe N2
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Uma linha por pedido de cada planilha de respostas do legado (Exclusão: uma linha por disciplina com o mesmo Pedido ID, agrupadas na migração); PROTOCOLOS da colação 2.0.
-- @consumidores Subtipos dos módulos, Meus pedidos, filas da equipe, contadores de pendência, fila de identificação (Pessoas).
-- @alteracao Criação pelo serviço de sol a pedido do módulo; estado mudado só pelo módulo dono do tipo, por operação auditada, com evento em sol_eventos no mesmo batch. Enquanto a identificação está pendente, a correção do módulo do tipo atualiza os dados informados (nome, Nº USP, ano de ingresso) pelo serviço de sol, e a versão sobe.
-- @exclusao Não.
CREATE TABLE sol_solicitacoes (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID). Nos tipos com Registro ID no legado, é o próprio Registro ID.
  tipo_codigo TEXT NOT NULL REFERENCES sol_tipos (codigo), -- N0 | Tipo do pedido.
  protocolo TEXT NULL UNIQUE CHECK (protocolo IS NULL OR (length(protocolo) = 15 AND protocolo GLOB '???-?????-?????' AND protocolo NOT GLOB '*[^A-Z0-9-]*')), -- N2 | Número mostrado ao aluno (PCG-AAAAS-NNNNN); NULL nos tipos sem protocolo.
  chave_envio TEXT NOT NULL UNIQUE CHECK (length(chave_envio) BETWEEN 8 AND 64), -- N1 | Chave sorteada pela página para o envio; a mesma chave devolve o mesmo pedido (SOL-R03). Pedido migrado recebe chave derivada da linha de origem.
  envio_impressao TEXT NULL CHECK (envio_impressao IS NULL OR (length(envio_impressao) = 64 AND envio_impressao NOT GLOB '*[^0-9a-f]*')), -- N1 | Impressão digital do conteúdo enviado com a chave de envio (HMAC-SHA-256, I-1). Reenvio com a mesma chave e a mesma impressão devolve o pedido registrado; com outra, é recusado (CHAVE_ENVIO_DIVERGENTE). NULL nos pedidos migrados do legado.
  origem TEXT NOT NULL CHECK (origem IN ('PORTAL', 'MIGRACAO')), -- N1 | PORTAL: enviado na plataforma; MIGRACAO: veio de planilha do legado.
  identidade_id TEXT NULL REFERENCES ace_identidades (id), -- N1 | Conta que enviou; NULL só em pedido migrado.
  email_envio TEXT NOT NULL CHECK (length(email_envio) BETWEEN 6 AND 254 AND email_envio = lower(email_envio)), -- N2 | E-mail da sessão no envio (o "Endereço de e-mail" do legado).
  solicitante_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa solicitante; NULL enquanto a identificação está pendente.
  identificacao_estado TEXT NOT NULL CHECK (identificacao_estado IN ('CONFIRMADA', 'PENDENTE', 'REJEITADA')), -- N1 | Situação da identificação (o "Cadastro" da colação 2.0).
  identificacao_motivo_codigo TEXT NULL REFERENCES sol_motivos_identificacao (codigo), -- N1 | Por que está pendente; nunca exibido ao aluno.
  pessoa_provavel_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa a que a conta está vinculada quando o pedido fica pendente por DIVERGENCIA_APONTADA ou CADASTRO_INCOMPLETO. Nunca vale como solicitante nem é mostrada a outra conta.
  nome_informado TEXT NULL CHECK (nome_informado IS NULL OR length(nome_informado) BETWEEN 1 AND 500), -- N2 | Nome digitado quando não há cadastro confirmado.
  numero_usp_informado TEXT NULL CHECK (numero_usp_informado IS NULL OR (length(numero_usp_informado) BETWEEN 1 AND 15 AND numero_usp_informado NOT GLOB '*[^0-9]*')), -- N2 | Nº USP digitado ou declarado.
  ingresso_ano_informado INTEGER NULL CHECK (ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)), -- N2 | Ano de ingresso declarado enquanto a identificação não está confirmada, nos tipos que perguntam (colação, COL-R08; habilitação). É dado da identificação, como o nome e o Nº USP informados: a fila do módulo Pessoas o lê daqui, sem ler o módulo do tipo (ARQUITETURA.md, seção 4, R5).
  periodo_letivo_id TEXT NULL REFERENCES ins_periodos_letivos (id), -- N0 | Semestre de referência do pedido.
  janela_id TEXT NULL REFERENCES ins_janelas (id), -- N0 | Janela em que o pedido foi aceito; NULL em serviço contínuo e em pedido migrado sem janela conhecida.
  recebido_em TEXT NOT NULL CHECK (recebido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante do servidor no recebimento (prazo conferido uma vez com ele, SOL-R04); nunca reescrito.
  estado_codigo TEXT NOT NULL, -- N1 | Estado atual (chave composta com o tipo).
  estado_alterado_em TEXT NOT NULL CHECK (estado_alterado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Última mudança de estado (UTC).
  encerrado_em TEXT NULL CHECK (encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Último encerramento; NULL enquanto aberto. O histórico de encerramentos fica em sol_eventos.
  declaracao_versao TEXT NULL CHECK (declaracao_versao IS NULL OR length(declaracao_versao) BETWEEN 3 AND 60), -- N0 | Versão do texto de ciência aceito (o texto muda por semestre no trancamento parcial).
  declaracao_aceita_em TEXT NULL CHECK (declaracao_aceita_em IS NULL OR declaracao_aceita_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Aceite da declaração (UTC).
  versao INTEGER NOT NULL DEFAULT 1 CHECK (typeof(versao) = 'integer' AND versao >= 1), -- N1 | Concorrência otimista.
  UNIQUE (id, tipo_codigo),
  FOREIGN KEY (tipo_codigo, estado_codigo) REFERENCES sol_estados (tipo_codigo, codigo),
  CHECK ((identificacao_estado = 'CONFIRMADA') = (solicitante_pessoa_id IS NOT NULL) OR identificacao_estado = 'REJEITADA'),
  CHECK ((identificacao_estado = 'PENDENTE') = (identificacao_motivo_codigo IS NOT NULL)),
  CHECK (pessoa_provavel_id IS NULL OR identificacao_estado = 'PENDENTE'),
  CHECK (identificacao_estado = 'CONFIRMADA' OR nome_informado IS NOT NULL OR pessoa_provavel_id IS NOT NULL OR origem = 'MIGRACAO'),
  CHECK ((declaracao_versao IS NULL) = (declaracao_aceita_em IS NULL)),
  CHECK (origem = 'MIGRACAO' OR identidade_id IS NOT NULL)
);
CREATE INDEX sol_solicitacoes_fila ON sol_solicitacoes (tipo_codigo, estado_codigo, recebido_em); -- Filas da equipe por tipo e estado, em ordem de chegada; chave estrangeira composta.
CREATE INDEX sol_solicitacoes_solicitante ON sol_solicitacoes (solicitante_pessoa_id, tipo_codigo); -- Pedidos de uma pessoa; chave estrangeira.
CREATE INDEX sol_solicitacoes_identidade ON sol_solicitacoes (identidade_id, tipo_codigo); -- Meus pedidos (pela conta, inclusive pendentes); chave estrangeira.
CREATE INDEX sol_solicitacoes_identificacao ON sol_solicitacoes (identificacao_estado, recebido_em) WHERE identificacao_estado = 'PENDENTE'; -- Fila de identificação do módulo Pessoas.
CREATE INDEX sol_solicitacoes_periodo ON sol_solicitacoes (periodo_letivo_id); -- Chave estrangeira; pedidos de um semestre.
CREATE INDEX sol_solicitacoes_janela ON sol_solicitacoes (janela_id) WHERE janela_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX sol_solicitacoes_motivo ON sol_solicitacoes (identificacao_motivo_codigo) WHERE identificacao_motivo_codigo IS NOT NULL; -- Chave estrangeira.
CREATE INDEX sol_solicitacoes_pessoa_provavel ON sol_solicitacoes (pessoa_provavel_id) WHERE pessoa_provavel_id IS NOT NULL; -- Chave estrangeira.

-- @tabela sol_eventos
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Linha do tempo de negócio de cada pedido (recebido, corrigido, identificado, concluído, reaberto, aviso enviado). Diferente da auditoria: é lida pela equipe e, no que for visível, pelo aluno; a auditoria é restrita. Liga-se ao evento de auditoria pelo execucao_id.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Aba EVENTOS de PEDIDOS_COLACAO; colunas Data de Conclusão e E-mail Enviado dos demais tipos (que guardam só o último valor).
-- @consumidores Meus pedidos, tela do pedido na equipe, relatórios.
-- @alteracao Só inserção, no mesmo batch da mudança.
-- @exclusao Nunca.
-- @fk_sem_indice (tipo_codigo, estado_anterior_codigo), (tipo_codigo, estado_novo_codigo): sol_estados é tabela de referência cujas linhas nunca são apagadas e nenhuma consulta filtra a linha do tempo por estado; o índice só custaria uma escrita a mais em cada evento.
CREATE TABLE sol_eventos (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  solicitacao_id TEXT NOT NULL, -- N1 | Pedido.
  tipo_codigo TEXT NOT NULL, -- N0 | Tipo do pedido (repetido para a chave estrangeira composta dos estados).
  tipo_evento_codigo TEXT NOT NULL REFERENCES sol_tipos_evento (codigo), -- N0 | O que aconteceu.
  ocorrido_em TEXT NOT NULL CHECK (ocorrido_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  estado_anterior_codigo TEXT NULL, -- N1 | Estado antes, quando o evento muda o estado.
  estado_novo_codigo TEXT NULL, -- N1 | Estado depois.
  versao_solicitacao INTEGER NOT NULL CHECK (typeof(versao_solicitacao) = 'integer' AND versao_solicitacao >= 1), -- N1 | Versão do pedido depois do evento.
  ator_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem agiu (NULL = o próprio solicitante sem cadastro, rotina ou migração).
  execucao_id TEXT NULL REFERENCES aud_eventos (execucao_id), -- N1 | Evento de auditoria da mesma operação; NULL em histórico migrado.
  visivel_titular INTEGER NOT NULL CHECK (visivel_titular IN (0, 1)), -- N0 | 1 = aparece em Meus pedidos.
  detalhe TEXT NULL CHECK (detalhe IS NULL OR length(detalhe) <= 500), -- N1 | Complemento sem dado pessoal (ex.: nomes dos campos corrigidos, como no legado).
  FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo),
  FOREIGN KEY (tipo_codigo, estado_anterior_codigo) REFERENCES sol_estados (tipo_codigo, codigo),
  FOREIGN KEY (tipo_codigo, estado_novo_codigo) REFERENCES sol_estados (tipo_codigo, codigo),
  CHECK (estado_anterior_codigo IS NULL OR estado_novo_codigo IS NOT NULL)
);
CREATE INDEX sol_eventos_solicitacao ON sol_eventos (solicitacao_id, tipo_codigo, id); -- Chave estrangeira composta; linha do tempo de um pedido (a consulta informa o tipo, que o serviço sempre conhece).
CREATE INDEX sol_eventos_tipo_evento ON sol_eventos (tipo_evento_codigo); -- Chave estrangeira.
CREATE INDEX sol_eventos_ator ON sol_eventos (ator_pessoa_id) WHERE ator_pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX sol_eventos_execucao ON sol_eventos (execucao_id) WHERE execucao_id IS NOT NULL; -- Chave estrangeira.

-- @tabela sol_decisoes_identificacao
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Decisões da equipe sobre pedidos com identificação pendente: vincular a pessoa existente (com ou sem troca de e-mail), criar a pessoa ou rejeitar com motivo. Mantém o histórico de decisões; a situação atual fica em sol_solicitacoes. No legado, DUPLICIDADE não é escolha da equipe: é a marcação que o Gerenciador de Pessoas grava quando, ao criar o cadastro, a releitura acha o Nº USP repetido, e o pedido volta à fila. No cadastro único essa corrida não existe (criar pessoa com Nº USP já cadastrado é recusado, PES-R01, e nada é gravado), e DUPLICIDADE só aparece em decisão migrada.
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Aba DECISOES_CADASTRO de PEDIDOS_COLACAO (Decisão APROVADO/REJEITADO/DUPLICIDADE e Ação VINCULADO/CRIADO/REJEITADO, Motivo, Quem), gravada pelo Gerenciador de Pessoas 1.5 (FILA_CADASTRO.md do legado, seções 3 a 5).
-- @consumidores Encaminhamento da colação, Meus pedidos (motivo da rejeição, COL-R13), aviso de rejeição.
-- @alteracao Só inserção, pela operação SOL.IDENTIFICACAO.DECIDIR, conferindo a versão do pedido mostrada à equipe.
-- @exclusao Nunca.
CREATE TABLE sol_decisoes_identificacao (
  id TEXT NOT NULL PRIMARY KEY CHECK (length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) || substr(id, 14, 1) || substr(id, 19, 1) || substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32), -- N1 | Identificador (UUID).
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacoes (id), -- N1 | Pedido decidido.
  decisao TEXT NOT NULL CHECK (decisao IN ('VINCULADA', 'PESSOA_CRIADA', 'REJEITADA', 'DUPLICIDADE')), -- N1 | VINCULADA = APROVADO + VINCULADO no legado; PESSOA_CRIADA = APROVADO + CRIADO; DUPLICIDADE só em linha migrada (marcação do sistema, com o pedido de volta à fila).
  pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Pessoa vinculada ou criada; NULL na rejeição e na duplicidade migrada.
  email_anterior TEXT NULL CHECK (email_anterior IS NULL OR length(email_anterior) <= 254), -- N2 | E-mail principal anterior, quando a decisão troca o e-mail (D7 do plano da colação).
  email_novo TEXT NULL CHECK (email_novo IS NULL OR length(email_novo) <= 254), -- N2 | E-mail principal novo.
  motivo TEXT NULL CHECK (motivo IS NULL OR length(motivo) BETWEEN 3 AND 300), -- N2 | Motivo escrito pela equipe; obrigatório na rejeição e mostrado ao aluno.
  versao_solicitacao INTEGER NOT NULL CHECK (typeof(versao_solicitacao) = 'integer' AND versao_solicitacao >= 1), -- N1 | Versão do pedido que a equipe viu.
  origem TEXT NOT NULL CHECK (origem IN ('EQUIPE', 'MIGRACAO')), -- N1 | MIGRACAO = linha de DECISOES_CADASTRO do legado.
  decidida_em TEXT NOT NULL CHECK (decidida_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  decidida_por_pessoa_id TEXT NULL REFERENCES pes_pessoas (id), -- N1 | Quem decidiu.
  CHECK (decisao IN ('REJEITADA', 'DUPLICIDADE') OR pessoa_id IS NOT NULL),
  CHECK (decisao <> 'REJEITADA' OR motivo IS NOT NULL),
  CHECK (decisao <> 'DUPLICIDADE' OR origem = 'MIGRACAO'),
  CHECK ((email_anterior IS NULL) = (email_novo IS NULL)),
  CHECK (origem = 'MIGRACAO' OR decidida_por_pessoa_id IS NOT NULL)
);
CREATE INDEX sol_decisoes_identificacao_solicitacao ON sol_decisoes_identificacao (solicitacao_id, decidida_em); -- Chave estrangeira; última decisão de um pedido.
CREATE INDEX sol_decisoes_identificacao_pessoa ON sol_decisoes_identificacao (pessoa_id) WHERE pessoa_id IS NOT NULL; -- Chave estrangeira.
CREATE INDEX sol_decisoes_identificacao_autor ON sol_decisoes_identificacao (decidida_por_pessoa_id) WHERE decidida_por_pessoa_id IS NOT NULL; -- Chave estrangeira.

-- @tabela sol_campos_texto
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Quais textos livres do aluno ficam em sol_textos_restritos. Tabela de referência para que um tipo de pedido novo acrescente o seu campo por linha, sem reconstruir a tabela dos textos.
-- @classe N0
-- @retencao Permanente.
-- @origem Campos de texto livre dos formulários do legado (justificativa, observações, divergência apontada).
-- @consumidores sol_textos_restritos, telas dos módulos.
-- @alteracao Migration de dados de referência do módulo que precisa do campo.
-- @exclusao Nunca; campo em desuso fica com ativo = 0.
CREATE TABLE sol_campos_texto (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'), -- N0 | Código do campo.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 300), -- N0 | O que o aluno escreve nele.
  classe TEXT NOT NULL CHECK (classe IN ('N2', 'N3')), -- N0 | Classe do conteúdo (texto que pode trazer saúde é N3).
  ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)) -- N0 | 0 = não recebe texto novo.
);

INSERT INTO sol_campos_texto (codigo, descricao, classe, ativo) VALUES
  ('JUSTIFICATIVA', 'Justificativa do pedido (trancamentos).', 'N3', 1),
  ('OBSERVACOES', 'Observações do aluno (exclusão, habilitação, colação).', 'N3', 1),
  ('DIVERGENCIA_APONTADA', 'Divergência que o aluno aponta nos próprios dados (colação 2.0).', 'N2', 1);

-- @tabela sol_textos_restritos
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Textos livres escritos pelo aluno (justificativa, observações, divergência apontada), separados do resto do pedido porque podem conter dado sensível (saúde). Cada correção cria nova revisão; a anterior fica.
-- @classe N3
-- @retencao A VALIDAR INSTITUCIONALMENTE (DP-11).
-- @origem Justificativa (trancamentos), Observações (exclusão, coluna P; habilitação, coluna J inteira, que também traz texto da equipe e por isso migra sem separar autores; colação, Observações do Aluno), divergência apontada (colação 2.0). Até 4.000 caracteres; texto maior é recusado, não cortado (SOL-R09).
-- @consumidores Tela do pedido na equipe (leitura sempre auditada), Meus pedidos (o próprio aluno).
-- @alteracao Só inserção de nova revisão, no envio ou na correção do aluno.
-- @exclusao Pelo expurgo aprovado em DP-11.
CREATE TABLE sol_textos_restritos (
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacoes (id), -- N1 | Pedido.
  campo TEXT NOT NULL REFERENCES sol_campos_texto (codigo), -- N0 | Qual texto.
  revisao INTEGER NOT NULL CHECK (typeof(revisao) = 'integer' AND revisao >= 1), -- N1 | 1 no envio; cresce a cada correção.
  texto TEXT NOT NULL CHECK (length(texto) BETWEEN 1 AND 4000), -- N3 | Texto do aluno.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  PRIMARY KEY (solicitacao_id, campo, revisao)
);
CREATE INDEX sol_textos_restritos_campo ON sol_textos_restritos (campo); -- Chave estrangeira.

-- @tabela sol_notas
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Notas da equipe sobre um pedido, só acrescentadas, com autor. Separa o que hoje divide a mesma célula com o aluno (coluna J da Abertura de Habilitações, HAB-R07).
-- @classe N2
-- @retencao A mesma do pedido.
-- @origem Novo. A coluna J da Abertura de Habilitações, que mistura o texto do aluno e o da equipe, não vira nota: migra inteira para sol_textos_restritos (campo OBSERVACOES), a guarda mais protegida, sem tentar separar autores (HAB-R07).
-- @consumidores Tela do pedido na equipe; Meus pedidos, só notas marcadas como visíveis.
-- @alteracao Só inserção (operação de cada módulo, ex.: HAB.NOTA.ACRESCENTAR).
-- @exclusao Nunca.
CREATE TABLE sol_notas (
  id INTEGER PRIMARY KEY, -- N1 | Sequencial.
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacoes (id), -- N1 | Pedido.
  texto TEXT NOT NULL CHECK (length(texto) BETWEEN 1 AND 4000), -- N2 | Texto da nota.
  autor_pessoa_id TEXT NOT NULL REFERENCES pes_pessoas (id), -- N1 | Quem escreveu.
  visivel_titular INTEGER NOT NULL DEFAULT 0 CHECK (visivel_titular IN (0, 1)), -- N0 | 1 = o aluno vê em Meus pedidos.
  registrada_em TEXT NOT NULL CHECK (registrada_em GLOB '????-??-??T??:??:??.???Z') -- N1 | Instante (UTC).
);
CREATE INDEX sol_notas_solicitacao ON sol_notas (solicitacao_id, id); -- Chave estrangeira; notas de um pedido.
CREATE INDEX sol_notas_autor ON sol_notas (autor_pessoa_id); -- Chave estrangeira.

-- @tabela sol_notificacoes
-- @dominio Transversal — Solicitações
-- @modulo sol
-- @finalidade Ligação entre um pedido e as mensagens enviadas sobre ele (recibo, aviso de conclusão, aviso de rejeição), com a finalidade de negócio. Substitui a coluna "E-mail Enviado" e a reserva "ENVIANDO…" do legado.
-- @classe N1
-- @retencao A mesma do pedido.
-- @origem Coluna E-mail Enviado (Trancamento Total, Abertura de Habilitações); recibo da colação 2.0.
-- @consumidores Tela do pedido (já avisado?), regra de confirmação antes de avisar de novo (HAB-R06, TRT-R07), reenvio de recibo (INT-R04).
-- @alteracao Só inserção, junto com a criação da mensagem.
-- @exclusao Nunca.
CREATE TABLE sol_notificacoes (
  solicitacao_id TEXT NOT NULL REFERENCES sol_solicitacoes (id), -- N1 | Pedido.
  mensagem_id TEXT NOT NULL UNIQUE REFERENCES int_mensagens (id), -- N1 | Mensagem (pertence a um único pedido).
  finalidade TEXT NOT NULL CHECK (finalidade IN ('RECIBO', 'AVISO_CONCLUSAO', 'AVISO_REJEICAO', 'AVISO')), -- N0 | Para que serviu.
  criada_em TEXT NOT NULL CHECK (criada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante (UTC).
  PRIMARY KEY (solicitacao_id, mensagem_id)
);

-- Pendências da equipe por tipo e estado: o critério único (DP-14).
-- Visões: suporte no D1 a confirmar no pacote P1 (sem suporte, a mesma
-- consulta fica no repositório do módulo sol).
CREATE VIEW sol_vw_pendencias AS
SELECT s.tipo_codigo, s.estado_codigo, e.rotulo, count(*) AS quantidade, min(s.recebido_em) AS mais_antigo_em
FROM sol_solicitacoes AS s
JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
WHERE e.requer_acao_equipe = 1
GROUP BY s.tipo_codigo, s.estado_codigo, e.rotulo;

-- @seed tipos de evento.
INSERT INTO sol_tipos_evento (codigo, descricao, visivel_titular_padrao) VALUES
  ('RECEBIDA', 'Pedido recebido e registrado (PROTOCOLO_CRIADO e RECEBIDO da colação 2.0).', 1),
  ('CORRIGIDA', 'Nova versão do conteúdo enviada pelo aluno (CORRECAO_RECEBIDA).', 1),
  ('CORRECAO_RETIDA', 'Correção recebida mas não aplicada ao processo, porque a equipe já começou a conferência ou o aluno apontou divergência.', 1),
  ('IDENTIFICACAO_DECIDIDA', 'A equipe decidiu a identificação do solicitante.', 1),
  ('ESTADO_ALTERADO', 'Mudança de estado pela equipe (concluir, reabrir, encaminhar).', 1),
  ('ENCAMINHADA', 'Pedido levado ao processo do módulo responsável (colação para o Gerenciador de Diplomas).', 1),
  ('NOTA_ACRESCENTADA', 'A equipe acrescentou uma nota.', 0),
  ('RECIBO_ENVIADO', 'Recibo confirmado pelo Gmail.', 1),
  ('RECIBO_FALHOU', 'Envio do recibo falhou; o pedido continua válido (INT-R03).', 0),
  ('AVISO_ENVIADO', 'Aviso ao aluno confirmado pelo Gmail.', 1),
  ('AVISO_FALHOU', 'Aviso ao aluno falhou ou ficou incerto.', 0),
  ('MIGRADA', 'Pedido trazido de planilha do legado, com linhagem em mig_origens.', 0);

-- @seed motivos de identificação pendente.
INSERT INTO sol_motivos_identificacao (codigo, descricao, ativo) VALUES
  ('SEM_CADASTRO', 'A conta que enviou não corresponde a nenhuma pessoa do cadastro.', 1),
  ('DIVERGENCIA_APONTADA', 'O aluno identificado apontou divergência nos próprios dados de cadastro.', 1),
  ('CONFLITO_NUSP', 'O Nº USP informado pertence a outra pessoa do cadastro (a página mostra a mesma tela do caso sem cadastro).', 1),
  ('CADASTRO_INCOMPLETO', 'A pessoa vinculada não tem Nº USP no cadastro.', 1),
  ('EMAIL_REPETIDO', 'Legado: o e-mail aparecia em mais de uma linha da planilha central. Impossível no cadastro único.', 0),
  ('NUSP_REPETIDO', 'Legado: o Nº USP aparecia em mais de uma linha da planilha central. Impossível no cadastro único.', 0),
  ('NUSP_VAZIO', 'Legado: a linha da planilha central não tinha Nº USP. Na plataforma, o mesmo caso é CADASTRO_INCOMPLETO.', 0),
  ('NOME_VAZIO', 'Legado: a linha da planilha central não tinha nome.', 0),
  ('CADASTRO_INDISPONIVEL', 'Legado: a planilha central não abriu no envio. Impossível com o cadastro no mesmo banco.', 0);

-- @seed operações e perfis do núcleo de solicitações.
INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao, ativo) VALUES
  ('sol', 'LEITOR', 'Painel da equipe', 'Vê as contagens de pendências de todos os tipos, sem dado pessoal (papel dos cards do Painel dos servidores).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('SOL.PROPRIAS.CONSULTAR', 'sol', 'LEITURA', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Meus pedidos: pedidos da própria conta, com estado público, sem IDs internos nem motivo de identificação.', '0.1.0', 1),
  ('SOL.RECIBO.REENVIAR', 'sol', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'BAIXA', 0, 'Reenvia o recibo de um pedido da própria conta ao e-mail da sessão, no máximo uma vez a cada 2 minutos (INT-R04).', '0.1.0', 1),
  ('SOL.PENDENCIAS.CONSULTAR', 'sol', 'LEITURA', 'PERFIL', 'BAIXA', 0, 'Contagem de pendências por tipo e estado.', '0.1.0', 1),
  ('SOL.IDENTIFICACAO.FILA_CONSULTAR', 'sol', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Fila de pedidos com identificação pendente, com o motivo e os dados declarados.', '0.1.0', 1),
  ('SOL.IDENTIFICACAO.DECIDIR', 'sol', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Vincula a pessoa existente (com ou sem troca de e-mail), cria a pessoa ou rejeita com motivo; confere a versão mostrada. O estado novo é o marcado inicial ou identificacao_rejeitada do tipo, e a confirmação publica o fato sol.IDENTIFICACAO_CONFIRMADA (R5).', '0.1.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES
  ('sol', 'LEITOR', 'SOL.PENDENCIAS.CONSULTAR'),
  -- A fila de identificação é uma tela do módulo Pessoas que executa
  -- operações do núcleo de solicitações. Só o ADMINISTRADOR de Pessoas a
  -- vê: no legado, para o LEITOR a fila não existe, nem como contador
  -- (FILA_CADASTRO.md do Gerenciador de Pessoas 1.5, seção 2).
  ('pes', 'ADMINISTRADOR', 'SOL.IDENTIFICACAO.FILA_CONSULTAR'),
  ('pes', 'ADMINISTRADOR', 'SOL.IDENTIFICACAO.DECIDIR');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0008_sol_nucleo_solicitacoes.sql', 'sol', 'CRIACAO', 0, 'Cria o módulo sol (Núcleo de solicitações) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/08_sol.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'bbedfea53384593f634d3a06842c4d78997ffd9911f00e85b508a207bd240c58');
