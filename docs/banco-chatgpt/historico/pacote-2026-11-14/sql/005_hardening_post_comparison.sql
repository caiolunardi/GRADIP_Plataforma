-- Patch experimental PÓS-CONFRONTO: NÃO substitui a baseline congelada.
-- Prova de invariantes cruzadas previamente identificadas em F_LOGICO.md.
-- Exige SQLite em base vazia/sintética ou preflight de registros existentes.
CREATE UNIQUE INDEX document_relation_request_uq ON document_relation(document_id,request_id,purpose)
 WHERE request_id IS NOT NULL;
CREATE UNIQUE INDEX document_relation_degree_uq ON document_relation(document_id,degree_case_id,purpose)
 WHERE degree_case_id IS NOT NULL;
CREATE TRIGGER request_window_consistency_insert BEFORE INSERT ON academic_request
 WHEN NEW.window_id IS NOT NULL BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM request_window w WHERE w.id=NEW.window_id AND w.unit_id=NEW.unit_id
  AND w.request_type=NEW.kind AND w.term_id IS NEW.term_id AND w.status='ACTIVE'
  AND w.opens_at<=CURRENT_TIMESTAMP AND w.closes_at>CURRENT_TIMESTAMP
 ) THEN RAISE(ABORT,'WINDOW_INVALID_FOR_REQUEST') END;
END;
CREATE TRIGGER request_window_consistency_update BEFORE UPDATE OF window_id,term_id,kind,unit_id ON academic_request
 WHEN NEW.window_id IS NOT NULL BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM request_window w WHERE w.id=NEW.window_id AND w.unit_id=NEW.unit_id
  AND w.request_type=NEW.kind AND w.term_id IS NEW.term_id AND w.status='ACTIVE'
  AND w.opens_at<=CURRENT_TIMESTAMP AND w.closes_at>CURRENT_TIMESTAMP
 ) THEN RAISE(ABORT,'WINDOW_INVALID_FOR_REQUEST') END;
END;
CREATE TRIGGER habilitation_kind_guard BEFORE INSERT ON habilitation_request BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM academic_request r WHERE r.id=NEW.request_id AND r.kind='HABILITATION')
 THEN RAISE(ABORT,'HABILITATION_KIND_MISMATCH') END;
END;
CREATE TRIGGER degree_case_kind_owner_guard BEFORE INSERT ON degree_case BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM academic_request r JOIN student_program sp ON sp.id=NEW.student_program_id
  WHERE r.id=NEW.request_id AND r.kind='DEGREE' AND r.person_id=sp.student_person_id
 ) THEN RAISE(ABORT,'DEGREE_OWNER_OR_KIND_MISMATCH') END;
END;
CREATE TRIGGER document_folder_owner_insert BEFORE INSERT ON document_object WHEN NEW.folder_id IS NOT NULL BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM person_folder pf WHERE pf.id=NEW.folder_id AND pf.person_id=NEW.owner_person_id)
 THEN RAISE(ABORT,'DOCUMENT_FOLDER_OWNER_MISMATCH') END;
END;
CREATE TRIGGER document_folder_owner_update BEFORE UPDATE OF folder_id,owner_person_id ON document_object WHEN NEW.folder_id IS NOT NULL BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM person_folder pf WHERE pf.id=NEW.folder_id AND pf.person_id=NEW.owner_person_id)
 THEN RAISE(ABORT,'DOCUMENT_FOLDER_OWNER_MISMATCH') END;
END;
CREATE TRIGGER document_relation_owner_insert BEFORE INSERT ON document_relation BEGIN
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM document_object d
 WHERE d.id=NEW.document_id AND (
  (NEW.request_id IS NOT NULL AND EXISTS (
   SELECT 1 FROM academic_request r WHERE r.id=NEW.request_id AND r.person_id=d.owner_person_id))
  OR (NEW.degree_case_id IS NOT NULL AND EXISTS (
   SELECT 1 FROM degree_case c JOIN academic_request r ON r.id=c.request_id
   WHERE c.id=NEW.degree_case_id AND r.person_id=d.owner_person_id))
 ) ) THEN RAISE(ABORT,'DOCUMENT_RELATION_OWNER_MISMATCH') END;
END;
CREATE TRIGGER request_history_no_update BEFORE UPDATE ON request_history BEGIN
 SELECT RAISE(ABORT,'HISTORY_APPEND_ONLY'); END;
CREATE TRIGGER request_history_no_delete BEFORE DELETE ON request_history BEGIN
 SELECT RAISE(ABORT,'HISTORY_APPEND_ONLY'); END;
