// Configuração do Worker de homologação com o alvo conferido (pacote P3,
// mandato 10, achado P3-NB-03). A configuração do repositório mantém
// workers_dev: false, sem rota e com um database_id fictício, para que um
// deploy por engano não publique nada nem toque em banco. Este programa
// gera, FORA do Git, a configuração que o responsável usa (D-040):
//   * o database_id e o account_id vêm da prova do criar_d1.mjs (prova.json:
//     conta esperada, nome gradip-homologacao e o UUID devolvido pelo
//     Wrangler), a mesma conferência de alvo do P2;
//   * o endereço do Worker é escolhido aqui: workers.dev (--subdominio, o da
//     conta) ou domínio próprio (--dominio, rota custom_domain);
//   * imprime o WORKER_URL (propriedade do script do adaptador) e os
//     comandos de conferência (deploy --dry-run, local) e de publicação.
// Nada é chamado na Cloudflare.
// Uso:
//   node docs/banco/homologacao/p3_configuracao.mjs --prova <pasta da prova> --saida <arquivo fora do repositório>
//        (--subdominio <subdomínio workers.dev da conta> | --dominio <host do Worker>)
import { existsSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const FICTICIOS = new Set(['00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000d3']);
const ROTULO = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const HOST = /^(?=.{4,253}$)(?:(?!-)[a-z0-9-]{1,63}(?<!-)\.)+[a-z]{2,63}$/;
const NOME_WORKER = 'gradip-banco-homologacao';

// JSONC sem comentários (a configuração do repositório só tem // no início das linhas).
export const lerJsonc = (texto) => JSON.parse(texto.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'));

const dentro = (pasta, alvo) => { const r = relative(pasta, alvo); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };

export function gerar({ prova, subdominio, dominio, saida, raiz = RAIZ }) {
  if (!prova || prova.nome !== 'gradip-homologacao' || !UUID.test(prova.id ?? '') || FICTICIOS.has(prova.id) || !/^[0-9a-f]{32}$/i.test(prova.conta_esperada ?? '')) throw new Error('A prova não identifica o D1 gradip-homologacao com UUID real e a conta esperada.');
  if (Boolean(subdominio) === Boolean(dominio)) throw new Error('Escolha um alvo: --subdominio (workers.dev) ou --dominio (domínio próprio).');
  if (subdominio && !ROTULO.test(subdominio)) throw new Error('Subdomínio workers.dev inválido.');
  if (dominio && !HOST.test(dominio)) throw new Error('Domínio inválido.');
  if (!saida || dentro(raiz, resolve(saida)) || (existsSync(dirname(resolve(saida))) && dentro(realpathSync(raiz), realpathSync(dirname(resolve(saida)))))) throw new Error('A configuração gerada fica fora do repositório (tem IDs reais).');
  const base = lerJsonc(readFileSync(join(raiz, 'wrangler.banco.jsonc'), 'utf8'));
  const h = base.env.homologacao;
  const cfg = {
    ...base,
    main: join(raiz, base.main),
    account_id: prova.conta_esperada.toLowerCase(),
    env: {
      homologacao: {
        ...h,
        name: NOME_WORKER,
        workers_dev: Boolean(subdominio),
        ...(dominio ? { routes: [{ pattern: dominio, custom_domain: true }] } : {}),
        d1_databases: h.d1_databases.map((d) => ({ ...d, database_id: prova.id.toLowerCase(), migrations_dir: join(raiz, d.migrations_dir) })),
      },
    },
  };
  cfg.d1_databases = base.d1_databases.map((d) => ({ ...d, migrations_dir: join(raiz, d.migrations_dir) }));
  const url = subdominio ? `https://${NOME_WORKER}.${subdominio}.workers.dev` : `https://${dominio}`;
  const texto = `// Gerado por docs/banco/homologacao/p3_configuracao.mjs. Fora do Git (IDs reais).\n${JSON.stringify(cfg, null, 2)}\n`;
  return { cfg, texto, url };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  const valor = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  try {
    const pasta = valor('--prova');
    if (!pasta) throw new Error('Informe --prova <pasta com prova.json do criar_d1.mjs>.');
    const prova = JSON.parse(readFileSync(join(pasta, 'prova.json'), 'utf8'));
    const saida = valor('--saida');
    const r = gerar({ prova, subdominio: valor('--subdominio'), dominio: valor('--dominio'), saida });
    writeFileSync(resolve(saida), r.texto);
    console.log(JSON.stringify({
      configuracao: resolve(saida), WORKER_URL: r.url, banco: prova.nome,
      conferir: `wrangler deploy --env homologacao --config ${resolve(saida)} --dry-run --outdir <pasta temporária>`,
      publicar: `wrangler deploy --env homologacao --config ${resolve(saida)}  (responsável, D-040)`,
    }, null, 2));
  } catch (e) { console.error(e.message); process.exit(2); }
}
