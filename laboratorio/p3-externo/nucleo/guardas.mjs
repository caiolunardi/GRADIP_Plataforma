// Guardas obrigatórias do PLANO_EXTERNO.md antes de qualquer leitura ou
// escrita remota. Cada guarda devolve prova sem valores privados.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { falhar } from './erros.mjs';
import { dentroDeGit, SHA_PRODUTO } from './config.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const LAB = join(AQUI, '..', '..', 'p3-docker');
export const WRANGLER_VERSAO = '4.162.0';
const lerJson = (p, motivo) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { falhar(motivo); } };

// Produto original e as 601 fontes do manifesto do laboratório (mesma
// conferência do gate "fontes" do Docker).
export async function conferirProduto(checkout) {
  if (!existsSync(checkout)) falhar('CHECKOUT_DO_PRODUTO_AUSENTE');
  const { conferirFonte } = await import(pathToFileURL(join(LAB, 'contrato.mjs')).href);
  try { return conferirFonte(checkout, lerJson(join(LAB, 'fontes.json'), 'MANIFESTO_DE_FONTES_AUSENTE')); }
  catch (e) { if (e.motivo) throw e; falhar('PRODUTO_OU_FONTES_DIVERGENTES', String(e.message).slice(0, 120)); }
}

// Conta, nome e UUID do D1 contra a prova privada original (P2). O nome
// sozinho nunca basta (config já exige UUID; aqui ele precisa coincidir).
export function conferirProvaPrivada(config) {
  const { prova_p2, preparo, allowlist } = config.prova_privada;
  for (const p of [prova_p2, preparo]) {
    if (!existsSync(p)) falhar('PROVA_PRIVADA_AUSENTE_NESTE_COMPUTADOR');
    if (dentroDeGit(realpathSync(p))) falhar('PROVA_PRIVADA_DENTRO_DE_GIT');
  }
  const prova = lerJson(join(prova_p2, 'prova.json'), 'PROVA_P2_ILEGIVEL');
  if (typeof prova.conta_esperada !== 'string' || typeof prova.id !== 'string') falhar('PROVA_P2_FORA_DO_FORMATO');
  if (prova.conta_esperada !== config.alvo.conta_cloudflare) falhar('CONTA_DIVERGENTE_DA_PROVA');
  if (prova.id !== config.alvo.d1_uuid) falhar('UUID_D1_DIVERGENTE_DA_PROVA');
  for (const k of ['nome', 'banco', 'database_name']) if (k in prova && prova[k] !== config.alvo.d1_nome) falhar('NOME_D1_DIVERGENTE_DA_PROVA');
  if (!existsSync(allowlist) || dentroDeGit(realpathSync(allowlist))) falhar('ALLOWLIST_PRIVADA_AUSENTE');
  const lista = lerJson(allowlist, 'ALLOWLIST_PRIVADA_ILEGIVEL');
  if (!Array.isArray(lista) || !lista.every((e) => typeof e === 'string')) falhar('ALLOWLIST_PRIVADA_FORA_DO_FORMATO');
  const privada = new Set(lista.map((e) => e.toLowerCase()));
  if (!config.caixas_permitidas.every((e) => privada.has(e))) falhar('CAIXA_FORA_DA_ALLOWLIST_PRIVADA');
  return { conta: 'CONFERE', d1_uuid: 'CONFERE', allowlist: 'SUBCONJUNTO_DA_PRIVADA', caixas: config.caixas_permitidas.length };
}

export function conferirFerramentas(dir) {
  const p = join(dir, 'node_modules', 'wrangler', 'package.json');
  if (!existsSync(p) || lerJson(p, 'WRANGLER_ILEGIVEL').version !== WRANGLER_VERSAO) falhar('WRANGLER_4.162.0_NAO_LOCALIZADO');
  return { wrangler: WRANGLER_VERSAO, bin: join(dir, 'node_modules', 'wrangler', 'bin', 'wrangler.js') };
}

// Todo destino de mensagem (PARA, CC e CCO) dentro da allowlist da config.
export function conferirDestinos(destinos, config) {
  const ok = new Set(config.caixas_permitidas);
  const fora = destinos.filter((d) => !ok.has(String(d.endereco).toLowerCase()));
  if (fora.length) falhar('DESTINO_FORA_DA_ALLOWLIST', fora.length);
  return true;
}

// Catálogo 5/5, 14 migrations e FK zero com as funções originais do produto
// (docs/banco/ferramentas/migracoes.mjs), lidos pelo adaptador D1 dado.
export async function conferirCatalogo(d1, checkout) {
  const mod = await import(pathToFileURL(join(checkout, 'docs', 'banco', 'ferramentas', 'migracoes.mjs')).href);
  const r = await d1.consultar(mod.CONSULTA_RETRATO, 'catalogo');
  const fk = await d1.consultar(mod.CONSULTA_FK, 'fk');
  if (r.length !== 1 || typeof r[0].retrato !== 'string') falhar('CATALOGO_INVALIDO');
  const retrato = JSON.parse(r[0].retrato);
  const checks = mod.conferirRetrato(retrato, fk, join(checkout, 'migrations'));
  const migrations = (retrato.registro ?? []).length;
  if (checks.length !== 5 || checks.some((c) => !c.ok) || fk.length !== 0 || migrations !== 14) falhar('CATALOGO_OU_CHECKSUM_OU_FK_DIVERGENTE');
  return { catalogo: '5/5', migrations, violacoes_fk: 0 };
}

// Autorização de capacidade. Só esta função cria o objeto aceito pelo
// adaptador remoto; sem ele, o adaptador não roda wrangler.
const SELO = Symbol('autorizacao-p3-externo');
export const ehAutorizacao = (a, nivel) => !!a && a[SELO] === true && (nivel === 'LEITURA' || a.nivel === 'ESCRITA');

export async function autorizar({ config, lote, executar, nivel, conferirPreflight, d1Leitura }) {
  if (!executar) falhar('MODO_PLANO_SEM_EXECUTAR');
  if (config.ficticio) falhar('CONFIG_FICTICIA_NAO_EXECUTA');
  if (!config.lotes_autorizados.includes(lote)) falhar('LOTE_NAO_AUTORIZADO_NA_CONFIG');
  if ((lote === 'B4' || lote === 'B5') && !config.apps_script.projeto_confirmado_por_prova) falhar('PROJETO_APPS_SCRIPT_NAO_IDENTIFICADO');
  const provas = { produto: await conferirProduto(config.produto.checkout), prova: conferirProvaPrivada(config), ferramentas: conferirFerramentas(config.ferramentas_wrangler).wrangler };
  // Procedimento original admitido (docs/auditorias/banco-p3-20261123/conferir_preflight.mjs):
  // whoami/list/info do perfil e SELECT do preflight, contra a prova P2.
  if (typeof conferirPreflight !== 'function') falhar('CONFERENCIA_DE_PREFLIGHT_AUSENTE');
  const g = await conferirPreflight();
  if (g?.codigo !== 0 || g?.saida?.preflight_p3 !== 'JA_APLICADA') falhar('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
  provas.preflight = 'JA_APLICADA';
  if (nivel === 'ESCRITA') {
    if (!d1Leitura) falhar('CATALOGO_NAO_CONFERIDO');
    provas.catalogo = await conferirCatalogo(d1Leitura, config.produto.checkout);
  }
  return Object.freeze({ [SELO]: true, nivel, lote, revisao: SHA_PRODUTO, provas });
}
