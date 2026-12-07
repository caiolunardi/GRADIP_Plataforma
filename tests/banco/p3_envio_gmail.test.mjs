// Mandato 13, achado P3-M12-B-01: envio direto compatível com contas Gmail.
// O Web App do adaptador sai de DOMAIN (só o domínio de quem implanta) para
// ANYONE_ANONYMOUS, executando como a conta de execução: a página de um
// usuário só com Gmail chega ao doPost sem sessão do Google, e a autorização
// é o bilhete, que o Worker confere. Estes testes provam, no local, com o
// núcleo e a fachada REAIS (Nucleo.js e Codigo.js no node:vm, Google
// simulado em apoio/google_apps.mjs) e a API real do Worker no D1 local:
//   1 a configuração e o roteiro não voltam a DOMAIN sem aviso, e o login
//     pessoal não ganha escopo de Drive ou Gmail;
//   2 um Gmail admitido emite o bilhete e o envio pela fachada real grava um
//     arquivo só na pasta institucional; a repetição só confirma;
//   3 as recusas baratas (envio desligado, tipo, tamanho, JSON, chaves,
//     bilhete, base64) saem do doPost real sem trava, sem Worker, sem token e
//     sem Drive; formato e tamanho decodificado, sem Worker;
//   4 o doPost real chama só a rota do bilhete, com o token da conta de
//     execução no cabeçalho, e não devolve token nem bilhete;
//   5 bilhete desconhecido, vencido, encerrado pela rotina e conteúdo
//     divergente (inclusive o de outro documento) são recusados pelo Worker
//     sem nenhum arquivo indevido no Drive.
// Nada disso prova o acesso, os redirecionamentos ou o CORS do Google: isso
// é o H-51 a H-56 do roteiro, com o navegador e a conta Gmail de teste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, claims, ORIGEM_ALUNO, ORIGEM_EQUIPE, ENV_GMAIL } from './apoio/p3.mjs';
import { criarCliente, executarReceita } from '../../docs/banco/homologacao/cliente_ensaio.mjs';
import { P, I, INICIO, AGORA, uuid, um } from './apoio/cenario.mjs';
import { RAIZ } from './apoio/d1_local.mjs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';
import * as rotinas from '../../worker/banco/rotinas.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const ler = (...p) => readFileSync(join(RAIZ, ...p), 'utf8');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const PDF = Buffer.from('%PDF-1.4\nconteudo ficticio do envio por Gmail');
const OUTRO = Buffer.from('%PDF-1.4\noutro conteudo ficticio pelo Gmail!!');
const GMAIL = 'gradip_ficticio_envio@gmail.com';
const GESTOR = { sub: 'sub-ficticio-3', email: 'tres@exemplo.invalid' };
const ESCOPOS_DO_ADAPTADOR = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/script.scriptapp',
];
// O corpo que a página manda: text/plain, só bilhete e conteúdo em base64.
const envio = (corpo, type = 'text/plain;charset=UTF-8') => ({ postData: { type, contents: typeof corpo === 'string' ? corpo : JSON.stringify(corpo), length: 0, name: 'postData' } });
const BILHETE_FORMA = 'A'.repeat(43);

