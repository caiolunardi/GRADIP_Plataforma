// Serviço de laboratório. Recebe identidade validada em outra fronteira.
export class ContractError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export const sql = (statement, ...params) => ({ sql:statement, params });
const guard = (statement, ...params) => sql("INSERT INTO command_guard(failure) " + statement, ...params);
const assertUpdated = () => guard("SELECT CASE WHEN changes()<>1 THEN 'VERSION' END");
const audit = (entity,id,operation,actor,grant,key,metadata) => sql(
  "INSERT INTO security_audit_event(entity_type,entity_id,operation,actor_account_id,grant_id,correlation_id,after_json) VALUES(?,?,?,?,?,?,?)",
  entity,id,operation,actor,grant,key,JSON.stringify(metadata)
);
const bound = (value, limit) => typeof value==="string" && value.trim().length>0 && value.length<=limit;
const identifier = value => bound(value,100) && /^[A-Za-z0-9:_-]+$/.test(value);
const flag = value => typeof value==="boolean" ? Number(value) : null;
const positiveInteger = value => Number.isSafeInteger(value) && value>=1;
const requestKinds = new Set(["EXCLUSION","PARTIAL_LEAVE","TOTAL_LEAVE","HABILITATION","DEGREE"]);
const transitionStates = new Set(["PENDING","IN_REVIEW","COMPLETED","REJECTED","CANCELLED","REOPENED"]);

const certain = (statement, ...params) => guard("SELECT CASE WHEN NOT EXISTS (" + statement + ") THEN 'AUTH' END",...params);
const grantFor = (actor, grant, unit, capability) => certain(
  "SELECT 1 FROM current_grant WHERE account_id=? AND id=? AND unit_id=? AND capability=?",actor,grant,unit,capability
);

export function d1Adapter(binding) {
  function prepare({sql,params}) {
    return params.length ? binding.prepare(sql).bind(...params) : binding.prepare(sql);
  }
  return {
    first(query) { return prepare(query).first(); },
    async batch(queries) {
      return (await binding.batch(queries.map(prepare))).map(r=>({rows:r.results,meta:r.meta}));
    }
  };
}

export async function hasIdentity(db, actor) {
  return Boolean(await db.first(sql(
    "SELECT 1 AS ok FROM auth_account a JOIN person p ON p.id=a.person_id AND p.archived_at IS NULL WHERE a.id=? AND a.disabled_at IS NULL",
    actor
  )));
}

export async function requestDetail(db,actor,id,restricted=false) {
  const scope = "r.id=? AND EXISTS (SELECT 1 FROM request_access a WHERE a.request_id=r.id AND a.account_id=?";
  const projection = restricted
    ? "SELECT r.id,r.protocol,r.status,v.revision,v.purpose,v.body FROM academic_request r JOIN request_restricted v ON v.request_id=r.id WHERE "+scope+" AND a.capability='request.read_restricted') ORDER BY v.revision DESC,v.purpose"
    : "SELECT r.id,r.protocol,r.status,r.kind,r.version FROM academic_request r WHERE "+scope+")";
  const row=await db.first(sql(projection,id,actor));
  if (!row) throw new ContractError("NOT_FOUND");
  return row;
}

