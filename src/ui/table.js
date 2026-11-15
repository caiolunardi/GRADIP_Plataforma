import { esc } from "./escape.js";

/**
 * Tabela consultiva: rows é markup confiável gerado pelo renderizador,
 * nunca resposta de API; valores dinâmicos nas linhas devem ser escapados.
 */
export function renderTable(columns,rows,label="Tabela de registros demonstrativos") {
 if(!columns?.length)throw new TypeError("Colunas obrigatórias");
 const safeLabel=esc(label);
 return '<div class="table-scroll" role="region" tabindex="0" aria-label="'+safeLabel+'">'+
  '<table><caption class="visually-hidden">'+safeLabel+'</caption><thead><tr>'+
  columns.map(name=>'<th scope="col">'+esc(name)+'</th>').join("")+
  '</tr></thead><tbody>'+(rows||'<tr><td colspan="'+columns.length+'">Nenhum registro disponível nesta prévia.</td></tr>')+
  '</tbody></table></div>';
}
