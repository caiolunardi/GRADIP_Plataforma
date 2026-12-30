// Controle direcionado: corrige s� a serializa��o do caminho na fixture I-3.
// A c�pia fica fora do checkout e n�o altera c�digo/testes do PR.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const base = import.meta.dirname;
const repo = resolve(process.argv[3] || join(base, 'codigo'));
const origem = join(repo, 'tests/banco/migracoes.test.mjs');
let fonte = readFileSync(origem, 'utf8');
const alvo = '.replaceAll(\'"migrations_dir": "migrations"\', `"migrations_dir": "${pasta}"`)';
const novo = '.replaceAll(\'"migrations_dir": "migrations"\', \'"migrations_dir": \' + JSON.stringify(pasta))';
if (!fonte.includes(alvo)) throw new Error('A fixture mudou; controle n�o aplicado.');
fonte = fonte.replace(alvo, novo).replace(/from (['"])(\.[^'"]+)\1/g, (_, aspas, rel) => 'from ' + JSON.stringify(pathToFileURL(resolve(dirname(origem), rel)).href));
const temporario = join(base, 'i3_fixture_portavel.test.mjs');
writeFileSync(temporario, fonte);
const env = { ...process.env, WRANGLER_FERRAMENTAS: process.argv[2], GRADIP_MODELO: process.argv[4] || join(base, 'trabalho-nativo/estado'), WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1', CI: '1' };
for (const k of Object.keys(env)) if (k.startsWith('CLOUDFLARE_')) delete env[k];
const r = spawnSync(process.execPath, ['--no-warnings', '--test', '--test-reporter=tap', '--test-name-pattern=^I-3:', temporario], { env, cwd: repo, windowsHide: true, encoding: 'utf8', timeout: 120000 });
writeFileSync(join(base, 'controle_i3_windows.tap'), r.stdout || '');
writeFileSync(join(base, 'controle_i3_windows.stderr'), r.stderr || '');
console.log(JSON.stringify({ status: r.status, testes: /^# tests (\d+)$/m.exec(r.stdout || '')?.[1], passam: /^# pass (\d+)$/m.exec(r.stdout || '')?.[1], falham: /^# fail (\d+)$/m.exec(r.stdout || '')?.[1], checkout_alterado: false }));
process.exitCode = r.status ?? 1;
