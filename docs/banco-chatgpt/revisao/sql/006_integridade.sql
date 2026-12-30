-- 006: correções pós-confronto. Aplicação preliminar somente em laboratório.
-- Pré-condições explícitas para instalações que receberam o SQL 001–005.
CREATE TABLE command_guard (failure TEXT) STRICT;
CREATE TRIGGER command_guard_abort BEFORE INSERT ON command_guard WHEN NEW.failure IS NOT NULL BEGIN
  SELECT CASE NEW.failure
    WHEN 'AUTH' THEN RAISE(ABORT,'AUTH_NOT_CURRENT')
    WHEN 'VERSION' THEN RAISE(ABORT,'VERSION_CONFLICT')
    WHEN 'DUPLICATE' THEN RAISE(ABORT,'DUPLICATE_CONFIRMATION_REQUIRED')
    WHEN 'INPUT' THEN RAISE(ABORT,'DOMAIN_INPUT_INVALID')
    WHEN 'PREFLIGHT' THEN RAISE(ABORT,'RECONCILE_005_BEFORE_006')
    ELSE RAISE(ABORT,'COMMAND_INVARIANT') END;
END;
CREATE TRIGGER command_guard_clear AFTER INSERT ON command_guard BEGIN
  DELETE FROM command_guard WHERE rowid=NEW.rowid;
END;

-- Recusar órfãos semânticos já admissíveis no 005. Dados existentes não são reclassificados por suposição.
INSERT INTO command_guard(failure) SELECT CASE WHEN
  EXISTS (SELECT 1 FROM academic_request WHERE length(public_note)>4000 OR length(admin_note)>4000)
  OR EXISTS (SELECT 1 FROM request_item i JOIN academic_request r ON r.id=i.request_id
    WHERE i.position>6 OR r.kind NOT IN ('PARTIAL_LEAVE','EXCLUSION')
      OR (r.kind='PARTIAL_LEAVE' AND i.class_code IS NOT NULL)
      OR (r.kind='EXCLUSION' AND coalesce(length(trim(i.class_code)),0)=0)
      OR (i.discipline_id IS NULL AND (coalesce(length(trim(i.raw_discipline_code)),0)=0 OR i.label IS NULL)))
  OR EXISTS (SELECT 1 FROM habilitation_request h JOIN academic_request r ON r.id=h.request_id
    JOIN program p ON p.id=h.program_id WHERE r.kind<>'HABILITATION' OR r.unit_id<>p.unit_id)
  OR EXISTS (SELECT 1 FROM degree_case)
  OR EXISTS (SELECT 1 FROM academic_request WHERE (status='COMPLETED')<>(completed_at IS NOT NULL)
    AND status<>'REOPENED')
  OR EXISTS (SELECT 1 FROM student_program s JOIN curriculum c ON c.id=s.curriculum_id WHERE c.program_id<>s.program_id)
  OR EXISTS (SELECT 1 FROM document_object d JOIN person_folder f ON f.id=d.folder_id
    WHERE d.owner_person_id<>f.person_id OR d.provider<>f.provider)
  OR EXISTS (SELECT 1 FROM document_relation l JOIN document_object d ON d.id=l.document_id
    LEFT JOIN degree_case c ON c.id=l.degree_case_id
    JOIN academic_request r ON r.id=coalesce(l.request_id,c.request_id)
    WHERE r.person_id<>d.owner_person_id OR l.purpose<>d.category
      OR (l.request_id IS NOT NULL AND l.purpose NOT IN ('SUPPORT','RECEIPT')))
  THEN 'PREFLIGHT' END;
-- degree_case anterior demanda mapear sessão de colação. Esse dado não é derivado de número USP.

CREATE VIEW current_grant AS
SELECT DISTINCT g.id,g.account_id,g.unit_id,g.capability,a.person_id
FROM auth_grant g
JOIN auth_account a ON a.id=g.account_id AND a.disabled_at IS NULL
JOIN person p ON p.id=a.person_id AND p.archived_at IS NULL
JOIN org_unit u ON u.id=g.unit_id AND u.active=1
JOIN affiliation f ON f.org_unit_id=g.unit_id AND f.person_id=a.person_id
WHERE g.revoked_at IS NULL AND julianday(g.issued_at)<=julianday('now')
  AND (g.expires_at IS NULL OR julianday(g.expires_at)>julianday('now'))
  AND date(f.starts_on)<=date('now') AND (f.ends_on IS NULL OR date(f.ends_on)>=date('now'))
  AND ((f.role='STUDENT' AND g.capability IN ('request.submit','request.read_own','study.reserve'))
    OR (f.role='STAFF' AND g.capability IN ('request.manage','request.read','request.read_restricted','degree.manage','grade.publish','job.execute')));

CREATE VIEW request_access AS
SELECT DISTINCT r.id AS request_id,g.account_id,g.capability
FROM academic_request r JOIN current_grant g ON r.unit_id=g.unit_id
WHERE g.capability IN ('request.read','request.read_restricted','request.manage')
  OR (g.capability IN ('request.read_own','request.submit') AND r.person_id=g.person_id);

