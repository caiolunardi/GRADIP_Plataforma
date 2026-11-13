// Jornadas ponta a ponta somente com teclado (Tab/Shift+Tab/Enter/Espaço/Escape), dados fictícios.
// Mede: nº de tabulações até cada alvo, onde o foco fica após cada passo, mensagens do toast.
// Uso: NODE_PATH=/workspace/gradip-ux/tools/node_modules node 08-jornadas.cjs
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const A = "http://localhost:4173/", S = "http://localhost:4174/";
async function tabAte(p, pred, max = 250, arg) { for (let i = 1; i <= max; i++) { await p.keyboard.press("Tab"); if (await p.evaluate(pred, arg)) return i; } return -1; }
const foco = p => p.evaluate(() => { const e = document.activeElement; return e ? (e.tagName + (e.className ? "." + String(e.className).split(" ")[0] : "") + " «" + (e.getAttribute("aria-label") || e.textContent || e.value || "").trim().slice(0, 40) + "»") : null; });
const toast = p => p.evaluate(() => { const t = document.getElementById("toast"); return t && !t.hidden ? t.textContent : null; });
(async () => {
  const b = await chromium.launch(); const J = [];
  async function jornada(id, desc, base, rota, passos, largura = 1440) {
    const c = await b.newContext({ viewport: { width: largura, height: 900 } }); const p = await c.newPage(); const log = [];
    await p.goto(base + rota); await p.waitForSelector(".content-body"); let ok = true;
    for (const [nome, fn] of passos) { try { const r = await fn(p); log.push({ passo: nome, ...r, foco: await foco(p), toast: await toast(p) }); if (r && r.falhou) ok = false; } catch (e) { log.push({ passo: nome, erro: String(e.message).split("\n")[0] }); ok = false; break; } }
    J.push({ id, desc, largura, concluida: ok, passos: log }); await c.close();
  }
  // J-A1: abrir pedido de Abertura de Habilitação, consultar ajuda, preencher e simular envio
  await jornada("J-A1", "Aluno: abrir pedido de habilitação, ler ajuda, preencher, simular envio (teclado)", A, "#/aluno/painel-solicitacoes", [
    ["Ir ao link Abertura de Habilitação", async p => { const n = await tabAte(p, () => document.activeElement?.textContent?.includes("Abertura de Habilitação")); await p.keyboard.press("Enter"); await p.waitForTimeout(100); return { tabs: n, h1: await p.textContent("h1"), titulo: await p.title(), falhou: n < 0 }; }],
    ["Abrir Ajuda", async p => { const n = await tabAte(p, () => document.activeElement?.dataset?.action === "open-help"); await p.keyboard.press("Enter"); await p.waitForTimeout(100); return { tabs: n, modal: await p.isVisible("[role=dialog]") }; }],
    ["Fechar Ajuda com Escape", async p => { await p.keyboard.press("Escape"); await p.waitForTimeout(50); return { modal: await p.isVisible("[role=dialog]") }; }],
    ["Preencher 1º campo de texto", async p => { const n = await tabAte(p, () => document.activeElement?.matches("input[type=text],input:not([type])")); await p.keyboard.type("Nome Fictício"); return { tabs: n }; }],
    ["Simular envio", async p => { const n = await tabAte(p, () => document.activeElement?.dataset?.action === "demo-submit"); await p.keyboard.press("Enter"); await p.waitForTimeout(100); return { tabs: n, erroVisivel: await p.evaluate(() => !!document.querySelector("[aria-invalid=true], .field-error")) }; }],
  ]);
  // J-A2: exclusão com linhas repetíveis
  await jornada("J-A2", "Aluno: adicionar 3 disciplinas, remover a 2ª, limpar (teclado)", A, "#/aluno/exclusao-form", [
    ["Adicionar ×3", async p => { const n = await tabAte(p, () => document.activeElement?.dataset?.action === "add-discipline"); const focos = []; for (let i = 0; i < 3; i++) { await p.locator("[data-action=add-discipline]").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(30); focos.push(await foco(p)); } return { tabs: n, focoAposCadaAdicao: focos, rotulos: await p.$$eval(".repeatable-row label, .repeatable-row span", e => e.map(x => x.textContent.trim()).filter(Boolean)) }; }],
    ["Remover a 2ª", async p => { await p.locator("[data-action=remove-row]").nth(1).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(50); return { rotulos: await p.$$eval(".repeatable-row label, .repeatable-row span", e => e.map(x => x.textContent.trim()).filter(Boolean)) }; }],
    ["Limpar prévia", async p => { const n = await tabAte(p, () => /Limpar/.test(document.activeElement?.textContent || "")); await p.keyboard.press("Enter"); await p.waitForTimeout(50); return { tabs: n, confirmacao: await p.isVisible("[role=dialog],[role=alertdialog]"), linhas: await p.locator(".repeatable-row").count() }; }],
  ]);
  // J-A3: grade do aluno em 390 px
  await jornada("J-A3", "Aluno (390 px): consultar grade, escolher cenário fictício, abrir ficha e voltar (teclado)", A, "#/aluno/grade-aluno", [
    ["Selecionar 2026/2 (fictício)", async p => { const n = await tabAte(p, () => document.activeElement?.matches("[data-grade-filter=ref]")); await p.selectOption("[data-grade-filter=ref]", "2026/2"); await p.waitForTimeout(80); return { tabs: n }; }],
    ["Alcançar 1º card de aula", async p => { const n = await tabAte(p, () => document.activeElement?.classList.contains("gp-aula")); return { tabs: n, falhou: n < 0 }; }],
    ["Abrir ficha", async p => { await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { modal: await p.isVisible("[role=dialog]") }; }],
    ["Fechar ficha (Escape)", async p => { await p.keyboard.press("Escape"); await p.waitForTimeout(50); return { modal: await p.isVisible("[role=dialog]") }; }],
  ], 390);
  // J-S1: localizar pessoa
  await jornada("J-S1", "Servidor: abrir categoria, ir a Pessoas, buscar, abrir ficha (teclado)", S, "#/servidor/painel-servidores", [
    ["Abrir categoria que contém Pessoas e entrar", async p => { const sum = await p.evaluate(() => { const a = [...document.querySelectorAll(".nav-item")].find(x => x.textContent.includes("Pessoas")); return a?.closest("details")?.querySelector("summary")?.textContent.trim(); });
      const aberta0 = await p.evaluate(() => [...document.querySelectorAll(".nav-item")].find(x => x.textContent.includes("Pessoas"))?.closest("details")?.open); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab"); const n = await tabAte(p, s => document.activeElement?.tagName === "SUMMARY" && document.activeElement.textContent.trim() === s, 250, sum); if (!aberta0) await p.keyboard.press("Enter");
      const n2 = await tabAte(p, () => document.activeElement?.textContent?.trim().startsWith("Pessoas")); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { categoria: sum, categoriaJaAberta: aberta0, tabsAteCategoria: n, tabsAteLink: n2, h1: await p.textContent("h1") }; }],
    ["Buscar", async p => { const n = await tabAte(p, () => document.activeElement?.matches("input[data-filter], input[type=search], .filters input")); await p.keyboard.type("a"); await p.waitForTimeout(50); return { tabs: n, visiveis: await p.locator("tr[data-searchable]:visible").count() }; }],
    ["Abrir 1ª ficha", async p => { const n = await tabAte(p, () => document.activeElement?.dataset?.action === "person"); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { tabs: n, modal: await p.isVisible("[role=dialog]") }; }],
    ["Fechar (Escape)", async p => { await p.keyboard.press("Escape"); return {}; }],
  ]);
  // J-S3: fluxo da grade ponta a ponta
  await jornada("J-S3", "Servidor: fluxo da grade — docente salva rascunho, envia; conferência pede ajustes/marca revisado; consolidação devolve e marca pronto", S, "#/servidor/fluxo-grade-docente", [
    ["Salvar rascunho", async p => { await p.locator("[data-wf-action=save-draft]").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return {}; }],
    ["Enviar", async p => { await p.locator("[data-wf-action=submit-teacher]").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { hash: await p.evaluate(() => location.hash) }; }],
    ["Ir à conferência", async p => { await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-revisao"); await p.waitForTimeout(80); return { acoes: await p.$$eval("[data-wf-action]", e => [...new Set(e.map(x => x.dataset.wfAction))]) }; }],
    ["Pedir ajustes", async p => { const l = p.locator("[data-wf-action=request-changes]"); if (!(await l.count())) return { ausente: true }; await l.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return {}; }],
    ["Marcar revisado", async p => { const l = p.locator("[data-wf-action=mark-reviewed]"); if (!(await l.count())) return { ausente: true }; await l.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return {}; }],
    ["Ir à consolidação", async p => { await p.evaluate(() => location.hash = "#/servidor/fluxo-grade-consolidacao"); await p.waitForTimeout(80); return { acoes: await p.$$eval("[data-wf-action]", e => [...new Set(e.map(x => x.dataset.wfAction))]) }; }],
    ["Devolver departamento", async p => { const l = p.locator("[data-wf-action=return-dept]"); if (!(await l.count())) return { ausente: true }; await l.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { confirmacao: await p.isVisible("[role=dialog],[role=alertdialog]") }; }],
    ["Marcar pronto", async p => { const l = p.locator("[data-wf-action=ready-dept]"); if (!(await l.count())) return { ausente: true }; await l.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { confirmacao: await p.isVisible("[role=dialog],[role=alertdialog]") }; }],
  ]);
  // J-S4: auditoria
  await jornada("J-S4", "Servidor: auditoria — buscar, detalhar, executar ação demonstrativa (teclado)", S, "#/servidor/auditoria", [
    ["Busca", async p => { const n = await tabAte(p, () => document.activeElement?.matches("input[type=search], .aud-filters input, input")); await p.keyboard.type("a"); await p.waitForTimeout(60); return { tabs: n }; }],
    ["Detalhar 1º", async p => { const n = await tabAte(p, () => /Detalhar/.test(document.activeElement?.textContent || "")); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { tabs: n }; }],
    ["Ação demonstrativa", async p => { const l = p.locator("[data-audit-action]"); if (!(await l.count())) return { ausente: true }; await l.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); return { confirmacao: await p.isVisible("[role=dialog],[role=alertdialog]") }; }],
  ]);
  await b.close(); fs.writeFileSync(path.join(__dirname, "../evidencias/08-jornadas.json"), JSON.stringify(J, null, 1));
  for (const j of J) { console.log("\n" + j.id, j.concluida ? "CONCLUÍDA" : "INTERROMPIDA", "-", j.desc); for (const s of j.passos) console.log("  ", JSON.stringify(s)); }
})();
