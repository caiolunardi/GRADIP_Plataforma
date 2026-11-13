import { esc } from "./escape.js";

/** Componentes de seleção única com aria-pressed, não role=tab. */
export function renderToggleGroup(items, selected, {
 className="",buttonClass="",dataAttribute,label="Opções",tagName="div"
}={}) {
 if(!Array.isArray(items)||!items.length)throw new TypeError("ToggleGroup exige opções");
 if(!/^data-[a-z][a-z0-9-]*$/.test(String(dataAttribute)))throw new TypeError("dataAttribute inválido");
 if(!["div","nav"].includes(tagName))throw new TypeError("Elemento não suportado");
 const token=value=>String(value).trim().split(/\s+/).filter(x=>/^[a-zA-Z0-9_-]+$/.test(x)).join(" ");
 return '<'+tagName+' role="group" aria-label="'+esc(label)+'" class="'+esc(token(className))+'">'+
  items.map(item=>'<button type="button"'+(buttonClass?' class="'+esc(token(buttonClass))+'"':"")+
   ' '+dataAttribute+'="'+esc(item.id)+'" aria-pressed="'+(String(selected)===String(item.id))+'">'+
    esc(item.label)+'</button>').join("")+'</'+tagName+'>';
}
