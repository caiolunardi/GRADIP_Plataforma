# D — Modelo conceitual e lógico

> Fase 4. Modelo **independente** do formato das planilhas: as planilhas são fonte de migração (ver I), não molde. Dialeto lógico: relacional portátil (SQLite/D1 ⇄ PostgreSQL). Convenções em §1; entidades em §3; invariantes em §5.

## 1. Convenções

- **Nomes:** `snake_case` português sem acento; prefixo de domínio de 3 letras (`pes_`, `sol_`…); PK `id`.
- **Identificadores:** `id TEXT` com UUID v4 gerado no Worker (portável; sem `AUTOINCREMENT` exposto). Protocolos legíveis são atributos, nunca PK.
- **Tempo:** instantes em UTC, texto ISO 8601 `YYYY-MM-DDTHH:MM:SS.sssZ` (`*_em`); datas civis `YYYY-MM-DD` (`*_data`); semestre como entidade `aca_semestre` (`2027-1`).
- **Mutação:** toda tabela mutável tem `versao INTEGER ≥ 1`, `criado_em`, `atualizado_em`. Atualização = `WHERE id=? AND versao=?` + asserção de 1 linha (concorrência otimista).
- **Exclusão:** nenhuma exclusão física em tabelas de negócio; encerramento por estado/vigência (`valido_ate`, `cancelado_em`). Triggers impedem `DELETE` nas tabelas append-only.
- **Domínios:** pequenos e estáveis → `CHECK`; extensíveis por módulo (tipos, estados, papéis) → tabela de catálogo + FK.
- **Classificação:** cada coluna recebe nível 0–4 (dicionário E), seguindo `docs/CLASSIFICACAO_DE_DADOS.md` do legado.
- **JSON:** só para conteúdo versionado e opaco (`sol_versao.conteudo_json`, `aud_evento.contexto_json`); nunca para dado consultado por regra.

## 2. Domínios (bounded contexts)

| Domínio | Prefixo | Responsabilidade | Dono do dado |
|---|---|---|---|
| Sistema | `sys_` | parâmetros, recursos externos, módulos, idempotência, asserções | equipe técnica |
| Pessoas e unidades | `pes_`, `org_` | pessoa, identificadores, vínculos, unidades e contatos | Serviço de Graduação |
| Acesso | `ace_` | papéis, permissões, atribuições com escopo, sessões | responsável do sistema |
| Acadêmico | `aca_` | semestres, cursos, habilitações, currículos, disciplinas, ofertas curriculares, importações Júpiter, ajustes | Estrutura Curricular |
| Regras curriculares | `reg_` | rulesets versionados, requisitos, grupos, análises de histórico | Painel/Diplomas |
| Períodos | `per_` | janelas por tipo de solicitação e semestre | Painel dos servidores |
| Solicitações | `sol_` | núcleo genérico de pedidos + detalhes por tipo | cada módulo |
| Documentos | `doc_` | metadados de arquivos (Drive), vínculos, modelos, gerados | módulos |
| Colação e diplomas | `col_` | colação (evento), processo por aluno/habilitação, decisões de cadastro, encaminhamentos | Diplomas |
| Grade horária | `grd_` | grade por semestre, ofertas/turmas, docentes, horários, submissões | Estrutura/secretarias |
| Auditoria | `aud_` | eventos, alterações, dicionário, selos | responsável + controle |
| Integração | `int_` | fila de tarefas, tentativas, reconciliação | equipe técnica |
| Notificação | `ntf_` | modelos e mensagens | módulos |
| Migração | `mig_` | lotes, linhagem de origem, divergências, mapa de valores | equipe técnica |

## 3. Entidades principais

### 3.1 Pessoas, unidades e acesso

