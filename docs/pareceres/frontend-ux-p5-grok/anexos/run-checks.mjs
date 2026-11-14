// Checagens sintéticas do parecer P5 (Grok Bot). Apenas fixtures inertes, sem rede, sem dados reais.
import { chromium } from "./node_modules/playwright-core/index.mjs";
import { readFileSync } from "node:fs";
import { esc, safeHtml } from "./escape-d5465e3.mjs";
const axeSrc = readFileSync("./node_modules/axe-core/axe.min.js","utf8");
const out = {};
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 320, height: 860 } });
const page = await ctx.newPage();
const render = async (html) => { await page.setContent(`<!doctype html><html lang="pt-BR"><body>${html}</body></html>`); };

// CHK-01 esc/safeHtml por contexto
const M = 'MARCADOR-INERTE';
const cases = {
  texto: `<p id="t">${esc(`<b data-m="${M}">x</b>`)}</p>`,
  atrAspasDuplas: `<span id="t" title="${esc(`" data-injetado="${M}`)}">x</span>`,
  atrAspasSimples: `<span id="t" title='${esc(`' data-injetado='${M}`)}'>x</span>`,
  atrSemAspas: `<span id="t" title=${esc(`x data-injetado=${M}`)}>x</span>`,
  hrefEsquema: `<a id="t" href="${esc("javascript:void(0)")}">link</a>`,
  nomeDeAtributo: safeHtml`<span id="t" ${"data-injetado"}="v">x</span>`.replace(/&quot;/g,'"'),
  composicaoAninhada: safeHtml`<p id="t">${safeHtml`<b>confiavel</b>`}</p>`,
};
out.CHK01 = {};
for (const [k, html] of Object.entries(cases)) {
  await render(html);
  out.CHK01[k] = await page.evaluate((M) => {
    const t = document.getElementById("t");
    return {
      elementoComMarcador: !!document.querySelector(`[data-m="${M}"]`),
      atributoInjetado: !!document.querySelector("[data-injetado]"),
      href: t?.getAttribute("href") ?? null,
      textoVisivel: t?.textContent ?? null,
      filhosElemento: t ? t.children.length : null,
    };
  }, M);
}
// nome de atributo: interpolação literal na posição de nome (sem escape efetivo de nome)
await render(`<span id="t" ${esc("data-injetado")}="v">x</span>`);
out.CHK01.nomeDeAtributoEsc = await page.evaluate(() => !!document.querySelector("[data-injetado]"));
// seletor CSS montado com valor escapado para HTML
await render(`<span id="t" data-id="${esc('a"]')}">x</span>`);
out.CHK01.seletorCss = await page.evaluate(() => { const v = document.getElementById("t").dataset.id; try { document.querySelector(`[data-id="${v}"]`); return "sem erro"; } catch (e) { return "SyntaxError: " + e.name; } });
out.CHK01.seletorCssComCSSescape = await page.evaluate(() => { const v = document.getElementById("t").dataset.id; return !!document.querySelector(`[data-id="${CSS.escape(v)}"]`); });

// CHK-02 Exemplo B adaptado a fixtures
const table = (cols, clip=false) => `<table style="width:670px;border-collapse:collapse"><caption>Fixture</caption><thead><tr>${Array.from({length:cols},(_,i)=>`<th scope="col">C${i}</th>`).join("")}</tr></thead><tbody><tr>${Array.from({length:cols},(_,i)=>`<td id="c${i}" style="${clip&&i===cols-1?'max-width:20px;overflow:hidden;white-space:nowrap':''}">${i===cols-1?'ULTIMO-VALOR-COMPLETO-SINTETICO':'v'+i}</td>`).join("")}</tr></tbody></table>`;
const exB = async () => {
  const d = await page.locator("[data-test='table-scroll']").evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  const o = await page.evaluate(() => ({ html: document.documentElement.scrollWidth, body: document.body.scrollWidth, viewport: document.documentElement.clientWidth }));
  await page.locator("[data-test='table-scroll']").evaluate(el => { el.scrollLeft = el.scrollWidth; });
  const sl = await page.locator("[data-test='table-scroll']").evaluate(el => el.scrollLeft);
  return { passaExemploB: d.scroll > d.client && Math.max(o.html, o.body) - o.viewport <= 2 && sl > 0, scrollLeftApos: sl, d, o };
};
const axeRun = async (rules) => { await page.addScriptTag({ content: axeSrc }); return page.evaluate(async (rules) => { const r = await axe.run(document, { runOnly: { type: "rule", values: rules } }); return r.violations.map(v => v.id); }, rules); };
const fixtures = {
  B1_wrapperNomeadoFocavel: `<div data-test="table-scroll" role="region" aria-label="Tabela sintética" tabindex="0" style="overflow-x:auto;max-width:100%">${table(8)}</div>`,
  B3_ultimaColunaCortada: `<div data-test="table-scroll" role="region" aria-label="Tabela sintética" tabindex="0" style="overflow-x:auto;max-width:100%">${table(8,true)}</div>`,
  B2_semFocoSemConteudoFocavel: `<div data-test="table-scroll" style="overflow-x:auto;max-width:100%">${table(8)}</div>`,
  B4_rtl: `<div dir="rtl"><div data-test="table-scroll" role="region" aria-label="Tabela" tabindex="0" style="overflow-x:auto;max-width:100%">${table(8)}</div></div>`,
};
out.CHK02 = {};
for (const [k, html] of Object.entries(fixtures)) {
  await render(html);
  const r = await exB();
  r.axe = await axeRun(["scrollable-region-focusable"]);
  r.ultimaCelulaCortada = await page.evaluate(() => { const c = document.querySelector("tbody td:last-child"); return c.scrollWidth > c.clientWidth; });
  // teclado: Tab até o wrapper e ArrowRight
  await page.evaluate(() => { document.querySelector("[data-test='table-scroll']").scrollLeft = 0; document.activeElement?.blur(); });
  await page.keyboard.press("Tab");
  const focado = await page.evaluate(() => document.activeElement?.getAttribute("data-test") === "table-scroll");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(800);
  r.teclado = { wrapperRecebeFoco: focado, scrollLeftAposSetas: await page.locator("[data-test='table-scroll']").evaluate(el => el.scrollLeft) };
  out.CHK02[k] = r;
}

