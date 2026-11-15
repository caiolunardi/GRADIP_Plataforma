/**
 * P4 — após remover uma linha repetível, devolver foco a controle existente.
 * Escopo: linhas do formulário demonstrativo; não altera dados acadêmicos.
 */
export function focusAfterRemovingRow(row){
 if(!row)return false;
 const target=row.nextElementSibling?.querySelector("input,button")||
  row.previousElementSibling?.querySelector("input,button")||
  row.closest(".repeatable-controls")?.querySelector('[data-action="add-discipline"]');
 row.remove();
 if(target?.isConnected&&!target.disabled)target.focus({preventScroll:true});
 return true;
}
/** Navegação para a etapa: o foco anuncia seu título ao leitor de tela. */
export function focusFormSection(doc,id,reduceMotion=false){
 const section=doc?.getElementById?.(id);
 if(!section)return false;
 const destination=section.querySelector?.("h2")||section;
 destination.setAttribute("tabindex","-1");
 destination.focus({preventScroll:true});
 section.scrollIntoView({behavior:reduceMotion?"instant":"smooth",block:"start"});
 return true;
}
