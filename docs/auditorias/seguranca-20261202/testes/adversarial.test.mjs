// Auditoria de segurança 02/12/2026. Testes adversariais locais.
// Dados só fictícios (domínio .invalid). Não chama Cloudflare, Google, D1 remoto nem CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { criarVerificador } from '../../../../worker/banco/google.mjs';
import { rotaDeEntrada, politicaDeEntrada } from '../../../../worker/banco/google.mjs';
import { criarDemonstracao } from '../../../../laboratorio/trt-demo/worker.mjs';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO, ORIGEM_EQUIPE, claims } from '../../../../tests/banco/apoio/p3.mjs';
import { uuid, P, S, um, sql } from '../../../../tests/banco/apoio/cenario.mjs';
import { DECLARACAO } from '../../../../worker/banco/modulos/trt.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const envTrt = { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',trt' };
let serial = 880000;
const novo = () => uuid(++serial);

function nucleo() {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(RAIZ, 'adaptador/apps-script/Nucleo.js'), 'utf8'), sandbox, { filename: 'Nucleo.js' });
  return sandbox.Nucleo;
}

function fachadaGmail(ambiente, permitidos = '') {
  const enviados = [];
  const props = new Map();
  return {
    enviados,
    g: {
      ambiente,
      propriedades: {
        ler: (k) => (k === 'DESTINOS_PERMITIDOS' ? permitidos : props.get(k) ?? null),
        gravar: (k, v) => props.set(k, v),
      },
      gmail: { enviar: (m) => { enviados.push(m); return 'id-gmail-ficticio'; } },
    },
  };
}

const mensagem = (cc = 'terceiro@exemplo.invalid') => ({
  id: '00000000-0000-4000-8000-0000000000aa',
  tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR',
  mensagem: {
    id: '00000000-0000-4000-8000-0000000000bb',
    assunto: 'Trancamento Total de Matrícula',
    corpo_texto: 'Olá, Pessoa.\n\nMotivo: texto fictício de indeferimento.',
    destinatarios: [
      { papel: 'PARA', endereco: 'aluno@exemplo.invalid' },
      { papel: 'CC', endereco: cc },
    ],
  },
});

test('adaptador: em produção o CC escolhido pelo aluno sai sem lista fechada', () => {
  const N = nucleo();
  const prod = fachadaGmail('producao', '');
  const r = N.executar(prod.g, mensagem('terceiro@exemplo.invalid'));
  assert.equal(r.resultado, 'SUCESSO');
  assert.equal(prod.enviados.length, 1);
  assert.equal([].concat(prod.enviados[0].cc).join(','), 'terceiro@exemplo.invalid');
  assert.equal([].concat(prod.enviados[0].para).join(','), 'aluno@exemplo.invalid');
  assert.match(String(prod.enviados[0].texto), /Motivo:/);
});

test('adaptador: fora de produção a lista fechada barra o mesmo CC', () => {
  const N = nucleo();
  const homo = fachadaGmail('homologacao', 'aluno@exemplo.invalid');
  const r = N.executar(homo.g, mensagem('terceiro@exemplo.invalid'));
  assert.equal(r.resultado, 'FALHA_DEFINITIVA');
  assert.equal(r.erro.codigo, 'DESTINO_NAO_PERMITIDO');
  assert.equal(homo.enviados.length, 0);
});

test('token: alg none e assinatura vazia são recusados antes de virar sessão', async () => {
  const v = criarVerificador({ buscar: async () => { throw new Error('nao deveria buscar'); } });
  const cab = Buffer.from(JSON.stringify({ alg: 'none', kid: 'x' })).toString('base64url');
  const corpo = Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'cliente', email: 'a@exemplo.invalid', email_verified: true, sub: 's' })).toString('base64url');
  const r = await v.verificar(`${cab}.${corpo}.`, { audiencias: new Set(['cliente']) });
  assert.equal(r.ok, false);
  assert.equal(r.motivo, 'ALGORITMO_NAO_ACEITO');
  assert.equal(r.assinada, undefined);
});

