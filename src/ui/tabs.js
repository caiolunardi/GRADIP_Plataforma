import { esc } from "./escape.js";

/** Tablist com painéis exclusivos e IDs determinísticos por módulo. */
export function renderTabs(items,selected,scope,html,label="Seções do gerenciador"){
 if(!Array.isArray(items)||!items.length)throw new TypeError("Tabs exigem itens");
 const safeScope=String(scope).replace(/[^a-zA-Z0-9_-]/g,"-");
 const chosen=items.some(x=>x.id===selected)?selected:items[0].id;
 const head='<div class="tabs" role="tablist" aria-label="'+esc(label)+'">'+items.map((item,i)=>{
  const active=chosen===item.id;
  return '<button type="button" id="tab-'+safeScope+'-'+i+'" role="tab"'+
   ' aria-controls="tabpanel-'+safeScope+'-'+i+'" aria-selected="'+active+'"'+
   ' tabindex="'+(active?"0":"-1")+'" data-tab="'+esc(item.id)+'">'+esc(item.label)+'</button>';
 }).join("")+'</div>';
 const panels='<div class="tab-panels">'+items.map((item,i)=>{
  const active=chosen===item.id;
  return '<section id="tabpanel-'+safeScope+'-'+i+'" class="tab-panel" role="tabpanel"'+
   ' aria-labelledby="tab-'+safeScope+'-'+i+'" tabindex="0"'+(active?"":" hidden")+'>'+
   (active?html:"")+'</section>';
 }).join("")+'</div>';
 return head+panels;
}

/** Return the tab ID requested by an APG keyboard navigation key. */
export function nextTabId(items,current,key){
 const list=items.filter(x=>!x.disabled);
 if(!list.length)return null;
 const i=Math.max(0,list.findIndex(item=>item.id===current));
 if(key==="Home")return list[0].id;
 if(key==="End")return list[list.length-1].id;
 if(key==="ArrowRight")return list[(i+1)%list.length].id;
 if(key==="ArrowLeft")return list[(i-1+list.length)%list.length].id;
 return null;
}
