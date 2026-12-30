// Controles locais do console_t49u.js: DOM, GSI e HTTP simulados. Nao e prova de navegador/Google.
import { readFileSync } from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const modelo = readFileSync(new URL('./console_t49u.js', import.meta.url), 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function montar(modo, { agoraS, origem = 'https://gradip-servidores-beta.gradip-usp.workers.dev', respostas }) {
  const els = {}; const logs = []; const chamadas = []; let cb = null; let agora = agoraS * 1000; const timers = [];
  const el = (tag) => ({ tag, style: {}, textContent: '', value: '', disabled: false, appendChild() {}, remove() {}, select() {}, setAttribute() {} });
  const document = { getElementById: (id) => els[id] ?? null, createElement: (t) => el(t), body: { appendChild: (e) => { els[e.id] = e; } }, head: { appendChild() {} } };
  const botoes = []; const origCreate = document.createElement; document.createElement = (t) => { const e = origCreate(t); if (t === 'button') botoes.push(e); if (t === 'textarea') botoes.push(e); return e; };
  const ctx = { console: { log: (s) => logs.push(String(s)) }, location: { origin: origem }, document, JSON, Number, Math, Buffer, atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [agora])); } static now() { return agora; } },
    setInterval: (f) => { timers.push(f); return timers.length; }, clearInterval() {}, AbortSignal: { timeout: () => null }, crypto: { randomUUID: () => '00000000-0000-4000-8000-00000000abcd' },
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async (url, init) => { chamadas.push({ url, method: init.method, body: init.body ?? null, cred: init.credentials }); const r = respostas.shift() ?? { status: 500, c: {} }; return { status: r.status, json: async () => r.c }; },
    window: {}, google: { accounts: { id: { initialize: (o) => { cb = o.callback; }, renderButton() {} } } } };
  ctx.window.google = ctx.google;
  const codigo = modelo.replace('__CLIENTE_JSON__', JSON.stringify('123-abc.apps.googleusercontent.com')).replace('__MODO_JSON__', JSON.stringify(modo));
  vm.runInNewContext(codigo, ctx);
  const btn = (texto) => botoes.find((b) => b.textContent === texto);
  return { logs, chamadas, cb: () => cb, btn, avancar: (s) => { agora += s * 1000; timers.forEach((f) => f()); }, textareas: () => botoes.filter((b) => b.tag === 'textarea') };
}
const tok = (iat) => `${b64({ alg: 'RS256' })}.${b64({ iat, exp: iat + 3600, email: 'segredo@usp.br', sub: '999' })}.assinatura-SEGREDO`;
let ok = 0; const caso = async (n, f) => { await f(); ok++; console.log('ok', n); };
await caso('origem divergente recusada', async () => { const m = montar('PESSOAL', { agoraS: 1000, origem: 'https://outro.example', respostas: [] }); assert.match(m.logs[0], /ABRA_O_PORTAL/); });
await caso('H-02/H-06 fluxo: guarda 1a credencial, bloqueia antes de exp+90, reapresenta depois', async () => {
  const m = montar('PESSOAL', { agoraS: 1000, respostas: [
    { status: 200, c: { resposta: 'SUCESSO', portal: 'EQUIPE', vinculacao: 'PENDENTE', vinculada: false, expira_em: '2026-11-27T22:00:00.000Z' } },
    { status: 403, c: { resposta: 'NEGADO', motivo: 'VINCULO_NAO_CONFIRMADO', resultado: { nome: 'Fulano', email: 'x@usp.br' } } },
    { status: 200, c: { resposta: 'SUCESSO' } },
    { status: 401, c: { erro: 'TOKEN_EXPIRADO' } } ] });
  await m.cb()({ credential: tok(1000) });
  const [opArea] = m.textareas(); opArea.value = '{"codigo":"PES.PESSOA.ABRIR","dados":{"id":"00000000-0000-4000-8000-000000000001"}}';
  await m.btn('Executar operacao').onclick();
  await m.btn('Sair (encerrar sessao)').onclick();
  m.avancar(3600 + 80); await m.btn('H-06: reapresentar credencial').onclick();
  assert.ok(m.logs.some((l) => l.includes('AINDA_NAO_LIBERADA')));
  m.avancar(15); assert.equal(m.btn('H-06: reapresentar credencial').disabled, false);
  await m.btn('H-06: reapresentar credencial').onclick();
  const h06 = JSON.parse(m.logs.filter((l) => l.includes('"etapa":"h06"')).pop());
  assert.equal(h06.http, 401); assert.equal(h06.motivo, 'TOKEN_EXPIRADO'); assert.ok(h06.atraso_apos_exp_s >= 90);
  assert.equal(m.chamadas[3].body, m.chamadas[0].body, 'mesma credencial reapresentada');
  assert.ok(m.chamadas.every((c) => c.cred === 'include'));
  const tudo = m.logs.join('\n'); for (const p of ['SEGREDO', 'segredo', 'usp.br', 'Fulano', 'assinatura']) assert.ok(!tudo.includes(p), p);
});
await caso('segunda credencial nao substitui a guardada e e descartada', async () => {
  const m = montar('PESSOAL', { agoraS: 1000, respostas: [{ status: 200, c: { resposta: 'SUCESSO', vinculacao: 'PENDENTE' } }, { status: 200, c: { resposta: 'SUCESSO', vinculacao: 'AUTOMATICA', vinculada: true } }, { status: 401, c: { erro: 'TOKEN_EXPIRADO' } }] });
  await m.cb()({ credential: tok(1000) }); m.avancar(600); await m.cb()({ credential: tok(1600) });
  assert.ok(m.logs.some((l) => l.includes('"credencial_guardada_para_h06":false')));
  m.avancar(3600); await m.btn('H-06: reapresentar credencial').onclick();
  assert.equal(m.chamadas[2].body, m.chamadas[0].body);
  await m.btn('H-06: reapresentar credencial').onclick(); assert.equal(m.chamadas.length, 3, 'reapresenta uma vez so');
});
await caso('ADMIN: sem botao H-06, operacao gera so codigos/ids', async () => {
  const m = montar('ADMIN', { agoraS: 1000, respostas: [{ status: 200, c: { resposta: 'SUCESSO', portal: 'EQUIPE', vinculacao: 'MANUAL', vinculada: true } }, { status: 200, c: { resposta: 'SUCESSO', resultado: { id: '00000000-0000-4000-8000-000000000002', versao: 1, nome: 'PESSOA FICTICIA' } } }] });
  assert.equal(m.btn('H-06: reapresentar credencial'), undefined);
  await m.cb()({ credential: tok(1000) });
  const [opArea] = m.textareas(); opArea.value = '{"codigo":"PES.PESSOA.SALVAR","dados":{"id":"00000000-0000-4000-8000-000000000002","nome":"PESSOA FICTICIA"}}';
  await m.btn('Executar operacao').onclick();
  const o = JSON.parse(m.logs.filter((l) => l.includes('"etapa":"operacao"')).pop()); assert.equal(o.resultado_id, '00000000-0000-4000-8000-000000000002'); assert.ok(!JSON.stringify(o).includes('FICTICIA'));
});
await caso('navegacao: corpo minimo e contagem', async () => {
  const m = montar('PESSOAL', { agoraS: 1000, respostas: [{ status: 202, c: { aceitos: 1, descartados: 0 } }] });
  await m.btn('Registrar 1 navegacao').onclick(); assert.match(m.chamadas[0].url, /\/api\/navegacao$/); assert.ok(m.logs.some((l) => l.includes('"aceitos":1')));
});
console.log(`teste_console_t49u: ${ok}/5 OK (simulado; nao e prova de navegador, Google ou homologacao)`);
