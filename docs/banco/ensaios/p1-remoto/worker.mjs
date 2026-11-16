// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md), etapa
// opcional "worker" (RI-17, H-P1-07 e H-P1-08): mede, num Worker, a CPU das
// operações pesadas e o limite de consultas por invocação.
//   - modo local: roda worker_medicao.js no Miniflare do Wrangler, com o D1
//     local da prova (só confere que as operações funcionam; CPU e limite
//     não valem aqui);
//   - modo remoto: publica um Worker TEMPORÁRIO com nome aleatório, ligado
//     só ao D1 descartável, com uma chave aleatória por publicação; abre o
//     `wrangler tail --format json`, chama as operações, fecha o tail e
//     apaga o Worker (`wrangler delete`). É um recurso adicional: só com a
//     autorização própria do responsável.
// Uso: node --no-warnings worker.mjs <ferramentas> <wrangler.jsonc da prova> <local|remoto> <ddl_lib_d1.mjs> <pasta vazia>
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, createWriteStream } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [ferramentas, configProva, modo, , pasta] = process.argv.slice(2);
const AQUI = dirname(fileURLToPath(import.meta.url));
const emitir = (o) => console.log(JSON.stringify(o));
const require = createRequire(join(ferramentas, 'package.json'));
const WRANGLER = join(dirname(require.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const prova = JSON.parse(readFileSync(configProva, 'utf8')).d1_databases[0];
mkdirSync(pasta, { recursive: true });
const CHAVE = randomBytes(24).toString('hex');
// O que se pede ao Worker, em ordem. A importação escreve 3.030 linhas (mais as dos índices) no D1 descartável.
const PEDIDOS = [
  { op: 'sondas', linhas: 2000 },
  { op: 'limite', n: 60, modo: 'avulsas' },
  { op: 'limite', n: 60, modo: 'batch' },
  { op: 'importacao', disciplinas: 3000, curriculos: 30, por_batch: 500 },
  { op: 'importacao', disciplinas: 3000, curriculos: 30, por_batch: 3000 },
  { op: 'selo', eventos: 2000 },
  { op: 'selo', eventos: 20000 },
];
const resumir = (op, r) => (op === 'sondas' ? { formato: r.formato, no_mesmo_batch: r.no_mesmo_batch, hora_do_worker_sem_es_avancou_ms: r.worker_sem_es ? r.worker_sem_es.depois - r.worker_sem_es.antes : null, entre_batches: r.entre_batches?.length } : r);

if (modo !== 'remoto') {
  const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
  const estado = join(dirname(configProva), '.wrangler', 'state', 'v3');
  const raiz = join(AQUI, '..');
  const mf = new Miniflare(convertV4MiniflareOptions({ modulesRoot: raiz, modules: [{ type: 'ESModule', path: join(AQUI, 'worker_medicao.js') }, { type: 'ESModule', path: join(raiz, 'p1-local', 'relogio_worker.js') }],
    compatibilityDate: '2026-11-13', resourcePersistencePath: estado, d1Databases: { DB: prova.database_id }, bindings: { CHAVE } }));
  try {
    const negado = await mf.dispatchFetch('http://ensaio.invalid/', { method: 'POST', body: '{}' });
    emitir({ passo: 'worker-chave', modo: 'local', sem_chave: negado.status });
    for (const p of PEDIDOS) {
      const r = await (await mf.dispatchFetch('http://ensaio.invalid/', { method: 'POST', headers: { 'x-ensaio': CHAVE }, body: JSON.stringify(p) })).json();
      emitir({ passo: 'worker-operacao', modo: 'local', pedido: p, ok: r.ok !== false, resposta: resumir(p.op, r), cpu: 'não medida no modo local' });
    }
  } finally { await mf.dispose(); }
  process.exit(0);
}

// ---- Remoto ----
const nome = `gradip-ensaio-p1-medicao-${randomBytes(3).toString('hex')}`;
const config = join(pasta, 'wrangler.jsonc');
writeFileSync(config, JSON.stringify({ name: nome, main: join(AQUI, 'worker_medicao.js'), compatibility_date: '2026-11-13', workers_dev: true, preview_urls: false,
  observability: { enabled: true }, vars: { CHAVE }, d1_databases: [{ binding: 'DB', database_name: prova.database_name, database_id: prova.database_id }] }, null, 2) + '\n');
const AMB = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1' };
const wr = (args) => spawnSync(process.execPath, [WRANGLER, ...args, '--config', config], { cwd: pasta, env: AMB, encoding: 'utf8', timeout: 600000 });
const tirar = (t) => String(t).split(CHAVE).join('<chave>');
const dep = wr(['deploy']);
writeFileSync(join(pasta, 'deploy.txt'), tirar(dep.stdout + dep.stderr));
const url = (dep.stdout.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/) || [])[0];
emitir({ passo: 'worker-publicacao', status: dep.status, publicado: dep.status === 0, url_obtida: !!url });
let apagado = null;
try {
  if (dep.status !== 0 || !url) throw new Error('publicação do Worker temporário falhou');
  const tail = spawn(process.execPath, [WRANGLER, 'tail', nome, '--format', 'json', '--config', config], { cwd: pasta, env: AMB });
  const eventos = join(pasta, 'tail.jsonl'); const arq = createWriteStream(eventos); tail.stdout.pipe(arq);
  await new Promise((r) => setTimeout(r, 8000));
  const negado = await fetch(url, { method: 'POST', body: '{}' });
  emitir({ passo: 'worker-chave', modo: 'remoto', sem_chave: negado.status });
  for (const p of PEDIDOS) {
    const a = Date.now(); const resp = await fetch(url, { method: 'POST', headers: { 'x-ensaio': CHAVE, 'content-type': 'application/json' }, body: JSON.stringify(p) });
    const texto = await resp.text(); let r; try { r = JSON.parse(texto); } catch { r = { ok: false, http: resp.status, corpo: texto.slice(0, 200) }; }
    emitir({ passo: 'worker-operacao', modo: 'remoto', pedido: p, http: resp.status, decorrido_no_cliente_ms: Date.now() - a, ok: r.ok !== false, resposta: resumir(p.op, r) });
  }
  await new Promise((r) => setTimeout(r, 15000));
  tail.kill(); await new Promise((r) => arq.end(r));
  // CPU e duração pelo registro de cada invocação (campos de primeiro nível do evento, quando o tail os traz).
  const linhas = readFileSync(eventos, 'utf8').split('\n').filter((l) => l.trim().startsWith('{'));
  const ev = linhas.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  emitir({ passo: 'worker-cpu', eventos: ev.length, campos: [...new Set(ev.flatMap((e) => Object.keys(e)))],
    por_invocacao: ev.map((e) => ({ outcome: e.outcome ?? null, cpuTime: e.cpuTime ?? e.cpu_time ?? null, wallTime: e.wallTime ?? e.wall_time ?? null, corpo: e.event?.request?.method ?? null })),
    observacao: 'se cpuTime não vier no tail, rodar de novo com -PausaWorker e ler a CPU no painel do Worker antes de ele ser apagado' });
} finally {
  // ENSAIO_WORKER_PAUSA_S: segundos de espera antes de apagar, para ler a CPU no painel se o tail não a trouxer.
  const pausa = Number(process.env.ENSAIO_WORKER_PAUSA_S || 0);
  if (pausa > 0) { process.stderr.write(`Worker ${nome} no ar por mais ${pausa} s (painel: Workers e Pages > ${nome} > Métricas)\n`); await new Promise((r) => setTimeout(r, pausa * 1000)); }
  const del = wr(['delete', nome]);
  apagado = del.status === 0;
  emitir({ passo: 'worker-exclusao', status: del.status, apagado, nome_aleatorio: true });
}
