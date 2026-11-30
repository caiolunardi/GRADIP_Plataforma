// Matriz do pacote P2: uma linha por teste, com as regras e os cenários
// citados no nome, o esperado (cada teste afirma o resultado esperado,
// inclusive nos controles negativos) e o obtido no TAP do node --test.
// Uso: node matriz.mjs <saída TAP> ... > matriz.jsonl
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const IDS = /\b(?:[A-Z]{2,4}-R\d+|C\d+[a-z]?|DP-\d+|D-\d+|ADR-B\d+|CL-\d|I-\d|M-\d+|R-\d+|P\d|MIGRACOES-\d+)\b/g;
let total = 0; let ok = 0;
for (const arquivo of process.argv.slice(2)) {
  for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
    const m = linha.match(/^(not ok|ok) \d+ - (.*)$/); if (!m) continue;
    total++; if (m[1] === 'ok') ok++;
    console.log(JSON.stringify({ suite: basename(arquivo, '.tap'), teste: m[2], ids: [...new Set(m[2].match(IDS) ?? [])], esperado: 'passa', obtido: m[1] === 'ok' ? 'passa' : 'FALHA' }));
  }
}
console.log(JSON.stringify({ resumo: { testes: total, passam: ok, falham: total - ok } }));
