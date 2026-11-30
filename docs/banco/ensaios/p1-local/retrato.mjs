// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): retrato de um banco
// D1 local e conferência do registro das migrations (H-P1-06).
//   - retrato: lido de uma CÓPIA do arquivo SQLite que o Wrangler grava na
//     pasta de estado (o original não é aberto fora do Wrangler): esquema,
//     linhas de cada tabela (valor e tipo, pelo quote() do SQLite),
//     d1_migrations, sis_migracoes_registro, integrity_check e
//     foreign_key_check. O integrity_check vem daqui porque o binding do D1
//     o recusa (SQLITE_AUTH); pelo binding saem o quick_check e o
//     foreign_key_check (verificarPeloBinding).
//   - conferirRegistro: nomes da pasta, de d1_migrations e de
//     sis_migracoes_registro; checksum do corpo de cada arquivo contra o
//     registrado; ordem de aplicação contra a ordem numérica.
// Uso direto: node retrato.mjs <pasta de estado> <pasta de trabalho> [pasta de migrations]
import { DatabaseSync } from 'node:sqlite';
import { cpSync, existsSync, readdirSync, readFileSync, mkdtempSync, rmSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { MARCA_REGISTRO } from './sql.mjs';

const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');

export function arquivoDoBanco(estado) {
  const dir = join(estado, 'v3', 'd1', 'miniflare-D1DatabaseObject');
  const nomes = readdirSync(dir).filter((n) => n.endsWith('.sqlite') && n !== 'metadata.sqlite');
  if (nomes.length !== 1) throw new Error(`esperado um banco em ${dir}, achados ${nomes.length}`);
  return join(dir, nomes[0]);
}
// Versão do SQLite que gravou o arquivo por último (cabeçalho, deslocamento 96), lida sem abrir o banco.
export function versaoNoCabecalho(arquivo) {
  const fd = openSync(arquivo, 'r'); const b = Buffer.alloc(100); readSync(fd, b, 0, 100, 0); closeSync(fd);
  const n = b.readUInt32BE(96); return `${Math.floor(n / 1e6)}.${Math.floor(n / 1e3) % 1e3}.${n % 1e3}`;
}
// Cópia do arquivo e do -wal, aberta no node:sqlite.
function abrirCopia(estado, trabalho) {
  const arq = arquivoDoBanco(estado);
  const dir = mkdtempSync(join(trabalho, 'copia-'));
  cpSync(arq, join(dir, 'banco.sqlite'));
  if (existsSync(arq + '-wal')) cpSync(arq + '-wal', join(dir, 'banco.sqlite-wal'));
  return { db: new DatabaseSync(join(dir, 'banco.sqlite')), dir, versao_cabecalho: versaoNoCabecalho(arq) };
}
const CHECKSUM = /corpo-sha256=([0-9a-f]{64})/;

// Retrato de um banco aberto (a cópia do D1 local ou o SQLite em memória da ferramenta).
export function retratoDe(db) {
  const objetos = db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_autoindex_%' ORDER BY type, name").all();
  const esquema = Object.fromEntries(objetos.map((o) => [`${o.type}:${o.name}`, `${o.tbl_name}|${o.sql}`]));
  const porTipo = {}; for (const o of objetos) porTipo[o.type] = (porTipo[o.type] || 0) + 1;
  const tabelas = {};
  for (const { name: t } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) {
    const cols = db.prepare(`PRAGMA table_xinfo("${t}")`).all().filter((c) => c.hidden !== 1).map((c) => c.name);
    const linhas = db.prepare(`SELECT ${cols.map((c) => `quote("${c}") AS "${c}"`).join(', ')} FROM "${t}"`).all().map((r) => JSON.stringify(cols.map((c) => r[c]))).sort();
    tabelas[t] = { linhas: linhas.length, sha256: sha(cols.join(',') + '\n' + linhas.join('\n')) };
  }
  const temTabela = (t) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  const d1_migrations = temTabela('d1_migrations') ? db.prepare('SELECT id, name, applied_at FROM d1_migrations ORDER BY id').all().map((x) => ({ ...x })) : [];
  const registro = temTabela('sis_migracoes_registro') ? db.prepare('SELECT nome, modulo_codigo, natureza, reversivel, descricao, aplicada_em FROM sis_migracoes_registro ORDER BY nome').all()
    .map((x) => ({ nome: x.nome, modulo: x.modulo_codigo, natureza: x.natureza, reversivel: x.reversivel, aplicada_em: x.aplicada_em, corpo_sha256: (x.descricao.match(CHECKSUM) || [])[1] ?? null })) : [];
  return {
    sqlite_da_leitura: db.prepare('SELECT sqlite_version() AS v').get().v,
    esquema_sha256: sha(JSON.stringify(objetos.map((o) => [o.type, o.name, o.tbl_name, o.sql]))), objetos: porTipo, esquema, tabelas,
    d1_migrations, registro,
    integrity_check: db.prepare('PRAGMA integrity_check').all().map((x) => x.integrity_check).join('; '),
    foreign_key_check: db.prepare('PRAGMA foreign_key_check').all().length,
  };
}
export function retratar(estado, trabalho) {
  const { db, dir, versao_cabecalho } = abrirCopia(estado, trabalho);
  try { return { versao_sqlite_no_cabecalho: versao_cabecalho, ...retratoDe(db) }; } finally { db.close(); rmSync(dir, { recursive: true, force: true }); }
}
// Uma consulta numa cópia do banco.
export function consultar(estado, trabalho, sql) {
  const { db, dir } = abrirCopia(estado, trabalho);
  try { return db.prepare(sql).all().map((x) => ({ ...x })); } finally { db.close(); rmSync(dir, { recursive: true, force: true }); }
}

// O que mudou entre dois retratos (d1_migrations sem applied_at, que é a hora da aplicação).
export function comparar(a, b) {
  const chaves = (x, y) => [...new Set([...Object.keys(x), ...Object.keys(y)])].sort();
  const objetos = chaves(a.esquema, b.esquema).filter((k) => a.esquema[k] !== b.esquema[k]).map((k) => `${k} ${!(k in a.esquema) ? 'novo' : !(k in b.esquema) ? 'removido' : 'alterado'}`);
  const tabelas = chaves(a.tabelas, b.tabelas).filter((t) => JSON.stringify(a.tabelas[t]) !== JSON.stringify(b.tabelas[t]))
    .map((t) => `${t}: ${a.tabelas[t]?.linhas ?? '—'} → ${b.tabelas[t]?.linhas ?? '—'} linhas${a.tabelas[t] && b.tabelas[t] && a.tabelas[t].linhas === b.tabelas[t].linhas ? ' (conteúdo diferente)' : ''}`);
  const nomes = (r) => JSON.stringify(r.d1_migrations.map((x) => [x.id, x.name]));
  return { igual: objetos.length === 0 && tabelas.length === 0 && nomes(a) === nomes(b) && JSON.stringify(a.registro) === JSON.stringify(b.registro),
    objetos, tabelas, d1_migrations_igual: nomes(a) === nomes(b), registro_igual: JSON.stringify(a.registro) === JSON.stringify(b.registro) };
}

// Corpo de uma migration de ensaio: o texto antes da marca do registro.
export function corpoDe(texto) { const i = texto.indexOf(MARCA_REGISTRO); return i < 0 ? null : texto.slice(0, i); }

export function conferirRegistro(r, pasta) {
  const arquivos = Object.fromEntries(readdirSync(pasta).filter((n) => n.endsWith('.sql')).sort().map((n) => {
    const corpo = corpoDe(readFileSync(join(pasta, n), 'utf8')); return [n, corpo === null ? null : sha(corpo)];
  }));
  const aplicadas = r.d1_migrations.map((x) => x.name);
  const registradas = Object.fromEntries(r.registro.map((x) => [x.nome, x.corpo_sha256]));
  const numero = (n) => Number(n.slice(0, 4));
  const fora = []; let maior = null;
  for (const n of aplicadas) { if (maior && numero(n) < numero(maior)) fora.push(`${n} aplicada depois de ${maior}`); if (!maior || numero(n) > numero(maior)) maior = n; }
  const res = {
    na_pasta: Object.keys(arquivos).length, aplicadas: aplicadas.length, registradas: r.registro.length,
    pendentes: Object.keys(arquivos).filter((n) => !aplicadas.includes(n)),
    aplicadas_sem_arquivo: aplicadas.filter((n) => !(n in arquivos)),
    so_em_d1_migrations: aplicadas.filter((n) => !(n in registradas)),
    so_no_registro: Object.keys(registradas).filter((n) => !aplicadas.includes(n)),
    sem_checksum: aplicadas.filter((n) => n in registradas && (!registradas[n] || !arquivos[n])),
    checksum_divergente: aplicadas.filter((n) => registradas[n] && arquivos[n] && registradas[n] !== arquivos[n]),
    fora_da_ordem_numerica: fora,
  };
  res.ok = ['aplicadas_sem_arquivo', 'so_em_d1_migrations', 'so_no_registro', 'sem_checksum', 'checksum_divergente'].every((k) => res[k].length === 0);
  return res;
}

// quick_check e foreign_key_check pelo binding do D1 (getPlatformProxy), e a recusa do integrity_check.
export async function verificarPeloBinding(ferramentas, configuracao, estado) {
  const { createRequire } = await import('node:module');
  const require = createRequire(join(ferramentas, 'package.json'));
  const wrangler = await import(pathToFileURL(require.resolve('wrangler')).href);
  const proxy = await wrangler.getPlatformProxy({ configPath: configuracao, persist: { path: join(estado, 'v3') } });
  try {
    const db = proxy.env.DB;
    const tentar = async (sql) => { try { return (await db.prepare(sql).all()).results; } catch (e) { return `recusado: ${e.message}`; } };
    const quick = await tentar('PRAGMA quick_check');
    const fk = await tentar('PRAGMA foreign_key_check');
    return { quick_check: Array.isArray(quick) ? quick.map((x) => x.quick_check).join('; ') : quick, foreign_key_check: Array.isArray(fk) ? fk.length : fk,
      integrity_check: await tentar('PRAGMA integrity_check').then((x) => (Array.isArray(x) ? x.map((y) => y.integrity_check).join('; ') : x)) };
  } finally { await proxy.dispose(); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [estado, trabalho, pasta] = process.argv.slice(2);
  const r = retratar(estado, trabalho);
  const { esquema, tabelas, ...resto } = r;
  console.log(JSON.stringify({ ...resto, tabelas: Object.keys(tabelas).length, ...(pasta ? { conferencia: conferirRegistro(r, pasta) } : {}) }));
}