test('token: nbf no futuro é aceito se exp e iat passarem (lacuna)', async () => {
  const agora = Date.now();
  const { subtle } = crypto;
  const par = await subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = await subtle.exportKey('jwk', par.publicKey);
  const v = criarVerificador({
    buscar: async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k', alg: 'RS256' }] }), { headers: { 'cache-control': 'max-age=60' } }),
    agora: () => agora,
  });
  const s = Math.floor(agora / 1000);
  const cab = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'k' })).toString('base64url');
  const corpo = Buffer.from(JSON.stringify({
    iss: 'https://accounts.google.com', aud: 'cliente-ficticio', sub: 'sub-nbf',
    email: 'nbf@exemplo.invalid', email_verified: true, hd: 'exemplo.invalid',
    iat: s - 10, exp: s + 3600, nbf: s + 86400,
  })).toString('base64url');
  const ass = Buffer.from(await subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, new TextEncoder().encode(`${cab}.${corpo}`))).toString('base64url');
  const r = await v.verificar(`${cab}.${corpo}.${ass}`, { audiencias: new Set(['cliente-ficticio']) });
  assert.equal(r.ok, true, JSON.stringify(r));
});

test('rota: Workspace fora da lista só entra com o opt-in de cadastro; Yahoo não entra', () => {
  const fechada = politicaDeEntrada({ DOMINIOS_PERMITIDOS: 'usp.br', CONTAS_GMAIL: 'RECUSADAS' });
  const aberta = politicaDeEntrada({ DOMINIOS_PERMITIDOS: 'usp.br', CONTAS_GMAIL: 'RECUSADAS', PORTAL_REAL: '1', LOGIN_EMAIL_ALTERNATIVO: '1' });
  const fora = { email: 'pessoa@empresa.example', dominio: 'empresa.example' };
  assert.equal(rotaDeEntrada(fora, fechada).motivo, 'DOMINIO_NAO_PERMITIDO');
  assert.equal(rotaDeEntrada(fora, aberta).rota, 'CADASTRO');
  const yahoo = { email: 'pessoa@yahoo.com', dominio: null };
  assert.equal(rotaDeEntrada(yahoo, aberta).motivo, 'DOMINIO_NAO_PERMITIDO');
  const usp = { email: 'pessoa@usp.br', dominio: 'usp.br' };
  assert.equal(rotaDeEntrada(usp, aberta).rota, 'WORKSPACE');
});