export function validateSubmission(p) {
  if (!p || !requestKinds.has(p.kind) || ![p.id,p.person,p.unit,p.grant,p.protocol,p.key].every(identifier)
      || p.acknowledged!==true || (p.reason!=null && !bound(p.reason,p.kind==="HABILITATION" ? 2000 : 4000))) {
    throw new ContractError("DOMAIN_INPUT_INVALID");
  }
  if (p.kind!=="TOTAL_LEAVE" && (![p.term,p.window].every(identifier))) throw new ContractError("DOMAIN_INPUT_INVALID");
  if (["TOTAL_LEAVE","HABILITATION","EXCLUSION"].includes(p.kind)
      && (!Number.isInteger(p.entranceYear) || p.entranceYear<2000 || p.entranceYear>new Date().getUTCFullYear())) {
    throw new ContractError("DOMAIN_INPUT_INVALID");
  }
  const items=p.items??[];
  const usesItems=p.kind==="EXCLUSION"||p.kind==="PARTIAL_LEAVE";
  if (!Array.isArray(items) || (usesItems ? items.length<1||items.length>6 : items.length>0)) {
    throw new ContractError("DOMAIN_INPUT_INVALID");
  }
  const normalized=items.map(i=>{
    if (!i || !bound(i.code,20) || !/^[A-Z0-9]+$/i.test(i.code)
       || (i.discipline!=null && !identifier(i.discipline))
       || (p.kind==="EXCLUSION" && !bound(i.classCode,50))
       || (p.kind==="PARTIAL_LEAVE" && i.classCode!=null)
       || (i.discipline==null && !bound(i.label,200))) throw new ContractError("DOMAIN_INPUT_INVALID");
    return [i.discipline??null,i.code.toUpperCase(),i.classCode??null,i.label??null];
  });
  if (new Set(normalized.map(i=>i[1])).size!==normalized.length) throw new ContractError("DOMAIN_INPUT_INVALID");
  if (p.kind==="PARTIAL_LEAVE" && (!positiveInteger(p.credits) || p.credits>99
    || flag(p.belowTwelve)==null || flag(p.concludesCourse)==null)) throw new ContractError("DOMAIN_INPUT_INVALID");
  const programs=Array.isArray(p.programs) ? [...new Set(p.programs)].sort() : [];
  if (p.kind==="HABILITATION"
      ? programs.length<1 || programs.length>2 || !programs.every(identifier) || flag(p.priorTotalLeave)==null
      : programs.length>0) throw new ContractError("DOMAIN_INPUT_INVALID");
  if (p.kind==="DEGREE" && ![p.enrollment,p.session].every(identifier)) throw new ContractError("DOMAIN_INPUT_INVALID");
  return {items:normalized,programs};
}

export async function payloadFingerprint(secret,payload) {
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const hash=await crypto.subtle.sign("HMAC",key,encoder.encode(JSON.stringify(payload)));
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,"0")).join("");
}

async function changeOnce(db,meta,gate,steps) {
  const {actor,operation,key,id,payload,secret}=meta;
  const fingerprint=await payloadFingerprint(secret,payload);
  const lookup=sql("SELECT result_ref,payload_sha256 FROM idempotency_record WHERE account_id=? AND operation=? AND idempotency_key=? AND status='SUCCEEDED'",
    actor,operation,key);
  async function replay() {
    const entries=await db.batch([gate,lookup]);
    const existing=entries[1].rows[0];
    if (!existing) return null;
    if (existing.payload_sha256!==fingerprint) throw new ContractError("IDEMPOTENCY_CONFLICT");
    return {id:existing.result_ref,replay:true,measurements:entries.map(x=>x.meta)};
  }
  const existing=await replay();
  if (existing) return existing;
  try {
    const result=await db.batch([
      gate,sql("INSERT INTO idempotency_record(id,account_id,operation,idempotency_key,payload_sha256,status,result_ref) VALUES(?,?,?,?,?,'SUCCEEDED',?)",
        JSON.stringify([actor,operation,key]),actor,operation,key,fingerprint,id),...steps
    ]);
    return {id,replay:false,measurements:result.map(x=>x.meta)};
  } catch (error) {
    if (!String(error.message).includes("UNIQUE constraint failed: idempotency_record")) throw error;
    const winner=await replay();
    if (!winner) throw error;
    return winner;
  }
}