CREATE UNIQUE INDEX request_window_no_term_uq ON request_window(unit_id,request_type,opens_at)
WHERE term_id IS NULL;
CREATE TRIGGER request_window_identity BEFORE UPDATE ON request_window
WHEN NEW.id<>OLD.id OR NEW.unit_id<>OLD.unit_id OR NEW.term_id IS NOT OLD.term_id OR NEW.request_type<>OLD.request_type
  OR NEW.opens_at<>OLD.opens_at OR NEW.closes_at<>OLD.closes_at OR NEW.version<>OLD.version+1
  OR (OLD.status='CLOSED' AND NEW.status<>'CLOSED')
BEGIN SELECT RAISE(ABORT,'WINDOW_IDENTITY_OR_VERSION'); END;

CREATE TABLE request_restricted (
  request_id TEXT NOT NULL REFERENCES academic_request(id), revision INTEGER NOT NULL CHECK(revision>=1),
  purpose TEXT NOT NULL CHECK(purpose IN ('SUBMITTER_REASON','STAFF_NOTE','LEGACY_NOTE')),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(request_id,revision,purpose)
) STRICT;
INSERT INTO request_restricted(request_id,revision,purpose,body)
SELECT id,version,'LEGACY_NOTE',public_note FROM academic_request WHERE length(public_note)>0;
INSERT INTO request_restricted(request_id,revision,purpose,body)
SELECT id,version,'STAFF_NOTE',admin_note FROM academic_request WHERE length(admin_note)>0;
DROP TRIGGER request_update_guard;
DROP TRIGGER request_update_audit;
UPDATE academic_request SET public_note=NULL,admin_note=NULL WHERE public_note IS NOT NULL OR admin_note IS NOT NULL;
DROP TRIGGER request_insert_guard;
DROP TRIGGER request_window_consistency_insert;
DROP TRIGGER request_window_consistency_update;

CREATE TRIGGER request_insert_guard BEFORE INSERT ON academic_request BEGIN
  SELECT CASE WHEN NEW.public_note IS NOT NULL OR NEW.admin_note IS NOT NULL THEN RAISE(ABORT,'RESTRICTED_FIELD') END;
  SELECT CASE WHEN NEW.version<>1 OR NEW.status<>'PENDING' OR NEW.completed_at IS NOT NULL THEN RAISE(ABORT,'REQUEST_INITIAL_STATE') END;
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM current_grant g
    WHERE g.id=NEW.last_grant_id AND g.account_id=NEW.last_actor_account_id AND g.unit_id=NEW.unit_id
      AND (g.capability='request.manage' OR (g.capability='request.submit' AND g.person_id=NEW.person_id)))
    THEN RAISE(ABORT,'AUTH_NOT_CURRENT') END;
  SELECT CASE WHEN (NEW.kind IN ('HABILITATION','EXCLUSION','PARTIAL_LEAVE','DEGREE') AND NEW.window_id IS NULL)
    OR (NEW.window_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM request_window w WHERE w.id=NEW.window_id
       AND w.unit_id=NEW.unit_id AND w.term_id IS NEW.term_id AND w.request_type=NEW.kind AND w.status='ACTIVE'
       AND julianday(w.opens_at)<=julianday('now') AND julianday(w.closes_at)>=julianday('now')))
    THEN RAISE(ABORT,'WINDOW_INVALID_FOR_REQUEST') END;
END;
CREATE TRIGGER request_update_guard BEFORE UPDATE ON academic_request BEGIN
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM current_grant g WHERE g.id=NEW.last_grant_id
    AND g.account_id=NEW.last_actor_account_id AND g.unit_id=OLD.unit_id AND g.capability='request.manage')
    THEN RAISE(ABORT,'AUTH_NOT_CURRENT') END;
  SELECT CASE WHEN NEW.version<>OLD.version+1 THEN RAISE(ABORT,'VERSION_INCREMENT_REQUIRED') END;
  SELECT CASE WHEN NEW.id<>OLD.id OR NEW.person_id<>OLD.person_id OR NEW.unit_id<>OLD.unit_id OR NEW.kind<>OLD.kind
    OR NEW.term_id IS NOT OLD.term_id OR NEW.window_id IS NOT OLD.window_id OR NEW.protocol<>OLD.protocol
    OR NEW.submitted_at<>OLD.submitted_at THEN RAISE(ABORT,'IDENTITY_IMMUTABLE') END;
  SELECT CASE WHEN NEW.public_note IS NOT NULL OR NEW.admin_note IS NOT NULL THEN RAISE(ABORT,'RESTRICTED_FIELD') END;
  SELECT CASE WHEN (NEW.status='COMPLETED')<>(NEW.completed_at IS NOT NULL) THEN RAISE(ABORT,'COMPLETION_DATE') END;
  SELECT CASE WHEN NOT (
    (OLD.status=NEW.status AND OLD.completed_at IS NEW.completed_at)
    OR (OLD.status='PENDING' AND NEW.status IN ('IN_REVIEW','COMPLETED','REJECTED','CANCELLED'))
    OR (OLD.status='IN_REVIEW' AND NEW.status IN ('COMPLETED','REJECTED','CANCELLED'))
    OR (OLD.status='COMPLETED' AND NEW.status='REOPENED')
    OR (OLD.status='REOPENED' AND NEW.status IN ('IN_REVIEW','COMPLETED','REJECTED','CANCELLED')))
    THEN RAISE(ABORT,'TRANSITION_INVALID') END;
