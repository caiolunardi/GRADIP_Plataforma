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

// Consulta somente leitura: exatamente uma instrução, começando por SELECT,
// WITH ou VALUES (ou PRAGMA de leitura da lista), sem palavra mutante fora de
// literais. Recusa estrutural: o adaptador de consulta nunca repassa SQL que
// não passe aqui.
const MUTANTE = /\b(?:INSERT|UPDATE|DELETE|REPLACE(?!\s*\()|UPSERT|CREATE|DROP|ALTER|ATTACH|DETACH|VACUUM|REINDEX|ANALYZE|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|TRUNCATE|PRAGMA)\b/i;
const PRAGMA_LEITURA = /^PRAGMA\s+(?:foreign_key_check|table_info|table_list|index_list|index_info|foreign_key_list)\s*(?:\(\s*[A-Za-z0-9_]+\s*\))?$/i;
export function exigirSomenteLeitura(sql) {
  if (typeof sql !== 'string') falharSql('CONSULTA_INVALIDA');
  // Tira literais, identificadores entre aspas e comentários antes de olhar.
  const limpo = sql.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""').replace(/`[^`]*`/g, '``').replace(/\[[^\]]*\]/g, '[]')
    .replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').trim().replace(/;\s*$/, '');
  if (/[;]/.test(limpo) || /'|"/.test(limpo.replace(/''|""/g, ''))) falharSql('CONSULTA_COM_MAIS_DE_UMA_INSTRUCAO');
  if (PRAGMA_LEITURA.test(limpo)) return sql;
  if (!/^(?:SELECT|WITH|VALUES)\b/i.test(limpo) || MUTANTE.test(limpo)) falharSql('CONSULTA_MUTANTE_RECUSADA');
  return sql;
}
function falharSql(motivo) { const e = new Error(motivo); e.motivo = motivo; throw e; }