// CHK-03 Exemplo C adaptado
const naive = `<button id="fundo1">Fundo antes</button><button id="ajuda">Ajuda</button><button id="fundo2">Fundo depois</button>
<div id="dlg" role="dialog" aria-modal="true" aria-label="Ajuda sintética" hidden><button id="d1">Ação</button><button id="d2">Fechar</button></div>
<script>
const o=document.getElementById('ajuda'),d=document.getElementById('dlg');
o.onclick=()=>{d.hidden=false;document.getElementById('d1').focus();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!d.hidden){d.hidden=true;o.focus();}});
</script>`;
await render(naive);
const exC = async () => { const opener = page.getByRole("button", { name: "Ajuda" }); await opener.click(); const dialog = page.getByRole("dialog"); const vis = await dialog.isVisible(); await page.keyboard.press("Escape"); return vis && !(await dialog.isVisible()) && await opener.evaluate(el => el === document.activeElement); };
out.CHK03 = { naive_passaExemploC: await exC() };
await page.getByRole("button", { name: "Ajuda" }).click();
await page.keyboard.press("Shift+Tab");
out.CHK03.naive_focoAposShiftTabNoPrimeiro = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
out.CHK03.naive_fundoInerte = await page.evaluate(() => document.getElementById("fundo1").inert || document.getElementById("fundo1").closest("[inert]") !== null);
await render(`<button id="fundo1">Fundo antes</button><button id="ajuda">Ajuda</button><dialog id="nd" aria-label="Ajuda nativa"><button id="d1">Ação</button><button id="d2">Fechar</button></dialog>
<script>document.getElementById('ajuda').onclick=()=>document.getElementById('nd').showModal();</script>`);
await page.getByRole("button", { name: "Ajuda" }).click();
const seq = [];
for (let i = 0; i < 4; i++) { await page.keyboard.press("Tab"); seq.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)); }
const seqS = []; await page.evaluate(()=>document.getElementById('d1').focus());
for (let i = 0; i < 3; i++) { await page.keyboard.press("Shift+Tab"); seqS.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)); }
out.CHK03.nativo_sequenciaShiftTab = seqS;
out.CHK03.nativo_fundoAlcancado = [...seq,...seqS].includes('fundo1')||[...seq,...seqS].includes('ajuda');
out.CHK03.nativo_sequenciaTab = seq;
await page.keyboard.press("Escape");
out.CHK03.nativo_fechouEsc = await page.evaluate(() => !document.getElementById("nd").open);
out.CHK03.nativo_focoRetorno = await page.evaluate(() => document.activeElement?.id);

// CHK-04 região viva dentro de contêiner inert
await render(`<div id="app"><main><p>conteúdo</p></main><div id="toast" role="status" aria-live="polite">Mensagem sintética</div></div><div id="ov" role="dialog" aria-label="Dlg"><button>OK</button></div>`);
const cdp = await ctx.newCDPSession(page);
const ax = async () => { const { nodes } = await cdp.send("Accessibility.getFullAXTree"); const n = nodes.find(n => (n.role?.value === "status")); return n ? { presente: true, ignored: n.ignored } : { presente: false }; };
out.CHK04 = { antesInert: await ax() };
await page.evaluate(() => { document.getElementById("app").inert = true; });
out.CHK04.comAppInert = await ax();

// CHK-05 efeitos colaterais de contain:layout paint em descendente fixed (tooltip/popover)
for (const contain of ["none", "layout paint"]) {
  await render(`<div id="w" style="overflow-x:auto;width:200px;height:80px;contain:${contain};margin-top:200px"><div style="width:600px">largo</div><div id="tip" style="position:fixed;top:10px;left:10px;width:100px;height:20px;background:#000">tip</div></div>`);
  out["CHK05_contain_" + contain.replace(" ", "_")] = await page.evaluate(() => { const r = document.getElementById("tip").getBoundingClientRect(); return { tipTopViewport: Math.round(r.top), tipVisivelNoTopoDaViewport: r.top < 50 }; });
}
out.ambiente = { chromium: browser.version(), playwrightCore: "1.65.0", node: process.version };
await browser.close();
console.log(JSON.stringify(out, null, 1));
