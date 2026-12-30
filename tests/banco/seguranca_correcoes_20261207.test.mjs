// Correções da auditoria de segurança de 02/12/2026 (docs/auditorias/
// seguranca-20261202/): cada teste prova o comportamento corrigido de um
// achado que os testes da auditoria reproduziam. Dados só fictícios
// (.invalid), D1 local, Google simulado. Nada de Cloudflare, Google real,
// D1 remoto ou portal publicado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { criarVerificador } from '../../worker/banco/google.mjs';
import { operacoes as operacoesDoc } from '../../worker/banco/modulos/doc.mjs';
import { DECLARACAO } from '../../worker/banco/modulos/trt.mjs';
import { CRON_FREQUENTE, CRON_DIARIO } from '../../worker/banco/rotinas.mjs';
import { CRONS } from '../../laboratorio/pessoas-reais/portais.mjs';
import realWorker, { criarDemonstracao, rotinasDoPortal, MARCA_REAL, CSP } from '../../laboratorio/trt-demo/worker.mjs';
import { cenarioP3, ENV_P3, entrar, pedir, adaptador, ligarAdaptador, googleFicticio, claims, ORIGEM_ALUNO, CLIENTE_OAUTH } from './apoio/p3.mjs';
import { uuid, um, AGORA, CHAVE_FICTICIA } from './apoio/cenario.mjs';
import { servicosGoogle, carregarAdaptador } from './apoio/google_apps.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '../..');
let serial = 970000;
const novo = () => uuid(++serial);
const fonte = (p) => readFileSync(join(RAIZ, p), 'utf8');

function nucleo() {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(fonte('adaptador/apps-script/Nucleo.js'), sandbox, { filename: 'Nucleo.js' });
  return sandbox.Nucleo;
}

// ---- S-05: nbf ----
test('S-05: token com nbf no futuro é recusado; nbf no passado continua valendo', async () => {
  const g = await googleFicticio();
  const v = criarVerificador({ buscar: g.buscar, agora: () => Date.parse(AGORA) });
  const s = Date.parse(AGORA) / 1000;
  const futuro = await g.token(claims(AGORA, { nbf: s + 86400 }));
  assert.deepEqual([(await v.verificar(futuro, { audiencias: new Set([CLIENTE_OAUTH]) })).motivo], ['TOKEN_EXPIRADO']);
  const passado = await g.token(claims(AGORA, { nbf: s - 30 }));
  assert.equal((await v.verificar(passado, { audiencias: new Set([CLIENTE_OAUTH]) })).ok, true);
  // Dentro da margem de 60 s (relógios fora de sincronia) ainda vale.
  const margem = await g.token(claims(AGORA, { nbf: s + 30 }));
  assert.equal((await v.verificar(margem, { audiencias: new Set([CLIENTE_OAUTH]) })).ok, true);
});

// ---- SEG-004: chaves do Google ----
test('SEG-004: falha na busca das chaves não vira uma busca por login', async () => {
  const g = await googleFicticio();
  let chamadas = 0; let agora = Date.parse(AGORA);
  const v = criarVerificador({ agora: () => agora, buscar: async () => { chamadas++; throw Error('indisponibilidade fictícia'); } });
  const token = await g.token(claims(AGORA));
  for (let i = 0; i < 5; i++) assert.equal((await v.verificar(token, { audiencias: new Set([CLIENTE_OAUTH]) })).motivo, 'CHAVES_INDISPONIVEIS');
  assert.equal(chamadas, 1);
  agora += 11000;
  assert.equal((await v.verificar(token, { audiencias: new Set([CLIENTE_OAUTH]) })).motivo, 'CHAVES_INDISPONIVEIS');
  assert.equal(chamadas, 2, 'depois da espera, uma nova tentativa');
});

