import { test,expect } from "@playwright/test";
import { openRoute } from "./helpers.mjs";

/**
 * Microbenchmark exclusivamente sintético, isolado do DOM da Grade real.
 * 52/500/5000 itens fictícios; NÃO mede INP/LCP de usuários nem algoritmos
 * acadêmicos de agendamento. Registra evidência sem limiar arbitrário.
 */
test.describe("@perf — benchmark técnico, não teste de campo",()=>{
 test("P4-P01 mede append/filtro em 52, 500 e 5000 itens sintéticos",async ({page},testInfo)=>{
  await openRoute(page,"servidor","grade");
  const measurements=await page.evaluate(()=>{
   const sizes=[52,500,5000],measurements=[];
   const container=document.createElement("div");
   container.id="p4-perf-isolated-fixtures";
   container.setAttribute("aria-hidden","true");
   container.style.display="none";
   document.body.appendChild(container);
   for(const n of sizes){
    const start=performance.now(),fragment=document.createDocumentFragment();
    for(let i=0;i<n;i++){
     const el=document.createElement("div");
     el.className="fixture-sintetica";
     el.dataset.searchable="DISCIPLINA-FICTICIA-"+String(i);
     el.textContent="Disciplina fictícia "+i;
     fragment.appendChild(el);
    }
    container.replaceChildren(fragment);
    const buildMs=performance.now()-start;
    const filterStart=performance.now(),q="42";
    const cells=Array.from(container.children);
    let matches=0;
    for(const el of cells){if(el.dataset.searchable.includes(q))matches++;}
    measurements.push({n,buildMs,filterMs:performance.now()-filterStart,matches});
   }
   container.remove();
   return measurements;
  });
  await testInfo.attach("p4-performance-sintetica.json",{
   body:JSON.stringify({measurements,environment:"browser local Chromium; DOM sintético; sem rede ou usuário real"},null,2),
   contentType:"application/json"
  });
  expect(measurements.map(m=>m.n)).toEqual([52,500,5000]);
  expect(measurements.every(m=>Number.isFinite(m.buildMs)&&Number.isFinite(m.filterMs))).toBe(true);
 });
});
