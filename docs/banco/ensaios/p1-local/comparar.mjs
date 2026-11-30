// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): compara as saídas
// de uma reexecução com as da execução registrada (p1-local/saidas/). Só
// ignora o que muda de uma execução para outra: horários (instantes ISO,
// nomes dos arquivos de registro do Wrangler), durações (chaves ms e *_ms,
// ms_por_rodada, horas do Worker, "N ms" nos textos) e os identificadores
// aleatórios do "internal error" (reference e wdErrId), e os avisos do
// ambiente de execução (avisos_runtime: dependem da versão do Node.js e das
// variáveis de proxy, e ficam fora das mensagens do comando desde a separação
// de mensagens.mjs). Todo o resto tem de ser igual. Uso:
//   node comparar.mjs <saídas registradas> <saídas da reexecução>
// Código de saída 0 se nada diferir, 1 se algo diferir.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [registradas, novas] = process.argv.slice(2);
const ISO = /[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z/g;
const volatil = (k) => k === 'ms' || k.endsWith('_ms') || k === 'ms_por_rodada' || k === 'worker_antes' || k === 'worker_depois' || k === 'avisos_runtime';
const texto = (s) => s.replace(ISO, '<instante>').replace(/reference = [0-9a-z]+/g, 'reference = <ref>').replace(/wdErrId = [0-9a-z]+/g, 'wdErrId = <id>')
  .replace(/wrangler-[0-9_-]+\.log/g, 'wrangler-<instante>.log').replace(/\b[0-9]+ a [0-9]+ ms\b/g, '<n> a <n> ms').replace(/\b[0-9]+ ms\b/g, '<n> ms');
const normalizar = (v, k = '') => {
  if (volatil(k)) return '<volátil>';
  if (typeof v === 'string') return texto(v);
  if (Array.isArray(v)) return v.map((x) => normalizar(x, k));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, normalizar(vv, kk)]));
  return v;
};
const ler = (arquivo) => {
  const t = readFileSync(arquivo, 'utf8');
  return arquivo.endsWith('.jsonl') ? t.trim().split('\n').map((l) => JSON.parse(l)) : [JSON.parse(t)];
};
// Primeiro caminho em que dois valores normalizados diferem.
const onde = (x, y, cam = '') => {
  if (JSON.stringify(x) === JSON.stringify(y)) return null;
  if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const r = onde(x[k], y[k], `${cam}${Array.isArray(x) ? `[${k}]` : `.${k}`}`); if (r) return r; }
  }
  return { caminho: cam || '(raiz)', registrada: JSON.stringify(x)?.slice(0, 160), nova: JSON.stringify(y)?.slice(0, 160) };
};

let diferentes = 0;
const arquivos = readdirSync(registradas).filter((n) => /\.jsonl?$/.test(n)).sort();
for (const n of arquivos) {
  const a = join(registradas, n); const b = join(novas, n);
  if (!existsSync(b)) { diferentes++; console.log(JSON.stringify({ arquivo: n, igual: false, motivo: 'falta na reexecução' })); continue; }
  if (readFileSync(a).equals(readFileSync(b))) { console.log(JSON.stringify({ arquivo: n, igual: true, identico: true })); continue; }
  const x = ler(a).map((o) => normalizar(o)); const y = ler(b).map((o) => normalizar(o));
  const linhas = [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const r = onde(x[i], y[i]); if (r) linhas.push({ linha: i + 1, ...r }); }
  if (linhas.length) diferentes++;
  console.log(JSON.stringify({ arquivo: n, igual: linhas.length === 0, linhas: x.length, ...(linhas.length ? { diferencas: linhas.length, primeiras: linhas.slice(0, 3) } : {}) }));
}
console.log(JSON.stringify({ resumo: { arquivos: arquivos.length, iguais: arquivos.length - diferentes, diferentes } }));
process.exit(diferentes ? 1 : 0);
