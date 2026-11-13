import { esc } from "./escape.js";

const messages=Object.freeze({
 "no-results":"Nenhum resultado para os filtros selecionados.",
 "no-data":"Ainda não há registros nesta prévia.",
 "error":"Não foi possível mostrar os registros. Tente novamente.",
 "permission":"Acesso a estes registros não autorizado."
});
export function renderEmptyState(kind="no-results",message="") {
 if(!Object.hasOwn(messages,kind))throw new TypeError("Estado vazio desconhecido");
 const role=kind==="error"?"alert":"status";
 return '<p class="empty-state" role="'+role+'">'+esc(message||messages[kind])+'</p>';
}
