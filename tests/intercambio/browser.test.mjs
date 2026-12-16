// Jornada local da matrícula dos intercambistas: UI, Worker e D1.
// Google fictício. As capturas ficam em GRADIP_MIX_REPORT_DIR.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer as httpsServer } from 'node:https';
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { cenarioP3, ENV_P3, claims } from '../banco/apoio/p3.mjs';
import { P, uuid, um, INICIO } from '../banco/apoio/cenario.mjs';

const tools = createRequire(join(process.env.GRADIP_UI_FERRAMENTAS ?? process.cwd(), 'package.json'));
const pw = createRequire(join(process.env.GRADIP_PLAYWRIGHT_FERRAMENTAS ?? process.cwd(), 'package.json'));
const { createServer } = await import(pathToFileURL(tools.resolve('vite')).href);
const { chromium } = pw('playwright');
const ALUNO = 'https://127.0.0.1:4278';
const EQUIPE = 'https://127.0.0.1:4280';
const API = 'https://127.0.0.1:4279';

test('MIX no Chromium: janela, envio, decisão e capturas', { timeout: 180000 }, async (t) => {
  const cert = mkdtempSync(join(tmpdir(), 'gradip-mix-https-'));
  t.after(() => rmSync(cert, { recursive: true, force: true }));
  const openssl = spawnSync('openssl', ['req', '-x509', '-nodes', '-newkey', 'rsa:2048', '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', join(cert, 'key.pem'), '-out', join(cert, 'cert.pem')], { encoding: 'utf8' });
  assert.equal(openssl.status, 0);
  const tls = { key: readFileSync(join(cert, 'key.pem')), cert: readFileSync(join(cert, 'cert.pem')) };
  const env = { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',mix', ORIGENS: ENV_P3.ORIGENS + ',' + ALUNO + '=ALUNO,' + EQUIPE + '=EQUIPE' };
  const c = await cenarioP3({ env });
  t.after(() => c.fechar());
  await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,'MIX_INC','20271','2027-02-01T00:00:00.000Z','2027-04-01T23:59:59.999Z',?2,?2)").bind(uuid(890001), INICIO).run();
  await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,'MIX_EXC','20271','2027-02-01T00:00:00.000Z','2027-04-01T23:59:59.999Z',?2,?2)").bind(uuid(890002), INICIO).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'mix','ADMINISTRADOR',?3,?3,?4)").bind(uuid(890003), P.EQUIPE, INICIO, P.GESTOR).run();
  const http = httpsServer(tls, async (req, res) => {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      const r = await c.api.fetch(new Request(API + req.url, { method: req.method, headers: req.headers, ...(body.length ? { body } : {}) }));
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
    } catch { res.writeHead(500, { 'content-type': 'application/json' }); res.end('{"erro":"FALHA_LOCAL"}'); }
  });
  await new Promise((resolve) => http.listen(4279, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => http.close(resolve)));
  process.env.VITE_BANCO_URL = API;
  process.env.VITE_GOOGLE_CLIENT_ID = 'cliente-ficticio-equipe.apps.googleusercontent.invalid';
  for (const [port, mode] of [[4278, 'aluno'], [4280, 'servidores']]) {
    const v = await createServer({ root: process.cwd(), mode, logLevel: 'error', server: { host: '127.0.0.1', port, strictPort: true, https: tls } });
    await v.listen();
    t.after(() => v.close());
  }
  const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox'] });
  t.after(() => browser.close());
  async function pagina(sub, email, url) {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
    t.after(() => context.close());
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await page.route('**/*', (route) => { const u = new URL(route.request().url()); return ['127.0.0.1', 'localhost'].includes(u.hostname) ? route.continue() : route.abort(); });
    const credential = await c.g.token(claims(c.relogioW.agora, { sub, email }));
    await page.addInitScript(({ credential }) => {
      let callback;
      globalThis.__fixtureGoogleCredential = credential;
      globalThis.google = { accounts: { id: { initialize: (config) => { callback = config.callback; }, renderButton: (el, opts) => { const b = document.createElement('button'); b.textContent = 'Entrar com Google fictício'; b.onclick = () => callback({ credential: globalThis.__fixtureGoogleCredential, state: opts && opts.state }); el.append(b); }, disableAutoSelect() {} } } };
    }, { credential });
    await page.goto(url);
    await page.getByRole('button', { name: 'Entrar com Google fictício' }).click();
    return page;
  }
  const aluno = await pagina('sub-ficticio-1', 'um@exemplo.invalid', ALUNO + '/#/aluno/intercambio-form');
  await aluno.locator('[data-mix-form]').waitFor();
  assert.match(await aluno.locator('[data-mix-host]').innerText(), /Aberto para inclusão e exclusão de disciplinas/);
  assert.match(await aluno.locator('[data-mix-host]').innerText(), /Course enrollment/);
  assert.match(await aluno.locator('[data-mix-host]').innerText(), /Full name/);
  assert.match(await aluno.locator('[data-mix-host]').innerText(), /Submit/);
  const pasta = process.env.GRADIP_MIX_REPORT_DIR;
  if (pasta) { mkdirSync(pasta, { recursive: true }); await aluno.screenshot({ path: join(pasta, 'formulario-intercambista.png'), fullPage: true }); await aluno.locator('[value="EXCLUSAO"]').check(); await aluno.locator('[data-mix-form]').waitFor(); await aluno.screenshot({ path: join(pasta, 'formulario-exclusao-intercambista.png'), fullPage: true }); await aluno.locator('[value="INCLUSAO"]').check(); }
  await aluno.locator('[name="codigo"]').fill('PSA0001');
  await aluno.locator('[name="turma"]').fill('1');
  await aluno.getByRole('button', { name: 'Enviar / Submit' }).click();
  await aluno.locator('[data-mix-receipt]').waitFor();
  assert.match(await aluno.locator('[data-mix-receipt]').innerText(), /INT-20271-/);
  assert.match(await aluno.locator('[data-mix-receipt]').innerText(), /Under review/);
  const confirmacao = await um(c.db, "SELECT corpo_texto AS corpo, assunto FROM int_mensagens WHERE finalidade = 'MIX.CONFIRMACAO'");
  assert.match(confirmacao.assunto, /Course Inclusion Request/);
  if (pasta) await capturarEmail(browser, confirmacao.assunto, confirmacao.corpo, join(pasta, 'email-intercambista.png'));
  const equipe = await pagina('sub-ficticio-2', 'dois@exemplo.invalid', EQUIPE + '/#/servidor/gerenciador-intercambio');
  // Padrão compacto (16/12/2026): fila em cartões, ficha na janela sobreposta.
  const cartao = equipe.locator('[data-mix-resultados] .ger-cartao').first();
  await cartao.waitFor();
  assert.match(await equipe.locator('[data-mix-host]').innerText(), /PSA0001/);
  if (pasta) await equipe.screenshot({ path: join(pasta, 'gerenciador-intercambistas.png'), fullPage: true });
  await cartao.click();
  const ficha = equipe.locator('[data-mix-ficha] [role=dialog]');
  await ficha.waitFor();
  await ficha.locator('label.ger-decisao').filter({ hasText: 'Incluir / Add' }).first().click();
  assert.ok(await ficha.locator('[name="avisar_aluno"]').isChecked(), 'o aviso vem marcado');
  await ficha.getByRole('button', { name: 'Salvar / Save' }).click();
  await equipe.getByText('Decisão registrada e aviso colocado na fila').waitFor();
  await ficha.getByRole('button', { name: 'Fechar / Close' }).click();
  assert.equal(await equipe.locator('[data-mix-ficha] [role=dialog]').count(), 0);
  assert.equal((await um(c.db, "SELECT estado_codigo AS e FROM sol_solicitacoes WHERE tipo_codigo='MIX'")).e, 'CONCLUIDO');
  const resultado = await um(c.db, "SELECT corpo_texto AS corpo, assunto FROM int_mensagens WHERE finalidade = 'MIX.RESULTADO'");
  assert.match(resultado.assunto, /Update on Your Enrollment/);
  assert.match(resultado.corpo.split('------------------------------')[1], /Best regards/);
  if (pasta) await capturarEmail(browser, resultado.assunto, resultado.corpo, join(pasta, 'email-resultado-intercambista.png'));
});

async function capturarEmail(browser, assunto, corpo, caminho) {
  const page = await browser.newPage();
  const texto = `${assunto}\n\n${corpo}`.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  await page.setContent(`<!doctype html><meta charset="utf-8"><title>${assunto}</title><body style="font:16px/1.5 Georgia, serif; max-width:720px; margin:32px auto; white-space:pre-wrap; color:#172033">${texto}</body>`);
  await page.screenshot({ path: caminho, fullPage: true });
  await page.close();
}
