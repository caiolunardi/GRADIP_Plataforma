import { esc } from "./escape.js";

/** Campos de demonstração, com semântica de obrigatório, dica e erro contextual. */
export function renderDemoField(field,scope,index) {
 const id="campo-"+String(scope).replace(/[^a-zA-Z0-9_-]/g,"-")+"-"+index;
 const label=esc(field.label);
 const hintId=id+"-hint", errorId=id+"-error";
 const required=String(field.label).includes("*");
 const hint=field.hint?'<small class="field-hint" id="'+hintId+'">'+esc(field.hint)+'</small>':"";
 const requiredAttrs=required?' required aria-required="true"':"";
 const describedBy=(field.hint?hintId+" ":"")+errorId;
 const error='<small class="field-error" id="'+errorId+'" hidden>Verifique este campo da prévia.</small>';
 if(field.type==="checkbox")return '<div class="field field-check"><label class="check-field">'+
  '<input id="'+id+'" type="checkbox" name="'+id+'"'+requiredAttrs+' aria-describedby="'+describedBy+'">'+
  '<span>'+label+'</span></label>'+hint+error+'</div>';
 const before='<div class="field"><label for="'+id+'">'+label+'</label>';
 const common=' id="'+id+'" name="'+id+'" aria-describedby="'+describedBy+'"'+requiredAttrs;
 if(field.type==="select")return before+'<select'+common+'><option value="">Selecione uma opção</option>'+
   (field.options||[]).map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select>'+hint+error+'</div>';
 if(field.type==="textarea")return before+'<textarea'+common+' rows="3" placeholder="'+esc(field.placeholder||"")+'"></textarea>'+hint+error+'</div>';
 if(field.type==="file")return before+'<input'+common+' type="file">'+hint+error+'</div>';
 const type=["text","email","number","tel"].includes(field.type)?field.type:"text";
 const placeholder=type==="email"?"nome@usp.br":type==="number"?"Ex.: 2024":"Preenchimento demonstrativo";
 return before+'<input'+common+' type="'+type+'" placeholder="'+esc(placeholder)+'">'+hint+error+'</div>';
}

function setFieldError(input,invalid,doc){
 const wrapper=input.closest(".field");
 const error=wrapper?.querySelector(".field-error");
 if(invalid){
  input.setAttribute("aria-invalid","true");
  if(error){
   const missing=input.validity?.valueMissing;
   error.textContent=missing?"Preencha este campo obrigatório na prévia.":"Confira o formato deste campo na prévia.";
   error.hidden=false;
  }
 } else {
  input.removeAttribute("aria-invalid");
  if(error)error.hidden=true;
 }
}
export function validateDemoForm(form){
 if(!form)return false;
 const invalid=Array.from(form.querySelectorAll("input,select,textarea"))
  .filter(input=>input.willValidate && !input.checkValidity());
 const fields=Array.from(form.querySelectorAll("input,select,textarea"));
 for(const field of fields)setFieldError(field,invalid.includes(field));
 const summary=form.querySelector("#demo-errors");
 if(summary) {
  summary.hidden=invalid.length===0;
  if(invalid.length)summary.textContent="Confira "+invalid.length+" campo(s) destacado(s). Nenhum pedido foi enviado.";
 }
 if(invalid.length)invalid[0].focus({preventScroll:false});
 return invalid.length===0;
}
export function clearDemoFieldError(input){
 if(!input?.closest?.("#demo-form"))return;
 const valid=!input.willValidate || input.checkValidity();
 if(valid)setFieldError(input,false);
 const form=input.closest("form");
 if(form?.querySelectorAll('[aria-invalid="true"]').length===0){
  const summary=form.querySelector("#demo-errors");
  if(summary)summary.hidden=true;
 }
}
export function resetDemoFormValidation(form) {
 if(!form)return;
 form.querySelectorAll('[aria-invalid="true"]').forEach(input=>setFieldError(input,false));
 const summary=form.querySelector("#demo-errors");if(summary)summary.hidden=true;
}

/** Associa falhas de negócio do formulário docente aos campos, sem alterar sua regra de validação. */
export function showWorkflowFormErrors(form,names,message) {
 if(!form)return;
 const invalid=new Set(names||[]);
 let first=null;
 form.querySelectorAll("input,select,textarea").forEach(field=>{
  const bad=invalid.has(field.name);
  const error=field.closest(".wf-field")?.querySelector(".field-error");
  if(bad){
   field.setAttribute("aria-invalid","true");
   if(error){error.textContent="Verifique este valor na prévia.";error.hidden=false;}
   if(!first)first=field;
  } else {
   field.removeAttribute("aria-invalid");
   if(error)error.hidden=true;
  }
 });
 const summary=form.querySelector("#wf-errors");
 if(summary){summary.textContent=message||"Confira os campos destacados.";summary.hidden=invalid.size===0;}
 first?.focus({preventScroll:false});
}
export function clearWorkflowFieldError(input) {
 if(!input?.closest?.("#wf-docente-form"))return;
 input.removeAttribute("aria-invalid");
 const error=input.closest(".wf-field")?.querySelector(".field-error");
 if(error)error.hidden=true;
 const form=input.closest("form"),summary=form?.querySelector("#wf-errors");
 if(summary&&form.querySelectorAll('[aria-invalid="true"]').length===0)summary.hidden=true;
}
