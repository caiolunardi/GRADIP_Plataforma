// axe + overflow na página inicial do modo laboratório (build padrão, :4175).
// Uso: NODE_PATH=/workspace/gradip-ux/tools/node_modules node 07-laboratorio-inicio.cjs
const { chromium } = require("playwright"); const { AxeBuilder } = require("@axe-core/playwright"); const fs = require("fs"); const path = require("path");
(async () => { const b = await chromium.launch(); const r = [];
  for (const tema of ["light", "dark"]) for (const w of [390, 1440]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: tema }); await c.addInitScript(t => localStorage.setItem("gradip-theme", t), tema);
    const p = await c.newPage(); await p.goto("http://localhost:4175/#/inicio"); await p.waitForSelector(".content-body");
    const a = await new AxeBuilder({ page: p }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22a","wcag22aa","best-practice"]).analyze();
    r.push({ tema, w, titulo: await p.title(), h1: await p.textContent("h1"), overflow: await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), violacoes: a.violations.map(v => v.id + "(" + v.nodes.length + ")") });
    await c.close(); }
  await b.close(); fs.writeFileSync(path.join(__dirname, "../evidencias/07-laboratorio-inicio.json"), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); })();
