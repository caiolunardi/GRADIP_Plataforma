// Apoio dos testes locais dos drivers. Tudo fictício e offline: D1 local do
// Miniflare (via apoio original do produto), Worker/API e rotinas originais,
// relógio virtual. Exige GRADIP_PRODUTO (cópia do produto 5c8376c) e
// WRANGLER_FERRAMENTAS (como os testes do produto).
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validarConfig } from '../nucleo/config.mjs';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PRODUTO = process.env.GRADIP_PRODUTO;
if (!PRODUTO) throw new Error('GRADIP_PRODUTO ausente');
export const doProduto = (rel) => import(pathToFileURL(join(PRODUTO, rel)).href);
export const exemplo = () => JSON.parse(readFileSync(join(RAIZ, 'config.exemplo.json'), 'utf8'));
export const tmp = (p = 'p3x-') => mkdtempSync(join(tmpdir(), p));

// Config fictícia válida para os testes (ficticio: true, nunca executa remoto).
export function configTeste(mudar = (c) => c) {
  const d = tmp('p3x-cfg-');
  const c = exemplo();
  c.produto.checkout = PRODUTO;
  c.ferramentas_wrangler = process.env.WRANGLER_FERRAMENTAS ?? '/opt/gradip-lab';
  c.saidas = join(d, 'saidas');
  c.prova_privada = { prova_p2: join(d, 'P2'), preparo: join(d, 'preparo'), allowlist: join(d, 'allowlist.json') };
  return validarConfig(mudar(c) ?? c);
}
// Prova privada fictícia coerente com a config (para os testes de recusa).
export function provaFicticia(config, { conta, id, nome, allowlist } = {}) {
  const pp = config.prova_privada;
  mkdirSync(pp.prova_p2, { recursive: true }); mkdirSync(pp.preparo, { recursive: true });
  writeFileSync(join(pp.prova_p2, 'prova.json'), JSON.stringify({ nome: nome ?? config.alvo.d1_nome, conta_esperada: conta ?? config.alvo.conta_cloudflare, id: id ?? config.alvo.d1_uuid }));
  writeFileSync(pp.allowlist, JSON.stringify(allowlist ?? config.caixas_permitidas));
}

// Cenário P3 do produto + identidade de teste sem perfis + relógio virtual
// que começa no "agora" do D1 e move Worker, verificador e banco juntos.
// `cronDe5` chama a rotina frequente ORIGINAL a cada fronteira de 5 min
// virtuais: simulação de agenda, não o cron real.
export async function cenarioLocal(config, { cronDe5 = true } = {}) {
  const { cenarioP3, pedir, ligarAdaptador } = await doProduto('tests/banco/apoio/p3.mjs');
  const rot = await doProduto('worker/banco/rotinas.mjs');
  const c = await cenarioP3();
  const it = config.identidade_teste;
  await c.db.batch([
    c.db.prepare("INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) VALUES (?1, 'Pessoa Ficticia Externa', 'pessoa ficticia externa', NULL, 'EQUIPE', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')").bind(it.pessoa_id),
    c.db.prepare("INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES (?1, 'GOOGLE', 'sub-ficticio-externo', ?2, ?3, 'MANUAL', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')").bind(it.identidade_id, it.email_login, it.pessoa_id),
  ]);
  const agoraD1 = (await c.db.prepare("SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') a").first()).a;
  let virtual = Date.parse(agoraD1);
  await c.mover(agoraD1);
  let fronteira = Math.floor(virtual / 300000);
  const crons = [];
  const amb = {
    http: (metodo, caminho, { cookie, corpo } = {}) => pedir(c.api, metodo, caminho, { cookie, corpo, origem: config.alvo.origem_equipe }),
    agora: async () => new Date(virtual).toISOString(),
    dormir: async (ms) => {
      virtual += ms; await c.mover(new Date(virtual).toISOString());
      const f = Math.floor(virtual / 300000);
      if (cronDe5 && f > fronteira) { fronteira = f; crons.push(await rot.rotinaFrequente(c.servico, c.db)); }
    },
  };
  return { c, amb, crons, rot, ligarAdaptador, pedir, avancar: amb.dormir };
}
