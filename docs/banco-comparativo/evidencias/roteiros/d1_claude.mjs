// Confronto do mandato 03: a unidade de trabalho da proposta Claude
// (PR #13, fb9d607) no D1 LOCAL do Miniflare 4, com o DDL e as instruções
// geradas pela própria ferramenta (ddl_lib.mjs). Cobre a parte local dos
// portões G-D1-01 (batch desfaz tudo), G-D1-02 (reconstrução com
// defer_foreign_keys) e G-D1-03 (DDL completo) e a origem do relógio. Não
// substitui a prova no D1 remoto, que é do P1. Dados fictícios. Uso:
//   node --no-warnings d1_claude.mjs <ddl_lib.mjs> <miniflare/dist/src/index.js>
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import * as D from './d1_comum.mjs';
import * as K from './comum.mjs';

const C = await import(pathToFileURL(process.argv[2]).href);
const MF = process.argv[3];
const PROPOSTA = 'Claude'; const SHA = 'fb9d6077b6e125e7a6c6544e8e51586762b07a1e';
const arquivos = C.arquivosSql(C.PROPOSTA);
const ddl = D.dividir(arquivos.map((a) => a.sql).join('\n'));
let textoFixture = ''; C.dadosFicticios({ exec: (s) => { textoFixture += s; } }, { relogioControlado: false });
const fixture = D.dividir(textoFixture);
// Achado do D1 local: prepare() recusa a instrução seguida de comentário na
// mesma linha depois do ';' (o DDL comenta assim os índices). A carga tira
// só esse comentário final; o resto do texto vai como está.
const semComentarioFinal = (s) => s.replace(/;[ \t]*--[^\n]*$/, ';');
const comComentarioFinal = ddl.filter((s) => semComentarioFinal(s) !== s);
const saida = [];
let n = 9000; const id = () => C.uuid(++n);

async function base({ comFixture = true } = {}) {
  const x = await D.novoD1(MF);
  for (const s of ddl) await x.db.prepare(semComentarioFinal(s)).run();
  if (comFixture) {
    await x.db.batch(fixture.map((s) => x.db.prepare(s)));
    // O fixture data a vigência para o relógio controlado (1º/3/2027); no D1 o relógio é o real.
    // Como em cc_claude.mjs (CC-A2 e CC-A3), a atribuição e a sessão passam a valer de 1 h antes a 1 h depois de agora.
    const antes = K.iso(Date.now() - 3600e3); const depois = K.iso(Date.now() + 3600e3);
    await x.db.batch([x.db.prepare('UPDATE ace_atribuicoes SET inicio_em = ?1, concedida_em = ?1').bind(antes),
      x.db.prepare('UPDATE ace_sessoes SET criada_em = ?1, ultimo_uso_em = ?1, expira_em = ?2').bind(antes, depois)]);
  }
  return x;
}
// A unidade de trabalho no D1: as mesmas instruções e a mesma decisão (decidir) da ferramenta.
async function executar(db, uw) {
  const instr = uw.instrucoes.map(([sql, p]) => D.ordinal(sql, C.parametros(sql, p || {})));
  try {
    const res = await db.batch(instr.map((s) => D.preparar(db, s)));
    const leituras = []; const mudancas = [];
    uw.instrucoes.forEach(([sql], i) => { if (/^\s*SELECT\b/.test(sql)) leituras.push(res[i].results[0]); else mudancas.push(res[i].meta.changes); });
    const r = { ok: true, leituras, mudancas };
    return { ...r, decisao: C.decidir(r, uw), instrucoes: res.length, rows_read: D.somar(res, 'rows_read'), rows_written: D.somar(res, 'rows_written') };
  } catch (e) { const r = { ok: false, erro: e.message }; return { ...r, decisao: C.decidir(r, uw) }; }
}
// Captura as instruções que registrarRecusa mandaria ao banco (sem executar) e as roda no D1.
async function registrarRecusa(db, uw, decisao, outra) {
  const inst = []; const falso = { exec() {}, prepare(sql) { return { run(v) { inst.push([sql, v]); return { changes: 0 }; }, get(v) { inst.push([sql, v]); return undefined; } }; } };
  C.registrarRecusa(falso, uw, decisao, outra);
  await db.batch(inst.map(([sql, v]) => D.preparar(db, D.ordinal(sql, v))));
  return inst.length;
}
const foto = async (db) => ({ ...(await db.prepare(`SELECT estado_codigo AS estado, versao, encerrado_em FROM sol_solicitacoes WHERE id = ?`).bind(C.PEDIDO_TRT).first()),
  eventos: await D.conta(db, 'aud_eventos'), historico: await D.conta(db, 'sol_eventos'), alteracoes: await D.conta(db, 'aud_alteracoes'), marcas: await D.conta(db, 'sis_execucoes_em_curso') });

