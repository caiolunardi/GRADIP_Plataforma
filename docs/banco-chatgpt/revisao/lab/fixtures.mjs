import { sql } from "./service.mjs";

export const baseFixtures=[
  "INSERT INTO org_unit(id,code,name,parent_id) VALUES ('ip','IP','Unidade fictícia',NULL),('other','EXT','Outra unidade',NULL),('dep','DEP','Departamento','ip')",
  "INSERT INTO person(id,display_name) VALUES ('p1','Pessoa A'),('p2','Pessoa B'),('p3','Servidor A'),('p4','Servidor Externo'),('p5','Sem Vínculo'),('p6','Leitura Restrita'),('p7','Conta Desabilitada'),('p8','Vínculo Vencido'),('p9','Docente Fictício')",
  "INSERT INTO auth_account(id,issuer,subject,person_id) VALUES ('alice','fixture','a','p1'),('bob','fixture','b','p2'),('staff','fixture','c','p3'),('outside','fixture','d','p4'),('unlinked','fixture','e','p5'),('reviewer','fixture','f','p6'),('disabled','fixture','g','p7'),('expired','fixture','h','p8'),('pending','fixture','i',NULL)",
  "UPDATE auth_account SET disabled_at='2025-01-01 00:00:00' WHERE id='disabled'",
  "INSERT INTO affiliation(id,person_id,org_unit_id,role,starts_on,ends_on) VALUES ('f1','p1','ip','STUDENT','2000-01-01',NULL),('f2','p2','ip','STUDENT','2000-01-01',NULL),('f3','p3','ip','STAFF','2000-01-01',NULL),('f4','p4','other','STAFF','2000-01-01',NULL),('f6','p6','ip','STAFF','2000-01-01',NULL),('f7','p7','ip','STAFF','2000-01-01',NULL),('f8','p8','ip','STAFF','2000-01-01','2000-06-01'),('f9','p9','dep','FACULTY','2000-01-01',NULL)",
  "INSERT INTO auth_grant(id,account_id,unit_id,capability,issued_at,expires_at) VALUES ('submit-alice','alice','ip','request.submit','2000-01-01',NULL),('submit-bob','bob','ip','request.submit','2000-01-01',NULL),('manage','staff','ip','request.manage','2000-01-01',NULL),('manage-revoked','staff','ip','request.manage','2000-01-01',NULL),('manage-expired','staff','ip','request.manage','2000-01-01','2001-01-01'),('manage-future','staff','ip','request.manage','2198-01-01',NULL),('manage-other','outside','other','request.manage','2000-01-01',NULL),('restricted','reviewer','ip','request.read_restricted','2000-01-01',NULL),('unlinked-grant','unlinked','ip','request.manage','2000-01-01',NULL),('disabled-grant','disabled','ip','request.manage','2000-01-01',NULL),('expired-affiliation','expired','ip','request.manage','2000-01-01',NULL),('degree','staff','ip','degree.manage','2000-01-01',NULL),('grade','staff','ip','grade.publish','2000-01-01',NULL),('executor','staff','ip','job.execute','2000-01-01',NULL),('study','alice','ip','study.reserve','2000-01-01',NULL)",
  "INSERT INTO academic_term(id,year,semester) VALUES ('t1',2025,1),('t2',2025,2)",
  "INSERT INTO program(id,code,name,unit_id) VALUES ('prog','P','Programa','ip'),('hab','HB','Habilitação A','ip'),('hab2','HC','Habilitação B','ip'),('foreign','EXT','Outro programa','other')",
  "INSERT INTO discipline(id,code,title,classroom_credits) VALUES ('d1','FX0001','Disciplina A',4),('d2','FX0002','Disciplina B',2),('d3','FX0003','Disciplina C',3)",
  "INSERT INTO person_email(id,person_id,email,kind,valid_from) VALUES ('mail1','p1','person-a@example.invalid','CONTACT','2000-01-01')",
  "INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,public_note,admin_note,last_actor_account_id,last_grant_id,last_correlation_id) VALUES ('historical','ip','p2','TOTAL_LEAVE','FX-HIST','Texto fictício legado','Nota fictícia da equipe','bob','submit-bob','hist')"
].map(statement=>sql(statement));

