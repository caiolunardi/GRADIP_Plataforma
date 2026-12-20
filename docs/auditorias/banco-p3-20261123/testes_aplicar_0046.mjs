import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { aplicar } from './aplicar_p3.mjs';

const direto = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
export const fonte = resolve((direto && process.argv[2]) || fileURLToPath(new URL('./codigo', import.meta.url)));
export function fixture(nome, quantidade = 13, origem = fonte) {
  const raiz = mkdtempSync(join(tmpdir(), 'gradip-p3-' + nome + '-'));
  const preparo = join(raiz, 'preparo'), provaP2 = join(raiz, 'p2'), ferramentas = join(raiz, 'ferramentas');
  mkdirSync(preparo); mkdirSync(provaP2); cpSync(origem, join(preparo, 'codigo'), { recursive: true });
  const conta = '1'.repeat(32), id = '11111111-1111-4111-8111-111111111111';
  writeFileSync(join(provaP2, 'prova.json'), JSON.stringify({ nome: 'gradip-homologacao', conta_esperada: conta, id, revisao: 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba' }));
  writeFileSync(join(preparo, 'preparo.json'), JSON.stringify({ preparo_p3: 'OK', revisao: '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4', wrangler: '4.162.0', banco: 'gradip-homologacao', empacotamento: 'OK', operacoes_remotas: 0 }));
  writeFileSync(join(preparo, 'wrangler.homologacao.jsonc'), JSON.stringify({ account_id: conta, env: { homologacao: { name: 'gradip-banco-homologacao',
    d1_databases: [{ binding: 'BANCO', database_name: 'gradip-homologacao', database_id: id }] } } }));
  mkdirSync(join(ferramentas, 'node_modules/wrangler/bin'), { recursive: true });
  writeFileSync(join(ferramentas, 'node_modules/wrangler/package.json'), '{"version":"4.162.0"}');
  writeFileSync(join(ferramentas, 'node_modules/wrangler/bin/wrangler.js'), '// nao executado');
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=ON; CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, applied_at TEXT);');
  const nomes = readdirSync(join(origem, 'migrations')).sort();
  const registrar = n => db.prepare('INSERT INTO d1_migrations(name, applied_at) VALUES (?,?)').run(n, '2026-11-18T15:00:00.000Z');
  for (const n of nomes.slice(0, quantidade)) { db.exec(readFileSync(join(origem, 'migrations', n), 'utf8')); registrar(n); }
  return { raiz, preparo, provaP2, ferramentas, conta, id, db, nomes, registrar };
}

const casos = [
  ['0046-pendente', {}, true], ['0046-ja-aplicada', { quantidade: 14 }, true], ['fontes-CRLF', { crlf: true }, true],
  ['recusar-prefixo-P2', { quantidade: 8 }, false], ['recusar-prefixo-12', { quantidade: 12 }, false],
  ['conta-divergente', { contaErrada: true }, false], ['uuid-divergente', { uuidErrado: true }, false],
  ['dois-bancos-com-mesmo-nome', { duplicado: true }, false], ['info-nome-divergente', { infoNome: true }, false],
  ['whoami-falha', { whoamiFalha: true }, false], ['conta-muda-apos-backup', { contaMudou: true }, false],
  ['checksum-divergente', { checksum: true }, false], ['catalogo-alterado', { catalogo: true }, false],
  ['FK-success-falso', { fkErro: true }, false], ['FK-envelope-vazio', { fkVazio: true }, false],
  ['FK-stdout-vazio', { fkSemTexto: true }, false], ['FK-violacao', { fkViolacao: true }, false],
  ['export-vazio', { exportVazio: true }, false], ['bookmark-invalido', { bookmark: true }, false],
  ['preflight-success-falso', { preflightErro: true }, false],
  ['SQL-0046-alterado', { fonte: true }, false], ['SQL-extra-na-pasta', { extra: true }, false],
  ['apply-falso-sucesso', { falsoSucesso: true }, false], ['resposta-perdida-apos-0046', { falhaParcial: true }, false],
  ['segunda-sem-confirmacao', { segunda: true }, false],
  ['migration-aparece-apos-backup', { avancou: true }, false],
];
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
let passou = 0;
for (const [nome, v, esperado] of casos) {
  const f = fixture(nome, v.quantidade ?? 13), { db } = f;
  if (v.crlf) for (const dir of ['migrations', 'docs/banco/ddl/proposta', 'docs/banco/ferramentas', 'docs/banco/homologacao', 'docs/banco/ensaios/p1-local']) {
    for (const n of readdirSync(join(f.preparo, 'codigo', dir))) { const p = join(f.preparo, 'codigo', dir, n); if (!statSync(p).isFile()) continue; writeFileSync(p, readFileSync(p, 'utf8').replace(/\r?\n/g, '\r\n')); }
  }
  if (v.checksum) db.exec("UPDATE sis_migracoes_registro SET checksum_sha256='" + '0'.repeat(64) + "' WHERE nome LIKE '0001%'");
  if (v.catalogo) db.exec('CREATE TABLE tabela_alheia(id TEXT)');
  if (v.fonte) writeFileSync(join(f.preparo, 'codigo/migrations', f.nomes[13]), '-- alterado');
  if (v.extra) writeFileSync(join(f.preparo, 'codigo/migrations/0047_alheia.sql'), 'CREATE TABLE nunca_aplicar(id TEXT);');
  let applies = 0, preflights = 0, consultas = 0, identidades = 0;
  const escritas = [];
  const chamar = (bin, args, opts) => {
    const a = args.slice(1), val = k => a[a.indexOf(k) + 1];
    assert.equal(opts.env.CLOUDFLARE_ACCOUNT_ID, f.conta); assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE, 'gradip-institucional');
    const ok = x => ({ status: 0, stdout: typeof x === 'string' ? x : JSON.stringify(x), stderr: '' });
    if (a[0] === 'whoami') { identidades++; if (v.whoamiFalha) return {status:1,stdout:'',stderr:'Falha ficticia'}; return ok({ accounts: [{ id: v.contaErrada || (v.contaMudou && identidades > 1) ? '2'.repeat(32) : f.conta }] }); }
    if (a[1] === 'list') return ok(v.duplicado ? [{name:'gradip-homologacao',uuid:f.id},{name:'gradip-homologacao',uuid:f.id}] : [{ name: 'gradip-homologacao', uuid: v.uuidErrado ? '22222222-2222-4222-8222-222222222222' : f.id }]);
    if (a[1] === 'info') return ok({ name: v.infoNome ? 'outro-banco' : 'gradip-homologacao', uuid: f.id });
    if (a[1] === 'execute') {
      consultas++;
      const sql = val('--command');
      if (sql.includes(' AS tem_0042')) {
        preflights++;
        if (v.preflightErro) return ok([{success:false,results:[]}]);
        const linha = { ...db.prepare(sql).get() };
        if (v.reserva && preflights > 1) { linha.em_execucao = 1; linha.vigentes = 1; linha.ultima_reserva_ate = new Date(Date.parse(linha.agora) + 60000).toISOString(); }
        return ok([{ success: true, results: [linha] }]);
      }
      if (sql === 'PRAGMA foreign_key_check' && v.fkVazio) return ok([]);
      if (sql === 'PRAGMA foreign_key_check' && v.fkSemTexto) return ok('');
      if (sql === 'PRAGMA foreign_key_check' && v.fkErro) return ok([{ success: false, results: [] }]);
      if (sql === 'PRAGMA foreign_key_check' && v.fkViolacao) return ok([{ success: true, results: [{ table: 'ficticia', rowid: 1, parent: 'ficticio', fkid: 0 }] }]);
      // Mantem o formato de arrays devolvido pelo D1. O SQLite embutido
      // nesta versao do Node perde o subtipo JSON entre subconsultas.
      if (sql.includes(' AS retrato')) return ok([{ success: true, results: [{ retrato: JSON.stringify({
        catalogo: db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name <> 'd1_migrations' ORDER BY type, name").all(),
        d1_migrations: db.prepare('SELECT id, name FROM d1_migrations ORDER BY id').all(),
        registro: db.prepare('SELECT * FROM sis_migracoes_registro ORDER BY nome').all(),
      }) }] }]);
      return ok([{ success: true, results: db.prepare(sql).all() }]);
    }
    if (a[1] === 'time-travel') return ok({ bookmark: v.bookmark ? 'invalido' : 'aaaaaaaa-bbbbbbbb-cccccccc-' + 'd'.repeat(32) });
    if (a[1] === 'export') { if(v.avancou) { db.exec(readFileSync(join(fonte,'migrations',f.nomes[13]),'utf8')); f.registrar(f.nomes[13]); } writeFileSync(val('--output'), v.exportVazio ? '' : db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL").all().map(r => r.sql + ';').join('\n')); return ok('Exportado'); }
    assert.deepEqual(a.slice(0, 3), ['d1', 'migrations', 'apply']); applies++;
    const cfg = JSON.parse(readFileSync(val('--config'), 'utf8')), m = cfg.env.homologacao.d1_databases[0];
    assert.equal(cfg.account_id, f.conta); assert.equal(m.database_id, f.id);
    const feitos = db.prepare('SELECT name FROM d1_migrations ORDER BY id').all().map(r => r.name);
    const pendentes = readdirSync(m.migrations_dir).sort().filter(n => !feitos.includes(n));
    if (pendentes.length === 0) return ok(v.segunda ? 'Finalizado' : 'No migrations to apply!');
    if (v.falsoSucesso) return ok('Sucesso');
    assert.ok(pendentes.length === 1 && pendentes[0] === '0046_ace_admissoes_gmail.sql', 'nunca aplicar outra migration');
    for (const n of pendentes) {
      escritas.push(n); db.exec(readFileSync(join(m.migrations_dir, n), 'utf8')); f.registrar(n);
      if (v.falhaParcial) return { status: 1, stdout: '', stderr: 'Resposta ficticia perdida depois da 0046' };
    }
    return ok('Aplicado');
  };
  let resultado, erro;
  try { resultado = await aplicar({ ...f, chamar }); } catch (e) { erro = e; }
  assert.equal(Boolean(resultado), esperado, nome + ': ' + erro?.message);
  const depois = db.prepare('SELECT count(*) AS n FROM d1_migrations').get().n;
  if (esperado) {
    assert.equal(depois, 14); assert.equal(resultado.catalogo, '5/5'); assert.equal(resultado.conferencia_pasta, '77/77'); assert.equal(resultado.worker_publicado_nesta_execucao, false); assert.equal(resultado.dados_carregados_nesta_execucao, false); assert.equal(applies, 2);
    assert.ok(!JSON.stringify(resultado).includes(f.conta)); assert.ok(!JSON.stringify(resultado).includes(f.id));
  } else if (!v.falsoSucesso && !v.falhaParcial && !v.segunda) { assert.equal(applies, 0); assert.equal(depois, v.avancou ? 14 : v.quantidade ?? 13); }
  if (v.falhaParcial) { assert.equal(depois, 14); assert.equal(applies, 1); }
  if (v.reserva) assert.equal(erro.codigo, 3);
  if (v.fonte || v.extra) assert.equal(consultas, 0);
  console.log(JSON.stringify({ caso: nome, ok: true, sucesso: Boolean(resultado), migrations_depois: depois, chamadas_apply: applies, migrations_executadas: escritas }));
  db.close(); rmSync(f.raiz, { recursive: true, force: true }); passou++;
}
console.log(JSON.stringify({ testes: casos.length, ok: passou, falhos: 0, wrangler: 'simulado', sqlite: 'real em memoria', dados: 'ficticios' }));
}
