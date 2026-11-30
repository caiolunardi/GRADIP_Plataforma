-- =====================================================================
-- MIGRATION 0001_sis_registro.sql · GRADIP Plataforma · banco, pacote P2
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/01_sis.sql (sha256 59a5f0035590e29121adb07e049720646d994a5e78f5d348a02b4cef80201b23).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- @tabela sis_modulos
-- @dominio Transversal — Sistema
-- @modulo sis
-- @finalidade Registro dos módulos da plataforma: prefixo de tabelas, camada, estado e documentação. Torna o banco autodescritivo e permite conferir que toda tabela pertence a um módulo registrado.
-- @classe N0
-- @retencao Permanente (metadado técnico, sem dado pessoal).
-- @origem Novo. Equivale ao catálogo de sistemas (docs/SISTEMAS.md e chave SISTEMAS do ID_INDEX do legado), sem copiar IDs.
-- @consumidores Todos os módulos (consulta), conferência de divergência entre esquema e documentação.
-- @alteracao Só por migration. Estado e versão do contrato mudam junto com a documentação do módulo.
-- @exclusao Nunca. Módulo encerrado passa a DESCONTINUADO.
CREATE TABLE sis_modulos (
  codigo TEXT NOT NULL PRIMARY KEY CHECK (length(codigo) BETWEEN 2 AND 4 AND codigo NOT GLOB '*[^a-z]*'), -- N0 | Prefixo do módulo, em minúsculas (ex.: pes, sol, exc). Toda tabela do módulo começa por "<codigo>_".
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 3 AND 120), -- N0 | Nome do módulo por extenso.
  dominio TEXT NOT NULL CHECK (length(dominio) BETWEEN 3 AND 120), -- N0 | Domínio de negócio a que o módulo pertence (ARQUITETURA.md, seção 3).
  camada TEXT NOT NULL CHECK (camada IN ('NUCLEO', 'TRANSVERSAL', 'DOMINIO')), -- N0 | NUCLEO: identidade e dados institucionais; TRANSVERSAL: infraestrutura comum; DOMINIO: processo de negócio.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 1000), -- N0 | O que o módulo faz e o que não faz.
  estado TEXT NOT NULL CHECK (estado IN ('PLANEJADO', 'EM_DESENVOLVIMENTO', 'EM_HOMOLOGACAO', 'EM_PRODUCAO', 'DESCONTINUADO')), -- N0 | Ciclo de vida do módulo na plataforma.
  versao_contrato TEXT NOT NULL CHECK (versao_contrato GLOB '[0-9]*.[0-9]*.[0-9]*'), -- N0 | Versão semântica do contrato de dados do módulo (contratos/README.md).
  documentacao TEXT NOT NULL CHECK (documentacao GLOB 'docs/*'), -- N0 | Caminho da documentação do módulo no repositório.
  registrado_em TEXT NOT NULL CHECK (registrado_em GLOB '????-??-??T??:??:??.???Z') -- N0 | Instante do registro (UTC).
);

-- @tabela sis_execucoes_em_curso
-- @dominio Transversal — Sistema
-- @modulo sis
-- @finalidade Marca da unidade de trabalho em curso. A primeira instrução do batch insere a marca com o instante da decisão, lido do relógio do banco; a segunda (a guarda) a admite só se a autorização, a pré-condição de negócio e a execução nova valem nesse instante, no estado da transação; as escritas só agem com a marca admitida; a última instrução a apaga. Fora de um batch a tabela fica vazia. Sem ela, repetir uma execução já concluída (mesmo execucao_id) reaplicaria as instruções guardadas, e a classificação de uma recusa não teria o instante da decisão (INTEGRIDADE_E_CONCORRENCIA.md, seção 3).
-- @classe N1
-- @retencao Nenhuma: a linha só existe dentro do batch.
-- @origem Novo. No legado, a trava do LockService e a releitura antes de gravar fazem esse papel.
-- @consumidores Todas as operações de alteração do Worker.
-- @alteracao Inclusão na primeira instrução do batch; admissão pela guarda, na segunda.
-- @exclusao Pela última instrução do mesmo batch, admitida ou não; se uma instrução falha, o rollback a desfaz. Marca que sobrar indica batch interrompido sem desfazer e é alerta do portão G-D1-01.
CREATE TABLE sis_execucoes_em_curso (
  execucao_id TEXT NOT NULL PRIMARY KEY CHECK (length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) || substr(execucao_id, 14, 1) || substr(execucao_id, 19, 1) || substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32), -- N1 | UUID da execução, o mesmo gravado em aud_eventos.
  operacao_codigo TEXT NOT NULL CHECK (length(operacao_codigo) BETWEEN 5 AND 80), -- N0 | Operação em curso (diagnóstico de marca que sobrar).
  iniciada_em TEXT NOT NULL CHECK (iniciada_em GLOB '????-??-??T??:??:??.???Z'), -- N1 | Instante da decisão (UTC, milissegundos), lido do relógio do banco pela primeira instrução do batch; a guarda, a classificação e as datas que o batch grava usam este valor.
  admitida INTEGER NOT NULL DEFAULT 0 CHECK (admitida IN (0, 1)), -- N0 | 1 quando a guarda admitiu a escrita no instante da decisão; as instruções de escrita só agem com 1.
  impressao TEXT NULL CHECK (impressao IS NULL OR (length(impressao) = 64 AND impressao NOT GLOB '*[^0-9a-f]*')) -- N1 | Impressão digital do conteúdo pedido (HMAC-SHA-256 do conteúdo canônico, I-1), calculada pelo Worker; o evento de auditoria a guarda, e uma repetição com a mesma chave só devolve o resultado registrado se a impressão for a mesma (INTEGRIDADE_E_CONCORRENCIA.md, seção 3).
);

