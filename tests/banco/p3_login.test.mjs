// Pacote P3, mandato 09 (D-045): login Google conferido no Worker, sessão por
// cookie, proteção contra requisição forjada, saída, expiração e revogação
// (ACE-R01, ACE-R02, ACE-R06, ACE-R07), no D1 local, com um Google fictício.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { cenarioP3, pedir, entrar, claims, devolverCookie, CLIENTE_OUTRO, ORIGEM_ALUNO, ORIGEM_EQUIPE } from './apoio/p3.mjs';
import { AGORA, I, P, A, uuid, sql, um } from './apoio/cenario.mjs';
import { prazos, PRAZOS_PROPOSTOS, tokenDoCookie } from '../../worker/banco/sessao.mjs';
import { rotinaFrequente } from '../../worker/banco/rotinas.mjs';

const comP3 = (fn) => async () => { const c = await cenarioP3(); try { await fn(c); } finally { await c.fechar(); } };
const sha = (t) => createHash('sha256').update(t).digest('hex');
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const MIN = 60000;
const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const contagens = async (db) => ({
  identidades: (await um(db, 'SELECT count(*) AS n FROM ace_identidades')).n, sessoes: (await um(db, 'SELECT count(*) AS n FROM ace_sessoes')).n,
  eventos: (await um(db, 'SELECT count(*) AS n FROM aud_eventos')).n, recusadas: (await um(db, 'SELECT count(*) AS n FROM ace_entradas_recusadas')).n,
});
const buscar = (c, cookie, exec, termo = 'ficticia', origem = ORIGEM_EQUIPE) => pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { corpo: { execucao_id: exec, dados: { termo } }, cookie, origem });

test('ACE-R02: o login abre a sessão com cookie __Host-, HttpOnly, Secure e SameSite=Strict; o banco guarda só o SHA-256 do token', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.deepEqual(r.corpo, { resposta: 'SUCESSO', portal: 'EQUIPE', expira_em: mais(AGORA, 480 * MIN), vinculacao: 'MANUAL', vinculada: true });
  const partes = r.cookie.split(';').map((s) => s.trim());
  assert.match(partes[0], /^__Host-gradip_sessao=[A-Za-z0-9_-]{43}$/);
  for (const a of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Strict', `Max-Age=${480 * 60}`]) assert.ok(partes.includes(a), a);
  assert.equal(partes.some((p) => p.startsWith('Domain')), false);
  const token = tokenDoCookie(r.enviar);
  const s = await um(c.db, 'SELECT * FROM ace_sessoes WHERE token_hash = ?1', sha(token));
  assert.deepEqual([s.identidade_id, s.portal, s.criada_em, s.expira_em, s.encerrada_em], [I.EQUIPE, 'EQUIPE', AGORA, mais(AGORA, 480 * MIN), null]);
  // O token não está em lugar nenhum do banco.
  for (const t of ['ace_sessoes', 'aud_eventos', 'aud_alteracoes', 'ace_identidades']) {
    const linhas = JSON.stringify(await sql(c.db, `SELECT * FROM ${t}`));
    assert.equal(linhas.includes(token), false, t);
  }
  const e = await um(c.db, "SELECT * FROM aud_eventos WHERE operacao_codigo = 'ACE.SESSAO.INICIAR'");
  assert.deepEqual([e.resultado, e.ator_identidade_id, e.ator_pessoa_id, e.sessao_id, e.canal, e.entidade_tabela, e.entidade_id], ['SUCESSO', I.EQUIPE, P.EQUIPE, s.id, 'API', 'ace_sessoes', s.id]);
  assert.equal(JSON.stringify(e).includes('dois@exemplo.invalid'), false, 'o e-mail não vai para o evento');
  // O aluno tem o prazo do portal do aluno.
  const aluno = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.deepEqual([aluno.corpo.portal, aluno.corpo.expira_em], ['ALUNO', mais(AGORA, 720 * MIN)]);
}));

