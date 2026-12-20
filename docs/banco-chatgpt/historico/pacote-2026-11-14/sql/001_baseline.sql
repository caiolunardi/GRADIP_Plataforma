-- GRADIP / proposta independente, esquema exploratório SQLite 3.46+ / D1 CANDIDATO
-- NÃO executar em produção. Valores pessoais apenas em testes fictícios.
PRAGMA foreign_keys = ON;
CREATE TABLE org_unit (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 parent_id TEXT REFERENCES org_unit(id) ON DELETE RESTRICT,
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
) STRICT;
CREATE TABLE person (
 id TEXT PRIMARY KEY, display_name TEXT NOT NULL CHECK(length(display_name)>0),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, archived_at TEXT
) STRICT;
CREATE TABLE person_identifier (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES person(id) ON DELETE RESTRICT,
 kind TEXT NOT NULL CHECK(kind IN ('USP_NUMBER','LEGACY_ID','EXTERNAL')),
 value TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1)),
 UNIQUE(kind,value)
) STRICT;
CREATE TABLE person_email (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES person(id) ON DELETE RESTRICT,
 email TEXT NOT NULL COLLATE NOCASE,
 kind TEXT NOT NULL CHECK(kind IN ('USP','CONTACT','OTHER')),
 valid_from TEXT NOT NULL, valid_until TEXT,
 CHECK(valid_until IS NULL OR valid_until>valid_from)
) STRICT;
CREATE UNIQUE INDEX person_email_active_uq ON person_email(email) WHERE valid_until IS NULL;
CREATE TABLE affiliation (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES person(id) ON DELETE RESTRICT,
 org_unit_id TEXT NOT NULL REFERENCES org_unit(id),
 role TEXT NOT NULL CHECK(role IN ('STUDENT','GRADUATE','FACULTY','STAFF','EXTERNAL')),
 starts_on TEXT NOT NULL, ends_on TEXT, external_source TEXT,
 CHECK(ends_on IS NULL OR ends_on>=starts_on)
) STRICT;
CREATE INDEX affiliation_person ON affiliation(person_id,role,ends_on);
CREATE TABLE auth_account (
 id TEXT PRIMARY KEY, issuer TEXT NOT NULL, subject TEXT NOT NULL,
 person_id TEXT REFERENCES person(id) ON DELETE RESTRICT,
 disabled_at TEXT, UNIQUE(issuer,subject)
) STRICT;
CREATE TABLE auth_grant (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES auth_account(id) ON DELETE RESTRICT,
 unit_id TEXT NOT NULL REFERENCES org_unit(id),
 capability TEXT NOT NULL, issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires_at TEXT, revoked_at TEXT, created_by TEXT,
 CHECK(expires_at IS NULL OR expires_at>issued_at)
) STRICT;
CREATE INDEX grant_active_lookup ON auth_grant(account_id,capability,unit_id,revoked_at,expires_at);
CREATE TABLE academic_term (
 id TEXT PRIMARY KEY, year INTEGER NOT NULL CHECK(year BETWEEN 2000 AND 2200),
 semester INTEGER NOT NULL CHECK(semester IN (1,2)), UNIQUE(year,semester)
) STRICT;
CREATE TABLE program (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 unit_id TEXT NOT NULL REFERENCES org_unit(id)
) STRICT;
CREATE TABLE curriculum (
 id TEXT PRIMARY KEY, program_id TEXT NOT NULL REFERENCES program(id),
 code TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>=1),
 state TEXT NOT NULL CHECK(state IN ('DRAFT','ACTIVE','RETIRED')),
 UNIQUE(program_id,code,revision)
) STRICT;
CREATE TABLE discipline (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
 classroom_credits INTEGER CHECK(classroom_credits>=0), work_credits INTEGER CHECK(work_credits>=0)
) STRICT;
CREATE TABLE curriculum_discipline (
 curriculum_id TEXT NOT NULL REFERENCES curriculum(id),
 discipline_id TEXT NOT NULL REFERENCES discipline(id),
 category TEXT NOT NULL CHECK(category IN ('MANDATORY','ELECTIVE','FREE','GROUP')),
 ideal_term INTEGER CHECK(ideal_term BETWEEN 1 AND 20),
 PRIMARY KEY(curriculum_id,discipline_id,category)
) STRICT;
CREATE TABLE curriculum_requirement (
 id TEXT PRIMARY KEY, curriculum_id TEXT NOT NULL REFERENCES curriculum(id),
 code TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('NUMERIC','ONE_OF','MIN_COUNT','MIN_CREDITS')),
 operator TEXT, target INTEGER, status TEXT NOT NULL CHECK(status IN ('ACTIVE','INACTIVE')),
 UNIQUE(curriculum_id,code)
) STRICT;
CREATE TABLE student_program (
 id TEXT PRIMARY KEY, student_person_id TEXT NOT NULL REFERENCES person(id),
 program_id TEXT NOT NULL REFERENCES program(id), curriculum_id TEXT REFERENCES curriculum(id),
 started_term_id TEXT REFERENCES academic_term(id), ended_term_id TEXT REFERENCES academic_term(id),
 status TEXT NOT NULL CHECK(status IN ('OPEN','COMPLETED','WITHDRAWN'))
) STRICT;
CREATE TABLE request_window (
 id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id), term_id TEXT REFERENCES academic_term(id),
 request_type TEXT NOT NULL, opens_at TEXT NOT NULL, closes_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('DRAFT','ACTIVE','CLOSED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 CHECK(closes_at>opens_at), UNIQUE(unit_id,term_id,request_type,opens_at)
) STRICT;
CREATE TABLE academic_request (
 id TEXT PRIMARY KEY,
 unit_id TEXT NOT NULL REFERENCES org_unit(id), person_id TEXT NOT NULL REFERENCES person(id),
 term_id TEXT REFERENCES academic_term(id), window_id TEXT REFERENCES request_window(id),
 kind TEXT NOT NULL CHECK(kind IN ('HABILITATION','EXCLUSION','PARTIAL_LEAVE','TOTAL_LEAVE','DEGREE')),
 status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','IN_REVIEW','COMPLETED','REOPENED','REJECTED','CANCELLED')),
 protocol TEXT NOT NULL UNIQUE, version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, completed_at TEXT,
 public_note TEXT, admin_note TEXT,
 last_actor_account_id TEXT NOT NULL REFERENCES auth_account(id),
 last_grant_id TEXT NOT NULL REFERENCES auth_grant(id),
 last_correlation_id TEXT NOT NULL,
 CHECK(completed_at IS NULL OR status IN ('COMPLETED','REOPENED'))
) STRICT;
CREATE INDEX request_person_kind_term ON academic_request(person_id,kind,term_id);
CREATE INDEX request_unit_status ON academic_request(unit_id,status,submitted_at);
CREATE TABLE request_item (
 id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES academic_request(id) ON DELETE RESTRICT,
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 30),
 discipline_id TEXT REFERENCES discipline(id), raw_discipline_code TEXT,
 class_code TEXT, label TEXT, UNIQUE(request_id,position),
 CHECK(discipline_id IS NOT NULL OR raw_discipline_code IS NOT NULL)
) STRICT;
CREATE TABLE habilitation_request (
 request_id TEXT NOT NULL REFERENCES academic_request(id) ON DELETE RESTRICT,
 program_id TEXT NOT NULL REFERENCES program(id), PRIMARY KEY(request_id,program_id)
) STRICT;
CREATE TABLE degree_case (
 id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE REFERENCES academic_request(id) ON DELETE RESTRICT,
 student_program_id TEXT NOT NULL REFERENCES student_program(id),
 status TEXT NOT NULL CHECK(status IN ('DOCUMENTS','ACADEMIC_REVIEW','GRADUATION','ISSUANCE','CLOSED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1)
) STRICT;
CREATE TABLE degree_stage (
 case_id TEXT NOT NULL REFERENCES degree_case(id) ON DELETE RESTRICT,
 stage TEXT NOT NULL CHECK(stage IN ('PERSONAL_DATA','TRANSCRIPT','GRADUATION','DIPLOMA')),
 state TEXT NOT NULL CHECK(state IN ('PENDING','IN_PROGRESS','APPROVED','REJECTED')),
 changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(case_id,stage)
) STRICT;
CREATE TABLE grade_cycle (
 id TEXT PRIMARY KEY, term_id TEXT NOT NULL REFERENCES academic_term(id),
 unit_id TEXT NOT NULL REFERENCES org_unit(id),
 state TEXT NOT NULL CHECK(state IN ('DRAFT','COLLECTING','REVIEW','PUBLISHED','ARCHIVED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1), UNIQUE(term_id,unit_id)
) STRICT;
CREATE TABLE grade_submission (
 id TEXT PRIMARY KEY, cycle_id TEXT NOT NULL REFERENCES grade_cycle(id),
 department_id TEXT NOT NULL REFERENCES org_unit(id),
 state TEXT NOT NULL CHECK(state IN ('DRAFT','SENT','RETURNED','RATIFIED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 UNIQUE(cycle_id,department_id)
) STRICT;
CREATE TABLE grade_offer (
 id TEXT PRIMARY KEY, submission_id TEXT NOT NULL REFERENCES grade_submission(id),
 discipline_id TEXT NOT NULL REFERENCES discipline(id),
 instructor_affiliation_id TEXT REFERENCES affiliation(id),
 kind TEXT NOT NULL CHECK(kind IN ('THEORY','PRACTICE','OTHER')),
 weekday INTEGER CHECK(weekday BETWEEN 1 AND 7),
 start_minute INTEGER CHECK(start_minute BETWEEN 0 AND 1439),
 end_minute INTEGER CHECK(end_minute BETWEEN 1 AND 1440),
 room_label TEXT, seats INTEGER CHECK(seats>=0),
 is_offered INTEGER NOT NULL DEFAULT 1 CHECK(is_offered IN (0,1)),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 CHECK((weekday IS NULL AND start_minute IS NULL AND end_minute IS NULL)
    OR (weekday IS NOT NULL AND start_minute IS NOT NULL AND end_minute IS NOT NULL AND end_minute>start_minute))
) STRICT;
CREATE INDEX grade_offer_submission ON grade_offer(submission_id,weekday,start_minute);
CREATE TABLE grade_offer_history (
 id TEXT PRIMARY KEY, offer_id TEXT NOT NULL REFERENCES grade_offer(id),
 actor_account_id TEXT REFERENCES auth_account(id), old_json TEXT, new_json TEXT,
 event_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE person_folder (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES person(id),
 provider TEXT NOT NULL CHECK(provider IN ('GOOGLE_DRIVE','OTHER')),
 external_ref TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('ACTIVE','ARCHIVED')),
 UNIQUE(provider,external_ref)
) STRICT;
CREATE TABLE document_object (
 id TEXT PRIMARY KEY, owner_person_id TEXT NOT NULL REFERENCES person(id),
 folder_id TEXT REFERENCES person_folder(id),
 provider TEXT NOT NULL, external_ref TEXT NOT NULL, mime_type TEXT,
 category TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('ACTIVE','SUPERSEDED','HELD','REMOVAL_APPROVED')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 supersedes_document_id TEXT REFERENCES document_object(id) ON DELETE RESTRICT,
 UNIQUE(provider,external_ref)
) STRICT;
CREATE TABLE document_relation (
 id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES document_object(id) ON DELETE RESTRICT,
 request_id TEXT REFERENCES academic_request(id) ON DELETE RESTRICT,
 degree_case_id TEXT REFERENCES degree_case(id) ON DELETE RESTRICT,
 purpose TEXT NOT NULL,
 CHECK((request_id IS NOT NULL)+(degree_case_id IS NOT NULL)=1),
 UNIQUE(document_id,request_id,degree_case_id,purpose)
) STRICT;
CREATE TABLE idempotency_record (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES auth_account(id),
 operation TEXT NOT NULL, idempotency_key TEXT NOT NULL, payload_sha256 TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('RESERVED','SUCCEEDED','FAILED_RETRYABLE','FAILED_FINAL')),
 result_ref TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(account_id,operation,idempotency_key)
) STRICT;
CREATE TABLE integration_job (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL,
 document_id TEXT REFERENCES document_object(id),
 request_id TEXT REFERENCES academic_request(id),
 case_id TEXT REFERENCES degree_case(id),
 state TEXT NOT NULL CHECK(state IN ('PENDING','LEASED','DONE','RETRY','DEAD')),
 attempt_count INTEGER NOT NULL DEFAULT 0 CHECK(attempt_count>=0),
 lease_token TEXT, lease_until TEXT, external_idempotency_key TEXT NOT NULL UNIQUE,
 last_error_code TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK((document_id IS NOT NULL)+(request_id IS NOT NULL)+(case_id IS NOT NULL)=1)
) STRICT;
CREATE INDEX integration_job_claim ON integration_job(state,lease_until,created_at);
CREATE TABLE integration_job_attempt (
 id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES integration_job(id),
 attempt_number INTEGER NOT NULL CHECK(attempt_number>=1), started_at TEXT NOT NULL,
 finished_at TEXT, result TEXT, UNIQUE(job_id,attempt_number)
) STRICT;
CREATE TABLE notification (
 id TEXT PRIMARY KEY, request_id TEXT REFERENCES academic_request(id),
 to_person_id TEXT NOT NULL REFERENCES person(id),
 kind TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('PENDING','SENT','FAILED','UNKNOWN')),
 external_job_id TEXT UNIQUE REFERENCES integration_job(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE security_audit_event (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, operation TEXT NOT NULL,
 actor_account_id TEXT NOT NULL REFERENCES auth_account(id),
 grant_id TEXT NOT NULL REFERENCES auth_grant(id),
 correlation_id TEXT NOT NULL,
 before_json TEXT, after_json TEXT,
 reason TEXT, CHECK(length(correlation_id)>0)
) STRICT;
CREATE INDEX audit_entity_at ON security_audit_event(entity_type,entity_id,id);
CREATE TABLE request_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT, request_id TEXT NOT NULL REFERENCES academic_request(id),
 from_status TEXT, to_status TEXT NOT NULL, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 actor_account_id TEXT NOT NULL REFERENCES auth_account(id)
) STRICT;
CREATE TABLE migration_batch (
 id TEXT PRIMARY KEY, source_key TEXT NOT NULL, source_snapshot_sha256 TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('STAGED','VALIDATED','BLOCKED','APPLIED','ROLLED_BACK')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE migration_lineage (
 batch_id TEXT NOT NULL REFERENCES migration_batch(id), source_tab TEXT NOT NULL,
 source_row_key TEXT NOT NULL, source_row_digest TEXT NOT NULL,
 destination_table TEXT, destination_id TEXT, outcome TEXT NOT NULL CHECK(outcome IN ('READY','IMPORTED','REJECTED','CONFLICT')),
 reason TEXT, PRIMARY KEY(batch_id,source_tab,source_row_key)
) STRICT;
CREATE TABLE schema_migrations (
 version TEXT PRIMARY KEY, sha256 TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
-- Enforcement of permission freshness at actual data mutation, not at prior HTTP read.
-- Trigger evaluates against auth_grant within the same serial database write operation.
CREATE TRIGGER request_insert_guard BEFORE INSERT ON academic_request BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM auth_grant g JOIN auth_account a ON a.id=g.account_id
  WHERE g.id=NEW.last_grant_id AND g.account_id=NEW.last_actor_account_id
    AND g.unit_id=NEW.unit_id AND a.disabled_at IS NULL AND g.revoked_at IS NULL
    AND (g.expires_at IS NULL OR g.expires_at>CURRENT_TIMESTAMP)
    AND (g.capability='request.manage' OR (g.capability='request.submit' AND a.person_id=NEW.person_id))
 ) THEN RAISE(ABORT,'AUTH_NOT_CURRENT') END;
END;
CREATE TRIGGER request_update_guard BEFORE UPDATE ON academic_request BEGIN
 SELECT CASE WHEN NEW.version<>OLD.version+1 THEN RAISE(ABORT,'VERSION_INCREMENT_REQUIRED') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM auth_grant g JOIN auth_account a ON a.id=g.account_id
  WHERE g.id=NEW.last_grant_id AND g.account_id=NEW.last_actor_account_id
    AND g.unit_id=OLD.unit_id AND a.disabled_at IS NULL AND g.revoked_at IS NULL
    AND (g.expires_at IS NULL OR g.expires_at>CURRENT_TIMESTAMP)
    AND (g.capability='request.manage' OR (g.capability='request.submit' AND a.person_id=OLD.person_id AND OLD.status='PENDING' AND NEW.status='PENDING'))
 ) THEN RAISE(ABORT,'AUTH_NOT_CURRENT') END;
 SELECT CASE WHEN NEW.person_id<>OLD.person_id OR NEW.unit_id<>OLD.unit_id OR NEW.kind<>OLD.kind
  THEN RAISE(ABORT,'IDENTITY_IMMUTABLE') END;
END;
CREATE TRIGGER request_insert_audit AFTER INSERT ON academic_request BEGIN
 INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,after_json)
 VALUES('academic_request',NEW.id,'INSERT',NEW.last_actor_account_id,NEW.last_grant_id,NEW.last_correlation_id,
 json_object('status',NEW.status,'version',NEW.version,'kind',NEW.kind));
 INSERT INTO request_history(request_id,from_status,to_status,actor_account_id)
 VALUES(NEW.id,NULL,NEW.status,NEW.last_actor_account_id);
END;
CREATE TRIGGER request_update_audit AFTER UPDATE ON academic_request BEGIN
 INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,before_json,after_json)
 VALUES('academic_request',NEW.id,'UPDATE',NEW.last_actor_account_id,NEW.last_grant_id,NEW.last_correlation_id,
 json_object('status',OLD.status,'version',OLD.version),json_object('status',NEW.status,'version',NEW.version));
 INSERT INTO request_history(request_id,from_status,to_status,actor_account_id)
 SELECT NEW.id,OLD.status,NEW.status,NEW.last_actor_account_id WHERE NEW.status<>OLD.status;
END;
CREATE TRIGGER request_no_delete BEFORE DELETE ON academic_request BEGIN SELECT RAISE(ABORT,'ARCHIVE_INSTEAD'); END;
CREATE TRIGGER audit_no_update BEFORE UPDATE ON security_audit_event BEGIN SELECT RAISE(ABORT,'AUDIT_APPEND_ONLY'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON security_audit_event BEGIN SELECT RAISE(ABORT,'AUDIT_APPEND_ONLY'); END;
