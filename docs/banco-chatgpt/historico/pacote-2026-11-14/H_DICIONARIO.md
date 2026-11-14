# H — Dicionário de dados SQL proposto (gerado do baseline)

**36 tabelas-base**. A fonte de verdade de tipo/restrição é `sql/001_baseline.sql` e as notas abaixo são genéricas. Classificação indicativa, NÃO laudo LGPD. A referência de origem do mapeamento está em `B_PLANILHAS.md`. Tabelas do módulo fictício estão em `O_EXTENSAO.md`.

| Tabela | Coluna | Tipo SQL | NOT NULL | PK | Classe preliminar | Interpretação |
|---|---|---|---|---|---|---|
| `org_unit` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `org_unit` | `parent_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `org_unit` | `active` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `person` | `created_at` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_identifier` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `person_identifier` | `kind` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_identifier` | `value` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_email` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `person_email` | `email` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_email` | `kind` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_email` | `valid_from` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `affiliation` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `affiliation` | `org_unit_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `affiliation` | `role` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `affiliation` | `starts_on` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `auth_account` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `auth_account` | `person_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `auth_account` | `disabled_at` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `auth_grant` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `auth_grant` | `unit_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `auth_grant` | `capability` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `auth_grant` | `expires_at` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_term` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `academic_term` | `semester` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `program` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `program` | `unit_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `curriculum` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `curriculum` | `code` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `curriculum` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `discipline` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `discipline` | `classroom_credits` | `INTEGER` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `curriculum_discipline` | `curriculum_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `curriculum_discipline` | `discipline_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `curriculum_discipline` | `category` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `curriculum_discipline` | `ideal_term` | `INTEGER` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `curriculum_requirement` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `curriculum_requirement` | `code` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `curriculum_requirement` | `operator` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `student_program` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `student_program` | `program_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `student_program` | `started_term_id` | `TEXT` | não | não | PESSOAL | Relacionamento por chave estrangeira |
| `student_program` | `status` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_window` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `request_window` | `request_type` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_window` | `status` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_window` | `version` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `id` | `TEXT` | não | sim | PESSOAL | Chave opaca estável |
| `academic_request` | `unit_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `academic_request` | `term_id` | `TEXT` | não | não | PESSOAL | Relacionamento por chave estrangeira |
| `academic_request` | `kind` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `status` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `protocol` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `submitted_at` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `public_note` | `TEXT` | não | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `academic_request` | `last_actor_account_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `academic_request` | `last_grant_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `academic_request` | `last_correlation_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `request_item` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `request_item` | `position` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_item` | `discipline_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `request_item` | `class_code` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `habilitation_request` | `request_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `habilitation_request` | `program_id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `degree_case` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `degree_case` | `student_program_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `degree_case` | `status` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `degree_case` | `version` | `INTEGER` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `degree_stage` | `case_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `degree_stage` | `stage` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `degree_stage` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `degree_stage` | `changed_at` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_cycle` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `grade_cycle` | `unit_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `grade_cycle` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_cycle` | `version` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_submission` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `grade_submission` | `department_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `grade_submission` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_submission` | `version` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `grade_offer` | `discipline_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `grade_offer` | `instructor_affiliation_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `grade_offer` | `kind` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `weekday` | `INTEGER` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `start_minute` | `INTEGER` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `end_minute` | `INTEGER` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `room_label` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `is_offered` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer` | `version` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `grade_offer_history` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `grade_offer_history` | `actor_account_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `grade_offer_history` | `event_at` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_folder` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `person_folder` | `provider` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `person_folder` | `external_ref` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `document_object` | `id` | `TEXT` | sim | sim | PESSOAL | Chave opaca estável |
| `document_object` | `folder_id` | `TEXT` | não | não | PESSOAL | Relacionamento por chave estrangeira |
| `document_object` | `provider` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `document_object` | `category` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `document_object` | `created_at` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `document_object` | `supersedes_document_id` | `TEXT` | não | não | PESSOAL | Relacionamento por chave estrangeira |
| `document_relation` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `document_relation` | `request_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `document_relation` | `degree_case_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `document_relation` | `purpose` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `idempotency_record` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `idempotency_record` | `operation` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `idempotency_record` | `status` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `idempotency_record` | `result_ref` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `integration_job` | `document_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `integration_job` | `request_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `integration_job` | `case_id` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `integration_job` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job` | `attempt_count` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job` | `lease_token` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job` | `last_error_code` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job_attempt` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `integration_job_attempt` | `attempt_number` | `INTEGER` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `integration_job_attempt` | `finished_at` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `notification` | `id` | `TEXT` | não | sim | PESSOAL | Chave opaca estável |
| `notification` | `to_person_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `notification` | `kind` | `TEXT` | sim | não | PESSOAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `notification` | `external_job_id` | `TEXT` | sim | não | PESSOAL | Relacionamento por chave estrangeira |
| `security_audit_event` | `id` | `INTEGER` | não | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `security_audit_event` | `at` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `security_audit_event` | `entity_type` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `security_audit_event` | `actor_account_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `security_audit_event` | `grant_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `security_audit_event` | `correlation_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `security_audit_event` | `before_json` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `security_audit_event` | `reason` | `TEXT` | não | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_history` | `id` | `INTEGER` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `request_history` | `from_status` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `request_history` | `actor_account_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `migration_batch` | `id` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Chave opaca estável |
| `migration_batch` | `state` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `migration_batch` | `created_at` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `migration_lineage` | `batch_id` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Relacionamento por chave estrangeira |
| `migration_lineage` | `source_row_key` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `migration_lineage` | `destination_table` | `TEXT` | sim | não | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `migration_lineage` | `reason` | `TEXT` | não | sim | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |
| `schema_migrations` | `version` | `TEXT` | sim | sim | INSTITUCIONAL/OPERACIONAL | Atributo SQL candidato; conferir fonte/semântica antes da implementação |

## Ressalvas da análise automatizada

Este dicionário não cobre `CHECK`, `UNIQUE`, FK, índices e triggers em detalhe: consultar `F_LOGICO.md` e o SQL. O parser usa correspondência de linhas de colunas e não infere e-mails, RG, justificativas ou texto livre com granularidade suficiente para classificar dados sensíveis. **Todas as colunas devem passar por classificação e minimização por responsável autorizado.**
