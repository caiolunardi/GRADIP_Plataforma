# Modelo lógico e físico revisado

Proposta pós-confronto em [006](sql/006_integridade.sql), [007](sql/007_rebuild_grade_room.sql) e [008](sql/008_guards_evolucao.sql), sobre o SQL literal de 001–005. O verificador histórico contava 37 relações do tipo table, incluindo a tabela interna sqlite_sequence. A baseline tem **36 tabelas declaradas**. Este delta propõe 12 tabelas líquidas novas e prevê 48 tabelas declaradas, antes da extensão 003. As duas tabelas provisórias de 007 substituem as originais durante o rebuild e não entram no total. A contagem da revisão é estática; o número do schema efetivo deve ser lido pela suíte.

## E — Conceitual

```mermaid
flowchart TD
    Person[Pessoa] --> Account[Conta OIDC]
    Person --> Link[Vínculo e unidade]
    Link --> Privilege[Concessão vigente]
    Person --> R[Solicitação]
    Privilege --> R
    R --> Item[Item e decisão]
    R --> Case[Caso de colação]
    Case --> Ceremony[Sessão de colação]
    Case --> Issue[Emissão e análise]
    Issue --> Doc[Documento versionado]
```

```mermaid
flowchart TD
    Program[Programa] --> Curriculum[Revisão curricular]
    Curriculum --> Assignment[Vínculo acadêmico]
    Curriculum --> Rule[Requisito]
    Rule --> Choice[Alternativas da revisão]
    Assignment --> Analysis[Análise com versão do motor]
```

```mermaid
flowchart TD
    Cycle[Ciclo da grade] --> Dept[Submissão departamental]
    Dept --> Offer[Oferta e turma]
    Offer --> Slot[Horários e sala]
    Offer --> Teacher[Docentes vinculados]
    Cycle --> Pub[Revisão publicada]
    Slot --> Snapshot[Horários copiados]
    Pub --> Snapshot
```

## F/H — Dicionário e principais invariantes

O [dicionário histórico](../historico/pacote-2026-11-14/H_DICIONARIO.md) detalha as colunas que permanecem. As chaves externas são imediatas, sem ON DELETE CASCADE nos domínios centrais. Para as colunas opcionais, usar IS / IS NOT para comparar NULL e NOT EXISTS para proteger pares semanticamente obrigatórios.

| Entidade ou relação | Campos-chave e ciclo | Restrição e responsável |
| --- | --- | --- |
| person, person_identifier, person_email, auth_account | Pessoa estável, identificadores e endereços históricos, conta vinculável por emissor/sub. Conta desabilitada tem marco de revogação. | FK e uniques do núcleo. Resolver vínculo no servidor. Não deduzir conta de endereço autodeclarado. |
| affiliation, auth_grant, current_grant | Vínculo, unidade, classe e vigência. Grant dá capacidade a uma conta por unidade. | View exige vínculo ativo, conta/pessoa válida, unidade ativa e grant vigente. Checar por operação na mesma escrita. Política de papéis futura egressos/setor é pendente. |
| academic_term, program, curriculum, student_program | Termo, programa, revisão publicada ativa única por código e estudante fixado na revisão usada. | Índice parcial, controle de publicação e imutabilidade do vínculo histórico. Mudança de currículo abre novo vínculo acadêmico versionado conforme operação institucional. |
| discipline e curriculum_discipline | Disciplina e presença por categoria/revisão. Mantém vínculos de currículo publicado. | PK/FK e controle de conteúdo da revisão. Histórico de títulos, aliases, pré-requisitos e equivalência ainda não são resolvidos só por essas tabelas. |
| curriculum_requirement e curriculum_rule_option | Requisito código/tipo/alvo e alternativas via requisito e identidade curricular de cada disciplina. | FK composta e verificação de alternativas na ativação. Retirada de uma revisão não desliga análise anterior. Motor completo do ruleset, grupo acadêmico e pré-requisitos permanecem pendentes. |
| request_window e academic_request | Versões de configuração, pedido com titular, unidade, tipo, janela e versão de mutação. | CHECK, UNIQUE, índice separado para semestre NULL. Guardas impedem tipo/escopo divergentes, mutação de identidade e transição inválida. Contínuo é representável por janela parametrizada; política efetiva, fuso e precisão ainda exigem oráculo. |
| request_declaration | Ciência, confirmação de duplicidade, créditos/declarações e entrada quando aplicável. | CHECK e guarda de subtipo. Edição legítima requer novo contrato de revisão. Campos específicos ausentes são apontados na matriz. |
| request_item | Até seis posições em exclusão ou parcial, disciplina normalizada e turma quando requerida; estado/versão por linha de exclusão. | PK/UNIQUE, índices parciais, guarda de subtipo e edição. Cardinalidade mínima, alias e integridade do conjunto conferidas no serviço. |
| request_restricted e request_access | Texto segregado, revision/purpose, projeção por capacidade e objeto. | Inserção no ato, versões preservadas, leitura restrita por projeção. A custódia inclui retenção, exclusão autorizada e possível criptografia. |
| habilitation_request | Pedido com um ou mais programas da mesma unidade, sujeitos ao catálogo da modalidade. | FK, trigger e vínculo imutável. Lista de programas e capacidade acadêmica precisam de catálogo ratificado separado de qualquer curso disponível. |
| graduation_session e degree_case | Sessão por código/unidade/semestre, caso com pedido, vínculo do estudante e versão. | Unicidade de pessoa e sessão exercitada pelo cenário candidato. FK/guarda de escopo e progressão. Casos 005 antigos exigem reconciliação explícita em vez de atribuição automática. |
| degree_stage, diploma_record e degree_analysis | Etapas, emissão por tipo/revisão, análises por documento de origem, revisão curricular, versão de algoritmo e resultado. | Triggers protegem finalidade, caso, revisão e histórico. Resultado sintético não é decisão acadêmica. D3, elegibilidade, documentos e requisitos de cada etapa carecem de extensão. |
| person_folder, document_object e document_relation | Pasta, objeto individual, predecessor e vínculos com pedido ou caso e uma finalidade. | Vínculo com alvo exclusivo, índices parciais para ambas as chaves, sem alteração de pessoa/provedor, defesa contra mover para pasta alheia. Documento historicamente associado fica protegido até política de expurgo. |
| grade_room, grade_slot, grade_instructor | Sala por unidade, slots múltiplos por oferta, docentes por vínculo de departamento. | CHECK/FK e validação de escopo. Colisões de horário, múltiplas unidades e exceções exigem provas acadêmicas de grade. |
| grade_publication e grade_published_slot | Revisão imutável com instantes, vínculo com ciclo e campos mostrados copiados. | Publicação transacional, projetada apenas a partir de submissões ratificadas e ofertas válidas. A revisão guarda slots publicados mesmo após edição do rascunho. |
| idempotency_record e command_guard | Chave por conta/operação e fingerprint HMAC do payload canônico. Guardas SQL convertem precondição falha em erro do lote e apagam o próprio marcador em sucesso. | Unique e transação. Política de rotação e retenção das chaves de fingerprint a definir. Chaves/IDs/protocolo são gerados pela camada competente no desenho futuro. |
| integration_job, integration_job_attempt, notification | Outbox, alvo, chave externa, lease e tentativas, resultado incerto. | Unicidade, guarda de lease, autoriza/resolve escopo no lote. Retentativa de efeitos em condição incerta requer reconciliação. |
| security_audit_event, request_history, migration_batch, migration_lineage, schema_migrations | Alterações, correlação, estado, origem e razão. Auditoria de negócio ante falha transacional e ledger com SHA. | Append-only sob escritor comum, trilha sem textos pessoais/sensíveis. Selagem externa, custódia, logs de acesso e expurgo permanecem decisões futuras. |