END;
CREATE TRIGGER request_update_audit AFTER UPDATE ON academic_request BEGIN
  INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,before_json,after_json)
  VALUES('academic_request',NEW.id,'UPDATE',NEW.last_actor_account_id,NEW.last_grant_id,NEW.last_correlation_id,
    json_object('status',OLD.status,'version',OLD.version),json_object('status',NEW.status,'version',NEW.version));
  INSERT INTO request_history(request_id,from_status,to_status,actor_account_id)
  SELECT NEW.id,OLD.status,NEW.status,NEW.last_actor_account_id WHERE OLD.status<>NEW.status;
END;

CREATE TABLE request_declaration (
  request_id TEXT PRIMARY KEY REFERENCES academic_request(id),
  acknowledged INTEGER NOT NULL CHECK(acknowledged=1), duplicate_confirmed INTEGER NOT NULL CHECK(duplicate_confirmed IN (0,1)),
  declared_credits INTEGER CHECK(declared_credits BETWEEN 1 AND 99),
  below_twelve INTEGER CHECK(below_twelve IN (0,1)), concludes_course INTEGER CHECK(concludes_course IN (0,1)),
  entrance_year INTEGER CHECK(entrance_year BETWEEN 1900 AND 2200),
  prior_total_leave INTEGER CHECK(prior_total_leave IN (0,1))
) STRICT;
CREATE TRIGGER request_declaration_kind BEFORE INSERT ON request_declaration
WHEN NOT EXISTS (SELECT 1 FROM academic_request r WHERE r.id=NEW.request_id
  AND ((r.kind='PARTIAL_LEAVE' AND NEW.declared_credits IS NOT NULL AND NEW.below_twelve IS NOT NULL)
    OR (r.kind<>'PARTIAL_LEAVE' AND NEW.declared_credits IS NULL AND NEW.below_twelve IS NULL))
  AND ((r.kind='HABILITATION')=(NEW.prior_total_leave IS NOT NULL)))
BEGIN SELECT RAISE(ABORT,'DECLARATION_WRONG_SUBTYPE'); END;
CREATE TRIGGER request_declaration_no_update BEFORE UPDATE ON request_declaration
BEGIN SELECT RAISE(ABORT,'DECLARATION_IMMUTABLE'); END;
CREATE TRIGGER request_declaration_no_delete BEFORE DELETE ON request_declaration
BEGIN SELECT RAISE(ABORT,'DECLARATION_IMMUTABLE'); END;

ALTER TABLE request_item ADD COLUMN decision TEXT NOT NULL DEFAULT 'PENDING' CHECK(decision IN ('PENDING','COMPLETED','REJECTED'));
ALTER TABLE request_item ADD COLUMN decision_version INTEGER NOT NULL DEFAULT 1 CHECK(decision_version>=1);
CREATE UNIQUE INDEX request_item_known_uq ON request_item(request_id,discipline_id) WHERE discipline_id IS NOT NULL;
CREATE UNIQUE INDEX request_item_raw_uq ON request_item(request_id,upper(trim(raw_discipline_code))) WHERE discipline_id IS NULL;
CREATE TRIGGER request_item_kind BEFORE INSERT ON request_item
WHEN NEW.position>6 OR NEW.decision<>'PENDING' OR NEW.decision_version<>1
  OR NOT EXISTS (SELECT 1 FROM academic_request r WHERE r.id=NEW.request_id AND
    (r.kind='PARTIAL_LEAVE' AND NEW.class_code IS NULL OR r.kind='EXCLUSION' AND length(trim(NEW.class_code))>0))
  OR (NEW.discipline_id IS NULL AND (coalesce(length(trim(NEW.raw_discipline_code)),0)=0 OR NEW.label IS NULL))
BEGIN SELECT RAISE(ABORT,'REQUEST_ITEM_SUBTYPE_OR_POSITION'); END;
CREATE TRIGGER request_item_update BEFORE UPDATE ON request_item
WHEN NEW.id<>OLD.id OR NEW.request_id<>OLD.request_id OR NEW.position<>OLD.position OR NEW.discipline_id IS NOT OLD.discipline_id
  OR NEW.raw_discipline_code IS NOT OLD.raw_discipline_code OR NEW.class_code IS NOT OLD.class_code
  OR NEW.label IS NOT OLD.label OR NEW.decision_version<>OLD.decision_version+1
  OR NOT EXISTS (SELECT 1 FROM academic_request r WHERE r.id=OLD.request_id AND r.kind='EXCLUSION')
