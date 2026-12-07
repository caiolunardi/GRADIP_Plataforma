// Conferência do token de identidade do Google no Worker (D-013; ACE-R01 e
// ACE-R02; AUTENTICACAO_E_PERMISSOES.md, seção 2; INTEGRACOES_GOOGLE.md,
// seção 2). Sem biblioteca externa: RS256 pela WebCrypto do Worker, com as
// chaves públicas do Google (JWKS) em cache pelo max-age da resposta e
// renovadas quando chega um kid desconhecido (no máximo uma busca por minuto,
// para que tokens forjados não virem tráfego para o Google).
// Ordem das conferências: forma, assinatura, emissor, público (cliente
// OAuth), validade e e-mail verificado. O que sobra é o sujeito estável (sub),
// o e-mail verificado e o domínio hospedado (hd), quando a conta é de um
// Google Workspace. Quem pode entrar nos portais é outra decisão, a da
// política de entrada abaixo (mandato 12, D-048): a conferência do token não
// sabe de domínio nem de admissão. Os clientes, os domínios e a rota do Gmail
// vêm da configuração do ambiente (GOOGLE_CLIENTES, DOMINIOS_PERMITIDOS,
// CONTAS_GMAIL, ADAPTADOR_AUDIENCIAS); nenhum valor real fica no Git. O token
// nunca é gravado nem vai para o log.
export const URL_CHAVES = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISSORES = new Set(['accounts.google.com', 'https://accounts.google.com']);
const MARGEM_SEGUNDOS = 60;
const RENOVAR_NO_MAXIMO_A_CADA_MS = 60000;
// Depois de uma busca que falhou, a próxima só sai depois deste intervalo
// (SEG-004): sem isso, cada login de um Worker de cache frio vira uma busca
// ao Google enquanto ele estiver indisponível.
const ESPERA_DEPOIS_DA_FALHA_MS = 10000;

// Motivos de recusa. Os da segunda lista só aparecem com a assinatura do
// Google conferida, e por isso podem ser registrados (ace_entradas_recusadas).
export const RECUSAS_SEM_ASSINATURA = ['TOKEN_MALFORMADO', 'ALGORITMO_NAO_ACEITO', 'CHAVE_DESCONHECIDA', 'ASSINATURA_INVALIDA', 'CHAVES_INDISPONIVEIS'];
export const RECUSAS_ASSINADAS = ['EMISSOR_INCORRETO', 'CLIENTE_INCORRETO', 'TOKEN_EXPIRADO', 'EMAIL_NAO_VERIFICADO', 'DOMINIO_NAO_PERMITIDO'];
// DOMINIO_NAO_PERMITIDO vem da política de entrada (rotaDeEntrada), não da
// conferência do token; o motivo continua na lista porque é o que a tabela
// ace_entradas_recusadas (0041) aceita.

export const lista = (v) => new Set(String(v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
const deBase64Url = (s) => {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0)); } catch { return null; }
};
const json = (bytes) => { try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; } };
const maxAge = (cabecalho) => { const m = /max-age=(\d+)/.exec(cabecalho ?? ''); return m ? Number(m[1]) : 300; };

