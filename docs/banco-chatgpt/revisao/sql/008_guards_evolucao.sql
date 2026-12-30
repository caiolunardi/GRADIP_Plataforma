-- 008: segunda evolução de schema após reconstrução; mantém análises acadêmicas versionadas.
CREATE TRIGGER grade_room_scope_lock BEFORE UPDATE OF unit_id ON grade_room WHEN NEW.unit_id<>OLD.unit_id
BEGIN SELECT RAISE(ABORT,'GRADE_ROOM_SCOPE'); END;
CREATE TRIGGER grade_slot_room_insert BEFORE INSERT ON grade_slot
WHEN NEW.room_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM grade_room r JOIN grade_offer o ON o.id=NEW.offer_id
  JOIN grade_submission s ON s.id=o.submission_id JOIN grade_cycle c ON c.id=s.cycle_id
  WHERE r.id=NEW.room_id AND r.unit_id=c.unit_id)
BEGIN SELECT RAISE(ABORT,'GRADE_ROOM_SCOPE'); END;
CREATE TRIGGER grade_slot_room_update BEFORE UPDATE ON grade_slot
WHEN NEW.id<>OLD.id OR NEW.offer_id<>OLD.offer_id OR (NEW.room_id IS NOT NULL AND NOT EXISTS
  (SELECT 1 FROM grade_room r JOIN grade_offer o ON o.id=NEW.offer_id
   JOIN grade_submission s ON s.id=o.submission_id JOIN grade_cycle c ON c.id=s.cycle_id
   WHERE r.id=NEW.room_id AND r.unit_id=c.unit_id))
BEGIN SELECT RAISE(ABORT,'GRADE_ROOM_SCOPE'); END;
CREATE TRIGGER grade_offer_scope_update BEFORE UPDATE ON grade_offer
WHEN NEW.id<>OLD.id OR NEW.submission_id<>OLD.submission_id OR NEW.discipline_id<>OLD.discipline_id
BEGIN SELECT RAISE(ABORT,'GRADE_OFFER_SCOPE'); END;
CREATE TRIGGER grade_cycle_scope_lock BEFORE UPDATE ON grade_cycle
WHEN NEW.id<>OLD.id OR NEW.unit_id<>OLD.unit_id OR NEW.term_id<>OLD.term_id
BEGIN SELECT RAISE(ABORT,'GRADE_CYCLE_SCOPE'); END;
CREATE TABLE degree_analysis (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES degree_case(id),
  curriculum_id TEXT NOT NULL REFERENCES curriculum(id),
  transcript_relation_id TEXT NOT NULL REFERENCES document_relation(id),
  revision INTEGER NOT NULL CHECK(revision>0),
  algorithm_version TEXT NOT NULL CHECK(length(algorithm_version)>0),
  result TEXT NOT NULL CHECK(result IN ('REVIEW_REQUIRED','SATISFIED','PENDING')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(case_id,revision)
) STRICT;
CREATE TRIGGER degree_analysis_scope BEFORE INSERT ON degree_analysis
WHEN NOT EXISTS (SELECT 1 FROM degree_case c JOIN student_program s ON s.id=c.student_program_id
  JOIN document_relation r ON r.degree_case_id=c.id WHERE c.id=NEW.case_id
    AND s.curriculum_id=NEW.curriculum_id AND r.id=NEW.transcript_relation_id AND r.purpose='TRANSCRIPT')
BEGIN SELECT RAISE(ABORT,'DEGREE_ANALYSIS_SCOPE'); END;
CREATE TRIGGER degree_analysis_no_update BEFORE UPDATE ON degree_analysis
BEGIN SELECT RAISE(ABORT,'DEGREE_ANALYSIS_HISTORY'); END;
CREATE TRIGGER degree_analysis_no_delete BEFORE DELETE ON degree_analysis
BEGIN SELECT RAISE(ABORT,'DEGREE_ANALYSIS_HISTORY'); END;
