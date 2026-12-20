-- Prova de extensão: módulo INEXISTENTE no GRADIP: reserva fictícia de salas de estudo.
-- Não mexe nas tabelas centrais; FKs e autorização reutilizam os IDs centrais.
CREATE TABLE study_space (
 id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES org_unit(id),
 label TEXT NOT NULL, seats INTEGER NOT NULL CHECK(seats>0),
 UNIQUE(unit_id,label)
) STRICT;
CREATE TABLE study_reservation (
 id TEXT PRIMARY KEY, space_id TEXT NOT NULL REFERENCES study_space(id),
 requester_person_id TEXT NOT NULL REFERENCES person(id),
 starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('BOOKED','CANCELLED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 actor_account_id TEXT NOT NULL REFERENCES auth_account(id),
 grant_id TEXT NOT NULL REFERENCES auth_grant(id),
 correlation_id TEXT NOT NULL,
 CHECK(ends_at>starts_at)
) STRICT;
CREATE INDEX study_reservation_space_time ON study_reservation(space_id,starts_at,ends_at);
CREATE TABLE study_reservation_event (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 reservation_id TEXT NOT NULL REFERENCES study_reservation(id),
 old_state TEXT, new_state TEXT NOT NULL, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TRIGGER study_permission_insert BEFORE INSERT ON study_reservation BEGIN
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM auth_grant g JOIN auth_account a ON a.id=g.account_id
 JOIN study_space s ON s.id=NEW.space_id
 WHERE g.id=NEW.grant_id AND g.account_id=NEW.actor_account_id
 AND g.unit_id=s.unit_id AND g.revoked_at IS NULL AND a.disabled_at IS NULL
 AND (g.expires_at IS NULL OR g.expires_at>CURRENT_TIMESTAMP)
 AND (g.capability='study.reserve' AND a.person_id=NEW.requester_person_id)
 ) THEN RAISE(ABORT,'STUDY_ACCESS_DENIED') END;
 SELECT CASE WHEN EXISTS(
 SELECT 1 FROM study_reservation x WHERE x.space_id=NEW.space_id AND x.state='BOOKED'
 AND x.starts_at<NEW.ends_at AND x.ends_at>NEW.starts_at
 ) THEN RAISE(ABORT,'STUDY_OVERLAP') END;
END;
CREATE TRIGGER study_insert_audit AFTER INSERT ON study_reservation BEGIN
 INSERT INTO study_reservation_event(reservation_id,old_state,new_state)
 VALUES(NEW.id,NULL,NEW.state);
 INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,after_json)
 VALUES('study_reservation',NEW.id,'INSERT',NEW.actor_account_id,NEW.grant_id,NEW.correlation_id,
 json_object('space_id',NEW.space_id,'state',NEW.state));
END;
