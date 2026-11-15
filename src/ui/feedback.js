import { esc } from "./escape.js";

const STATES = Object.freeze({
 empty:{role:"status", tone:"info",text:"Nenhum resultado para os critérios selecionados."},
 loading:{role:"status", tone:"info",text:"Carregando informações da prévia."},
 error:{role:"alert", tone:"warning",text:"Não foi possível apresentar as informações."},
 success:{role:"status", tone:"info",text:"Ação demonstrativa concluída. Nenhum dado foi enviado."}
});

/**
 * Primitiva documental P1: estados em P2 devem migrar por consumidor,
 * sem fingir sucesso no backend e sem ocultar erros só em toast.
 * @param {"empty"|"loading"|"error"|"success"} kind
 * @param {string} [message]
 */
export function renderViewFeedback(kind, message="") {
 const info=STATES[kind];
 if(!info)throw new TypeError("Estado de UI desconhecido");
 return '<div class="notice notice-'+info.tone+'" role="'+info.role+'"'+
  (kind==="loading"?' aria-busy="true"':'')+'>'+esc(message||info.text)+'</div>';
}
