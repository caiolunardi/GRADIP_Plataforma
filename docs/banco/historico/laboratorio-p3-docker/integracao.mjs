// Worker ORIGINAL empacotado em workerd + binding D1 + Chromium.
// Google/JWKS é fictício. O TLS é local. Nenhum resultado encerra H remoto.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomUUID, createHash, generateKeyPairSync, sign } from 'node:crypto';
import https from 'node:https';
import { AQUI, exigir } from './dependencias.mjs';

export async function integrar({ fonte, saida, navegador = true } = {}) {
  assert.ok(fonte && saida, 'Informe fonte e saida');
  mkdirSync(saida, { recursive: true });
  const passos = [];
  const temp = mkdtempSync(join(tmpdir(), 'gradip-p3-integracao-'));
  const abrirModulo = (p) => import(pathToFileURL(join(fonte, p)).href);
  const { dividirSql, semComentarios } = await abrirModulo('docs/banco/ensaios/p1-local/sql.mjs');
  const { gerar, instrucoes } = await abrirModulo('docs/banco/homologacao/p3_admissao_inicial.mjs');
  const { Miniflare, convertV4MiniflareOptions, Log, LogLevel } = exigir('miniflare');
  const { build } = exigir('esbuild');
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'gradip-lab-efemero', alg: 'RS256', use: 'sig' };
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  function token(extra = {}, outraChave) {
    const now = Math.floor(Date.now() / 1000);
    const p = `${b64({ alg: 'RS256', kid: jwk.kid, typ: 'JWT' })}.${b64({ iss: 'https://accounts.google.com', aud: 'cliente-lab.invalid', sub: 'admin-lab', email: 'gradip_lab_admin@gmail.com', email_verified: true, iat: now - 10, exp: now + 3600, ...extra })}`;
    return `${p}.${sign('RSA-SHA256', Buffer.from(p), outraChave || privateKey).toString('base64url')}`;
  }
  const nonce = randomUUID();
  const servidores = [];
  let mf, browser;
  let falhaFatal;
  const etapa = async (id, criterios, fn) => {
    const start = performance.now();
    try {
      const evidencias = await fn();
      passos.push({ id, criterios, resultado: 'PASS', tempo_ms: Math.round(performance.now() - start), evidencias: evidencias || {} });
      console.log(JSON.stringify({ integracao: id, resultado: 'PASS' }));
    } catch (e) {
      // A mensagem nunca inclui pedido/credencial; só o nome da asserção.
      passos.push({ id, criterios, resultado: 'FAIL', tempo_ms: Math.round(performance.now() - start), erro: e.code || e.name || 'ERRO' });
      console.error(`Integracao ${id}: ${e.name || 'erro'}; consulte a assercao em integracao.mjs.`);
      if (process.env.GRADIP_LAB_DEBUG === '1') console.error(e);
      // O stack só tem caminhos/linhas. Não gravar actual/expected de tokens.
      writeFileSync(join(saida, `${id}.falha.txt`), String(e.stack || e.name).split('\n').filter((l, i) => i === 0 ? false : /^\s+at /.test(l)).join('\n'));
      throw e;
    }
  };
  try {
    const cert = join(temp, 'cert.pem'), key = join(temp, 'key.pem');
    const ssl = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-keyout', key, '-out', cert, '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { encoding: 'utf8', stdio: 'ignore' });
    assert.equal(ssl.status, 0, 'Certificado efemero');
    const tls = { cert: readFileSync(cert), key: readFileSync(key) };
    async function servidor(handler) {
      const s = https.createServer(tls, handler); servidores.push(s);
      await new Promise((ok, no) => { s.once('error', no); s.listen(0, '127.0.0.1', ok); });
      return `https://127.0.0.1:${s.address().port}`;
    }
    const pagina = (_, r) => { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }); r.end('<!doctype html><html lang="pt-BR"><title>GRADIP laboratorio local</title><body>Teste de transporte da API; identidade ficticia.</body></html>'); };
    const equipe = await servidor(pagina), aluno = await servidor(pagina), intruso = await servidor(pagina);
    const bundle = await build({ entryPoints: [join(AQUI, 'worker-laboratorio.mjs')], bundle: true, write: false, format: 'esm', platform: 'browser', alias: { '@produto': resolve(fonte) }, logLevel: 'silent' });
    mf = new Miniflare(convertV4MiniflareOptions({ name: 'gradip-p3-lab', modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-11-13', d1Databases: ['BANCO'], bindings: {
      MODULOS_HABILITADOS: 'sis,ins,pes,ace,int,aud,doc,sol', IMPRESSAO_CHAVE: randomUUID(),
      GOOGLE_CLIENTES: 'cliente-lab.invalid', ADAPTADOR_AUDIENCIAS: 'adaptador-lab.invalid', DOMINIOS_PERMITIDOS: 'universidade.invalid', CONTAS_GMAIL: 'ADMITIDAS',
      ORIGENS: `${equipe}=EQUIPE,${aluno}=ALUNO`, LAB_JWKS: JSON.stringify({ keys: [jwk] }), LAB_NONCE: nonce,
      SESSAO_EQUIPE_MINUTOS: '480', SESSAO_ALUNO_MINUTOS: '720', SESSAO_ULTIMO_USO_MINUTOS: '5',
    }, outboundService: () => new Response('SAIDA_EXTERNA_PROIBIDA', { status: 503 }), log: new Log(LogLevel.ERROR) }));
    const db = await mf.getD1Database('BANCO');
    const um = (sql, ...v) => db.prepare(sql).bind(...v).first();
    const run = (sql, ...v) => db.prepare(sql).bind(...v).run();
    const contagens = async () => ({
      contas: (await um('SELECT count(*) AS n FROM ace_identidades')).n,
      sessoes: (await um('SELECT count(*) AS n FROM ace_sessoes')).n,
      eventos: (await um('SELECT count(*) AS n FROM aud_eventos')).n,
      recusas: (await um('SELECT count(*) AS n FROM ace_entradas_recusadas')).n,
    });
    const api = await servidor(async (req, res) => {
      try {
        const chunks = []; for await (const c of req) chunks.push(c);
        const h = { ...req.headers }; delete h.host; delete h['content-length']; delete h.connection;
        const r = await mf.dispatchFetch(`https://banco.lab.invalid${req.url}`, { method: req.method, headers: h, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) });
        res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
      } catch { res.writeHead(500); res.end('{"erro":"LAB_PROXY"}'); }
    });
    async function http(path, { method = 'POST', corpo = {}, cookie, origem = equipe, headers = {}, bruto, csrf = true } = {}) {
      const payload = bruto === undefined ? JSON.stringify(corpo) : bruto;
      const response = await new Promise((ok, no) => {
        const req = https.request(new URL(path, api), { method, rejectUnauthorized: false, headers: {
          ...(origem ? { origin: origem } : {}), ...(csrf ? { 'x-gradip-requisicao': '1' } : {}), 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers,
        } }, (r) => { const parts = []; r.on('data', (p) => parts.push(p)); r.on('end', () => ok({ status: r.statusCode, headers: r.headers, text: Buffer.concat(parts).toString() })); });
        req.on('error', no); req.end(['OPTIONS', 'DELETE'].includes(method) ? undefined : payload);
      });
      return { ...response, json: response.text ? JSON.parse(response.text) : null, cookie: response.headers['set-cookie']?.[0]?.split(';')[0] };
    }
    const op = (codigo, cookie, dados, execucao_id = randomUUID()) => http(`/api/operacoes/${codigo}`, { cookie, corpo: { dados, execucao_id } });
    const controle = (path, corpo) => http(`/__lab/${path}`, { corpo, headers: { 'x-lab-nonce': nonce } });
    const sucesso = (r) => assert.deepEqual([r.status, r.json?.resposta], [200, 'SUCESSO'], 'API deveria aprovar');
    let admin, seed, teste, admissaoId, testeCookie, perfilId;

    await etapa('W01-migrations', [], async () => {
      const files = readdirSync(join(fonte, 'migrations')).filter((n) => n.endsWith('.sql')).sort();
      assert.equal(files.length, 14);
      for (const f of files) {
        const stmts = dividirSql(readFileSync(join(fonte, 'migrations', f), 'utf8')).filter((s) => semComentarios(s).trim());
        await db.batch(stmts.map((s) => db.prepare(s)));
      }
      assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results, []);
      assert.equal((await um('SELECT count(*) AS n FROM sis_migracoes_registro')).n, 14);
      seed = gerar({ email: 'gradip_lab_admin@gmail.com', nome: 'Administrador Ficticio Docker', saida: join(temp, 'seed.sql'), raiz: fonte });
      await db.batch(instrucoes(seed.texto).map((s) => db.prepare(s)));
      return { migrations: 14, violacoes_fk: 0, integridade: 'FK_E_CATALOGO', carga: 'SINTETICA' };
    });
    await etapa('W02-assinatura', ['H-07'], async () => {
      const before = await contagens();
      const foreign = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
      const r = await http('/api/sessao', { corpo: { credencial: token({}, foreign) } });
      assert.deepEqual([r.status, r.json.erro], [401, 'ASSINATURA_INVALIDA']);
      assert.deepEqual(await contagens(), before);
      return { http: 401, registros_inalterados: true, rs256: 'VERIFICADOR_ORIGINAL_CHAVE_FICTICIA' };
    });
    await etapa('W03-token-aud-exp', ['H-05', 'H-06'], async () => {
      const before = await contagens();
      for (const [claims, erro] of [[{ aud: 'outro-cliente.invalid' }, 'CLIENTE_INCORRETO'], [{ exp: Math.floor(Date.now() / 1000) - 1000 }, 'TOKEN_EXPIRADO']]) {
        const r = await http('/api/sessao', { corpo: { credencial: token(claims) } });
        assert.deepEqual([r.status, r.json.erro], [401, erro]);
      }
      const after = await contagens(); assert.equal(after.contas, before.contas); assert.equal(after.sessoes, before.sessoes); assert.equal(after.recusas - before.recusas, 2);
      return { recusas_assinadas: 2, contas_novas: 0, sessoes_novas: 0, token_google_real: false };
    });
    await etapa('W04-origem-cabecalho-tipo', ['H-08'], async () => {
      for (const [opts, erro] of [[{ origem: intruso }, 'ORIGEM_NAO_PERMITIDA'], [{ csrf: false }, 'CABECALHO_AUSENTE'], [{ headers: { 'content-type': 'text/plain' } }, 'TIPO_DE_CONTEUDO']]) {
        const r = await http('/api/sessao', opts); assert.deepEqual([r.status, r.json.erro], [403, erro]);
      }
      assert.equal((await http('/api/sessao', { method: 'OPTIONS', origem: intruso })).status, 403);
      assert.equal((await http('/api/sessao', { method: 'OPTIONS' })).status, 204);
      return { guardas: 3, preflight_permitido: 204, preflight_negado: 403 };
    });
    await etapa('W05-gmail-sem-admissao', ['H-04a', 'H-04g'], async () => {
      const before = await contagens();
      const r = await http('/api/sessao', { corpo: { credencial: token({ sub: 'sem-admissao', email: 'gradip_lab_sem_admissao@gmail.com' }) } });
      assert.deepEqual([r.status, r.json.motivo], [403, 'CONTA_NAO_ADMITIDA']);
      const after = await contagens();
      assert.deepEqual(after, { ...before, recusas: before.recusas + 1 });
      return { http: 403, conta_sessao_evento_criados: false };
    });
    await etapa('W06-login-admin', ['H-04c'], async () => {
      const r = await http('/api/sessao', { corpo: { credencial: token() } }); sucesso(r); admin = r.cookie;
      assert.equal(r.json.vinculacao, 'MANUAL');
      const value = admin.split('=')[1];
      const row = await um('SELECT token_hash FROM ace_sessoes ORDER BY criada_em DESC LIMIT 1');
      assert.equal(row.token_hash, createHash('sha256').update(value).digest('hex'));
      assert.match(r.headers['set-cookie'][0], /HttpOnly; Secure; SameSite=Strict/);
      return { cookie_atributos: true, somente_hash_no_d1: true, identidade: 'SINTETICA' };
    });
    await etapa('W07-admissao-primeiro-login', ['H-04b', 'H-04c'], async () => {
      teste = randomUUID(); admissaoId = randomUUID();
      sucesso(await op('PES.PESSOA.SALVAR', admin, { id: teste, nome: 'Pessoa Ficticia Docker' }));
      sucesso(await op('ACE.ADMISSAO.CONCEDER', admin, { id: admissaoId, email: 'gradip_lab_teste@gmail.com', pessoa_id: teste }));
      assert.equal((await um('SELECT identidade_id FROM ace_admissoes WHERE id=?1', admissaoId)).identidade_id, null);
      const r = await http('/api/sessao', { corpo: { credencial: token({ sub: 'teste-lab', email: 'gradip_lab_teste@gmail.com' }) } }); sucesso(r); testeCookie = r.cookie;
      assert.equal(r.json.vinculacao, 'MANUAL');
      assert.ok((await um('SELECT identidade_id FROM ace_admissoes WHERE id=?1', admissaoId)).identidade_id);
      return { admissao_consumida: true, vinculacao: 'MANUAL' };
    });
    await etapa('W08-perfil-conceder-ler', ['H-04d', 'H-20'], async () => {
      const negado = await op('PES.PESSOA.ABRIR', testeCookie, { id: teste }); assert.equal(negado.json.motivo, 'PERFIL_SEM_OPERACAO');
      perfilId = randomUUID(); sucesso(await op('ACE.ATRIBUICAO.CONCEDER', admin, { id: perfilId, pessoa_id: teste, modulo: 'pes', perfil: 'LEITOR' }));
      sucesso(await op('PES.PESSOA.ABRIR', testeCookie, { id: teste }));
      const escrita = await op('PES.PESSOA.SALVAR', testeCookie, { id: teste, nome: 'Nao Deve Mudar', versao: 1 }); assert.equal(escrita.json.motivo, 'PERFIL_SEM_OPERACAO');
      return { mesma_sessao: true, le_com_perfil: true, escrita_recusada: true };
    });
    await etapa('W09-revogar-sessao', ['H-21'], async () => {
      sucesso(await op('ACE.ATRIBUICAO.REVOGAR', admin, { id: perfilId, versao: 1, motivo: 'Ensaio Docker' }));
      const r = await op('PES.PESSOA.ABRIR', testeCookie, { id: teste }); assert.equal(r.status, 403); assert.equal(r.json.motivo, 'PERFIL_SEM_OPERACAO');
      // A operação de perfil encontra primeiro a ausência da atribuição.
      // A operação da própria conta exercita a guarda da sessão encerrada.
      const sessao = await http('/api/sessao', { method: 'DELETE', cookie: testeCookie }); assert.equal(sessao.json.motivo, 'SESSAO_INVALIDA');
      assert.equal((await um("SELECT count(*) AS n FROM ace_sessoes s JOIN ace_identidades i ON i.id=s.identidade_id WHERE i.pessoa_id=?1 AND s.encerrada_em IS NULL", teste)).n, 0);
      return { revogacao: 'API_ORIGINAL', sessao_antiga_recusada: true };
    });
    await etapa('W10-c12-gmail', ['H-48', 'H-04e', 'H-04f'], async () => {
      const login = await http('/api/sessao', { corpo: { credencial: token({ sub: 'teste-lab', email: 'gradip_lab_teste@gmail.com' }) } }); sucesso(login); testeCookie = login.cookie;
      sucesso(await op('ACE.ATRIBUICAO.CONCEDER', admin, { id: randomUUID(), pessoa_id: teste, modulo: 'pes', perfil: 'ADMINISTRADOR' }));
      const execucao = randomUUID();
      const preparado = await controle('preparar', { cookie: testeCookie, codigo: 'PES.PESSOA.SALVAR', execucao_id: execucao, dados: { id: teste, nome: 'Nao Deve Mudar C12', versao: 1 } });
      assert.equal(preparado.json.preparado, true);
      const versao = (await um('SELECT versao FROM ace_admissoes WHERE id=?1', admissaoId)).versao;
      sucesso(await op('ACE.ADMISSAO.REVOGAR', admin, { id: admissaoId, versao, motivo: 'Ensaio C12 Docker' }));
      const r = await controle('executar', { id: preparado.json.id }); assert.deepEqual([r.json.resposta, r.json.motivo], ['NEGADO', 'CONTA_BLOQUEADA']);
      assert.equal((await um('SELECT nome FROM pes_pessoas WHERE id=?1', teste)).nome, 'Pessoa Ficticia Docker');
      assert.equal((await um('SELECT motivo_codigo FROM aud_eventos WHERE execucao_id=?1', execucao)).motivo_codigo, 'CONTA_BLOQUEADA');
      const deNovo = await http('/api/sessao', { corpo: { credencial: token({ sub: 'teste-lab', email: 'gradip_lab_teste@gmail.com' }) } }); assert.equal(deNovo.json.motivo, 'CONTA_BLOQUEADA');
      return { plano_original_preparado: true, revogacao_por_api: true, batch_recusado: true, negocio_preservado: true, novo_login_recusado: true };
    });
    await etapa('W11-workspace', ['H-01', 'H-02', 'H-03', 'H-04h'], async () => {
      const r = await http('/api/sessao', { corpo: { credencial: token({ sub: 'workspace-lab', email: 'pessoa@universidade.invalid', hd: 'universidade.invalid' }) } }); sucesso(r); assert.equal(r.json.vinculacao, 'PENDENTE');
      const erro = await http('/api/sessao', { corpo: { credencial: token({ sub: 'externo', email: 'pessoa@externa.invalid', hd: 'externa.invalid' }) } }); assert.equal(erro.json.erro, 'DOMINIO_NAO_PERMITIDO');
      sucesso(await http('/api/sessao', { method: 'DELETE', cookie: r.cookie }));
      return { entrada_workspace_sintetica: true, hd_real_conferido: false, dominio_externo_recusado: true };
    });
    await etapa('W12-ultimo-uso-expiracao', ['H-11', 'H-13'], async () => {
      const row = await um("SELECT s.id FROM ace_sessoes s JOIN ace_identidades i ON i.id=s.identidade_id WHERE i.sujeito='admin-lab' AND s.encerrada_em IS NULL");
      await run("UPDATE ace_sessoes SET ultimo_uso_em=strftime('%Y-%m-%dT%H:%M:%fZ','now','-6 minutes') WHERE id=?1", row.id);
      sucesso(await op('PES.PESSOA.ABRIR', admin, { id: seed.ids.pessoa }));
      const first = await um('SELECT ultimo_uso_em FROM ace_sessoes WHERE id=?1', row.id);
      sucesso(await op('PES.PESSOA.ABRIR', admin, { id: seed.ids.pessoa }));
      assert.deepEqual(await um('SELECT ultimo_uso_em FROM ace_sessoes WHERE id=?1', row.id), first);
      await run("UPDATE ace_sessoes SET criada_em=strftime('%Y-%m-%dT%H:%M:%fZ','now','-10 minutes'), expira_em=strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 second') WHERE id=?1", row.id);
      const expired = await op('PES.PESSOA.ABRIR', admin, { id: seed.ids.pessoa }); assert.equal(expired.json.motivo, 'SESSAO_INVALIDA');
      const cron = await controle('rotina', { cron: '*/5 * * * *' }); assert.ok(cron.json.some((x) => x.operacao === 'ACE.SESSOES.EXPIRAR' && x.resposta === 'SUCESSO'));
      assert.equal((await um('SELECT motivo_encerramento FROM ace_sessoes WHERE id=?1', row.id)).motivo_encerramento, 'EXPIRACAO');
      const login = await http('/api/sessao', { corpo: { credencial: token() } }); sucesso(login); admin = login.cookie;
      return { escritas_repetidas_evitadas: true, expiracao: 'FIXTURE_LOCAL', scheduled: 'CHAMADA_LOCAL_ORIGINAL', cron_hospedado: false };
    });
    await etapa('W13-navegacao-minima', ['H-38'], async () => {
      const r = await http('/api/navegacao', { cookie: admin, corpo: { eventos: [{ modulo: 'pes', codigo: 'PES.PESSOA.ABRIR', tipo: 'ABRIR', termo: 'TERMO_QUE_NAO_PODE_PERSISTIR', senha: 'FICTICIA_NAO_PERSISTIR' }] } });
      assert.equal(r.status, 202);
      assert.equal(r.json.aceitos, 1);
      const nav = JSON.stringify((await db.prepare('SELECT * FROM aud_navegacao').all()).results);
      assert.equal(nav.includes('TERMO_QUE_NAO_PODE_PERSISTIR'), false);
      assert.equal(nav.includes('FICTICIA_NAO_PERSISTIR'), false);
      const busca = await op('PES.PESSOA.BUSCAR', admin, { termo: 'Pessoa Ficticia Docker' }); sucesso(busca);
      const trilha = JSON.stringify((await db.prepare('SELECT detalhe_json FROM aud_eventos').all()).results);
      assert.equal(trilha.includes('Pessoa Ficticia Docker'), false); assert.equal(trilha.includes('FICTICIA_NAO_PERSISTIR'), false);
      return { termo_busca_omitido: true, senha_omitida: true, portal_real: false };
    });
    await etapa('W14-adaptador-guardas', ['H-30'], async () => {
      await run("UPDATE int_clientes SET conta_execucao='executor@universidade.invalid', ativo=1 WHERE codigo='ADAPTADOR_WORKSPACE'");
      const errado = await http('/api/adaptador/reservar', { origem: null, csrf: false, headers: { authorization: `Bearer ${token()}`, 'x-gradip-cliente': 'ADAPTADOR_WORKSPACE' }, corpo: { execucao_id: randomUUID() } }); assert.equal(errado.status, 401); assert.equal(errado.json.erro, 'CLIENTE_INCORRETO');
      // Com fila vazia a API original retorna sucesso sem exercitar a guarda
      // da conta executora. Não declarar essa variante como provada aqui.
      return { publico_errado: 'RECUSADO', conta_errada: 'COBERTA_NA_SUITE_ORIGINAL_COM_TAREFA', google_real: false };
    });
    await etapa('W15-rotinas-auditoria', ['H-35', 'H-40'], async () => {
      await run("INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PESSOA', ?2, 'Pasta Ficticia Docker', 'drive-ficticio-local-0001', 'NO_DRIVE', strftime('%Y-%m-%dT%H:%M:%fZ','now'))", randomUUID(), seed.ids.pessoa);
      const r = await controle('rotina', { cron: '15 9 * * *' });
      assert.ok(r.json.length > 0); assert.ok(r.json.every((x) => ['SUCESSO', 'CONFLITO'].includes(x.resposta)));
      const reconAntes = await um("SELECT count(*) AS n FROM int_tarefas WHERE tipo_codigo='DRIVE.CONFERENCIA.EXECUTAR'");
      assert.equal(reconAntes.n, 1);
      await controle('rotina', { cron: '15 9 * * *' });
      assert.deepEqual(await um("SELECT count(*) AS n FROM int_tarefas WHERE tipo_codigo='DRIVE.CONFERENCIA.EXECUTAR'"), reconAntes);
      assert.ok((await um('SELECT count(*) AS n FROM aud_selos')).n > 0);
      return { selos_gerados: true, reconciliacao_diaria_nao_duplicada: true, ancora_planilha_real: false, fixture_h43_remota: false };
    });
    if (navegador) await etapa('W16-chromium-cookie-cors-portais', ['H-01', 'H-08', 'H-09', 'H-10'], async () => {
      const { chromium } = exigir('playwright');
      browser = await chromium.launch({ headless: true, ...(process.env.GRADIP_CHROMIUM ? { executablePath: process.env.GRADIP_CHROMIUM } : {}), args: ['--disable-dev-shm-usage'] });
      const context = await browser.newContext({ ignoreHTTPSErrors: true });
      let bloqueadas = 0;
      await context.route('**/*', async (route) => { if (new URL(route.request().url()).hostname !== '127.0.0.1') { bloqueadas++; return route.abort(); } return route.continue(); });
      const page = await context.newPage(); await page.goto(equipe);
      const chamar = (p, path, method, body) => p.evaluate(async ({ api, path, method, body }) => {
        const r = await fetch(api + path, { method, credentials: 'include', headers: { 'content-type': 'application/json', 'x-gradip-requisicao': '1' }, ...(method !== 'DELETE' ? { body: JSON.stringify(body) } : {}) });
        return { status: r.status, json: await r.json(), cookie_js_visivel: document.cookie.includes('__Host-gradip_sessao') };
      }, { api, path, method, body });
      const login = await chamar(page, '/api/sessao', 'POST', { credencial: token() }); assert.equal(login.status, 200); assert.equal(login.cookie_js_visivel, false);
      const cookies = await context.cookies(api); const c = cookies.find((x) => x.name === '__Host-gradip_sessao');
      assert.ok(c); assert.equal(c.secure, true); assert.equal(c.httpOnly, true); assert.equal(c.sameSite, 'Strict'); assert.equal(c.path, '/');
      const other = await context.newPage(); await other.goto(aluno);
      const trocado = await chamar(other, '/api/navegacao', 'POST', { eventos: [] }); assert.deepEqual([trocado.status, trocado.json.erro], [403, 'PORTAL_DIVERGENTE']);
      const saida = await chamar(page, '/api/sessao', 'DELETE'); assert.equal(saida.status, 200);
      assert.equal((await context.cookies(api)).filter((x) => x.name === c.name).length, 0);
      const antigo = await op('PES.PESSOA.ABRIR', `${c.name}=${c.value}`, { id: seed.ids.pessoa }); assert.equal(antigo.json.motivo, 'SESSAO_INVALIDA');
      await other.goto(intruso); const cors = await other.evaluate(async (api) => { try { await fetch(api + '/api/sessao', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-gradip-requisicao': '1' }, body: '{}' }); return false; } catch { return true; } }, api); assert.equal(cors, true);
      assert.equal(bloqueadas, 0);
      const version = browser.version(); await context.close(); await browser.close(); browser = null;
      return { chromium: version, cookie_httpOnly_secure_strict: true, cookie_invisivel_js: true, portal_trocado: 403, cookie_antigo_recusado: true, cors_intruso_bloqueado: true, chamadas_externas: 0, pagina: 'HARNESS_DE_TRANSPORTE_NAO_FORMULARIO' };
    });
    await etapa('W17-integridade-final', [], async () => {
      assert.deepEqual((await db.prepare('PRAGMA foreign_key_check').all()).results, []);
      assert.equal((await um('SELECT count(*) AS n FROM sis_migracoes_registro')).n, 14);
      return { violacoes_fk: 0, migrations_registradas: 14 };
    });
  } catch (e) { falhaFatal = e; }
  finally {
    await browser?.close().catch(() => {});
    for (const s of servidores.reverse()) { s.closeAllConnections(); await new Promise((ok) => s.close(ok)); }
    await mf?.dispose().catch(() => {}); rmSync(temp, { recursive: true, force: true });
  }
  const resumo = { schema: 1, resultado: falhaFatal ? 'FAIL' : 'PASS', google: 'SIMULADO_JWKS_E_CLAIMS', transporte: 'TLS_LOCAL', worker: 'ORIGINAL_EM_WORKERD', d1: 'LOCAL_MINIFLARE', navegador_solicitado: navegador, etapas: passos, nao_executadas: Math.max(0, (navegador ? 17 : 16) - passos.length), encerra_homologacao_remota: false };
  writeFileSync(join(saida, 'integracao.json'), JSON.stringify(resumo, null, 2) + '\n');
  return resumo;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const args = process.argv.slice(2);
  const r = await integrar({ fonte: args[0], saida: args[1], navegador: !args.includes('--sem-navegador') });
  console.log(JSON.stringify({ integracao_p3: r.resultado, etapas: r.etapas.length, nao_executadas: r.nao_executadas }));
  process.exitCode = r.resultado === 'PASS' ? 0 : 1;
}
