// Runner sem socket. Os módulos de D1 e extensões são os do pacote oficial.
import { createRequire } from "node:module";
import { readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname,join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here=dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const packageDir=process.env.GRADIP_MINIFLARE
  ? resolve(process.env.GRADIP_MINIFLARE) : dirname(require.resolve("miniflare/package.json"));
const packageMeta=JSON.parse(readFileSync(join(packageDir,"package.json"),"utf8"));
const {serializeConfig}=require(packageDir);
if (packageMeta.version!=="5.20261113.0-beta") throw new Error("Expected miniflare 5.20261113.0-beta");
const workerdCommand=process.platform==="win32" ? "workerd.exe" : "workerd";
const workerdPlatform=process.arch==="arm64" ? "arm64" : "64";
const workerdArchive="@cloudflare/workerd-"+(process.platform==="win32"?"windows":process.platform)+"-"+workerdPlatform;
const binary=process.env.GRADIP_WORKERD ?? join(dirname(require.resolve(workerdArchive+"/package.json")),"bin",workerdCommand);
const dependency=(directory,name)=>readFileSync(join(packageDir,"dist","src","workers",directory,name),"utf8");
const source=name=>readFileSync(join(here,name),"utf8");
const migrations=process.argv[2];
if (!migrations) throw new Error("Usage: node run-d1.mjs MIGRATION_PLAN_JSON | --smoke");
const smoke=migrations==="--smoke";
const plan=smoke ? [] : JSON.parse(readFileSync(migrations,"utf8"));
const migrationFixture=smoke ? null : JSON.parse(source("fixtures/exclusion.json"));
const temporary=mkdtempSync(join(tmpdir(),"gradip-d1-"));
const disk=join(temporary,"d1");
mkdirSync(disk);

const serviceName="d1:db";
const entryName="d1:db:entry";
const storageName="d1:storage";
const objectClass="D1DatabaseObject";
const asModule=(name,esModule)=>({name,esModule});
const binding=(name,id)=>({name,wrapped:{moduleName:"cloudflare-internal:d1-api",innerBindings:[
  {name:"fetcher",service:{name:entryName,props:{json:JSON.stringify({MINIFLARE_NAMESPACE:id})}}}
]}});
const localModules=["service.mjs","fixtures.mjs","suite.mjs","routes.mjs","migration.mjs"];
const config={extensions:[{modules:[
  asModule("miniflare:shared",dependency("shared","index.worker.js")),
  asModule("miniflare:zod",dependency("shared","zod.worker.js"))
]}],services:[
  {name:storageName,disk:{path:disk.replaceAll("\\","/"),writable:true}},
  {name:serviceName,worker:{
    compatibilityDate:"2023-07-24",compatibilityFlags:["nodejs_compat","experimental"],
    modules:[asModule("database.worker.js",dependency("d1","database.worker.js"))],
    durableObjectNamespaces:[{className:objectClass,uniqueKey:"miniflare-D1DatabaseObject"}],
    durableObjectStorage:{localDisk:storageName},
    bindings:[{name:"MINIFLARE_BLOBS",service:{name:storageName}}]
  }},
  {name:entryName,worker:{
    compatibilityDate:"2023-07-24",compatibilityFlags:["enhanced_error_serialization"],
    modules:[asModule("entry.worker.js",dependency("d1","entry.worker.js"))],
    bindings:[{name:"MINIFLARE_OBJECT",durableObjectNamespace:{serviceName,className:objectClass}}]
  }},
  {name:(smoke ? "gradip-d1-smoke" : "gradip-d1-local"),worker:{
    compatibilityDate:"2026-11-01",
    bindings:[binding("DB","gradip-synthetic-revision"),binding("FRESH","gradip-synthetic-empty")],
    modules:smoke ? [asModule("entry.mjs",source("smoke.mjs"))] : [asModule("entry.mjs",`
      import { d1Adapter } from "./service.mjs";
      import { verifyArchitecture,verifyFresh } from "./suite.mjs";
      import { workerFixture } from "./routes.mjs";
      const plan=${JSON.stringify(plan)};
      const migrationFixture=${JSON.stringify(migrationFixture)};
      export default {
        fetch:workerFixture,
        async test(_controller,env) {
          await verifyFresh(d1Adapter(env.FRESH),plan);
          await verifyArchitecture(d1Adapter(env.DB),plan,migrationFixture,{ d1:true,fetch:request=>workerFixture(request,env) });
        }
      };
    `),...localModules.map(name=>asModule(name,source(name)))]
  }}
]};
try {
  const configFile=join(temporary,"d1.bin");
  writeFileSync(configFile,serializeConfig(config));
  const version=spawnSync(binary,["--version"],{encoding:"utf8"});
  if (version.error || version.status!==0) throw version.error ?? Error("workerd --version");
  console.log(JSON.stringify({engine:"D1 local / workerd test",miniflare:packageMeta.version,workerd:version.stdout.trim(),node:process.version}));
  const test=spawnSync(binary,["test","--experimental","--binary",configFile],{stdio:"inherit"});
  if (test.error) throw test.error;
  process.exitCode=test.status??1;
} finally {
  rmSync(temporary,{recursive:true,force:true});
}
