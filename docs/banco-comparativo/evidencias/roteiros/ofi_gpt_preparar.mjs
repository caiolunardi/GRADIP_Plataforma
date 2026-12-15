// Monta a cópia do laboratório GPT para o caso CC-E1: plan.json com a
// migration 009 do ensaio e uma cópia de suite.mjs com as três mudanças
// mínimas para a suíte do autor rodar com o módulo (lista de migrations,
// contagens de tabelas e do ledger, 009 depois de 008 no M04). Uso:
//   node ofi_gpt_preparar.mjs <lab intacto> <lab de destino>
import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { migration009 } from './ofi_gpt_009.mjs';

const [origem, destino] = process.argv.slice(2);
cpSync(origem, destino, { recursive: true });
const plan = JSON.parse(readFileSync(join(origem, 'plan.json'), 'utf8'));
const m = migration009(plan);
plan.push({ id: m.id, name: m.name, sha256: m.sha256, statements: m.statements });
writeFileSync(join(destino, 'plan.json'), JSON.stringify(plan));
mkdirSync(join(destino, 'sql-ensaio'), { recursive: true });
writeFileSync(join(destino, 'sql-ensaio', m.name), m.texto);
let suite = readFileSync(join(origem, 'suite.mjs'), 'utf8');
const trocas = [
  ['const ids=["001","002","004","005","006","007","008"];', 'const ids=["001","002","004","005","006","007","008","009"];'],
  ["name NOT LIKE 'sqlite_%'\"))).n,48);", "name NOT LIKE 'sqlite_%'\"))).n,53);"],
  ['"SELECT count(*) AS n FROM schema_migrations"))).n,7);', '"SELECT count(*) AS n FROM schema_migrations"))).n,8);'],
  ['    await migrate(db,lookup(plan,"008"));\n', '    await migrate(db,lookup(plan,"008"));\n    await migrate(db,lookup(plan,"009"));\n'],
];
for (const [de, para] of trocas) {
  if (suite.split(de).length !== 2) throw new Error('trecho não encontrado uma única vez: ' + de);
  suite = suite.replace(de, para);
}
writeFileSync(join(destino, 'suite.mjs'), suite);
console.log(JSON.stringify({ migration: m.name, sha256: m.sha256, statements: m.statements.length, trocasNaSuite: trocas.length }));
