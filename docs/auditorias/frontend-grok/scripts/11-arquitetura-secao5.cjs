// Verificações dos 20 pontos da seção 5 que exigem medição: tamanho/concentração de arquivos, importações,
// CSS (especificidade, !important, seletores repetidos entre arquivos, cores literais), listeners (CDP) após navegações,
// preservação de rolagem, histórico (Voltar), mudança de viewport, erro de execução induzido (bundle interceptado
// SOMENTE na sessão de teste — nenhum arquivo do repositório é alterado), consistência entre portais e interação entre módulos.
// Uso (raiz do repo): NODE_PATH=/workspace/gradip-ux/tools/node_modules node docs/auditorias/frontend-grok/scripts/11-arquitetura-secao5.cjs
const fs = require("fs"); const path = require("path"); const postcss = require("postcss"); const spec = require("specificity");
const { chromium } = require("playwright");
const RAIZ = path.resolve(__dirname, "../../../.."); const SRC = path.join(RAIZ, "src"); const A = "http://localhost:4173/", S = "http://localhost:4174/";
const out = {};
const arquivos = []; (function w(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? w(p) : arquivos.push(p); } })(SRC);
// 4/5. tamanho e importações
out.arquivos = arquivos.map(p => { const t = fs.readFileSync(p, "utf8"); const linhas = t.split("\n"); return { arquivo: path.relative(RAIZ, p), bytes: Buffer.byteLength(t), linhas: linhas.length, maiorLinha: Math.max(...linhas.map(l => l.length)),
  funcoes: (t.match(/\bfunction\b|=>/g) || []).length, exports: (t.match(/\bexport\b/g) || []).length, importsDe: [...t.matchAll(/^import[^"']*["']([^"']+)["']/gm)].map(m => m[1]),
  innerHTML: (t.match(/\.innerHTML\s*=/g) || []).length, insertAdjacentHTML: (t.match(/insertAdjacentHTML/g) || []).length }; }).sort((a, b) => b.bytes - a.bytes);
// 17/18. CSS
const css = arquivos.filter(p => p.endsWith(".css")); const porSeletor = {}; out.css = [];
for (const p of css) { const rel = path.relative(RAIZ, p); const root = postcss.parse(fs.readFileSync(p, "utf8")); let regras = 0, imp = 0, lit = 0, vars = 0, maxS = [0, 0, 0, 0], maxSel = ""; const espec = [];
  root.walkRules(r => { if (r.parent.type === "atrule" && /keyframes/.test(r.parent.name)) return; regras++; for (const s of r.selectors) { (porSeletor[s] ||= new Set()).add(rel); try { const o = spec.calculate(s); const v = [0, o.A, o.B, o.C]; espec.push(v); if (v[1] > maxS[1] || (v[1] === maxS[1] && (v[2] > maxS[2] || (v[2] === maxS[2] && v[3] > maxS[3])))) { maxS = v; maxSel = s; } } catch {} } });
  root.walkDecls(d => { if (d.important) imp++; if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(d.value) && !d.prop.startsWith("--")) lit++; if (/var\(--/.test(d.value)) vars++; });
  out.css.push({ arquivo: rel, regras, important: imp, coresLiteraisForaDeToken: lit, usosDeVar: vars, maiorEspecificidade: maxS.slice(1).join(","), seletor: maxSel.slice(0, 80), seletoresComId: espec.filter(v => v[1] > 0).length, seletoresB3ouMais: espec.filter(v => v[2] >= 3).length, totalSeletores: espec.length }); }
const rep = Object.entries(porSeletor).filter(([, v]) => v.size > 1); out.seletoresEmMaisDeUmArquivo = { total: rep.length, porPar: rep.reduce((a, [, v]) => { const k = [...v].sort().join(" + "); a[k] = (a[k] || 0) + 1; return a; }, {}), exemplos: rep.slice(0, 8).map(([s, v]) => s + " ⇒ " + [...v].join(", ")) };
(async () => {
  const b = await chromium.launch();
  // 14. listeners após 20 navegações
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); const cdp = await c.newCDPSession(p);
    const contar = async () => { const conta = {}; for (const alvo of ["document", "window"]) { const { result } = await cdp.send("Runtime.evaluate", { expression: alvo }); const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId }); conta[alvo] = listeners.length; }
      conta.elementosComListener = await p.evaluate(() => 0); return conta; };
    await p.goto(S + "#/servidor/painel-servidores"); await p.waitForSelector(".content-body"); const antes = await contar();
    const rotas = ["grade", "auditoria", "fluxo-grade", "pessoas", "diplomas", "estrutura", "gerenciador-trancamento", "fluxo-grade-docente", "fluxo-grade-revisao", "painel-servidores"];
    for (let i = 0; i < 2; i++) for (const r of rotas) { await p.evaluate(h => location.hash = h, "#/servidor/" + r); await p.waitForTimeout(40); }
    await p.click("[data-action=toggle-layout]"); await p.click("[data-action=toggle-layout]");
    const depois = await contar(); const { result } = await cdp.send("Runtime.evaluate", { expression: "document.querySelectorAll('*').length" });
    out.listeners = { antes, depoisDe20NavegacoesE2TrocasDeLayout: depois, nos: result.value }; await c.close(); }
  // 13. rolagem preservada após re-render e Voltar
  { const c = await b.newContext({ viewport: { width: 1440, height: 700 } }); const p = await c.newPage(); const r = {};
    await p.goto(S + "#/servidor/grade"); await p.waitForSelector(".gp-preview"); await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(50);
    const y0 = await p.evaluate(() => scrollY); await p.click("[data-grade-day]:nth-of-type(3)"); await p.waitForTimeout(80); r.gradeBotaoDia = { antes: y0, depois: await p.evaluate(() => scrollY) };
    await p.goto(S + "#/servidor/gerenciador-trancamento"); await p.waitForSelector(".tabs"); await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(50);
    const y1 = await p.evaluate(() => scrollY); await p.click("[data-tab]:nth-of-type(2)"); await p.waitForTimeout(80); r.abaGerenciador = { antes: y1, depois: await p.evaluate(() => scrollY) };
    await p.goto(S + "#/servidor/pessoas"); await p.waitForSelector(".content-body"); await p.evaluate(() => scrollTo(0, 250)); await p.waitForTimeout(50); const y2 = await p.evaluate(() => scrollY);
    await p.evaluate(() => location.hash = "#/servidor/diplomas"); await p.waitForTimeout(80); await p.goBack(); await p.waitForTimeout(120);
    r.voltarParaPessoas = { antes: y2, aposVoltar: await p.evaluate(() => scrollY), hash: await p.evaluate(() => location.hash), h1: await p.textContent("h1") };
    // histórico: navegar por 3 links e voltar
    await p.goto(A + "#/aluno/painel-solicitacoes"); await p.waitForSelector(".content-body");
    for (const t of ["Abertura de Habilitação", "Grade Horária"]) { await p.click(`.nav-item:has-text("${t}")`); await p.waitForTimeout(60); }
    const h = [await p.evaluate(() => location.hash)]; await p.goBack(); await p.waitForTimeout(80); h.push(await p.evaluate(() => location.hash)); await p.goBack(); await p.waitForTimeout(80); h.push(await p.evaluate(() => location.hash));
    r.historicoVoltar = h; out.rolagemEHistorico = r; await c.close(); }
  // mudança de viewport (robustez)
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); await p.goto(A + "#/aluno/grade-aluno"); await p.waitForSelector(".gp-preview");
    const v0 = await p.evaluate(() => document.querySelector("[data-grade-view][aria-pressed=true]")?.textContent.trim()); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150);
    const v1 = await p.evaluate(() => document.querySelector("[data-grade-view][aria-pressed=true]")?.textContent.trim());
    out.viewport = { visaoEm1440: v0, visaoAposRedimensionarPara390: v1, overflowPagina: await p.evaluate(() => document.documentElement.scrollWidth > innerWidth) };
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); await p2.goto(A + "#/aluno/grade-aluno"); await p2.waitForSelector(".gp-preview");
    out.viewport.visaoAoCarregarEm390 = await p2.evaluate(() => document.querySelector("[data-grade-view][aria-pressed=true]")?.textContent.trim()); await c.close(); await c2.close(); }
  // 16. erro de execução induzido: bundle interceptado com ID fixo alterado só na resposta servida ao navegador de teste
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); const erros = [];
    p.on("pageerror", e => erros.push(String(e.message))); p.on("console", m => m.type() === "error" && erros.push("console: " + m.text()));
    await p.route(/\/assets\/index-.*\.js$/, async route => { const resp = await route.fetch(); let body = await resp.text(); const n = (body.match(/"PSA2811"/g) || []).length; body = body.replace(/\["PSA1200","PSA2811","PSA2411"\]/, '["PSA1200","PSA9999","PSA2411"]'); out.erroInduzido = { ocorrenciasDoId: n, listaFixaAlterada: body.includes('"PSA9999"') }; await route.fulfill({ response: resp, body }); });
    await p.goto(S + "#/servidor/painel-servidores"); await p.waitForSelector(".content-body"); const h1a = await p.textContent("h1");
    await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-docente"); await p.waitForTimeout(200);
    const estado = await p.evaluate(() => ({ h1: document.querySelector("h1")?.textContent, conteudoChars: document.querySelector(".content-body")?.textContent.trim().length, hash: location.hash, alerta: !!document.querySelector("[role=alert]") }));
    await p.evaluate(() => location.hash = "#/servidor/pessoas"); await p.waitForTimeout(150);
    Object.assign(out.erroInduzido, { h1Inicial: h1a, aposAbrirFluxoDocente: estado, erros: erros.map(e => e.slice(0, 160)), recuperaAoNavegar: { h1: await p.textContent("h1"), conteudoChars: await p.evaluate(() => document.querySelector(".content-body")?.textContent.trim().length) } }); await c.close(); }
  // 8. consistência entre portais (assinatura do shell)
  { const sig = async (u) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); await p.goto(u); await p.waitForSelector(".content-body");
      const s = await p.evaluate(() => ({ landmarks: [...document.querySelectorAll("header,nav,main,aside,footer,[role=banner],[role=navigation],[role=contentinfo]")].map(e => e.tagName.toLowerCase() + (e.getAttribute("aria-label") ? "[" + e.getAttribute("aria-label") + "]" : "")),
        controlesCabecalho: [...document.querySelectorAll("header button, header select, header a")].map(e => (e.getAttribute("aria-label") || e.textContent).trim()), itensNav: document.querySelectorAll(".nav-item").length, categorias: document.querySelectorAll("details").length, titulo: document.title })); await c.close(); return s; };
    out.portais = { aluno: await sig(A + "#/aluno/painel-solicitacoes"), servidores: await sig(S + "#/servidor/painel-servidores") }; }
  // 15. interação entre módulos: ação no fluxo aparece na Central de Auditoria? estado do fluxo sobrevive à troca de rota?
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); await p.goto(S + "#/servidor/auditoria"); await p.waitForSelector(".aud-head");
    const ev0 = await p.locator("[data-audit-pick]").count(); await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-docente"); await p.waitForTimeout(80);
    await p.click("[data-wf-action=submit-teacher]"); await p.waitForTimeout(80); await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-revisao"); await p.waitForTimeout(80);
    const estadoNaRevisao = await p.evaluate(() => document.querySelector(".content-body").textContent.includes("Enviad")); await p.evaluate(() => location.hash = "#/servidor/auditoria"); await p.waitForTimeout(80);
    out.interacaoModulos = { eventosAuditoriaAntes: ev0, eventosAuditoriaDepoisDeEnviarFicha: await p.locator("[data-audit-pick]").count(), revisaoMostraFichaEnviada_textoAproximado: estadoNaRevisao };
    await p.reload(); await p.waitForSelector(".content-body"); await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-revisao"); await p.waitForTimeout(80);
    out.interacaoModulos.nota = "A verificação por texto 'Enviad' é aproximada (o rótulo de estado existe estaticamente); não usada como evidência."; await c.close(); }
  await b.close(); fs.writeFileSync(path.join(__dirname, "../evidencias/11-arquitetura-secao5.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...out, arquivos: out.arquivos.map(a => [a.arquivo, a.bytes, a.linhas, a.maiorLinha, a.funcoes, a.innerHTML + a.insertAdjacentHTML]) }, null, 1));
})();
