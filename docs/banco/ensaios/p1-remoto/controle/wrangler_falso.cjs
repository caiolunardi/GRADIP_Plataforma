#!/usr/bin/env node
// Wrangler FALSO, só para os controles do roteiro remoto (controle_remoto.mjs). Não fala com a rede: responde aos
// comandos que o etapa.mjs usa (whoami, d1 list/create/info/delete/execute/export, time-travel info/restore) com
// dados fictícios, conforme o cenário em ENSAIO_FALSO_CENARIO, e registra cada chamada no arquivo do cenário. Os
// bancos são arquivos SQLite (node:sqlite) na pasta de estado do cenário, com as chaves estrangeiras ligadas, como no D1.
// O controle_remoto.mjs o instala como node_modules/wrangler/bin/wrangler.js numa pasta de ferramentas falsa, com
// "ensaio_falso": true no package.json; o etapa.mjs registra isso nas saídas, e a matriz recusa a execução.
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const C = JSON.parse(fs.readFileSync(process.env.ENSAIO_FALSO_CENARIO, 'utf8'));
const args = process.argv.slice(2);
fs.appendFileSync(C.registro, JSON.stringify({ args }) + '\n');
const tem = (f) => args.includes(f);
const valor = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const posicionais = args.filter((a, i) => !a.startsWith('-') && !(i > 0 && ['--config', '--persist-to', '--command', '--file', '--output', '--bookmark', '--location'].includes(args[i - 1])));
const sair = (codigo, out = '', err = '') => { if (out) process.stdout.write(out.endsWith('\n') ? out : out + '\n'); if (err) process.stderr.write(err.endsWith('\n') ? err : err + '\n'); process.exit(codigo); };
const erro = (m) => sair(1, '', `✘ [ERROR] ${m}`);
const estadoArq = path.join(C.estado, 'bancos.json');
fs.mkdirSync(C.estado, { recursive: true });
const estado = fs.existsSync(estadoArq) ? JSON.parse(fs.readFileSync(estadoArq, 'utf8')) : { bancos: C.bancos || [], excluiu: false };
const gravarEstado = () => fs.writeFileSync(estadoArq, JSON.stringify(estado, null, 2));
const arqDoBanco = (nome) => path.join(C.estado, `${tem('--local') ? 'local' : 'remoto'}-${nome}.sqlite`);
function abrir(nome) {
  const arq = arqDoBanco(nome); const novo = !fs.existsSync(arq);
  const db = new DatabaseSync(arq);
  if (novo && !tem('--local')) db.exec("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL); CREATE TABLE ens_base (id INTEGER NOT NULL PRIMARY KEY, texto TEXT NOT NULL); INSERT INTO ens_base VALUES (1, 'linha ficticia 1'), (2, 'linha ficticia 2');");
  return db;
}
function exportar(db) {
  let out = 'PRAGMA defer_foreign_keys=TRUE;\n'; const resto = [];
  for (const o of db.prepare("SELECT type, name, sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all()) {
    if (o.type !== 'table') { resto.push(o.sql + ';'); continue; }
    out += o.sql + ';\n';
    const cols = db.prepare(`SELECT name FROM pragma_table_info('${o.name}')`).all().map((c) => c.name);
    for (const r of db.prepare(`SELECT ${cols.map((c) => `quote("${c}") AS "${c}"`).join(', ')} FROM "${o.name}"`).all()) out += `INSERT INTO "${o.name}" (${cols.map((c) => `"${c}"`).join(',')}) VALUES(${cols.map((c) => r[c]).join(',')});\n`;
  }
  return out + resto.join('\n') + '\n';
}
const hex = (n) => [...Array(n)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
const bookmark = () => `${hex(8)}-${hex(8)}-${hex(8)}-${hex(32)}`;

if (tem('--version') || tem('-v')) sair(0, '4.162.0');
const [cmd, sub, sub2] = posicionais;
if (cmd === 'whoami') {
  if (C.whoami === 'falha') erro('Not logged in. (falso)');
  if (C.whoami === 'invalido') sair(0, 'Getting User settings...\nsaída sem JSON (falso)');
  sair(0, JSON.stringify({ loggedIn: true, authType: 'OAuth Token', email: C.email, accounts: C.contas }, null, 2));
}
if (cmd !== 'd1') sair(0, `(wrangler falso) comando sem efeito: ${args.join(' ')}`);
if (sub === 'list') {
  const modoLista = estado.excluiu && C.lista_depois_de_excluir ? C.lista_depois_de_excluir : C.lista;
  if (modoLista === 'falha') erro('A request to the Cloudflare API failed. (falso)');
  if (modoLista === 'invalido') sair(0, 'Listing databases...\n[ {"uuid": ');
  sair(0, JSON.stringify(estado.bancos.map((b) => ({ uuid: b.uuid, name: b.name, created_at: '2026-11-16T12:00:00.000Z', version: 'production', num_tables: 2, file_size: 16384 })), null, 2));
}
if (sub === 'create') {
  if (C.criar === 'falha') erro('A request to the Cloudflare API failed. (falso)');
  const nome = posicionais[2]; estado.bancos.push({ name: nome, uuid: C.uuid_criado }); gravarEstado(); abrir(nome).close();
  sair(0, `✅ Successfully created DB '${nome}' in region WNAM\nCreated your new D1 database.\n\nTo access your new D1 Database in your Worker, add the following snippet to your configuration file:\n{\n  "d1_databases": [\n    {\n      "binding": "DB",\n      "database_name": "${nome}",\n      "database_id": "${C.uuid_criado}"\n    }\n  ]\n}`);
}
if (sub === 'info') {
  if (C.info === 'falha') erro('A request to the Cloudflare API failed. (falso)');
  const b = estado.bancos.find((x) => x.name === posicionais[2]); if (!b) erro(`Couldn't find DB with name '${posicionais[2]}' (falso)`);
  sair(0, JSON.stringify({ uuid: C.info_uuid || b.uuid, name: b.name, created_at: '2026-11-16T12:00:00.000Z', version: 'production', num_tables: 2, running_in_region: 'WNAM', database_size: 16384 }, null, 2));
}
if (sub === 'delete') {
  if (C.excluir === 'falha') erro('A request to the Cloudflare API failed. (falso)');
  const nome = posicionais[2]; estado.bancos = estado.bancos.filter((x) => x.name !== nome); estado.excluiu = true; gravarEstado();
  sair(0, `Deleting ${nome}...\n✅ Deleted '${nome}' successfully.`);
}
if (sub === 'execute') {
  const nome = posicionais[2]; const db = abrir(nome);
  try {
    if (valor('--file')) { const t = fs.readFileSync(valor('--file'), 'utf8'); db.exec(t); sair(0, `🚣 Executed ${t.split(';').length - 1} commands (falso)`); }
    const sql = valor('--command');
    if (C.mudanca === 'falha' && /CREATE TABLE ens_depois_do_ponto/.test(sql)) erro('D1_ERROR: erro simulado na mudança de controle (falso)');
    if (/^\s*SELECT/i.test(sql)) sair(0, JSON.stringify([{ results: db.prepare(sql).all().map((x) => ({ ...x })), success: true, meta: { rows_read: 1 } }], null, 2));
    db.exec(sql); sair(0, JSON.stringify([{ results: [], success: true, meta: { changes: 1 } }], null, 2));
  } catch (e) { erro(`${e.message}: SQLITE_ERROR (falso)`); } finally { try { db.close(); } catch { /* fechado */ } }
}
if (sub === 'export') {
  const nome = posicionais[2]; const db = abrir(nome); fs.writeFileSync(valor('--output'), exportar(db)); db.close();
  sair(0, `🌀 Exported to ${valor('--output')} (falso)`);
}
if (sub === 'time-travel') {
  const nome = posicionais[3]; const arq = arqDoBanco(nome); abrir(nome).close();
  const fotos = path.join(C.estado, 'fotos'); fs.mkdirSync(fotos, { recursive: true });
  if (sub2 === 'info') { const bm = bookmark(); fs.copyFileSync(arq, path.join(fotos, `${bm}.sqlite`)); sair(0, JSON.stringify({ bookmark: bm }, null, 2)); }
  if (sub2 === 'restore') {
    if (C.restaurar === 'falha') erro('A request to the Cloudflare API failed. (falso)');
    const bm = valor('--bookmark'); const foto = path.join(fotos, `${bm}.sqlite`); if (!fs.existsSync(foto)) erro('bookmark desconhecido (falso)');
    const anterior = bookmark(); fs.copyFileSync(arq, path.join(fotos, `${anterior}.sqlite`)); fs.copyFileSync(foto, arq);
    sair(0, JSON.stringify({ bookmark: bm, previous_bookmark: anterior, message: 'Database restored (falso)' }, null, 2));
  }
}
sair(0, `(wrangler falso) comando sem efeito: ${args.join(' ')}`);
