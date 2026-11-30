#!/usr/bin/env node
// Leitura do esquema do D1 de homologação (pacote P2, mandato 08). Só lê:
// roda duas consultas de leitura pelo Wrangler (o retrato do catálogo, de
// d1_migrations e de sis_migracoes_registro, e o PRAGMA foreign_key_check)
// e compara o resultado com o esquema esperado pelas migrations
// (migracoes.mjs catalogo). Não aplica migration, não escreve linha.
//
//   node docs/banco/homologacao/ler_esquema.mjs --local <pasta de estado> <pasta das saídas>
//       ensaio no D1 local, com o ambiente "homologacao" da configuração.
//   node docs/banco/homologacao/ler_esquema.mjs --remoto <pasta das saídas>
//       o mesmo no D1 de homologação. Pela D-040, quem roda o modo remoto
//       é o responsável, com a conta dele, depois de aplicar as migrations.
//
// WRANGLER_BIN aponta o wrangler.js (padrão: o do node_modules do repositório).
// Código de saída: 0 se tudo confere; 1 se algum item diverge; 2 em erro de uso ou do Wrangler.
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONSULTA_RETRATO, CONSULTA_FK, lerEnvelope, conferirRetrato } from '../ferramentas/migracoes.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CONFIG = join(RAIZ, 'wrangler.banco.jsonc');
const [modo, ...resto] = process.argv.slice(2);
if (!((modo === '--local' && resto.length === 2) || (modo === '--remoto' && resto.length === 1))) {
  console.error('uso: ler_esquema.mjs --local <pasta de estado> <saídas> | --remoto <saídas>'); process.exit(2);
}
const saidas = resto[resto.length - 1]; mkdirSync(saidas, { recursive: true });
const bin = process.env.WRANGLER_BIN || join(dirname(createRequire(join(RAIZ, 'package.json')).resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const alvo = modo === '--local' ? ['--local', '--persist-to', resto[0]] : ['--remote'];
const ambiente = Object.fromEntries(Object.entries({ ...process.env, WRANGLER_SEND_METRICS: 'false', DO_NOT_TRACK: '1' }).filter(([k]) => modo === '--remoto' || !k.startsWith('CLOUDFLARE_')));

function ler(nome, consulta) {
  const r = spawnSync(process.execPath, [bin, 'd1', 'execute', 'BANCO', '--env', 'homologacao', '--config', CONFIG, ...alvo, '--json', '--command', consulta], { cwd: RAIZ, env: ambiente, encoding: 'utf8', timeout: 300000 });
  writeFileSync(join(saidas, `${nome}.json`), r.stdout ?? '');
  if (r.status !== 0) { console.error(`wrangler d1 execute (${nome}) saiu com ${r.status}:\n${r.stderr}`); process.exit(2); }
  return lerEnvelope(r.stdout);
}
// O retrato precisa vir num envelope de sucesso com uma linha; o PRAGMA,
// num envelope de sucesso (zero linhas só vale assim, R-05).
const retrato = ler('retrato', CONSULTA_RETRATO);
if (!retrato.ok || retrato.linhas.length !== 1 || typeof retrato.linhas[0].retrato !== 'string') { console.error(`retrato: saída do Wrangler recusada (${retrato.erro ?? 'sem a coluna retrato'})`); process.exit(2); }
const lidoFk = ler('fk', CONSULTA_FK);
const fk = lidoFk.ok ? lidoFk.linhas : { erro: lidoFk.erro };
const itens = conferirRetrato(JSON.parse(retrato.linhas[0].retrato), fk);
for (const i of itens) console.log(JSON.stringify(i));
const falhos = itens.filter((i) => !i.ok).map((i) => i.id);
console.log(JSON.stringify({ modo: modo.slice(2), ambiente: 'homologacao', resumo: { itens: itens.length, ok: itens.length - falhos.length, falhos } }));
process.exitCode = falhos.length ? 1 : 0;
