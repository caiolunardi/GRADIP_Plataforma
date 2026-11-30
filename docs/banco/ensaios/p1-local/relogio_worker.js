// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): Worker de ensaio
// do portão G-D1-01, rodado só no Miniflare local (relogio.mjs), com o
// binding DB sobre a cópia de um banco D1 local. Não é publicado. Na prova
// remota (P1_REMOTO.md), relogio.mjs chama o fetch() deste módulo dentro do
// processo Node, com o binding do getPlatformProxy; "linhas" no corpo reduz
// o INSERT … SELECT das sondas (padrão: 200 mil).
//   POST {op: 'sondas'}  medições do relógio do banco e da hora do Worker;
//   POST {op: 'lote', instrucoes: [{sql, params}]}  um DB.batch(), com a
//        hora do Worker (Date.now()) lida antes e depois.
const R = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const preparar = (db, { sql, params }) => (params && params.length ? db.prepare(sql).bind(...params) : db.prepare(sql));
const SEQ = (n) => `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${n})`;

async function sondas(db, linhasInsert = 200000) {
  const o = {};
  o.formato = (await db.prepare(`SELECT ${R} AS v`).first()).v;
  o.tres_chamadas_numa_linha = await db.prepare(`SELECT ${R} AS a, ${R} AS b, (SELECT ${R}) AS c`).first();
  // Uma instrução de um passo só (agregação sobre 300 mil linhas).
  o.agregacao_um_passo = await db.prepare(`${SEQ(300000)} SELECT count(DISTINCT x) AS distintos, min(x) AS primeiro, max(x) AS ultimo, count(*) AS linhas FROM (SELECT ${R} AS x FROM n)`).first();
  // Uma instrução que devolve muitas linhas, cada uma com algum trabalho.
  const linhas = (await db.prepare(`${SEQ(3000)} SELECT i, ${R} AS x, (${SEQ(300)} SELECT sum(i) FROM n) AS carga FROM n`).all()).results;
  o.muitas_linhas = { linhas: linhas.length, distintos: new Set(linhas.map((l) => l.x)).size, primeiro: linhas[0].x, ultimo: linhas.at(-1).x };
  // INSERT … SELECT de muitas linhas numa instrução (um passo).
  await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS ens_relogio (i INTEGER NOT NULL, x TEXT NOT NULL)'), db.prepare('DELETE FROM ens_relogio')]);
  await db.prepare(`INSERT INTO ens_relogio (i, x) ${SEQ(linhasInsert)} SELECT i, ${R} FROM n`).run();
  o.insert_select_um_passo = await db.prepare('SELECT count(DISTINCT x) AS distintos, count(*) AS linhas FROM ens_relogio').first();
  await db.prepare('DROP TABLE ens_relogio').run();
  // Três instruções num batch, a do meio pesada.
  const t0 = Date.now();
  const b = await db.batch([db.prepare(`SELECT ${R} AS v`), db.prepare(`${SEQ(300000)} SELECT count(*) AS n FROM n`), db.prepare(`SELECT ${R} AS v`)]);
  o.no_mesmo_batch = { primeira: b[0].results[0].v, terceira: b[2].results[0].v, worker_antes: t0, worker_depois: Date.now() };
  // Batches em sequência, com a hora do Worker antes e depois de cada um.
  o.entre_batches = [];
  for (let k = 0; k < 40; k++) { const a = Date.now(); const r = await db.batch([db.prepare(`SELECT ${R} AS v`)]); o.entre_batches.push({ worker_antes: a, banco: r[0].results[0].v, worker_depois: Date.now() }); }
  // Hora do Worker durante processamento sem E/S.
  const c0 = Date.now(); let x = 0; for (let i = 0; i < 2e7; i++) x += i % 7; o.worker_sem_es = { antes: c0, depois: Date.now(), conta: x };
  return o;
}

export default {
  async fetch(request, env) {
    const corpo = await request.json();
    if (corpo.op === 'sondas') return Response.json(await sondas(env.DB, corpo.linhas ?? 200000));
    if (corpo.op === 'lote') {
      const antes = Date.now();
      try {
        const r = await env.DB.batch(corpo.instrucoes.map((s) => preparar(env.DB, s)));
        return Response.json({ ok: true, worker_antes: antes, worker_depois: Date.now(), resultados: r.map((x) => ({ results: x.results ?? [], changes: x.meta?.changes })) });
      } catch (e) { return Response.json({ ok: false, worker_antes: antes, worker_depois: Date.now(), erro: String(e?.message ?? e) }); }
    }
    return new Response('operação desconhecida', { status: 400 });
  },
};