- **Pessoa** (`pes_pessoa`): ser humano único; nome civil e nome social opcional. Não guarda e-mail nem nº USP diretamente.
- **Identificador** (`pes_identificador`): (tipo ∈ NUSP, EMAIL_USP, EMAIL_SECUNDARIO, EMAIL_CONTATO, GOOGLE_SUB) × valor normalizado, com vigência e `uso_login`. Único `(tipo, valor)` enquanto vigente → resolve PES-02/PES-05.
- **Vínculo** (`pes_vinculo`): pessoa × categoria (ALUNO, DOCENTE, SERVIDOR, EXTERNO) × unidade × curso/ingresso (aluno), com vigência.
- **Unidade** (`org_unidade`): departamento, setor, serviço; hierarquia por `unidade_pai_id`. **Contato** (`org_contato`) de unidade (e-mail institucional de setor).
- **Papel** (`ace_papel`), **Permissão** (`ace_permissao` = recurso + operação), **Papel×Permissão**; **Atribuição** (`ace_atribuicao`): pessoa × papel × escopo opcional (unidade ou tipo de solicitação), vigência, concedido por, revogado em/por.
- **Sessão** (`ace_sessao`): hash do identificador de sessão, pessoa, emissor OIDC, expiração, revogação. Token nunca guardado.

### 3.2 Acadêmico e regras

- **Semestre** (`aca_semestre`: `2027-1`), **Curso**, **Habilitação** (Bacharelado, Licenciatura, Formação de Psicólogo), **Currículo** (versão Júpiter de uma habilitação, vigência).
- **Disciplina** (`aca_disciplina`) com **Código histórico** (`aca_disciplina_codigo`); **Oferta curricular** (disciplina × currículo: tipo obrigatória/eletiva/livre, semestre ideal); **Requisito** (pré/co-requisito); **Ajuste manual** (camada sobre o oficial); **Importação Júpiter** + **Alteração de importação**.
- **Ruleset** (`reg_ruleset`: currículo × revisão × status) com **Requisito numérico**, **Regra de disciplina**, **Grupo**; **Análise de histórico** (`reg_analise_historico`: pessoa × ruleset × resultado APTO/NAO_APTO/CONFERIR, consultiva).

### 3.3 Solicitações (núcleo extensível)

- **Tipo de solicitação** (`sol_tipo`): catálogo de módulos de pedido (EXCLUSAO_DISCIPLINAS, TRANCAMENTO_PARCIAL, TRANCAMENTO_TOTAL, ABERTURA_HABILITACAO, COLACAO_GRAU, futuros BUSP/INTERCAMBISTA…). Atributos: prefixo de protocolo, modo de abertura, política de duplicidade, limites.
- **Estado** (`sol_estado`) e **Transição** (`sol_transicao`) por tipo — máquina de estados como dado, com permissão exigida por transição.
- **Janela** (`per_janela`): tipo × semestre × finalidade (SUBMISSAO, RETIFICACAO) × [abre_em, fecha_em).
- **Solicitação** (`sol_solicitacao`): tipo, solicitante (pessoa), semestre, protocolo, estado atual, versão atual, datas.
- **Versão da solicitação** (`sol_versao`): conteúdo submetido imutável (JSON + hash), declarações aceitas, autor.
- **Item de disciplina** (`sol_item_disciplina`): solicitação × disciplina (ou código/nome informados) × turma.
- **Histórico de estado** (`sol_historico_estado`): append-only; cada transição com autor, motivo, instante.
- **Comentário** (`sol_comentario`): autor (ALUNO/EQUIPE), visibilidade (PUBLICO_ALUNO/INTERNO) — separa SOL-10.
- **Detalhes por tipo** (1:1 com a solicitação): `sol_det_trancamento_parcial`, `sol_det_trancamento_total`, `sol_det_exclusao`, `sol_det_colacao`; multivalor: `sol_habilitacao_pedida`.

### 3.4 Documentos, colação e notificação