test('portal: o HTML real não traz CSP nem frame-ancestors; o fallback pós-prazo nem copia os cabeçalhos que existem', async () => {
  const demo = criarDemonstracao({ agora: () => '2026-12-02T18:00:00.000Z' });
  const assets = { fetch: async () => new Response('<!doctype html><html></html>', { headers: { 'content-type': 'text/html' } }) };
  const real = await demo.fetch(new Request('https://aluno.exemplo.invalid/'), { PORTAL_REAL: '1', ASSETS: assets });
  assert.equal(real.headers.get('content-security-policy'), null);
  assert.equal(real.headers.get('x-frame-options'), null);
  assert.equal(real.headers.get('x-content-type-options'), null);
  assert.equal(real.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  const fallback = await demo.fetch(new Request('https://aluno.exemplo.invalid/'), { ASSETS: assets });
  assert.equal(fallback.headers.get('referrer-policy'), null);
  assert.equal(fallback.headers.get('content-security-policy'), null);
});

test('migration 0048: o índice único não falha no esquema entregue e a PK já impede o par duplicado', () => {
  const db = join(tmpdir(), 'gradip-audit-0048.sqlite');
  execFileSync('rm', ['-f', db]);
  const pessoa = `CREATE TABLE pes_pessoas (id TEXT PRIMARY KEY);
    INSERT INTO pes_pessoas VALUES ('p1'), ('p2');`;
  const tabela = `CREATE TABLE pes_emails (
      endereco TEXT NOT NULL PRIMARY KEY,
      pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id));`;
  const indice = `CREATE UNIQUE INDEX pes_emails_endereco_pessoa ON pes_emails (endereco, pessoa_id);`;
  execFileSync('sqlite3', [db, pessoa + tabela + `INSERT INTO pes_emails VALUES ('um@exemplo.invalid','p1');` + indice]);
  let dupPk = '';
  try { execFileSync('sqlite3', [db, `INSERT INTO pes_emails VALUES ('um@exemplo.invalid','p2');`]); }
  catch (e) { dupPk = String(e.stderr || e.message); }
  assert.match(dupPk, /UNIQUE/i);
  execFileSync('rm', ['-f', db]);
  const solta = `CREATE TABLE pes_pessoas (id TEXT PRIMARY KEY);
    INSERT INTO pes_pessoas VALUES ('p1');
    CREATE TABLE pes_emails (endereco TEXT NOT NULL, pessoa_id TEXT NOT NULL);
    INSERT INTO pes_emails VALUES ('um@exemplo.invalid','p1'), ('um@exemplo.invalid','p1');`;
  let falhaIndice = '';
  try { execFileSync('sqlite3', [db, solta + indice]); }
  catch (e) { falhaIndice = String(e.stderr || e.message); }
  assert.match(falhaIndice, /UNIQUE/i);
  execFileSync('rm', ['-f', db]);
});

function dados(extra = {}) {
  return {
    id: novo(), chave_envio: novo(), nome_informado: 'Pessoa Ficticia Um', numero_usp_informado: '1000001',
    ingresso_ano: 2026, email_contato: 'terceiro@exemplo.invalid', justificativa: 'TEXTO_RESTRITO_FICTICIO',
    confirmou: true, ciente_pendente: false, declaracao_versao: DECLARACAO, divergencia: false, ...extra,
  };
}

async function criar(t) {
  const c = await cenarioP3({ env: envTrt });
  t.after(() => c.fechar());
  await c.db.prepare("INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES ('TRT_SERVICO','Trancamento total','CONTINUO','trt',1,'2027-01-01T00:00:00.000Z')").run();
  const login = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200, JSON.stringify(login.corpo));
  c.cookie = login.enviar;
  c.chamar = (codigo, d = {}, exec = novo(), cookie = c.cookie, origem = ORIGEM_ALUNO) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { corpo: { execucao_id: exec, dados: d }, cookie, origem });
  return c;
}

test('API: cookie __Host-, CORS fechado, campo de outra pessoa e IDOR do pedido', { timeout: 180000 }, async (t) => {
  const c = await criar(t);
  const set = (await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: await c.g.token(claims(c.relogioW.agora, { sub: 'sub-cookie', email: 'cookie@exemplo.invalid' })) }, origem: ORIGEM_ALUNO })).cookie;
  assert.match(set, /^__Host-gradip_sessao=/);
  assert.match(set, /HttpOnly/i);
  assert.match(set, /Secure/i);
  assert.match(set, /SameSite=Strict/i);
  assert.equal(/Domain=/i.test(set), false);
  const evil = await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: 'x' }, origem: 'https://evil.example' });
  assert.equal(evil.status, 403);
  assert.equal(evil.cabecalhos.get('access-control-allow-origin'), null);
  const pre = await c.api.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } }));
  assert.equal(pre.status, 403);
  const d = dados();
  const r = await c.chamar('TRT.PEDIDO.ENVIAR', d);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const extra = await c.chamar('TRT.PEDIDO.ENVIAR', dados({ solicitante_pessoa_id: P.OUTRA, pessoa_id: P.OUTRA }));
  assert.equal(extra.corpo.motivo, 'CAMPO_INVALIDO');
  const outro = await entrar(c, { sub: 'sub-outro-idor', email: 'outro-idor@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  const idor = await c.chamar('TRT.FORMULARIO.CONSULTAR', { acompanhamento: true, pagina: 0, estado: '', pedido_id: d.id }, novo(), outro.enviar);
  assert.notEqual(idor.status, 200, JSON.stringify(idor.corpo));
  assert.equal(JSON.stringify(idor.corpo).includes('TEXTO_RESTRITO_FICTICIO'), false);
  const lista = await c.chamar('TRT.FORMULARIO.CONSULTAR', { acompanhamento: true, pagina: 0, estado: '' }, novo(), outro.enviar);
  assert.equal(lista.status, 200, JSON.stringify(lista.corpo));
  assert.equal(lista.corpo.resultado.pedidos.length, 0);
  const fila = await c.chamar('TRT.PEDIDO.ABRIR', { id: d.id }, novo(), outro.enviar);
  assert.equal(fila.status, 403);
});