test('ACE-R07: conta nova vincula sozinha só com e-mail de exatamente uma pessoa; sem isso fica PENDENTE e vincula no login seguinte', comP3(async (c) => {
  const auto = await entrar(c, { sub: 'sub-novo-seis', email: 'seis@exemplo.invalid' });
  assert.deepEqual([auto.status, auto.corpo.vinculacao, auto.corpo.vinculada], [200, 'AUTOMATICA', true]);
  const contaAuto = await um(c.db, "SELECT * FROM ace_identidades WHERE sujeito = 'sub-novo-seis'");
  assert.deepEqual([contaAuto.pessoa_id, contaAuto.vinculacao, contaAuto.provedor], [P.OUTRA, 'AUTOMATICA', 'GOOGLE']);
  const alts = await sql(c.db, 'SELECT campo, operacao_registro, valor_novo, valor_omitido FROM aud_alteracoes WHERE registro_id = ?1 ORDER BY campo', contaAuto.id);
  assert.deepEqual(alts, [{ campo: 'pessoa_id', operacao_registro: 'INCLUSAO', valor_novo: P.OUTRA, valor_omitido: 0 }, { campo: 'vinculacao', operacao_registro: 'INCLUSAO', valor_novo: 'AUTOMATICA', valor_omitido: 0 }]);

  const pend = await entrar(c, { sub: 'sub-novo-7', email: 'sete@exemplo.invalid' });
  assert.deepEqual([pend.status, pend.corpo.vinculacao, pend.corpo.vinculada], [200, 'PENDENTE', false]);
  const contaPend = await um(c.db, "SELECT * FROM ace_identidades WHERE sujeito = 'sub-novo-7'");
  assert.equal(contaPend.pessoa_id, null);
  // Conta pendente não tem perfil: a busca é negada e registrada.
  const negada = await buscar(c, pend.enviar, uuid(700));
  assert.deepEqual([negada.status, negada.corpo.motivo], [403, 'PERFIL_SEM_OPERACAO']);
  // A equipe cadastra o e-mail para uma pessoa; o próximo login vincula.
  const salvo = await c.servico.alterar('PES.EMAIL.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(701), dados: { pessoa_id: P.LEITOR, endereco: 'sete@exemplo.invalid', tipo: 'OUTRO' } });
  assert.equal(salvo.resposta, 'SUCESSO');
  const de_novo = await entrar(c, { sub: 'sub-novo-7', email: 'sete@exemplo.invalid' });
  assert.deepEqual([de_novo.corpo.vinculacao, de_novo.corpo.vinculada], ['AUTOMATICA', true]);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM ace_identidades WHERE id = ?1', contaPend.id)).pessoa_id, P.LEITOR);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM ace_identidades WHERE sujeito = 'sub-novo-7'")).n, 1, 'mesma conta: provedor e sujeito');
  // A troca do e-mail no Google não cria conta nova (a conta é o sujeito); o e-mail fica omitido na auditoria (DP-21).
  await entrar(c, { sub: 'sub-novo-7', email: 'sete.novo@exemplo.invalid' });
  assert.equal((await um(c.db, 'SELECT email_login FROM ace_identidades WHERE id = ?1', contaPend.id)).email_login, 'sete.novo@exemplo.invalid');
  const altEmail = await um(c.db, "SELECT * FROM aud_alteracoes WHERE registro_id = ?1 AND campo = 'email_login'", contaPend.id);
  assert.deepEqual([altEmail.valor_anterior, altEmail.valor_novo, altEmail.valor_omitido], [null, null, 1]);
}));

test('ACE-R01: token de outro cliente, de outro domínio, vencido, sem e-mail verificado ou de outro emissor é recusado sem conta nem sessão; a recusa assinada fica em ace_entradas_recusadas', comP3(async (c) => {
  const antes = await contagens(c.db);
  const casos = [
    [{ aud: CLIENTE_OUTRO }, 'CLIENTE_INCORRETO', null],
    [{ hd: 'outro.invalid', email: 'x@outro.invalid' }, 'DOMINIO_NAO_PERMITIDO', 'outro.invalid'],
    [{ hd: undefined, email: 'pessoal@gmail.invalid' }, 'DOMINIO_NAO_PERMITIDO', null],
    [{ hd: 'exemplo.invalid', email: 'x@outro.invalid' }, 'DOMINIO_NAO_PERMITIDO', 'exemplo.invalid'],
    [{ exp: Math.floor(Date.parse(AGORA) / 1000) - 61 }, 'TOKEN_EXPIRADO', null],
    [{ iat: Math.floor(Date.parse(AGORA) / 1000) + 3600 }, 'TOKEN_EXPIRADO', null],
    [{ email_verified: false }, 'EMAIL_NAO_VERIFICADO', null],
    [{ iss: 'https://emissor.invalid' }, 'EMISSOR_INCORRETO', null],
  ];
  for (const [extra, motivo] of casos) {
    const r = await entrar(c, extra);
    assert.deepEqual([r.status, r.corpo.erro, r.cookie], [401, motivo, null], motivo);
    registrar({ suite: 'login', caso: `token ${JSON.stringify(extra)}`, esperado: motivo, obtido: r.corpo.erro, http: r.status, conta_ou_sessao_criada: false });
  }
  // Margem de 60 s no vencimento: 59 s depois do exp ainda vale.
  assert.equal((await entrar(c, { sub: 'sub-margem', exp: Math.floor(Date.parse(AGORA) / 1000) - 59 })).status, 200);
  const depois = await contagens(c.db);
  assert.deepEqual([depois.recusadas - antes.recusadas, depois.identidades - antes.identidades, depois.sessoes - antes.sessoes], [casos.length, 1, 1]);
  const rec = await sql(c.db, 'SELECT portal, motivo_codigo, dominio_hospedado FROM ace_entradas_recusadas ORDER BY id');
  assert.deepEqual(rec.map((x) => [x.motivo_codigo, x.dominio_hospedado]), casos.map(([, m, d]) => [m, d]));
  assert.ok(rec.every((x) => x.portal === 'EQUIPE'));
  assert.equal(JSON.stringify(rec).includes('@'), false, 'nenhum e-mail na recusa');
}));

test('ACE-R01: token forjado, de chave desconhecida, de algoritmo não aceito ou malformado não chega ao banco; o JWKS é buscado no máximo uma vez por minuto', comP3(async (c) => {
  const antes = await contagens(c.db);
  const forjado = await c.g.token(claims(AGORA), { chave: c.g.intrusa });
  const semChave = await c.g.token(claims(AGORA), { kid: 'kid-que-nao-existe' });
  const hs = (await c.g.token(claims(AGORA))).replace(/^[^.]+/, Buffer.from(JSON.stringify({ alg: 'HS256', kid: 'kid-ficticio-1' })).toString('base64url'));
  const none = `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify(claims(AGORA))).toString('base64url')}.`;
  const casos = [[forjado, 'ASSINATURA_INVALIDA'], [semChave, 'CHAVE_DESCONHECIDA'], [hs, 'ALGORITMO_NAO_ACEITO'], [none, 'ALGORITMO_NAO_ACEITO'], ['nao-e-jwt', 'TOKEN_MALFORMADO'], [undefined, 'TOKEN_MALFORMADO'], ['a'.repeat(5000), 'TOKEN_MALFORMADO']];
  for (const [credencial, motivo] of casos) {
    const r = await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial } });
    assert.deepEqual([r.status, r.corpo.erro], [401, motivo], motivo);
    registrar({ suite: 'login', caso: `token sem assinatura válida (${motivo})`, esperado: motivo, obtido: r.corpo.erro, http: r.status, conta_ou_sessao_criada: false });
  }
  assert.deepEqual(await contagens(c.db), antes, 'nada no banco: nem recusa');
  assert.equal(c.g.buscas(), 1, 'kid desconhecido não força outra busca dentro do minuto');
  // Chave nova do Google: depois do minuto, o kid desconhecido renova o JWKS.
  await c.g.girar('kid-ficticio-2');
  await c.mover(mais(AGORA, 61000));
  const nova = await c.g.token(claims(c.relogioW.agora, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' }), { kid: 'kid-ficticio-2' });
  assert.equal((await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: nova } })).status, 200);
  assert.equal(c.g.buscas(), 2);
}));

