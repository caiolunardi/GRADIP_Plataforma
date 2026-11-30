// Monta a pasta do clasp para o adaptador de produção só de e-mail:
// Codigo.js e Nucleo.js de adaptador/apps-script, o manifesto desta pasta
// e o .clasp.json com o ID do script. O ID vem pela linha de comando e
// nunca é gravado no repositório.
//   node adaptador/producao-email/montar.mjs <ID_DO_SCRIPT> <PASTA_DE_SAIDA>
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [id, saida] = process.argv.slice(2);
if (!/^[A-Za-z0-9_-]{40,80}$/.test(id ?? '') || !saida) {
  console.error('Uso: node adaptador/producao-email/montar.mjs <ID_DO_SCRIPT> <PASTA_DE_SAIDA>');
  process.exit(1);
}
const aqui = dirname(fileURLToPath(import.meta.url));
const destino = resolve(saida);
if (destino.startsWith(resolve(aqui, '..', '..') + (process.platform === 'win32' ? '\\' : '/'))) {
  console.error('A pasta de saída fica fora do repositório (o .clasp.json leva o ID do script).');
  process.exit(1);
}
mkdirSync(destino, { recursive: true });
const sobra = readdirSync(destino).filter((n) => !['.clasp.json', 'Codigo.js', 'Nucleo.js', 'appsscript.json'].includes(n));
if (sobra.length) {
  console.error('A pasta de saída tem outros arquivos, que o clasp também enviaria: ' + sobra.join(', '));
  process.exit(1);
}
copyFileSync(join(aqui, '..', 'apps-script', 'Codigo.js'), join(destino, 'Codigo.js'));
copyFileSync(join(aqui, '..', 'apps-script', 'Nucleo.js'), join(destino, 'Nucleo.js'));
copyFileSync(join(aqui, 'appsscript.json'), join(destino, 'appsscript.json'));
writeFileSync(join(destino, '.clasp.json'), JSON.stringify({ scriptId: id, rootDir: '.' }, null, 2) + '\n');
console.log('Pasta pronta: ' + destino + ' (Codigo.js, Nucleo.js, appsscript.json, .clasp.json).');
