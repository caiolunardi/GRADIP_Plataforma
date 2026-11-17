// Conferência do token de identidade do Google no Worker (D-013; ACE-R01 e
// ACE-R02; AUTENTICACAO_E_PERMISSOES.md, seção 2; INTEGRACOES_GOOGLE.md,
// seção 2). Sem biblioteca externa: RS256 pela WebCrypto do Worker, com as
// chaves públicas do Google (JWKS) em cache pelo max-age da resposta e
// renovadas quando chega um kid desconhecido (no máximo uma busca por minuto,
// para que tokens forjados não virem tráfego para o Google).
// Ordem das conferências: forma, assinatura, emissor, público (cliente
// OAuth), validade, e-mail verificado e domínio hospedado. Os clientes e os
// domínios vêm da configuração do ambiente (GOOGLE_CLIENTES,
// DOMINIOS_PERMITIDOS, ADAPTADOR_AUDIENCIAS); nenhum valor real fica no Git.
// O token nunca é gravado nem vai para o log.
export const URL_CHAVES = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISSORES = new Set(['accounts.google.com', 'https://accounts.google.com']);
const MARGEM_SEGUNDOS = 60;
const RENOVAR_NO_MAXIMO_A_CADA_MS = 60000;

// Motivos de recusa. Os da segunda lista só aparecem com a assinatura do
// Google conferida, e por isso podem ser registrados (ace_entradas_recusadas).
export const RECUSAS_SEM_ASSINATURA = ['TOKEN_MALFORMADO', 'ALGORITMO_NAO_ACEITO', 'CHAVE_DESCONHECIDA', 'ASSINATURA_INVALIDA', 'CHAVES_INDISPONIVEIS'];
export const RECUSAS_ASSINADAS = ['EMISSOR_INCORRETO', 'CLIENTE_INCORRETO', 'TOKEN_EXPIRADO', 'EMAIL_NAO_VERIFICADO', 'DOMINIO_NAO_PERMITIDO'];

export const lista = (v) => new Set(String(v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
const deBase64Url = (s) => {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0)); } catch { return null; }
};
const json = (bytes) => { try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; } };
const maxAge = (cabecalho) => { const m = /max-age=(\d+)/.exec(cabecalho ?? ''); return m ? Number(m[1]) : 300; };

export function criarVerificador({ buscar = (u) => fetch(u), agora = () => Date.now() } = {}) {
  let chaves = new Map(); let validoAte = 0; let ultimaBusca = -Infinity;
  async function renovar() {
    ultimaBusca = agora();
    const r = await buscar(URL_CHAVES);
    if (!r.ok) throw new Error(`JWKS ${r.status}`);
    const corpo = await r.json();
    const novas = new Map();
    for (const k of corpo.keys ?? []) {
      if (k.kty !== 'RSA' || (k.alg && k.alg !== 'RS256') || typeof k.kid !== 'string') continue;
      novas.set(k.kid, await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
    }
    chaves = novas; validoAte = agora() + maxAge(r.headers.get('cache-control')) * 1000;
  }
  async function chave(kid) {
    if (agora() >= validoAte || (!chaves.has(kid) && agora() - ultimaBusca >= RENOVAR_NO_MAXIMO_A_CADA_MS)) await renovar();
    return chaves.get(kid) ?? null;
  }

  // audiencias: clientes OAuth aceitos; dominios: domínios hospedados (hd)
  // aceitos, ou null para não exigir domínio (conta de execução do adaptador,
  // que a guarda confere pelo e-mail registrado no cliente).
  async function verificar(token, { audiencias, dominios }) {
    const partes = typeof token === 'string' && token.length <= 4096 ? token.split('.') : [];
    if (partes.length !== 3) return { ok: false, motivo: 'TOKEN_MALFORMADO' };
    const [h, c, a] = partes.map(deBase64Url);
    const cab = h && json(h); const dados = c && json(c);
    if (!cab || !dados || !a || typeof dados !== 'object') return { ok: false, motivo: 'TOKEN_MALFORMADO' };
    if (cab.alg !== 'RS256' || typeof cab.kid !== 'string') return { ok: false, motivo: 'ALGORITMO_NAO_ACEITO' };
    let k;
    try { k = await chave(cab.kid); } catch { return { ok: false, motivo: 'CHAVES_INDISPONIVEIS' }; }
    if (!k) return { ok: false, motivo: 'CHAVE_DESCONHECIDA' };
    const assinada = new TextEncoder().encode(`${partes[0]}.${partes[1]}`);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, a, assinada))) return { ok: false, motivo: 'ASSINATURA_INVALIDA' };
    const recusa = (motivo, extra = {}) => ({ ok: false, motivo, assinada: true, ...extra });
    if (!EMISSORES.has(dados.iss)) return recusa('EMISSOR_INCORRETO');
    const aud = Array.isArray(dados.aud) ? dados.aud : [dados.aud];
    if (!aud.some((x) => typeof x === 'string' && audiencias.has(x.toLowerCase()))) return recusa('CLIENTE_INCORRETO');
    const s = agora() / 1000;
    if (!Number.isFinite(dados.exp) || s >= dados.exp + MARGEM_SEGUNDOS || (Number.isFinite(dados.iat) && dados.iat > s + MARGEM_SEGUNDOS)) return recusa('TOKEN_EXPIRADO');
    if (!(dados.email_verified === true || dados.email_verified === 'true') || typeof dados.email !== 'string' || typeof dados.sub !== 'string' || !dados.sub) return recusa('EMAIL_NAO_VERIFICADO');
    const email = dados.email.trim().toLowerCase();
    const hd = typeof dados.hd === 'string' ? dados.hd.toLowerCase() : null;
    if (dominios && !(hd && dominios.has(hd) && email.endsWith(`@${hd}`))) return recusa('DOMINIO_NAO_PERMITIDO', { dominio: hd });
    return { ok: true, sujeito: dados.sub, email, dominio: hd };
  }
  return { verificar };
}
