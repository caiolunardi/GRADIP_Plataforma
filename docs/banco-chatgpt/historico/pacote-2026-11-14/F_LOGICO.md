# F — Modelo lógico, chaves e invariantes

## Tabelas por domínio (37 base)

| Domínio | Entidades lógicas | Chave e cardinalidade essencial |
|---|---|---|
| Organização/identidade | `org_unit`, `person`, `person_identifier`, `person_email`, `affiliation` | PK texto estável; `identifier(kind,value)` único; unidade hierárquica |
| Autorização | `auth_account`, `auth_grant` | `(issuer,subject)` único; grants específicos por conta, unidade e capacidade |
| Currículo | `academic_term`, `program`, `curriculum`, `discipline`, `curriculum_discipline`, `curriculum_requirement`, `student_program` | revisão curricular por `(program,code,revision)`; N:N curricular |
| Solicitações | `request_window`, `academic_request`, `request_item`, `habilitation_request` | protocolo único, versão positiva, itens com posição única, programas N:N |
| Diploma | `degree_case`, `degree_stage` | pedido inicia caso 0..1; estágios identificados por `(case,stage)` |
| Grade | `grade_cycle`, `grade_submission`, `grade_offer`, `grade_offer_history` | ciclo único por termo/unidade; submissão única por departamento/ciclo |
| Documentos | `person_folder`, `document_object`, `document_relation` | Drive ID nunca na PK de pessoa; vínculo com solicitação OU caso |
| Integração | `idempotency_record`, `integration_job`, `integration_job_attempt`, `notification` | chave única de operação + conta; external key única; tentativa numerada |
| Controle | `security_audit_event`, `request_history`, `migration_batch`, `migration_lineage`, `schema_migrations` | evento monotônico, linhagem por fonte/lote, versão de migration por hash |

## Restrições já verificadas no SQL exploratório

- PK, FK, `CHECK`, UNIQUE, índices parciais de e-mail ativo e chave de idempotência; `STRICT` para coerência de tipos.
- `academic_request`: versionamento otimista, autor/grant correlacionados, verificação do grant no **instante de executar INSERT/UPDATE**, trilha de auditoria e histórico na mesma instrução SQL; exclusão física bloqueada.
- Pasta/documentos sempre referenciam pessoa; **não há `ON DELETE CASCADE`** para documentos e pastas.
- `integration_job`: alvo exatamente um dentre documento, solicitação e caso; tentativas numeradas.
- `document_relation`: alvo exatamente uma solicitação ou caso. **Atenção:** `UNIQUE(document_id,request_id,degree_case_id,purpose)` não deduplica linhas com `NULL` em SQLite; acrescentar índices únicos parciais por tipo de alvo antes de operar.

## Invariantes importantes NÃO garantidas ainda

1. Solicitação `request_window_id` deve referenciar janela da **mesma unidade, tipo e período** e estar aberta na data de submissão. Implementar trigger ou comando de escrita específico.
2. Subtipo e `academic_request.kind` precisam corresponder (habilitação apenas HABILITATION; diploma apenas DEGREE).
3. `degree_case.student_program_id` deve pertencer à pessoa do pedido.
4. `person_folder.person_id` deve corresponder à `document_object.owner_person_id` e ao dono do pedido/caso. Verificar contra uso indevido de ID do Drive.
5. `grade_offer.instructor_affiliation_id` deve ter vínculo DOCENTE válido e autorização por unidade/departamento.
6. `auth_grant` duplicado com diferentes perfis deve ter regra de resolução; proposto deny-overrides e política de menor privilégio.
7. Grade deve ter `class_section`, `campus`, política de conflito e escala de estados; tabelas não são completas para homologação.
8. Regras curriculares `ONE_OF`/`MIN_CREDITS` precisam relacionar membros do grupo e vigência temporal; `curriculum_requirement` isolada não basta para cálculo completo.
9. Estados de notificação podem permanecer UNKNOWN; não reenviar sem reconciliação.
10. “Excluir aluno” deve ser anonimização/arquivamento controlado, não CASCADE.

## Estratégia da PK

IDs opacos (UUID/ULID gerados pelo servidor; ambiente SQLite testa texto) mantêm estável a ligação apesar de mudança de número USP, e-mail, título de coluna e posição da linha. Não promover número da linha do Google como ID definitivo; preservar `migration_lineage` para ida e volta auditável. Toda UNIQUE de negócio depende de validação funcional explícita.