export async function submitRequest(db,actor,p,secret) {
  const {items,programs}=validateSubmission(p);
  const gate=certain("SELECT 1 FROM current_grant WHERE account_id=? AND id=? AND unit_id=? AND (capability='request.manage' OR (capability='request.submit' AND person_id=?))",
    actor,p.grant,p.unit,p.person);
  const steps=[];
  const confirm=flag(p.confirmDuplicate)??0;
  if (p.kind==="TOTAL_LEAVE") steps.push(guard(
    "SELECT CASE WHEN ?=0 AND EXISTS (SELECT 1 FROM academic_request WHERE person_id=? AND kind='TOTAL_LEAVE' AND status IN ('PENDING','IN_REVIEW','REOPENED')) THEN 'DUPLICATE' END",
    confirm,p.person
  ));
  if (p.kind==="HABILITATION") for (const program of programs) steps.push(guard(
    "SELECT CASE WHEN ?=0 AND EXISTS (SELECT 1 FROM academic_request r JOIN habilitation_request h ON h.request_id=r.id WHERE r.person_id=? AND r.unit_id=? AND h.program_id=? AND r.status IN ('PENDING','IN_REVIEW','REOPENED')) THEN 'DUPLICATE' END",
    confirm,p.person,p.unit,program
  ));
  steps.push(sql("INSERT INTO academic_request(id,unit_id,person_id,term_id,window_id,kind,protocol,last_actor_account_id,last_grant_id,last_correlation_id) VALUES(?,?,?,?,?,?,?,?,?,?)",
    p.id,p.unit,p.person,p.term??null,p.window??null,p.kind,p.protocol,actor,p.grant,p.id));
  const credits=p.kind==="PARTIAL_LEAVE" ? p.credits : null;
  const below=p.kind==="PARTIAL_LEAVE" ? flag(p.belowTwelve) : null;
  const prior=p.kind==="HABILITATION" ? flag(p.priorTotalLeave) : null;
  steps.push(sql("INSERT INTO request_declaration(request_id,acknowledged,duplicate_confirmed,declared_credits,below_twelve,concludes_course,entrance_year,prior_total_leave) VALUES(?,1,?,?,?,?,?,?)",
    p.id,confirm,credits,below,flag(p.concludesCourse),p.entranceYear??null,prior));
  if (p.reason!=null) steps.push(sql("INSERT INTO request_restricted(request_id,revision,purpose,body) VALUES(?,1,'SUBMITTER_REASON',?)",p.id,p.reason));
  for (const [index,[discipline,code,classCode,label]] of items.entries()) {
    if (discipline) steps.push(guard(
      "SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM discipline WHERE id=? AND code=?) THEN 'INPUT' END",discipline,code
    ));
    steps.push(sql("INSERT INTO request_item(id,request_id,position,discipline_id,raw_discipline_code,class_code,label) VALUES(?,?,?,?,?,?,?)",
      p.id+":"+String(index+1),p.id,index+1,discipline,code,classCode,label));
  }
  for (const program of programs) steps.push(sql("INSERT INTO habilitation_request(request_id,program_id) VALUES(?,?)",p.id,program));
  if (p.kind==="DEGREE") steps.push(sql("INSERT INTO degree_case(id,request_id,student_program_id,status,graduation_session_id) VALUES(?,?,?,'DOCUMENTS',?)",
    "case:"+p.id,p.id,p.enrollment,p.session));
  steps.push(sql("INSERT INTO integration_job(id,kind,request_id,state,external_idempotency_key) VALUES(?,'RECEIPT',?,'PENDING',?)",
    "receipt:"+p.id,p.id,"receipt:"+p.id));
  return changeOnce(db,{actor,operation:"submit",key:p.key,id:p.id,secret,
    payload:[p.id,p.unit,p.person,p.grant,p.protocol,p.term??null,p.window??null,p.kind,items,programs,confirm,
      credits,below,flag(p.concludesCourse),p.entranceYear??null,prior,p.enrollment??null,p.session??null,p.reason??null]},gate,steps);
}

