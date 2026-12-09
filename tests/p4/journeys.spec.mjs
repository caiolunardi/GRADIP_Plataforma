import { test,expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PORTALS,openRoute,useTheme,WCAG_AA_TAGS,horizontalOverflow } from "./helpers.mjs";

test.describe("@smoke — jornadas sintéticas sem backend",()=>{
 test("P4-S01 Aluno/Servidores abrem nos portais próprios com fonte fictícia",async ({page})=>{
  await openRoute(page,"aluno","painel-solicitacoes");
  // O portal do aluno se apresenta como catálogo de serviços; o dos servidores segue com fonte fictícia.
  await expect(page.locator(".chip-test")).toHaveText("Serviços acadêmicos");
  await expect(page.locator(".app-shell")).toHaveAttribute("data-audience","aluno");
  await openRoute(page,"servidor","painel-servidores");
  await expect(page.locator(".chip-test")).toContainText(/fictício/i);
  await expect(page.locator(".app-shell")).toHaveAttribute("data-audience","servidor");
 });
 test("P4-S02 SPA atualiza arquétipo V3 ao navegar sem reload",async ({page})=>{
  await openRoute(page,"servidor","painel-servidores");
  await expect(page.locator(".app-shell")).toHaveAttribute("data-page-kind","servers");
  await page.locator('.module-tile[href="#/servidor/pessoas"]').first().click();
  await expect(page).toHaveURL(/#\/servidor\/pessoas$/);
  await expect(page.locator(".app-shell")).toHaveAttribute("data-page-kind","people");
  await page.evaluate(()=>{location.hash="#/servidor/auditoria";});
  await expect(page.locator(".app-shell")).toHaveAttribute("data-page-kind","audit-preview");
 });
 test("P4-S03 modal Ajuda prende foco, ESC fecha e devolve foco",async ({page})=>{
  await openRoute(page,"aluno","painel-solicitacoes");
  const opener=page.locator('[data-action="open-help"]').first();
  await opener.click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(()=>document.querySelector('[role="dialog"]')?.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(opener).toBeFocused();
 });
 test("P4-S04 abas APG operam via End/Home sem perder seleção",async ({page})=>{
  await openRoute(page,"servidor","gerenciador-habilitacoes");
  const tabs=page.locator('[role="tab"][data-tab]');
  expect(await tabs.count()).toBeGreaterThan(1);
  await tabs.first().focus();
  await page.keyboard.press("End");
  await expect(tabs.last()).toHaveAttribute("aria-selected","true");
  await page.keyboard.press("Home");
  await expect(tabs.first()).toHaveAttribute("aria-selected","true");
 });
 test("P4-S05 formulário não registra pedido; erros associados e foco no primeiro inválido",async ({page})=>{
  await openRoute(page,"aluno","abertura-form");
  await page.locator('[data-action="demo-submit"]').click();
  await expect(page.locator("#demo-errors")).toBeVisible();
  await expect(page.locator("#demo-errors")).toContainText("Nenhum pedido foi enviado");
  expect(await page.locator('#demo-form [aria-invalid="true"]').count()).toBeGreaterThan(0);
  expect(await page.evaluate(()=>document.activeElement?.getAttribute("aria-invalid"))).toBe("true");
 });
 test("P4-S06 retirada de última linha mantém foco no botão Adicionar",async ({page})=>{
  await openRoute(page,"aluno","exclusao-form");
  const add=page.locator('[data-action="add-discipline"]');
  await add.click();
  await expect(page.locator(".repeatable-row")).toHaveCount(1);
  await page.locator('[data-action="remove-row"]').click();
  await expect(page.locator(".repeatable-row")).toHaveCount(0);
  await expect(add).toBeFocused();
 });
 test("P4-S07 navegação para seção dá foco ao título, inclusive sob reduce",async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await openRoute(page,"aluno","abertura-form");
  await page.locator('[data-action="scroll-section"]').nth(2).click();
  expect(await page.evaluate(()=>({
   tag:document.activeElement?.tagName,
   id:document.activeElement?.closest(".form-section")?.id
  }))).toEqual({tag:"H2",id:"sec-2"});
 });
 test("P4-S08 pesquisa por sistema altera contagem sem inventar registros",async ({page})=>{
  await openRoute(page,"servidor","painel-servidores");
  const search=page.locator("[data-filter-text]").first();
  await search.fill("diplomas");
  await expect(page.locator("[data-filter-count]")).toContainText("1 de 7");
  await search.fill("xyz-sem-correspondencia");
  await expect(page.locator("[data-filter-count]")).toContainText("0 de 7");
  await expect(page.locator("[data-filter-empty]")).toBeVisible();
  await search.fill("");
  await expect(page.locator("[data-filter-count]")).toContainText("7 de 7");
 });
 test("P4-S09 tema sincroniza entre duas abas da mesma origem",async ({page})=>{
  await openRoute(page,"aluno","painel-solicitacoes");
  const other=await page.context().newPage();
  await openRoute(other,"aluno","abertura-form");
  await useTheme(page,"dark");
  await expect(other.locator("html")).toHaveAttribute("data-theme","dark");
  await useTheme(page,"light");
  await expect(other.locator("html")).toHaveAttribute("data-theme","light");
  await other.close();
 });
 test("P4-S10 Grade no celular preserva leitura e aviso de prévia",async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openRoute(page,"aluno","grade-aluno");
  await expect(page.locator(".app-shell")).toHaveAttribute("data-page-kind","timetable");
  await expect(page.locator(".gp-preview")).toBeVisible();
  const info=await horizontalOverflow(page);
  expect(Math.max(info.documentWidth,info.bodyWidth)-info.viewportWidth).toBeLessThanOrEqual(2);
 });
 test("P4-S11 Auditoria é acessível sem autorização administrativa fictícia",async ({page})=>{
  await openRoute(page,"servidor","auditoria");
  await expect(page.locator(".aud-screen")).toBeVisible();
  await expect(page.locator(".chip-test")).toContainText(/fictício/i);
  await expect(page.locator(".aud-head")).toBeVisible();
 });
 test("P4-S12 formulário alterado pode cancelar navegação sem perder preenchimento",async ({page})=>{
  await openRoute(page,"aluno","abertura-form");
  const input=page.locator('#demo-form input[type="text"]').first();
  await input.fill("Pessoa Exemplo");
  page.once("dialog",async dialog=>{expect(dialog.type()).toBe("confirm");await dialog.dismiss();});
  await page.evaluate(()=>{location.hash="#/aluno/grade-aluno";});
  await expect(page).toHaveURL(/#\/aluno\/abertura-form$/);
  await expect(input).toHaveValue("Pessoa Exemplo");
 });
 test("P4-S13 estado modal abre com foco dentro e tem teste axe explícito",async ({page},testInfo)=>{
  await openRoute(page,"servidor","pessoas");
  await page.locator('[data-action="person"]').first().click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
  const result=await new AxeBuilder({page}).withTags([...WCAG_AA_TAGS]).analyze();
  if(result.violations.length)await testInfo.attach("axe-modal.json",{
   body:JSON.stringify(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),null,2),
   contentType:"application/json"
  });
  expect(result.violations.map(v=>v.id)).toEqual([]);
 });
});