BEGIN SELECT RAISE(ABORT,'REQUEST_ITEM_EDIT_INVALID'); END;
CREATE TRIGGER request_item_no_delete BEFORE DELETE ON request_item
BEGIN SELECT RAISE(ABORT,'ITEM_HISTORY'); END;
CREATE TRIGGER habilitation_scope BEFORE INSERT ON habilitation_request
WHEN NOT EXISTS (SELECT 1 FROM academic_request r JOIN program p ON p.id=NEW.program_id
  WHERE r.id=NEW.request_id AND p.unit_id=r.unit_id AND r.kind='HABILITATION')
BEGIN SELECT RAISE(ABORT,'HABILITATION_PROGRAM_SCOPE'); END;
CREATE TRIGGER habilitation_no_update BEFORE UPDATE ON habilitation_request
BEGIN SELECT RAISE(ABORT,'HABILITATION_IMMUTABLE'); END;
CREATE TRIGGER habilitation_no_delete BEFORE DELETE ON habilitation_request
BEGIN SELECT RAISE(ABORT,'HABILITATION_IMMUTABLE'); END;
CREATE TRIGGER program_scope_update BEFORE UPDATE OF unit_id ON program WHEN NEW.unit_id<>OLD.unit_id
BEGIN SELECT RAISE(ABORT,'PROGRAM_SCOPE_IMMUTABLE'); END;

CREATE UNIQUE INDEX curriculum_active_uq ON curriculum(program_id,code) WHERE state='ACTIVE';
CREATE UNIQUE INDEX requirement_scope_uq ON curriculum_requirement(curriculum_id,id);
CREATE TABLE curriculum_rule_option (
  curriculum_id TEXT NOT NULL, requirement_id TEXT NOT NULL, discipline_id TEXT NOT NULL, category TEXT NOT NULL,
  PRIMARY KEY(curriculum_id,requirement_id,discipline_id),
  FOREIGN KEY(curriculum_id,requirement_id) REFERENCES curriculum_requirement(curriculum_id,id),
  FOREIGN KEY(curriculum_id,discipline_id,category) REFERENCES curriculum_discipline(curriculum_id,discipline_id,category)
) STRICT;
CREATE TRIGGER curriculum_active_insert BEFORE INSERT ON curriculum WHEN NEW.state<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_STARTS_DRAFT'); END;
CREATE TRIGGER curriculum_publish BEFORE UPDATE ON curriculum BEGIN
  SELECT CASE WHEN NEW.id<>OLD.id OR NEW.program_id<>OLD.program_id OR NEW.code<>OLD.code OR NEW.revision<>OLD.revision
    OR OLD.state='RETIRED' OR (OLD.state='ACTIVE' AND NEW.state<>'RETIRED') THEN RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE') END;
  SELECT CASE WHEN NEW.state='ACTIVE' AND EXISTS (SELECT 1 FROM curriculum_requirement r
    WHERE r.curriculum_id=NEW.id AND r.status='ACTIVE' AND r.kind IN ('ONE_OF','MIN_COUNT','MIN_CREDITS')
    AND NOT EXISTS (SELECT 1 FROM curriculum_rule_option o WHERE o.requirement_id=r.id AND o.curriculum_id=r.curriculum_id))
    THEN RAISE(ABORT,'CURRICULUM_OPTION_REQUIRED') END;
END;
CREATE TRIGGER curriculum_option_insert BEFORE INSERT ON curriculum_rule_option
WHEN (SELECT state FROM curriculum WHERE id=NEW.curriculum_id)<>'DRAFT'
  OR NOT EXISTS (SELECT 1 FROM curriculum_requirement r WHERE r.id=NEW.requirement_id
    AND r.curriculum_id=NEW.curriculum_id AND r.kind IN ('ONE_OF','MIN_COUNT','MIN_CREDITS'))