test('SEG-004: logins simultâneos com o cache frio fazem uma busca só', async () => {
  const g = await googleFicticio();
  let chamadas = 0, liberar;
  const porta = new Promise((r) => { liberar = r; });
  const v = criarVerificador({ agora: () => Date.parse(AGORA), buscar: async (url) => { chamadas++; await porta; return g.buscar(url); } });
  const token = await g.token(claims(AGORA));
  const execs = Array.from({ length: 5 }, () => v.verificar(token, { audiencias: new Set([CLIENTE_OAUTH]) }));
  await new Promise((r) => setImmediate(r)); liberar();
  assert.ok((await Promise.all(execs)).every((x) => x.ok));
  assert.equal(chamadas, 1);
});

// ---- Aluno no D1 local, como nos testes da auditoria ----
const envTrt = { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',trt,doc' };
async function aluno(t) {
  const c = await cenarioP3({ env: envTrt });
  t.after(() => c.fechar());
  await c.db.prepare("INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES ('TRT_SERVICO','Trancamento','CONTINUO','trt',1,'2027-01-01T00:00:00.000Z')").run();
  const login = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200, JSON.stringify(login.corpo));
  c.cookie = login.enviar;
  c.chamar = (codigo, dados, exec = novo(), cookie = c.cookie) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { corpo: { execucao_id: exec, dados }, cookie, origem: ORIGEM_ALUNO });
  return c;
}
const pedidoTrt = (extra = {}) => ({
  id: novo(), chave_envio: novo(), nome_informado: 'Pessoa Ficticia Um', numero_usp_informado: '1000001',
  ingresso_ano: 2024, email_contato: 'um@exemplo.invalid', confirmou: true, ciente_pendente: true,
  declaracao_versao: DECLARACAO, divergencia: false, ...extra,
});

// ---- S-02: erro do motor ----
test('S-02: a falha do banco volta com código estável, sem o texto do motor, e nada fica gravado', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  await c.db.exec("CREATE TRIGGER falha_trt BEFORE INSERT ON trt_pedidos BEGIN SELECT RAISE(ABORT, 'falha sintetica do ensaio'); END;");
  const erros = []; const original = console.error; console.error = (...a) => erros.push(a.join(' '));
  let r;
  try { r = await c.chamar('TRT.PEDIDO.ENVIAR', pedidoTrt()); } finally { console.error = original; }
  assert.equal(r.status, 400);
  assert.equal(r.corpo.resposta, 'FALHA');
  assert.equal(r.corpo.motivo, 'FALHA_NO_BANCO');
  assert.doesNotMatch(JSON.stringify(r.corpo), /falha sintetica|trt_pedidos|SQLITE|D1_ERROR/i);
  assert.equal((await um(c.db, 'SELECT count(*) n FROM sol_solicitacoes')).n, 0);
  // O texto do motor vai só para o log do Worker, com o código da operação e sem dado do pedido.
  assert.equal(erros.length, 1);
  assert.match(erros[0], /TRT\.PEDIDO\.ENVIAR/);
  assert.doesNotMatch(erros[0], /um@exemplo\.invalid|Pessoa Ficticia|1000001/);
});

