// Apoio dos testes do pacote P3: um "Google" fictício (par de chaves RSA
// gerado no teste, JWKS servido por uma função, tokens assinados aqui), a API
// do Worker sobre o D1 local do cenário e um relógio só, que move junto a
// hora do Worker, a do verificador e a do banco (teste_relogio). Nenhuma
// chamada sai da máquina; clientes, domínios e origens são fictícios
// (domínio reservado .invalid).
import { criarApi } from '../../../worker/banco/api.mjs';
import { criarVerificador, URL_CHAVES } from '../../../worker/banco/google.mjs';
import { cenario, ENV_TESTE, AGORA, uuid, relogio } from './cenario.mjs';
import * as tst from './modulo_tst.mjs';

export const CLIENTE_OAUTH = 'cliente-ficticio-equipe.apps.googleusercontent.invalid';
export const CLIENTE_OUTRO = 'cliente-de-outro-sistema.apps.googleusercontent.invalid';
export const PUBLICO_ADAPTADOR = 'adaptador-ficticio.apps.googleusercontent.invalid';
export const DOMINIO = 'exemplo.invalid';
export const ORIGEM_EQUIPE = 'https://equipe.exemplo.invalid';
export const ORIGEM_ALUNO = 'https://alunos.exemplo.invalid';
export const CONTA_EXECUCAO = 'execucao@exemplo.invalid';
export const ENV_P3 = Object.freeze({
  ...ENV_TESTE,
  GOOGLE_CLIENTES: CLIENTE_OAUTH, DOMINIOS_PERMITIDOS: DOMINIO, ADAPTADOR_AUDIENCIAS: PUBLICO_ADAPTADOR,
  ORIGENS: `${ORIGEM_EQUIPE}=EQUIPE,${ORIGEM_ALUNO}=ALUNO`,
  SESSAO_EQUIPE_MINUTOS: '480', SESSAO_ALUNO_MINUTOS: '720', SESSAO_ULTIMO_USO_MINUTOS: '5',
});
// Rota do Gmail aberta (mandato 12, D-048): o mesmo ambiente com CONTAS_GMAIL.
export const ENV_GMAIL = Object.freeze({ ...ENV_P3, CONTAS_GMAIL: 'ADMITIDAS' });

const b64 = (bytes) => Buffer.from(bytes).toString('base64url');
const b64json = (o) => b64(Buffer.from(JSON.stringify(o)));

// Um Google fictício: chaves, JWKS e tokens assinados.
export async function googleFicticio() {
  const gerar = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const chaves = { 'kid-ficticio-1': await gerar() };
  const intrusa = await gerar();
  let buscas = 0;
  const jwks = async () => ({ keys: await Promise.all(Object.entries(chaves).map(async ([kid, k]) => ({ ...(await crypto.subtle.exportKey('jwk', k.publicKey)), kid, alg: 'RS256', use: 'sig' }))) });
  const buscar = async (url) => {
    if (url !== URL_CHAVES) throw new Error(`URL inesperada: ${url}`);
    buscas++;
    return new Response(JSON.stringify(await jwks()), { status: 200, headers: { 'cache-control': 'public, max-age=3600' } });
  };
  async function token(claims = {}, { kid = 'kid-ficticio-1', alg = 'RS256', chave } = {}) {
    const cab = b64json({ alg, kid, typ: 'JWT' });
    const corpo = b64json(claims);
    const assinatura = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', (chave ?? chaves[kid] ?? intrusa).privateKey, new TextEncoder().encode(`${cab}.${corpo}`));
    return `${cab}.${corpo}.${b64(new Uint8Array(assinatura))}`;
  }
  return { chaves, intrusa, buscar, token, buscas: () => buscas, girar: async (kid) => { chaves[kid] = await gerar(); } };
}

// Claims de um login válido no instante `agora` (ISO).
export const claims = (agora, extra = {}) => {
  const s = Math.floor(Date.parse(agora) / 1000);
  return { iss: 'https://accounts.google.com', aud: CLIENTE_OAUTH, sub: 'sub-novo-1', email: 'novo@exemplo.invalid', email_verified: true, hd: DOMINIO, iat: s - 10, exp: s + 3600, ...extra };
};

// Cenário P3: o do P2 mais a API, o Google fictício e o relógio único.
export async function cenarioP3({ env = ENV_P3 } = {}) {
  const relogioW = { agora: AGORA };
  const c = await cenario({ env, agora: () => relogioW.agora });
  const g = await googleFicticio();
  const verificador = criarVerificador({ buscar: g.buscar, agora: () => Date.parse(relogioW.agora) });
  let n = 50000;
  const api = criarApi({ env: c.env, db: c.db, extras: [tst.tst, tst.tsx], verificador, agora: () => relogioW.agora, novoUuid: () => uuid(++n) });
  // Move as três horas juntas (Worker, verificador e banco).
  const mover = async (instante) => { relogioW.agora = instante; await relogio(c.db, instante); };
  // Só a hora do Worker (para separar a checagem prévia do batch: C12/C13).
  const moverWorker = (instante) => { relogioW.agora = instante; };
  return { ...c, api, g, mover, moverWorker, relogioW };
}

export async function pedir(api, metodo, caminho, { corpo, cookie, origem = ORIGEM_EQUIPE, cabecalhos = {}, semCsrf = false } = {}) {
  const h = { ...(origem ? { origin: origem } : {}), ...(semCsrf ? {} : { 'x-gradip-requisicao': '1' }), ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...cabecalhos };
  const r = await api.fetch(new Request(`https://banco.exemplo.invalid${caminho}`, { method: metodo, headers: h, body: corpo !== undefined ? JSON.stringify(corpo) : undefined }));
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cookie: r.headers.get('set-cookie'), cabecalhos: r.headers };
}
// O par nome=valor do Set-Cookie, para mandar de volta.
export const devolverCookie = (setCookie) => setCookie.split(';')[0];

export async function entrar(c, extra = {}, { origem = ORIGEM_EQUIPE } = {}) {
  const r = await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: await c.g.token(claims(c.relogioW.agora, extra)) }, origem });
  return { ...r, enviar: r.cookie ? devolverCookie(r.cookie) : null };
}

// Adaptador: token da conta de execução (sem hd) e o cliente no cabeçalho.
export async function adaptador(c, rota, corpo, { email = CONTA_EXECUCAO, aud = PUBLICO_ADAPTADOR, cliente = 'ADAPTADOR_WORKSPACE' } = {}) {
  const t = await c.g.token(claims(c.relogioW.agora, { aud, email, sub: 'sub-execucao', hd: undefined }));
  return pedir(c.api, 'POST', `/api/adaptador/${rota}`, { corpo, origem: null, semCsrf: true, cabecalhos: { authorization: `Bearer ${t}`, 'x-gradip-cliente': cliente } });
}
// Liga o cliente do adaptador com a conta de execução fictícia (o que a
// equipe faz por INT.CLIENTE.SALVAR em cada ambiente).
export const ligarAdaptador = (db, email = CONTA_EXECUCAO) => db.prepare("UPDATE int_clientes SET conta_execucao = ?1, ativo = 1 WHERE codigo = 'ADAPTADOR_WORKSPACE'").bind(email).run();
