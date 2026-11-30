// Matriz do pacote P3: uma linha por teste (todas as suítes do banco, P2 e
// P3), com os IDs de regra, decisão e cenário citados no nome, o esperado e
// o obtido no TAP; depois, os casos que os testes do P3 registraram em
// casos.jsonl (recusa esperada e obtida). Uso: node matriz.mjs <pasta das saídas>
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';

const pasta = process.argv[2];
const IDS = /\b(?:[A-Z]{2,4}-R\d+|C\d+[a-z]?|DP-\d+|D-\d+|ADR-B\d+|CL-\d|I-\d|M-\d+|M\d{2}|R-\d+|P\d|INTEGRACOES)\b/g;
let total = 0; let ok = 0;
for (const arquivo of readdirSync(pasta).filter((n) => n.endsWith('.tap')).sort()) {
  for (const linha of readFileSync(join(pasta, arquivo), 'utf8').split('\n')) {
    const m = linha.match(/^(not ok|ok) \d+ - (.*)$/); if (!m) continue;
    total++; if (m[1] === 'ok') ok++;
    console.log(JSON.stringify({ suite: basename(arquivo, '.tap'), teste: m[2], ids: [...new Set(m[2].match(IDS) ?? [])], esperado: 'passa', obtido: m[1] === 'ok' ? 'passa' : 'FALHA' }));
  }
}
let casos = 0;
const arqCasos = join(pasta, 'casos.jsonl');
if (existsSync(arqCasos)) for (const l of readFileSync(arqCasos, 'utf8').split('\n').filter(Boolean)) { casos++; console.log(JSON.stringify({ caso: JSON.parse(l) })); }
console.log(JSON.stringify({ resumo: { testes: total, passam: ok, falham: total - ok, casos_registrados: casos } }));
