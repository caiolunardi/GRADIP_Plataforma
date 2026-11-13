import { defineConfig, devices } from "@playwright/test";

/**
 * Homologação P4 isolada: portas locais 5187 e 5188, jamais Cloudflare.
 * Nunca reutilizar servidor pré-existente de outro checkout/versão.
 * CI GitHub privado não foi ativada: rodar no PowerShell do responsável.
 */
export default defineConfig({
 testDir:"./tests/p4",
 testMatch:"**/*.spec.mjs",
 fullyParallel:false,
 forbidOnly:true,
 retries:0,
 workers:2,
 timeout:60000,
 expect:{timeout:10000},
 outputDir:"reports/p4/artifacts",
 reporter:[
  ["list"],
  ["json",{outputFile:"reports/p4/results.json"}],
  ["html",{outputFolder:"reports/p4/html",open:"never"}]
 ],
 use:{
  ...devices["Desktop Chrome"],
  headless:true,
  trace:"retain-on-failure",
  screenshot:"only-on-failure",
  video:"off",
  actionTimeout:10000
 },
 webServer:[
  {command:"npm run dev:aluno -- --host 127.0.0.1 --port 5187 --strictPort",
   url:"http://127.0.0.1:5187/",name:"GRADIP Aluno P4",reuseExistingServer:false,timeout:60000},
  {command:"npm run dev:servidores -- --host 127.0.0.1 --port 5188 --strictPort",
   url:"http://127.0.0.1:5188/",name:"GRADIP Servidores P4",reuseExistingServer:false,timeout:60000}
 ]
});