// ---- S-12: ano de ingresso do cadastro (decisão do responsável, 07/12) ----
test('S-12: o ano de ingresso tem de ser o do vínculo; outro ano só com a divergência marcada', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const v = novo();
  const pessoa = (await um(c.db, "SELECT pessoa_id FROM ace_identidades WHERE email_login='um@exemplo.invalid'")).pessoa_id;
  await c.db.prepare("INSERT INTO pes_vinculos (id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES (?1,?2,'ALUNO','EQUIPE','2027-01-01T00:00:00.000Z')").bind(v, pessoa).run();
  await c.db.prepare('INSERT INTO pes_vinculos_aluno (vinculo_id,ingresso_ano,ingresso_semestre) VALUES (?1,2024,1)').bind(v).run();
  const outro = await c.chamar('TRT.PEDIDO.ENVIAR', pedidoTrt({ ingresso_ano: 2000 }));
  assert.equal(outro.corpo.motivo, 'CADASTRO_DIVERGENTE', JSON.stringify(outro.corpo));
  assert.equal((await um(c.db, 'SELECT count(*) n FROM trt_pedidos')).n, 0);
  const certo = await c.chamar('TRT.PEDIDO.ENVIAR', pedidoTrt({ ingresso_ano: 2024 }));
  assert.equal(certo.status, 200, JSON.stringify(certo.corpo));
  assert.equal((await um(c.db, 'SELECT ingresso_ano_informado AS a FROM trt_pedidos WHERE solicitacao_id=?1', certo.corpo.resultado.id)).a, 2024);
  const divergente = await c.chamar('TRT.PEDIDO.ENVIAR', pedidoTrt({ ingresso_ano: 2000, divergencia: true }));
  assert.equal(divergente.status, 200, JSON.stringify(divergente.corpo));
  assert.equal((await um(c.db, 'SELECT identificacao_estado AS e FROM sol_solicitacoes WHERE id=?1', divergente.corpo.resultado.id)).e, 'PENDENTE');
  // Habilitação e Exclusão usam a mesma conferência; os formulários travam o campo como nome e Nº USP.
  for (const m of ['hab', 'exc']) assert.match(fonte(`worker/banco/modulos/${m}.mjs`), /cadastroConferido\(\{ ingresso: true \}\)/);
  for (const f of ['trancamento-total', 'abertura-habilitacoes', 'exclusao-disciplinas']) assert.match(fonte(`src/modules/${f}.js`), /'ingresso_ano','Ano de ingresso',d\.ingresso_ano,\{max:4,readOnly:Boolean\(c\.ingresso_ano&&!d\.divergencia\)/);
});

// ---- S-13: sair de todos os lugares (decisão do responsável, 07/12) ----
test('S-13: "sair de todos os lugares" encerra as sessões da pessoa e não as de outra; "sair" encerra só a própria', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const segunda = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  const terceira = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  const equipe = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  assert.deepEqual([segunda.status, terceira.status, equipe.status], [200, 200, 200]);
  const abertas = async (email) => (await um(c.db, 'SELECT count(*) n FROM ace_sessoes s JOIN ace_identidades i ON i.id=s.identidade_id WHERE i.email_login=?1 AND s.encerrada_em IS NULL', email)).n;
  const n0 = await abertas('um@exemplo.invalid');
  assert.ok(n0 >= 3, String(n0));
  // Valor estranho na opção é recusado, sem encerrar nada.
  const estranho = await c.chamar('ACE.SESSAO.ENCERRAR', { sessao: (await um(c.db, "SELECT s.id FROM ace_sessoes s JOIN ace_identidades i ON i.id=s.identidade_id WHERE i.email_login='um@exemplo.invalid' LIMIT 1")).id, todas: 'sim' });
  assert.equal(estranho.corpo.motivo, 'CAMPO_INVALIDO');
  assert.equal(await abertas('um@exemplo.invalid'), n0);
  const sair = await pedir(c.api, 'DELETE', '/api/sessao', { cookie: terceira.enviar, origem: ORIGEM_ALUNO });
  assert.equal(sair.status, 200, JSON.stringify(sair.corpo));
  assert.equal(await abertas('um@exemplo.invalid'), n0 - 1);
  const todas = await pedir(c.api, 'DELETE', '/api/sessao?todas=1', { cookie: c.cookie, origem: ORIGEM_ALUNO });
  assert.equal(todas.status, 200, JSON.stringify(todas.corpo));
  assert.match(todas.cookie ?? '', /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  assert.equal(await abertas('um@exemplo.invalid'), 0);
  const depois = await c.chamar('TRT.FORMULARIO.CONSULTAR', {}, novo(), segunda.enviar);
  assert.deepEqual([depois.status, depois.corpo.motivo], [403, 'SESSAO_INVALIDA']);
  assert.ok(await abertas('dois@exemplo.invalid') >= 1);
  // A interface oferece as duas saídas no menu da conta.
  assert.match(fonte('src/ui/account.js'), /button\('Sair de todos os lugares','sair-todos'\)/);
  assert.match(fonte('src/modules/trancamento-total.js'), /todas\?'\/api\/sessao\?todas=1':'\/api\/sessao'/);
});

