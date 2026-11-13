// Lighthouse (laboratório) nos dois portais. Uso: NODE_PATH não funciona em ESM; executar a partir do diretório de ferramentas:
//   cd /workspace/gradip-ux/tools && node <repo>/docs/auditorias/frontend-grok/scripts/04-lighthouse.mjs
import { createRequire } from "node:module"; import path from "node:path"; import { writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const req = createRequire(path.join(process.cwd(), "package.json"));
const lighthouse = (await import(req.resolve("lighthouse"))).default; const chromeLauncher = await import(req.resolve("chrome-launcher"));
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../evidencias/04-lighthouse.json");
const alvos = [["aluno", "http://localhost:4173/#/aluno/painel-solicitacoes"], ["aluno", "http://localhost:4173/#/aluno/grade-aluno"], ["aluno", "http://localhost:4173/#/aluno/abertura-form"],
  ["servidor", "http://localhost:4174/#/servidor/painel-servidores"], ["servidor", "http://localhost:4174/#/servidor/auditoria"], ["servidor", "http://localhost:4174/#/servidor/grade"], ["servidor", "http://localhost:4174/#/servidor/fluxo-grade-revisao"]];
const res = [];
for (const formFactor of ["mobile", "desktop"]) for (const [portal, url] of alvos) {
  const chrome = await chromeLauncher.launch({ chromePath: "/usr/bin/google-chrome", chromeFlags: ["--headless=new", "--no-sandbox"] });
  const cfg = formFactor === "desktop" ? (await import(req.resolve("lighthouse/core/config/desktop-config.js"))).default : undefined;
  const r = await lighthouse(url, { port: chrome.port, output: "json", logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices"] }, cfg);
  const a = r.lhr.audits;
  res.push({ portal, url, formFactor, lighthouse: r.lhr.lighthouseVersion, chrome: r.lhr.environment.hostUserAgent.match(/Chrome\/[\d.]+/)?.[0],
    scores: Object.fromEntries(Object.entries(r.lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)])),
    fcp: a["first-contentful-paint"].displayValue, lcp: a["largest-contentful-paint"].displayValue, tbt: a["total-blocking-time"].displayValue, cls: a["cumulative-layout-shift"].displayValue, si: a["speed-index"].displayValue,
    domSize: a["dom-size"]?.numericValue, bytes: a["total-byte-weight"].numericValue, unusedCss: a["unused-css-rules"]?.details?.overallSavingsBytes, unusedJs: a["unused-javascript"]?.details?.overallSavingsBytes,
    falhasA11y: Object.values(a).filter(x => x.score === 0 && r.lhr.categories.accessibility.auditRefs.some(ref => ref.id === x.id)).map(x => x.id),
    falhasBP: Object.values(a).filter(x => x.score === 0 && r.lhr.categories["best-practices"].auditRefs.some(ref => ref.id === x.id)).map(x => x.id),
    throttling: r.lhr.configSettings.throttlingMethod });
  await chrome.kill(); console.log(formFactor, url, JSON.stringify(res.at(-1).scores), res.at(-1).lcp, res.at(-1).tbt, res.at(-1).cls, "dom=" + res.at(-1).domSize, res.at(-1).falhasA11y.join(","), "|", res.at(-1).falhasBP.join(","));
}
writeFileSync(OUT, JSON.stringify({ meta: { data: new Date().toISOString(), nota: "Medições de LABORATÓRIO em servidor local (vite preview), não dados de campo." }, resultados: res }, null, 1));
