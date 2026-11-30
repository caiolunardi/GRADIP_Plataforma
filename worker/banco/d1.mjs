// Acesso ao binding D1 (pacote P2 do banco). O D1 só aceita parâmetros
// ?N; as instruções do Worker são escritas com $nome, e cada $nome vira ?N
// na ordem da primeira ocorrência. Nenhum texto enviado ao prepare() tem
// comentário (CL-2): o SQL do Worker é escrito sem eles, e preparar()
// recusa o que tiver.

export function ordinal(sql, valores = {}) {
  const nomes = [];
  const texto = sql.replace(/\$([a-z_][a-z0-9_]*)/g, (_, nome) => {
    let i = nomes.indexOf(nome); if (i < 0) { nomes.push(nome); i = nomes.length - 1; }
    return `?${i + 1}`;
  });
  for (const n of nomes) if (valores[n] === undefined) throw new Error(`instrução sem o parâmetro $${n}: ${sql.slice(0, 80)}`);
  return { sql: texto, params: nomes.map((n) => valores[n]) };
}
const semLiterais = (sql) => sql.replace(/'(?:[^']|'')*'/g, "''");
export function preparar(db, sql, valores) {
  if (/--|\/\*/.test(semLiterais(sql))) throw new Error('instrução com comentário (CL-2): o prepare() do D1 recusa o comentário depois do ";"');
  const o = ordinal(sql, valores);
  const st = db.prepare(o.sql);
  return o.params.length ? st.bind(...o.params) : st;
}
// Soma de linhas lidas e escritas (meta do D1), para as medições da DP-16.
export function custoDe(resultados) {
  const c = { instrucoes: 0, linhas_lidas: 0, linhas_escritas: 0 };
  for (const r of resultados) { c.instrucoes++; c.linhas_lidas += r?.meta?.rows_read ?? 0; c.linhas_escritas += r?.meta?.rows_written ?? 0; }
  return c;
}
// Um batch do D1, que é uma transação: devolve, por instrução, a primeira
// linha (SELECT) ou o número de linhas alteradas, e o custo do batch.
export async function lote(db, instrucoes) {
  let preparadas;
  try { preparadas = instrucoes.map(([sql, v]) => preparar(db, sql, v)); } catch (e) { return { ok: false, erro: `preparo: ${e.message}`, preparo: true }; }
  try {
    const r = await db.batch(preparadas);
    const leituras = []; const mudancas = [];
    instrucoes.forEach(([sql], i) => { if (/^\s*SELECT\b/.test(sql)) leituras.push(r[i].results?.[0] ?? null); else mudancas.push(r[i].meta?.changes ?? 0); });
    return { ok: true, leituras, mudancas, custo: custoDe(r) };
  } catch (e) {
    return { ok: false, erro: String(e?.message ?? e) + (e?.cause ? ` | ${e.cause.message ?? e.cause}` : '') };
  }
}
export async function primeira(db, sql, valores = {}) { const r = await preparar(db, sql, valores).all(); return { linha: r.results?.[0] ?? null, custo: custoDe([r]) }; }
export async function todas(db, sql, valores = {}) { const r = await preparar(db, sql, valores).all(); return { linhas: r.results ?? [], custo: custoDe([r]) }; }