-- @tabela sis_migracoes_registro
-- @dominio Transversal — Sistema
-- @modulo sis
-- @finalidade Metadados de governança de cada migration aplicada: módulo, natureza da mudança, reversibilidade e ADR. Complementa a tabela d1_migrations do Wrangler, que guarda só nome e data.
-- @classe N0
-- @retencao Permanente.
-- @origem Novo (MIGRACOES.md, seção 3).
-- @consumidores Revisão de mudanças, auditoria do esquema, conferência de divergência.
-- @alteracao Só inserção, pela última instrução de cada migration, com o checksum do próprio arquivo (I-3).
-- @exclusao Nunca.
CREATE TABLE sis_migracoes_registro (
  nome TEXT NOT NULL PRIMARY KEY CHECK (nome GLOB '[0-9][0-9][0-9][0-9]_*.sql'), -- N0 | Nome do arquivo da migration, igual ao registrado em d1_migrations.
  modulo_codigo TEXT NOT NULL REFERENCES sis_modulos (codigo), -- N0 | Módulo dono das tabelas alteradas.
  natureza TEXT NOT NULL CHECK (natureza IN ('CRIACAO', 'EXPANSAO', 'CONTRACAO', 'RECONSTRUCAO', 'DADOS_REFERENCIA', 'TRANSFORMACAO_DADOS')), -- N0 | Classe da mudança (MIGRACOES.md, seção 4). CONTRACAO e RECONSTRUCAO seguem o procedimento de mudança destrutiva.
  reversivel INTEGER NOT NULL CHECK (reversivel IN (0, 1)), -- N0 | 1 quando existe migration compensatória testada; 0 exige restauração por Time Travel ou cópia.
  descricao TEXT NOT NULL CHECK (length(descricao) BETWEEN 10 AND 2000), -- N0 | O que muda e por quê.
  adr TEXT NULL CHECK (adr IS NULL OR adr GLOB 'ADR-B[0-9][0-9][0-9]*'), -- N0 | ADR que justifica a mudança, quando houver.
  regras TEXT NULL CHECK (regras IS NULL OR length(regras) <= 500), -- N0 | IDs das regras atendidas, separados por vírgula (REGRAS_DE_NEGOCIO.md).
  aplicada_em TEXT NOT NULL CHECK (aplicada_em GLOB '????-??-??T??:??:??.???Z'), -- N0 | Instante da aplicação (UTC), informado pela própria migration.
  checksum_sha256 TEXT NOT NULL CHECK (length(checksum_sha256) = 64 AND checksum_sha256 NOT GLOB '*[^0-9a-f]*') -- N0 | SHA-256 do arquivo da migration (I-3), com fins de linha normalizados para LF e este valor trocado por 64 zeros (MIGRACOES.md, seção 3.1). A ferramenta recalcula e compara: arquivo alterado depois de aplicado é detectado.
);
CREATE INDEX sis_migracoes_registro_modulo ON sis_migracoes_registro (modulo_codigo); -- Histórico de mudanças por módulo.