test('API: indeferimento copia o motivo para o CC arbitrário; repetir a execução de outro não devolve o texto', { timeout: 180000 }, async (t) => {
  const c = await criar(t);
  const d = dados({ email_contato: 'terceiro@exemplo.invalid', ciente_pendente: true });
  const envio = await c.chamar('TRT.PEDIDO.ENVIAR', d);
  assert.equal(envio.status, 200, JSON.stringify(envio.corpo));
  const exec = novo();
  await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z',?3)").bind(novo(), P.EQUIPE, P.GESTOR).run();
  const indeferir = await c.servico.alterar('TRT.PEDIDO.INDEFERIR', { identidade: c.quem.equipe, execucao_id: exec, dados: { id: d.id, versao: 1, motivo: 'Motivo fictício de teste, sem dado real.' } });
  assert.equal(indeferir.resposta, 'SUCESSO', JSON.stringify(indeferir));
  const dest = await sql(c.db, 'SELECT endereco, papel FROM int_mensagem_destinatarios ORDER BY papel, endereco');
  assert.ok(dest.some((x) => x.papel === 'CC' && x.endereco === 'terceiro@exemplo.invalid'), JSON.stringify(dest));
  const corpos = await sql(c.db, "SELECT corpo_texto FROM int_mensagens WHERE finalidade='TRT.AVISO'");
  assert.ok(corpos.some((x) => x.corpo_texto.includes('Motivo fictício de teste')));
  const outro = await entrar(c, { sub: 'sub-replay', email: 'replay@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  const replay = await c.chamar('TRT.PEDIDO.INDEFERIR', { id: d.id, versao: 1, motivo: 'Motivo fictício de teste, sem dado real.' }, exec, outro.enviar, ORIGEM_EQUIPE);
  assert.notEqual(replay.corpo?.resposta, 'SUCESSO');
  assert.equal(JSON.stringify(replay.corpo).includes('Motivo fictício'), false);
});

test('API: falha de SQL volta o texto do motor ao cliente', { timeout: 180000 }, async (t) => {
  const c = await criar(t);
  await c.db.exec("CREATE TRIGGER falha_trt BEFORE INSERT ON trt_pedidos BEGIN SELECT RAISE(ABORT, 'falha sintetica do ensaio'); END;");
  const r = await c.chamar('TRT.PEDIDO.ENVIAR', dados());
  assert.notEqual(r.status, 200);
  assert.match(JSON.stringify(r.corpo), /falha sintetica do ensaio/);
  assert.equal((await um(c.db, 'SELECT count(*) n FROM sol_solicitacoes')).n, 0);
});

test('API: janela sazonal fechada recusa no servidor mesmo com confirmou=true', { timeout: 180000 }, async (t) => {
  const c = await criar(t);
  await c.db.prepare("UPDATE ins_servicos SET regime='SAZONAL' WHERE codigo='TRT_SERVICO'").run();
  const fechado = await c.chamar('TRT.PEDIDO.ENVIAR', dados());
  assert.equal(fechado.corpo.motivo, 'SERVICO_FECHADO');
  await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,'TRT_SERVICO','20271','2027-02-01T00:00:00.000Z','2027-02-02T00:00:00.000Z','2027-01-01T00:00:00.000Z','2027-01-01T00:00:00.000Z')").bind(novo()).run();
  const ainda = await c.chamar('TRT.PEDIDO.ENVIAR', dados());
  assert.equal(ainda.corpo.motivo, 'SERVICO_FECHADO');
});

test('esquema migrado: pes_emails continua com PK em endereco e o índice de 0048 existe', { timeout: 180000 }, async (t) => {
  const c = await criar(t);
  const tabelas = await sql(c.db, "SELECT sql FROM sqlite_master WHERE name IN ('pes_emails','pes_emails_endereco_pessoa') ORDER BY name");
  const texto = tabelas.map((x) => x.sql).join('\n');
  assert.match(texto, /PRIMARY KEY/i);
  assert.match(texto, /pes_emails_endereco_pessoa/);
  assert.match(texto, /endereco/i);
});