// ---- SEG-003: texto livre na trilha ----
test('SEG-003: execucao_id inválido e chave extra do cliente não vão para a trilha', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const marcador = 'TEXTO-LIVRE-FICTICIO-' + 'N4'.repeat(500);
  const r = await pedir(c.api, 'POST', '/api/operacoes/TRT.FORMULARIO.CONSULTAR', { cookie: c.cookie, origem: ORIGEM_ALUNO, corpo: { execucao_id: marcador, dados: {} } });
  assert.equal(r.corpo.motivo, 'UUID_INVALIDO');
  const extra = await c.chamar('TRT.PEDIDO.ENVIAR', { ...pedidoTrt(), [marcador]: 1 });
  assert.equal(extra.corpo.motivo, 'CAMPO_INVALIDO');
  const trilha = (await c.db.prepare('SELECT detalhe_json FROM aud_eventos').all()).results.map((x) => x.detalhe_json ?? '').join('\n');
  assert.ok(!trilha.includes('TEXTO-LIVRE-FICTICIO'), 'nada do texto enviado ficou na trilha');
  const e = await um(c.db, "SELECT detalhe_json FROM aud_eventos WHERE motivo_codigo='UUID_INVALIDO' ORDER BY seq DESC LIMIT 1");
  assert.deepEqual([JSON.parse(e.detalhe_json).execucao_pedida, JSON.parse(e.detalhe_json).campo, JSON.parse(e.detalhe_json).tipo], [null, 'execucao_id', 'string']);
  const x = await um(c.db, "SELECT detalhe_json FROM aud_eventos WHERE motivo_codigo='CAMPO_INVALIDO' ORDER BY seq DESC LIMIT 1");
  assert.equal(JSON.parse(x.detalhe_json).campo, 'CAMPO_NAO_PREVISTO');
});

// ---- S-14 e S-09: nome de arquivo e id do Drive ----
test('S-14: nome de arquivo com caminho ou caractere de controle é recusado; nome comum passa', () => {
  const emitir = operacoesDoc.find((o) => o.codigo === 'DOC.BILHETE.EMITIR');
  const base = { id: novo(), bilhete_id: novo(), tipo_codigo: 'RG', formato: 'PDF', tamanho_bytes: 5, sha256: 'ab'.repeat(32) };
  for (const nome of ['../segredo.pdf', 'pasta/arquivo.pdf', 'a\\b.pdf', 'nulo\u0000.pdf', 'quebra\n.pdf', '..', '.']) assert.deepEqual(emitir.validar({ ...base, nome_arquivo: nome }), { motivo: 'CAMPO_INVALIDO', campo: 'nome_arquivo' }, JSON.stringify(nome));
  for (const nome of ['RG frente.pdf', 'Comprovante (1).pdf', 'histórico_2026.pdf']) assert.equal(emitir.validar({ ...base, nome_arquivo: nome }), null, nome);
});

test('S-09: o id do arquivo no Drive tem a mesma forma que o da pasta', () => {
  const concluir = operacoesDoc.find((o) => o.codigo === 'DOC.BILHETE.CONCLUIR');
  const base = { documento_id: novo(), transferencia_id: novo(), sha256: 'ab'.repeat(32) };
  assert.deepEqual(concluir.validar({ ...base, drive_arquivo_id: "abc' or name contains '" }), { motivo: 'CAMPO_INVALIDO', campo: 'drive_arquivo_id' });
  assert.equal(concluir.validar({ ...base, drive_arquivo_id: 'arquivo-ficticio_0123456789' }), null);
  assert.equal(concluir.validar({ ...base, drive_arquivo_id: null }), null);
});

// ---- SEG-005 e SEG-002: adaptador ----
test('SEG-005: conta de execução errada não recebe SUCESSO nem com a fila vazia', { timeout: 180000 }, async (t) => {
  const c = await cenarioP3({ env: ENV_P3 }); t.after(() => c.fechar());
  await ligarAdaptador(c.db);
  const intruso = await adaptador(c, 'reservar', { execucao_id: novo() }, { email: 'intruso@exemplo.invalid' });
  assert.deepEqual([intruso.status, intruso.corpo.resposta, intruso.corpo.motivo], [403, 'NEGADO', 'CLIENTE_NAO_AUTORIZADO']);
  const certo = await adaptador(c, 'reservar', { execucao_id: novo() });
  assert.deepEqual([certo.status, certo.corpo], [200, { resposta: 'SUCESSO', tarefas: [] }]);
});

