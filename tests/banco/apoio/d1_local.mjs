// Apoio dos testes do banco (pacote P2): D1 local do Wrangler, sem conta da
// Cloudflare. O modelo é uma pasta de estado com as migrations 0001 a 0008
// aplicadas pelo `wrangler d1 migrations apply --local --persist-to`; cada
// banco de teste é uma cópia dele, aberta pelo getPlatformProxy do próprio
// Wrangler, que dá o binding D1 real (o mesmo motor do workerd).
//   WRANGLER_FERRAMENTAS=<pasta>  instalação do wrangler (padrão: a raiz do repositório)
//   GRADIP_MODELO=<pasta>         estado já migrado (padrão: um novo, por processo)
import { spawnSync } from 'node:child_process';
import { mkdtempSync, cpSync, rmSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const CONFIG = join(RAIZ, 'wrangler.banco.jsonc');
const FERRAMENTAS = process.env.WRANGLER_FERRAMENTAS || RAIZ;
const exigir = createRequire(join(FERRAMENTAS, 'package.json'));
export const WRANGLER_BIN = join(dirname(exigir.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
export const versaoWrangler = () => exigir('wrangler/package.json').version;
const wrangler = await import(pathToFileURL(exigir.resolve('wrangler')).href);
// Metadados request.cf fictícios do runtime; não buscar cf.json na
// internet durante testes. Nenhum binding remoto é necessário.
process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';

// Sem conta, sem token, sem telemetria.
export const AMBIENTE_WRANGLER = {...Object.fromEntries(Object.entries({ ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1', CI: '1' })
  .filter(([k]) => !k.startsWith('CLOUDFLARE_'))),CLOUDFLARE_CF_FETCH_ENABLED:'false'};

export function wranglerLocal(args, { persistir, config = CONFIG, cwd = RAIZ } = {}) {
  const r = spawnSync(process.execPath, [WRANGLER_BIN, ...args, '--local', '--config', config, ...(persistir ? ['--persist-to', persistir] : [])],
    { cwd, env: { ...AMBIENTE_WRANGLER, WRANGLER_LOG_PATH: join(persistir ?? tmpdir(), 'logs-wrangler') }, encoding: 'utf8', timeout: 600000 });
  return { status: r.status, saida: `${r.stdout}\n${r.stderr}`, stdout: r.stdout };
}
export const pastaTemporaria = (prefixo) => mkdtempSync(join(tmpdir(), `gradip-${prefixo}-`));

let modelo = process.env.GRADIP_MODELO || null;
export function modeloMigrado() {
  if (modelo) return modelo;
  const dir = pastaTemporaria('modelo');
  const r = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir });
  if (r.status !== 0) throw new Error(`apply falhou:\n${r.saida}`);
  modelo = dir;
  return dir;
}

// Proxy do Wrangler sobre uma pasta de estado (vazia ou migrada).
export const abrirProxy = (dir) => wrangler.getPlatformProxy({ configPath: CONFIG, remoteBindings:false, persist: { path: join(dir, 'v3') } });

// Um banco novo, cópia do modelo. fechar() encerra o proxy e apaga a cópia.
export async function novoBanco() {
  const dir = pastaTemporaria('banco');
  cpSync(modeloMigrado(), dir, { recursive: true });
  const proxy = await abrirProxy(dir);
  return { db: proxy.env.BANCO, dir, fechar: async () => { await proxy.dispose(); rmSync(dir, { recursive: true, force: true }); } };
}

// Configuração temporária com outra pasta de migrations e sem o "main"
// (fixtures do I-3). O caminho entra por JSON.stringify: no Windows ele tem
// "\\" (P3-NB-04).
export const configComMigrations = (pasta) => readFileSync(CONFIG, 'utf8')
  .replaceAll('"migrations_dir": "migrations"', `"migrations_dir": ${JSON.stringify(pasta)}`)
  .replace('"main": "worker/banco/index.mjs",', '');
