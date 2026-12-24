import { test,expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openRoute,useTheme,WCAG_AA_TAGS,horizontalOverflow } from "./helpers.mjs";

async function assertAxe(page){
 const r=await new AxeBuilder({page}).withTags([...WCAG_AA_TAGS]).analyze();
 expect(r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
}
test.describe("@fix — regressões dos achados reais na P4",()=>{
 test("P4-F01 Aluno Agenda/dark: nome acessível inclui código visível",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openRoute(page,"aluno","grade-aluno");await useTheme(page,"dark");
  await expect(page.locator(".gt-tela")).toHaveAttribute("data-visual","agenda");
  const card=page.locator(".gt-agenda-dia .gt-aula").first();
  const code=(await card.locator(".gt-codigo").innerText()).trim();
  await expect(card).toHaveAccessibleName(new RegExp(code));
  expect(await card.getAttribute("aria-label")).toBeNull();
  await assertAxe(page);
 });
 test("P4-F02 Servidor Semana/light: abre ficha modal acessível e recupera foco",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await openRoute(page,"servidor","grade");await useTheme(page,"light");
  await expect(page.locator(".gt-tela")).toHaveAttribute("data-visual","semana");
  const card=page.locator(".gt-coluna .gt-aula").first();
  await card.click();await expect(page.locator('[role="dialog"]')).toBeVisible();
  await assertAxe(page);
  await page.keyboard.press("Escape");await expect(card).toBeFocused();
 });
 test("P4-F03 Grade no mapa de calor 390px/dark: regras axe",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openRoute(page,"aluno","grade-aluno");await useTheme(page,"dark");
  await page.locator('[data-grade-view="calor"]').click();
  await expect(page.locator(".gt-tela")).toHaveAttribute("data-visual","calor");
  await expect(page.locator(".gp-mapa-scroll")).toBeVisible();
  await assertAxe(page);
 });
 test("P4-F07 Grade em tela cheia: rolinho mostra o texto do card, Esc volta e o semestre fica",async({page})=>{
  await page.setViewportSize({width:1366,height:768});
  await openRoute(page,"aluno","grade-aluno");await useTheme(page,"dark");
  await expect(page.locator(".sidebar")).toBeHidden();await expect(page.locator(".topbar .institution")).toBeHidden();await expect(page.locator("[data-account-trigger]")).toBeVisible();
  await page.locator('[data-grade-semester="5"]').click();
  const card=page.locator('[data-id^="PST3575"]'),bloco=card.locator(".gt-bloco");
  await card.hover();
  expect(await bloco.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(4);
  await page.mouse.wheel(0,400);
  await expect.poll(()=>bloco.evaluate(el=>el.scrollTop)).toBeGreaterThan(4);
  await expect(card.locator(".gt-aba")).toBeInViewport();
  await page.mouse.move(2,2);await expect.poll(()=>bloco.evaluate(el=>el.scrollTop)).toBe(0);
  await card.click();await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.keyboard.press("Escape");await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(page.locator(".gt-tela")).toBeVisible();
  await page.keyboard.press("Escape");await expect(page).toHaveURL(/painel-solicitacoes/);
  await expect(page.locator(".sidebar")).toBeVisible();
  await page.locator('.sidebar a[href="#/aluno/grade-aluno"]').click();
  await expect(page.locator(".gt-tela")).toBeVisible();await expect(page.locator(".sidebar")).toBeHidden();
  await page.goBack();await expect(page.locator(".sidebar")).toBeVisible();
  await openRoute(page,"aluno","grade-aluno");await page.reload();
  await expect(page.locator('[data-grade-semester="5"]')).toHaveAttribute("aria-pressed","true");
 });
 test("P4-F04 Auditoria 320px/light e 480px/dark: scroll interno, não global",async({page},testInfo)=>{
  for(const {width,theme} of [{width:320,theme:"light"},{width:480,theme:"dark"}]){
   await page.setViewportSize({width,height:860});
   await openRoute(page,"servidor","auditoria");await useTheme(page,theme);
   const d=await horizontalOverflow(page);
   // Além de scrollWidth, medir rolagem real do viewport; preserva posição.
   const windowScroll=await page.evaluate(()=>{
    const originalX=window.scrollX,originalY=window.scrollY;
    try{
     window.scrollTo(10000,originalY);
     return {maxX:window.scrollX};
    }finally{window.scrollTo(originalX,originalY);}
   });
   const excess=Math.max(d.documentWidth,d.bodyWidth)-d.viewportWidth;
   if(excess>2){
    // Diagnóstico informativo, sem suprimir ou flexibilizar o gate.
    const offenders=await page.evaluate(()=>[...document.querySelectorAll("body *")]
     .filter(el=>el.getClientRects().length&&getComputedStyle(el).position!=="fixed")
     .map(el=>({el,rect:el.getBoundingClientRect()}))
     .filter(({rect})=>rect.right>document.documentElement.clientWidth+2)
     .sort((a,b)=>b.rect.right-a.rect.right).slice(0,16)
     .map(({el,rect})=>({tag:el.tagName,classes:String(el.className||"").slice(0,120),
      right:Math.round(rect.right),width:Math.round(rect.width),
      scrollWidth:el.scrollWidth,clientWidth:el.clientWidth})));
    // O reporter Playwright pode armazenar os anexos com nomes hash e
    // não expor o nome original em reports/p4/artifacts. Imprimir diagnóstico
    // diretamente no terminal evita depender de localização de anexos.
    // Seletores/dimensões vêm exclusivamente do DOM local de demonstração.
    const layout=await page.evaluate(()=>{
     const keys=["html","body",".app-shell",".app-main",".content",".content-body",
      ".aud-screen",".aud-columns",".aud-main",".aud-panel",".aud-table-wrap",
      ".aud-table",".aud-side",".topbar",".sidebar",".sidebar-nav",
      ".nav-section",".skip-link","#toast"];
     const pick=selector=>{
      const el=document.querySelector(selector);
      if(!el)return {selector,missing:true};
      const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
      return {selector,left:Math.round(r.left),right:Math.round(r.right),
       width:Math.round(r.width),scrollWidth:el.scrollWidth,
       clientWidth:el.clientWidth,overflowX:cs.overflowX,
       minWidth:cs.minWidth,gridTemplateColumns:cs.gridTemplateColumns};
     };
     return keys.map(pick);
    });
    // Diferencial: esconder temporariamente um subsistema de cada vez
    // revela quem realmente contribui para html.scrollWidth. Os elementos
    // continuam intactos após a medição (try/finally), sem relaxar o gate.
    const isolation=await page.evaluate(()=>{
     const root=document.documentElement,baseline=root.scrollWidth;
     const selectors=[".sidebar-nav",".nav-section",".sidebar",".topbar",
      ".content-body",".aud-screen",".aud-table-wrap",".aud-table",
      ".aud-side",".skip-link","#toast",".footer"];
     const probes=selectors.map(selector=>{
      const nodes=[...document.querySelectorAll(selector)];
      if(!nodes.length)return {selector,present:false};
      const saved=nodes.map(el=>el.style.cssText);
      let width;
      try{
       for(const el of nodes)el.style.setProperty("display","none","important");
       width=root.scrollWidth;
      }finally{
       nodes.forEach((el,i)=>{el.style.cssText=saved[i];});
      }
      return {selector,count:nodes.length,rootWidthWithout:width,
       reduction:baseline-width};
     });
     return {baseline,restoredRootWidth:root.scrollWidth,probes};
    });
    const diagnostic={viewport:`${width}px/${theme}`,measurements:d,
     excess,windowScroll,layout,isolation,offenders};
    console.error("P4-F04 DIAGNOSTICO DOM (copiar este bloco):\n"
     +JSON.stringify(diagnostic,null,2));
    await testInfo.attach(`auditoria-overflow-${width}-${theme}.json`,{
     body:JSON.stringify(diagnostic,null,2),
     contentType:"application/json"
    });
   }
   expect(excess,`Overflow da Auditoria em ${width}px / ${theme}`).toBeLessThanOrEqual(2);
   expect(windowScroll.maxX,`Janela não pode rolar lateralmente em ${width}px / ${theme}`).toBeLessThanOrEqual(2);
   const scroll=page.locator(".aud-table-wrap");
   const dim=await scroll.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
   expect(dim.scroll,`Tabela precisa de scroll local em ${width}px`).toBeGreaterThan(dim.width);
   await scroll.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
   expect(await scroll.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
   await assertAxe(page);
  }
 });
 test("P4-F05 Fluxo colaborativo 320px/light: miniaturas legíveis no axe",async({page})=>{
  await page.setViewportSize({width:320,height:860});
  await openRoute(page,"servidor","fluxo-grade");await useTheme(page,"light");
  await expect(page.locator(".wf-mini-lesson").first()).toBeVisible();
  await assertAxe(page);
 });
 test("P4-F06 Fluxo colaborativo light: contrastes em 3 etapas, 360/1440px",async({page})=>{
  for(const id of ["fluxo-grade","fluxo-grade-docente","fluxo-grade-consolidacao"]){
   for(const width of [360,1440]){
    await page.setViewportSize({width,height:900});
    await openRoute(page,"servidor",id);
    await useTheme(page,"light");
    await expect(page.locator(".wf-page")).toBeVisible();
    await assertAxe(page);
   }
  }
 });
});
