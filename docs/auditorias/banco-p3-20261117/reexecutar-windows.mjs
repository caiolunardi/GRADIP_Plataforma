// Transcri��o local dos passos de p3-local/reproduzir.sh para Node/Windows.
// O c�digo do PR n�o � alterado; somente D1 local e dados fict�cios.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const base = resolve(import.meta.dirname);
const repo = resolve(process.argv[4] || join(base, 'codigo'));
const ferramentas = resolve(process.argv[2]);
const rotulo = process.argv[3] || 'windows';
if (!/^[a-z0-9-]+$/.test(rotulo)) throw new Error('Rotulo invalido.');
const trabalho = join(base, 'trabalho-' + rotulo);
const saidas = join(base, 'saidas-' + rotulo);
mkdirSync(trabalho, { recursive: true });
mkdirSync(saidas, { recursive: true });
if (readdirSync(trabalho).length) throw new Error('Pasta de trabalho precisa estar vazia.');
for (const k of Object.keys(process.env)) if (k.startsWith('CLOUDFLARE_')) delete process.env[k];
Object.assign(process.env, { WRANGLER_FERRAMENTAS: ferramentas, WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1', CI: '1', WRANGLER_LOG_PATH: join(trabalho, 'logs-wrangler') });
const requireF = createRequire(join(ferramentas, 'package.json'));
const w = join(ferramentas, 'node_modules/wrangler/bin/wrangler.js');
const registros = [];
function chamar(args, arquivo, { aceita = [0], juntar = false, exec = process.execPath } = {}) {
  const r = spawnSync(exec, args, { cwd: repo, env: process.env, encoding: 'utf8', windowsHide: true, timeout: 600000, maxBuffer: 32 * 1024 * 1024 });
  const stdout = r.stdout || ''; const stderr = r.stderr || '';
  writeFileSync(join(saidas, arquivo), stdout + (juntar ? '\n' + stderr : ''));
  if (stderr) writeFileSync(join(saidas, arquivo + '.stderr'), stderr);
  registros.push({ arquivo, status: r.status, signal: r.signal, erro: r.error?.message ?? null });
  writeFileSync(join(saidas, 'comandos.json'), JSON.stringify(registros, null, 2));
  if (!aceita.includes(r.status)) throw new Error(`Falha em ${arquivo}: ${r.status}, ${r.error?.message ?? ''}\n${stderr.slice(-3500)}\n${stdout.slice(-2500)}`);
  return stdout;
}
const node = (args, arquivo, opcoes) => chamar(['--no-warnings', ...args], arquivo, opcoes);
const W = (args, arquivo, opcoes) => node([w, ...args], arquivo, opcoes);
const git = (args) => { const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', windowsHide: true }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const npm = spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm --version'], { cwd: repo, encoding: 'utf8', windowsHide: true }).stdout.trim();
const versao = (p) => requireF(p + '/package.json').version;
if (versao('wrangler') !== '4.162.0') throw new Error('Wrangler diferente do fixado.');
const versoes = { node: process.version, npm, wrangler: versao('wrangler'), miniflare: versao('miniflare'), workerd: versao('workerd'), commit: git(['rev-parse', 'HEAD']), arvore_limpa: git(['status', '--porcelain']) === '', plataforma: process.platform + '-' + process.arch, roteiro: 'transcricao Node/Windows do reproduzir.sh, fora do checkout' };
writeFileSync(join(saidas, 'versoes.json'), JSON.stringify(versoes));
console.log(JSON.stringify({ passo: 'versoes', ...versoes }));

node(['docs/banco/ferramentas/ddl.mjs', 'conferir'], 'ddl_conferir.txt');
node(['docs/banco/ferramentas/ddl.mjs', 'dicionario', '--conferir'], 'dicionario_conferir.txt');
node(['docs/banco/ferramentas/ddl.mjs', 'campos', '--conferir'], 'campos_conferir.txt');
node(['docs/banco/ferramentas/migracoes.mjs', 'conferir'], 'migracoes_conferir.jsonl');
const cfg = 'wrangler.banco.jsonc';
const estado = join(trabalho, 'estado');
W(['d1', 'migrations', 'apply', 'BANCO', '--local', '--config', cfg, '--persist-to', estado], 'apply_1.txt', { juntar: true });
const a2 = W(['d1', 'migrations', 'apply', 'BANCO', '--local', '--config', cfg, '--persist-to', estado], 'apply_2.txt', { juntar: true });
if (!a2.includes('No migrations to apply')) throw new Error('Segunda aplica��o n�o confirmou aus�ncia de pend�ncias.');
const consulta = node(['docs/banco/ferramentas/migracoes.mjs', 'consulta'], 'consulta.sql').trim();
W(['d1', 'execute', 'BANCO', '--local', '--config', cfg, '--persist-to', estado, '--json', '--command', consulta], 'retrato.json');
W(['d1', 'execute', 'BANCO', '--local', '--config', cfg, '--persist-to', estado, '--json', '--command', 'PRAGMA foreign_key_check'], 'fk.json');
node(['docs/banco/ferramentas/migracoes.mjs', 'catalogo', join(saidas, 'retrato.json'), join(saidas, 'fk.json')], 'catalogo_local.jsonl');
console.log(JSON.stringify({ passo: 'banco_vazio', catalogo: '5/5', reaplicacao: 'sem pendencias' }));

const mp2 = join(trabalho, 'migrations-p2'); mkdirSync(mp2, { recursive: true });
for (const n of readdirSync(join(repo, 'migrations')).filter(n => /^000[1-8]_.*\.sql$/.test(n))) copyFileSync(join(repo, 'migrations', n), join(mp2, n));
const p2cfg = join(trabalho, 'wrangler.p2.jsonc');
let config = readFileSync(join(repo, cfg), 'utf8');
config = config.replace('"main": "worker/banco/index.mjs"', '"main": ' + JSON.stringify(join(repo, 'worker/banco/index.mjs'))).replaceAll('"migrations_dir": "migrations"', '"migrations_dir": ' + JSON.stringify(mp2));
writeFileSync(p2cfg, config);
const hml = join(trabalho, 'homologacao');
W(['d1', 'migrations', 'apply', 'BANCO', '--env', 'homologacao', '--local', '--config', p2cfg, '--persist-to', hml], 'homologacao_apply_p2.txt', { juntar: true });
W(['d1', 'execute', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml, '--file', 'docs/banco/homologacao/dados_ficticios.sql'], 'homologacao_dados_ficticios.txt', { juntar: true });
node(['docs/banco/homologacao/p3_preflight.mjs', '--local', hml, '--env', 'homologacao'], 'homologacao_preflight.json');
W(['d1', 'migrations', 'apply', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml], 'homologacao_apply.txt', { juntar: true });
const h2 = W(['d1', 'migrations', 'apply', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml], 'homologacao_apply_2.txt', { juntar: true });
if (!h2.includes('No migrations to apply')) throw new Error('Expans�o: reaplica��o com pend�ncias.');
W(['d1', 'execute', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml, '--json', '--command', consulta], 'homologacao_retrato.json');
W(['d1', 'execute', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml, '--json', '--command', 'PRAGMA foreign_key_check'], 'homologacao_fk.json');
node(['docs/banco/ferramentas/migracoes.mjs', 'catalogo', join(saidas, 'homologacao_retrato.json'), join(saidas, 'homologacao_fk.json')], 'catalogo_homologacao.jsonl');
W(['d1', 'execute', 'BANCO', '--env', 'homologacao', '--local', '--config', cfg, '--persist-to', hml, '--json', '--command', "SELECT (SELECT count(*) FROM pes_pessoas WHERE numero_usp IN ('990000001', '990000002')) AS pessoas_ficticias, (SELECT count(*) FROM aud_eventos WHERE operacao_codigo = 'AUD.MANUTENCAO.REGISTRAR') AS manutencoes, (SELECT count(*) FROM int_clientes WHERE codigo = 'ADAPTADOR_WORKSPACE') AS cliente_adaptador"], 'homologacao_dados_depois.json');
console.log(JSON.stringify({ passo: 'p2_povoado_expandido', catalogo: '5/5' }));

process.env.GRADIP_MODELO = estado; process.env.GRADIP_MATRIZ = join(saidas, 'casos.jsonl');
writeFileSync(process.env.GRADIP_MATRIZ, '');
let falhou = false;
for (const n of readdirSync(join(repo, 'tests/banco')).filter(n => n.endsWith('.test.mjs')).sort()) {
  const dest = basename(n, '.test.mjs') + '.tap';
  const out = node(['--test', '--test-reporter=tap', join(repo, 'tests/banco', n)], dest, { aceita: [0, 1] });
  const status = registros.at(-1).status;
  if (status) falhou = true;
  console.log(JSON.stringify({ passo: n, status, testes: Number(/^# tests (\d+)$/m.exec(out)?.[1]), passam: Number(/^# pass (\d+)$/m.exec(out)?.[1]), falham: Number(/^# fail (\d+)$/m.exec(out)?.[1]) }));
}
const matriz = node(['docs/banco/ensaios/p3-local/matriz.mjs', saidas], 'matriz.jsonl', { aceita: [0, 1] });
console.log(matriz.trim().split(/\r?\n/).at(-1));
if (registros.at(-1).status || falhou) process.exitCode = 1;