export async function transitionRequest(db,actor,p,secret) {
  if (!p || ![p.id,p.unit,p.grant,p.key].every(identifier) || !positiveInteger(p.version)
      || !transitionStates.has(p.next) || (p.note!=null && !bound(p.note,4000))) throw new ContractError("DOMAIN_INPUT_INVALID");
  const gate=certain("SELECT 1 FROM academic_request r JOIN current_grant g ON g.unit_id=r.unit_id WHERE r.id=? AND r.unit_id=? AND g.account_id=? AND g.id=? AND g.capability='request.manage'",
    p.id,p.unit,actor,p.grant);
  const steps=[sql("UPDATE academic_request SET completed_at=CASE WHEN ?='COMPLETED' THEN coalesce(completed_at,CURRENT_TIMESTAMP) ELSE NULL END,status=?,version=version+1,last_actor_account_id=?,last_grant_id=?,last_correlation_id=? WHERE id=? AND unit_id=? AND version=?",
    p.next,p.next,actor,p.grant,p.key,p.id,p.unit,p.version),assertUpdated()];
  if (p.note!=null) steps.push(sql("INSERT INTO request_restricted(request_id,revision,purpose,body) VALUES(?,?,'STAFF_NOTE',?)",p.id,p.version+1,p.note));
  if (p.notify===true) {
    const key="notice:"+p.id+":"+String(p.version+1);
    steps.push(sql("INSERT INTO integration_job(id,kind,request_id,state,external_idempotency_key) VALUES(?,'STATE_NOTICE',?,'PENDING',?)",key,p.id,key));
  }
  return changeOnce(db,{actor,operation:"transition",key:p.key,id:p.id,secret,
    payload:[p.id,p.unit,p.grant,p.version,p.next,p.note??null,p.notify===true]},gate,steps);
}

export async function decideExclusionItem(db,actor,p,secret) {
  if (!p || ![p.id,p.unit,p.grant,p.key].every(identifier) || !positiveInteger(p.version)
     || !["PENDING","COMPLETED","REJECTED"].includes(p.next)) throw new ContractError("DOMAIN_INPUT_INVALID");
  const gate=certain("SELECT 1 FROM request_item i JOIN academic_request r ON r.id=i.request_id JOIN current_grant g ON g.unit_id=r.unit_id WHERE i.id=? AND r.kind='EXCLUSION' AND r.unit_id=? AND g.account_id=? AND g.id=? AND g.capability='request.manage'",
    p.id,p.unit,actor,p.grant);
  return changeOnce(db,{actor,operation:"decide.item",id:p.id,key:p.key,secret,payload:[p.id,p.unit,p.grant,p.version,p.next]},gate,[
    sql("UPDATE request_item SET decision=?,decision_version=decision_version+1 WHERE id=? AND decision_version=?",p.next,p.id,p.version),
    assertUpdated(),audit("request_item",p.id,"DECIDE",actor,p.grant,p.key,{decision:p.next,version:p.version+1})
  ]);
}

export async function advanceDegree(db,actor,p,secret) {
  if (!p || ![p.id,p.unit,p.grant,p.key].every(identifier) || !positiveInteger(p.version)
     || !["ACADEMIC_REVIEW","GRADUATION","ISSUANCE","CLOSED"].includes(p.next)) throw new ContractError("DOMAIN_INPUT_INVALID");
  const gate=certain("SELECT 1 FROM degree_case c JOIN academic_request r ON r.id=c.request_id JOIN current_grant g ON g.unit_id=r.unit_id WHERE c.id=? AND r.unit_id=? AND g.account_id=? AND g.id=? AND g.capability='degree.manage'",
    p.id,p.unit,actor,p.grant);
  const steps=[sql("UPDATE degree_case SET status=?,version=version+1 WHERE id=? AND version=?",p.next,p.id,p.version),
    assertUpdated(),audit("degree_case",p.id,"ADVANCE",actor,p.grant,p.key,{status:p.next,version:p.version+1})];
  if (p.next==="ISSUANCE") {
    const key="prepare:"+p.id;
    steps.push(sql("INSERT INTO integration_job(id,kind,case_id,state,external_idempotency_key) VALUES(?,'DIPLOMA_PREPARE',?,'PENDING',?)",key,p.id,key));
  }
  return changeOnce(db,{actor,operation:"degree.advance",id:p.id,key:p.key,secret,payload:[p.id,p.unit,p.grant,p.version,p.next]},gate,steps);
}

