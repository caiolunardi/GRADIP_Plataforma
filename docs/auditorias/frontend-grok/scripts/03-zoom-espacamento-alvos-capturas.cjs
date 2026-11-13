// Zoom (200%/400% por viewport + deviceScaleFactor), espaçamento de texto (WCAG 1.4.12),
// tamanho de alvos (WCAG 2.5.8, medição própria sem a exceção de espaçamento) e capturas sanitizadas.
const { chromium } = require("playwright");
const path = require("path"); const fs = require("fs");
const { ROTAS, OUT, save, novaPagina, abrir, overflow } = require("./lib.cjs");
const CAP = path.join(OUT, "capturas"); fs.mkdirSync(CAP, { recursive: true });
const TEXT_SPACING = "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";
const cortados = p => p.evaluate(() => { const r = []; for (const el of document.querySelectorAll(".content-body *, .sidebar *, .topbar *")) { const s = getComputedStyle(el); if (!el.offsetParent || !el.textContent.trim()) continue; if ((s.overflow.includes("hidden") || s.overflowY === "hidden" || s.webkitLineClamp !== "none") && el.scrollHeight > el.clientHeight + 2 && el.children.length < 6) r.push((el.className || el.tagName).toString().split(" ")[0]); } const c = {}; r.forEach(x => c[x] = (c[x] || 0) + 1); return c; });
const alvos = p => p.evaluate(() => { const out = []; for (const el of document.querySelectorAll("a[href],button,select,input,summary,[tabindex='0']")) { if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 24) out.push((el.className || el.tagName).toString().split(" ").slice(0, 2).join(".") + " " + Math.round(r.width) + "×" + Math.round(r.height)); } const c = {}; out.forEach(x => c[x] = (c[x] || 0) + 1); return c; });
(async () => {
  const browser = await chromium.launch();
  const res = { zoom: [], espacamento: [], alvos: [], capturas: [] };
  for (const portal of Object.keys(ROTAS)) for (const id of ROTAS[portal]) {
    for (const [nome, w, dsf] of [["200% de 1280px", 640, 2], ["400% de 1280px", 320, 4]]) {
      const { context, page } = await novaPagina(browser, { width: w, height: 400, dsf });
      await abrir(page, portal, id); res.zoom.push({ portal, id, zoom: nome, ...(await overflow(page)) }); await context.close();
    }
    const { context, page } = await novaPagina(browser, { width: 1280, height: 800 });
    await abrir(page, portal, id); const antes = await cortados(page);
    await page.addStyleTag({ content: TEXT_SPACING }); await page.waitForTimeout(50);
    res.espacamento.push({ portal, id, cortadosAntes: antes, cortadosDepois: await cortados(page), overflow: await overflow(page) });
    await page.setViewportSize({ width: 390, height: 800 }); await page.reload(); await page.waitForSelector(".content-body");
    res.alvos.push({ portal, id, largura: 390, abaixoDe24px: await alvos(page) });
    await context.close();
  }
  // Capturas (somente cenários fictícios: a grade usa 2026/2; nada do snapshot 2027/1)
  const shots = [
    ["aluno", "painel-solicitacoes", 390, "light", null], ["aluno", "abertura-form", 390, "light", null], ["aluno", "abertura-form", 1440, "dark", null],
    ["aluno", "grade-aluno", 390, "light", async p => { await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.click("[data-grade-semester=todos]"); }],
    ["aluno", "grade-aluno", 1440, "dark", async p => { await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.click("[data-grade-semester=todos]"); await p.click("[data-grade-view=semana]"); }],
    ["servidor", "painel-servidores", 1440, "light", null], ["servidor", "painel-servidores", 390, "light", null], ["servidor", "painel-servidores", 1440, "dark", p => p.click("[data-action=toggle-layout]")],
    ["servidor", "pessoas", 320, "light", null], ["servidor", "auditoria", 1440, "light", null], ["servidor", "auditoria", 390, "dark", null],
    ["servidor", "fluxo-grade-revisao", 1024, "light", null], ["servidor", "fluxo-grade-docente", 390, "light", null],
    ["servidor", "grade", 1440, "light", async p => { await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.click("[data-grade-semester=todos]"); await p.click("[data-grade-view=calor]"); }],
    ["servidor", "diplomas", 1440, "light", null], ["aluno", "abertura-form", 390, "light", p => p.click("[data-action=open-help]")],
  ];
  for (const [portal, id, w, tema, acao] of shots) {
    const { context, page } = await novaPagina(browser, { width: w, height: w < 500 ? 844 : 900, tema });
    await abrir(page, portal, id); if (acao) { await acao(page); await page.waitForTimeout(400); }
    const f = `${portal}-${id}-${w}-${tema}${acao ? "-estado" : ""}.jpg`;
    await page.screenshot({ path: path.join(CAP, f), type: "jpeg", quality: 55, fullPage: false });
    res.capturas.push(f); await context.close();
  }
  await browser.close(); save("03-zoom-espacamento-alvos.json", res);
  console.log("zoom com overflow:", res.zoom.filter(z => z.pageOverflow).map(z => z.portal + "/" + z.id + " " + z.zoom));
  console.log("espaçamento (cortes depois):"); res.espacamento.forEach(e => { const d = Object.entries(e.cortadosDepois).filter(([k, v]) => v > (e.cortadosAntes[k] || 0)); if (d.length) console.log("  ", e.portal + "/" + e.id, JSON.stringify(d), "overflowPagina=" + e.overflow.pageOverflow); });
  console.log("alvos <24px @390:"); res.alvos.forEach(a => { if (Object.keys(a.abaixoDe24px).length) console.log("  ", a.portal + "/" + a.id, JSON.stringify(a.abaixoDe24px)); });
  console.log("capturas", res.capturas.length);
})();
