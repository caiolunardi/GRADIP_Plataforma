/** Status transitório somente para mensagens não essenciais da prévia. */
export function createToastController(getElement, timers={setTimeout,clearTimeout}) {
 let pending=null;
 function show(message,{kind="status",duration=4500}={}){
  const el=getElement();
  if(!el)return false;
  if(pending!==null)timers.clearTimeout(pending);
  pending=null;
  el.textContent=String(message);
  el.setAttribute("role",kind==="alert"?"alert":"status");
  el.setAttribute("aria-live",kind==="alert"?"assertive":"polite");
  el.hidden=false;
  if(duration>0)pending=timers.setTimeout(()=>{
   if(el.isConnected)el.hidden=true;
   pending=null;
  },duration);
  return true;
 }
 function clear(){
  if(pending!==null)timers.clearTimeout(pending);
  pending=null;
  const el=getElement();if(el)el.hidden=true;
 }
 return {show,clear};
}
