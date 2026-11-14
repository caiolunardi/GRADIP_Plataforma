import { sql,submitRequest,transitionRequest,requestDetail,decideExclusionItem,advanceDegree,publishGrade,claimJob,finishJob } from "./service.mjs";
import { baseFixtures,domainFixtures,submission } from "./fixtures.mjs";
import { reconcileFixture,stageExclusionFixture } from "./migration.mjs";
import { testKey } from "./routes.mjs";

function equal(actual,expected) {
  if (JSON.stringify(actual)!==JSON.stringify(expected)) throw new Error("Expected "+JSON.stringify(expected)+", received "+JSON.stringify(actual));
}
async function rejects(action,pattern) {
  try { await action(); }
  catch (error) {
    if (!pattern.test(String(error.message))) throw new Error("Unexpected error: "+error.message);
    return;
  }
  throw new Error("Expected rejection matching "+pattern);
}
async function migrate(db,migration) {
  let existing;
  try { existing=await db.first(sql("SELECT sha256 FROM schema_migrations WHERE version=?",migration.id)); }
  catch (error) {
    if (migration.id!=="001" || !String(error.message).includes("no such table")) throw error;
  }
  if (existing) {
    if (existing.sha256!==migration.sha256) throw new Error("MIGRATION_CHECKSUM");
    return false;
  }
  const entries=migration.statements.map(statement=>sql(statement));
  entries.push(sql("INSERT INTO schema_migrations(version,sha256) VALUES(?,?)",migration.id,migration.sha256));
  await db.batch(entries);
  return true;
}
const ids=["001","002","004","005","006","007","008"];
const lookup=(plan,id)=>{
  const migration=plan.find(x=>x.id===id);
  if (!migration) throw new Error("Missing migration "+id);
  return migration;
};
const queryRows=async(db,statement,...params)=>(await db.batch([sql(statement,...params)]))[0].rows;

export async function verifyFresh(db,plan) {
  for (const id of ids) await migrate(db,lookup(plan,id));
  equal((await db.first(sql("SELECT count(*) AS n FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'"))).n,48);
  equal((await db.first(sql("SELECT count(*) AS n FROM schema_migrations"))).n,7);
  equal((await db.first(sql("PRAGMA foreign_keys"))).foreign_keys,1);
  equal(await queryRows(db,"PRAGMA foreign_key_check"),[]);
  console.log(JSON.stringify({id:"M00",requirement:"EV-01",input:"empty database",expected:"48 declared application tables and 7 ledger entries",actual:"PASS"}));
}