BEGIN SELECT RAISE(ABORT,'CURRICULUM_OPTION_INVALID'); END;
CREATE TRIGGER curriculum_option_update BEFORE UPDATE ON curriculum_rule_option
BEGIN SELECT RAISE(ABORT,'REPLACE_DRAFT_OPTION'); END;
CREATE TRIGGER curriculum_option_delete BEFORE DELETE ON curriculum_rule_option
WHEN (SELECT state FROM curriculum WHERE id=OLD.curriculum_id)<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE'); END;
CREATE TRIGGER curriculum_requirement_insert BEFORE INSERT ON curriculum_requirement
WHEN (SELECT state FROM curriculum WHERE id=NEW.curriculum_id)<>'DRAFT'
  OR (NEW.kind<>'ONE_OF' AND (NEW.target IS NULL OR NEW.target<0))
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REQUIREMENT_INVALID'); END;
CREATE TRIGGER curriculum_requirement_update BEFORE UPDATE ON curriculum_requirement
WHEN NEW.id<>OLD.id OR NEW.curriculum_id<>OLD.curriculum_id OR NEW.kind<>OLD.kind
  OR (SELECT state FROM curriculum WHERE id=OLD.curriculum_id)<>'DRAFT'
  OR (NEW.kind<>'ONE_OF' AND (NEW.target IS NULL OR NEW.target<0))
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REQUIREMENT_INVALID'); END;
CREATE TRIGGER curriculum_requirement_delete BEFORE DELETE ON curriculum_requirement
WHEN (SELECT state FROM curriculum WHERE id=OLD.curriculum_id)<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE'); END;
CREATE TRIGGER curriculum_membership_insert BEFORE INSERT ON curriculum_discipline
WHEN (SELECT state FROM curriculum WHERE id=NEW.curriculum_id)<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE'); END;
CREATE TRIGGER curriculum_membership_update BEFORE UPDATE ON curriculum_discipline
WHEN NEW.curriculum_id<>OLD.curriculum_id OR (SELECT state FROM curriculum WHERE id=OLD.curriculum_id)<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE'); END;
CREATE TRIGGER curriculum_membership_delete BEFORE DELETE ON curriculum_discipline
WHEN (SELECT state FROM curriculum WHERE id=OLD.curriculum_id)<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'CURRICULUM_REVISION_IMMUTABLE'); END;
CREATE TRIGGER student_program_insert BEFORE INSERT ON student_program
WHEN NEW.curriculum_id IS NOT NULL AND NOT EXISTS
  (SELECT 1 FROM curriculum c WHERE c.id=NEW.curriculum_id AND c.program_id=NEW.program_id AND c.state<>'DRAFT')
BEGIN SELECT RAISE(ABORT,'STUDENT_PROGRAM_CURRICULUM'); END;
CREATE TRIGGER student_program_update BEFORE UPDATE ON student_program
WHEN NEW.id<>OLD.id OR NEW.student_person_id<>OLD.student_person_id OR NEW.program_id<>OLD.program_id
  OR NEW.curriculum_id IS NOT OLD.curriculum_id OR NEW.started_term_id IS NOT OLD.started_term_id
BEGIN SELECT RAISE(ABORT,'KEEP_STUDENT_PROGRAM_HISTORY'); END;

CREATE TABLE graduation_session (
  id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id), term_id TEXT NOT NULL REFERENCES academic_term(id),
  code TEXT NOT NULL, ceremony_on TEXT, UNIQUE(unit_id,code)
) STRICT;
ALTER TABLE degree_case ADD COLUMN graduation_session_id TEXT REFERENCES graduation_session(id);
CREATE UNIQUE INDEX degree_case_student_session_uq ON degree_case(student_program_id,graduation_session_id)
WHERE graduation_session_id IS NOT NULL;
CREATE TRIGGER degree_case_scope BEFORE INSERT ON degree_case
WHEN NEW.version<>1 OR NEW.status<>'DOCUMENTS' OR NOT EXISTS (
  SELECT 1 FROM academic_request r JOIN student_program s ON s.id=NEW.student_program_id
  JOIN program p ON p.id=s.program_id JOIN graduation_session g ON g.id=NEW.graduation_session_id
  WHERE r.id=NEW.request_id AND r.kind='DEGREE' AND r.person_id=s.student_person_id
    AND r.unit_id=p.unit_id AND r.unit_id=g.unit_id AND r.term_id=g.term_id
    AND NOT EXISTS (SELECT 1 FROM degree_case c JOIN student_program other ON other.id=c.student_program_id
      WHERE c.graduation_session_id=g.id AND other.student_person_id=s.student_person_id))
BEGIN SELECT RAISE(ABORT,'DEGREE_CASE_SCOPE_OR_DUPLICATE'); END;
CREATE TRIGGER degree_case_update BEFORE UPDATE ON degree_case
WHEN NEW.id<>OLD.id OR NEW.request_id<>OLD.request_id OR NEW.student_program_id<>OLD.student_program_id
  OR NEW.graduation_session_id IS NOT OLD.graduation_session_id OR NEW.version<>OLD.version+1
  OR NOT ((OLD.status='DOCUMENTS' AND NEW.status='ACADEMIC_REVIEW')
    OR (OLD.status='ACADEMIC_REVIEW' AND NEW.status='GRADUATION')
    OR (OLD.status='GRADUATION' AND NEW.status='ISSUANCE')
    OR (OLD.status='ISSUANCE' AND NEW.status='CLOSED'))
BEGIN SELECT RAISE(ABORT,'DEGREE_STAGE_TRANSITION'); END;
CREATE TRIGGER graduation_session_scope_update BEFORE UPDATE ON graduation_session
WHEN NEW.id<>OLD.id OR NEW.unit_id<>OLD.unit_id OR NEW.term_id<>OLD.term_id OR NEW.code<>OLD.code
BEGIN SELECT RAISE(ABORT,'GRADUATION_SESSION_SCOPE'); END;

