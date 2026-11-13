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

/**
 * Tagged template para conteúdo dinâmico novo: toda interpolação é texto
 * (escape inclusive em atributo entre aspas). Nunca interpolar atributos
 * inteiros, URLs, CSS ou JavaScript; essas posições exigem API própria.
 * Ícones/markup confiável devem ser compostos fora das interpolações.
 */
export function safeHtml(strings, ...values) {
 return strings.reduce((out,part,i)=>out+part+(i<values.length?esc(values[i]):""),"");
}
