import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AQUI = dirname(fileURLToPath(import.meta.url));
export const FERRAMENTAS = resolve(process.env.GRADIP_LAB_DEPS || AQUI);
export const exigir = createRequire(resolve(FERRAMENTAS, 'package.json'));
export const PRODUTO = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const lerJson = async (arquivo) => JSON.parse(await (await import('node:fs/promises')).readFile(arquivo, 'utf8'));
export const versoes = () => Object.fromEntries(['wrangler', 'miniflare', 'esbuild', 'playwright'].map((p) => [p, exigir(`${p}/package.json`).version]));
