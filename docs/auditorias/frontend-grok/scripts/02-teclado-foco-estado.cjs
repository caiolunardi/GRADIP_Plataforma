// Testes comportamentais (teclado, foco, SPA, modais, abas, formulários, rotas, tema, movimento).
// Cada teste registra: id, descrição, passos, observado e veredito (OK/FALHA/OBS).
const { chromium } = require("playwright");
const { BASE, url, save, novaPagina, abrir } = require("./lib.cjs");
const T = [];
function reg(id, desc, observado, veredito) { T.push({ id, desc, observado, veredito }); console.log(veredito.padEnd(6), id, "-", desc, "=>", JSON.stringify(observado).slice(0, 260)); }
const ativo = p => p.evaluate(() => { const a = document.activeElement; if (!a) return null; return { tag: a.tagName, id: a.id || null, cls: (a.className && typeof a.className === "string") ? a.className.slice(0, 60) : null, texto: (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 50), dentroModal: !!a.closest(".modal-dialog"), conectado: a.isConnected }; });
const focoVisivel = p => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, boxShadow: s.boxShadow !== "none" }; });
(async () => {
  const browser = await chromium.launch();
  let ctx, page;
  const nova = async (o) => { if (ctx) await ctx.close(); ({ context: ctx, page } = await novaPagina(browser, o)); return page; };

  // K01 skip link
  await nova({ width: 1440 }); await abrir(page, "aluno", "painel-solicitacoes");
  await page.keyboard.press("Tab"); const k1a = await ativo(page);
  await page.keyboard.press("Enter"); const k1b = await ativo(page);
  reg("K01", "Primeiro Tab alcança o skip link e Enter leva o foco ao <main>", { primeiro: k1a, aposEnter: k1b }, k1a?.texto.includes("Pular") && k1b?.id === "main-content" ? "OK" : "FALHA");

  // K02 ordem de tabulação e foco visível (primeiras 45 paradas) nos dois portais
  for (const [portal, id] of [["aluno", "abertura-form"], ["servidor", "fluxo-grade-docente"], ["servidor", "auditoria"], ["aluno", "grade-aluno"]]) {
    await nova({ width: 1440 }); await abrir(page, portal, id);
    const paradas = []; let semFoco = 0;
    for (let i = 0; i < 45; i++) { await page.keyboard.press("Tab"); const a = await ativo(page); const f = await focoVisivel(page);
      const vis = f && ((f.outlineStyle !== "none" && parseFloat(f.outlineWidth) >= 2) || f.boxShadow);
      if (!vis) semFoco++; paradas.push((a?.tag || "") + ":" + (a?.texto || "") + (vis ? "" : " [SEM INDICADOR]")); }
    reg("K02-" + portal + "-" + id, "45 paradas de Tab com indicador de foco calculado (outline≥2px ou box-shadow)", { semIndicador: semFoco, amostra: paradas.slice(0, 45) }, semFoco ? "FALHA" : "OK");
  }

  // K03 navegação SPA por card do conteúdo: destino do foco, título do documento
  await nova({ width: 1440 }); await abrir(page, "aluno", "painel-solicitacoes");
  const t0 = await page.title(); await page.focus(".module-tile"); await page.keyboard.press("Enter"); await page.waitForTimeout(150);
  reg("K03", "Ativar card de módulo (conteúdo) por teclado: foco após navegação SPA e title", { foco: await ativo(page), h1: await page.textContent("h1"), titleAntes: t0, titleDepois: await page.title(), hash: await page.evaluate(() => location.hash) }, "OBS");
  await page.keyboard.press("Tab"); reg("K03b", "Tab seguinte após navegação por card", { foco: await ativo(page) }, "OBS");

  // K04 navegação pela sidebar
  await nova({ width: 1440 }); await abrir(page, "servidor", "painel-servidores");
  await page.click("details[data-nav-section=atendimento] > summary"); await page.waitForTimeout(60);
  await page.focus("a.nav-item[href='#/servidor/pessoas']"); await page.keyboard.press("Enter"); await page.waitForTimeout(150);
  reg("K04", "Ativar link da sidebar: foco permanece no link? h1 e title", { foco: await ativo(page), h1: await page.textContent("h1"), title: await page.title() }, "OBS");

  // K05 abas role=tablist
  await nova({ width: 1440 }); await abrir(page, "servidor", "gerenciador-trancamento");
  await page.focus("[data-tab=concluidos]"); await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  const k5a = await ativo(page);
  await page.focus("[role=tab][aria-selected=true]"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(100);
  const k5b = await page.evaluate(() => ({ selecionada: document.querySelector("[role=tab][aria-selected=true]")?.textContent, foco: document.activeElement?.textContent, tabindex: [...document.querySelectorAll("[role=tab]")].map(t => t.getAttribute("tabindex")), controls: [...document.querySelectorAll("[role=tab]")].map(t => t.getAttribute("aria-controls")), tabpanels: document.querySelectorAll("[role=tabpanel]").length }));
  reg("K05", "Abas: foco após Enter numa aba; setas; roving tabindex; tabpanel", { focoAposEnter: k5a, aposSetaDireita: k5b }, (k5a?.tag === "BODY" || k5b.tabpanels === 0) ? "FALHA" : "OK");

  // K06 botões de filtro da grade (semestre, dia, modo) — foco após re-renderização
  await nova({ width: 1440 }); await abrir(page, "aluno", "grade-aluno");
  const r6 = {};
  for (const sel of ["[data-grade-semester='3']", "[data-grade-day='Terça']", "[data-grade-view='agenda']", "[data-grade-view='calor']"]) {
    await page.focus(sel); await page.keyboard.press("Enter"); await page.waitForTimeout(80); r6[sel] = await ativo(page); }
  await page.focus("[data-grade-heat]"); await page.keyboard.press("Enter"); await page.waitForTimeout(80); r6["[data-grade-heat]"] = await ativo(page);
  await page.selectOption("[data-grade-filter=tipo]", "Eletiva"); await page.waitForTimeout(80); r6["select natureza (change)"] = await ativo(page);
  reg("K06", "Grade: foco após Enter em semestre/dia/modo/célula e após change no select", r6, Object.values(r6).some(a => a?.tag === "BODY") ? "FALHA" : "OK");

  // K07 modal de ajuda: foco inicial, contenção, ESC, retorno, scroll lock, inert
  await nova({ width: 1440 }); await abrir(page, "aluno", "abertura-form");
  await page.focus("[data-action=open-help]"); await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  const k7a = await ativo(page); const fora = [];
  for (let i = 0; i < 8; i++) { await page.keyboard.press("Tab"); const a = await ativo(page); fora.push(a.dentroModal ? "dentro" : "FORA:" + a.tag + ":" + a.texto); }
  const k7lock = await page.evaluate(() => ({ bodyOverflow: getComputedStyle(document.body).overflow, htmlOverflow: getComputedStyle(document.documentElement).overflow, shellInert: document.querySelector(".app-shell").inert, shellAriaHidden: document.querySelector(".app-shell").getAttribute("aria-hidden") }));
  await page.keyboard.press("Escape"); await page.waitForTimeout(80);
  const k7b = { aberto: await page.$(".modal-backdrop") !== null, foco: await ativo(page) };
  reg("K07", "Modal de Ajuda: foco inicial, 8 Tabs (contenção), bloqueio de rolagem/inert, ESC e retorno do foco", { focoInicial: k7a, tabs: fora, bloqueio: k7lock, aposEsc: k7b }, fora.some(x => x.startsWith("FORA")) ? "FALHA" : "OK");

  // K08 modal de disciplina: abertura por teclado, retorno
  await nova({ width: 1440 }); await abrir(page, "aluno", "grade-aluno");
  await page.selectOption("[data-grade-filter=ref]", "2026/2"); await page.waitForTimeout(80);
  await page.focus(".gp-semanal .gp-aula"); await page.keyboard.press("Enter"); await page.waitForTimeout(350);
  const k8a = await ativo(page); const nomeDialog = await page.evaluate(() => { const d = document.querySelector("[role=dialog]"); return d && (d.getAttribute("aria-labelledby") ? document.getElementById(d.getAttribute("aria-labelledby"))?.textContent : d.getAttribute("aria-label")); });
  await page.keyboard.press("Escape"); await page.waitForTimeout(80);
  reg("K08", "Modal da disciplina: foco inicial, nome acessível e retorno após ESC", { focoInicial: k8a, nomeDialog, retorno: await ativo(page) }, "OBS");

  // K09 clique no backdrop fecha; clique dentro não fecha
  await page.click(".gp-semanal .gp-aula"); await page.waitForTimeout(300);
  await page.mouse.click(5, 5); await page.waitForTimeout(80);
  reg("K09", "Clique no backdrop (5,5) fecha o modal", { aberto: await page.$(".modal-backdrop") !== null }, (await page.$(".modal-backdrop")) ? "FALHA" : "OK");

  // K10 formulário: obrigatórios, validação, envio simulado
  await nova({ width: 1440 }); await abrir(page, "aluno", "abertura-form");
  const k10 = await page.evaluate(() => ({ required: document.querySelectorAll("#demo-form [required]").length, ariaRequired: document.querySelectorAll("#demo-form [aria-required]").length, describedby: document.querySelectorAll("#demo-form [aria-describedby]").length, rotulosComAsterisco: [...document.querySelectorAll("#demo-form label")].filter(l => l.textContent.includes("*")).length, legendaAsterisco: /\*\s*(=|indica|obrigat)/i.test(document.querySelector("#demo-form").textContent), novalidate: document.querySelector("#demo-form").noValidate, autocomplete: [...document.querySelectorAll("#demo-form input")].map(i => i.autocomplete).filter(Boolean).length }));
  await page.click("[data-action=demo-submit]"); await page.waitForTimeout(100);
  k10.toastComCamposVazios = await page.textContent("#toast"); k10.invalidos = await page.$$eval("[aria-invalid=true]", x => x.length);
  reg("K10", "Formulário Abertura: marcação de obrigatórios, associação de dicas e envio simulado com campos vazios", k10, (k10.required + k10.ariaRequired === 0) ? "FALHA" : "OK");

  // K11 perda de dados ao navegar e voltar
  await page.fill("#campo-abertura-form-2-0", "Pessoa Fictícia Teste"); await page.check("#demo-form input[type=checkbox]");
  await page.click("a.nav-item[href='#/aluno/exclusao-form']"); await page.waitForTimeout(100);
  await page.goBack(); await page.waitForTimeout(150);
  reg("K11", "Preencher Nome (fictício), navegar para outro formulário e voltar (Voltar do navegador)", { valorAposVoltar: await page.inputValue("#campo-abertura-form-2-0"), checkboxAposVoltar: await page.isChecked("#demo-form input[type=checkbox]"), avisoAntesDeSair: false }, (await page.inputValue("#campo-abertura-form-2-0")) ? "OK" : "FALHA");

  // K12 Limpar prévia sem confirmação
  await page.fill("#campo-abertura-form-2-0", "Pessoa Fictícia Teste"); await page.click("[data-action=reset-form]"); await page.waitForTimeout(80);
  reg("K12", "Limpar prévia com dado digitado: confirmação/desfazer", { valor: await page.inputValue("#campo-abertura-form-2-0"), toast: await page.textContent("#toast"), dialogoConfirmacao: false }, "OBS");

  // K13 linhas repetíveis
  await nova({ width: 1440 }); await abrir(page, "aluno", "exclusao-form");
  await page.click("[data-action=add-discipline]"); await page.click("[data-action=add-discipline]");
  await page.focus(".repeatable-row:first-child [data-action=remove-row]"); await page.keyboard.press("Enter"); await page.waitForTimeout(60);
  const k13foco = await ativo(page); await page.click("[data-action=add-discipline]");
  const k13 = await page.evaluate(() => [...document.querySelectorAll(".repeatable-row")].map(r => ({ rotuloVisivel: r.querySelector("label").firstChild.textContent, nomeAcessivel: r.querySelector("input").getAttribute("aria-label") })));
  reg("K13", "Linhas repetíveis: adicionar 2, remover a 1ª por teclado, adicionar outra", { focoAposRemover: k13foco, linhas: k13 }, k13foco?.tag === "BODY" ? "FALHA" : "OK");

  // K14 etapas do formulário: botão de etapa move foco?
  await nova({ width: 1440 }); await abrir(page, "aluno", "trancamento-parcial");
  await page.focus(".form-progress button:nth-child(4)"); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
  const k14 = { foco: await ativo(page), topoSecao: await page.evaluate(() => Math.round(document.getElementById("sec-3").getBoundingClientRect().top)), ariaCurrent: await page.$$eval(".form-progress [aria-current]", x => x.length) };
  reg("K14", "Indicador de etapas: Enter na 4ª etapa rola até a seção; foco e etapa atual", k14, "OBS");

  // K15 filtros sem resultado (estado vazio)
  const r15 = {};
  for (const [portal, id, sel] of [["servidor", "pessoas", "[data-filter]"], ["servidor", "painel-servidores", "[data-filter]"], ["servidor", "gerenciador-trancamento", "[data-filter]"], ["servidor", "estrutura", "[data-filter]"], ["servidor", "fluxo-grade", "[data-wf-search]"], ["servidor", "auditoria", "#aud-busca"]]) {
    await nova({ width: 1440 }); await abrir(page, portal, id); await page.fill(sel, "zzzz-inexistente"); await page.waitForTimeout(80);
    r15[portal + "/" + id] = await page.evaluate(() => { const vis = [...document.querySelectorAll(".no-filter-results,.aud-empty,.gp-vazio")].filter(e => !e.hidden && e.offsetParent !== null).map(e => e.textContent.trim()); return { mensagemVazia: vis[0] || null, linhasVisiveis: [...document.querySelectorAll(".content-body tbody tr, .content-body .module-tile")].filter(e => !e.hidden && e.offsetParent !== null).length }; });
  }
  reg("K15", "Filtro textual sem correspondência: mensagem de estado vazio por página", r15, Object.values(r15).some(v => !v.mensagemVazia) ? "FALHA" : "OK");

  // K16 filtros sem efeito (Estrutura: Habilitação/Obrigatoriedade; Diplomas: colação)
  await nova({ width: 1440 }); await abrir(page, "servidor", "estrutura");
  const antes = await page.$$eval(".content-body tbody tr:not([hidden])", x => x.length);
  await page.selectOption(".filters label:nth-child(3) select", "Optativa"); await page.waitForTimeout(80);
  const depois = await page.$$eval(".content-body tbody tr:not([hidden])", x => x.length);
  reg("K16", "Estrutura Curricular: select 'Obrigatoriedade = Optativa' altera a tabela?", { linhasAntes: antes, linhasDepois: depois }, antes === depois ? "FALHA" : "OK");

  // K17 Auditoria: digitação rápida na busca preserva foco e valor; Detalhar move foco?
  await nova({ width: 1440 }); await abrir(page, "servidor", "auditoria");
  await page.focus("#aud-busca"); await page.keyboard.type("PEDIDO.SALVAR", { delay: 5 });
  const k17a = { valor: await page.inputValue("#aud-busca"), foco: await ativo(page), linhas: await page.$$eval(".aud-table tbody tr", x => x.length) };
  await page.fill("#aud-busca", ""); await page.dispatchEvent("#aud-busca", "input");
  await page.focus(".aud-link"); await page.keyboard.press("Enter"); await page.waitForTimeout(60);
  const k17b = await ativo(page);
  reg("K17", "Auditoria: digitação rápida na busca (valor/foco) e foco após 'Detalhar'", { busca: k17a, focoAposDetalhar: k17b }, k17b?.tag === "BODY" ? "FALHA" : "OK");
  const k17c = await page.evaluate(() => ({ live: document.querySelectorAll(".aud-detail[aria-live], .aud-side [aria-live]").length, nomeBotoes: [...new Set([...document.querySelectorAll(".aud-link")].map(b => b.textContent))] }));
  reg("K17b", "Auditoria: botões 'Detalhar' têm nome distinto? painel de detalhe anuncia mudança?", k17c, k17c.nomeBotoes.length === 1 ? "FALHA" : "OK");

  // K18 fluxo docente: fictício inválido e válido; duplo envio; foco
  await nova({ width: 1440 }); await abrir(page, "servidor", "fluxo-grade-docente");
  await page.fill("#wf-docente-form [name=vagas]", "-5"); await page.click("[data-wf-action=submit-teacher]"); await page.waitForTimeout(80);
  const k18a = { toast: await page.textContent("#toast"), campoInvalidoMarcado: await page.$$eval("#wf-docente-form [aria-invalid]", x => x.length), valorPreservado: await page.inputValue("#wf-docente-form [name=vagas]") };
  await page.fill("#wf-docente-form [name=vagas]", "40"); await page.fill("#wf-docente-form [name=docente]", "Docente Fictício Z");
  await page.click("[data-wf-action=submit-teacher]"); await page.waitForTimeout(40); const k18foco = await ativo(page);
  await page.click("[data-wf-action=submit-teacher]"); await page.waitForTimeout(80);
  const k18b = { toast: await page.textContent("#toast"), foco: k18foco, estado: await page.textContent(".wf-course[aria-pressed=true] + .wf-course-meta") };
  reg("K18", "Ficha docente fictícia: vagas=-5 (erro), depois válida + envio duplo", { invalido: k18a, valido: k18b }, k18a.campoInvalidoMarcado === 0 ? "FALHA" : "OK");
  // XSS sintético no campo docente → renderizado como texto?
  await page.fill("#wf-docente-form [name=docente]", "<img src=x onerror=window.__xss=1>Fictício"); await page.click("[data-wf-action=save-draft]"); await page.waitForTimeout(80);
  await page.goto(url("servidor", "fluxo-grade"), { waitUntil: "load" }).catch(() => {}); await page.evaluate(() => { location.hash = "#/servidor/fluxo-grade-revisao"; }); await page.waitForTimeout(100);
  reg("K19", "Entrada sintética com HTML no campo Docente: executa? (verificação também na revisão)", { xss: await page.evaluate(() => window.__xss || 0), imgInjetadas: await page.$$eval(".content-body img", x => x.length) }, (await page.evaluate(() => window.__xss || 0)) ? "FALHA" : "OK");

  // K20 rotas inválidas e hash malicioso
  const r20 = {};
  await nova({ width: 1024 }); let dialogs = 0; page.on("dialog", d => { dialogs++; d.dismiss(); });
  for (const h of ["#/xyz", "#/aluno/inexistente", "#/servidor/pessoas", "#/aluno/painel-solicitacoes/extra", "#/%E0%A4%A", "#/aluno/<img src=x onerror=alert(1)>", "#/aluno/grade-aluno?x=1", "#/aluno/__proto__", "#/aluno/constructor"]) {
    await page.goto(BASE.aluno + h, { waitUntil: "load" }); await page.waitForTimeout(80);
    r20[h] = { hashFinal: await page.evaluate(() => location.hash), h1: await page.textContent("h1"), mensagem404: await page.evaluate(() => /não encontrad|inexistente|indispon/i.test(document.querySelector(".content-body").textContent)) };
  }
  reg("K20", "Rotas inválidas/hostis no Portal do Aluno: destino, mensagem e execução de script", { r: r20, dialogs }, dialogs ? "FALHA" : "OBS");

  // K21 tema: persistência, Sistema, sincronização entre abas
  await nova({ width: 1024, tema: "none" }); await abrir(page, "servidor", "painel-servidores");
  await page.selectOption("#theme-control", "dark"); const k21a = await page.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem("gradip-theme")]);
  await page.reload(); await page.waitForSelector(".content-body"); const k21b = await page.evaluate(() => [document.documentElement.dataset.theme, document.getElementById("theme-control").value]);
  await page.selectOption("#theme-control", "system"); await page.emulateMedia({ colorScheme: "dark" }); await page.waitForTimeout(50);
  const k21c = await page.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.dataset.themePreference]);
  const p2 = await ctx.newPage(); await p2.goto(url("servidor", "pessoas")); await p2.waitForSelector("#theme-control"); await p2.selectOption("#theme-control", "light"); await page.waitForTimeout(150);
  const k21d = await page.evaluate(() => ({ temaAplicado: document.documentElement.dataset.theme, preferencia: document.documentElement.dataset.themePreference, valorDoControle: document.getElementById("theme-control").value }));
  reg("K21", "Tema: Escuro persiste; Sistema acompanha SO; alteração em outra aba sincroniza o controle?", { escuro: k21a, aposReload: k21b, sistemaComSOEscuro: k21c, outraAbaMudouParaClaro: k21d }, k21d.valorDoControle !== k21d.preferencia ? "FALHA" : "OK");

  // K22 modo de navegação: persistência e estado anunciado
  await nova({ width: 1440 }); await abrir(page, "servidor", "painel-servidores");
  await page.click("[data-action=toggle-layout]"); await page.reload(); await page.waitForSelector(".content-body");
  reg("K22", "Alternar Sidebar/Abas: persiste após reload; botão expõe estado (aria-pressed)?", { modo: await page.getAttribute(".app-shell", "data-nav-mode"), ariaPressed: await page.getAttribute("[data-action=toggle-layout]", "aria-pressed"), nomeAcessivel: await page.getAttribute("[data-action=toggle-layout]", "aria-label"), textoVisivel: await page.textContent("[data-action=toggle-layout] .hide-small") }, "OBS");

  // K23 details/summary: teclado e exclusividade
  await nova({ width: 1440 }); await abrir(page, "servidor", "painel-servidores");
  await page.focus("details[data-nav-section=atendimento] > summary"); await page.keyboard.press("Space"); await page.waitForTimeout(60);
  reg("K23", "Categoria recolhível: Espaço abre via teclado; outras categorias fecham (name exclusivo)", await page.evaluate(() => [...document.querySelectorAll("details.nav-section")].map(d => d.dataset.navSection + ":" + (d.open ? "aberta" : "fechada"))), "OBS");
  await page.click("a.nav-item[href='#/servidor/pessoas']"); await page.waitForTimeout(60);
  await page.click("details[data-nav-section=formacao] > summary"); await page.waitForTimeout(60);
  reg("K23b", "Após abrir outra categoria, o item ativo (Pessoas) continua visível na navegação?", { ativoVisivel: await page.isVisible("a.nav-item.active"), abertas: await page.$$eval("details.nav-section[open]", x => x.map(d => d.dataset.navSection)) }, (await page.isVisible("a.nav-item.active")) ? "OK" : "FALHA");

  // K24 movimento reduzido
  await nova({ width: 1440, reduced: "reduce" }); await abrir(page, "aluno", "grade-aluno");
  const k24 = await page.evaluate(() => ({ htmlScrollBehavior: getComputedStyle(document.documentElement).scrollBehavior, gpAulaTransition: getComputedStyle(document.querySelector(".gp-aula")).transitionDuration }));
  await page.click(".gp-preview[data-visual] .gp-aula >> visible=true"); await page.waitForTimeout(50);
  k24.modalAnimation = await page.evaluate(() => getComputedStyle(document.querySelector(".gp-detalhe-modal")).animationName);
  reg("K24", "prefers-reduced-motion: transições/animações neutralizadas", k24, "OBS");

  // K25 título do documento por rota
  const titulos = new Set(); await nova({ width: 1024 });
  for (const id of ["painel-servidores", "pessoas", "auditoria", "grade"]) { await abrir(page, "servidor", id); titulos.add(await page.title()); }
  reg("K25", "document.title muda com a rota (WCAG 2.4.2)?", { titulosDistintos: [...titulos] }, titulos.size === 1 ? "FALHA" : "OK");

  // K26 toast como região viva
  await nova({ width: 1024 }); await abrir(page, "aluno", "abertura-form");
  const k26a = await page.evaluate(() => { const t = document.getElementById("toast"); return { role: t.getAttribute("role"), live: t.getAttribute("aria-live"), hiddenAntes: t.hidden, textoAntes: t.textContent }; });
  await page.click("[data-action=demo-submit]"); await page.waitForTimeout(50); k26a.hiddenDepois = await page.evaluate(() => document.getElementById("toast").hidden);
  await page.waitForTimeout(4700); k26a.hiddenApos47s = await page.evaluate(() => document.getElementById("toast").hidden);
  reg("K26", "Toast: região viva oculta (hidden) antes de receber texto; duração fixa 4,5 s", k26a, "OBS");

  // K27 rolagem no fundo com modal aberto
  await nova({ width: 1024, height: 600 }); await abrir(page, "servidor", "pessoas");
  await page.click("button[data-action=person]"); await page.mouse.wheel(0, 900); await page.waitForTimeout(150);
  reg("K27", "Rolagem do fundo com modal aberto (roda do mouse sobre backdrop)", { scrollY: await page.evaluate(() => scrollY) }, (await page.evaluate(() => scrollY)) > 0 ? "FALHA" : "OK");

  // K28 Diplomas: tabbar abaixo da lista; foco após troca de etapa
  await nova({ width: 1440 }); await abrir(page, "servidor", "diplomas");
  await page.focus("[data-tab=colacao]"); await page.keyboard.press("Enter"); await page.waitForTimeout(60);
  reg("K28", "Diplomas: foco após selecionar etapa 3; rolagem preservada?", { foco: await ativo(page), scrollY: await page.evaluate(() => Math.round(scrollY)) }, "OBS");

  // K29 grade: estado preservado entre rotas e após reload
  await nova({ width: 1440 }); await abrir(page, "servidor", "grade"); await page.click("[data-grade-semester='5']"); await page.click("[data-grade-view='agenda']");
  await page.evaluate(() => { location.hash = "#/servidor/pessoas"; }); await page.waitForTimeout(60); await page.evaluate(() => { location.hash = "#/servidor/grade"; }); await page.waitForTimeout(60);
  const k29a = await page.evaluate(() => ({ semestre: document.querySelector("[data-grade-semester][aria-pressed=true]")?.dataset.gradeSemester, visual: document.querySelector(".gp-preview").dataset.visual }));
  await page.reload(); await page.waitForSelector(".gp-preview");
  const k29b = await page.evaluate(() => ({ semestre: document.querySelector("[data-grade-semester][aria-pressed=true]")?.dataset.gradeSemester, visual: document.querySelector(".gp-preview").dataset.visual, hash: location.hash }));
  reg("K29", "Grade: filtros preservados entre rotas (memória) e após reload (URL)?", { aposIrEVoltar: k29a, aposReload: k29b }, "OBS");

  await ctx.close(); await browser.close();
  save("02-teclado-foco-estado.json", { meta: { data: new Date().toISOString(), chromium: "playwright " + require("playwright/package.json").version }, testes: T });
})();
