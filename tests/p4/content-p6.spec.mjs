// P6 — conteúdo e hierarquia: menu de preferências e etapas do formulário.
import { test,expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openRoute,useTheme,WCAG_AA_TAGS,horizontalOverflow } from "./helpers.mjs";

test.describe("@p6 — conteúdo e hierarquia",()=>{
 for(const {width,theme} of [{width:320,theme:"light"},{width:1440,theme:"dark"}]){
  test(`P6-J01 preferências abrem por teclado, passam no axe e fecham com Escape (${width}px/${theme})`,async ({page},testInfo)=>{
   await page.setViewportSize({width,height:800});
   await openRoute(page,"aluno","abertura-form");
   await useTheme(page,theme);
   const summary=page.locator(".prefs-menu > summary");
   await summary.focus();
   await page.keyboard.press("Enter");
   await expect(page.locator("#theme-control")).toBeVisible();
   await expect(page.locator(".prefs-panel [data-action='toggle-layout']")).toBeVisible();
   const info=await horizontalOverflow(page);
   expect(Math.max(info.documentWidth,info.bodyWidth)-info.viewportWidth,"menu aberto não pode criar rolagem lateral").toBeLessThanOrEqual(2);
   const box=await page.locator(".prefs-panel").boundingBox();
   expect(box.x).toBeGreaterThanOrEqual(0);
   expect(box.x+box.width).toBeLessThanOrEqual(width+1);
   const result=await new AxeBuilder({page}).withTags([...WCAG_AA_TAGS]).include(".topbar").analyze();
   await testInfo.attach(`p6-prefs-axe-${width}-${theme}.json`,{body:JSON.stringify(result.violations,null,2),contentType:"application/json"});
   expect(result.violations.map(v=>v.id)).toEqual([]);
   await page.keyboard.press("Escape");
   await expect(page.locator(".prefs-panel")).toBeHidden();
   await expect(summary).toBeFocused();
  });
 }
 test("P6-J02 alternar navegação em abas pelo menu atualiza o estado",async ({page})=>{
  await page.setViewportSize({width:1024,height:800});
  await openRoute(page,"servidor","pessoas");
  await page.locator(".prefs-menu > summary").click();
  const toggle=page.locator("[data-action='toggle-layout']");
  const before=await page.locator(".app-shell").getAttribute("data-nav-mode");
  await toggle.click();
  const after=await page.locator(".app-shell").getAttribute("data-nav-mode");
  expect(after).not.toBe(before);
  await expect(toggle).toHaveAttribute("aria-pressed",String(after==="tabs"));
  await page.locator("#main-content h1").click();
  await expect(page.locator(".prefs-panel")).toBeHidden();
  await page.locator(".prefs-menu > summary").click();
  await page.locator("[data-action='toggle-layout']").click();
  await expect(page.locator(".app-shell")).toHaveAttribute("data-nav-mode",before);
 });
 test("P6-J03 etapas do formulário cabem sem rolagem lateral no desktop",async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const id of ["abertura-form","exclusao-form","trancamento-parcial","trancamento-total","colacao-form"]){
   await openRoute(page,"aluno",id);
   const m=await page.locator(".form-progress").evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth}));
   expect(m.sw-m.cw,id).toBeLessThanOrEqual(1);
  }
 });
});
