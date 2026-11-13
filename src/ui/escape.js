/**
 * Escape de texto para HTML e atributos entre aspas duplas.
 * Não serve para JavaScript inline, CSS, URLs ou HTML considerado confiável.
 * Valores de domínio nunca são permitidos como markup não revisado.
 * @param {unknown} value
 * @returns {string}
 */
export function esc(value) {
 const entities = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
 return String(value ?? "").replace(/[&<>"']/g, char => entities[char]);
}