test('ACE-R06: conta bloqueada não abre sessão; a recusa é registrada com a conta (ACE.ACESSO.NEGAR)', comP3(async (c) => {
  await c.db.prepare("UPDATE ace_identidades SET bloqueada_em = ?1, bloqueio_motivo = 'Bloqueio fictício de teste.' WHERE id = ?2").bind(AGORA, I.EQUIPE).run();
  const sessoes = (await um(c.db, 'SELECT count(*) AS n FROM ace_sessoes')).n;
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  assert.deepEqual([r.status, r.corpo.resposta, r.corpo.motivo, r.cookie], [403, 'NEGADO', 'CONTA_BLOQUEADA', null]);
  registrar({ suite: 'login', caso: 'conta bloqueada', esperado: 'CONTA_BLOQUEADA', obtido: r.corpo.motivo, http: r.status, conta_ou_sessao_criada: false });
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM ace_sessoes')).n, sessoes);
  const e = await um(c.db, "SELECT * FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR' ORDER BY seq DESC LIMIT 1");
  assert.deepEqual([e.motivo_codigo, e.ator_identidade_id, JSON.parse(e.detalhe_json).operacao], ['CONTA_BLOQUEADA', I.EQUIPE, 'ACE.SESSAO.INICIAR']);
}));

test('ACE-R02: a sessão vale só no portal em que foi aberta; requisição sem o cabeçalho, de outra origem ou sem cookie não chega ao serviço', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  assert.equal((await buscar(c, r.enviar, uuid(710))).status, 200);
  const eventos = (await um(c.db, 'SELECT count(*) AS n FROM aud_eventos')).n;
  assert.deepEqual([(await buscar(c, r.enviar, uuid(711), 'ficticia', ORIGEM_ALUNO)).corpo.erro], ['PORTAL_DIVERGENTE']);
  assert.deepEqual((await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { corpo: {}, cookie: r.enviar, origem: 'https://atacante.invalid' })).corpo, { erro: 'ORIGEM_NAO_PERMITIDA' });
  assert.deepEqual((await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { corpo: {}, cookie: r.enviar, semCsrf: true })).corpo, { erro: 'CABECALHO_AUSENTE' });
  assert.deepEqual((await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { corpo: {} })).corpo, { erro: 'SESSAO_AUSENTE' });
  assert.deepEqual((await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { corpo: {}, cookie: '__Host-gradip_sessao=' + 'x'.repeat(43) })).corpo, { erro: 'SESSAO_AUSENTE' });
  // Operação de sistema ou de login não tem rota de sessão.
  assert.equal((await pedir(c.api, 'POST', '/api/operacoes/INT.TAREFA.RESERVAR', { corpo: {}, cookie: r.enviar })).status, 404);
  assert.equal((await pedir(c.api, 'POST', '/api/operacoes/ACE.SESSAO.INICIAR', { corpo: {}, cookie: r.enviar })).status, 404);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_eventos')).n, eventos, 'nada disso grava evento');
  // O preflight só responde à origem conhecida.
  const pre = await c.api.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'OPTIONS', headers: { origin: ORIGEM_EQUIPE } }));
  assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-credentials')], [204, ORIGEM_EQUIPE, 'true']);
  assert.equal((await c.api.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'OPTIONS', headers: { origin: 'https://atacante.invalid' } }))).status, 403);
}));