- **Arquivo** (`doc_arquivo`): referência externa (Drive) + mime + bytes + sha256 + classificação; **Vínculo** (`doc_vinculo`) arquivo × entidade (polimórfico controlado por `entidade_tipo` CHECK) × origem ENVIADO/REUTILIZADO/GERADO; **Tipo de documento**; **Modelo** (template Docs, por chave de recurso); **Documento gerado** (modelo × entidade × arquivo).
- **Colação** (`col_colacao`): evento de colação de um semestre. **Processo** (`col_processo`): aluno × colação, etapa (DADOS_PESSOAIS→HISTORICO→COLACAO→DIPLOMA→ENCERRADO), versão. **Processo×Habilitação** (conclusão, colação realizada, diploma emitido por habilitação). **Decisão de cadastro** (VINCULAR/CRIAR/REJEITAR/DUPLICIDADE). **Encaminhamento** (pedido → processo).
- **Modelo de mensagem** e **Mensagem** (`ntf_*`): destinatários, assunto, estado, job de envio.

### 3.5 Grade horária

- **Grade** (`grd_grade`): semestre × situação (RASCUNHO, EM_PREENCHIMENTO, EM_REVISAO, PUBLICADA, ENCERRADA). **Oferta** (`grd_oferta`): disciplina × grade × turma × unidade responsável × modalidade × será_oferecida × vagas. **Docente da oferta**; **Horário** (dia, início, fim, sala); **Submissão** (`grd_submissao`): unidade × grade × versão × estado (fluxo departamental proposto, P-08).

### 3.6 Auditoria, integração e migração

- **Evento de auditoria** (`aud_evento`): código do dicionário, ator, sessão, recurso, entidade, resultado, correlação, instante do servidor; append-only. **Alteração** (`aud_alteracao`): campo, antes, depois (mascarados se nível ≥ 3). **Selo** (`aud_selo`): seq, hash anterior, hash — preenchido por job assíncrono, uma vez.
- **Job** (`int_job`): tipo, chave de idempotência, payload, estado (PENDENTE, EM_EXECUCAO, CONCLUIDO, FALHOU, DESCARTADO), tentativas, `lease_ate`, `disponivel_em`. **Tentativa**; **Reconciliação** + **Divergência** (estado esperado × observado no Workspace).
- **Lote de migração**, **Linha de origem** (chave lógica da planilha + nº da linha + hash da linha; nunca o ID real da planilha), **Divergência de migração**, **Mapa de valor** (valor legado → valor novo, aprovado por).

## 4. Diagrama conceitual (núcleo)

```mermaid
erDiagram
  PES_PESSOA ||--o{ PES_IDENTIFICADOR : possui
  PES_PESSOA ||--o{ PES_VINCULO : tem
  ORG_UNIDADE ||--o{ PES_VINCULO : lota
  PES_PESSOA ||--o{ ACE_ATRIBUICAO : recebe
  ACE_PAPEL ||--o{ ACE_ATRIBUICAO : define
  ACE_PAPEL ||--o{ ACE_PAPEL_PERMISSAO : agrega
  ACE_PERMISSAO ||--o{ ACE_PAPEL_PERMISSAO : compoe
  SOL_TIPO ||--o{ SOL_ESTADO : declara
  SOL_TIPO ||--o{ SOL_TRANSICAO : regula
  SOL_TIPO ||--o{ PER_JANELA : abre
  SOL_TIPO ||--o{ SOL_SOLICITACAO : classifica
  PES_PESSOA ||--o{ SOL_SOLICITACAO : solicita
  SOL_SOLICITACAO ||--|{ SOL_VERSAO : versiona
  SOL_SOLICITACAO ||--o{ SOL_ITEM_DISCIPLINA : lista
  SOL_SOLICITACAO ||--o{ SOL_HISTORICO_ESTADO : registra
  SOL_SOLICITACAO ||--o{ SOL_COMENTARIO : comenta
  ACA_DISCIPLINA ||--o{ SOL_ITEM_DISCIPLINA : referencia
  SOL_VERSAO ||--o{ DOC_VINCULO : anexa
  DOC_ARQUIVO ||--o{ DOC_VINCULO : usado
  COL_COLACAO ||--o{ COL_PROCESSO : agrupa
  PES_PESSOA ||--o{ COL_PROCESSO : forma
  SOL_SOLICITACAO ||--o| COL_ENCAMINHAMENTO : encaminha
  COL_PROCESSO ||--o{ COL_ENCAMINHAMENTO : recebe
  AUD_EVENTO ||--o{ AUD_ALTERACAO : detalha
  AUD_EVENTO ||--o| AUD_SELO : selado
  INT_JOB ||--o{ INT_TENTATIVA : tenta
```

