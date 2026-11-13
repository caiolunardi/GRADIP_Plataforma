/**
 * Diálogo modal acessível em SPA sem framework.
 * A camada base já emite role=dialog, aria-modal e título acessível.
 * Não implementa nem simula autenticação.
 */
const TAB_STOPS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function tabDestination(items, current, key, shift=false) {
 if (key !== "Tab" || !items.length) return null;
 if (!items.includes(current)) return shift ? items[items.length-1] : items[0];
 if (shift && current===items[0]) return items[items.length-1];
 if (!shift && current===items[items.length-1]) return items[0];
 return null;
}

export function createDialogController(root, doc = document, onRequestClose = () => {}) {
 let overlay=null, dialog=null, previousFocus=null, overflow=null, inertRecords=[];
 const tabbables=()=>dialog ? Array.from(dialog.querySelectorAll(TAB_STOPS))
  .filter(el=>!el.hidden&&!el.closest("[hidden]")&&!el.closest("[inert]")&&
    typeof el.getClientRects==="function"&&el.getClientRects().length>0) : [];
 const initialFocus=()=>{
  const preferred=dialog?.querySelector("[data-dialog-initial]");
  return preferred && !preferred.disabled ? preferred : tabbables()[0] || dialog;
 };
 function handleKeyDown(event) {
  if(!dialog)return;
  if(event.key==="Escape"){
   event.preventDefault();event.stopPropagation();onRequestClose();return;
  }
  if(event.key!=="Tab")return;
  const items=tabbables();
  const next=tabDestination(items,doc.activeElement,event.key,event.shiftKey);
  if(next){
   event.preventDefault();next.focus({preventScroll:true});
  } else if(!items.length){
   event.preventDefault();dialog.focus({preventScroll:true});
  }
 }
 function enforceFocus(event){
  if(dialog && !dialog.contains(event.target)) initialFocus()?.focus({preventScroll:true});
 }
 function close({restoreFocus=true}={}) {
  if(!overlay)return false;
  doc.removeEventListener("keydown",handleKeyDown,true);
  doc.removeEventListener("focusin",enforceFocus,true);
  overlay.remove();
  overlay=null;dialog=null;
  for(const {el,wasInert} of inertRecords)el.inert=wasInert;
  inertRecords=[];
  doc.body.style.overflow=overflow??"";
  overflow=null;
  const returning=previousFocus;previousFocus=null;
  if(restoreFocus&&returning?.isConnected&&!returning.closest("[inert]"))returning.focus({preventScroll:true});
  return true;
 }
 function open(markup){
  close({restoreFocus:false});
  previousFocus=doc.activeElement;
  root.insertAdjacentHTML("beforeend",markup);
  overlay=root.querySelector(".modal-backdrop:last-child");
  dialog=overlay?.querySelector('[role="dialog"]')||null;
  if(!dialog){
   overlay?.remove();overlay=null;previousFocus=null;
   return false;
  }
  if(!dialog.hasAttribute("tabindex"))dialog.setAttribute("tabindex","-1");
  inertRecords=Array.from(root.children).filter(el=>el!==overlay)
   .map(el=>({el,wasInert:el.inert}));
  inertRecords.forEach(({el})=>{el.inert=true;});
  overflow=doc.body.style.overflow;
  doc.body.style.overflow="hidden";
  doc.addEventListener("keydown",handleKeyDown,true);
  doc.addEventListener("focusin",enforceFocus,true);
  initialFocus()?.focus({preventScroll:true});
  return true;
 }
 return {open,close,isOpen:()=>!!overlay};
}