test('SEG-002: bilhete inexistente é recusado sem batch e sem evento na trilha', { timeout: 180000 }, async (t) => {
  const c = await cenarioP3({ env: ENV_P3 }); t.after(() => c.fechar());
  await ligarAdaptador(c.db);
  const antes = (await um(c.db, 'SELECT count(*) n FROM aud_eventos')).n;
  for (let i = 0; i < 8; i++) {
    const r = await adaptador(c, 'bilhetes/usar', { execucao_id: novo(), bilhete: 'a'.repeat(43) });
    assert.deepEqual([r.status, r.corpo.motivo], [409, 'BILHETE_INEXISTENTE']);
  }
  assert.equal((await um(c.db, 'SELECT count(*) n FROM aud_eventos')).n - antes, 0);
  const intruso = await adaptador(c, 'bilhetes/usar', { execucao_id: novo(), bilhete: 'a'.repeat(43) }, { email: 'intruso@exemplo.invalid' });
  assert.deepEqual([intruso.status, intruso.corpo.motivo], [403, 'CLIENTE_NAO_AUTORIZADO']);
});

// ---- S-01 (adaptador) e S-15: destinos do e-mail ----
function gmail(ambiente, permitidos = '') {
  const enviados = []; const props = new Map();
  return { enviados, g: { ambiente, propriedades: { ler: (k) => (k === 'DESTINOS_PERMITIDOS' ? permitidos : props.get(k) ?? null), gravar: (k, v) => props.set(k, v) }, gmail: { enviar: (m) => { enviados.push(m); return 'id-gmail-ficticio'; } } } };
}
const tarefa = (n, { para = ['aluno@exemplo.invalid'], cc = [], cco = [], responder } = {}) => ({
  id: uuid(990000 + n), tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR',
  mensagem: { id: uuid(991000 + n), assunto: 'Aviso fictício', corpo_texto: 'texto', ...(responder !== undefined ? { responder_para: responder } : {}),
    destinatarios: [...para.map((e) => ({ papel: 'PARA', endereco: e })), ...cc.map((e) => ({ papel: 'CC', endereco: e })), ...cco.map((e) => ({ papel: 'CCO', endereco: e }))] },
});

test('S-15: na homologação o Reply-To também precisa estar na lista de destinos', () => {
  const N = nucleo(); const x = gmail('homologacao', 'aluno@exemplo.invalid');
  const r = N.executar(x.g, tarefa(1, { responder: 'fora@exemplo.invalid' }));
  assert.deepEqual([r.resultado, r.erro.codigo, x.enviados.length], ['FALHA_DEFINITIVA', 'DESTINO_NAO_PERMITIDO', 0]);
  const y = gmail('homologacao', 'aluno@exemplo.invalid,graduacao@exemplo.invalid');
  assert.equal(N.executar(y.g, tarefa(2, { responder: 'graduacao@exemplo.invalid' })).resultado, 'SUCESSO');
});

