// Funções comuns dos roteiros do confronto (mandato 03). Só leitura e
// escrita em bancos SQLite temporários em memória; dados fictícios.
import { createHash } from 'node:crypto';

export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export const iso = (ms) => new Date(ms).toISOString();

export function tabelas(db) {
  return db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((x) => x.name);
}
// Resumo do conteúdo de uma tabela, independente da ordem física das linhas.
export function resumo(db, t) {
  const linhas = db.prepare(`SELECT * FROM "${t}"`).all().map((r) => JSON.stringify(r)).sort();
  return { n: linhas.length, sha256: sha(linhas.join('\n')) };
}
// Tabelas que têm chave estrangeira para t (filhas diretas).
export function filhas(db, t) {
  return tabelas(db).filter((x) => x !== t && db.prepare(`PRAGMA foreign_key_list("${x}")`).all().some((fk) => fk.table === t));
}
// Fecho das referências: tudo o que referencia t, direta ou indiretamente.
export function fecho(db, t) {
  const vistos = new Set(); const fila = [t];
  while (fila.length) { const x = fila.shift(); for (const f of filhas(db, x)) if (!vistos.has(f) && f !== t) { vistos.add(f); fila.push(f); } }
  return [...vistos].sort();
}
// Índices e gatilhos presos à tabela (somem com DROP TABLE).
export function objetosDe(db, t) {
  return db.prepare("SELECT type, name, sql FROM sqlite_master WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL ORDER BY type, name").all(t);
}
export function esquemaCompleto(db) {
  return db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
}
export function conferencias(db) {
  return {
    foreign_key_check: db.prepare('PRAGMA foreign_key_check').all().length,
    integrity_check: db.prepare('PRAGMA integrity_check').all().map((x) => Object.values(x)[0]).join(','),
  };
}
export function falha(db, sql) { try { db.exec(sql); return null; } catch (e) { try { db.exec('ROLLBACK'); } catch { /* sem transação */ } return e.message; } }

// Procedimento de mesmo nome (cópia auxiliar, DROP, CREATE com o mesmo
// nome, reinserção, objetos recriados), com chaves estrangeiras ligadas e
// conferência adiada. 'extra' entra antes do COMMIT (ex.: registro da
// migration); 'falharDepoisDoDrop' injeta uma instrução inválida.
export function scriptMesmoNome(db, t, novaDefinicao, { extra = '', falhaTardia = false } = {}) {
  const cols = db.prepare(`PRAGMA table_xinfo("${t}")`).all().filter((c) => c.hidden === 0).map((c) => `"${c.name}"`).join(', ');
  const objs = objetosDe(db, t);
  return [
    'BEGIN', 'PRAGMA defer_foreign_keys = ON',
    `CREATE TABLE "${t}__copia" AS SELECT ${cols} FROM "${t}"`,
    `DROP TABLE "${t}"`,
    novaDefinicao,
    `INSERT INTO "${t}" (${cols}) SELECT ${cols} FROM "${t}__copia"`,
    `DROP TABLE "${t}__copia"`,
    ...objs.map((o) => o.sql),
    ...(extra ? [extra] : []),
    // Falha tardia, em tempo de execução, depois de tudo recriado.
    ...(falhaTardia ? ['CREATE TABLE "__falha_de_teste" (x INTEGER CHECK (x > 0))', 'INSERT INTO "__falha_de_teste" VALUES (0)'] : []),
    'COMMIT',
  ].join(';\n') + ';';
}
// Receita comum (tabela nova, cópia, DROP da antiga, RENAME da nova).
export function scriptRenomeando(db, t, novaDefinicaoComNomeNovo) {
  const cols = db.prepare(`PRAGMA table_xinfo("${t}")`).all().filter((c) => c.hidden === 0).map((c) => `"${c.name}"`).join(', ');
  const objs = objetosDe(db, t);
  return ['BEGIN', 'PRAGMA defer_foreign_keys = ON', novaDefinicaoComNomeNovo,
    `INSERT INTO "${t}__nova" (${cols}) SELECT ${cols} FROM "${t}"`, `DROP TABLE "${t}"`, `ALTER TABLE "${t}__nova" RENAME TO "${t}"`,
    ...objs.map((o) => o.sql), 'COMMIT'].join(';\n') + ';';
}
// Antes e depois de uma evolução: tabela-alvo e todo o fecho.
export function retrato(db, t) {
  const alvo = [t, ...fecho(db, t)];
  return Object.fromEntries(alvo.map((x) => [x, resumo(db, x)]));
}
export function compararRetratos(a, b) {
  const dif = Object.keys(a).filter((k) => !b[k] || a[k].n !== b[k].n || a[k].sha256 !== b[k].sha256);
  return { iguais: dif.length === 0, diferentes: dif, linhas: Object.values(a).reduce((n, x) => n + x.n, 0) };
}