test('ACE-R06: a saída encerra a sessão (SAIDA) e apaga o cookie; o cookie antigo é recusado e a recusa registrada', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  const saida = await pedir(c.api, 'DELETE', '/api/sessao', { cookie: r.enviar });
  assert.equal(saida.status, 200, JSON.stringify(saida.corpo));
  assert.match(saida.cookie, /^__Host-gradip_sessao=; Path=\/; Max-Age=0; HttpOnly; Secure; SameSite=Strict$/);
  const s = await um(c.db, 'SELECT encerrada_em, motivo_encerramento FROM ace_sessoes WHERE token_hash = ?1', sha(tokenDoCookie(r.enviar)));
  assert.deepEqual(s, { encerrada_em: AGORA, motivo_encerramento: 'SAIDA' });
  const de_novo = await buscar(c, r.enviar, uuid(720));
  assert.deepEqual([de_novo.status, de_novo.corpo.motivo], [403, 'SESSAO_INVALIDA']);
  const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(720));
  assert.deepEqual([e.operacao_codigo, e.motivo_codigo, e.ator_identidade_id], ['ACE.ACESSO.NEGAR', 'SESSAO_INVALIDA', I.EQUIPE]);
  // Sair de novo com o mesmo cookie: a sessão já não está aberta.
  assert.equal((await pedir(c.api, 'DELETE', '/api/sessao', { cookie: r.enviar })).corpo.motivo, 'SESSAO_INVALIDA');
}));