## G/N — Evolução e verificações

001 → 002 → 004 → 005 → 006 → 007 → 008. 003 é extensão fictícia opcional e mantém artefato independente. Uma execução aplica cada passo no seu próprio lote e escreve o ledger com o SHA literal do arquivo no mesmo lote. O preparador remove BEGIN/COMMIT históricos de 004 e PRAGMAs genéricos que o laboratório confere separadamente. SQLite usa uma transação explícita por lote. A sonda D1 provou que o binding trabalha com batch, e a suíte da arquitetura ainda precisa verificar esses lotes completos. O 006 recusa precondições incompatíveis diante de histórico não conciliado, particularmente casos de diploma existentes sem sessão e itens de subtipo inválido. Não há migração automática de tais registros.

007 cria novas tabelas pai e dependente, copia chaves e valores, remove dependência de trigger por um instante dentro da transação, ajusta a FK pelo rename, recompõe índice/trigger e restaura invariantes. Isso evita desativar FK e evita depender do momento de aplicação de ações cascata. Inventariar **todas** as referências, views, índices, triggers e nomes antes de generalizar. No D1 o batch é a unidade transacional. A documentação explica que deferir FK não suprime ação ON DELETE CASCADE. [SQL D1](https://developers.cloudflare.com/d1/sql-api/sql-statements/) · [D1Database.batch](https://developers.cloudflare.com/d1/worker-api/d1-database/).

Cenários M00–M04 cobrem instalação limpa, 001 populada, tentativa de DROP direto de pai, falha tardia e rollback do rebuild, edição posterior 008, checagem de ledger, FKs, chaves e dados. Após falha, confirmar que objetos antigos continuam e que o ledger não avançou. Corrigir uma migration ainda não aplicada e reexecutar. Se versão já aplicada, oferecer uma nova evolução. Análise de restore inclui exportação e RPO/RTO distintos da falha atômica em lote, e envolve conciliar Workspace.

## O — Extensão

- **E01, histórico:** reservas de sala adicionam espaço, reserva e evento no SQL 003. Compartilham identidade, unidade, concessão e auditoria. O teste original já cobre a extensão em SQLite e o teste revisado deve reexecutá-la com o novo esquema. A extensão original protege a inserção. Um serviço completo ainda precisaria proteger alteração/cancelamento, usar concessão vigente e modelar a reserva do ativo em mais de um calendário.
- **E02, cenário conceitual:** anexos de mobilidade com decisões independentes do núcleo de solicitações e períodos do convênio. Uma estrutura de intercâmbio e uma associação com vigência ligam a pessoa ao convênio. Um objeto versionado liga ao ato administrativo por relação específica de documento. Se os escritores confirmarem semântica de matrícula/retirada, serviço aplica grant de unidade e papéis específicos e gera eventos auditados. O projeto exige SQL e testes próprios após o contrato dos escritores ausentes, inclusive alteração de unidade, documento de pessoa diferente e retries. Não usar payload genérico para substituir relações acadêmicas. E02 está proposto.
