// E-7 (t49u): filtro de wrangler tail --format json -> JSONL sanitizado.
// Le objetos JSON concatenados (multi-linha) do stdin e grava SO campos de
// medicao. Nunca grava headers, cookies, query string, IP, corpo ou logs.
// Uso: wrangler tail ... --format json | node filtro_tail_e7.mjs saida.jsonl
import { createWriteStream } from 'node:fs';
const saida = process.argv[2] ? createWriteStream(process.argv[2], { flags: 'a' }) : process.stdout;
const ROTAS = /^\/api\/(sessao|operacoes\/[A-Z0-9_.]+|navegacao|adaptador\/[a-z/]+)$/;
export function resumir(e) {
  const ev = e?.event ?? {};
  const r = { ts: e?.eventTimestamp ?? null, versao: e?.scriptVersion?.id ?? null, outcome: e?.outcome ?? null,
    cpu_ms: Number.isFinite(e?.cpuTime) ? e.cpuTime : null, wall_ms: Number.isFinite(e?.wallTime) ? e.wallTime : null,
    excecoes: Array.isArray(e?.exceptions) ? e.exceptions.length : null };
  if (ev.cron) { r.tipo = 'CRON'; r.cron = String(ev.cron); r.agendado = ev.scheduledTime ?? null; }
  else if (ev.request) {
    r.tipo = 'FETCH'; r.metodo = String(ev.request.method ?? '');
    let p = null; try { p = new URL(ev.request.url).pathname; } catch {}
    r.rota = p && ROTAS.test(p) ? p : (p ? 'OUTRA' : null);
    r.status = ev.response?.status ?? null;
  } else r.tipo = 'OUTRO';
  // Logs do Worker: so o nome da rotina e codigos de resultado, nunca texto livre.
  const logs = Array.isArray(e?.logs) ? e.logs : [];
  const rot = [];
  for (const l of logs) for (const m of (l.message ?? [])) {
    try { const j = typeof m === 'string' ? JSON.parse(m) : m; if (j && j.rotina) rot.push({ rotina: String(j.rotina), n: Array.isArray(j.resultados) ? j.resultados.length : null,
      codigos: Array.isArray(j.resultados) ? j.resultados.map((x) => `${x?.operacao ?? x?.codigo ?? '?'}:${x?.resposta ?? x?.resultado ?? '?'}`).slice(0, 10) : [] }); } catch {}
  }
  if (rot.length) r.rotinas = rot;
  return r;
}
export function* objetos(buf, estado) {
  for (const ch of buf) {
    if (estado.depth === 0 && ch !== '{') continue;
    estado.acc += ch;
    if (estado.str) { if (estado.esc) estado.esc = false; else if (ch === '\\') estado.esc = true; else if (ch === '"') estado.str = false; continue; }
    if (ch === '"') estado.str = true; else if (ch === '{') estado.depth++; else if (ch === '}') { estado.depth--; if (estado.depth === 0) { const t = estado.acc; estado.acc = ''; yield t; } }
  }
}
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('filtro_tail_e7.mjs')) {
  const estado = { depth: 0, str: false, esc: false, acc: '' };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { for (const t of objetos(d, estado)) { try { saida.write(JSON.stringify(resumir(JSON.parse(t))) + '\n'); } catch { saida.write('{"tipo":"ILEGIVEL"}\n'); } } });
}
