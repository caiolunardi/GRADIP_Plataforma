// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): o lado assíncrono
// da ponte com o D1 local. Roda numa worker thread do Node; cada banco é o
// binding DB que o getPlatformProxy do próprio Wrangler monta sobre uma
// pasta de estado local (a mesma estrutura que o `wrangler d1 migrations
// apply --local --persist-to` grava). Nada vai à Cloudflare: não há conta,
// token nem banco remoto. O lado síncrono está em d1_sincrono.mjs.
import { workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const { porta, sinal, ferramentas, configuracao, maxAbertos } = workerData;
const aviso = new Int32Array(sinal);
const require = createRequire(join(ferramentas, 'package.json'));
const wrangler = await import(pathToFileURL(require.resolve('wrangler')).href);
const bancos = new Map(); // id -> { persistencia, proxy, uso }
let relogio = 0;

async function abrir(id) {
  const b = bancos.get(id); if (!b) throw new Error(`banco ${id} não registrado`);
  b.uso = ++relogio;
  if (!b.proxy) {
    const vivos = [...bancos.values()].filter((x) => x.proxy).sort((x, y) => x.uso - y.uso);
    while (vivos.length >= maxAbertos) { const velho = vivos.shift(); await velho.proxy.dispose(); velho.proxy = null; }
    b.proxy = await wrangler.getPlatformProxy({ configPath: configuracao, persist: { path: b.persistencia } });
  }
  return b.proxy.env.DB;
}
const preparar = (db, { sql, params }) => (params.length ? db.prepare(sql).bind(...params) : db.prepare(sql));
const meta = (m = {}) => ({ changes: m.changes, last_row_id: m.last_row_id, rows_read: m.rows_read, rows_written: m.rows_written });

async function tratar(m) {
  if (m.op === 'registrar') { bancos.set(m.id, { persistencia: m.persistencia, proxy: null, uso: 0 }); return true; }
  if (m.op === 'fechar') { const b = bancos.get(m.id); if (b?.proxy) { await b.proxy.dispose(); b.proxy = null; } return true; }
  if (m.op === 'fim') { for (const b of bancos.values()) if (b.proxy) { await b.proxy.dispose(); b.proxy = null; } return true; }
  const db = await abrir(m.id);
  if (m.op === 'lote') return (await db.batch(m.instrucoes.map((s) => preparar(db, s)))).map((r) => ({ results: r.results ?? [], meta: meta(r.meta) }));
  const st = preparar(db, m);
  if (m.modo === 'run') return meta((await st.run()).meta);
  if (m.modo === 'first') return (await st.first()) ?? null;
  if (m.modo === 'all') return (await st.all()).results;
  throw new Error(`operação desconhecida: ${m.op}/${m.modo}`);
}
porta.on('message', async (m) => {
  let r;
  try { r = { ok: true, valor: await tratar(m) }; }
  catch (e) { r = { ok: false, erro: String(e?.message ?? e), causa: e?.cause ? String(e.cause.message ?? e.cause) : undefined }; }
  porta.postMessage(r);
  Atomics.store(aviso, 0, 1); Atomics.notify(aviso, 0);
});
porta.postMessage({ ok: true, valor: 'pronta' }); Atomics.store(aviso, 0, 1); Atomics.notify(aviso, 0);