export async function publishGrade(db,actor,p,secret) {
  if (!p || ![p.id,p.unit,p.cycle,p.grant,p.key].every(identifier) || !positiveInteger(p.version)) throw new ContractError("DOMAIN_INPUT_INVALID");
  const gate=certain("SELECT 1 FROM grade_cycle c JOIN current_grant g ON g.unit_id=c.unit_id WHERE c.id=? AND c.unit_id=? AND g.account_id=? AND g.id=? AND g.capability='grade.publish'",
    p.cycle,p.unit,actor,p.grant);
  return changeOnce(db,{actor,operation:"grade.publish",id:p.id,key:p.key,secret,payload:[p.id,p.cycle,p.unit,p.grant,p.version]},gate,[
    sql("UPDATE grade_cycle SET state='PUBLISHED',version=version+1 WHERE id=? AND version=? AND state IN ('REVIEW','PUBLISHED')",p.cycle,p.version),assertUpdated(),
    guard("SELECT CASE WHEN EXISTS (SELECT 1 FROM grade_submission WHERE cycle_id=? AND state<>'RATIFIED') THEN 'INPUT' END",p.cycle),
    sql("INSERT INTO grade_publication(id,cycle_id,revision,state,actor_account_id,grant_id) SELECT ?,?,coalesce(max(revision),0)+1,'BUILDING',?,? FROM grade_publication WHERE cycle_id=?",
      p.id,p.cycle,actor,p.grant,p.cycle),
    sql("INSERT INTO grade_published_slot SELECT ?,l.id,d.code,d.title,o.class_code,r.name,u.code,l.weekday,l.start_minute,l.end_minute FROM grade_submission s JOIN grade_offer o ON o.submission_id=s.id JOIN grade_slot l ON l.offer_id=o.id JOIN discipline d ON d.id=o.discipline_id JOIN org_unit u ON u.id=s.department_id LEFT JOIN grade_room r ON r.id=l.room_id WHERE s.cycle_id=? AND s.state='RATIFIED' AND o.is_offered=1 AND o.kind<>'PRACTICE'",
      p.id,p.cycle),
    sql("UPDATE grade_publication SET state='PUBLISHED',published_at=CURRENT_TIMESTAMP WHERE id=?",p.id)
  ]);
}

const jobScope = " AND EXISTS (SELECT 1 FROM academic_request r WHERE r.unit_id=? AND (r.id=integration_job.request_id OR r.id=(SELECT request_id FROM degree_case WHERE id=integration_job.case_id)))";

export async function claimJob(db,actor,p) {
  if (!p || ![p.id,p.unit,p.grant,p.token,p.correlation].every(identifier)) throw new ContractError("DOMAIN_INPUT_INVALID");
  return db.batch([
    grantFor(actor,p.grant,p.unit,"job.execute"),
    sql("UPDATE integration_job SET state='LEASED',lease_token=?,lease_until=datetime('now','+2 minutes'),attempt_count=attempt_count+1 WHERE id=? AND reconciliation_required=0 AND state IN ('PENDING','RETRY')"+jobScope,
      p.token,p.id,p.unit),assertUpdated(),
    sql("INSERT INTO integration_job_attempt(id,job_id,attempt_number,started_at) SELECT ?,id,attempt_count,CURRENT_TIMESTAMP FROM integration_job WHERE id=?",p.token,p.id),
    audit("integration_job",p.id,"CLAIM",actor,p.grant,p.correlation,{state:"LEASED"})
  ]);
}

export async function finishJob(db,actor,p) {
  if (!p || ![p.id,p.unit,p.grant,p.token,p.correlation].every(identifier)
     || !["DONE","RETRY","DEAD","UNKNOWN"].includes(p.outcome)) throw new ContractError("DOMAIN_INPUT_INVALID");
  const state=p.outcome==="UNKNOWN" ? "RETRY" : p.outcome;
  return db.batch([
    grantFor(actor,p.grant,p.unit,"job.execute"),
    sql("UPDATE integration_job SET state=?,lease_token=NULL,lease_until=NULL,reconciliation_required=? WHERE id=? AND state='LEASED' AND lease_token=? AND julianday(lease_until)>julianday('now')"+jobScope,
      state,Number(p.outcome==="UNKNOWN"),p.id,p.token,p.unit),assertUpdated(),
    sql("UPDATE integration_job_attempt SET finished_at=CURRENT_TIMESTAMP,result=? WHERE id=? AND job_id=? AND finished_at IS NULL",p.outcome,p.token,p.id),assertUpdated(),
    audit("integration_job",p.id,"FINISH",actor,p.grant,p.correlation,{state,outcome:p.outcome})
  ]);
}
