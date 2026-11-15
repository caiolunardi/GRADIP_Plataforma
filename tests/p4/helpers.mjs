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
 await expect(page.locator("#main-content h1")).toBeVisible();
 await expect(page.locator(".app-shell[data-design-system='v3']")).toBeVisible();
}
export async function useTheme(page,theme){
 // P6: a aparência fica no menu "Preferências" do cabeçalho (<details>).
 const menu=page.locator(".prefs-menu");
 const wasOpen=await menu.evaluate(d=>d.open);
 if(!wasOpen)await menu.locator("summary").click();
 await page.locator("#theme-control").selectOption(theme);
 await expect(page.locator("html")).toHaveAttribute("data-theme",theme);
 if(!wasOpen){
  await menu.locator("summary").click();
  await expect(page.locator(".prefs-panel")).toBeHidden();
 }
}
export async function horizontalOverflow(page){
 return page.evaluate(()=>({
  documentWidth:document.documentElement.scrollWidth,
  viewportWidth:document.documentElement.clientWidth,
  bodyWidth:document.body.scrollWidth
 }));
}