CREATE TRIGGER person_folder_owner_lock BEFORE UPDATE ON person_folder
WHEN NEW.id<>OLD.id OR NEW.person_id<>OLD.person_id OR NEW.provider<>OLD.provider OR NEW.external_ref<>OLD.external_ref
BEGIN SELECT RAISE(ABORT,'FOLDER_IDENTITY_IMMUTABLE'); END;
CREATE TRIGGER person_folder_no_delete BEFORE DELETE ON person_folder
BEGIN SELECT RAISE(ABORT,'FOLDER_ARCHIVE_ONLY'); END;
CREATE TRIGGER document_object_consistency BEFORE INSERT ON document_object
WHEN (NEW.folder_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM person_folder f
  WHERE f.id=NEW.folder_id AND f.person_id=NEW.owner_person_id AND f.provider=NEW.provider AND f.state='ACTIVE'))
  OR (NEW.supersedes_document_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM document_object d
    WHERE d.id=NEW.supersedes_document_id AND d.id<>NEW.id AND d.owner_person_id=NEW.owner_person_id
      AND d.category=NEW.category AND d.provider=NEW.provider))
BEGIN SELECT RAISE(ABORT,'DOCUMENT_IDENTITY_MISMATCH'); END;
CREATE TRIGGER document_object_lock BEFORE UPDATE ON document_object
WHEN NEW.id<>OLD.id OR NEW.owner_person_id<>OLD.owner_person_id OR NEW.provider<>OLD.provider
  OR NEW.external_ref<>OLD.external_ref OR NEW.category<>OLD.category
  OR NEW.supersedes_document_id IS NOT OLD.supersedes_document_id
  OR (NEW.folder_id IS NOT OLD.folder_id AND NEW.folder_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM person_folder f
    WHERE f.id=NEW.folder_id AND f.person_id=NEW.owner_person_id AND f.provider=NEW.provider AND f.state='ACTIVE'))
  OR (NEW.state='REMOVAL_APPROVED' AND EXISTS (SELECT 1 FROM document_relation r WHERE r.document_id=NEW.id))
BEGIN SELECT RAISE(ABORT,'DOCUMENT_IMMUTABLE_OR_LINKED'); END;
CREATE TRIGGER document_object_no_delete BEFORE DELETE ON document_object
BEGIN SELECT RAISE(ABORT,'DOCUMENT_RECONCILE_INSTEAD'); END;
CREATE TRIGGER document_relation_purpose BEFORE INSERT ON document_relation
WHEN NOT EXISTS (SELECT 1 FROM document_object d WHERE d.id=NEW.document_id AND d.state IN ('ACTIVE','SUPERSEDED') AND
  ((NEW.request_id IS NOT NULL AND NEW.purpose IN ('SUPPORT','RECEIPT') AND d.category=NEW.purpose)
   OR (NEW.degree_case_id IS NOT NULL AND NEW.purpose IN ('IDENTITY','TRANSCRIPT','DIPLOMA','MINUTES') AND d.category=NEW.purpose)))
BEGIN SELECT RAISE(ABORT,'DOCUMENT_PURPOSE_MISMATCH'); END;
CREATE TRIGGER document_relation_no_update BEFORE UPDATE ON document_relation
BEGIN SELECT RAISE(ABORT,'DOCUMENT_RELATION_IMMUTABLE'); END;
CREATE TRIGGER document_relation_no_delete BEFORE DELETE ON document_relation
BEGIN SELECT RAISE(ABORT,'DOCUMENT_RELATION_HISTORY'); END;
CREATE TABLE diploma_record (
  id TEXT PRIMARY KEY, degree_case_id TEXT NOT NULL REFERENCES degree_case(id),
  category TEXT NOT NULL CHECK(category IN ('DIPLOMA','MINUTES')), revision INTEGER NOT NULL CHECK(revision>=1),
  document_relation_id TEXT NOT NULL UNIQUE REFERENCES document_relation(id), issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(degree_case_id,category,revision)
) STRICT;
CREATE TRIGGER diploma_record_scope BEFORE INSERT ON diploma_record
WHEN NOT EXISTS (SELECT 1 FROM document_relation r JOIN degree_case c ON c.id=r.degree_case_id
  WHERE r.id=NEW.document_relation_id AND c.id=NEW.degree_case_id AND r.purpose=NEW.category AND c.status IN ('ISSUANCE','CLOSED'))
BEGIN SELECT RAISE(ABORT,'DIPLOMA_CASE_OR_STAGE'); END;
CREATE TRIGGER diploma_record_no_update BEFORE UPDATE ON diploma_record
BEGIN SELECT RAISE(ABORT,'DIPLOMA_VERSION_IMMUTABLE'); END;
CREATE TRIGGER diploma_record_no_delete BEFORE DELETE ON diploma_record
BEGIN SELECT RAISE(ABORT,'DIPLOMA_VERSION_IMMUTABLE'); END;

