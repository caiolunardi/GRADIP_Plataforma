import { focusPageMain } from "./focus.js";

/**
 * Navegação de prévia: não possui significado de identidade/autorização.
 * @param {string} heading
 * @param {"aluno"|"servidor"|null} audience
 */
export function routeTitle(heading, audience) {
 const suffix = audience === "aluno" ? "Portal do Aluno"
  : audience === "servidor" ? "Portal dos Servidores" : "Laboratório Beta";
 return String(heading || "GRADIP") + " — GRADIP · " + suffix;
}

export function applyRouteLifecycle(doc, heading, audience, { moveFocus = false } = {}) {
 doc.title = routeTitle(heading, audience);
 if (moveFocus) focusPageMain(doc);
}
