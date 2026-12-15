// Funções comuns das provas em D1 LOCAL do confronto do mandato 03.
// Miniflare 4 (workerd) com um banco D1 temporário do próprio Miniflare:
// nenhum recurso Cloudflare é criado, nada sai da máquina. Dados fictícios.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const AQUI = dirname(fileURLToPath(import.meta.url));
export async function novoD1(miniflare) {
  const { Miniflare } = await import(miniflare);
  const mf = new Miniflare({ modules: true, script: 'export default { fetch() { return new Response("ok") } }', d1Databases: ['DB'] });
  return { mf, db: await mf.getD1Database('DB') };
}
// Divide SQL em instruções com sqlite3.complete_statement (d1_dividir.py).
export function dividir(texto) {
  const r = spawnSync('python3', [join(AQUI, 'd1_dividir.py')], { input: texto, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
}
// O D1 só aceita parâmetros anônimos (?) ou ordinais (?N). Cada $nome vira
// ?N na ordem da primeira ocorrência, com o mesmo critério de parametros()
// da ferramenta do Claude (/\$([a-z_]+)/).
export function ordinal(sql, valores = {}) {
  const nomes = [];
  const texto = sql.replace(/\$([a-z_]+)/g, (_, nome) => { let i = nomes.indexOf(nome); if (i < 0) { nomes.push(nome); i = nomes.length - 1; } return `?${i + 1}`; });
  for (const n of nomes) if (valores[n] === undefined) throw new Error(`sem valor para $${n}`);
  return { sql: texto, params: nomes.map((n) => valores[n]) };
}
export const preparar = (db, { sql, params }) => (params.length ? db.prepare(sql).bind(...params) : db.prepare(sql));
export const somar = (res, campo) => res.reduce((a, x) => a + (x.meta?.[campo] ?? 0), 0);
export async function conta(db, t) { return (await db.prepare(`SELECT count(*) AS n FROM "${t}"`).first()).n; }
export async function caso(saida, id, descricao, fn) {
  try { const d = await fn(); saida.push({ id, ok: d.ok !== false, descricao, ...d }); }
  catch (e) { saida.push({ id, ok: false, descricao, erro: e.message }); }
  const r = saida[saida.length - 1]; console.log(JSON.stringify(r));
}