CREATE TRIGGER request_restricted_no_update BEFORE UPDATE ON request_restricted
BEGIN SELECT RAISE(ABORT,'RESTRICTED_VERSION_IMMUTABLE'); END;
CREATE TRIGGER request_restricted_version BEFORE INSERT ON request_restricted
WHEN NOT EXISTS (SELECT 1 FROM academic_request r WHERE r.id=NEW.request_id AND r.version=NEW.revision)
BEGIN SELECT RAISE(ABORT,'RESTRICTED_VERSION_SCOPE'); END;
CREATE TRIGGER degree_case_no_delete BEFORE DELETE ON degree_case
BEGIN SELECT RAISE(ABORT,'DEGREE_CASE_HISTORY'); END;
CREATE TRIGGER degree_stage_scope BEFORE UPDATE ON degree_stage
WHEN NEW.case_id<>OLD.case_id OR NEW.stage<>OLD.stage
BEGIN SELECT RAISE(ABORT,'DEGREE_STAGE_HISTORY'); END;

CREATE TABLE grade_room (
  id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id),
  code TEXT NOT NULL, name TEXT NOT NULL, UNIQUE(unit_id,code)
) STRICT;
ALTER TABLE grade_offer ADD COLUMN class_code TEXT;
CREATE TABLE grade_slot (
  id TEXT PRIMARY KEY, offer_id TEXT NOT NULL REFERENCES grade_offer(id), room_id TEXT REFERENCES grade_room(id),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7),
  start_minute INTEGER NOT NULL CHECK(start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK(end_minute>start_minute AND end_minute<=1440),
  UNIQUE(offer_id,weekday,start_minute,end_minute)
) STRICT;
CREATE TABLE grade_instructor (
  offer_id TEXT NOT NULL REFERENCES grade_offer(id), affiliation_id TEXT NOT NULL REFERENCES affiliation(id),
  PRIMARY KEY(offer_id,affiliation_id)
) STRICT;
CREATE TRIGGER grade_instructor_scope BEFORE INSERT ON grade_instructor
WHEN NOT EXISTS (SELECT 1 FROM affiliation f JOIN grade_offer o ON o.id=NEW.offer_id
  JOIN grade_submission s ON s.id=o.submission_id WHERE f.id=NEW.affiliation_id AND f.role='FACULTY'
    AND f.org_unit_id=s.department_id)
BEGIN SELECT RAISE(ABORT,'GRADE_INSTRUCTOR_SCOPE'); END;
CREATE TRIGGER grade_instructor_no_update BEFORE UPDATE ON grade_instructor
BEGIN SELECT RAISE(ABORT,'REPLACE_DRAFT_INSTRUCTOR'); END;
CREATE TRIGGER grade_submission_scope BEFORE INSERT ON grade_submission
WHEN NOT EXISTS (SELECT 1 FROM grade_cycle c JOIN org_unit u ON u.id=NEW.department_id
  WHERE c.id=NEW.cycle_id AND (u.parent_id=c.unit_id OR u.id=c.unit_id))
BEGIN SELECT RAISE(ABORT,'GRADE_DEPARTMENT_SCOPE'); END;
CREATE TRIGGER grade_submission_update BEFORE UPDATE ON grade_submission
WHEN NEW.id<>OLD.id OR NEW.cycle_id<>OLD.cycle_id OR NEW.department_id<>OLD.department_id OR NEW.version<>OLD.version+1
BEGIN SELECT RAISE(ABORT,'GRADE_SUBMISSION_SCOPE_OR_VERSION'); END;
CREATE TABLE grade_publication (
  id TEXT PRIMARY KEY, cycle_id TEXT NOT NULL REFERENCES grade_cycle(id),
  revision INTEGER NOT NULL CHECK(revision>=1), state TEXT NOT NULL CHECK(state IN ('BUILDING','PUBLISHED')),
  actor_account_id TEXT NOT NULL REFERENCES auth_account(id), grant_id TEXT NOT NULL REFERENCES auth_grant(id), published_at TEXT,
  UNIQUE(cycle_id,revision), CHECK((state='PUBLISHED')=(published_at IS NOT NULL))
) STRICT;
CREATE TABLE grade_published_slot (
  publication_id TEXT NOT NULL REFERENCES grade_publication(id), source_slot_id TEXT NOT NULL,
  discipline_code TEXT NOT NULL, discipline_title TEXT NOT NULL, class_code TEXT, room_label TEXT,
  department_code TEXT NOT NULL, weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7),
  start_minute INTEGER NOT NULL CHECK(start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK(end_minute>start_minute AND end_minute<=1440),
  PRIMARY KEY(publication_id,source_slot_id)
) STRICT;
CREATE TRIGGER grade_publication_create BEFORE INSERT ON grade_publication
WHEN NEW.state<>'BUILDING' OR NOT EXISTS (SELECT 1 FROM current_grant g JOIN grade_cycle c ON c.unit_id=g.unit_id
  WHERE c.id=NEW.cycle_id AND g.id=NEW.grant_id AND g.account_id=NEW.actor_account_id AND g.capability='grade.publish')
