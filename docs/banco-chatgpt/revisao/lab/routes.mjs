import { ContractError,d1Adapter,hasIdentity,requestDetail,submitRequest,transitionRequest } from "./service.mjs";

const failures=new Map([
  ["NOT_FOUND",404],["DOMAIN_INPUT_INVALID",422],["AUTH_NOT_CURRENT",403],["RESTRICTED_FIELD",422],
  ["VERSION_CONFLICT",409],["DUPLICATE_CONFIRMATION_REQUIRED",409],["IDEMPOTENCY_CONFLICT",409],
  ["TRANSITION_INVALID",409],["WINDOW_INVALID_FOR_REQUEST",409],["DEGREE_CASE_SCOPE_OR_DUPLICATE",409]
]);

const result=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}});
export async function route(db,request,{verifyIdentity,secret}) {
  try {
    const actor=await verifyIdentity(request);
    if (!actor||!await hasIdentity(db,actor)) return result({error:"UNAUTHENTICATED"},401);
    const path=new URL(request.url).pathname;
    const match=/^\/requests\/([A-Za-z0-9:_-]{1,100})(\/restricted)?$/.exec(path);
    if (request.method==="GET"&&match) return result(await requestDetail(db,actor,match[1],Boolean(match[2])));
    if (request.method==="POST"&&path==="/requests") {
      const submitted=await submitRequest(db,actor,await body(request),secret);
      return result({id:submitted.id,replay:submitted.replay},submitted.replay?200:201);
    }
    if (request.method==="POST"&&match&&!match[2]) {
      const updated=await transitionRequest(db,actor,{...await body(request),id:match[1]},secret);
      return result({id:updated.id,replay:updated.replay});
    }
    return result({error:"NOT_FOUND"},404);
  } catch (error) {
    if (error instanceof ContractError) return result({error:error.code},failures.get(error.code)??500);
    for (const [code,status] of failures) if (String(error.message).includes(code)) return result({error:code},status);
    return result({error:"INTERNAL_ERROR"},500);
  }
}
async function body(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ContractError("DOMAIN_INPUT_INVALID");
  try {
    const text=await request.text();
    if (text.length>16000) throw new Error("over limit");
    const json=JSON.parse(text);
    if (!json||typeof json!=="object"||Array.isArray(json)) throw new Error("shape");
    return json;
  } catch { throw new ContractError("DOMAIN_INPUT_INVALID"); }
}

// Entrypoint attached exclusively by the local verifiers. Credenciais de fixture.
const fakeTokens=new Map([
  ["Bearer fx-alice","alice"],["Bearer fx-bob","bob"],["Bearer fx-staff","staff"],
  ["Bearer fx-outside","outside"],["Bearer fx-unlinked","unlinked"],["Bearer fx-reviewer","reviewer"],
  ["Bearer fx-disabled","disabled"]
]);
export const testKey="synthetic-key-for-lab-payload-fingerprints";
export function workerFixture(request,env) {
  return route(d1Adapter(env.DB),request,{
    verifyIdentity: req=>fakeTokens.get(req.headers.get("authorization")),secret:testKey
  });
}