export async function verifyArchitecture(db,plan,migrationFixture,{fetch,d1=false}={}) {
  const tests=[], metrics={};
  const one=(statement,...params)=>db.first(sql(statement,...params));
  const run=(statement,...params)=>db.batch([sql(statement,...params)]);
  const rows=(statement,...params)=>queryRows(db,statement,...params);
  const count=async(statement,...params)=>(await one(statement,...params)).n;
  async function test(id,req,scenario,fn) {
    try { await fn(); tests.push({id,req,scenario,actual:"PASS"}); }
    catch (error) {tests.push({id,req,scenario,actual:"FAIL",error:String(error.stack??error)});}
  }
  function measure(key,meta) {
    if (!meta.length||meta.some(x=>x==null)) return;
    metrics[key]={statements:meta.length,rows_read:meta.reduce((n,m)=>n+(m.rows_read??0),0),
      rows_written:meta.reduce((n,m)=>n+(m.rows_written??0),0),size_after:meta.at(-1).size_after,
      per_statement:meta.map(m=>({rows_read:m.rows_read,rows_written:m.rows_written,changes:m.changes}))};
  }
  const submit=(kind,params)=>submitRequest(db,"alice",submission(kind,params),testKey);
  const transition=(id,overrides={})=>transitionRequest(db,"staff",{
    id,unit:"ip",grant:"manage",key:"change:"+id,version:1,next:"COMPLETED",...overrides
  },testKey);
  await test("M01","EV-01","001 no vazio, PK, FK, CHECK e STRICT",async()=>{
    await migrate(db,lookup(plan,"001"));
    equal(await count("SELECT count(*) n FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'"),36);
    equal((await one("PRAGMA foreign_keys")).foreign_keys,1);
    await db.batch(baseFixtures);
    await rejects(()=>run("INSERT INTO org_unit(id,code,name) VALUES('ip','DUP','X')"),/UNIQUE/);
    await rejects(()=>run("INSERT INTO person_identifier(id,person_id,kind,value) VALUES('bad','missing','USP_NUMBER','fiction')"),/FOREIGN KEY/);
    await rejects(()=>run("INSERT INTO academic_term(id,year,semester) VALUES('bad',2025,3)"),/CHECK/);
    await rejects(()=>run("UPDATE discipline SET classroom_credits='not-a-number' WHERE id='d1'"),/datatype|INTEGER/i);
  });
  await test("M02","EV-01","001 populada → 002, 004, 005, 006; e-mail, regras e notas preservados",async()=>{
    for(const id of ["002","004","005"]) await migrate(db,lookup(plan,id));
    await run("INSERT INTO request_item(id,request_id,position,raw_discipline_code,label) VALUES('unmapped','historical',1,'FX9997','Item sintético sem subtipo')");
    await rejects(()=>migrate(db,lookup(plan,"006")),/RECONCILE_005_BEFORE_006/);
    equal(await count("SELECT count(*) n FROM schema_migrations WHERE version='006'"),0);
    equal(await count("SELECT count(*) n FROM sqlite_schema WHERE name='command_guard'"),0);
    equal(await count("SELECT count(*) n FROM request_item WHERE id='unmapped'"),1);
    await run("DELETE FROM request_item WHERE id='unmapped'");
    await migrate(db,lookup(plan,"006"));
    equal(await one("SELECT person_id,is_primary FROM person_email WHERE id='mail1'"),{person_id:"p1",is_primary:0});
    equal((await one("SELECT display_label FROM academic_term WHERE id='t1'")).display_label,"2025/1");
    equal(await one("SELECT version,public_note,admin_note FROM academic_request WHERE id='historical'"),{version:1,public_note:null,admin_note:null});
    equal(await count("SELECT count(*) n FROM request_restricted WHERE request_id='historical'"),2);
    await db.batch(domainFixtures);
  });
  await test("M03","EV-02","Pai referenciado, falha de rebuild tardia e rollback inclusive DDL",async()=>{
    await rejects(()=>db.batch([sql("UPDATE grade_room SET name='intermediário' WHERE id='room'"),sql("DROP TABLE grade_room")]),/FOREIGN KEY/);
    equal((await one("SELECT name FROM grade_room WHERE id='room'")).name,"Sala Fictícia");
    const next=lookup(plan,"007");
    await rejects(()=>migrate(db,{...next,statements:[...next.statements,
      "INSERT INTO grade_slot VALUES('bad','offer','orphan',1,1,2)"]}),/FOREIGN KEY/);
    equal(await count("SELECT count(*) n FROM sqlite_schema WHERE name IN ('grade_room_next','grade_slot_next','grade_slot_room_idx')"),0);
    equal(await count("SELECT count(*) n FROM schema_migrations WHERE version='007'"),0);
    equal(await count("SELECT count(*) n FROM grade_slot WHERE room_id='room'"),3);
  });
  await test("M04","EV-02","Retry 007, 008, conferência dos dados, gatilhos, índice e ledger",async()=>{
    await migrate(db,lookup(plan,"007"));
    await migrate(db,lookup(plan,"008"));
    equal(await rows("SELECT s.id,s.offer_id,s.room_id,s.weekday,s.start_minute,s.end_minute FROM grade_slot s JOIN grade_room r ON r.id=s.room_id WHERE r.id='room' ORDER BY s.id"),[
      {id:"practice-slot",offer_id:"practice",room_id:"room",weekday:3,start_minute:600,end_minute:660},
      {id:"slot1",offer_id:"offer",room_id:"room",weekday:2,start_minute:600,end_minute:660},
      {id:"slot2",offer_id:"offer",room_id:"room",weekday:4,start_minute:660,end_minute:720}
    ]);
    equal((await one("SELECT capacity FROM grade_room WHERE id='room'")).capacity,null);
    equal(await count("SELECT count(*) n FROM sqlite_schema WHERE name IN ('grade_slot_room_idx','grade_slot_snapshot_insert','grade_slot_room_update','degree_analysis')"),4);
    equal((await rows("PRAGMA foreign_key_list('grade_slot')")).some(fk=>fk.table==="grade_room"&&fk.from==="room_id"&&fk.to==="id"),true);
    equal(await rows("PRAGMA foreign_key_check"),[]);
    const physicalCheck=d1 ? "PRAGMA quick_check" : "PRAGMA integrity_check";
    equal((await rows(physicalCheck)).map(x=>Object.values(x)[0]),["ok"]);
    equal(await migrate(db,lookup(plan,"007")),false);
    await rejects(()=>migrate(db,{...lookup(plan,"007"),sha256:"changed"}),/MIGRATION_CHECKSUM/);
  });
  await test("I01","EX-01/EX-03","Pedido de exclusão com itens, recibo e trilha transacional",async()=>{
    const got=await submit("EXCLUSION");
    equal(got.replay,false);
    equal(await count("SELECT count(*) n FROM request_item WHERE request_id='exclusion'"),2);
    equal(await count("SELECT count(*) n FROM integration_job WHERE request_id='exclusion'"),1);
    equal(await count("SELECT count(*) n FROM request_history WHERE request_id='exclusion'"),1);
    equal(await count("SELECT count(*) n FROM security_audit_event WHERE entity_id='exclusion' AND instr(after_json,'Justificativa')=0"),1);
    measure("submit_exclusion_2_items_batch",got.measurements);
  });
  await test("I02","EX-01/TRP-01","Declarações, cardinalidade e disciplina duplicada",async()=>{
    for(const overrides of [
      {items:[]},{items:[{code:"FX0001",discipline:"d1"}]},
      {items:[{code:"FX0001",discipline:"d1",classCode:"1"},{code:"fx0001",discipline:"d1",classCode:"2"}]},
      {items:Array.from({length:7},(_,i)=>({code:"FX"+i,label:"D",classCode:"01"}))}
    ]) await rejects(()=>submit("EXCLUSION",{id:"invalid",...overrides}),/DOMAIN_INPUT_INVALID/);
    await rejects(()=>submit("PARTIAL_LEAVE",{id:"invalid",credits:0}),/DOMAIN_INPUT_INVALID/);
    await submit("PARTIAL_LEAVE");
    equal((await one("SELECT declared_credits FROM request_declaration WHERE request_id='partial_leave'")).declared_credits,14);
    await rejects(()=>run("INSERT INTO request_item(id,request_id,position,raw_discipline_code,label,class_code) VALUES('dup','exclusion',3,'fx9999','Outro','03')"),/UNIQUE/);
  });
  await test("I03","HAB-01/TRT-01","Repetição deliberada e múltiplos programas",async()=>{
    await submit("HABILITATION");
    await rejects(()=>submit("HABILITATION",{id:"hab-repeat"}),/DUPLICATE_CONFIRMATION_REQUIRED/);
    await submit("HABILITATION",{id:"hab-repeat",confirmDuplicate:true});
    equal(await count("SELECT count(*) n FROM habilitation_request WHERE request_id='hab-repeat'"),2);
    await submit("TOTAL_LEAVE");
    await rejects(()=>submit("TOTAL_LEAVE",{id:"total-repeat"}),/DUPLICATE_CONFIRMATION_REQUIRED/);
    await submit("TOTAL_LEAVE",{id:"total-repeat",confirmDuplicate:true});
    equal(await count("SELECT count(*) n FROM request_item WHERE request_id='total-repeat'"),0);
  });
  await test("I04","EX-01/HAB-02","Subtipos, janela incompatível/fechada e unicidade com NULL",async()=>{
    await rejects(()=>run("INSERT INTO habilitation_request VALUES('exclusion','hab')"),/HABILITATION/);
    await rejects(()=>run("INSERT INTO request_item(id,request_id,position,discipline_id) VALUES('bad','total_leave',1,'d1')"),/REQUEST_ITEM_SUBTYPE/);
    await rejects(()=>submit("EXCLUSION",{id:"wrong-win",window:"wp"}),/WINDOW_INVALID/);
    await rejects(()=>submit("EXCLUSION",{id:"closed-win",window:"wc",term:"t2"}),/WINDOW_INVALID/);
    await rejects(()=>run("INSERT INTO request_window(id,unit_id,request_type,opens_at,closes_at,status) VALUES('dup-null','ip','HABILITATION','2001-01-01','2199-01-01','ACTIVE')"),/UNIQUE/);
  });
  await test("I05","CUR-01","Alternativas da mesma versão e histórico imutável",async()=>{
    equal(await count("SELECT count(*) n FROM curriculum_rule_option WHERE requirement_id='one'"),2);
    await rejects(()=>run("INSERT INTO curriculum_rule_option VALUES('cur2','credit','d3','GROUP')"),/FOREIGN KEY/);
    await rejects(()=>run("UPDATE curriculum SET state='ACTIVE' WHERE id='cur2'"),/CURRICULUM_OPTION_REQUIRED/);
    await run("INSERT INTO curriculum_rule_option VALUES('cur2','credit','d2','GROUP')");
    await rejects(()=>run("UPDATE curriculum SET state='ACTIVE' WHERE id='cur2'"),/UNIQUE/);
    await db.batch([sql("UPDATE curriculum SET state='RETIRED' WHERE id='cur1'"),sql("UPDATE curriculum SET state='ACTIVE' WHERE id='cur2'")]);
    equal((await one("SELECT curriculum_id FROM student_program WHERE id='e1'")).curriculum_id,"cur1");
    await rejects(()=>run("UPDATE curriculum_requirement SET code='changed' WHERE id='one'"),/CURRICULUM_REQUIREMENT_INVALID/);
    await rejects(()=>run("INSERT INTO student_program(id,student_person_id,program_id,curriculum_id,status) VALUES('bad','p1','foreign','cur1','OPEN')"),/STUDENT_PROGRAM_CURRICULUM/);
  });
  await test("I06","COL-01/DIP-01","Duas colações, pessoa incompatível, finalidade, duplicata nula e custódia",async()=>{
    await rejects(()=>submit("DEGREE",{id:"foreign-case",enrollment:"e2"}),/DEGREE_CASE_SCOPE|DEGREE_OWNER/);
    await submit("DEGREE");
    await submit("DEGREE",{id:"degree2",session:"event2",term:"t2",window:"wd2"});
    await rejects(()=>submit("DEGREE",{id:"duplicate-case"}),/DEGREE_CASE_SCOPE_OR_DUPLICATE|UNIQUE/);
    equal(await count("SELECT count(*) n FROM degree_case WHERE student_program_id='e1'"),2);
    await run("INSERT INTO document_relation(id,document_id,degree_case_id,purpose) VALUES('rel1','file-id','case:degree','IDENTITY'),('rel2','file-id','case:degree2','IDENTITY'),('hist-rel','file-hist','case:degree','TRANSCRIPT')");
    await rejects(()=>run("INSERT INTO document_relation(id,document_id,degree_case_id,purpose) VALUES('dup','file-id','case:degree','IDENTITY')"),/UNIQUE/);
    await rejects(()=>run("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('wrong','file-support','historical','SUPPORT')"),/DOCUMENT_RELATION_OWNER_MISMATCH/);
    await rejects(()=>run("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('wrong','file-id','exclusion','SUPPORT')"),/DOCUMENT_PURPOSE_MISMATCH/);
    await run("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('support','file-support','exclusion','SUPPORT')");
    await rejects(()=>run("INSERT INTO document_relation(id,document_id,request_id,purpose) VALUES('repeat','file-support','exclusion','SUPPORT')"),/UNIQUE/);
    await rejects(()=>run("UPDATE document_relation SET degree_case_id='case:degree2' WHERE id='rel1'"),/DOCUMENT_RELATION_IMMUTABLE/);
    await rejects(()=>run("DELETE FROM person_folder WHERE id='folder'"),/FOLDER_ARCHIVE_ONLY/);
    await rejects(()=>run("UPDATE document_object SET state='REMOVAL_APPROVED' WHERE id='file-id'"),/DOCUMENT_IMMUTABLE_OR_LINKED/);
    await rejects(()=>run("UPDATE document_object SET folder_id='folder2' WHERE id='file-id'"),/DOCUMENT_IMMUTABLE_OR_LINKED|DOCUMENT_FOLDER_OWNER_MISMATCH/);
  });
  await test("S01","SEC-01","Titular, outra pessoa, outra unidade, vínculo, revogação e projeção restrita",async()=>{
    equal((await requestDetail(db,"alice","exclusion")).version,1);
    for (const actor of ["bob","unlinked","outside","expired","disabled","missing","pending"]) {
      await rejects(()=>requestDetail(db,actor,"exclusion"),/NOT_FOUND/);
    }
    equal((await requestDetail(db,"staff","exclusion")).status,"PENDING");
    await rejects(()=>requestDetail(db,"staff","exclusion",true),/NOT_FOUND/);
    equal((await requestDetail(db,"reviewer","exclusion",true)).body,"Justificativa sintética");
    await run("UPDATE auth_grant SET revoked_at=CURRENT_TIMESTAMP WHERE id='restricted'");
    await rejects(()=>requestDetail(db,"reviewer","exclusion",true),/NOT_FOUND/);
  });
  await test("S02","SEC-02","Revogar após ler e rejeitar a gravação. Testar unidade e validade da concessão",async()=>{
    equal((await requestDetail(db,"staff","exclusion")).version,1);
    await run("UPDATE auth_grant SET revoked_at=CURRENT_TIMESTAMP WHERE id='manage-revoked'");
    for(const grant of ["manage-revoked","manage-expired","manage-future","manage-other"]) {
      await rejects(()=>transition("exclusion",{grant}),/AUTH_NOT_CURRENT/);
    }
    for(const actor of ["missing","disabled","outside","bob","unlinked","pending","expired"]) {
      await rejects(()=>transitionRequest(db,actor,{id:"exclusion",unit:"ip",grant:"manage",key:"bad",version:1,next:"COMPLETED"},testKey),/AUTH_NOT_CURRENT/);
    }
    await rejects(()=>submit("EXCLUSION",{id:"cross",person:"p2"}),/AUTH_NOT_CURRENT/);
    await rejects(()=>run("INSERT INTO academic_request(id,unit_id,person_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id) VALUES('bad','ip','p1','TOTAL_LEAVE','BAD','staff','manage-revoked','bad')"),/AUTH_NOT_CURRENT/);
  });
  await test("T01","TRX-01","Erro de auditoria, transição inválida, atualização com job e versão obsoleta",async()=>{
    await run("CREATE TRIGGER lab_fail_audit BEFORE INSERT ON security_audit_event WHEN NEW.correlation_id='forced-audit' BEGIN SELECT RAISE(ABORT,'FIXTURE_AUDIT_ERROR'); END");
    try {
      await rejects(()=>transition("exclusion",{key:"forced-audit",notify:true}),/FIXTURE_AUDIT_ERROR/);
      equal((await one("SELECT version FROM academic_request WHERE id='exclusion'")).version,1);
      equal(await count("SELECT count(*) n FROM idempotency_record WHERE idempotency_key='forced-audit'"),0);
      equal(await count("SELECT count(*) n FROM integration_job WHERE id='notice:exclusion:2'"),0);
      await rejects(()=>transition("exclusion",{next:"REOPENED"}),/TRANSITION_INVALID/);
      const result=await transition("exclusion",{notify:true,note:"Nota sintética"});
      measure("transition_with_notice_batch",result.measurements);
      equal(await one("SELECT status,version FROM academic_request WHERE id='exclusion'"),{status:"COMPLETED",version:2});
      equal(await count("SELECT count(*) n FROM request_history WHERE request_id='exclusion'"),2);
      await rejects(()=>transition("exclusion",{key:"stale"}),/VERSION_CONFLICT/);
      const completed=(await one("SELECT completed_at FROM academic_request WHERE id='exclusion'")).completed_at;
      await transition("exclusion",{key:"same-state",version:2,note:"Nota nova"});
      equal((await one("SELECT completed_at FROM academic_request WHERE id='exclusion'")).completed_at,completed);
      equal(await count("SELECT count(*) n FROM request_history WHERE request_id='exclusion'"),2);
    } finally { await run("DROP TRIGGER lab_fail_audit"); }
  });
  await test("T02","TRX-01","Falha após insert do job reverte o lote inteiro e permite repetir a chave",async()=>{
    await run("CREATE TRIGGER lab_fail_job AFTER INSERT ON integration_job WHEN NEW.request_id='forced-job' BEGIN SELECT RAISE(ABORT,'FIXTURE_JOB_ERROR'); END");
    try {
      await rejects(()=>submit("EXCLUSION",{id:"forced-job"}),/FIXTURE_JOB_ERROR/);
      for(const [table,key] of [["academic_request","id"],["request_item","request_id"],["request_history","request_id"],["integration_job","request_id"],["security_audit_event","entity_id"],["request_restricted","request_id"]]) {
        equal(await count("SELECT count(*) n FROM "+table+" WHERE "+key+"=?","forced-job"),0);
      }
      equal(await count("SELECT count(*) n FROM idempotency_record WHERE idempotency_key='key:forced-job'"),0);
    } finally { await run("DROP TRIGGER lab_fail_job"); }
    await submit("EXCLUSION",{id:"forced-job"});
  });
  await test("T03","TRX-02","Invocações simultâneas, replay inalterado, payload divergente e CAS",async()=>{
    const input=submission("EXCLUSION",{id:"race"});
    const sent=await Promise.all([submitRequest(db,"alice",input,testKey),submitRequest(db,"alice",input,testKey)]);
    equal(sent.map(x=>x.replay).sort(),[false,true]);
    equal(await count("SELECT count(*) n FROM integration_job WHERE request_id='race'"),1);
    await rejects(()=>submitRequest(db,"alice",{...input,reason:"Texto alternativo"},testKey),/IDEMPOTENCY_CONFLICT/);
    const written=await Promise.allSettled([transition("race",{key:"race-a"}),transition("race",{key:"race-b",next:"IN_REVIEW"})]);
    equal(written.filter(x=>x.status==="fulfilled").length,1);
    const lost=written.find(x=>x.status==="rejected");
    if (!/VERSION_CONFLICT/.test(lost?.reason?.message??"")) throw new Error("Expected typed version conflict");
    equal(await count("SELECT count(*) n FROM request_history WHERE request_id='race'"),2);
  });
  await test("T04","EX-02/COL-02/DIP-02","Decisão por item, etapas de colação, avaliação com versão e emissão",async()=>{
    const item={id:"exclusion:1",unit:"ip",grant:"manage",key:"decide",version:1,next:"COMPLETED"};
    equal((await decideExclusionItem(db,"staff",item,testKey)).replay,false);
    equal((await decideExclusionItem(db,"staff",item,testKey)).replay,true);
    equal((await one("SELECT decision FROM request_item WHERE id='exclusion:2'")).decision,"PENDING");
    await rejects(()=>decideExclusionItem(db,"staff",{...item,id:"partial_leave:1",key:"bad-item"},testKey),/AUTH_NOT_CURRENT/);
    const p={id:"case:degree",unit:"ip",grant:"degree"};
    const step=(version,next,key)=>advanceDegree(db,"staff",{...p,version,next,key},testKey);
    await rejects(()=>step(1,"ISSUANCE","invalid-stage"),/DEGREE_STAGE_TRANSITION/);
    await step(1,"ACADEMIC_REVIEW","review");
    await run("INSERT INTO degree_analysis(id,case_id,curriculum_id,transcript_relation_id,revision,algorithm_version,result) VALUES('analysis','case:degree','cur1','hist-rel',1,'synthetic','SATISFIED')");
    await rejects(()=>run("INSERT INTO degree_analysis(id,case_id,curriculum_id,transcript_relation_id,revision,algorithm_version,result) VALUES('wrong','case:degree2','cur1','hist-rel',1,'synthetic','SATISFIED')"),/DEGREE_ANALYSIS_SCOPE/);
    await step(2,"GRADUATION","graduate");
    await step(3,"ISSUANCE","issue");
    await run("INSERT INTO document_relation(id,document_id,degree_case_id,purpose) VALUES('diploma-relation','file-diploma','case:degree','DIPLOMA')");
    await run("INSERT INTO diploma_record(id,degree_case_id,category,revision,document_relation_id) VALUES('diploma','case:degree','DIPLOMA',1,'diploma-relation')");
    await rejects(()=>run("INSERT INTO diploma_record(id,degree_case_id,category,revision,document_relation_id) VALUES('bad','case:degree2','DIPLOMA',1,'diploma-relation')"),/DIPLOMA_CASE_OR_STAGE/);
    equal(await count("SELECT count(*) n FROM integration_job WHERE case_id='case:degree'"),1);
    equal(await count("SELECT count(*) n FROM security_audit_event WHERE entity_id='case:degree'"),3);
  });
  await test("T05","GH-01/GH-02","Snapshot imutável, prática excluída e publicação subsequente",async()=>{
    await rejects(()=>run("INSERT INTO grade_slot VALUES('bad','offer','other-room',1,300,400)"),/GRADE_ROOM_SCOPE/);
    await rejects(()=>run("INSERT INTO grade_instructor VALUES('offer','f1')"),/GRADE_INSTRUCTOR_SCOPE/);
    const p={id:"pub1",cycle:"cycle",unit:"ip",grant:"grade",key:"p1",version:1};
    const first=await publishGrade(db,"staff",p,testKey);
    measure("publish_2_slots_batch",first.measurements);
    equal(await count("SELECT count(*) n FROM published_grade"),2);
    equal((await one("SELECT start_minute FROM published_grade WHERE source_slot_id='slot1'")).start_minute,600);
    await run("UPDATE grade_slot SET start_minute=610 WHERE id='slot1'");
    equal((await one("SELECT start_minute FROM published_grade WHERE source_slot_id='slot1'")).start_minute,600);
    await publishGrade(db,"staff",{...p,id:"pub2",key:"p2",version:2},testKey);
    equal((await one("SELECT start_minute FROM published_grade WHERE source_slot_id='slot1'")).start_minute,610);
    equal(await count("SELECT count(*) n FROM grade_published_slot"),4);
    await rejects(()=>run("UPDATE grade_published_slot SET room_label='altered'"),/GRADE_PUBLICATION_HISTORY/);
  });
  await test("T06","JOB-01","Duas reservas, token incorreto e resultado incerto",async()=>{
    const job={id:"receipt:exclusion",unit:"ip",grant:"executor",correlation:"job"};
    const claims=await Promise.allSettled([claimJob(db,"staff",{...job,token:"one"}),claimJob(db,"staff",{...job,token:"two"})]);
    equal(claims.filter(x=>x.status==="fulfilled").length,1);
    measure("claim_receipt_batch",claims.find(x=>x.status==="fulfilled").value.map(x=>x.meta));
    const {lease_token:token}=await one("SELECT lease_token FROM integration_job WHERE id=?",job.id);
    await rejects(()=>finishJob(db,"staff",{...job,token:"fake",outcome:"DONE"}),/VERSION_CONFLICT/);
    const finished=await finishJob(db,"staff",{...job,token,outcome:"UNKNOWN"});
    measure("finish_unknown_batch",finished.map(x=>x.meta));
    equal(await one("SELECT state,reconciliation_required FROM integration_job WHERE id=?",job.id),{state:"RETRY",reconciliation_required:1});
    await rejects(()=>claimJob(db,"staff",{...job,token:"again"}),/VERSION_CONFLICT/);
  });
  await test("MIG02","MIG-01/EX-02","Carga de staging, rollback e replay da linhagem por snapshot",async()=>{
    const encode=new TextEncoder();
    const strings=[
      JSON.stringify([migrationFixture.source,migrationFixture.tab,migrationFixture.layout,migrationFixture.rows]),
      ...migrationFixture.rows.map(row=>JSON.stringify(row))
    ];
    const digests=new Map(await Promise.all(strings.map(async value=>{
      const bytes=await crypto.subtle.digest("SHA-256",encode.encode(value));
      return [value,Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("")];
    })));
    const result=reconcileFixture(migrationFixture,new Map([["004001","p1"],["004002","p2"]]),value=>digests.get(value));
    equal(result.requests.map(request=>request.items.map(item=>item.decision)),[["COMPLETED","PENDING"],["PENDING"]]);
    const before=await count("SELECT count(*) n FROM academic_request");
    await run("CREATE TRIGGER lab_fail_lineage BEFORE INSERT ON migration_lineage WHEN NEW.source_row_key='r11' BEGIN SELECT RAISE(ABORT,'FIXTURE_LINEAGE_ERROR'); END");
    try {
      await rejects(()=>stageExclusionFixture(db,result),/FIXTURE_LINEAGE_ERROR/);
      equal(await count("SELECT count(*) n FROM migration_batch"),0);
      equal(await count("SELECT count(*) n FROM migration_lineage"),0);
    } finally { await run("DROP TRIGGER lab_fail_lineage"); }
    const batch=await stageExclusionFixture(db,result);
    equal(await stageExclusionFixture(db,result),batch);
    equal(await count("SELECT count(*) n FROM migration_batch"),1);
    equal(await one("SELECT state,source_snapshot_sha256 FROM migration_batch WHERE id=?",batch),{state:"STAGED",source_snapshot_sha256:result.hash});
    equal(await rows("SELECT outcome,count(*) n FROM migration_lineage WHERE batch_id=? GROUP BY outcome ORDER BY outcome",batch),
      [{outcome:"CONFLICT",n:6},{outcome:"READY",n:4},{outcome:"REJECTED",n:1}]);
    equal(await rows("SELECT destination_id,reason FROM migration_lineage WHERE batch_id=? AND source_row_key IN ('r03','r04') ORDER BY source_row_key",batch),
      [{destination_id:"AX-2:FX0001",reason:"MAPPED"},{destination_id:"AX-2:FX0001",reason:"SAME_ITEM_REUSED"}]);
    equal(await count("SELECT count(*) n FROM academic_request"),before);
  });
  await test("E01","EXT-01","Aplicar 003 histórico e preservar o núcleo",async()=>{
    const before=await count("SELECT count(*) n FROM academic_request");
    await migrate(db,lookup(plan,"003"));
    await run("INSERT INTO study_space VALUES('space','ip','Reserva Fictícia',4)");
    const book=id=>run("INSERT INTO study_reservation(id,space_id,requester_person_id,starts_at,ends_at,state,actor_account_id,grant_id,correlation_id) VALUES(?,'space','p1','2027-01-01T10:00:00Z','2027-01-01T11:00:00Z','BOOKED','alice','study',?)",id,id);
    await book("booking");
    await rejects(()=>book("conflict"),/STUDY_OVERLAP/);
    equal(await count("SELECT count(*) n FROM study_reservation_event"),1);
    equal(await count("SELECT count(*) n FROM academic_request"),before);
    equal(await rows("PRAGMA foreign_key_check"),[]);
  });
  if (fetch) await test("W01","SEC-01/SEC-02/TRX-02","Request/Response do Worker com adaptador fictício de identidade",async()=>{
    const call=(method,path,token,payload)=>fetch(new Request("https://gradip.test"+path,{
      method,headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:payload==null ? undefined : JSON.stringify(payload)
    }));
    for (const [token,status] of [["fx-alice",200],["fx-bob",404],["fx-outside",404],["fx-unlinked",404],["fx-disabled",401],["invalid",401]]) {
      equal((await call("GET","/requests/exclusion",token)).status,status);
    }
    const regular=await call("GET","/requests/exclusion","fx-staff");
    equal(regular.status,200);
    equal(Object.keys(await regular.json()).sort(),["id","kind","protocol","status","version"]);
    equal((await call("GET","/requests/exclusion/restricted","fx-staff")).status,404);
    equal((await call("GET","/requests/exclusion/restricted","fx-reviewer")).status,404);
    await run("INSERT INTO auth_grant(id,account_id,unit_id,capability,issued_at) VALUES('restricted-restored','reviewer','ip','request.read_restricted','2000-01-01')");
    const restricted=await call("GET","/requests/exclusion/restricted","fx-reviewer");
    equal(restricted.status,200);
    equal((await restricted.json()).body,"Nota nova");
    equal((await call("POST","/requests","fx-alice",{acknowledged:true})).status,422);
    const data=submission("EXCLUSION",{id:"worker"});
    equal((await call("POST","/requests","fx-alice",data)).status,201);
    const replay=await call("POST","/requests","fx-alice",data);
    equal(replay.status,200);
    equal((await replay.json()).replay,true);
    equal((await call("POST","/requests","fx-alice",{...data,reason:"mudança"})).status,409);
    const update={unit:"ip",version:1,next:"COMPLETED"};
    equal((await call("POST","/requests/worker","fx-outside",{...update,grant:"manage-other",key:"outside"})).status,403);
    equal((await call("POST","/requests/worker","fx-staff",{...update,grant:"manage-revoked",key:"revoked"})).status,403);
    equal((await call("POST","/requests/worker","fx-staff",{...update,version:2,grant:"manage",key:"stale"})).status,409);
    const changed=await call("POST","/requests/worker","fx-staff",{...update,grant:"manage",key:"authorized"});
    equal(changed.status,200);
    equal((await changed.json()).replay,false);
    equal((await (await call("GET","/requests/worker","fx-alice")).json()).status,"COMPLETED");
  });
  const summary={passed:tests.filter(x=>x.actual==="PASS").length,failed:tests.filter(x=>x.actual==="FAIL").length};
  console.log(JSON.stringify({tests,summary,metrics}));
  if(summary.failed) throw new Error("Failed architecture contracts");
}
