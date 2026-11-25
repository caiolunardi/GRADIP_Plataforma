// Utilidades de SQL dos drivers externos P3. Sem dependência do produto.
export const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
// Relógio do próprio D1 (mesma forma das marcas do produto).
export const AGORA = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
export const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
// Separa um arquivo gerado pelos lotes (uma instrução por ";\n") em
// instruções; linhas que são só comentário saem. Os SQL dos lotes nunca têm
// ";\n" dentro de literal (os valores passam por q() e são de uma linha).
export function instrucoes(sql) {
  return String(sql).split(/;[ \t]*\r?\n/).map((s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n').trim()).filter(Boolean);
}
// Guarda dentro do próprio arquivo: a primeira instrução aborta a importação
// (json_extract de texto inválido) se o estado não for o esperado.
export const abortarSe = (condicaoOk, motivo) => `SELECT CASE WHEN ${condicaoOk} THEN 1 ELSE json_extract(${q(motivo)},'$') END`;
