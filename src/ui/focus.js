/**
 * Contrato P1: capturar a identidade do controle antes de substituir uma subárvore
 * e recuperar o foco no seu equivalente ou no próximo elemento lógico.
 * Preserva cursor de entrada quando o controle é recriado.
 */
const SELECTOR = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
const KEYS = [
 "data-grade-day", "data-grade-semester", "data-grade-view", "data-grade-heat",
 "data-grade-filter", "data-audit-origin", "data-audit-pick", "data-audit-action",
 "data-audit-filter", "data-wf-action", "data-tab", "data-action",
 "data-filter", "data-filter-select", "name", "data-id"
];

export function captureFocus(container, doc = document) {
 const element = doc.activeElement;
 if (!container || !element || !container.contains(element)) return null;
 const focusables = Array.from(container.querySelectorAll(SELECTOR));
 const ordinal = focusables.indexOf(element);
 const attrs = KEYS.filter(key => element.hasAttribute(key))
   .map(key => [key, element.getAttribute(key)]);
 let selection = null;
 try {
  if (typeof element.selectionStart === "number") {
   selection = [element.selectionStart, element.selectionEnd];
  }
 } catch { /* Elemento sem seleção de texto (ex.: input number). */ }
 return {
  id: element.id || null,
  tag: element.tagName,
  attrs,
  ordinal,
  selection
 };
}

export function restoreFocus(container, snapshot, doc = document) {
 if (!container || !snapshot) return false;
 let candidate = snapshot.id ? doc.getElementById(snapshot.id) : null;
 if (!candidate || !container.contains(candidate)) {
  const attrs = snapshot.attrs || [];
  if (attrs.length) {
   // Comparar valores diretamente evita introduzir conteúdo em seletor CSS.
   candidate = Array.from(container.querySelectorAll(snapshot.tag.toLowerCase()))
    .find(el => attrs.every(([key,value]) => el.getAttribute(key) === value)) || null;
  }
 }
 if (!candidate && snapshot.ordinal >= 0) {
  const controls = Array.from(container.querySelectorAll(SELECTOR));
  candidate = controls[Math.min(snapshot.ordinal, controls.length - 1)] || null;
 }
 if (!candidate || candidate.disabled || !candidate.isConnected) return false;
 candidate.focus({ preventScroll:true });
 if (snapshot.selection && typeof candidate.setSelectionRange === "function") {
  try { candidate.setSelectionRange(...snapshot.selection); }
  catch { /* Tipos de campo que não suportam setSelectionRange. */ }
 }
 return doc.activeElement === candidate;
}

export function focusPageMain(doc = document) {
 const main = doc.getElementById("main-content");
 if (!main) return false;
 main.focus({ preventScroll:true });
 return doc.activeElement === main;
}
