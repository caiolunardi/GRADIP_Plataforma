/** Protege preenchimento efêmero, sem armazenar conteúdo em storage/URL. */
export function createDirtyGuard(confirmDiscard=()=>true) {
 let dirty=false;
 return {
  mark(){dirty=true;},
  clear(){dirty=false;},
  hasChanges(){return dirty;},
  confirmLeave(){
   if(!dirty)return true;
   const consent=Boolean(confirmDiscard());
   if(consent)dirty=false;
   return consent;
  }
 };
}
