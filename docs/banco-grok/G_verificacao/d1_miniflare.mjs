// Verificação de compatibilidade com o D1 LOCAL (Miniflare 4/workerd). Nenhum recurso Cloudflare é criado:
// o banco é um arquivo temporário do Miniflare. Uso: (cd /tmp/d1mf4 && npm i miniflare@4) ; MINIFLARE=/tmp/d1mf4/node_modules/miniflare/dist/src/index.js node d1_miniflare.mjs plano.json
import fs from "node:fs";
const { Miniflare } = await import(process.env.MINIFLARE ?? "miniflare");
const plano = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const mf = new Miniflare({ modules: true, script: "export default { fetch() { return new Response(\"ok\") } }", d1Databases: ["DB"] });
const db = await mf.getD1Database("DB");
const out = []; let ok = 0, total = 0;
const caso = async (id, desc, fn) => { total++; try { const d = await fn(); ok++; out.push(`[PASS] ${id} ${desc}${d ? " — " + d : ""}`); }
  catch (e) { out.push(`[FAIL] ${id} ${desc} — ${e.message}`); } };
const prep = (cmds) => cmds.map(([s, p]) => db.prepare(s).bind(...p));
const conta = async (t) => (await db.prepare(`SELECT count(*) n FROM ${t}`).first()).n;
const esperaErro = async (padrao, fn) => { try { await fn(); } catch (e) { if (String(e.message).includes(padrao)) return e.message.slice(0, 120); throw new Error(`erro inesperado: ${e.message}`); } throw new Error(`esperado erro ${padrao}`); };