export const domainFixtures=[
  "INSERT INTO request_window(id,unit_id,term_id,request_type,opens_at,closes_at,status) VALUES ('wh','ip','t1','HABILITATION','2000-01-01','2199-01-01','ACTIVE'),('we','ip','t1','EXCLUSION','2000-01-01','2199-01-01','ACTIVE'),('wp','ip','t1','PARTIAL_LEAVE','2000-01-01','2199-01-01','ACTIVE'),('wd1','ip','t1','DEGREE','2000-01-01','2199-01-01','ACTIVE'),('wd2','ip','t2','DEGREE','2000-01-01','2199-01-01','ACTIVE'),('wn','ip',NULL,'HABILITATION','2001-01-01','2199-01-01','ACTIVE'),('wc','ip','t2','EXCLUSION','2001-01-01','2001-05-01','ACTIVE')",
  "INSERT INTO curriculum(id,program_id,code,revision,state) VALUES ('cur1','prog','CV',1,'DRAFT'),('cur2','prog','CV',2,'DRAFT'),('other-cur','foreign','OT',1,'DRAFT')",
  "INSERT INTO curriculum_discipline VALUES ('cur1','d1','GROUP',1),('cur1','d2','GROUP',1),('cur2','d2','GROUP',1),('other-cur','d3','GROUP',1)",
  "INSERT INTO curriculum_requirement(id,curriculum_id,code,kind,operator,target,status) VALUES ('one','cur1','CHOOSE','ONE_OF',NULL,NULL,'ACTIVE'),('credit','cur2','MIN','MIN_CREDITS','GTE',2,'ACTIVE')",
  "INSERT INTO curriculum_rule_option VALUES ('cur1','one','d1','GROUP'),('cur1','one','d2','GROUP')",
  "UPDATE curriculum SET state='ACTIVE' WHERE id='cur1'",
  "INSERT INTO student_program(id,student_person_id,program_id,curriculum_id,started_term_id,status) VALUES ('e1','p1','prog','cur1','t1','OPEN'),('e2','p2','prog','cur1','t1','OPEN')",
  "INSERT INTO graduation_session(id,unit_id,term_id,code) VALUES ('event1','ip','t1','FX-G1'),('event2','ip','t2','FX-G2')",
  "INSERT INTO person_folder(id,person_id,provider,external_ref,state) VALUES ('folder','p1','GOOGLE_DRIVE','fictitious-folder-1','ACTIVE'),('folder2','p2','GOOGLE_DRIVE','fictitious-folder-2','ACTIVE')",
  "INSERT INTO document_object(id,owner_person_id,folder_id,provider,external_ref,category,state) VALUES ('file-id','p1','folder','GOOGLE_DRIVE','fictitious-identity','IDENTITY','ACTIVE'),('file-support','p1','folder','GOOGLE_DRIVE','fictitious-support','SUPPORT','ACTIVE'),('file-diploma','p1','folder','GOOGLE_DRIVE','fictitious-diploma','DIPLOMA','ACTIVE'),('file-hist','p1','folder','GOOGLE_DRIVE','fictitious-transcript','TRANSCRIPT','ACTIVE')",
  "INSERT INTO grade_cycle(id,term_id,unit_id,state) VALUES ('cycle','t1','ip','REVIEW')",
  "INSERT INTO grade_submission(id,cycle_id,department_id,state) VALUES ('sub','cycle','dep','RATIFIED')",
  "INSERT INTO grade_offer(id,submission_id,discipline_id,kind,class_code) VALUES ('offer','sub','d1','THEORY','01'),('practice','sub','d1','PRACTICE','P1')",
  "INSERT INTO grade_room(id,unit_id,code,name) VALUES ('room','ip','A','Sala Fictícia'),('other-room','other','B','Outra Unidade')",
  "INSERT INTO grade_slot VALUES ('slot1','offer','room',2,600,660),('slot2','offer','room',4,660,720),('practice-slot','practice','room',3,600,660)",
  "INSERT INTO grade_instructor VALUES ('offer','f9')"
].map(statement=>sql(statement));

const overridesByKind={
  EXCLUSION:{items:[{discipline:"d1",code:"FX0001",classCode:"01"},{code:"FX9999",label:"Disciplina fora do catálogo",classCode:"02"}]},
  PARTIAL_LEAVE:{items:[{discipline:"d1",code:"FX0001"},{discipline:"d2",code:"FX0002"}],credits:14,belowTwelve:false,concludesCourse:false},
  HABILITATION:{programs:["hab","hab2"],priorTotalLeave:false},
  DEGREE:{enrollment:"e1",session:"event1"}
};
export function submission(kind,overrides={}) {
  const id=overrides.id??kind.toLowerCase();
  const windows={EXCLUSION:"we",PARTIAL_LEAVE:"wp",HABILITATION:"wh",DEGREE:"wd1"};
  return {id,key:"key:"+id,protocol:"FX:"+id,unit:"ip",person:"p1",grant:"submit-alice",kind,
    term:"t1",window:windows[kind]??null,acknowledged:true,entranceYear:2022,reason:"Justificativa sintética",
    ...overridesByKind[kind],...overrides};
}
