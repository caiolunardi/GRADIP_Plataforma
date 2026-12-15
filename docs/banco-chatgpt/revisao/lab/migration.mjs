// Exemplo de transformação e reconciliação. Entrada rotulada como fixture de exclusão.
import { sql } from "./service.mjs";

const statusMap=new Map([["","PENDING"],["pendente","PENDING"],["concluido","COMPLETED"]]);
const norm=v=>String(v??"").trim();
const compareStatus=v=>norm(v).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();

export function reconcileFixture(snapshot,identities,fingerprint) {
  if (snapshot.source!=="EXCLUSAO_DISCIPLINAS" || snapshot.layout!=="fixture-1"
      || !Array.isArray(snapshot.rows) || !snapshot.tab) throw new Error("SOURCE_LAYOUT_UNKNOWN");
  const lineages=new Map();
  const groups=new Map();
  const requests=[];
  const hash=fingerprint(JSON.stringify([snapshot.source,snapshot.tab,snapshot.layout,snapshot.rows]));
  function record(row,outcome,reason,destination) {
    lineages.set(row.line,{sourceTab:snapshot.tab,sourceRowKey:row.line,sourceRowDigest:fingerprint(JSON.stringify(row)),
      outcome,reason,destinationId:destination??null});
  }
  const stableLines=new Set();
  for (const row of snapshot.rows) {
    if (!norm(row.line) || stableLines.has(row.line)) throw new Error("DUPLICATE_OR_MISSING_SOURCE_ROW_KEY");
    stableLines.add(row.line);
    const key=norm(row.requestKey);
    if (!key) {
      record(row,"REJECTED","SOURCE_REQUEST_KEY_MISSING");
      continue;
    }
    const group=groups.get(key)??[];
    group.push(row);
    groups.set(key,group);
  }
  for (const [key,group] of groups) {
    const persons=new Set(group.map(row=>norm(row.personKey)));
    const personKey=norm(group[0].personKey);
    const identity=identities.get(personKey);
    const reason=persons.size!==1 ? "INCONSISTENT_PERSON_IN_GROUP"
      : !identity ? "UNKNOWN_OR_AMBIGUOUS_IDENTITY" : null;
    if (reason) {
      for(const row of group) record(row,"CONFLICT",reason);
      continue;
    }
    const items=new Map();
    let groupError=null;
    for(const row of group) {
      const code=norm(row.code).toUpperCase();
      const classCode=norm(row.classCode);
      const decision=statusMap.get(compareStatus(row.status));
      if (!/^[A-Z0-9]{1,20}$/.test(code) || !classCode || !decision) {
        groupError="INCOMPLETE_OR_UNKNOWN_ITEM";
        break;
      }
      const saved=items.get(code);
      if (saved && (saved.classCode!==classCode || saved.decision!==decision)) {
        groupError="CONFLICTING_DISCIPLINE";
        break;
      }
      if (!saved) items.set(code,{code,classCode,decision});
      record(row,"READY",saved?"SAME_ITEM_REUSED":"MAPPED",key+":"+code);
    }
    if (groupError||items.size>6) {
      for(const row of group) record(row,"CONFLICT",groupError??"ITEM_COUNT_EXCEEDED");
      continue;
    }
    requests.push({sourceKey:key,personId:identity,items:Array.from(items.values())});
  }
  const totals={lines:stableLines.size,ready:0,rejected:0,conflict:0,duplicates:0,mappedRequests:requests.length};
  for(const row of lineages.values()) {
    totals[row.outcome.toLowerCase()]++;
    if (row.reason==="SAME_ITEM_REUSED") totals.duplicates++;
  }
  if(totals.ready+totals.rejected+totals.conflict!==totals.lines) throw new Error("LINEAGE_NOT_RECONCILED");
  return {source:snapshot.source,hash,totals,requests,lineage:Array.from(lineages.values())};
}

export async function stageExclusionFixture(db, result) {
  const id="fixture:exclusion:"+result.hash;
  const record=sql(
    "INSERT INTO migration_batch(id,source_key,source_snapshot_sha256,state) VALUES(?,?,?,'STAGED') ON CONFLICT(id) DO NOTHING",
    id,result.source,result.hash
  );
  const lineage=result.lineage.map(row=>sql(
    "INSERT INTO migration_lineage(batch_id,source_tab,source_row_key,source_row_digest,destination_table,destination_id,outcome,reason) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(batch_id,source_tab,source_row_key) DO NOTHING",
    id,row.sourceTab,row.sourceRowKey,row.sourceRowDigest,row.destinationId ? "request_item" : null,row.destinationId,row.outcome,row.reason
  ));
  await db.batch([record,...lineage]);
  return id;
}
