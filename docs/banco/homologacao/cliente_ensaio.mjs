// Cliente de ensaio da homologação (pacote P3, mandato 10, achado
// P3-NB-03): faz o login com um token de identidade do Google de teste e
// chama as operações da API como uma página faria (Origin do portal,
// X-Gradip-Requisicao, cookie da sessão), sem depender das telas do
// protótipo. Cada receita é uma lista de passos com o resultado esperado; o
// relatório guarda só status, resposta, motivo e o resultado esperado. O
// token e o cookie nunca são impressos nem gravados.
//
// O token de identidade de cada conta de teste vem da página
// docs/banco/homologacao/login_ensaio.html, aberta na origem de teste do
// portal (a que está em ORIGENS e nas origens do cliente G-3). Ele vale cerca
// de 1 h: o arquivo de credenciais fica fora do Git e é apagado no fim.
//
// Uso (responsável, D-040):
//   node docs/banco/homologacao/cliente_ensaio.mjs --base <WORKER_URL> --receita <receita.json>
//        --credenciais <arquivo fora do Git> --valores <arquivo fora do Git> [--relatorio <arquivo>]
// credenciais: {"equipe": {"origem": "https://<origem da equipe>", "token": "<token>"}, ...}
// valores:     {"PESSOA_ALUNO": "<uuid>", ...} — os {{NOME}} da receita;
//              {{uuid:rotulo}} vira um UUID novo, o mesmo em toda a receita.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export function criarCliente({ fetch = globalThis.fetch, base, origem, novoUuid = randomUUID }) {
  let cookie = null;
  const url = (c) => `${String(base).replace(/\/+$/, '')}${c}`;
  async function pedir(metodo, caminho, corpo) {
    const r = await fetch(new Request(url(caminho), {
      method: metodo,
      headers: { origin: origem, 'x-gradip-requisicao': '1', ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    }));
    const texto = await r.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch { json = null; }
    const definido = r.headers.get('set-cookie');
    if (definido) cookie = /max-age=0/i.test(definido) ? null : definido.split(';')[0];
    return { status: r.status, corpo: json };
  }
  return {
    entrar: (token) => pedir('POST', '/api/sessao', { credencial: token }),
    operacao: (codigo, dados, execucao_id = novoUuid()) => pedir('POST', `/api/operacoes/${codigo}`, { execucao_id, dados }),
    sair: () => pedir('DELETE', '/api/sessao'),
    temSessao: () => cookie !== null,
  };
}

// Troca {{NOME}} pelos valores e {{uuid:rotulo}} por um UUID estável na receita.
export function preencher(modelo, valores, uuids, novoUuid = randomUUID) {
  if (typeof modelo === 'string') {
    const so = /^\{\{([A-Za-z0-9_:+-]+)\}\}$/.exec(modelo);
    const trocar = (nome) => {
      if (nome.startsWith('uuid:')) { if (!uuids.has(nome)) uuids.set(nome, novoUuid()); return uuids.get(nome); }
      if (nome.startsWith('agora+')) return new Date(Date.now() + Number(nome.slice(6)) * 1000).toISOString();
      if (!(nome in valores)) throw new Error(`Valor ausente: ${nome}`);
      return valores[nome];
    };
    if (so) return trocar(so[1]);
    return modelo.replace(/\{\{([A-Za-z0-9_:+-]+)\}\}/g, (_, n) => String(trocar(n)));
  }
  if (Array.isArray(modelo)) return modelo.map((x) => preencher(x, valores, uuids, novoUuid));
  if (modelo && typeof modelo === 'object') return Object.fromEntries(Object.entries(modelo).map(([k, v]) => [k, preencher(v, valores, uuids, novoUuid)]));
  return modelo;
}

// Passos: {id, conta, acao: entrar|operacao|sair|esperar, codigo?, dados?, segundos?, esperado: {status?, resposta?, motivo?}}.
export async function executarReceita({ receita, clientes, credenciais = {}, valores = {}, novoUuid = randomUUID, esperar = (s) => new Promise((r) => setTimeout(r, s * 1000)) }) {
  const uuids = new Map();
  const relatorio = [];
  for (const p of receita.passos) {
    let r = { status: null, corpo: null };
    if (p.acao === 'esperar') { await esperar(p.segundos); relatorio.push({ id: p.id, acao: 'esperar', segundos: p.segundos, ok: true }); continue; }
    const cli = clientes[p.conta];
    if (!cli) throw new Error(`Conta sem cliente: ${p.conta}`);
    if (p.acao === 'entrar') {
      const token = credenciais[p.conta]?.token;
      if (!token) throw new Error(`Credencial ausente: ${p.conta}`);
      r = await cli.entrar(token);
    } else if (p.acao === 'operacao') r = await cli.operacao(p.codigo, preencher(p.dados ?? {}, valores, uuids, novoUuid));
    else if (p.acao === 'sair') r = await cli.sair();
    else throw new Error(`Ação desconhecida: ${p.acao}`);
    const obtido = { status: r.status, resposta: r.corpo?.resposta ?? null, motivo: r.corpo?.motivo ?? r.corpo?.erro ?? null };
    const e = p.esperado ?? {};
    const ok = Object.entries(e).every(([k, v]) => obtido[k] === v);
    relatorio.push({ id: p.id, conta: p.conta, acao: p.acao, codigo: p.codigo ?? null, esperado: e, obtido, ok });
  }
  return { receita: receita.nome, passos: relatorio, aprovados: relatorio.filter((x) => x.ok).length, total: relatorio.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  const valor = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const ler = (k, padrao) => (valor(k) ? JSON.parse(readFileSync(valor(k), 'utf8')) : padrao);
  try {
    const base = valor('--base');
    if (!base || !/^https:\/\//.test(base)) throw new Error('Informe --base https://<WORKER_URL>.');
    const receita = ler('--receita');
    const credenciais = ler('--credenciais', {});
    const contas = [...new Set(receita.passos.filter((p) => p.conta).map((p) => p.conta))];
    const clientes = Object.fromEntries(contas.map((c) => {
      const origem = credenciais[c]?.origem;
      if (!origem) throw new Error(`Origem ausente para a conta ${c}.`);
      return [c, criarCliente({ base, origem })];
    }));
    const r = await executarReceita({ receita, clientes, credenciais, valores: ler('--valores', {}) });
    const texto = JSON.stringify(r, null, 2);
    if (valor('--relatorio')) writeFileSync(valor('--relatorio'), `${texto}\n`);
    console.log(texto);
    process.exit(r.aprovados === r.total ? 0 : 1);
  } catch (e) { console.error(e.message); process.exit(2); }
}
