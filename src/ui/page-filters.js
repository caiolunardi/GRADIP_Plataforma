/**
 * P3: filtros de demonstração SEM API/armazenamento/efeito acadêmico.
 * Escopo explícito evita que a busca de uma tabela oculte cards de outra tela.
 */
export function normalizeQuery(value) {
 return String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .toLocaleLowerCase("pt-BR").trim();
}
export function matchesPreviewFilters(searchText,facets,query,selected={}) {
 if(!normalizeQuery(searchText).includes(normalizeQuery(query)))return false;
 return Object.entries(selected).every(([key,value])=>
  !value || normalizeQuery(facets?.[key])===normalizeQuery(value));
}
export function applyPageFilters(scope) {
 if(!scope)return {total:0,visible:0};
 const search=scope.querySelector("[data-filter-text]")?.value||"";
 const facets={};
 for(const field of scope.querySelectorAll("[data-filter-facet]")) {
  const key=field.getAttribute("data-filter-facet");
  if(/^[a-z][a-z0-9-]*$/.test(key||""))facets[key]=field.value||"";
 }
 const items=Array.from(scope.querySelectorAll("[data-filter-item]"));
 let visible=0;
 for(const item of items){
  const meta=Object.fromEntries(Object.keys(facets).map(key=>
   [key,item.getAttribute("data-filter-"+key)||""]));
  const show=matchesPreviewFilters(item.getAttribute("data-searchable")||"",meta,search,facets);
  item.hidden=!show;
  if(show)visible++;
 }
 const empty=scope.querySelector("[data-filter-empty]");
 if(empty)empty.hidden=items.length===0 || visible>0;
 const counter=scope.querySelector("[data-filter-count]");
 if(counter)counter.textContent=visible+" de "+items.length+" resultado(s) demonstrativo(s)";
 return {total:items.length,visible};
}
