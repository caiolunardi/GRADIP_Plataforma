// Sessão da página (pacote P3; ACE-R02 e ACE-R06; AUTENTICACAO_E_PERMISSOES.md,
// seção 2). O cookie leva um token aleatório de 32 bytes; o banco guarda só o
// SHA-256 dele (ace_sessoes.token_hash), e o token nunca vai para o log.
// Cookie __Host- (sem Domain, Path=/, Secure), HttpOnly e SameSite=Strict.
// Proteção contra requisição forjada: a origem precisa estar em ORIGENS (que
// também diz o portal), a requisição traz o cabeçalho X-Gradip-Requisicao e,
// com corpo, o tipo application/json (um formulário de outro site não
// consegue mandar nenhum dos dois sem a permissão de CORS, que o Worker não dá).
// Os prazos vêm do ambiente; os valores abaixo são os propostos ao responsável.

export const COOKIE = '__Host-gradip_sessao';
export const CABECALHO_CSRF = 'x-gradip-requisicao';
export const PRAZOS_PROPOSTOS = Object.freeze({ EQUIPE: 480, ALUNO: 720, ULTIMO_USO: 5 });
const LIMITES = { min: 5, max: 1440 };

const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export const novoToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
export const resumoDoToken = async (token) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

const minutos = (v, padrao) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= LIMITES.min && n <= LIMITES.max ? n : padrao;
};
// Prazo da sessão por portal e intervalo de gravação do último uso.
export function prazos(env = {}) {
  return {
    EQUIPE: minutos(env.SESSAO_EQUIPE_MINUTOS, PRAZOS_PROPOSTOS.EQUIPE),
    ALUNO: minutos(env.SESSAO_ALUNO_MINUTOS, PRAZOS_PROPOSTOS.ALUNO),
    ultimoUso: minutos(env.SESSAO_ULTIMO_USO_MINUTOS, PRAZOS_PROPOSTOS.ULTIMO_USO),
  };
}

export function cookieDaSessao(token, expiraEm, agora) {
  const segundos = Math.max(0, Math.floor((Date.parse(expiraEm) - Date.parse(agora)) / 1000));
  return `${COOKIE}=${token}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=Strict`;
}
export const cookieApagado = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

// O token do cookie, só se tiver a forma de um token emitido aqui.
export function tokenDoCookie(cabecalho) {
  for (const parte of String(cabecalho ?? '').split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === COOKIE) { const v = parte.slice(i + 1).trim(); return TOKEN.test(v) ? v : null; }
  }
  return null;
}

// ORIGENS: "https://origem-a=EQUIPE,https://origem-b=ALUNO" (configuração do
// ambiente; nenhum endereço real no Git).
export function origens(env = {}) {
  const m = new Map();
  for (const item of String(env.ORIGENS ?? '').split(',')) {
    const [o, portal] = item.split('=').map((s) => s?.trim());
    if (o && (portal === 'EQUIPE' || portal === 'ALUNO')) m.set(o.toLowerCase(), portal);
  }
  return m;
}
// Confere a origem e o cabeçalho; devolve o portal da origem.
export function conferirRequisicao(request, env) {
  const origem = (request.headers.get('origin') ?? '').toLowerCase();
  const portal = origens(env).get(origem);
  if (!portal) return { ok: false, motivo: 'ORIGEM_NAO_PERMITIDA' };
  if (request.headers.get(CABECALHO_CSRF) !== '1') return { ok: false, motivo: 'CABECALHO_AUSENTE' };
  if (request.method !== 'GET' && request.method !== 'DELETE' && !/^application\/json(;|$)/i.test(request.headers.get('content-type') ?? '')) return { ok: false, motivo: 'TIPO_DE_CONTEUDO' };
  return { ok: true, portal, origem };
}
