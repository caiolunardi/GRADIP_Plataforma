// Proxy de INP em laboratório (Event Timing) + contagem de nós do DOM e mutações por interação.
// Uso: NODE_PATH=/workspace/gradip-ux/tools/node_modules node 04-interacoes-dom.cjs
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const OUT = path.join(__dirname, "../evidencias/04-interacoes-dom.json");
const cenarios = [
  ["servidor", "#/servidor/grade", [["Semestre 'todos'", "[data-grade-semester=todos]"], ["Dia sexta", "[data-grade-day]:nth-of-type(5)"], ["Visão mapa de calor", "[data-grade-view=calor]"], ["Célula do mapa", ".gp-calor-celula[data-grade-heat], [data-grade-heat]"]]],
  ["servidor", "#/servidor/gerenciador-trancamento", [["Aba 2", "[data-tab]:nth-of-type(2)"], ["Aba 3", "[data-tab]:nth-of-type(3)"]]],
  ["servidor", "#/servidor/auditoria", [["Origem 2", ".aud-tabs button:nth-of-type(2)"], ["Detalhar 1º", "[data-audit-pick]"]]],
  ["servidor", "#/servidor/fluxo-grade", [["Ação 1ª do fluxo", "[data-wf-action]"]]],
  ["aluno", "#/aluno/exclusao-form", [["Adicionar linha", "[data-action=add-discipline]"], ["Ajuda (modal)", "[data-action=open-help]"]]],
];
(async () => {
  const b = await chromium.launch(); const res = { meta: { data: new Date().toISOString(), chromium: b.version(), nota: "Laboratório, servidor local; CPU sem e com redução 4x via CDP. Não substitui INP de campo." }, rotas: [], interacoes: [] };
  for (const cpu of [1, 4]) for (const [portal, rota, acoes] of cenarios) {
    const ctx = await b.newContext({ viewport: { width: cpu === 4 ? 390 : 1440, height: 900 } }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    await p.addInitScript(() => { window.__ev = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.interactionId) window.__ev.push({ n: e.name, d: e.duration, id: e.interactionId }); }).observe({ type: "event", durationThreshold: 16, buffered: true });
      window.__mut = 0; document.addEventListener("DOMContentLoaded", () => new MutationObserver(m => { for (const r of m) window.__mut += r.addedNodes.length + r.removedNodes.length; }).observe(document.body, { childList: true, subtree: true })); });
    const base = portal === "aluno" ? "http://localhost:4173/" : "http://localhost:4174/";
    await p.goto(base + rota); await p.waitForSelector(".content-body"); await p.waitForTimeout(200);
    const nos = await p.evaluate(() => ({ total: document.querySelectorAll("*").length, conteudo: document.querySelectorAll(".content-body *").length, profundidade: (() => { let m = 0; for (const e of document.querySelectorAll("*")) { let d = 0, x = e; while (x.parentElement) { d++; x = x.parentElement; } m = Math.max(m, d); } return m; })() }));
    if (cpu === 1) res.rotas.push({ portal, rota, nos });
    for (const [nome, sel] of acoes) {
      const el = p.locator(sel).first(); if (!(await el.count())) { res.interacoes.push({ cpu, rota, nome, erro: "seletor ausente: " + sel }); continue; }
      await p.evaluate(() => { window.__ev = []; window.__mut = 0; });
      try { await el.click({ timeout: 3000 }); } catch (e) { res.interacoes.push({ cpu, rota, nome, erro: String(e.message).split("\n")[0] }); continue; }
      await p.waitForTimeout(400);
      const r = await p.evaluate(() => ({ maxDuracaoEvento: Math.max(0, ...window.__ev.map(e => e.d)), eventos: window.__ev.length, nosAdicionadosRemovidos: window.__mut, nosApos: document.querySelectorAll("*").length }));
      res.interacoes.push({ cpu, rota, nome, ...r });
      if (nome.startsWith("Ajuda")) await p.keyboard.press("Escape");
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.table(res.rotas.map(r => ({ rota: r.rota, ...r.nos }))); console.table(res.interacoes);
})();
