// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md, H-P1-07 e
// H-P1-08): medições pelo binding, no banco com os dados fictícios da etapa
// dos controles. Tempo decorrido medido NESTE processo (ida e volta pela
// sessão remota do Wrangler, ou pelo D1 local), ao lado do que o D1 informa
// (meta.duration e meta.timings.sql_duration_ms, sem a rede). Não é CPU de
// Worker: a CPU só se mede num Worker na Cloudflare (etapa opcional
// "worker"). Mede:
//   - latência de um batch mínimo e de um batch típico (a unidade de
//     trabalho TRT.PEDIDO.CONCLUIR da ferramenta), repetidos;
//   - meta.rows_read das 13 consultas frequentes e das guardas de escrita da
//     ferramenta (CONSULTAS e GUARDAS do ddl.mjs), instrução a instrução;
//   - um batch com 60 instruções (mais que as 50 consultas por invocação do
//     Free), que aqui só mostra o batch passando; o limite por invocação só
//     se observa dentro de um Worker (etapa "worker").
// Uso: node --no-warnings medicoes.mjs <ddl_lib_d1.mjs> <ferramentas> <wrangler.jsonc> <estado v3 | remoto> <repetições>
import { pathToFileURL } from 'node:url';
import { abrirD1, metaDe } from './proxy.mjs';
import { ordinal } from '../p1-local/d1_sincrono.mjs';

const [lib, ferramentas, configuracao, estado, rep] = process.argv.slice(2);
const N = Number(rep) || 20;
const C = await import(pathToFileURL(lib).href);
const emitir = (o) => console.log(JSON.stringify(o));
const { db, fechar } = await abrirD1(ferramentas, configuracao, estado);
const preparar = ([sql, p]) => { const o = ordinal(sql, C.parametros(sql, p || {})); return o.params.length ? db.prepare(o.sql).bind(...o.params) : db.prepare(o.sql); };
const estat = (v) => { const s = [...v].sort((a, b) => a - b); const q = (f) => s[Math.min(s.length - 1, Math.floor(f * s.length))]; return { n: s.length, min: s[0], mediana: q(0.5), p90: q(0.9), max: s.at(-1) }; };
try {
  // Atribuição e sessão vigentes ao redor de agora (como o C13g), para a conclusão passar uma vez.
  const t0 = Date.now(); const iso = (t) => new Date(t).toISOString();
  await db.batch([db.prepare('UPDATE ace_atribuicoes SET inicio_em = ?1 WHERE id = ?2').bind(iso(t0 - 3600e3), C.ATRIB_TRT),
    db.prepare('UPDATE ace_sessoes SET criada_em = ?1, expira_em = ?2 WHERE id = ?3').bind(iso(t0 - 3600e3), iso(t0 + 3600e3), C.S_EQUIPE)]);

  // Latência.
  const minimo = []; const metaMin = [];
  for (let i = 0; i < N; i++) { const a = Date.now(); const r = await db.batch([db.prepare('SELECT 1 AS um')]); minimo.push(Date.now() - a); metaMin.push(metaDe(r[0].meta)); }
  emitir({ passo: 'latencia-batch-minimo', decorrido_ms: estat(minimo), sql_duration_ms: estat(metaMin.map((m) => m.sql_duration_ms ?? 0)), regiao: [...new Set(metaMin.map((m) => m.served_by_region))], primario: [...new Set(metaMin.map((m) => m.served_by_primary))] });
  const tipico = []; const respostas = []; const linhas = [];
  for (let i = 0; i < N; i++) {
    const uw = C.concluirPedido(C.uuid(700 + i), 1); const a = Date.now();
    let r; try { r = await db.batch(uw.instrucoes.map(preparar)); } catch (e) { r = null; respostas.push(`FALHA: ${e.message}`); }
    tipico.push(Date.now() - a);
    if (r) { const d = C.decidir({ ok: true, leituras: [r[2].results[0]] }, uw); respostas.push(d.resposta);
      linhas.push({ lidas: r.reduce((n, x) => n + (x.meta.rows_read ?? 0), 0), escritas: r.reduce((n, x) => n + (x.meta.rows_written ?? 0), 0), sql_ms: r.reduce((n, x) => n + (x.meta.timings?.sql_duration_ms ?? x.meta.duration ?? 0), 0) }); }
  }
  emitir({ passo: 'latencia-batch-tipico', operacao: 'TRT.PEDIDO.CONCLUIR (unidade de trabalho da ferramenta)', instrucoes: C.concluirPedido(C.uuid(700), 1).instrucoes.length,
    decorrido_ms: estat(tipico), sql_ms_somado: estat(linhas.map((x) => x.sql_ms)), respostas: Object.fromEntries([...new Set(respostas)].map((x) => [x, respostas.filter((y) => y === x).length])),
    linhas_por_batch: { lidas: estat(linhas.map((x) => x.lidas)), escritas: estat(linhas.map((x) => x.escritas)) } });

  // Linhas lidas das consultas frequentes (3 vezes cada; vale a última, já com o cache do D1 quente).
  for (const [nome, sql] of C.CONSULTAS) {
    const v = []; let m = null;
    for (let i = 0; i < 3; i++) { const a = Date.now(); const r = await db.prepare(sql).all(); v.push(Date.now() - a); m = metaDe(r.meta); }
    emitir({ passo: 'consulta-frequente', nome, rows_read: m.rows_read, rows_written: m.rows_written, sql_duration_ms: m.sql_duration_ms, decorrido_ms: v });
  }
  // As guardas de escrita: a unidade de trabalho inteira, com o meta de cada instrução (a guarda é a 2ª).
  for (const [nome, uw] of C.GUARDAS()) {
    const u = { ...uw, p: { ...uw.p, exec: C.uuid(780 + C.GUARDAS().findIndex(([n]) => n === nome)) } };
    const instr = u.instrucoes.map(([sql, p]) => [sql, { ...p, exec: u.p.exec }]);
    let r; try { r = await db.batch(instr.map(preparar)); } catch (e) { emitir({ passo: 'guarda', nome, erro: e.message }); continue; }
    emitir({ passo: 'guarda', nome, por_instrucao: r.map((x, i) => ({ i: i + 1, rows_read: x.meta.rows_read, rows_written: x.meta.rows_written })), guarda: { rows_read: r[1].meta.rows_read },
      total: { rows_read: r.reduce((n, x) => n + x.meta.rows_read, 0), rows_written: r.reduce((n, x) => n + x.meta.rows_written, 0) } });
  }
  // H-P1-08 visto de fora de um Worker: um batch de 60 instruções numa chamada.
  const sessenta = Array.from({ length: 60 }, (_, i) => db.prepare(`SELECT ${i + 1} AS i`));
  let b; try { const a = Date.now(); const r = await db.batch(sessenta); b = { ok: true, resultados: r.length, decorrido_ms: Date.now() - a }; } catch (e) { b = { ok: false, erro: e.message }; }
  emitir({ passo: 'batch-de-60-instrucoes', ...b, observacao: 'fora de um Worker não há o limite por invocação; a prova do limite fica para a etapa "worker"' });
} finally { await fechar(); }
