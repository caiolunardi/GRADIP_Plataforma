// Biblioteca comum dos diagnósticos da auditoria UX (Grok Bot, 13/11/2026).
// Executar com NODE_PATH apontando para um diretório de ferramentas FORA do repositório,
// por exemplo: NODE_PATH=/workspace/gradip-ux/tools/node_modules node 01-axe-responsivo.cjs
// Nenhum script altera src/, public/ ou package.json. Apenas dados fictícios são digitados.
const path = require("path");
const fs = require("fs");
const BASE = {
  aluno: process.env.GRADIP_ALUNO_URL || "http://localhost:4173/",
  servidor: process.env.GRADIP_SERVIDOR_URL || "http://localhost:4174/",
  laboratorio: process.env.GRADIP_LAB_URL || "http://localhost:4175/",
};
const ROTAS = {
  aluno: ["painel-solicitacoes", "abertura-form", "exclusao-form", "trancamento-parcial", "trancamento-total", "colacao-form", "grade-aluno"],
  servidor: ["painel-servidores", "auditoria", "pessoas", "gerenciador-trancamento", "gerenciador-habilitacoes", "diplomas", "estrutura", "grade",
    "fluxo-grade", "fluxo-grade-docente", "fluxo-grade-revisao", "fluxo-grade-consolidacao"],
};
const LARGURAS = [320, 360, 390, 480, 768, 1024, 1440];
const OUT = path.join(__dirname, "..", "evidencias");
function url(portal, id) { return BASE[portal] + "#/" + portal + "/" + id; }
function save(name, data) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1)); }
async function novaPagina(browser, { width = 1440, height = 900, tema = "light", reduced = "no-preference", dsf = 1 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, colorScheme: tema === "system-dark" ? "dark" : "light", reducedMotion: reduced, locale: "pt-BR" });
  await context.addInitScript(t => { try { if (t === "light" || t === "dark") localStorage.setItem("gradip-theme", t); } catch (e) {} }, tema);
  const page = await context.newPage();
  const consoleMsgs = [];
  page.on("console", m => consoleMsgs.push({ type: m.type(), text: m.text().slice(0, 300) }));
  page.on("pageerror", e => consoleMsgs.push({ type: "pageerror", text: String(e).slice(0, 300) }));
  return { context, page, consoleMsgs };
}
async function abrir(page, portal, id) {
  await page.goto(url(portal, id), { waitUntil: "load" });
  await page.waitForSelector(".content-body");
  await page.waitForTimeout(60);
}
// Overflow horizontal da página e elementos que ultrapassam a viewport fora de contêineres roláveis.
async function overflow(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    const ofensores = [];
    const scrollable = el => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX) && p !== document.body && p !== document.documentElement) return true; } return false; };
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > vw + 1 && getComputedStyle(el).position !== "fixed" && !scrollable(el)) {
        ofensores.push((el.id ? "#" + el.id : el.tagName.toLowerCase()) + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + " right=" + Math.round(r.right));
        if (ofensores.length >= 8) break;
      }
    }
    return { vw, sw, pageOverflow: sw > vw + 1, ofensores };
  });
}
module.exports = { BASE, ROTAS, LARGURAS, OUT, url, save, novaPagina, abrir, overflow };