test('ACE-R02 com relógio controlado: a sessão da equipe vale até o fim exclusivo de 480 min; a rotina encerra a vencida com EXPIRACAO', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  const fim = mais(AGORA, 480 * MIN);
  await c.mover(mais(fim, -1));
  assert.equal((await buscar(c, r.enviar, uuid(730))).corpo.resposta, 'SUCESSO');
  await c.mover(fim);
  const vencida = await buscar(c, r.enviar, uuid(731));
  assert.deepEqual([vencida.status, vencida.corpo.motivo], [403, 'SESSAO_INVALIDA']);
  const rot = await rotinaFrequente(c.servico, c.db);
  assert.ok(rot.some((x) => x.operacao === 'ACE.SESSOES.EXPIRAR' && x.resposta === 'SUCESSO'), JSON.stringify(rot));
  const s = await um(c.db, 'SELECT encerrada_em, motivo_encerramento FROM ace_sessoes WHERE token_hash = ?1', sha(tokenDoCookie(r.enviar)));
  assert.deepEqual(s, { encerrada_em: fim, motivo_encerramento: 'EXPIRACAO' });
  const e = await um(c.db, "SELECT * FROM aud_eventos WHERE operacao_codigo = 'ACE.SESSOES.EXPIRAR'");
  assert.deepEqual([e.canal, e.ator_identidade_id, JSON.parse(e.detalhe_json).expiradas >= 1], ['ROTINA_AGENDADA', null, true]);
}));

test('ACE-R02: o último uso é gravado no máximo a cada 5 min, com a hora do Worker, e não prolonga a sessão', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  const h = sha(tokenDoCookie(r.enviar));
  const uso = async () => (await um(c.db, 'SELECT ultimo_uso_em, expira_em FROM ace_sessoes WHERE token_hash = ?1', h));
  await c.mover(mais(AGORA, 4 * MIN));
  await buscar(c, r.enviar, uuid(740));
  assert.equal((await uso()).ultimo_uso_em, AGORA);
  await c.mover(mais(AGORA, 6 * MIN));
  await buscar(c, r.enviar, uuid(741));
  assert.deepEqual(await uso(), { ultimo_uso_em: mais(AGORA, 6 * MIN), expira_em: mais(AGORA, 480 * MIN) });
}));

test('ACE-R06: revogar a atribuição encerra a sessão aberta (REVOGACAO), e a próxima operação dela é negada e registrada', comP3(async (c) => {
  const r = await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' });
  const versao = (await um(c.db, 'SELECT versao FROM ace_atribuicoes WHERE id = ?1', A.PES)).versao;
  const rev = await c.servico.alterar('ACE.ATRIBUICAO.REVOGAR', { identidade: c.quem.gestor, execucao_id: uuid(750), dados: { id: A.PES, versao, motivo: 'Revogação fictícia de teste.' } });
  assert.equal(rev.resposta, 'SUCESSO', JSON.stringify(rev));
  const s = await um(c.db, 'SELECT motivo_encerramento FROM ace_sessoes WHERE token_hash = ?1', sha(tokenDoCookie(r.enviar)));
  assert.equal(s.motivo_encerramento, 'REVOGACAO');
  // Sem atribuição não revogada, a checagem prévia já não acha candidata.
  const negada = await buscar(c, r.enviar, uuid(751));
  assert.deepEqual([negada.status, negada.corpo.motivo], [403, 'PERFIL_SEM_OPERACAO']);
  assert.equal((await um(c.db, 'SELECT motivo_codigo FROM aud_eventos WHERE execucao_id = ?1', uuid(751))).motivo_codigo, 'PERFIL_SEM_OPERACAO');
}));

test('prazos de sessão: parâmetros do ambiente, com os valores propostos quando faltam ou saem dos limites', () => {
  assert.deepEqual(prazos({}), { EQUIPE: PRAZOS_PROPOSTOS.EQUIPE, ALUNO: PRAZOS_PROPOSTOS.ALUNO, ultimoUso: PRAZOS_PROPOSTOS.ULTIMO_USO });
  assert.deepEqual(prazos({ SESSAO_EQUIPE_MINUTOS: '60', SESSAO_ALUNO_MINUTOS: '0', SESSAO_ULTIMO_USO_MINUTOS: '2000' }), { EQUIPE: 60, ALUNO: 720, ultimoUso: 5 });
  assert.equal(devolverCookie('a=b; Path=/'), 'a=b');
});

// Compatibilidade com a homologação que ainda não recebeu o gerenciador.
test('Login Workspace legado continua funcionando sem a tabela nova de contatos', comP3(async c=>{
 await c.db.prepare('DROP TABLE pes_contatos').run();
 const r=await entrar(c,{sub:'sub-ficticio-2',email:'dois@exemplo.invalid'});
 assert.equal(r.status,200,JSON.stringify(r.corpo));assert.equal(r.corpo.vinculacao,'MANUAL');
}));
