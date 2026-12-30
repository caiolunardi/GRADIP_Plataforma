// Configuração externa dos drivers (fora do Git). Nada real é versionado:
// o exemplo usa domínio .invalid, conta e UUID fictícios e "ficticio": true.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, isAbsolute } from 'node:path';
import { falhar } from './erros.mjs';
import { UUID } from './sql.mjs';

export const SHA_PRODUTO = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const CONTA = /^[0-9a-f]{32}$/;
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
const ORIGEM = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
const ID_GOOGLE = /^[A-Za-z0-9_-]{10,200}$/;
const LOTES = ['B1', 'B4', 'B5', 'LA'];

// Config imutável em profundidade: o alvo conferido não muda por mutação.
const congelar = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { for (const v of Object.values(o)) congelar(v); Object.freeze(o); } return o; };

// Exigências por lote (o que cada lote realmente usa). Nunca preencher com
// IDs inventados: campo ausente aqui é recusa explícita.
export function exigirConfigDoLote(c, lote) {
  if (!LOTES.includes(lote)) falhar('LOTE_DESCONHECIDO');
  if (lote === 'B1' || lote === 'LA') return true;
  const s = c.apps_script; exigir(s && typeof s.script_id === 'string', 'APPS_SCRIPT_AUSENTE_PARA_O_LOTE');
  const g = c.recursos_google; exigir(g && typeof g === 'object', 'RECURSOS_GOOGLE_AUSENTES_PARA_O_LOTE');
  if (lote === 'B4') {
    for (const k of ['pasta_raiz_teste_id', 'pasta_destino_teste_id', 'arquivo_mover_id', 'temporario_ref', 'modelo_g10_id', 'temporario_sha256', 'temporario_bytes', 'modelo_g10_campos']) exigir(g[k] !== undefined, 'RECURSOS_GOOGLE_AUSENTES_PARA_O_LOTE');
    exigir(c.caixas_permitidas.length >= 3, 'ALLOWLIST_CURTA_PARA_B4');
  }
  if (lote === 'B5') exigir(g.pasta_raiz_teste_id !== undefined, 'RECURSOS_GOOGLE_AUSENTES_PARA_O_LOTE');
  return true;
}

export function dentroDeGit(p) {
  for (let d = resolve(p); ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return true; if (dirname(d) === d) return false; }
}

export function carregarConfig(arquivo, { permitirDentroDeGit = false } = {}) {
  if (!arquivo) falhar('CONFIG_AUSENTE');
  const p = resolve(arquivo);
  if (!existsSync(p)) falhar('CONFIG_AUSENTE');
  const real = realpathSync(p);
  // Config tem IDs operacionais privados: nunca dentro de um checkout.
  if (!permitirDentroDeGit && dentroDeGit(dirname(real))) falhar('CONFIG_DENTRO_DE_REPOSITORIO_GIT');
  let c;
  try { c = JSON.parse(readFileSync(real, 'utf8')); } catch { falhar('CONFIG_JSON_INVALIDO'); }
  return validarConfig(c);
}

const exigir = (ok, motivo) => { if (!ok) falhar(motivo); };
const caminho = (v) => typeof v === 'string' && v.length > 0 && isAbsolute(v);

