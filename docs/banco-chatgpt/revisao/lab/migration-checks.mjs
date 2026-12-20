import { reconcileFixture } from "./migration.mjs";

function expect(condition,label,results) {
  if (!condition) throw new Error(label);
  results.push(label);
}

export function checkMigration(snapshot,sha256) {
  const ids=new Map([["004001","synthetic-person-A"],["004002","synthetic-person-B"]]);
  const actual=reconcileFixture(snapshot,ids,sha256);
  const results=[];
  const replay=reconcileFixture(snapshot,ids,sha256);
  expect(actual.hash===replay.hash && JSON.stringify(actual)===JSON.stringify(replay),"MIG-01A deterministic replay",results);
  expect(actual.totals.lines===11 && actual.totals.ready===4 && actual.totals.rejected===1
    && actual.totals.conflict===6 && actual.totals.duplicates===1,"MIG-01B totals and duplicates reconciled",results);
  expect(actual.requests.length===2 && actual.requests[0].items.length===2
    && actual.requests[0].items[0].decision==="COMPLETED" && actual.requests[0].items[1].decision==="PENDING",
    "MIG-01C same request with separate item states",results);
  expect(!actual.requests.some(row=>["AX-3","AX-4","AX-5","AX-6"].includes(row.sourceKey)),
    "MIG-01D ambiguous identity, inconsistent group, class and status quarantined",results);
  expect(actual.lineage.every(row=>/^[a-f0-9]{64}$/.test(row.sourceRowDigest))
    && actual.lineage.some(row=>row.reason==="SOURCE_REQUEST_KEY_MISSING"),"MIG-01E source lineage",results);
  const delta=structuredCopy(snapshot);
  delta.rows[1].status="Concluído";
  const updated=reconcileFixture(delta,ids,sha256);
  expect(updated.hash!==actual.hash && updated.requests[0].items[1].decision==="COMPLETED",
    "MIG-01F delta changes hash and correct item",results);
  return { engine:"JavaScript V8",sample:actual.totals,sourceDigest:actual.hash,checks:results };
}
const structuredCopy=value=>JSON.parse(JSON.stringify(value));