async function preparar() {
  const c = await cenarioP3({ env: ENV_GMAIL });
  await ligarAdaptador(c.db);
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia', ENVIO_DIRETO: 'ABERTO' } });
  const ad = carregarAdaptador(s);
  let n = 13000;
  const novo = () => uuid(++n);
  // O gestor admite o Gmail de teste para uma pessoa (D-048); o Gmail entra
  // no portal do aluno sem hd, com vínculo MANUAL.
  const gestor = (await entrar(c, GESTOR)).enviar;
  const adm = await pedir(c.api, 'POST', '/api/operacoes/ACE.ADMISSAO.CONCEDER', { origem: ORIGEM_EQUIPE, cookie: gestor, corpo: { execucao_id: novo(), dados: { id: novo(), email: GMAIL, pessoa_id: P.OUTRA } } });
  assert.equal(adm.corpo.resposta, 'SUCESSO', JSON.stringify(adm.corpo));
  const login = await entrar(c, { sub: 'sub-gmail-envio', email: GMAIL, hd: undefined }, { origem: ORIGEM_ALUNO });
  assert.deepEqual([login.status, login.corpo.vinculacao], [200, 'MANUAL'], JSON.stringify(login.corpo));
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  async function emitir(bytes = PDF, cookie = login.enviar) {
    const id = novo();
    const r = await pedir(c.api, 'POST', '/api/operacoes/DOC.BILHETE.EMITIR', { origem: ORIGEM_ALUNO, cookie, corpo: { execucao_id: novo(), dados: { id, bilhete_id: novo(), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', formato: 'PDF', tamanho_bytes: bytes.length, sha256: sha(bytes) } } });
    return { r, bilhete: r.corpo.devolvido?.bilhete, doc: id };
  }
  // receberEnvio_ real com o Worker real (assíncrono no Node; no Apps Script,
  // o UrlFetchApp é síncrono e a trava cobre a chamada inteira).
  const receber = (e) => Promise.resolve().then(() => ad.R(e, chamar)).then(simples, () => ({ ok: false, erro: 'FALHA_TEMPORARIA' }));
  const arquivos = (doc) => [...s.arquivos.values()].filter((a) => a.appProperties?.gradipDocumento === doc);
  const recebidos = () => [...s.arquivos.values()].filter((a) => a.pai === 'pasta-recebidos-ficticia');
  const documento = (id) => um(c.db, 'SELECT estado, drive_arquivo_id, sha256, pessoa_id FROM doc_documentos WHERE id = ?1', id);
  return { c, s, ad, novo, emitir, receber, arquivos, recebidos, documento, login, passar: (ms) => c.mover(mais(c.relogioW.agora, ms)) };
}
const com = (fn) => async () => { const x = await preparar(); try { await fn(x); } finally { await x.c.fechar(); } };

test('M13 B-01 1: o manifesto publica o Web App para qualquer pessoa (ANYONE_ANONYMOUS), executando como a conta de execução, com os mesmos escopos; o roteiro não manda voltar a DOMAIN e o login pessoal não pede Drive nem Gmail', () => {
  const m = JSON.parse(ler('adaptador', 'apps-script', 'appsscript.json'));
  assert.deepEqual(m.webapp, { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' }, 'DOMAIN exclui o Gmail; ANYONE exige sessão do Google e cookie, que o fetch entre sites não leva');
  assert.deepEqual(m.oauthScopes, ESCOPOS_DO_ADAPTADOR, 'nenhum escopo novo no adaptador');
  const roteiro = ler('docs', 'banco', 'ensaios', 'P3_HOMOLOGACAO.md');
  assert.equal(/qualquer pessoa do domínio/i.test(roteiro), false, 'o roteiro não pode mandar implantar para o domínio');
  assert.match(roteiro, /"Quem tem acesso: Qualquer pessoa"/);
  assert.match(roteiro, /ENVIO_DIRETO/);
  const integracoes = ler('docs', 'banco', 'INTEGRACOES_GOOGLE.md');
  assert.match(integracoes, /ANYONE_ANONYMOUS/);
  // Entradas do Web App: só o doPost, que só chama o receberEnvio_.
  const fonte = ler('adaptador', 'apps-script', 'Codigo.js');
  assert.equal(/function\s+doGet\s*\(/.test(fonte), false, 'sem doGet');
  assert.match(fonte, /function doPost\(e\)/);assert.match(fonte, /receberEnvio_\(e, chamarWorker_\)/);assert.match(fonte, /documentos\/ler/);assert.match(fonte, /Object\.keys\(p\)\.length===1/);
  // O cliente pessoal do login só faz o "Fazer login com o Google" (escopos
  // básicos): nenhuma das páginas pede token de acesso nem escopo do Google.
  for (const pagina of ['login_ensaio.html', 'envio_ensaio.html']) {
    const html = ler('docs', 'banco', 'homologacao', pagina);
    assert.equal(/initTokenClient|initCodeClient|googleapis\.com\/auth|scope\s*:/.test(html), false, `${pagina} não pede escopo`);
  }
  registrar({ suite: 'envio_gmail', caso: 'M13-1 manifesto e roteiro', esperado: 'ANYONE_ANONYMOUS, USER_DEPLOYING, 8 escopos, sem doGet, roteiro sem "domínio"', obtido: `${m.webapp.access}, ${m.webapp.executeAs}, ${m.oauthScopes.length} escopos` });
});

test('M13 B-01 2: Gmail admitido emite o bilhete e o envio pela fachada real (receberEnvio_) grava um arquivo só na pasta institucional, NO_DRIVE; a repetição só confirma (ja_concluido) sem criar outro', com(async (x) => {
  const { r, bilhete, doc } = await x.emitir();
  assert.equal(r.corpo.resposta, 'SUCESSO', JSON.stringify(r.corpo));
  assert.equal((await x.documento(doc)).pessoa_id, P.OUTRA, 'o documento é da pessoa da admissão');
  const ok = await x.receber(envio({ bilhete, conteudo_base64: PDF.toString('base64') }));
  assert.deepEqual(ok, { ok: true, erro: null, documento_id: doc });
  const [f] = x.arquivos(doc);
  assert.deepEqual([x.arquivos(doc).length, f.pai, (await x.documento(doc)).estado, (await x.documento(doc)).drive_arquivo_id, (await x.documento(doc)).sha256], [1, 'pasta-recebidos-ficticia', 'NO_DRIVE', f.id, sha(PDF)]);
  assert.equal(JSON.stringify(ok).includes(f.id), false, 'o ID do Drive não volta à página');
  assert.equal(x.s.trava.tentativas, 1);
  const repetido = await x.receber(envio({ bilhete, conteudo_base64: PDF.toString('base64') }));
  assert.deepEqual(repetido, { ok: true, erro: null, documento_id: doc, ja_concluido: true });
  assert.equal(x.arquivos(doc).length, 1);
  assert.equal(x.s.conta.criados, 1);
  assert.deepEqual(x.ad.logs, [], 'nada vai ao log');
  registrar({ suite: 'envio_gmail', caso: 'M13-2 envio válido e repetição', esperado: 'ok com 1 arquivo NO_DRIVE; repetição ja_concluido sem criar', obtido: `${ok.ok}/${repetido.ja_concluido}, ${x.arquivos(doc).length} arquivo` });
}));

test('M13 B-01 3: recusas baratas pelo doPost real, antes da trava, do Worker, do token e do Drive; formato e tamanho decodificado recusados depois da trava, sem Worker', () => {
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia', WORKER_URL: 'https://worker.exemplo.invalid', CLIENTE: 'ADAPTADOR_WORKSPACE' } });
  const ad = carregarAdaptador(s);
  const post = (e) => { const out = ad.P(e); assert.equal(out.tipo, 'application/json'); return JSON.parse(out.texto); };
  const valido = { bilhete: BILHETE_FORMA, conteudo_base64: PDF.toString('base64') };
  // Envio desligado: a propriedade ENVIO_DIRETO ausente fecha tudo.
  assert.deepEqual(post(envio(valido)), { ok: false, erro: 'ENVIO_DESLIGADO' });
  s.props.set('ENVIO_DIRETO', 'aberto');
  assert.deepEqual(post(envio(valido)), { ok: false, erro: 'ENVIO_DESLIGADO' }, 'só ABERTO, exato');
  s.props.set('ENVIO_DIRETO', 'ABERTO');
  const grande = 'x'.repeat(ad.N.LIMITE_CORPO + 1);
  const casos = [
    ['sem corpo', {}, 'PEDIDO_INVALIDO'],
    ['corpo não texto', { postData: { type: 'text/plain', contents: null } }, 'PEDIDO_INVALIDO'],
    ['application/json (teria preflight)', envio(valido, 'application/json'), 'TIPO_DE_CONTEUDO'],
    ['formulário', envio(valido, 'application/x-www-form-urlencoded'), 'TIPO_DE_CONTEUDO'],
    ['multipart', envio(valido, 'multipart/form-data; boundary=x'), 'TIPO_DE_CONTEUDO'],
    ['text/plainx', envio(valido, 'text/plainx'), 'TIPO_DE_CONTEUDO'],
    ['corpo maior que o limite, antes de ler o JSON', envio(grande), 'ARQUIVO_GRANDE_DEMAIS'],
    ['JSON inválido', envio('{"bilhete":'), 'PEDIDO_INVALIDO'],
    ['lista', envio([valido]), 'PEDIDO_INVALIDO'],
    ['chave a mais', envio({ ...valido, tarefa: 'DRIVE.ARQUIVO.MOVER' }), 'PEDIDO_INVALIDO'],
    ['chave a menos', envio({ bilhete: BILHETE_FORMA }), 'PEDIDO_INVALIDO'],
    ['bilhete curto', envio({ ...valido, bilhete: 'A'.repeat(42) }), 'BILHETE_INVALIDO'],
    ['bilhete com outro alfabeto', envio({ ...valido, bilhete: `${'A'.repeat(42)}=` }), 'BILHETE_INVALIDO'],
    ['bilhete não texto', envio({ ...valido, bilhete: 7 }), 'BILHETE_INVALIDO'],
    ['conteúdo vazio', envio({ ...valido, conteudo_base64: '' }), 'ARQUIVO_VAZIO'],
    ['base64 com espaço', envio({ ...valido, conteudo_base64: 'JVBE Rg==' }), 'PEDIDO_INVALIDO'],
    ['base64 sem múltiplo de 4', envio({ ...valido, conteudo_base64: 'JVBERg=' }), 'PEDIDO_INVALIDO'],
    ['base64url', envio({ ...valido, conteudo_base64: 'JVBE-g__' }), 'PEDIDO_INVALIDO'],
  ];
  for (const [nome, e, erro] of casos) assert.deepEqual(post(e), { ok: false, erro }, nome);
  assert.deepEqual([s.trava.tentativas, s.web.chamadas.length, s.web.tokens, s.conta.criados, s.arquivos.size], [0, 0, 0, 0, 3], 'nenhuma trava, Worker, token ou arquivo');
  // Formato pelo conteúdo e tamanho decodificado: depois da trava, sem Worker.
  assert.deepEqual(post(envio({ ...valido, conteudo_base64: Buffer.from('<html>nao e pdf</html>').toString('base64') })), { ok: false, erro: 'FORMATO_NAO_ACEITO' });
  const acima = Buffer.alloc(10 * 1024 * 1024 + 3, 0x20); acima.write('%PDF-1.4');
  assert.ok(acima.toString('base64').length <= ad.N.LIMITE_CORPO - 60, 'cabe no corpo, mas passa de 10 MiB decodificado');
  assert.deepEqual(post(envio({ ...valido, conteudo_base64: acima.toString('base64') })), { ok: false, erro: 'ARQUIVO_GRANDE_DEMAIS' });
  assert.deepEqual([s.trava.tentativas, s.trava.presa, s.web.chamadas.length, s.web.tokens, s.conta.criados], [2, false, 0, 0, 0]);
  // Trava ocupada: ADAPTADOR_OCUPADO, sem Worker.
  s.trava.ocupada = true;
  assert.deepEqual(post(envio(valido)), { ok: false, erro: 'ADAPTADOR_OCUPADO' });
  assert.deepEqual([s.web.chamadas.length, ad.logs.length], [0, 0]);
  registrar({ suite: 'envio_gmail', caso: 'M13-3 recusas baratas', esperado: 'cada recusa com o seu código, sem trava, Worker, token nem Drive', obtido: `${casos.length + 2} recusas de conferência, 2 depois da trava, 0 chamadas ao Worker` });
});

test('M13 B-01 4: o doPost real só apresenta o bilhete ao Worker (bilhetes/usar), com o token da conta de execução e o cliente no cabeçalho; a recusa do Worker volta sem token, bilhete nem arquivo', () => {
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia', WORKER_URL: 'https://worker.exemplo.invalid', CLIENTE: 'ADAPTADOR_WORKSPACE', ENVIO_DIRETO: 'ABERTO' } });
  const ad = carregarAdaptador(s);
  s.web.responder = (rota) => (rota === 'bilhetes/usar' ? { resposta: 'NEGADO', motivo: 'BILHETE_INEXISTENTE' } : { resposta: 'FALHA', motivo: 'ROTA_INESPERADA' });
  const out = ad.P(envio({ bilhete: BILHETE_FORMA, conteudo_base64: PDF.toString('base64') }));
  assert.deepEqual(JSON.parse(out.texto), { ok: false, erro: 'BILHETE_INEXISTENTE' });
  assert.equal(s.web.chamadas.length, 1);
  const [ch] = s.web.chamadas;
  assert.deepEqual([ch.url, ch.rota, ch.cliente, ch.comToken, Object.keys(ch.corpo).sort()], ['https://worker.exemplo.invalid', 'bilhetes/usar', 'ADAPTADOR_WORKSPACE', true, ['bilhete', 'execucao_id']]);
  assert.match(ch.corpo.execucao_id, /^[0-9a-f-]{36}$/);
  assert.equal(/token-ficticio|AAAAAAAAAA/.test(out.texto), false, 'sem token nem bilhete na resposta');
  assert.deepEqual([s.conta.criados, s.trava.presa, ad.logs.length], [0, false, 0]);
  // Uma falha do Worker fora do JSON vira FALHA (HTTP) e não grava nada.
  s.web.responder = () => { throw new Error('Timeout ficticio do UrlFetchApp'); };
  assert.deepEqual(JSON.parse(ad.P(envio({ bilhete: BILHETE_FORMA, conteudo_base64: PDF.toString('base64') })).texto), { ok: false, erro: 'FALHA_TEMPORARIA' });
  assert.deepEqual([s.conta.criados, s.trava.presa], [0, false]);
  registrar({ suite: 'envio_gmail', caso: 'M13-4 doPost e Worker', esperado: 'só bilhetes/usar, com token e cliente; recusa sem arquivo', obtido: `${s.web.chamadas.map((c) => c.rota).join(',')}; ${s.conta.criados} arquivo` });
});

test('M13 B-01 5: bilhete desconhecido, vencido, encerrado pela rotina e conteúdo divergente (inclusive o de outro documento) são recusados pelo Worker sem nenhum arquivo indevido; o bilhete certo do outro documento ainda vale', com(async (x) => {
  const corpo = (bilhete, bytes = PDF) => envio({ bilhete, conteudo_base64: bytes.toString('base64') });
  // Desconhecido, mas na forma certa: o Worker não acha o resumo.
  assert.deepEqual(await x.receber(corpo('B'.repeat(43))), { ok: false, erro: 'BILHETE_INEXISTENTE' });
  // Conteúdo diferente do declarado: nada é criado e o documento falha.
  const a = await x.emitir(PDF);
  assert.deepEqual(await x.receber(corpo(a.bilhete, OUTRO)), { ok: false, erro: 'CONTEUDO_DIVERGENTE', documento_id: a.doc });
  assert.deepEqual([x.arquivos(a.doc).length, (await x.documento(a.doc)).estado], [0, 'FALHA_TRANSFERENCIA']);
  // O arquivo de outro documento com o bilhete deste: divergente, sem arquivo.
  const b = await x.emitir(OUTRO);
  const c = await x.emitir(PDF);
  assert.deepEqual(await x.receber(corpo(b.bilhete, PDF)), { ok: false, erro: 'CONTEUDO_DIVERGENTE', documento_id: b.doc });
  assert.deepEqual([x.arquivos(b.doc).length, x.arquivos(c.doc).length], [0, 0]);
  // Vencido: depois de BILHETE_MINUTOS (10), recusado antes do Drive.
  await x.passar(10 * 60000 + 1000);
  assert.deepEqual(await x.receber(corpo(c.bilhete, PDF)), { ok: false, erro: 'BILHETE_VENCIDO' });
  // Encerrado pela rotina diária: continua recusado e o documento falha.
  await rotinas.encerrarBilhetes(x.c.servico);
  assert.equal((await x.documento(c.doc)).estado, 'FALHA_TRANSFERENCIA');
  assert.deepEqual(await x.receber(corpo(c.bilhete, PDF)), { ok: false, erro: 'BILHETE_VENCIDO' });
  assert.deepEqual(x.recebidos(), [], 'nenhum arquivo na pasta de recebidos');
  // Um bilhete novo, do próprio documento, ainda funciona.
  const d = await x.emitir(PDF);
  assert.equal((await x.receber(corpo(d.bilhete, PDF))).ok, true);
  assert.deepEqual([x.recebidos().length, x.arquivos(d.doc).length], [1, 1]);
  assert.deepEqual(x.ad.logs, []);
  registrar({ suite: 'envio_gmail', caso: 'M13-5 recusas do Worker', esperado: 'INEXISTENTE, DIVERGENTE x2, VENCIDO x2; nenhum arquivo indevido', obtido: `${x.recebidos().length} arquivo (só o válido)` });
}));

test('M13 B-01 6: as receitas do preparo e do fim dos H-51 a H-56 (p3_envio_gmail e p3_envio_gmail_fim) passam no local: o Gmail do envio é admitido, entra MANUAL e, no fim, fica bloqueado; o relatório não tem token nem e-mail', async () => {
  const c = await cenarioP3({ env: ENV_GMAIL });
  try {
    // O gestor local tem ace.ADMINISTRADOR; na homologação, o Gmail do
    // responsável também tem pes.ADMINISTRADOR (passo 5).
    await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, observacao, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'pes', 'ADMINISTRADOR', 'Ensaio', ?3, ?3, NULL)").bind(uuid(13901), P.GESTOR, INICIO).run();
    await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.GESTOR, I.GESTOR, AGORA).run();
    const credenciais = {
      gestor: { origem: ORIGEM_EQUIPE, token: await c.g.token(claims(c.relogioW.agora, GESTOR)) },
      gmail_envio: { origem: ORIGEM_ALUNO, token: await c.g.token(claims(c.relogioW.agora, { sub: 'sub-gmail-envio-receita', email: GMAIL, hd: undefined })) },
    };
    let n = 13950;
    const novoUuid = () => uuid(++n);
    const clientes = () => Object.fromEntries(Object.entries(credenciais).map(([k, v]) => [k, criarCliente({ fetch: (req) => c.api.fetch(req), base: 'https://banco.exemplo.invalid', origem: v.origem, novoUuid })]));
    const ler_ = (nome) => JSON.parse(ler('docs', 'banco', 'homologacao', 'receitas', nome));
    const valores = { GMAIL_ENVIO: GMAIL, PESSOA_ENVIO: uuid(13801), ADMISSAO_ENVIO: uuid(13802) };
    const preparo = await executarReceita({ receita: ler_('p3_envio_gmail.json'), clientes: clientes(), credenciais, valores, novoUuid });
    assert.equal(preparo.aprovados, preparo.total, JSON.stringify(preparo.passos.filter((p) => !p.ok)));
    assert.deepEqual(await um(c.db, "SELECT pessoa_id, vinculacao FROM ace_identidades WHERE sujeito = 'sub-gmail-envio-receita'"), { pessoa_id: uuid(13801), vinculacao: 'MANUAL' });
    const fim = await executarReceita({ receita: ler_('p3_envio_gmail_fim.json'), clientes: clientes(), credenciais, valores: { ADMISSAO_ENVIO: uuid(13802) }, novoUuid });
    assert.equal(fim.aprovados, fim.total, JSON.stringify(fim.passos.filter((p) => !p.ok)));
    const relatorio = JSON.stringify([preparo, fim]);
    for (const v of Object.values(credenciais)) assert.equal(relatorio.includes(v.token), false);
    assert.equal(relatorio.includes(GMAIL), false);
    registrar({ suite: 'envio_gmail', caso: 'M13-6 receitas do envio', esperado: 'preparo e fim aprovados, sem token nem e-mail', obtido: `${preparo.aprovados}/${preparo.total} e ${fim.aprovados}/${fim.total}` });
  } finally { await c.fechar(); }
});

test('M13 B-01 7: a página do envio do ensaio só fala com o Worker (com a sessão) e com o Web App (text/plain, sem cookie); não guarda, não mostra e não registra token, cookie nem bilhete', () => {
  const html = ler('docs', 'banco', 'homologacao', 'envio_ensaio.html');
  assert.match(html, /accounts\.google\.com\/gsi\/client/);
  assert.equal(/apps\.googleusercontent\.com['"]/.test(html), false, 'nenhum ID de cliente na página');
  assert.equal(/XMLHttpRequest|localStorage|sessionStorage|indexedDB|document\.cookie|console\.|sendBeacon|<form/.test(html), false);
  const chamadas = [...html.matchAll(/fetch\(([a-z]+)/g)].map((m) => m[1]);
  assert.deepEqual(chamadas.sort(), ['webapp', 'worker'], 'só dois destinos');
  assert.match(html, /fetch\(webapp, \{ method: 'POST', credentials: 'omit', redirect: 'follow', headers: \{ 'content-type': 'text\/plain;charset=utf-8' \}/);
  assert.match(html, /fetch\(worker \+ caminho, \{ method: metodo, credentials: 'include'/);
  // A tela recebe só objetos montados campo a campo (sem o bilhete nem o token).
  for (const m of html.matchAll(/linha\(\{([^}]*)/g)) assert.equal(/bilhete:|credential|token/.test(m[1]), false, m[1]);
  assert.equal(/textContent\s*=\s*(r\.credential|bilhete)/.test(html), false);
  assert.match(html, /script\\\.google\\\.com\\\/\(a\\\/macros\\\/\[a-z0-9\.-\]\+\|macros\)\\\/s\\\/\[A-Za-z0-9_-\]\+\\\/exec\$/, 'o parâmetro webapp só aceita a URL /exec de um Web App');
});