Diagramas por domínio (acadêmico, grade, migração) estão em `F_DDL/README.md`, gerados junto do DDL.

## 5. Invariantes do modelo lógico

| ID | Invariante | Garantia |
|---|---|---|
| INV-01 | Identificador vigente único por `(tipo, valor)` | índice único parcial `WHERE valido_ate IS NULL` |
| INV-02 | Estado de uma solicitação pertence ao seu tipo | FK composta `(tipo_id, estado_codigo)` → `sol_estado` |
| INV-03 | Transição só se cadastrada em `sol_transicao` | trigger `BEFORE UPDATE` em `sol_solicitacao` |
| INV-04 | Histórico de estado, versões de solicitação, eventos e alterações de auditoria, tentativas são append-only | triggers `BEFORE UPDATE/DELETE` → `RAISE(ABORT)` (selo: só NULL→valor) |
| INV-05 | Nenhum DELETE em tabela de negócio | trigger `BEFORE DELETE` |
| INV-06 | Protocolo único | UNIQUE |
| INV-07 | Chave de idempotência única por escopo; reuso com corpo diferente é erro | UNIQUE `(escopo, chave)` + comparação de `hash_requisicao` no serviço |
| INV-08 | Job único por `(tipo, chave_idempotencia)` | UNIQUE |
| INV-09 | Mudança de negócio ⇒ evento de auditoria no mesmo batch | padrão de escrita (C §4) + teste G |
| INV-10 | Atualização concorrente perde de forma explícita | `versao` + asserção (`sys_assercao`) |
| INV-11 | No máximo um ruleset ATIVO por currículo | índice único parcial |
| INV-12 | Código de disciplina único entre não substituídas | índice único parcial |
| INV-13 | Janela válida: `fecha_em > abre_em` | CHECK |
| INV-14 | Nenhum ID real de recurso Google em arquivo versionado | `sys_recurso_externo` preenchido só no ambiente |

## 6. Ciclos de vida

- **Solicitação:** `RASCUNHO`? (opcional) → estado inicial do tipo → … → estado final (`terminal=1`). Cancelamento pelo aluno é transição como outra qualquer (permissão `solicitacao.cancelar_propria`).
- **Processo de colação:** DADOS_PESSOAIS → HISTORICO → COLACAO → DIPLOMA → ENCERRADO, com devoluções (DIPLOMA→COLACAO, COLACAO→HISTORICO, HISTORICO→DADOS_PESSOAIS) e CANCELADO.
- **Ruleset:** RASCUNHO → ATIVO → INATIVO; ATIVO imutável.
- **Importação Júpiter:** PREPARADA → ATIVADA | DESCARTADA.
- **Job:** PENDENTE → EM_EXECUCAO (lease) → CONCLUIDO | PENDENTE (retry com backoff) | FALHOU (esgotou) | DESCARTADO.
- **Grade:** RASCUNHO → EM_PREENCHIMENTO → EM_REVISAO → PUBLICADA → ENCERRADA (fluxo departamental proposto).

## 7. O que este modelo deliberadamente **não** faz

- Não copia colunas das planilhas (ex.: os 34 cabeçalhos de `EMISSAO_DIPLOMAS` viram 3 entidades).
- Não armazena arquivos (ficam no Drive); só metadados e hash.
- Não armazena tokens OIDC nem conteúdo de documentos acadêmicos.
- Não decide regras `PEND`: oferece estrutura para todas as alternativas.
