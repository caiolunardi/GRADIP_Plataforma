// Confronto do mandato 03: a MESMA operação nas três propostas, no D1 LOCAL
// do Miniflare 4, para comparar leituras e escritas: concluir um pedido de
// Trancamento Total pendente (PENDENTE → CONCLUIDO), pela equipe, com a
// versão lida 1, auditoria e histórico. Cada proposta roda o seu próprio
// caminho de escrita: Claude, a unidade de trabalho da ferramenta; Grok, os
// batches reais de servico.py capturados por d1_grok_tt.py; GPT, o
// service.mjs do autor com o d1Adapter dele. Nenhum recurso Cloudflare é
// criado. Dados fictícios. Uso:
//   node --no-warnings d1_equivalente.mjs <miniflare index.js> <ddl_lib.mjs> <plano TT do Grok> <revisao/lab do GPT>
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as D from './d1_comum.mjs';
import * as K from './comum.mjs';

const [MF, LIB, PLANO_GROK, LAB] = process.argv.slice(2);
const saida = [];
async function contagens(db) {
  const t = (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").all()).results.map((x) => x.name);
  const o = {}; for (const x of t) o[x] = await D.conta(db, x); return o;
}
const delta = (a, b) => Object.fromEntries(Object.keys(b).filter((k) => b[k] !== a[k]).map((k) => [k, b[k] - (a[k] ?? 0)]));
const medida = (lista) => ({ idasAoBanco: lista.length, instrucoes: lista.reduce((a, m) => a + m.length, 0),
  rows_read: lista.reduce((a, m) => a + m.reduce((x, y) => x + (y?.rows_read ?? 0), 0), 0), rows_written: lista.reduce((a, m) => a + m.reduce((x, y) => x + (y?.rows_written ?? 0), 0), 0) });

// ---------------- Claude ----------------
await D.caso(saida, 'EQ-Claude', 'Claude fb9d607: TRT.PEDIDO.CONCLUIR (unidade de trabalho, um batch)', async () => {
  const C = await import(pathToFileURL(LIB).href);
  const ddl = D.dividir(C.arquivosSql(C.PROPOSTA).map((a) => a.sql).join('\n')).map((s) => s.replace(/;[ \t]*--[^\n]*$/, ';'));
  let tf = ''; C.dadosFicticios({ exec: (s) => { tf += s; } }, { relogioControlado: false });
  const { mf, db } = await D.novoD1(MF);
  for (const s of ddl) await db.prepare(s).run();
  await db.batch(D.dividir(tf).map((s) => db.prepare(s)));
  const antesV = K.iso(Date.now() - 3600e3); const depoisV = K.iso(Date.now() + 3600e3);
  await db.batch([db.prepare('UPDATE ace_atribuicoes SET inicio_em = ?1, concedida_em = ?1').bind(antesV), db.prepare('UPDATE ace_sessoes SET criada_em = ?1, ultimo_uso_em = ?1, expira_em = ?2').bind(antesV, depoisV)]);
  const uw = C.concluirPedido(C.uuid(9901), 1); const a = await contagens(db);
  const res = await db.batch(uw.instrucoes.map(([sql, p]) => D.preparar(db, D.ordinal(sql, C.parametros(sql, p || {})))));
  const leituras = []; const mudancas = []; uw.instrucoes.forEach(([sql], i) => { if (/^\s*SELECT\b/.test(sql)) leituras.push(res[i].results[0]); else mudancas.push(res[i].meta.changes); });
  const decisao = C.decidir({ ok: true, leituras, mudancas }, uw); const d = await contagens(db);
  const estado = await db.prepare('SELECT estado_codigo, versao FROM sol_solicitacoes WHERE id = ?').bind(C.PEDIDO_TRT).first(); await mf.dispose();
  return { ok: decisao.resposta === 'SUCESSO' && estado.estado_codigo === 'CONCLUIDO', resultado: { resposta: decisao.resposta, ...estado }, medida: medida([res.map((x) => x.meta)]), linhasPorTabela: delta(a, d) };
});
// ---------------- Grok ----------------
await D.caso(saida, 'EQ-Grok', 'Grok 1e6297b: servico.transicionar para CONCLUIDO (leitura prévia de idempotência + um batch)', async () => {
  const P = JSON.parse(readFileSync(PLANO_GROK, 'utf8'));
  const { mf, db } = await D.novoD1(MF);
  for (const s of P.ddl) await db.prepare(s).run();
  const prep = (cmds) => cmds.map(([s, p]) => (p.length ? db.prepare(s).bind(...p) : db.prepare(s)));
  await db.batch(prep(P.semente)); await db.batch(prep(P.submissao)); const a = await contagens(db);
  const pre = await db.prepare(P.leitura_previa[0]).bind(...P.leitura_previa[1]).all();
  const res = await db.batch(prep(P.conclusao)); const d = await contagens(db);
  const estado = await db.prepare('SELECT estado_codigo, versao FROM sol_solicitacao WHERE id = ?').bind(P.sid).first(); await mf.dispose();
  return { ok: estado.estado_codigo === 'CONCLUIDO' && estado.versao === 2, resultado: estado, medida: medida([[pre.meta], res.map((x) => x.meta)]), linhasPorTabela: delta(a, d) };
});
// ---------------- GPT ----------------
await D.caso(saida, 'EQ-GPT', 'GPT c0b6e15: transitionRequest para COMPLETED (batch de repetição + batch de escrita, d1Adapter do autor)', async () => {
  const svc = await import(pathToFileURL(join(LAB, 'service.mjs')).href);
  const fx = await import(pathToFileURL(join(LAB, 'fixtures.mjs')).href);
  const { testKey } = await import(pathToFileURL(join(LAB, 'routes.mjs')).href);
  const plan = JSON.parse(readFileSync(join(LAB, 'plan.json'), 'utf8'));
  const { mf, db: binding } = await D.novoD1(MF);
  const base = svc.d1Adapter(binding); let gravar = null;
  const db = { first: (q) => base.first(q), async batch(q) { const r = await base.batch(q); if (gravar) gravar.push(r.map((x) => x.meta)); return r; } };
  const migrar = async (id) => { const m = plan.find((x) => x.id === id); await db.batch([...m.statements.map((s) => svc.sql(s)), svc.sql('INSERT INTO schema_migrations(version,sha256) VALUES(?,?)', m.id, m.sha256)]); };
  await migrar('001'); await db.batch(fx.baseFixtures); for (const id of ['002', '004', '005', '006']) await migrar(id);
  await db.batch(fx.domainFixtures); await migrar('007'); await migrar('008');
  await svc.submitRequest(db, 'alice', fx.submission('TOTAL_LEAVE'), testKey); const a = await contagens(binding);
  gravar = []; const r = await svc.transitionRequest(db, 'staff', { id: 'total_leave', unit: 'ip', grant: 'manage', key: 'eq:1', version: 1, next: 'COMPLETED' }, testKey);
  const lotes = gravar; gravar = null; const d = await contagens(binding);
  const estado = await binding.prepare('SELECT status, version FROM academic_request WHERE id = ?').bind('total_leave').first(); await mf.dispose();
  return { ok: estado.status === 'COMPLETED' && estado.version === 2 && !r.replay, resultado: estado, medida: medida(lotes), linhasPorTabela: delta(a, d) };
});
console.log(JSON.stringify({ resumo: { total: saida.length, ok: saida.filter((x) => x.ok).length, ambiente: { node: process.version, miniflare: JSON.parse(readFileSync(new URL('../../package.json', pathToFileURL(MF)), 'utf8')).version } } }));
