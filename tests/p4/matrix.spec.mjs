import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PUBLIC_ROUTES,WIDTHS,THEMES,WCAG_AA_TAGS,openRoute,useTheme,horizontalOverflow } from "./helpers.mjs";

/**
 * 19 rotas de público fixo × 7 larguras × 2 temas = 266 verificações.
 * Zero exclusões de regras axe e zero violações toleradas silenciosamente.
 * Executar via npm run test:p4:matrix no PC, sem tocar em Cloudflare.
 */
test.describe("@matrix @axe — GRADIP V3 em todos os modos",()=>{
 test.describe.configure({mode:"parallel"});
 for(const route of PUBLIC_ROUTES){
  for(const width of WIDTHS){
   for(const theme of THEMES){
    test(`[P4-M] ${route.audience}/${route.id} ${width}px ${theme}`,async ({page},testInfo)=>{
     const runtimeErrors=[];
     page.on("pageerror",error=>runtimeErrors.push(error.message));
     await page.setViewportSize({width,height:900});
     await openRoute(page,route.audience,route.id);
     // Teclado em TODAS as 266 combinações: skip-link deve ser operável.
     await page.keyboard.press("Tab");
     await expect(page.locator(".skip-link")).toBeFocused();
     await expect(page.locator(".skip-link")).toBeVisible();
     await page.keyboard.press("Enter");
     await expect(page.locator("#main-content")).toBeFocused();
     await useTheme(page,theme);
     await expect(page.locator(".app-shell")).toHaveAttribute("data-page-kind",route.type);
     await expect(page.locator("#main-content h1:visible")).toHaveCount(1);
     // Até 790px o chip sai do topo (menu do portal); o portal do aluno se apresenta como catálogo de serviços.
     // A grade em tela cheia não tem topo: o aviso de prévia fica no rodapé dela, em toda largura.
     const telaCheia=route.type==="timetable";
     if(telaCheia){await expect(page.locator(".gt-aviso")).toBeVisible();await expect(page.locator(".gt-aviso")).toContainText("não oficial");}
     if(width>790&&!telaCheia)await expect(page.locator(".chip-test")).toBeVisible();
     else await expect(page.locator(".chip-test")).toBeHidden();
     const catalogoAluno=route.audience==="aluno"&&["pedidos","atendimento","service-preview"].includes(route.type);
     await expect(page.locator(".beta-label")).toContainText(catalogoAluno?/CATÁLOGO DE SERVIÇOS/:/PRÉVIA/i);
     const {documentWidth,viewportWidth,bodyWidth}=await horizontalOverflow(page);
     expect(Number.isFinite(documentWidth)&&Number.isFinite(viewportWidth)&&Number.isFinite(bodyWidth),
      "As larguras medidas devem ser números finitos").toBe(true);
     expect(Math.max(documentWidth,bodyWidth)-viewportWidth,
      `Overflow global em ${route.id} ${theme} ${width}px`).toBeLessThanOrEqual(2);
     const result=await new AxeBuilder({page}).withTags([...WCAG_AA_TAGS]).analyze();
     if(result.violations.length){
      const compact=result.violations.map(v=>({
       id:v.id,impact:v.impact,description:v.description,
       targets:v.nodes.map(n=>n.target)
      }));
      await testInfo.attach("axe-gradip-p4.json",{
       body:JSON.stringify({route,width,theme,violations:compact},null,2),
       contentType:"application/json"
      });
     }
     expect(result.violations.map(v=>({id:v.id,impact:v.impact,
      targets:v.nodes.map(n=>n.target)})),
      "Regras WCAG A/AA detectáveis automaticamente").toEqual([]);
     expect(runtimeErrors,"Exceções JS não tratadas na rota").toEqual([]);
    });
   }
  }
 }
});
