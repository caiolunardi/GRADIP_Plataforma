import { validateSubmission } from "./service.mjs";
import { submission } from "./fixtures.mjs";

const keyCases=[
  ["base-exclusion",()=>validateSubmission(submission("EXCLUSION")).items.length===2],
  ["base-partial",()=>validateSubmission(submission("PARTIAL_LEAVE")).items.length===2],
  ["base-total",()=>validateSubmission(submission("TOTAL_LEAVE")).items.length===0],
  ["base-habilitation",()=>validateSubmission(submission("HABILITATION")).programs.length===2],
  ["base-degree",()=>validateSubmission(submission("DEGREE")).items.length===0],
  ["missing-science",()=>invalid("EXCLUSION",{acknowledged:false})],
  ["missing-window",()=>invalid("EXCLUSION",{window:null})],
  ["missing-class-exclusion",()=>invalid("EXCLUSION",{items:[{code:"FX0001",discipline:"d1"}]})],
  ["duplicate-discipline",()=>invalid("EXCLUSION",{items:[{code:"FX0001",discipline:"d1",classCode:"1"},{code:"fx0001",discipline:"d1",classCode:"2"}]})],
  ["invalid-credits",()=>invalid("PARTIAL_LEAVE",{credits:100})],
  ["missing-prior-total",()=>invalid("HABILITATION",{priorTotalLeave:null})],
  ["missing-session",()=>invalid("DEGREE",{session:null})]
];

function invalid(kind,overrides) {
  try { validateSubmission(submission(kind,overrides)); }
  catch(e) { return e.code==="DOMAIN_INPUT_INVALID"; }
  return false;
}

const checks=keyCases.map(([scenario,run],i)=>({id:"J"+String(i+1).padStart(2,"0"),scenario,status:run()?"PASS":"FAIL"}));
const summary={passed:checks.filter(x=>x.status==="PASS").length,failed:checks.filter(x=>x.status==="FAIL").length};
console.log(JSON.stringify({engine:"V8; validation in service.mjs with fixtures.mjs; no database or Worker",summary,checks},null,2));
if (summary.failed) process.exitCode=1;
