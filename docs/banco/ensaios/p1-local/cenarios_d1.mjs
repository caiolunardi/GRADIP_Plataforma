// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md), portões G-D1-03 e
// H-P1-04: os cenários C1 a C13 do ddl.mjs, sem reescrevê-los, no SQLite
// em memória (como a ferramenta) e no D1 local, em que cada banco novo é
// uma cópia do estado que o `wrangler d1 migrations apply --local` criou.
// O D1 roda duas vezes: com o meta.changes do D1 como número de linhas de
// cada instrução e com SELECT changes() (d1_sincrono.mjs). Depois, os tipos
// gravados por uma mesma sequência de operações nos dois bancos. Dados
// fictícios. Uso:
//   node --no-warnings cenarios_d1.mjs <ddl_lib_d1.mjs> <estado modelo> <pasta de trabalho> <ferramentas> <wrangler.jsonc>
import { pathToFileURL } from 'node:url';
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { abrirPonte, fabrica, adaptacoes, config, diferencasDeContagem, fabricaUnicaCompartilhada } from './d1_sincrono.mjs';
import { consultar } from './retrato.mjs';

const [lib, modelo, raiz, ferramentas, configuracao] = process.argv.slice(2);
const C = await import(pathToFileURL(lib).href);
const proposta = C.arquivosSql(C.PROPOSTA); const simulacao = C.arquivosSql(C.SIMULACAO);
const nomes = proposta.map((a) => a.nome).join();
const idDe = (t) => (t.match(/^(C\d+[a-z]?)/) || [null, t.slice(0, 12)])[1];
const emitir = (o) => console.log(JSON.stringify(o));

const sqlite = C.cenarios(proposta, simulacao);
const p = abrirPonte({ ferramentas, configuracao, maxAbertos: 3 });
const rodarD1 = (contagem) => {
  config.contagem = contagem; let bancos = 0;
  const novo = fabrica(p, modelo, `${raiz}/cenarios-${contagem === 'meta' ? 'meta' : 'changes'}`);
  globalThis.ENSAIO_D1 = { novoBanco: (arquivos) => { if (arquivos.map((a) => a.nome).join() !== nomes) throw new Error('novoBanco com outros arquivos'); bancos++; return novo(); } };
  const t0 = Date.now(); const antes = adaptacoes.length;
  try { return { r: C.cenarios(proposta, simulacao), ms: Date.now() - t0, bancos, adaptacoes: adaptacoes.slice(antes) }; }
  finally { delete globalThis.ENSAIO_D1; }
};
const comMeta = rodarD1('meta');
const comChanges = rodarD1('changes()');

const porId = (lista) => new Map(lista.map((x) => [idDe(x.texto), x]));
const a = porId(sqlite); const b = porId(comMeta.r); const c = porId(comChanges.r);
for (const [id, x] of a) {
  const y = b.get(id); const z = c.get(id);
  emitir({ id, sqlite: x.ok, d1_meta_changes: y?.ok ?? null, d1_changes: z?.ok ?? null, mesmo_texto: x.texto === z?.texto, texto: x.texto,
    ...(x.texto !== z?.texto ? { texto_d1: z?.texto } : {}) });
}
const contar = (m) => [...m.values()].filter((x) => x.ok).length;
emitir({ resumo_cenarios: { total: a.size, ids_iguais: [...a.keys()].join() === [...c.keys()].join(), sqlite_ok: contar(a), d1_meta_changes_ok: contar(b), d1_changes_ok: contar(c),
  divergentes_meta_changes: [...a.keys()].filter((id) => a.get(id).ok !== b.get(id)?.ok), divergentes_changes: [...a.keys()].filter((id) => a.get(id).ok !== c.get(id)?.ok),
  bancos_d1_por_rodada: [comMeta.bancos, comChanges.bancos], ms_por_rodada: [comMeta.ms, comChanges.ms] } });
emitir({ adaptacoes_usadas: [...new Set(comChanges.adaptacoes.map((x) => x.tipo))].map((tipo) => ({ tipo, vezes: comChanges.adaptacoes.filter((x) => x.tipo === tipo).length, exemplos: [...new Set(comChanges.adaptacoes.filter((x) => x.tipo === tipo).map((x) => x.detalhe))].slice(0, 3) })) });
const difs = new Map(); for (const d of diferencasDeContagem) { const k = `${d.instrucao} | meta.changes=${d.meta_changes} changes()=${d.changes}`; difs.set(k, (difs.get(k) || 0) + 1); }
emitir({ meta_changes_diferente_de_changes: [...difs].map(([k, n]) => ({ caso: k, vezes: n })) });