await D.caso(saida, 'D1-C01', `DDL completo da proposta (${arquivos.length} arquivos, ${ddl.length} instruções) no D1 local`, async () => {
  let comoEsta = null; { const y = await D.novoD1(MF); const i = ddl.indexOf(comComentarioFinal[0]);
    for (const s of ddl.slice(0, i)) await y.db.prepare(semComentarioFinal(s)).run();
    try { await y.db.prepare(ddl[i]).run(); } catch (e) { comoEsta = e.message; } await y.mf.dispose(); }
  const { mf, db } = await base({ comFixture: false });
  const tipos = (await db.prepare("SELECT type, count(*) AS n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' GROUP BY type ORDER BY type").all()).results;
  const fk = await db.prepare('PRAGMA foreign_keys').first();
  await mf.dispose(); return { objetos: tipos, foreign_keys: fk, comComentarioDepoisDoPontoEVirgula: comComentarioFinal.length, exemplo: comComentarioFinal[0], comoEstaNoD1: comoEsta ?? 'aceita' };
});
await D.caso(saida, 'D1-C02', 'conclusão TRT.PEDIDO.CONCLUIR em um batch: marca, guarda, classificação, escritas e limpeza', async () => {
  const { mf, db } = await base(); const a = await foto(db);
  const t0 = Date.now(); const x = await executar(db, C.concluirPedido(id(), 1)); const t1 = Date.now(); const d = await foto(db);
  const inst = Date.parse(x.decisao.instante);
  await mf.dispose();
  return { ok: x.decisao.resposta === 'SUCESSO' && d.estado === 'CONCLUIDO' && d.versao === 2 && d.marcas === 0 && d.historico === a.historico + 1,
    resposta: x.decisao.resposta, antes: a, depois: d, instanteDaDecisao: x.decisao.instante,
    relogio: { workerAntes: K.iso(t0), workerDepois: K.iso(t1), dentroDaJanela: inst >= t0 - 1 && inst <= t1 + 1 }, instrucoes: x.instrucoes, rows_read: x.rows_read, rows_written: x.rows_written };
});
await D.caso(saida, 'D1-C03', 'mesma execução repetida: REPETICAO sem escrita', async () => {
  const { mf, db } = await base(); const e = id(); await executar(db, C.concluirPedido(e, 1)); const a = await foto(db);
  const x = await executar(db, C.concluirPedido(e, 1)); const d = await foto(db); await mf.dispose();
  return { ok: x.decisao.resposta === 'REPETICAO' && JSON.stringify(a) === JSON.stringify(d), resposta: x.decisao.resposta, registrado: x.decisao.registrado, mudancas: x.mudancas };
});
await D.caso(saida, 'D1-C04', 'atribuição revogada antes do batch: NEGADO, nada do negócio muda; recusa gravada no segundo batch', async () => {
  const { mf, db } = await base();
  await db.prepare(`UPDATE ace_atribuicoes SET revogada_em = ?, revogada_por_pessoa_id = ?, motivo_revogacao = 'revogacao ficticia', versao = versao + 1 WHERE id = ?`).bind(C.AGORA, C.P_GESTOR, C.ATRIB_TRT).run();
  const a = await foto(db); const uw = C.concluirPedido(id(), 1); const x = await executar(db, uw); const d = await foto(db);
  const r = x.decisao.resposta === 'NEGADO' ? await registrarRecusa(db, uw, x.decisao, id()) : 0;
  const recusas = (await db.prepare("SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR'").first()).n; await mf.dispose();
  return { ok: x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'ATRIBUICAO_REVOGADA' && a.estado === d.estado && a.versao === d.versao && a.eventos === d.eventos && d.marcas === 0 && recusas === 1,
    resposta: x.decisao.resposta, motivo: x.decisao.motivo, antes: a, depois: d, instrucoesDaRecusa: r, recusasGravadas: recusas };
});
await D.caso(saida, 'D1-C05', 'escrita que falha depois de a guarda admitir (estado inexistente, chave estrangeira): o batch inteiro é desfeito (G-D1-01, parte local)', async () => {
  const { mf, db } = await base(); const a = await foto(db); const uw = C.concluirPedido(id(), 1);
  uw.instrucoes = uw.instrucoes.map(([s, p]) => [s.replace("SET estado_codigo = 'CONCLUIDO'", "SET estado_codigo = 'INEXISTENTE'"), p]);
  const x = await executar(db, uw); const d = await foto(db); await mf.dispose();
  return { ok: !x.ok && JSON.stringify(a) === JSON.stringify(d), erro: x.erro, antes: a, depois: d };
});
await D.caso(saida, 'D1-C06', "relógio do banco no D1 local: resolução, ordem entre batches e valor dentro de um batch", async () => {
  const { mf, db } = await base({ comFixture: false }); const lidos = [];
  for (let i = 0; i < 20; i++) lidos.push((await db.prepare("SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AS t").first()).t);
  const ordem = lidos.every((t, i) => i === 0 || t >= lidos[i - 1]);
  const r = await db.batch([db.prepare("SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AS t"),
    db.prepare('WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 300000) SELECT count(*) AS n FROM c'),
    db.prepare("SELECT strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AS t")]);
  await mf.dispose();
  return { formatoComMilissegundos: lidos.every((t) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t)), naoRecua: ordem, primeiro: lidos[0], ultimo: lidos[19],
    noMesmoBatch: { antes: r[0].results[0].t, depois: r[2].results[0].t, iguais: r[0].results[0].t === r[2].results[0].t } };
});
await D.caso(saida, 'D1-C07', 'reconstrução de sol_solicitacoes num batch com PRAGMA defer_foreign_keys = ON, com falha tardia e com sucesso (G-D1-02, parte local)', async () => {
  const { mf, db } = await base(); await executar(db, C.concluirPedido(id(), 1)); await executar(db, C.avisarAluno(id(), id(), id()));
  // O fecho de referências vem do mesmo DDL num SQLite local (o D1 não precisa listar as chaves).
  const local = C.novoBanco(arquivos); const t = 'sol_solicitacoes'; const fechoT = [t, ...K.fecho(local, t)];
  const def = (await db.prepare('SELECT sql FROM sqlite_master WHERE name = ?').bind(t).first()).sql;
  const nova = def.replace("origem IN ('PORTAL', 'MIGRACAO')", "origem IN ('PORTAL', 'MIGRACAO', 'BALCAO')");
  if (nova === def) throw new Error('CHECK de origem não encontrado');
  const cols = (await db.prepare(`PRAGMA table_xinfo("${t}")`).all()).results.filter((c) => c.hidden === 0).map((c) => `"${c.name}"`).join(', ');
  const objs = (await db.prepare("SELECT sql FROM sqlite_master WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL ORDER BY type, name").bind(t).all()).results.map((o) => o.sql);
  const passos = (falhaTardia) => ['PRAGMA defer_foreign_keys = ON', `CREATE TABLE "${t}__copia" AS SELECT ${cols} FROM "${t}"`, `DROP TABLE "${t}"`, nova,
    `INSERT INTO "${t}" (${cols}) SELECT ${cols} FROM "${t}__copia"`, `DROP TABLE "${t}__copia"`, ...objs,
    "INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, aplicada_em) VALUES ('0043_sol_origem_balcao.sql', 'sol', 'RECONSTRUCAO', 0, 'Confronto: amplia o CHECK de origem (D1 local).', '2027-03-01T12:00:00.000Z')",
    ...(falhaTardia ? ['CREATE TABLE "__falha_de_teste" (x INTEGER CHECK (x > 0))', 'INSERT INTO "__falha_de_teste" VALUES (0)'] : [])];
  const retrato = async () => { const o = {}; for (const x of fechoT) { const linhas = (await db.prepare(`SELECT * FROM "${x}"`).all()).results.map((r) => JSON.stringify(r)).sort(); o[x] = { n: linhas.length, sha256: K.sha(linhas.join('\n')) }; } return o; };
  const antes = await retrato();
  let erroTardio = null; try { await db.batch(passos(true).map((s) => db.prepare(s))); } catch (e) { erroTardio = e.message; }
  const aposFalha = await retrato(); const defAposFalha = (await db.prepare('SELECT sql FROM sqlite_master WHERE name = ?').bind(t).first()).sql;
  let erro = null; try { await db.batch(passos(false).map((s) => db.prepare(s))); } catch (e) { erro = e.message; }
  const depois = await retrato(); const objsDepois = (await db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL").bind(t).first()).n;
  let fk = null; try { fk = (await db.prepare('PRAGMA foreign_key_check').all()).results.length; } catch (e) { fk = 'PRAGMA recusado: ' + e.message.slice(0, 80); }
  const linhas = Object.values(antes).reduce((a, x) => a + x.n, 0); await mf.dispose();
  const iguais = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  return { ok: !!erroTardio && iguais(antes, aposFalha) && defAposFalha === def && !erro && iguais(antes, depois) && objsDepois === objs.length,
    fecho: fechoT.length, linhasNoFecho: linhas, falhaTardia: { erro: erroTardio, nadaMudou: iguais(antes, aposFalha) && defAposFalha === def },
    reconstrucao: { erro, linhasEChavesIguais: iguais(antes, depois), objetosRecriados: objsDepois, objetosAntes: objs.length }, foreign_key_check: fk };
});
const ok = saida.filter((r) => r.ok).length;
console.log(JSON.stringify({ resumo: { proposta: PROPOSTA, sha: SHA, total: saida.length, ok, ambiente: { node: process.version, miniflare: JSON.parse((await import('node:fs')).readFileSync(new URL('../../package.json', pathToFileURL(MF)), 'utf8')).version } } }));
