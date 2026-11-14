// This runner uses the system's node:sqlite. It never stands in for the D1 result.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { verifyArchitecture,verifyFresh } from "./suite.mjs";

const planFile=process.argv[2];
if (!planFile) throw new Error("Usage: node run-sqlite.mjs MIGRATION_PLAN_JSON");
const plan=JSON.parse(readFileSync(planFile,"utf8"));
const migrationFixture=JSON.parse(readFileSync(new URL("./fixtures/exclusion.json",import.meta.url),"utf8"));
const engine=new DatabaseSync(":memory:");
const clean=new DatabaseSync(":memory:");
function sqliteAdapter(connection) {
  connection.exec("PRAGMA foreign_keys=ON");
  function execute({sql,params}) {
    const statement=connection.prepare(sql);
    if (statement.columns().length) return {rows:statement.all(...params),meta:null};
    statement.run(...params);
    return {rows:[],meta:null};
  }
  return {
    async first(query) { return execute(query).rows[0]??null; },
    async batch(queries) {
      connection.exec("BEGIN IMMEDIATE");
      try {
        const results=queries.map(execute);
        connection.exec("COMMIT");
        return results;
      } catch (error) {
        connection.exec("ROLLBACK");
        throw error;
      }
    }
  };
}
try {
  console.log(JSON.stringify({engine:"node:sqlite",sqlite:engine.prepare("SELECT sqlite_version() version").get().version,node:process.version}));
  await verifyFresh(sqliteAdapter(clean),plan);
  await verifyArchitecture(sqliteAdapter(engine),plan,migrationFixture);
} finally { clean.close(); engine.close(); }