// H-P1-04: a mesma sequência nos dois bancos; valor e tipo de cada coluna de cada linha.
config.contagem = 'changes()';
const sequencia = (db) => {
  C.dadosFicticios(db);
  return [C.executar(db, C.concluirPedido(C.uuid(101), 1)), C.executar(db, C.concluirPedido(C.uuid(102), 1)),
    C.executar(db, C.avisarAluno(C.uuid(180), C.uuid(181), C.uuid(182))),
    C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', C.uuid(161))), C.executar(db, C.receberColacao(C.PEDIDO_COL_B, 'chave-ficticia-col-b', C.uuid(162)))]
    .map((x) => x.decisao.resposta);
};
const despejo = (db) => {
  const tabelas = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'd1_migrations' ORDER BY name").all().map((x) => x.name);
  const o = {};
  for (const t of tabelas) {
    const cols = db.prepare(`PRAGMA table_xinfo("${t}")`).all().filter((x) => x.hidden !== 1).map((x) => x.name);
    o[t] = db.prepare(`SELECT ${cols.map((k) => `"${k}" AS "v_${k}", typeof("${k}") AS "t_${k}"`).join(', ')} FROM "${t}"`).all().map((r) => JSON.stringify(cols.map((k) => [r[`v_${k}`], r[`t_${k}`]]))).sort();
  }
  return o;
};
const s = C.novoBanco(proposta); const respS = sequencia(s); const dS = despejo(s);
globalThis.ENSAIO_D1 = { novoBanco: fabrica(p, modelo, `${raiz}/tipos`) };
const d = C.novoBanco(proposta); delete globalThis.ENSAIO_D1;
const respD = sequencia(d); const dD = despejo(d);
// Na rota B, sis_migracoes_registro tem as 18 linhas do registro do ensaio, que o SQLite da ferramenta não grava: fica fora da comparação e é contada à parte.
const fora = dD.sis_migracoes_registro?.length && !dS.sis_migracoes_registro?.length ? ['sis_migracoes_registro'] : [];
const tabelas = Object.keys(dS).filter((t) => !fora.includes(t)); const diferentes = tabelas.filter((t) => JSON.stringify(dS[t]) !== JSON.stringify(dD[t]));
const tiposGravados = {}; for (const t of tabelas) for (const linha of dS[t]) for (const [, tipo] of JSON.parse(linha)) tiposGravados[tipo] = (tiposGravados[tipo] || 0) + 1;
emitir({ id: 'H-P1-04-gravados', respostas_sqlite: respS, respostas_d1: respD, tabelas: tabelas.length, fora_da_comparacao: fora.map((t) => `${t} (${dD[t].length} linhas no D1, ${dS[t].length} no SQLite)`), linhas: tabelas.reduce((n, t) => n + dS[t].length, 0),
  tabelas_iguais_em_valor_e_tipo: tabelas.length - diferentes.length, diferentes, ...(diferentes.length ? { exemplo: { tabela: diferentes[0], sqlite: dS[diferentes[0]].slice(0, 2), d1: (dD[diferentes[0]] || []).slice(0, 2) } } : {}),
  valores_por_tipo: tiposGravados, ok: diferentes.length === 0 && JSON.stringify(respS) === JSON.stringify(respD) && Object.keys(dD).length === tabelas.length + fora.length });
const sonda = 'SELECT typeof(?1) AS inteiro, typeof(?2) AS fracao, typeof(?3) AS texto, typeof(?4) AS nulo';
const valores = [1, 1.5, 'x', null];
const tipoD1 = d.valor(p.chamar({ op: 'um', id: d.id, sql: sonda, params: valores, modo: 'first' }));
let booleanoD1; try { booleanoD1 = d.valor(p.chamar({ op: 'um', id: d.id, sql: 'SELECT typeof(?1) AS t, ?1 AS v', params: [true], modo: 'first' })); } catch (e) { booleanoD1 = 'erro: ' + e.message; }
let booleanoS; try { booleanoS = s.prepare('SELECT typeof(?) AS t').get(true); } catch (e) { booleanoS = 'erro: ' + e.message; }
emitir({ id: 'H-P1-04-parametros', parametros: valores, sqlite: s.prepare(sonda.replace(/\?\d/g, '?')).get(...valores), d1: tipoD1, booleano: { sqlite: booleanoS, d1: booleanoD1 } });

// C9 em detalhe: a mesma receita do cenário, com a mensagem de erro de cada motor e o estado depois.
const RECEITA_C9 = `BEGIN; PRAGMA defer_foreign_keys = ON;
      CREATE TABLE gh_grupos_nova AS SELECT * FROM gh_grupos; DROP TABLE gh_grupos; ALTER TABLE gh_grupos_nova RENAME TO gh_grupos; COMMIT;`;
const c9 = (db) => {
  C.dadosFicticios(db); db.exec(`INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em) VALUES ('${C.ATRIB_GH}', 'PSA', '${C.AGORA}')`);
  const esquema = () => JSON.stringify(db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name <> 'd1_migrations' ORDER BY type, name").all());
  const antes = esquema(); let erro = null; let causa;
  try { db.exec(RECEITA_C9); } catch (e) { erro = e.message; causa = e.causa; try { db.exec('ROLLBACK'); } catch { /* sem transação aberta */ } }
  return { erro, ...(causa ? { causa } : {}), tem_FOREIGN_KEY_na_mensagem: /FOREIGN KEY/.test(erro || ''), esquema_igual_depois: esquema() === antes,
    foreign_key_check: db.prepare('PRAGMA foreign_key_check').all().length, gh_grupos_nova: db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = 'gh_grupos_nova'").get().n };
};
const c9s = c9(C.novoBanco(proposta));
globalThis.ENSAIO_D1 = { novoBanco: fabrica(p, modelo, `${raiz}/c9`) };
const c9d = c9(C.novoBanco(proposta)); delete globalThis.ENSAIO_D1;
emitir({ id: 'C9-detalhe', sqlite: c9s, d1: c9d, mesmo_efeito: c9s.esquema_igual_depois === c9d.esquema_igual_depois && c9s.foreign_key_check === c9d.foreign_key_check && c9s.gh_grupos_nova === c9d.gh_grupos_nova && !!c9s.erro === !!c9d.erro });

// Limites do D1 local que a seção 6 do P1.md cita: o mesmo texto no prepare() do binding e no do node:sqlite,
// num banco D1 novo (cópia do modelo, sem dados) e num SQLite novo da ferramenta. Nenhuma unidade de trabalho roda aqui.
const dl = fabrica(p, modelo, `${raiz}/limites`)(); const sl = C.novoBanco(proposta);
const deD1 = (r, f = (v) => v) => (r.ok ? { ok: true, valor: f(r.valor) } : { ok: false, erro: r.erro });
const noSqlite = (f) => { try { return { ok: true, valor: f() ?? null }; } catch (e) { return { ok: false, erro: e.message }; } };
const umD1 = (sql, modo = 'all') => deD1(p.chamar({ op: 'um', id: dl.id, sql, params: [], modo }));
const loteD1 = (sqls) => deD1(p.chamar({ op: 'lote', id: dl.id, instrucoes: sqls.map((sql) => ({ sql, params: [] })) }), (v) => v.map((x) => x.results));
const textos = [
  ['ponto_e_virgula_no_fim', 'SELECT 1 AS um;'],
  ['comentario_de_linha_depois_do_ponto_e_virgula', 'SELECT 1 AS um; -- comentário'],
  ['comentario_de_bloco_depois_do_ponto_e_virgula', 'SELECT 1 AS um; /* comentário */'],
  ['comentario_antes_da_instrucao', '-- comentário\nSELECT 1 AS um'],
  ['comentario_sem_ponto_e_virgula', 'SELECT 1 AS um -- comentário'],
  ['so_comentario', '-- comentário'],
  ['duas_instrucoes', 'SELECT 1 AS um; SELECT 2 AS dois'],
  ['sqlite_version', 'SELECT sqlite_version() AS v'],
  ['begin', 'BEGIN'],
  ['savepoint', 'SAVEPOINT s1'],
  ['integrity_check', 'PRAGMA integrity_check'],
  ['quick_check', 'PRAGMA quick_check'],
  ['foreign_keys', 'PRAGMA foreign_keys'],
  ['defer_foreign_keys', 'PRAGMA defer_foreign_keys'],
].map(([caso, sql]) => {
  // Texto só de comentário não vai ao node:sqlite: o prepare() devolve uma instrução vazia e, depois que ela é
  // coletada, fechar o banco derruba o processo (Node 22.23.4, falha de segmentação ao sair).
  const s = caso === 'so_comentario' ? { nao_rodado: 'o prepare() do node:sqlite com texto só de comentário derruba o processo ao fechar o banco' } : noSqlite(() => sl.prepare(sql).all());
  if (s.ok && /^(BEGIN|SAVEPOINT)\b/.test(sql)) sl.exec('ROLLBACK');
  return { caso, sql, d1_all: umD1(sql, 'all'), ...(caso === 'duas_instrucoes' ? { d1_all_de_novo: umD1(sql, 'all') } : {}), sqlite_all: s };
});
const DUAS = 'INSERT INTO ens_limites (x) VALUES (1); INSERT INTO ens_limites (x) VALUES (2)';
const colunaX = (r) => (r.ok ? r.valor.map((x) => x.x) : r);
umD1('CREATE TABLE ens_limites (x INTEGER NOT NULL)', 'run'); const duasD1 = umD1(DUAS, 'run');
const duas = { d1: { run: duasD1.ok ? { ok: true, valor: { changes: duasD1.valor.changes } } : duasD1, linhas: colunaX(umD1('SELECT x FROM ens_limites ORDER BY x')) } };
umD1('DROP TABLE ens_limites', 'run');
sl.exec('CREATE TABLE ens_limites (x INTEGER NOT NULL)');
duas.sqlite = { run: noSqlite(() => ({ changes: sl.prepare(DUAS).run().changes })), linhas: sl.prepare('SELECT x FROM ens_limites ORDER BY x').all().map((x) => x.x) };
sl.exec('DROP TABLE ens_limites');
const VIOLACAO = `INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em) VALUES ('${C.uuid(299)}', 'ZZZ', '2026-01-01T00:00:00.000Z')`;
const fkD1 = { no_mesmo_batch: loteD1(['PRAGMA foreign_keys = OFF', 'PRAGMA foreign_keys']) };
umD1('PRAGMA foreign_keys = OFF', 'run'); fkD1.em_outra_chamada = umD1('PRAGMA foreign_keys');
fkD1.violacao_depois_do_off = loteD1(['PRAGMA foreign_keys = OFF', VIOLACAO]);
sl.exec('PRAGMA foreign_keys = OFF');
const fkS = { depois_do_off: sl.prepare('PRAGMA foreign_keys').get().foreign_keys, violacao_depois_do_off: noSqlite(() => ({ changes: sl.prepare(VIOLACAO).run().changes })) };
emitir({ id: 'D1-limites-locais', textos, duas_escritas_num_prepare: duas, foreign_keys_off: { d1: fkD1, sqlite: fkS } });
if (process.env.ENSAIO_BANCO_UNICO) {
  // Banco único (prova remota): as marcas foram contadas antes de cada reinício; o fim devolve o banco à foto.
  const fim = fabricaUnicaCompartilhada(p).encerrar(); const total = p.chamar({ op: 'custo' }).valor;
  emitir({ id: 'marcas-sobrando', banco_unico: true, bancos_d1: fim.reinicios, bancos_com_marca: fim.bancos_com_marca, marcas: fim.marcas });
  emitir({ id: 'custo-banco-unico', reinicios: fim.reinicios, refeitos_por_inteiro: fim.refeitos_por_inteiro, reinicio: { instrucoes: fim.instrucoes, linhas_lidas: fim.linhas_lidas, linhas_escritas: fim.linhas_escritas }, total_da_ponte: total });
  await p.encerrar(); process.exit(0);
}
await p.encerrar();

// Limpeza dos registros transitórios: nenhuma marca sobrando em nenhum banco D1 usado acima.
const tmp = join(raiz, 'tmp'); mkdirSync(tmp, { recursive: true });
const pastas = ['cenarios-meta', 'cenarios-changes', 'tipos', 'c9'].flatMap((x) => readdirSync(join(raiz, x)).filter((n) => n.startsWith('banco-')).map((n) => join(raiz, x, n)));
const sobras = pastas.map((d) => consultar(d, tmp, 'SELECT count(*) AS n FROM sis_execucoes_em_curso')[0].n);
rmSync(tmp, { recursive: true, force: true });
emitir({ id: 'marcas-sobrando', bancos_d1: pastas.length, bancos_com_marca: sobras.filter((n) => n > 0).length, marcas: sobras.reduce((a, b) => a + b, 0) });
