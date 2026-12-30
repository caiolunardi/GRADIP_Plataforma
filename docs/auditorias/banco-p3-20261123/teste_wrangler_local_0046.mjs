// CLI real, exclusivamente --local; respostas de identidade e bookmark ficticias.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, symlinkSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fixture } from './testes_aplicar_0046.mjs';
import { aplicar } from './aplicar_p3.mjs';

const ferramentas = resolve(process.argv[2]);
const wrangler = join(ferramentas, 'node_modules/wrangler/bin/wrangler.js');
const f = fixture('wrangler-local', 13, process.argv[3] ? resolve(process.argv[3]) : undefined); f.db.close();
const estado = join(f.raiz, 'estado'), p2 = join(f.raiz, 'migrations-p2'); mkdirSync(p2);
for (const n of f.nomes.slice(0, 13)) writeFileSync(join(p2, n), readFileSync(join(f.preparo, 'codigo/migrations', n)));
const config = join(f.raiz, 'seed.json');
writeFileSync(config, JSON.stringify({ name: 'gradip-banco', compatibility_date: '2026-11-13', env: { homologacao: { name: 'gradip-banco-homologacao',
  d1_databases: [{ binding: 'BANCO', database_name: 'gradip-homologacao', database_id: f.id, migrations_dir: p2 }] } } }));
const envLocal = { ...process.env, CI: '1', DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false' };
for (const k of Object.keys(envLocal)) if (k.startsWith('CLOUDFLARE_') || k.startsWith('CF_')) delete envLocal[k];
function local(args) {
  assert.ok(args.includes('--local')); assert.ok(!args.includes('--remote'));
  const r = spawnSync(process.execPath, [wrangler, ...args], { cwd: f.raiz, env: envLocal, encoding: 'utf8', timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
  if (r.status !== 0) console.error(r.stdout + '\n' + r.stderr);
  return r;
}
assert.equal(local(['d1','migrations','apply','BANCO','--env','homologacao','--config',config,'--local','--persist-to',estado]).status, 0);
assert.equal(local(['d1','execute','BANCO','--env','homologacao','--config',config,'--file',join(f.preparo,'codigo/docs/banco/homologacao/dados_ficticios.sql'),'--local','--persist-to',estado]).status, 0);
let reais = 2;
const chamar = (bin, args) => {
  const a = args.slice(1), ok = v => ({ status: 0, stdout: JSON.stringify(v), stderr: '' });
  if (a[0] === 'whoami') return ok({ accounts: [{ id: f.conta }] });
  if (a[1] === 'list') return ok([{ name: 'gradip-homologacao', uuid: f.id }]);
  if (a[1] === 'info') return ok({ name: 'gradip-homologacao', uuid: f.id });
  if (a[1] === 'time-travel') return ok({ bookmark: 'aaaaaaaa-bbbbbbbb-cccccccc-' + 'd'.repeat(32) });
  reais++;
  // export --local nao tem --persist-to no Wrangler 4.162.0. Apontar seu
  // diretorio padrao para o estado ficticio do ensaio (somente Linux).
  if (a[1] === 'export') {
    const padrao = join(dirname(a[a.indexOf('--config') + 1]), '.wrangler', 'state');
    mkdirSync(dirname(padrao), { recursive: true });
    if (!existsSync(padrao)) symlinkSync(estado, padrao, 'dir');
    return local([...a.filter(x => x !== '--remote'), '--local']);
  }
  return local([...a.filter(x => x !== '--remote'), '--local', '--persist-to', estado]);
};
const primeiro = await aplicar({ ...f, ferramentas, chamar, informar: m => console.log(m) });
assert.equal(primeiro.migrations_antes, 13); assert.equal(primeiro.migrations_depois, 14); assert.equal(primeiro.catalogo, '5/5');
const segundo = await aplicar({ ...f, ferramentas, chamar });
assert.equal(segundo.migrations_antes, 14); assert.equal(segundo.migrations_aplicadas, 0); assert.equal(segundo.segunda_aplicacao, 'SEM_PENDENTES');
const pessoas = local(['d1','execute','BANCO','--env','homologacao','--config',config,'--local','--persist-to',estado,'--json','--command',"SELECT count(*) AS n FROM pes_pessoas WHERE numero_usp IN ('990000001','990000002')"]); reais++;
assert.equal(pessoas.status, 0); assert.equal(JSON.parse(pessoas.stdout)[0].results[0].n, 2);
console.log(JSON.stringify({ ensaio: 'Wrangler 4.162.0 real somente local', ok: true, migrations: '13->14->14', catalogo: '5/5', pasta: '77/77', violacoes_fk: 0,
  segunda_aplicacao: 'SEM_PENDENTES', pessoas_ficticias_preservadas: 2, exportacoes_locais: 2, chamadas_cli_locais: reais, identidade_e_bookmark: 'simulados', cloudflare_google: false }));
