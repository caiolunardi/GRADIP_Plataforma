// Varredura axe-core (WCAG 2.0/2.1/2.2 A/AA + best-practice) e overflow horizontal
// em todas as rotas dos dois portais × 7 larguras × temas claro/escuro, mais estados internos.
const { chromium } = require("playwright");
const { AxeBuilder } = require("@axe-core/playwright");
const { ROTAS, LARGURAS, save, novaPagina, abrir, overflow } = require("./lib.cjs");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"];
// Estados adicionais: [portal, rota, descrição, ação]
const ESTADOS = [
  ["servidor", "gerenciador-trancamento", "aba Concluídos", p => p.click("[data-tab=concluidos]")],
  ["servidor", "gerenciador-trancamento", "aba Relatórios", p => p.click("[data-tab=relatorios]")],
  ["servidor", "diplomas", "aba Emissão", p => p.click("[data-tab=emissao]")],
  ["servidor", "estrutura", "aba Preparação", p => p.click("[data-tab=preparacao]")],
  ["servidor", "grade", "modo Agenda", p => p.click("[data-grade-view=agenda]")],
  ["servidor", "grade", "modo Mapa de calor + célula", async p => { await p.click("[data-grade-view=calor]"); await p.click("[data-grade-heat]"); }],
  ["aluno", "grade-aluno", "2026/2 fictício, modo Semana, Todos", async p => { await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.click("[data-grade-view=semana]"); await p.click("[data-grade-semester=todos]"); }],
  ["aluno", "grade-aluno", "modal da disciplina", p => p.click(".gp-preview[data-visual] .gp-aula >> visible=true")],
  ["servidor", "pessoas", "modal Ficha de pessoa", p => p.click("button[data-action=person]")],
  ["aluno", "abertura-form", "modal de Ajuda", p => p.click("[data-action=open-help]")],
  ["servidor", "painel-servidores", "modal Demonstração", p => p.click(".action-grid [data-action=demo]")],
  ["servidor", "painel-servidores", "modo Abas", p => p.click("[data-action=toggle-layout]")],
  ["servidor", "auditoria", "filtro sem resultado", p => p.fill("#aud-busca", "zzzz-inexistente")],
  ["servidor", "pessoas", "filtro sem resultado", p => p.fill("[data-filter]", "zzzz-inexistente")],
  ["aluno", "exclusao-form", "linha repetível adicionada", p => p.click("[data-action=add-discipline]")],
];
function resumo(results) {
  return results.violations.map(v => ({ id: v.id, impact: v.impact, tags: v.tags.filter(t => /wcag|best/.test(t)), nodes: v.nodes.length,
    alvos: v.nodes.slice(0, 6).map(n => n.target.join(" ")), resumo: (v.nodes[0]?.failureSummary || "").split("\n").slice(0, 3).join(" | ").slice(0, 400) }));
}
(async () => {
  const browser = await chromium.launch();
  const out = { meta: { data: new Date().toISOString(), tags: TAGS, axe: require("axe-core/package.json").version, playwright: require("playwright/package.json").version, chromium: browser.version() }, rotas: [], estados: [] };
  for (const portal of Object.keys(ROTAS)) for (const id of ROTAS[portal]) for (const tema of ["light", "dark"]) for (const w of LARGURAS) {
    const { context, page, consoleMsgs } = await novaPagina(browser, { width: w, height: 800, tema });
    await abrir(page, portal, id);
    const ax = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const ov = await overflow(page);
    out.rotas.push({ portal, id, tema, largura: w, violacoes: resumo(ax), incompletos: ax.incomplete.map(v => ({ id: v.id, nodes: v.nodes.length })), overflow: ov, console: consoleMsgs });
    await context.close();
  }
  for (const [portal, id, desc, acao] of ESTADOS) for (const tema of ["light", "dark"]) for (const w of [390, 1440]) {
    const { context, page, consoleMsgs } = await novaPagina(browser, { width: w, height: 800, tema });
    await abrir(page, portal, id);
    let erro = null;
    try { await acao(page); await page.waitForTimeout(350); } catch (e) { erro = String(e).slice(0, 200); }
    const ax = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    out.estados.push({ portal, id, estado: desc, tema, largura: w, erro, violacoes: resumo(ax), overflow: await overflow(page), console: consoleMsgs });
    await context.close();
  }
  await browser.close();
  save("01-axe-responsivo.json", out);
  // Resumo agregado por regra
  const agg = {};
  for (const r of [...out.rotas, ...out.estados]) for (const v of r.violacoes) {
    const k = v.id; agg[k] = agg[k] || { impact: v.impact, tags: v.tags, execucoes: 0, nodes: 0, rotas: new Set() };
    agg[k].execucoes++; agg[k].nodes += v.nodes; agg[k].rotas.add(r.portal + "/" + r.id + (r.estado ? " [" + r.estado + "]" : "") + " " + r.tema);
  }
  const ag = Object.fromEntries(Object.entries(agg).map(([k, v]) => [k, { ...v, rotas: [...v.rotas].sort() }]));
  const ovf = out.rotas.filter(r => r.overflow.pageOverflow).map(r => r.portal + "/" + r.id + " " + r.tema + " " + r.largura + " sw=" + r.overflow.sw + " " + r.overflow.ofensores.join(";"));
  const cons = [...out.rotas, ...out.estados].flatMap(r => r.console.filter(c => c.type === "error" || c.type === "pageerror" || c.type === "warning").map(c => r.portal + "/" + r.id + ": " + c.type + " " + c.text));
  save("01-axe-resumo.json", { meta: out.meta, execucoesRotas: out.rotas.length, execucoesEstados: out.estados.length, errosEstados: out.estados.filter(e => e.erro).map(e => e.id + " " + e.estado + " " + e.erro), regras: ag, overflowPagina: ovf, consoleErros: [...new Set(cons)] });
  console.log("rotas", out.rotas.length, "estados", out.estados.length);
  for (const [k, v] of Object.entries(ag)) console.log(k, v.impact, "exec=" + v.execucoes, "nodes=" + v.nodes, "rotasDistintas=" + v.rotas.length);
  console.log("overflow de página:", ovf.length); ovf.slice(0, 40).forEach(x => console.log("  ", x));
  console.log("console:", [...new Set(cons)].slice(0, 20));
})();