-- @seed sis_modulos: módulos previstos nesta proposta (estado PLANEJADO).
INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
  ('sis', 'Sistema', 'Transversal', 'TRANSVERSAL', 'Registro de módulos e de migrations. Não guarda dado de negócio.', 'PLANEJADO', '0.1.0', 'docs/banco/ARQUITETURA.md', '2026-11-12T00:00:00.000Z'),
  ('ins', 'Institucional', 'Núcleo', 'NUCLEO', 'Unidades, cursos, habilitações, períodos letivos, serviços e janelas de abertura.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/pessoas/README.md', '2026-11-12T00:00:00.000Z'),
  ('pes', 'Pessoas', 'Núcleo — Gestão de Pessoas', 'NUCLEO', 'Cadastro único de pessoas, e-mails e vínculos (aluno, docente, servidor).', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/pessoas/README.md', '2026-11-12T00:00:00.000Z'),
  ('ace', 'Acesso', 'Núcleo', 'NUCLEO', 'Identidades Google, sessões, perfis, operações e atribuições de acesso.', 'PLANEJADO', '0.1.0', 'docs/banco/AUTENTICACAO_E_PERMISSOES.md', '2026-11-12T00:00:00.000Z'),
  ('aud', 'Auditoria', 'Auditoria e Integrações', 'TRANSVERSAL', 'Eventos e alterações auditadas, selo encadeado e registro de acesso a dado restrito.', 'PLANEJADO', '0.1.0', 'docs/banco/INTEGRIDADE_E_CONCORRENCIA.md', '2026-11-12T00:00:00.000Z'),
  ('int', 'Integrações', 'Auditoria e Integrações', 'TRANSVERSAL', 'Fila de tarefas do adaptador Google Workspace, caixa de saída de e-mail e divergências de reconciliação.', 'PLANEJADO', '0.1.0', 'docs/banco/INTEGRACOES_GOOGLE.md', '2026-11-12T00:00:00.000Z'),
  ('doc', 'Documentos', 'Auditoria e Integrações', 'TRANSVERSAL', 'Registro de documentos e de suas referências no Google Drive. Os arquivos ficam no Drive.', 'PLANEJADO', '0.1.0', 'docs/banco/INTEGRACOES_GOOGLE.md', '2026-11-12T00:00:00.000Z'),
  ('sol', 'Núcleo de solicitações', 'Solicitações Acadêmicas', 'TRANSVERSAL', 'Supertipo comum dos pedidos feitos por pessoas: protocolo, identificação, estado, eventos, textos restritos e notificações.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/solicitacoes/README.md', '2026-11-12T00:00:00.000Z'),
  ('ec', 'Estrutura curricular', 'Estrutura Curricular', 'DOMINIO', 'Catálogo de disciplinas, currículos, ofertas por habilitação, requisitos e importações do Júpiter.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/curriculos/README.md', '2026-11-12T00:00:00.000Z'),
  ('rc', 'Regras curriculares', 'Estrutura Curricular', 'DOMINIO', 'Conjuntos de regras de integralização usados na contagem de créditos e na análise de histórico.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/curriculos/README.md', '2026-11-12T00:00:00.000Z'),
  ('exc', 'Exclusão de disciplinas', 'Matrículas e Trancamentos', 'DOMINIO', 'Pedidos de exclusão de matrícula em disciplinas, com situação por disciplina.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/matriculas/README.md', '2026-11-12T00:00:00.000Z'),
  ('trp', 'Trancamento parcial', 'Matrículas e Trancamentos', 'DOMINIO', 'Pedidos de trancamento de matrícula em disciplinas.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/matriculas/README.md', '2026-11-12T00:00:00.000Z'),
  ('trt', 'Trancamento total', 'Matrículas e Trancamentos', 'DOMINIO', 'Pedidos de trancamento total de matrícula.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/matriculas/README.md', '2026-11-12T00:00:00.000Z'),
  ('hab', 'Abertura de habilitações', 'Habilitações', 'DOMINIO', 'Pedidos de abertura de habilitação.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/habilitacoes/README.md', '2026-11-12T00:00:00.000Z'),
  ('col', 'Pedido de colação de grau', 'Colação de Grau', 'DOMINIO', 'Pedidos de colação, versões corrigidas e documentos apresentados.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/colacoes/README.md', '2026-11-12T00:00:00.000Z'),
  ('dip', 'Colação de grau e diplomas', 'Diplomas', 'DOMINIO', 'Processo de conferência, colação e emissão por pessoa e colação.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/diplomas/README.md', '2026-11-12T00:00:00.000Z'),
  ('gh', 'Grade horária', 'Planejamento e Grade Horária', 'DOMINIO', 'Grade de cada semestre, preenchimento pelas secretarias e consulta pública.', 'PLANEJADO', '0.1.0', 'docs/banco/dominios/grade-horaria/README.md', '2026-11-12T00:00:00.000Z'),
  ('mig', 'Migração do legado', 'Auditoria e Integrações', 'TRANSVERSAL', 'Lotes de importação, linhagem linha de origem → registro e divergências.', 'PLANEJADO', '0.1.0', 'docs/banco/ESTRATEGIA_MIGRACAO_LEGADO.md', '2026-11-12T00:00:00.000Z');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0001_sis_registro.sql', 'sis', 'CRIACAO', 0, 'Cria o módulo sis (Sistema) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/01_sis.sql, no recorte do núcleo do pacote P2 (D-041).', 'ADR-B007', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '2d139803b8cb277d571a77145622f271a7f321e3e5bd1d64bcf5abe15091cccf');