await caso("D1-01", `DDL completo (${plano.ddl.length} instruções) aplicado no D1 local`, async () => {
  for (const s of plano.ddl) await db.prepare(s).run();
  const n = await db.prepare("SELECT type, count(*) n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' GROUP BY type ORDER BY type").all();
  return JSON.stringify(n.results);
});
await caso("D1-02", "PRAGMA foreign_keys no D1 local", async () => {
  const r = await db.prepare("PRAGMA foreign_keys").first(); return `foreign_keys=${JSON.stringify(r)}`;
});
await caso("D1-03", "semente sintética via batch()", async () => {
  const r = await db.batch(prep(plano.semente));
  return `instruções=${r.length} rows_written=${r.reduce((a, x) => a + (x.meta?.rows_written ?? 0), 0)}`;
});
await caso("D1-04", "submissão real do serviço (asserções + upsert de protocolo + gatilhos + auditoria + job + idempotência) em 1 batch", async () => {
  const r = await db.batch(prep(plano.submissao));
  const w = r.reduce((a, x) => a + (x.meta?.rows_written ?? 0), 0), rd = r.reduce((a, x) => a + (x.meta?.rows_read ?? 0), 0);
  const s = await db.prepare("SELECT protocolo, estado_codigo FROM sol_solicitacao WHERE id = ?").bind(plano.sid).first();
  const h = await db.prepare("SELECT count(*) n FROM sol_historico_estado WHERE solicitacao_id = ?").bind(plano.sid).first();
  if (s.protocolo !== "EXC-20271-00001" || h.n !== 1) throw new Error(JSON.stringify([s, h]));
  return `protocolo=${s.protocolo} historico=${h.n} rows_read=${rd} rows_written=${w}`;
});
await caso("D1-05", "transição real em 1 batch", async () => {
  const r = await db.batch(prep(plano.transicao));
  const w = r.reduce((a, x) => a + (x.meta?.rows_written ?? 0), 0), rd = r.reduce((a, x) => a + (x.meta?.rows_read ?? 0), 0);
  const s = await db.prepare("SELECT estado_codigo, versao FROM sol_solicitacao WHERE id = ?").bind(plano.sid).first();
  if (s.estado_codigo !== "CONCLUIDO" || s.versao !== 2) throw new Error(JSON.stringify(s));
  return `estado=${s.estado_codigo} versao=${s.versao} rows_read=${rd} rows_written=${w}`;
});
await caso("D1-11", "executor: reservar + concluir job (batches reais) — custo em linhas", async () => {
  const soma = (r, k) => r.reduce((a, x) => a + (x.meta?.[k] ?? 0), 0);
  const r1 = await db.batch(prep(plano.job_reservar)); const r2 = await db.batch(prep(plano.job_concluir));
  const e = await db.prepare("SELECT estado FROM int_job WHERE tipo = 'EMAIL_RECIBO' AND entidade_id = ?").bind(plano.sid).first();
  if (e.estado !== "CONCLUIDO") throw new Error(JSON.stringify(e));
  return `reservar rows_read=${soma(r1, "rows_read")} rows_written=${soma(r1, "rows_written")}; concluir rows_read=${soma(r2, "rows_read")} rows_written=${soma(r2, "rows_written")}`;
});
await caso("D1-12", "consultas típicas: fila de 50 pendentes por tipo e visão de pendências — rows_read", async () => {
  const a = await db.prepare("SELECT id, protocolo FROM sol_solicitacao WHERE tipo_codigo = 'EXCLUSAO_DISCIPLINAS' AND estado_codigo = 'PENDENTE' ORDER BY submetida_em LIMIT 50").run();
  const b = await db.prepare("SELECT * FROM sol_pendencias_por_tipo").run();
  return `fila rows_read=${a.meta.rows_read}; pendências rows_read=${b.meta.rows_read} (base com 1 pedido; cresce com o nº de pedidos pendentes)`;
});
await caso("D1-06", "batch com asserção falha (versão obsoleta) aborta tudo e propaga a mensagem CONFLITO_VERSAO", async () => {
  const antes = [await conta("aud_evento"), await conta("sys_idempotencia"), await conta("sol_historico_estado")];
  const m = await esperaErro("CONFLITO_VERSAO", () => db.batch(prep(plano.conflito)));
  const depois = [await conta("aud_evento"), await conta("sys_idempotencia"), await conta("sol_historico_estado")];
  if (JSON.stringify(antes) !== JSON.stringify(depois)) throw new Error(`resíduo ${antes} -> ${depois}`);
  return `msg="${m}" contagens inalteradas ${JSON.stringify(depois)}`;
});
await caso("D1-07", "batch: 1ª instrução válida + 2ª violando FK -> 1ª desfeita (atomicidade)", async () => {
  const antes = await conta("org_contato");
  await esperaErro("FOREIGN KEY", () => db.batch([
    db.prepare("INSERT INTO org_contato (id, unidade_id, tipo, valor, criado_em) SELECT 'ct-1', id, 'EMAIL', 'setor@exemplo.invalid', '2026-11-13T00:00:00.000Z' FROM org_unidade LIMIT 1"),
    db.prepare("INSERT INTO org_contato (id, unidade_id, tipo, valor, criado_em) VALUES ('ct-2', 'inexistente', 'EMAIL', 'x@exemplo.invalid', '2026-11-13T00:00:00.000Z')")]));
  const depois = await conta("org_contato"); if (antes !== depois) throw new Error(`${antes}->${depois}`);
  return `org_contato ${antes}->${depois}`;
});
await caso("D1-08", "gatilhos append-only, proibição de DELETE e versão funcionam no D1", async () => {
  const a = await esperaErro("APPEND_ONLY", () => db.prepare("UPDATE aud_evento SET resultado = 'ERRO'").run());
  const b = await esperaErro("EXCLUSAO_FISICA_PROIBIDA", () => db.prepare("DELETE FROM sol_solicitacao").run());
  const c = await esperaErro("VERSAO_NAO_INCREMENTADA", () => db.prepare("UPDATE pes_pessoa SET nome_civil = 'X Y' WHERE id = ?").bind(plano.aluno).run());
  return "APPEND_ONLY, EXCLUSAO_FISICA_PROIBIDA, VERSAO_NAO_INCREMENTADA";
});
await caso("D1-09", "gatilho com json_each (tipo de documento) funciona no D1", async () => {
  await esperaErro("DOCUMENTO_INVALIDO", () => db.prepare("INSERT INTO doc_arquivo (id,tipo_codigo,nome_arquivo,mime,bytes,sha256,classificacao,situacao,criado_em) VALUES ('d1','COLACAO_DOCUMENTO','a.exe','application/x-msdownload',10,?,3,'AGUARDANDO_UPLOAD','2026-11-13T00:00:00.000Z')").bind("a".repeat(64)).run());
  await db.prepare("INSERT INTO doc_arquivo (id,tipo_codigo,nome_arquivo,mime,bytes,sha256,classificacao,situacao,criado_em) VALUES ('d2','COLACAO_DOCUMENTO','a.pdf','application/pdf',10,?,3,'AGUARDANDO_UPLOAD','2026-11-13T00:00:00.000Z')").bind("a".repeat(64)).run();
  return "mime proibido recusado; PDF aceito";
});
await caso("D1-10", "transição não cadastrada recusada por gatilho no D1", async () =>
  esperaErro("TRANSICAO_INVALIDA", () => db.prepare("UPDATE sol_solicitacao SET estado_codigo = 'CANCELADO', versao = versao + 1 WHERE id = ?").bind(plano.sid).run()));
let versao = "indisponível";
try { versao = (await db.prepare("SELECT sqlite_version() v").first()).v; } catch (e) { versao = `bloqueada pelo D1 (${String(e.message).slice(0, 60)})`; }
const pkg = JSON.parse(fs.readFileSync(new URL("package.json", import.meta.resolve(process.env.MINIFLARE ?? "miniflare").replace(/dist\/src\/index\.js$/, "")), "utf8"));
out.unshift(`D1 local (Miniflare ${pkg.version}/workerd) — sqlite_version(): ${versao} — ${new Date().toISOString()}`);
out.push(`TOTAL: ${ok}/${total} PASS`);
console.log(out.join("\n"));
await mf.dispose();
process.exit(ok === total ? 0 : 1);