BEGIN SELECT RAISE(ABORT,'GRADE_PUBLICATION_AUTH'); END;
CREATE TRIGGER grade_publication_seal BEFORE UPDATE ON grade_publication
WHEN OLD.state<>'BUILDING' OR NEW.state<>'PUBLISHED' OR NEW.id<>OLD.id OR NEW.cycle_id<>OLD.cycle_id OR NEW.revision<>OLD.revision
  OR NEW.actor_account_id<>OLD.actor_account_id OR NEW.grant_id<>OLD.grant_id
  OR NOT EXISTS (SELECT 1 FROM grade_published_slot s WHERE s.publication_id=OLD.id)
  OR NOT EXISTS (SELECT 1 FROM current_grant g JOIN grade_cycle c ON c.unit_id=g.unit_id
    WHERE c.id=OLD.cycle_id AND g.id=OLD.grant_id AND g.account_id=OLD.actor_account_id AND g.capability='grade.publish')
BEGIN SELECT RAISE(ABORT,'GRADE_PUBLICATION_SEAL'); END;
CREATE TRIGGER grade_publication_audit AFTER UPDATE ON grade_publication BEGIN
  INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,after_json)
  VALUES('grade_publication',NEW.id,'PUBLISHED',NEW.actor_account_id,NEW.grant_id,NEW.id,
    json_object('revision',NEW.revision,'cycle',NEW.cycle_id));
END;
CREATE TRIGGER grade_publication_no_delete BEFORE DELETE ON grade_publication
BEGIN SELECT RAISE(ABORT,'GRADE_PUBLICATION_HISTORY'); END;
CREATE TRIGGER grade_slot_snapshot_insert BEFORE INSERT ON grade_published_slot
WHEN NOT EXISTS (SELECT 1 FROM grade_publication p JOIN grade_submission s ON s.cycle_id=p.cycle_id
  JOIN grade_offer o ON o.submission_id=s.id JOIN grade_slot l ON l.offer_id=o.id
  WHERE p.id=NEW.publication_id AND l.id=NEW.source_slot_id
    AND p.state='BUILDING' AND s.state='RATIFIED' AND o.is_offered=1 AND o.kind<>'PRACTICE')
BEGIN SELECT RAISE(ABORT,'GRADE_SNAPSHOT_SOURCE'); END;
CREATE TRIGGER grade_slot_snapshot_no_update BEFORE UPDATE ON grade_published_slot
BEGIN SELECT RAISE(ABORT,'GRADE_PUBLICATION_HISTORY'); END;
CREATE TRIGGER grade_slot_snapshot_no_delete BEFORE DELETE ON grade_published_slot
BEGIN SELECT RAISE(ABORT,'GRADE_PUBLICATION_HISTORY'); END;
CREATE VIEW published_grade AS
SELECT p.cycle_id,p.revision,s.* FROM grade_publication p JOIN grade_published_slot s ON s.publication_id=p.id
WHERE p.state='PUBLISHED' AND p.revision=(SELECT max(v.revision) FROM grade_publication v
  WHERE v.cycle_id=p.cycle_id AND v.state='PUBLISHED');

ALTER TABLE integration_job ADD COLUMN reconciliation_required INTEGER NOT NULL DEFAULT 0 CHECK(reconciliation_required IN (0,1));
CREATE TRIGGER integration_job_lease_shape BEFORE UPDATE ON integration_job
WHEN (NEW.state='LEASED' AND (NEW.lease_token IS NULL OR julianday(NEW.lease_until) IS NULL))
  OR (NEW.state<>'LEASED' AND (NEW.lease_token IS NOT NULL OR NEW.lease_until IS NOT NULL))
  OR (NEW.reconciliation_required=1 AND NEW.state<>'RETRY')
BEGIN SELECT RAISE(ABORT,'JOB_LEASE_SHAPE'); END;
CREATE TRIGGER integration_job_lease_insert BEFORE INSERT ON integration_job
WHEN NEW.state<>'PENDING' OR NEW.attempt_count<>0 OR NEW.lease_token IS NOT NULL
  OR NEW.lease_until IS NOT NULL OR NEW.reconciliation_required<>0
BEGIN SELECT RAISE(ABORT,'JOB_LEASE_SHAPE'); END;
CREATE UNIQUE INDEX integration_live_lease_uq ON integration_job(lease_token) WHERE lease_token IS NOT NULL;
CREATE TRIGGER integration_job_identity BEFORE UPDATE ON integration_job
WHEN NEW.id<>OLD.id OR NEW.kind<>OLD.kind OR NEW.document_id IS NOT OLD.document_id
  OR NEW.request_id IS NOT OLD.request_id OR NEW.case_id IS NOT OLD.case_id
  OR NEW.external_idempotency_key<>OLD.external_idempotency_key OR NEW.created_at<>OLD.created_at OR NEW.attempt_count<OLD.attempt_count
BEGIN SELECT RAISE(ABORT,'JOB_SCOPE_IMMUTABLE'); END;
