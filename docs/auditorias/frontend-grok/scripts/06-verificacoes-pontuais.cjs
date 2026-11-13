// Verificações pontuais: chip de cabeçalho × natureza dos dados, cores computadas do mapa de calor e hero,
// títulos duplicados, ícones em fallback, rolagem suave sob prefers-reduced-motion.
// Uso: NODE_PATH=/workspace/gradip-ux/tools/node_modules node 06-verificacoes-pontuais.cjs
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const S = "http://localhost:4174/", A = "http://localhost:4173/"; const out = {};
(async () => {
  const b = await chromium.launch();
  // 1. chip
  let p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(S + "#/servidor/pessoas"); await p.waitForSelector(".content-body");
  const c0 = await p.textContent(".chip-test"); await p.evaluate(() => location.hash = "#/servidor/grade"); await p.waitForTimeout(100);
  out.chip = { pessoasInicial: c0, gradeAposNavegar: { chip: await p.textContent(".chip-test"), alerta: await p.textContent(".gp-alerta strong") } };
  await p.goto(S + "#/servidor/grade"); await p.reload(); await p.waitForSelector(".gp-preview");
  out.chip.gradeCarregadaDireto = await p.textContent(".chip-test");
  await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.waitForTimeout(80);
  out.chip.aposSelecionar2026_2 = { chip: await p.textContent(".chip-test"), alerta: await p.textContent(".gp-alerta strong") };
  await p.setViewportSize({ width: 390, height: 844 }); out.chip.chipVisivelEm390 = await p.isVisible(".chip-test");
  // 2. títulos
  await p.setViewportSize({ width: 1440, height: 900 }); out.titulos = {};
  for (const r of ["auditoria", "fluxo-grade", "fluxo-grade-revisao", "grade", "pessoas"]) { await p.evaluate(h => location.hash = h, "#/servidor/" + r); await p.waitForTimeout(100);
    out.titulos[r] = await p.evaluate(() => [...document.querySelectorAll("h1,h2")].slice(0, 4).map(h => h.tagName + ": " + h.textContent.trim().slice(0, 60))); }
  // 3. ícones: comparar SVG do ícone "info" com ícones dos módulos na sidebar
  out.icones = await p.evaluate(() => { const itens = [...document.querySelectorAll(".nav-item")]; const svgs = itens.map(i => (i.querySelector("svg")?.innerHTML || "").replace(/\s+/g, ""));
    const cont = {}; svgs.forEach(s => cont[s] = (cont[s] || 0) + 1); const maior = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
    return { itens: itens.length, svgDistintos: Object.keys(cont).length, maiorGrupoIgual: maior[1], rotulosDoMaiorGrupo: itens.filter((_, k) => svgs[k] === maior[0]).map(i => i.textContent.trim()) }; });
  await p.close();
  // 4. reduced motion + scroll-section
  const ctx = await b.newContext({ viewport: { width: 1440, height: 700 }, reducedMotion: "reduce" }); p = await ctx.newPage();
  await p.goto(A + "#/aluno/abertura-form"); await p.waitForSelector("[data-action=scroll-section]");
  const btn = p.locator("[data-action=scroll-section]").last(); await btn.click();
  const y = []; for (let i = 0; i < 6; i++) { y.push(await p.evaluate(() => Math.round(scrollY))); await p.waitForTimeout(60); }
  out.reducedMotionScroll = { amostrasScrollY_60ms: y, comportamento: (y[0] === y[5] && y[0] > 0) ? "instantâneo" : "animado (scrollY muda ao longo do tempo)" };
  // 5. cores computadas do mapa de calor (Todos os semestres) e do hero da Auditoria, claro e escuro
  out.coresComputadas = {};
  for (const tema of ["light", "dark"]) { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(t => localStorage.setItem("gradip-theme", t), tema); const q = await c.newPage();
    await q.goto(S + "#/servidor/grade"); await q.waitForSelector(".gp-preview"); await q.click("[data-grade-semester=todos]"); await q.click("[data-grade-view=calor]");
    const calor = await q.evaluate(() => Object.fromEntries([1, 2, 3, 4].map(n => { const e = document.querySelector(".gp-calor-n" + n); if (!e) return ["n" + n, null]; const s = getComputedStyle(e); return ["n" + n, { cor: s.color, fundo: s.backgroundColor, fonte: s.fontSize + "/" + s.fontWeight, celulas: document.querySelectorAll(".gp-calor-n" + n).length }]; })));
    await q.evaluate(() => location.hash = "#/servidor/auditoria"); await q.waitForSelector(".aud-head");
    const hero = await q.evaluate(() => { const s = getComputedStyle(document.querySelector(".aud-head")); const t = getComputedStyle(document.querySelector(".aud-head p")); return { fundo: s.backgroundImage, corTexto: t.color, fonte: t.fontSize }; });
    out.coresComputadas[tema] = { calor, hero }; await c.close(); }
  await b.close();
  fs.writeFileSync(path.join(__dirname, "../evidencias/06-verificacoes-pontuais.json"), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})();
