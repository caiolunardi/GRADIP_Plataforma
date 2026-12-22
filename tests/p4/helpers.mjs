import { expect } from "@playwright/test";
import { modulos,perfilDoModulo } from "../../src/modules/catalog.js";

export const PORTALS=Object.freeze({
 aluno:"http://127.0.0.1:5187",
 servidor:"http://127.0.0.1:5188"
});
export const WIDTHS=Object.freeze([320,360,390,480,768,1024,1440]);
export const THEMES=Object.freeze(["light","dark"]);
export const WCAG_AA_TAGS=Object.freeze(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]);
export const PUBLIC_ROUTES=modulos.filter(m=>m.id!=="inicio").map(m=>({
 id:m.id,type:m.type,audience:perfilDoModulo(m.id)
}));

export function routeUrl(audience,id){
 if(!Object.hasOwn(PORTALS,audience))throw new Error("Audiência inválida");
 if(!PUBLIC_ROUTES.some(m=>m.id===id&&m.audience===audience))throw new Error("Rota não prevista");
 return PORTALS[audience]+"/#/"+audience+"/"+id;
}
export async function openRoute(page,audience,id){
 await page.goto(routeUrl(audience,id));
 await expect(page.locator("#main-content h1:visible")).toBeVisible();
 await expect(page.locator(".app-shell[data-design-system='v3']")).toBeVisible();
}
export async function useTheme(page,theme){
 // Na grade em tela cheia não há menu da conta: vale a aparência escolhida no portal.
 if(await page.locator(".app-shell[data-tela-cheia]").count()){
  await page.evaluate(t=>window.GradipTheme.setPreference(t),theme);
  await expect(page.locator("html")).toHaveAttribute("data-theme",theme);return;
 }
 // O seletor de aparência fica dentro do menu da conta: abrir, escolher e fechar.
 const menu=page.locator("details.account-menu");
 if(!await menu.evaluate(d=>d.open))await page.locator("[data-account-trigger]").click();
 await page.locator("#theme-control").selectOption(theme);
 if(await menu.evaluate(d=>d.open))await page.locator("[data-account-trigger]").click();
 await expect(page.locator("html")).toHaveAttribute("data-theme",theme);
}
export async function horizontalOverflow(page){
 return page.evaluate(()=>({
  documentWidth:document.documentElement.scrollWidth,
  viewportWidth:document.documentElement.clientWidth,
  bodyWidth:document.body.scrollWidth
 }));
}