test('S-01/S-15: em produção o adaptador limita destinatários e só aceita Reply-To da USP; aluno com Gmail recebe', () => {
  const N = nucleo();
  const ok = gmail('producao');
  assert.equal(N.executar(ok.g, tarefa(3, { para: ['aluno@exemplo.invalid'], cc: ['aluno@ficticio.usp.br'], responder: 'graduacao@ficticio.usp.br' })).resultado, 'SUCESSO');
  assert.equal(ok.enviados[0].responderPara, 'graduacao@ficticio.usp.br');
  const fora = gmail('producao');
  const r = N.executar(fora.g, tarefa(4, { responder: 'fora@exemplo.invalid' }));
  assert.deepEqual([r.resultado, r.erro.codigo, fora.enviados.length], ['FALHA_DEFINITIVA', 'RESPONDER_PARA_NAO_PERMITIDO', 0]);
  const muitos = gmail('producao');
  const m = N.executar(muitos.g, tarefa(5, { para: ['a@exemplo.invalid'], cc: ['b@exemplo.invalid', 'c@exemplo.invalid', 'd@exemplo.invalid'], cco: ['e@exemplo.invalid', 'f@exemplo.invalid'] }));
  assert.deepEqual([m.resultado, m.erro.codigo, muitos.enviados.length], ['FALHA_DEFINITIVA', 'DESTINATARIOS_DEMAIS', 0]);
  const virgula = gmail('producao');
  const v = N.executar(virgula.g, tarefa(6, { para: ['aluno@exemplo.invalid,outro@exemplo.invalid'] }));
  assert.deepEqual([v.resultado, v.erro.codigo, virgula.enviados.length], ['FALHA_DEFINITIVA', 'DESTINO_INVALIDO', 0]);
});

// ---- S-17: consulta do Drive ----
test('S-17: id com aspas nunca chega à consulta do Drive', () => {
  const s = servicosGoogle({ props: { AMBIENTE: 'producao' } });
  const { g, N } = carregarAdaptador(s);
  assert.throws(() => g.drive.acharPorPropriedade("pasta-ficticia' or name contains '", 'gradipTarefa', 'x', 'ARQUIVO'), /ID_DO_DRIVE_INVALIDO/);
  assert.throws(() => g.drive.acharPorPropriedade('pasta-ficticia', 'gradipTarefa', "x' or '1'='1", 'ARQUIVO'), /ID_DO_DRIVE_INVALIDO/);
  assert.throws(() => g.drive.pastasComTrecho("pasta-ficticia' or '", '123'), /ID_DO_DRIVE_INVALIDO/);
  assert.equal(g.drive.acharPorPropriedade('pasta-ficticia', 'gradipTarefa', uuid(1), 'ARQUIVO'), null);
  // A tarefa com id fora da forma falha de vez, sem repetir.
  const r = N.executar(g, { id: uuid(2), tipo_codigo: 'DRIVE.PASTA.CRIAR', payload: { pasta_superior_drive_id: "x' or '", nome: 'Pasta' } });
  assert.deepEqual([r.resultado, r.erro.codigo], ['FALHA_DEFINITIVA', 'ID_DO_DRIVE_INVALIDO']);
});

