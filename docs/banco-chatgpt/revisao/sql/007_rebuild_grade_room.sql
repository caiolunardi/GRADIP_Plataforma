-- 007: rebuild de pai reapontando dependências em um lote. FKs ligadas.
CREATE TABLE grade_room_next (
  id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id),
  code TEXT NOT NULL, name TEXT NOT NULL, capacity INTEGER CHECK(capacity>=0),
  UNIQUE(unit_id,code)
) STRICT;
INSERT INTO grade_room_next(id,unit_id,code,name) SELECT id,unit_id,code,name FROM grade_room;

CREATE TABLE grade_slot_next (
  id TEXT PRIMARY KEY, offer_id TEXT NOT NULL REFERENCES grade_offer(id), room_id TEXT REFERENCES grade_room_next(id),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7),
  start_minute INTEGER NOT NULL CHECK(start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK(end_minute>start_minute AND end_minute<=1440),
  UNIQUE(offer_id,weekday,start_minute,end_minute)
) STRICT;
INSERT INTO grade_slot_next(id,offer_id,room_id,weekday,start_minute,end_minute)
SELECT id,offer_id,room_id,weekday,start_minute,end_minute FROM grade_slot;

DROP TRIGGER grade_slot_snapshot_insert;
DROP TABLE grade_slot;
DROP TABLE grade_room;
ALTER TABLE grade_room_next RENAME TO grade_room;
ALTER TABLE grade_slot_next RENAME TO grade_slot;
CREATE INDEX grade_slot_room_idx ON grade_slot(room_id);
CREATE TRIGGER grade_slot_snapshot_insert BEFORE INSERT ON grade_published_slot
WHEN NOT EXISTS (SELECT 1 FROM grade_publication p JOIN grade_submission s ON s.cycle_id=p.cycle_id
  JOIN grade_offer o ON o.submission_id=s.id JOIN grade_slot l ON l.offer_id=o.id
  JOIN discipline d ON d.id=o.discipline_id JOIN org_unit u ON u.id=s.department_id
  LEFT JOIN grade_room r ON r.id=l.room_id
  WHERE p.id=NEW.publication_id AND l.id=NEW.source_slot_id AND p.state='BUILDING'
    AND s.state='RATIFIED' AND o.is_offered=1 AND o.kind<>'PRACTICE'
    AND d.code=NEW.discipline_code AND d.title=NEW.discipline_title AND o.class_code IS NEW.class_code
    AND r.name IS NEW.room_label AND u.code=NEW.department_code AND l.weekday=NEW.weekday
    AND l.start_minute=NEW.start_minute AND l.end_minute=NEW.end_minute)
BEGIN SELECT RAISE(ABORT,'GRADE_SNAPSHOT_SOURCE'); END;
