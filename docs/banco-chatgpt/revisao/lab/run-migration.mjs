import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { checkMigration } from "./migration-checks.mjs";

const snapshot=JSON.parse(readFileSync(new URL("./fixtures/exclusion.json",import.meta.url),"utf8"));
const sha256=text=>createHash("sha256").update(text).digest("hex");
console.log(JSON.stringify(checkMigration(snapshot,sha256),null,2));