// ---- S-03, S-04 e SEG-006: cabeçalhos do portal ----
const ESPERADOS = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'strict-origin-when-cross-origin', 'cross-origin-opener-policy': 'same-origin-allow-popups' };
function conferirCabecalhos(r, onde) {
  assert.equal(r.headers.get('content-security-policy'), CSP, onde);
  for (const [k, v] of Object.entries(ESPERADOS)) assert.equal(r.headers.get(k), v, `${onde}: ${k}`);
}
test('S-03/S-04/SEG-006: documento, fallback da demonstração encerrada e API saem com CSP, anti-frame e nosniff', async () => {
  const assets = { fetch: async () => new Response('<!doctype html><title>Fictício</title>', { headers: { 'content-type': 'text/html' } }) };
  conferirCabecalhos(await realWorker.fetch(new Request('https://portal.exemplo.invalid/'), { PORTAL_REAL: '1', ASSETS: assets }), 'portal real');
  const encerrada = criarDemonstracao({ agora: () => '2026-12-03T00:00:00.000Z' });
  conferirCabecalhos(await encerrada.fetch(new Request('https://portal.exemplo.invalid/aluno'), { ASSETS: assets }), 'fallback');
  const api = await realWorker.fetch(new Request('https://portal.exemplo.invalid/api/sessao', { method: 'POST' }), { PORTAL_REAL: '1', ASSETS: assets });
  conferirCabecalhos(api, 'api');
  for (const d of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", 'https://accounts.google.com/gsi/client']) assert.ok(CSP.includes(d), d);
  assert.ok(!/script-src[^;]*'unsafe-inline'/.test(CSP) && !/script-src[^;]*'unsafe-eval'/.test(CSP), 'sem script inline nem eval');
});

test('S-03: os botões dos gerenciadores escapam o rótulo', () => {
  for (const f of ['src/ui/trt-gerenciador.js', 'src/ui/hab-gerenciador.js', 'src/ui/gerenciador-compacto.js', 'src/ui/decisao-disciplinas.js']) assert.match(fonte(f), /\$\{esc\(rotulo\)\}<\/button>/, f);
  // Exclusão e Trancamento parcial montam os botões só pelo módulo comum (revisão de UX de 16/12/2026).
  for (const f of ['src/ui/exc-gerenciador.js', 'src/ui/trp-gerenciador.js']) { assert.doesNotMatch(fonte(f), /<button/, f); assert.match(fonte(f), /criarGerenciadorPorDisciplina/, f); }
});

// ---- SEG-001: rotinas no portal publicado ----
test('SEG-001: o operador publica as rotinas só no Worker da equipe', () => {
  assert.equal(typeof realWorker.scheduled, 'function');
  assert.deepEqual(CRONS, { ALUNO: [], EQUIPE: [CRON_FREQUENTE, CRON_DIARIO] });
  for (const p of ['laboratorio/pessoas-reais/operacao.mjs', 'scripts/publicar.mjs']) {
    assert.match(fonte(p), /triggers:\{crons:CRONS\[p\]\}/, p);
  }
});

test('SEG-001: a rotina do portal sela a trilha e encerra sessão vencida, só na equipe com a base real confirmada', { timeout: 180000 }, async (t) => {
  const c = await cenarioP3({ env: ENV_P3 }); t.after(() => c.fechar());
  const login = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200);
  await c.db.exec("CREATE TABLE IF NOT EXISTS demo_congregacao (id INTEGER PRIMARY KEY, marca TEXT NOT NULL)");
  const env = { BANCO: c.db, PORTAL_REAL: '1', DEMO_PORTAL: 'EQUIPE', AMBIENTE: MARCA_REAL, IMPRESSAO_CHAVE: CHAVE_FICTICIA };
  assert.equal((await rotinasDoPortal(CRON_FREQUENTE, env, () => AGORA)).motivo, 'BANCO_DO_PILOTO_NAO_CONFIRMADO');
  await c.db.prepare('INSERT INTO demo_congregacao (id, marca) VALUES (1, ?1)').bind(MARCA_REAL).run();
  assert.equal((await rotinasDoPortal(CRON_FREQUENTE, { ...env, DEMO_PORTAL: 'ALUNO' }, () => AGORA)).motivo, 'PORTAL_SEM_ROTINAS');
  const selosAntes = (await um(c.db, 'SELECT count(*) n FROM aud_selos')).n;
  const f = await rotinasDoPortal(CRON_FREQUENTE, env, () => AGORA);
  assert.equal(f.rotina, 'FREQUENTE');
  assert.ok(f.resultados.some((r) => r.operacao === 'AUD.SELO.GERAR' && r.resposta === 'SUCESSO'), JSON.stringify(f));
  assert.ok((await um(c.db, 'SELECT count(*) n FROM aud_selos')).n > selosAntes);
  // Sessão vencida: o relógio do banco anda 13 h e a rotina a encerra.
  await c.mover('2027-03-02T01:00:00.000Z');
  const e = await rotinasDoPortal(CRON_FREQUENTE, env, () => '2027-03-02T01:00:00.000Z');
  assert.ok(e.resultados.some((r) => r.operacao === 'ACE.SESSOES.EXPIRAR' && r.resposta === 'SUCESSO'), JSON.stringify(e));
  const d = await rotinasDoPortal(CRON_DIARIO, env, () => '2027-03-02T01:00:00.000Z');
  assert.deepEqual(d.resultados.map((r) => r.operacao).filter((x) => x !== 'AUD.SELO.GERAR'), ['DOC.BILHETES.ENCERRAR', 'AUD.NAVEGACAO.EXPURGAR']);
  assert.ok(d.resultados.every((r) => r.resposta === 'SUCESSO'), JSON.stringify(d));
});