export function validarConfig(c) {
  exigir(c && typeof c === 'object' && c.schema === 1, 'CONFIG_SCHEMA_INVALIDO');
  exigir(typeof c.ficticio === 'boolean', 'CONFIG_SEM_MARCA_FICTICIO');
  exigir(c.produto?.revisao === SHA_PRODUTO, 'PRODUTO_DIVERGENTE_NA_CONFIG');
  exigir(caminho(c.produto?.checkout), 'CHECKOUT_DO_PRODUTO_AUSENTE');
  const a = c.alvo ?? {};
  exigir(CONTA.test(a.conta_cloudflare ?? ''), 'CONTA_CLOUDFLARE_INVALIDA');
  exigir(typeof a.d1_nome === 'string' && /^[a-z0-9-]{3,63}$/.test(a.d1_nome), 'NOME_D1_INVALIDO');
  // O nome do banco nunca basta: sem UUID conferível, recusa.
  exigir(UUID.test(a.d1_uuid ?? ''), 'D1_UUID_AUSENTE_NOME_NAO_BASTA');
  exigir(typeof a.perfil_wrangler === 'string' && /^[a-z0-9-]{3,63}$/.test(a.perfil_wrangler) && a.perfil_wrangler !== 'default', 'PERFIL_WRANGLER_INVALIDO');
  for (const k of ['worker_url', 'origem_equipe', 'origem_aluno']) exigir(ORIGEM.test(a[k] ?? ''), 'URL_DE_ALVO_INVALIDA');
  const pp = c.prova_privada ?? {};
  exigir(caminho(pp.prova_p2) && caminho(pp.preparo) && caminho(pp.allowlist), 'PROVA_PRIVADA_NAO_CONFIGURADA');
  exigir(caminho(c.ferramentas_wrangler), 'FERRAMENTAS_WRANGLER_AUSENTES');
  exigir(caminho(c.saidas), 'SAIDAS_AUSENTES');
  const it = c.identidade_teste ?? {};
  exigir(UUID.test(it.identidade_id ?? '') && UUID.test(it.pessoa_id ?? '') && EMAIL.test(it.email_login ?? ''), 'IDENTIDADE_DE_TESTE_INVALIDA');
  exigir(Array.isArray(c.caixas_permitidas) && c.caixas_permitidas.length >= 1 && c.caixas_permitidas.length <= 5
    && c.caixas_permitidas.every((e) => typeof e === 'string' && EMAIL.test(e)) && new Set(c.caixas_permitidas).size === c.caixas_permitidas.length, 'ALLOWLIST_INVALIDA');
  // Blocos Google e Apps Script: validados se presentes; a exigência por lote
  // fica em exigirConfigDoLote (B1 não usa Google e não é bloqueado por eles).
  if (c.recursos_google !== undefined) {
    const g = c.recursos_google ?? {};
    exigir(g && typeof g === 'object' && !Array.isArray(g), 'RECURSO_GOOGLE_INVALIDO');
    for (const k of ['pasta_raiz_teste_id', 'pasta_destino_teste_id', 'arquivo_mover_id', 'temporario_ref', 'modelo_g10_id']) if (g[k] !== undefined) exigir(ID_GOOGLE.test(g[k]), 'RECURSO_GOOGLE_INVALIDO');
    if (g.temporario_sha256 !== undefined || g.temporario_bytes !== undefined) exigir(/^[0-9a-f]{64}$/.test(g.temporario_sha256 ?? '') && Number.isInteger(g.temporario_bytes) && g.temporario_bytes > 0, 'RECURSO_GOOGLE_INVALIDO');
    // E-3 é opcional: dois arquivos de teste reais (um a mover, um à lixeira).
    if (g.e3 !== undefined) exigir(ID_GOOGLE.test(g.e3?.fora_id ?? '') && ID_GOOGLE.test(g.e3?.lixeira_id ?? '') && g.e3.fora_id !== g.e3.lixeira_id, 'RECURSO_GOOGLE_INVALIDO');
    // H-45: lista privada (fora do Git) com os IDs de arquivos REAIS de teste.
    if (g.h45_lista !== undefined) exigir(caminho(g.h45_lista), 'RECURSO_GOOGLE_INVALIDO');
    if (g.modelo_g10_campos !== undefined) exigir(Array.isArray(g.modelo_g10_campos) && g.modelo_g10_campos.length >= 2 && g.modelo_g10_campos.every((k) => /^[A-Za-z0-9_]{1,60}$/.test(k)), 'CAMPOS_DO_MODELO_INVALIDOS');
  }
  if (c.apps_script !== undefined) {
    const s = c.apps_script ?? {};
    exigir(typeof s.script_id === 'string' && ID_GOOGLE.test(s.script_id) && typeof s.projeto_confirmado_por_prova === 'boolean', 'APPS_SCRIPT_INVALIDO');
  }
  const l = c.limites ?? {};
  exigir(Number.isInteger(l.envios_max) && l.envios_max >= 1 && l.envios_max <= 10, 'LIMITE_DE_ENVIOS_INVALIDO');
  exigir([l.b1_sessao_minutos, l.b1_h13_minutos, l.intervalo_s, l.espera_max_min].every(Number.isInteger)
    && l.b1_sessao_minutos === 5 && l.b1_h13_minutos >= 15 && l.b1_h13_minutos <= 60 && l.intervalo_s >= 30 && l.intervalo_s <= 300 && l.espera_max_min >= 10 && l.espera_max_min <= 120, 'LIMITES_DE_TEMPO_INVALIDOS');
  exigir(Number.isInteger(l.b5_itens_no_drive) && l.b5_itens_no_drive > 100 && l.b5_itens_no_drive <= 250, 'LIMITE_B5_INVALIDO');
  exigir(Array.isArray(c.lotes_autorizados) && c.lotes_autorizados.every((x) => LOTES.includes(x)), 'LOTES_AUTORIZADOS_INVALIDOS');
  return congelar(structuredClone(c));
}