export function criarVerificador({ buscar = (u) => fetch(u), agora = () => Date.now() } = {}) {
  let chaves = new Map(); let validoAte = 0; let ultimaBusca = -Infinity;
  // SEG-004: uma busca por vez (os logins simultâneos esperam a mesma) e,
  // depois de uma falha, nenhuma outra antes de ESPERA_DEPOIS_DA_FALHA_MS.
  let emCurso = null; let falhouEm = -Infinity;
  async function buscarChaves() {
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
  function renovar() {
    if (emCurso) return emCurso;
    if (agora() - falhouEm < ESPERA_DEPOIS_DA_FALHA_MS) return Promise.reject(new Error('JWKS em espera'));
    emCurso = buscarChaves().catch((e) => { falhouEm = agora(); throw e; }).finally(() => { emCurso = null; });
    return emCurso;
  }
  async function chave(kid) {
    if (emCurso) await emCurso.catch(() => {});
    if (agora() >= validoAte || (!chaves.has(kid) && agora() - ultimaBusca >= RENOVAR_NO_MAXIMO_A_CADA_MS)) await renovar();
    return chaves.get(kid) ?? null;
  }

  // audiencias: clientes OAuth aceitos. O login dos portais aplica depois a
  // política de entrada (rotaDeEntrada); o adaptador não, porque a guarda
  // confere a conta de execução pelo e-mail registrado no cliente.
  async function verificar(token, { audiencias }) {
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
    // nbf (S-05): token que o Google marcou para valer depois não entra; a
    // margem é a mesma do exp e do iat. O motivo é o que a 0041 já aceita.
    if (!Number.isFinite(dados.exp) || s >= dados.exp + MARGEM_SEGUNDOS || (Number.isFinite(dados.iat) && dados.iat > s + MARGEM_SEGUNDOS) || (Number.isFinite(dados.nbf) && s < dados.nbf - MARGEM_SEGUNDOS)) return recusa('TOKEN_EXPIRADO');
    if (!(dados.email_verified === true || dados.email_verified === 'true') || typeof dados.email !== 'string' || typeof dados.sub !== 'string' || !dados.sub) return recusa('EMAIL_NAO_VERIFICADO');
    const email = dados.email.trim().toLowerCase();
    const hd = typeof dados.hd === 'string' ? dados.hd.toLowerCase() : null;
    return { ok: true, sujeito: dados.sub, email, dominio: hd };
  }
  return { verificar };
}

// ---- Política de entrada nos portais (mandato 12, D-048) ----
// Rotas padrão (a homologação P3 conserva estas duas):
//   WORKSPACE  conta com hd na lista DOMINIOS_PERMITIDOS e e-mail desse
//              domínio (a rota do P3, sem mudança);
//   GMAIL      conta pessoal @gmail.com, sem hd, com CONTAS_GMAIL=ADMITIDAS.
//              A rota só leva ao banco: lá a conta precisa de uma admissão
//              (ace_admissoes, 0046) ou já ter entrado por uma; sem isso, a
//              entrada é recusada (CONTA_NAO_ADMITIDA).
// Conta com hd fora da lista, conta sem hd de outro provedor de e-mail e
// Gmail com a rota desligada: DOMINIO_NAO_PERMITIDO. O e-mail é comparado
// como o Google o devolve, em minúsculas: pontos e sufixos "+" não são
// normalizados, e googlemail.com não é a rota.
// Base real, opt-in LOGIN_EMAIL_ALTERNATIVO=1: CADASTRO aceita Gmail ou conta Workspace
// com contato atual no banco. A guarda do batch confere novamente o cadastro;
// a identidade nasce AUTOMATICA, sem admissão ou confirmação de equipe.
export const DOMINIO_GMAIL = 'gmail.com';
const MODOS_GMAIL = new Set(['ADMITIDAS', 'RECUSADAS']);

// Lê a configuração. Valor desconhecido em CONTAS_GMAIL, ou gmail.com na lista
// dos domínios Workspace (o Gmail não tem hd, e a lista não é o caminho para
// ele), é configuração ambígua: o login falha fechado (CONFIGURACAO_INVALIDA).
// CONTAS_GMAIL ausente desliga a rota do Gmail.
export function politicaDeEntrada(env) {
  const dominios = lista(env.DOMINIOS_PERMITIDOS);
  const modo = String(env.CONTAS_GMAIL ?? 'RECUSADAS').trim().toUpperCase();
  if (!MODOS_GMAIL.has(modo) || dominios.has(DOMINIO_GMAIL)) return { ok: false, motivo: 'CONFIGURACAO_INVALIDA' };
  return { ok: true, dominios, gmail: modo === 'ADMITIDAS', cadastro:env.PORTAL_REAL==='1'&&env.LOGIN_EMAIL_ALTERNATIVO==='1' };
}

// A rota de uma identidade conferida por verificar(), ou a recusa.
export function rotaDeEntrada(v, politica) {
  if (v.dominio) {
    if (politica.dominios.has(v.dominio) && v.email.endsWith(`@${v.dominio}`)) {
      // No cadastro real o domínio institucional não abre conta pendente: a guarda exige pessoa vigente.
      if (politica.cadastro) return { ok: true, rota: 'CADASTRO' };
      return { ok: true, rota: 'WORKSPACE' };
    }
    if(politica.cadastro&&v.email.endsWith(`@${v.dominio}`))return {ok:true,rota:'CADASTRO'};
    return { ok: false, motivo: 'DOMINIO_NAO_PERMITIDO', dominio: v.dominio };
  }
  if (v.email.endsWith(`@${DOMINIO_GMAIL}`) && v.email.indexOf('@') === v.email.length - DOMINIO_GMAIL.length - 1) {
    if(politica.cadastro)return {ok:true,rota:'CADASTRO'};
    if(politica.gmail)return {ok:true,rota:'GMAIL'};
  }
  return { ok: false, motivo: 'DOMINIO_NAO_PERMITIDO', dominio: null };
}
