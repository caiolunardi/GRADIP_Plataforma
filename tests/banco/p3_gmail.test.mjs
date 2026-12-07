// Mandato 12 (D-048): login de contas Gmail admitidas pelo GRADIP, pela API,
// no D1 local, com o Google fictício. As contas @gmail.com dos testes têm "_"
// no nome, que o Gmail não aceita: nenhuma delas pode ser uma conta real.
// Provas do mandato (seção 5): 1 Gmail admitido entra sem hd e só com o
// próprio perfil; 2 recusas do token mantidas; 3 Workspace como antes e
// configuração ambígua recusada; 4 nenhum privilégio pelo dono do cliente
// OAuth e conta de setor Gmail sem escrita; 5 o sujeito fixa a conta e outra
// conta não captura a admissão; 6 e-mail de contato não vincula; 7 revogação
// e bloqueio entre a checagem e o batch; 8 cookie, origem, prazo, portais e
// adaptador. A prova 9 (0046 sobre um P3 povoado) está em p3_gmail_0046.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { cenarioP3, pedir, entrar, adaptador, ligarAdaptador, ENV_P3, ENV_GMAIL, CLIENTE_OUTRO, PUBLICO_ADAPTADOR, ORIGEM_ALUNO, ORIGEM_EQUIPE } from './apoio/p3.mjs';
import { AGORA, INICIO, I, P, UNIDADE, CURSO, uuid, um, sql } from './apoio/cenario.mjs';
import { criarApi } from '../../worker/banco/api.mjs';
import { criarVerificador } from '../../worker/banco/google.mjs';
import * as tst from './apoio/modulo_tst.mjs';
import { RAIZ, pastaTemporaria } from './apoio/d1_local.mjs';
import { gerar as gerarAdmissao, instrucoes as instrucoesAdmissao } from '../../docs/banco/homologacao/p3_admissao_inicial.mjs';
import { criarCliente, executarReceita } from '../../docs/banco/homologacao/cliente_ensaio.mjs';

const receita = (n) => JSON.parse(readFileSync(join(RAIZ, 'docs', 'banco', 'homologacao', 'receitas', n), 'utf8'));

const comGmail = (fn, env = ENV_GMAIL) => async () => { const c = await cenarioP3({ env }); try { await fn(c); } finally { await c.fechar(); } };
const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const MIN = 60000;
const op = (c, codigo, cookie, exec, dados, origem = ORIGEM_EQUIPE, api = c.api) => pedir(api, 'POST', `/api/operacoes/${codigo}`, { corpo: { execucao_id: exec, dados }, cookie, origem });
const gmail = (c, sub, email, { origem = ORIGEM_EQUIPE, extra = {} } = {}) => entrar(c, { sub, email, hd: undefined, ...extra }, { origem });
const GESTOR = { sub: 'sub-ficticio-3', email: 'tres@exemplo.invalid' };
const G = { seis: 'gradip_ficticio_seis@gmail.com', dup: 'gradip_ficticio_dup@gmail.com', setor: 'gradip_ficticio_setor@gmail.com', intruso: 'gradip_ficticio_intruso@gmail.com', dono: 'gradip_ficticio_dono@gmail.com' };
const contagens = async (db) => ({
  identidades: (await um(db, 'SELECT count(*) AS n FROM ace_identidades')).n, sessoes: (await um(db, 'SELECT count(*) AS n FROM ace_sessoes')).n,
  eventos: (await um(db, 'SELECT count(*) AS n FROM aud_eventos')).n, recusadas: (await um(db, 'SELECT count(*) AS n FROM ace_entradas_recusadas')).n,
});
const admissao = (db, id) => um(db, 'SELECT * FROM ace_admissoes WHERE id = ?1', id);
const contaDe = (db, sub) => um(db, "SELECT * FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = ?1", sub);

async function gestor(c) { const r = await entrar(c, GESTOR); assert.equal(r.status, 200, JSON.stringify(r.corpo)); return r.enviar; }
async function admitir(c, cookie, exec, id, email, destino) {
  const r = await op(c, 'ACE.ADMISSAO.CONCEDER', cookie, exec, { id, email, ...destino });
  assert.deepEqual([r.status, r.corpo.resposta], [200, 'SUCESSO'], JSON.stringify(r.corpo));
  return r;
}
async function conceder(c, cookie, exec, pessoa, modulo, perfil) {
  const r = await op(c, 'ACE.ATRIBUICAO.CONCEDER', cookie, exec, { id: uuid(exec.slice(-4) * 1 + 1), pessoa_id: pessoa, modulo, perfil });
  assert.equal(r.corpo.resposta, 'SUCESSO', JSON.stringify(r.corpo));
}
// Um db que roda `entre.acao` logo antes do batch grande (o da unidade de
// trabalho): a mudança cai entre a checagem prévia e a decisão do banco.
function comMudancaAntesDoBatch(c) {
  const entre = { acao: null };
  const db = new Proxy(c.db, { get(t, k) {
    if (k === 'batch') return async (st) => { if (entre.acao && st.length > 5) { const a = entre.acao; entre.acao = null; await a(); } return t.batch(st); };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
  } });
  const api = criarApi({ env: c.env, db, extras: [tst.tst, tst.tsx], verificador: criarVerificador({ buscar: c.g.buscar, agora: () => Date.parse(c.relogioW.agora) }), agora: () => c.relogioW.agora, novoUuid: (() => { let n = 80000; return () => uuid(++n); })() });
  return { api, entre };
}
const SALVAR = (versao = 1) => ({ id: P.OUTRA, nome: 'Pessoa Ficticia Seis Corrigida', versao });

test('M12 prova 1: Gmail desconhecido é recusado sem conta nem sessão; admitido, entra sem hd, fica vinculado à pessoa da admissão (MANUAL) e só tem o próprio perfil', comGmail(async (c) => {
  const antes = await contagens(c.db);
  const desconhecido = await gmail(c, 'sub-gmail-seis', G.seis);
  assert.deepEqual([desconhecido.status, desconhecido.corpo.resposta, desconhecido.corpo.motivo, desconhecido.cookie], [403, 'NEGADO', 'CONTA_NAO_ADMITIDA', null]);
  const depois = await contagens(c.db);
  assert.deepEqual([depois.identidades - antes.identidades, depois.sessoes - antes.sessoes, depois.eventos - antes.eventos, depois.recusadas - antes.recusadas], [0, 0, 0, 1]);
  assert.deepEqual(await sql(c.db, 'SELECT motivo_codigo, dominio_hospedado FROM ace_entradas_recusadas ORDER BY id DESC LIMIT 1'), [{ motivo_codigo: 'DOMINIO_NAO_PERMITIDO', dominio_hospedado: null }]);
  registrar({ suite: 'gmail', caso: 'M12-1 Gmail desconhecido', esperado: 'NEGADO CONTA_NAO_ADMITIDA, sem conta nem sessão', obtido: `${desconhecido.corpo.resposta} ${desconhecido.corpo.motivo}`, http: desconhecido.status, conta_ou_sessao_criada: false });

  // A equipe admite o e-mail (o sujeito ainda é desconhecido).
  const g = await gestor(c);
  await admitir(c, g, uuid(9001), uuid(9101), G.seis, { pessoa_id: P.OUTRA });
  const pendente = await admissao(c.db, uuid(9101));
  assert.deepEqual([pendente.email, pendente.pessoa_id, pendente.identidade_id, pendente.admitida_por_pessoa_id, pendente.revogada_em], [G.seis, P.OUTRA, null, P.GESTOR, null]);
  const alts = await sql(c.db, "SELECT campo, operacao_registro, valor_novo, valor_omitido FROM aud_alteracoes WHERE tabela = 'ace_admissoes' AND registro_id = ?1 ORDER BY id", uuid(9101));
  assert.deepEqual(alts, [{ campo: 'email', operacao_registro: 'INCLUSAO', valor_novo: null, valor_omitido: 1 }, { campo: 'pessoa_id', operacao_registro: 'INCLUSAO', valor_novo: P.OUTRA, valor_omitido: 0 }]);
  assert.equal(JSON.stringify(await sql(c.db, 'SELECT * FROM aud_eventos')).includes(G.seis), false, 'o e-mail não vai para a trilha');

  // Primeiro acesso: entra sem hd; a conta nasce vinculada e fixa o sujeito.
  const r = await gmail(c, 'sub-gmail-seis', G.seis);
  assert.deepEqual([r.status, r.corpo.vinculacao, r.corpo.vinculada], [200, 'MANUAL', true], JSON.stringify(r.corpo));
  const conta = await contaDe(c.db, 'sub-gmail-seis');
  assert.deepEqual([conta.email_login, conta.dominio_hospedado, conta.pessoa_id, conta.unidade_id, conta.vinculacao], [G.seis, null, P.OUTRA, null, 'MANUAL']);
  const usada = await admissao(c.db, uuid(9101));
  assert.deepEqual([usada.identidade_id, usada.consumida_em, usada.versao], [conta.id, AGORA, 2]);
  const altUso = await sql(c.db, "SELECT a.campo, a.valor_novo, e.operacao_codigo FROM aud_alteracoes AS a JOIN aud_eventos AS e ON e.seq = a.evento_seq WHERE a.tabela = 'ace_admissoes' AND a.campo = 'identidade_id'");
  assert.deepEqual(altUso, [{ campo: 'identidade_id', valor_novo: conta.id, operacao_codigo: 'ACE.SESSAO.INICIAR' }]);

  // Só o que a pessoa tem: sem atribuição, nenhuma operação de perfil;
  // operação da própria conta (CONTA_INSTITUCIONAL), sim, com a pessoa dela.
  assert.equal((await op(c, 'PES.PESSOA.BUSCAR', r.enviar, uuid(9002), { termo: 'ficticia' })).corpo.motivo, 'PERFIL_SEM_OPERACAO');
  const proprio = await op(c, 'TST.PEDIDO.ENVIAR', r.enviar, uuid(9003), { id: uuid(9103), chave_envio: 'chave-ficticia-gmail-1', periodo: '20271' });
  assert.equal(proprio.corpo.resposta, 'SUCESSO', JSON.stringify(proprio.corpo));
  assert.deepEqual(await um(c.db, 'SELECT identidade_id, solicitante_pessoa_id FROM sol_solicitacoes WHERE id = ?1', uuid(9103)), { identidade_id: conta.id, solicitante_pessoa_id: P.OUTRA });
  // Com pes.LEITOR concedido, lê; escrever e dar perfis continua negado.
  await conceder(c, g, uuid(9004), P.OUTRA, 'pes', 'LEITOR');
  assert.equal((await op(c, 'PES.PESSOA.BUSCAR', r.enviar, uuid(9006), { termo: 'ficticia' })).corpo.resposta, 'SUCESSO');
  assert.equal((await op(c, 'PES.PESSOA.SALVAR', r.enviar, uuid(9007), SALVAR())).corpo.motivo, 'PERFIL_SEM_OPERACAO');
  assert.equal((await op(c, 'ACE.ATRIBUICAO.CONCEDER', r.enviar, uuid(9008), { id: uuid(9108), pessoa_id: P.OUTRA, modulo: 'ace', perfil: 'ADMINISTRADOR' })).corpo.motivo, 'PERFIL_SEM_OPERACAO');
  registrar({ suite: 'gmail', caso: 'M12-1 Gmail admitido', esperado: 'SUCESSO sem hd, MANUAL, só o perfil concedido', obtido: `${r.status} ${conta.vinculacao}`, http: r.status, conta_ou_sessao_criada: true });

  // Estados seguintes: o mesmo sujeito volta à mesma conta; bloqueada, não entra.
  const de_novo = await gmail(c, 'sub-gmail-seis', G.seis);
  assert.equal(de_novo.status, 200);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM ace_identidades WHERE email_login = ?1", G.seis)).n, 1);
  const bloq = await op(c, 'ACE.IDENTIDADE.BLOQUEAR', g, uuid(9009), { id: conta.id, versao: (await contaDe(c.db, 'sub-gmail-seis')).versao, bloquear: true, motivo: 'Bloqueio fictício de teste.' });
  assert.equal(bloq.corpo.resposta, 'SUCESSO', JSON.stringify(bloq.corpo));
  const bloqueada = await gmail(c, 'sub-gmail-seis', G.seis);
  assert.deepEqual([bloqueada.status, bloqueada.corpo.motivo], [403, 'CONTA_BLOQUEADA']);
  registrar({ suite: 'gmail', caso: 'M12-1 Gmail admitido e bloqueado', esperado: 'CONTA_BLOQUEADA', obtido: bloqueada.corpo.motivo, http: bloqueada.status, conta_ou_sessao_criada: false });
}));

test('M12 prova 2: as recusas do token valem para o Gmail admitido; e-mail sem hd de outro provedor, googlemail e variação de pontos não entram por omissão', comGmail(async (c) => {
  const g = await gestor(c);
  await admitir(c, g, uuid(9011), uuid(9111), G.seis, { pessoa_id: P.OUTRA });
  const s = Math.floor(Date.parse(AGORA) / 1000);
  const casos = [
    [{ aud: CLIENTE_OUTRO }, 'CLIENTE_INCORRETO'],
    [{ aud: PUBLICO_ADAPTADOR }, 'CLIENTE_INCORRETO'],
    [{ iss: 'https://emissor.invalid' }, 'EMISSOR_INCORRETO'],
    [{ exp: s - 61 }, 'TOKEN_EXPIRADO'],
    [{ email_verified: false }, 'EMAIL_NAO_VERIFICADO'],
    [{ email_verified: 'false' }, 'EMAIL_NAO_VERIFICADO'],
  ];
  for (const [extra, motivo] of casos) {
    const r = await gmail(c, 'sub-gmail-seis', G.seis, { extra });
    assert.deepEqual([r.status, r.corpo.erro, r.cookie], [401, motivo, null], motivo);
    registrar({ suite: 'gmail', caso: `M12-2 Gmail admitido com token ${JSON.stringify(extra)}`, esperado: motivo, obtido: r.corpo.erro, http: r.status, conta_ou_sessao_criada: false });
  }
  const forjado = await c.g.token({ iss: 'https://accounts.google.com', aud: ENV_P3.GOOGLE_CLIENTES, sub: 'sub-gmail-seis', email: G.seis, email_verified: true, iat: s - 10, exp: s + 3600 }, { chave: c.g.intrusa });
  assert.equal((await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: forjado } })).corpo.erro, 'ASSINATURA_INVALIDA');
  // Fora do requisito: conta sem hd de outro provedor (mesmo com @gmail no
  // nome), googlemail.com e Gmail com hd inventado.
  for (const [email, extra, motivo] of [
    ['gradip_ficticio@exemplo-externo.invalid', {}, 'DOMINIO_NAO_PERMITIDO'],
    ['gradip_ficticio@gmail.com.exemplo.invalid', {}, 'DOMINIO_NAO_PERMITIDO'],
    ['gradip_ficticio_seis@googlemail.com', {}, 'DOMINIO_NAO_PERMITIDO'],
    [G.seis, { hd: 'gmail.com' }, 'DOMINIO_NAO_PERMITIDO'],
  ]) {
    const r = await gmail(c, 'sub-gmail-fora', email, { extra });
    assert.deepEqual([r.status, r.corpo.erro], [401, motivo], email);
    registrar({ suite: 'gmail', caso: `M12-2 conta fora do requisito (${email}${extra.hd ? ', hd gmail.com' : ''})`, esperado: motivo, obtido: r.corpo.erro, http: r.status, conta_ou_sessao_criada: false });
  }
  // Sem normalização: outra grafia do endereço não é a admitida.
  const pontos = await gmail(c, 'sub-gmail-pontos', 'gradip_ficticio.seis@gmail.com');
  assert.deepEqual([pontos.status, pontos.corpo.motivo], [403, 'CONTA_NAO_ADMITIDA']);
  assert.equal((await admissao(c.db, uuid(9111))).identidade_id, null, 'nenhuma recusa usou a admissão');
  // A admissão só aceita @gmail.com, em minúsculas e sem espaços.
  for (const email of ['Gradip_Ficticio@gmail.com', 'gradip_ficticio@exemplo.invalid', ' gradip_ficticio@gmail.com', 'a@b@gmail.com', 'gradip_ficticio@googlemail.com']) {
    const r = await op(c, 'ACE.ADMISSAO.CONCEDER', g, uuid(9012), { id: uuid(9112), email, pessoa_id: P.DUP });
    assert.deepEqual([r.corpo.resposta, r.corpo.motivo], ['RECUSADO', 'CAMPO_INVALIDO'], email);
  }
}));

test('M12 prova 3: Workspace permitido continua entrando e o não permitido é recusado; rota Gmail fechada e configuração ambígua recusam', comGmail(async (c) => {
  assert.equal((await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' })).status, 200);
  const outro = await entrar(c, { sub: 'sub-ws-outro', email: 'x@outro.invalid', hd: 'outro.invalid' });
  assert.deepEqual([outro.status, outro.corpo.erro], [401, 'DOMINIO_NAO_PERMITIDO']);
  assert.deepEqual(await sql(c.db, 'SELECT dominio_hospedado FROM ace_entradas_recusadas ORDER BY id DESC LIMIT 1'), [{ dominio_hospedado: 'outro.invalid' }]);
  registrar({ suite: 'gmail', caso: 'M12-3 Workspace não permitido com a rota Gmail aberta', esperado: 'DOMINIO_NAO_PERMITIDO', obtido: outro.corpo.erro, http: outro.status, conta_ou_sessao_criada: false });
  const g = await gestor(c);
  await admitir(c, g, uuid(9021), uuid(9121), G.seis, { pessoa_id: P.OUTRA });
  let n = 81000; // um contador para todas as APIs do teste: os uuids não se repetem
  const api = (env) => criarApi({ env, db: c.db, extras: [tst.tst, tst.tsx], verificador: criarVerificador({ buscar: c.g.buscar, agora: () => Date.parse(AGORA) }), agora: () => AGORA, novoUuid: () => uuid(++n) });
  const login = async (a, claims) => pedir(a, 'POST', '/api/sessao', { corpo: { credencial: await c.g.token({ iss: 'https://accounts.google.com', aud: ENV_P3.GOOGLE_CLIENTES, email_verified: true, iat: Math.floor(Date.parse(AGORA) / 1000) - 10, exp: Math.floor(Date.parse(AGORA) / 1000) + 3600, ...claims }) } });
  const gm = { sub: 'sub-gmail-seis', email: G.seis };
  const ws = { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid', hd: 'exemplo.invalid' };
  // Rota fechada (CONTAS_GMAIL ausente ou RECUSADAS): o Gmail admitido não entra; o Workspace, sim.
  for (const env of [ENV_P3, { ...ENV_P3, CONTAS_GMAIL: 'RECUSADAS' }]) {
    const a = api(env);
    assert.deepEqual([(await login(a, gm)).corpo.erro, (await login(a, ws)).status], ['DOMINIO_NAO_PERMITIDO', 200], env.CONTAS_GMAIL ?? 'ausente');
  }
  // Configuração ambígua: valor desconhecido ou gmail.com como domínio Workspace.
  for (const env of [{ ...ENV_P3, CONTAS_GMAIL: 'SIM' }, { ...ENV_GMAIL, DOMINIOS_PERMITIDOS: `${ENV_P3.DOMINIOS_PERMITIDOS},gmail.com` }]) {
    const a = api(env);
    for (const cl of [gm, ws]) { const r = await login(a, cl); assert.deepEqual([r.status, r.corpo.erro], [500, 'CONFIGURACAO_INVALIDA']); }
    registrar({ suite: 'gmail', caso: `M12-3 configuração ambígua (${env.CONTAS_GMAIL === 'SIM' ? 'CONTAS_GMAIL=SIM' : 'gmail.com em DOMINIOS_PERMITIDOS'})`, esperado: 'CONFIGURACAO_INVALIDA', obtido: 'CONFIGURACAO_INVALIDA', http: 500, conta_ou_sessao_criada: false });
  }
  // Só Gmail (sem domínio Workspace): vale, e o Workspace é recusado.
  const soGmail = api({ ...ENV_GMAIL, DOMINIOS_PERMITIDOS: '' });
  assert.deepEqual([(await login(soGmail, gm)).status, (await login(soGmail, ws)).corpo.erro], [200, 'DOMINIO_NAO_PERMITIDO']);
  assert.equal((await admissao(c.db, uuid(9121))).identidade_id !== null, true);
}));

test('M12 prova 4: o dono do cliente OAuth é uma conta como as outras; conta de setor Gmail não escreve, nem com atribuição dada por engano', comGmail(async (c) => {
  // Nada no Worker conhece o dono do projeto OAuth: sem admissão, não entra;
  // admitido, só tem o que lhe for atribuído.
  assert.equal((await gmail(c, 'sub-gmail-dono', G.dono)).corpo.motivo, 'CONTA_NAO_ADMITIDA');
  const g = await gestor(c);
  await admitir(c, g, uuid(9031), uuid(9131), G.dono, { pessoa_id: P.DUP });
  const dono = await gmail(c, 'sub-gmail-dono', G.dono);
  assert.equal(dono.status, 200);
  for (const [codigo, dados] of [['ACE.ADMISSAO.CONCEDER', { id: uuid(9132), email: 'gradip_ficticio_outro@gmail.com', pessoa_id: P.DUP }], ['ACE.ATRIBUICAO.CONCEDER', { id: uuid(9133), pessoa_id: P.DUP, modulo: 'ace', perfil: 'ADMINISTRADOR' }], ['PES.PESSOA.SALVAR', SALVAR()]]) {
    const r = await op(c, codigo, dono.enviar, uuid(9032 + codigo.length), dados);
    assert.deepEqual([r.status, r.corpo.motivo], [403, 'PERFIL_SEM_OPERACAO'], codigo);
  }
  registrar({ suite: 'gmail', caso: 'M12-4 conta do dono do cliente OAuth, admitida, sem atribuição', esperado: 'PERFIL_SEM_OPERACAO', obtido: 'PERFIL_SEM_OPERACAO', http: 403, conta_ou_sessao_criada: true });
  // Conta de setor: admissão para a unidade; atribuições para a unidade, uma
  // de escrita por engano.
  await admitir(c, g, uuid(9034), uuid(9134), G.setor, { unidade_id: UNIDADE });
  await c.db.batch([
    c.db.prepare("INSERT INTO ace_atribuicoes (id, unidade_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'pes', 'LEITOR', ?3, ?3, ?4)").bind(uuid(9135), UNIDADE, INICIO, P.GESTOR),
    c.db.prepare("INSERT INTO ace_atribuicoes (id, unidade_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'ins', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(9136), UNIDADE, INICIO, P.GESTOR),
  ]);
  const setor = await gmail(c, 'sub-gmail-setor', G.setor);
  assert.equal(setor.status, 200);
  assert.deepEqual(await um(c.db, "SELECT pessoa_id, unidade_id, vinculacao FROM ace_identidades WHERE sujeito = 'sub-gmail-setor'"), { pessoa_id: null, unidade_id: UNIDADE, vinculacao: 'MANUAL' });
  const antes = await sql(c.db, 'SELECT count(*) AS n FROM ins_habilitacoes');
  const w = await op(c, 'INS.HABILITACAO.SALVAR', setor.enviar, uuid(9037), { id: uuid(9137), curso_id: CURSO, codigo_jupiter: null, nome: 'Habilitação Fictícia Nova', nome_curto: 'Fictícia' });
  assert.deepEqual([w.status, w.corpo.motivo], [403, 'CONTA_DE_SETOR']);
  assert.deepEqual(await sql(c.db, 'SELECT count(*) AS n FROM ins_habilitacoes'), antes);
  assert.equal((await um(c.db, 'SELECT motivo_codigo FROM aud_eventos WHERE execucao_id = ?1', uuid(9037))).motivo_codigo, 'CONTA_DE_SETOR');
  assert.equal((await op(c, 'PES.PESSOA.BUSCAR', setor.enviar, uuid(9038), { termo: 'ficticia' })).corpo.resposta, 'SUCESSO', 'a leitura no escopo continua');
  registrar({ suite: 'gmail', caso: 'M12-4 conta de setor Gmail com ADMINISTRADOR por engano', operacao: 'INS.HABILITACAO.SALVAR', esperado: 'CONTA_DE_SETOR', obtido: w.corpo.motivo, http: w.status, gravou_negocio: false });
}));

test('M12 prova 5: o mesmo sujeito conserva a conta; outra conta não usa a admissão, nem a de outra pessoa, nem a já usada', comGmail(async (c) => {
  const g = await gestor(c);
  await admitir(c, g, uuid(9041), uuid(9141), G.seis, { pessoa_id: P.OUTRA });
  const primeira = await gmail(c, 'sub-gmail-seis', G.seis);
  assert.equal(primeira.status, 200);
  const conta = await contaDe(c.db, 'sub-gmail-seis');
  // Outro sujeito com o mesmo e-mail verificado (caso que o Google não produz,
  // aqui forçado): a admissão já tem conta e não serve a ele.
  const outro = await gmail(c, 'sub-gmail-outro', G.seis);
  assert.deepEqual([outro.status, outro.corpo.motivo], [403, 'CONTA_NAO_ADMITIDA']);
  assert.equal(await contaDe(c.db, 'sub-gmail-outro'), null);
  // Uma pessoa privilegiada (P.GESTOR, ace.ADMINISTRADOR) admitida por outro
  // e-mail: quem tem a admissão de P.OUTRA não chega a ela.
  await admitir(c, g, uuid(9042), uuid(9142), G.dup, { pessoa_id: P.GESTOR });
  assert.equal((await gmail(c, 'sub-gmail-seis', G.seis)).status, 200);
  assert.equal((await contaDe(c.db, 'sub-gmail-seis')).pessoa_id, P.OUTRA);
  assert.equal((await admissao(c.db, uuid(9142))).identidade_id, null);
  // Mesmo sujeito com outro e-mail (o Gmail trocou de endereço): é a mesma
  // conta, com o mesmo vínculo; a admissão do outro e-mail continua livre.
  const trocou = await gmail(c, 'sub-gmail-seis', G.dup);
  assert.equal(trocou.status, 200);
  const mesma = await contaDe(c.db, 'sub-gmail-seis');
  assert.deepEqual([mesma.id, mesma.pessoa_id, mesma.email_login], [conta.id, P.OUTRA, G.dup]);
  assert.equal((await admissao(c.db, uuid(9142))).identidade_id, null);
  // Nova admissão repetida, ou para um e-mail que já tem conta, é recusada;
  // a admissão não usada se revoga sem bloquear ninguém.
  const rv = await op(c, 'ACE.ADMISSAO.REVOGAR', g, uuid(9049), { id: uuid(9142), versao: 1, motivo: 'Admissão fictícia não usada.' });
  assert.equal(rv.corpo.resposta, 'SUCESSO', JSON.stringify(rv.corpo));
  assert.equal((await contaDe(c.db, 'sub-gmail-seis')).bloqueada_em, null);
  for (const [email, motivo] of [[G.dup, 'CONTA_JA_EXISTE'], [G.seis, 'ADMISSAO_VIGENTE_EXISTENTE']]) {
    const r = await op(c, 'ACE.ADMISSAO.CONCEDER', g, uuid(9043 + motivo.length), { id: uuid(9143 + motivo.length), email, pessoa_id: P.DUP });
    assert.deepEqual([r.corpo.resposta, r.corpo.motivo], ['CONFLITO', motivo], email);
  }
  registrar({ suite: 'gmail', caso: 'M12-5 outra conta com o e-mail da admissão já usada', esperado: 'CONTA_NAO_ADMITIDA', obtido: outro.corpo.motivo, http: outro.status, conta_ou_sessao_criada: false });
}));

test('M12 prova 6: incluir um Gmail nos contatos de uma pessoa privilegiada não deixa a conta entrar nem assumir os perfis; o vínculo automático do Workspace não usa perfil', comGmail(async (c) => {
  const equipe = (await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' })).enviar; // pes.ADMINISTRADOR
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  const e1 = await op(c, 'PES.EMAIL.SALVAR', equipe, uuid(9051), { pessoa_id: P.GESTOR, endereco: G.intruso, tipo: 'OUTRO' });
  assert.equal(e1.corpo.resposta, 'SUCESSO', JSON.stringify(e1.corpo));
  const r = await gmail(c, 'sub-gmail-intruso', G.intruso);
  assert.deepEqual([r.status, r.corpo.motivo], [403, 'CONTA_NAO_ADMITIDA']);
  assert.equal(await contaDe(c.db, 'sub-gmail-intruso'), null);
  registrar({ suite: 'gmail', caso: 'M12-6 Gmail incluído em pes_emails de pessoa com ace.ADMINISTRADOR', esperado: 'CONTA_NAO_ADMITIDA, sem conta', obtido: r.corpo.motivo, http: r.status, conta_ou_sessao_criada: false });
}));

test('M12 prova 6b: um e-mail institucional incluído nos contatos de uma pessoa privilegiada vincula a conta Workspace sozinho, mas ela não usa os perfis até a equipe confirmar o vínculo', comGmail(async (c) => {
  const equipe = (await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' })).enviar; // pes.ADMINISTRADOR
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  // Workspace: o e-mail institucional incluído vincula sozinho (ACE-R07), mas
  // a conta AUTOMATICA não usa as atribuições da pessoa (VINCULO_NAO_CONFIRMADO).
  const e2 = await op(c, 'PES.EMAIL.SALVAR', equipe, uuid(9052), { pessoa_id: P.GESTOR, endereco: 'intruso@exemplo.invalid', tipo: 'INSTITUCIONAL' });
  assert.equal(e2.corpo.resposta, 'SUCESSO', JSON.stringify(e2.corpo));
  const ws = await entrar(c, { sub: 'sub-ws-intruso', email: 'intruso@exemplo.invalid' });
  assert.deepEqual([ws.status, ws.corpo.vinculacao], [200, 'AUTOMATICA']);
  const perfil = await op(c, 'ACE.ATRIBUICAO.CONCEDER', ws.enviar, uuid(9053), { id: uuid(9153), pessoa_id: P.DUP, modulo: 'ace', perfil: 'ADMINISTRADOR' });
  assert.deepEqual([perfil.status, perfil.corpo.motivo], [403, 'VINCULO_NAO_CONFIRMADO']);
  const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(9053));
  assert.deepEqual([e.operacao_codigo, e.motivo_codigo], ['ACE.ACESSO.NEGAR', 'VINCULO_NAO_CONFIRMADO']);
  assert.equal(await um(c.db, 'SELECT id FROM ace_atribuicoes WHERE id = ?1', uuid(9153)), null);
  registrar({ suite: 'gmail', caso: 'M12-6 conta Workspace vinculada pelo contato tenta usar perfil', operacao: 'ACE.ATRIBUICAO.CONCEDER', esperado: 'VINCULO_NAO_CONFIRMADO', obtido: perfil.corpo.motivo, http: perfil.status, gravou_negocio: false });
  // Confirmado pela equipe (MANUAL), o perfil vale.
  const conta = await contaDe(c.db, 'sub-ws-intruso');
  assert.equal((await op(c, 'ACE.IDENTIDADE.VINCULAR', (await gestor(c)), uuid(9054), { id: conta.id, pessoa_id: P.GESTOR, versao: conta.versao })).corpo.resposta, 'SUCESSO');
  const ws2 = await entrar(c, { sub: 'sub-ws-intruso', email: 'intruso@exemplo.invalid' });
  const ok = await op(c, 'ACE.ATRIBUICAO.CONCEDER', ws2.enviar, uuid(9056), { id: uuid(9156), pessoa_id: P.DUP, modulo: 'tst', perfil: 'LEITOR' });
  assert.equal(ok.corpo.resposta, 'SUCESSO', JSON.stringify(ok.corpo));
}));

test('M12 prova 7: admissão revogada ou conta bloqueada entre a checagem e o batch não abre sessão; revogação entre a preparação e a escrita impede a escrita, com a trilha', comGmail(async (c) => {
  const g = await gestor(c);
  // (a) Primeiro acesso; a admissão é revogada entre a checagem prévia e o batch.
  await admitir(c, g, uuid(9061), uuid(9161), G.seis, { pessoa_id: P.OUTRA });
  const { api, entre } = comMudancaAntesDoBatch(c);
  const antes = await contagens(c.db);
  entre.acao = () => c.db.prepare("UPDATE ace_admissoes SET revogada_em = ?1, motivo_revogacao = 'Revogação entre a checagem e o batch.' WHERE id = ?2").bind(AGORA, uuid(9161)).run();
  const t = await c.g.token({ iss: 'https://accounts.google.com', aud: ENV_P3.GOOGLE_CLIENTES, sub: 'sub-gmail-seis', email: G.seis, email_verified: true, iat: Math.floor(Date.parse(AGORA) / 1000) - 10, exp: Math.floor(Date.parse(AGORA) / 1000) + 3600 });
  const a = await pedir(api, 'POST', '/api/sessao', { corpo: { credencial: t } });
  assert.deepEqual([a.status, a.corpo.resposta, a.corpo.motivo, a.cookie], [403, 'NEGADO', 'CONTA_NAO_ADMITIDA', null], JSON.stringify(a.corpo));
  const depois = await contagens(c.db);
  assert.deepEqual([depois.identidades - antes.identidades, depois.sessoes - antes.sessoes, depois.eventos - antes.eventos, depois.recusadas - antes.recusadas], [0, 0, 0, 1]);
  assert.equal((await admissao(c.db, uuid(9161))).identidade_id, null);
  registrar({ suite: 'gmail', caso: 'M12-7 admissão revogada entre a checagem e o batch do primeiro acesso', esperado: 'CONTA_NAO_ADMITIDA no batch, sem conta nem sessão', obtido: a.corpo.motivo, http: a.status, conta_ou_sessao_criada: false });

  // (b) Conta Gmail que já entrou; bloqueada entre a checagem e o batch.
  await admitir(c, g, uuid(9062), uuid(9162), G.dup, { pessoa_id: P.DUP });
  assert.equal((await gmail(c, 'sub-gmail-dup', G.dup)).status, 200);
  const contaDup = await contaDe(c.db, 'sub-gmail-dup');
  const sessoesAntes = (await um(c.db, 'SELECT count(*) AS n FROM ace_sessoes')).n;
  entre.acao = () => c.db.prepare("UPDATE ace_identidades SET bloqueada_em = ?1, bloqueio_motivo = 'Bloqueio entre a checagem e o batch.' WHERE id = ?2").bind(AGORA, contaDup.id).run();
  const t2 = await c.g.token({ iss: 'https://accounts.google.com', aud: ENV_P3.GOOGLE_CLIENTES, sub: 'sub-gmail-dup', email: G.dup, email_verified: true, iat: Math.floor(Date.parse(AGORA) / 1000) - 10, exp: Math.floor(Date.parse(AGORA) / 1000) + 3600 });
  const b = await pedir(api, 'POST', '/api/sessao', { corpo: { credencial: t2 } });
  assert.deepEqual([b.status, b.corpo.motivo, b.cookie], [403, 'CONTA_BLOQUEADA', null]);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM ace_sessoes')).n, sessoesAntes);
  const eb = await um(c.db, "SELECT * FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR' ORDER BY seq DESC LIMIT 1");
  assert.deepEqual([eb.motivo_codigo, eb.ator_identidade_id, JSON.parse(eb.detalhe_json).operacao], ['CONTA_BLOQUEADA', contaDup.id, 'ACE.SESSAO.INICIAR']);
  registrar({ suite: 'gmail', caso: 'M12-7 conta Gmail bloqueada entre a checagem e o batch do login', esperado: 'CONTA_BLOQUEADA no batch, com evento', obtido: b.corpo.motivo, http: b.status, conta_ou_sessao_criada: false });

  // (c) Admissão já usada, revogada entre a preparação e a escrita: a
  // revogação bloqueia a conta e encerra a sessão; a escrita é negada no batch.
  await admitir(c, g, uuid(9063), uuid(9163), G.intruso, { pessoa_id: P.LEITOR });
  const sess = await gmail(c, 'sub-gmail-leitor', G.intruso);
  const contaL = await contaDe(c.db, 'sub-gmail-leitor');
  await conceder(c, g, uuid(9064), P.LEITOR, 'pes', 'ADMINISTRADOR');
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.LEITOR, contaL.id, AGORA).run();
  const versao = (await admissao(c.db, uuid(9163))).versao;
  entre.acao = async () => { const rv = await op(c, 'ACE.ADMISSAO.REVOGAR', g, uuid(9066), { id: uuid(9163), versao, motivo: 'Revogação fictícia entre a preparação e a escrita.' }); assert.equal(rv.corpo.resposta, 'SUCESSO', JSON.stringify(rv.corpo)); };
  const w = await op(c, 'PES.PESSOA.SALVAR', sess.enviar, uuid(9067), SALVAR(), ORIGEM_EQUIPE, api);
  assert.deepEqual([w.status, w.corpo.resposta, w.corpo.motivo], [403, 'NEGADO', 'CONTA_BLOQUEADA'], JSON.stringify(w.corpo));
  assert.equal((await um(c.db, 'SELECT nome FROM pes_pessoas WHERE id = ?1', P.OUTRA)).nome, 'Pessoa Ficticia Seis');
  const ew = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(9067));
  assert.deepEqual([ew.operacao_codigo, ew.motivo_codigo, ew.ator_identidade_id, JSON.parse(ew.detalhe_json).condicoes_falsas], ['ACE.ACESSO.NEGAR', 'CONTA_BLOQUEADA', contaL.id, ['conta_ativa', 'sessao_aberta']]);
  const revogada = await admissao(c.db, uuid(9163));
  const bloqueada = await contaDe(c.db, 'sub-gmail-leitor');
  assert.deepEqual([revogada.revogada_por_pessoa_id, bloqueada.bloqueada_em, bloqueada.bloqueio_motivo], [P.GESTOR, AGORA, 'Admissão revogada.']);
  assert.deepEqual(await sql(c.db, "SELECT motivo_encerramento FROM ace_sessoes WHERE identidade_id = ?1", contaL.id), [{ motivo_encerramento: 'BLOQUEIO' }]);
  const trilha = await sql(c.db, "SELECT a.tabela, a.campo, a.valor_omitido FROM aud_alteracoes AS a JOIN aud_eventos AS e ON e.seq = a.evento_seq WHERE e.execucao_id = ?1 ORDER BY a.id", uuid(9066));
  assert.deepEqual(trilha, [{ tabela: 'ace_admissoes', campo: 'revogada_em', valor_omitido: 0 }, { tabela: 'ace_admissoes', campo: 'motivo_revogacao', valor_omitido: 1 }, { tabela: 'ace_identidades', campo: 'bloqueada_em', valor_omitido: 0 }]);
  // Depois disso, o login também é recusado; readmitir é desbloquear.
  assert.equal((await gmail(c, 'sub-gmail-leitor', G.intruso)).corpo.motivo, 'CONTA_BLOQUEADA');
  registrar({ suite: 'gmail', caso: 'M12-7 admissão usada revogada entre a preparação e a escrita', operacao: 'PES.PESSOA.SALVAR', esperado: 'CONTA_BLOQUEADA no batch; sessão BLOQUEIO; trilha da revogação', obtido: w.corpo.motivo, http: w.status, gravou_negocio: false });
  // A admissão revogada antes do uso não volta: revogar de novo é conflito.
  const outra = await op(c, 'ACE.ADMISSAO.REVOGAR', g, uuid(9068), { id: uuid(9163), versao: versao + 1, motivo: 'Segunda revogação fictícia.' });
  assert.deepEqual([outra.corpo.resposta, outra.corpo.motivo], ['CONFLITO', 'VERSAO_SUPERADA']);
}));

test('M12 prova 8: a sessão do Gmail tem o mesmo cookie, a mesma proteção de origem, o prazo absoluto e o portal; o token do Gmail não serve ao adaptador', comGmail(async (c) => {
  const g = await gestor(c);
  await admitir(c, g, uuid(9071), uuid(9171), G.seis, { pessoa_id: P.OUTRA });
  const r = await gmail(c, 'sub-gmail-seis', G.seis, { origem: ORIGEM_ALUNO });
  assert.deepEqual([r.status, r.corpo.portal, r.corpo.expira_em], [200, 'ALUNO', mais(AGORA, 720 * MIN)]);
  const partes = r.cookie.split(';').map((s) => s.trim());
  assert.match(partes[0], /^__Host-gradip_sessao=[A-Za-z0-9_-]{43}$/);
  for (const x of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Strict']) assert.ok(partes.includes(x), x);
  const enviar = (exec, extra = {}) => pedir(c.api, 'POST', '/api/operacoes/TST.PEDIDO.ENVIAR', { corpo: { execucao_id: exec, dados: { id: uuid(exec.slice(-4) * 1 + 100), chave_envio: `chave-ficticia-${exec.slice(-4)}`, periodo: '20271' } }, cookie: r.enviar, origem: ORIGEM_ALUNO, ...extra });
  assert.equal((await enviar(uuid(9072))).corpo.resposta, 'SUCESSO');
  assert.deepEqual((await enviar(uuid(9073), { origem: ORIGEM_EQUIPE })).corpo, { erro: 'PORTAL_DIVERGENTE' });
  assert.deepEqual((await enviar(uuid(9074), { origem: 'https://atacante.invalid' })).corpo, { erro: 'ORIGEM_NAO_PERMITIDA' });
  assert.deepEqual((await enviar(uuid(9075), { semCsrf: true })).corpo, { erro: 'CABECALHO_AUSENTE' });
  await c.mover(mais(AGORA, 720 * MIN - 1));
  assert.equal((await enviar(uuid(9076))).corpo.resposta, 'SUCESSO');
  await c.mover(mais(AGORA, 720 * MIN));
  assert.deepEqual([(await enviar(uuid(9077))).corpo.motivo], ['SESSAO_INVALIDA']);
  registrar({ suite: 'gmail', caso: 'M12-8 sessão do Gmail: portal, origem, cabeçalho e prazo absoluto de 720 min', esperado: 'PORTAL_DIVERGENTE, ORIGEM_NAO_PERMITIDA, CABECALHO_AUSENTE, SESSAO_INVALIDA no fim', obtido: 'conforme', http: 403, conta_ou_sessao_criada: true });
  // Adaptador: o token de login do Gmail tem outro público; com o público do
  // adaptador, a conta não é a de execução registrada.
  await ligarAdaptador(c.db);
  const login = await adaptador(c, 'reservar', { execucao_id: uuid(9078) }, { email: G.seis, aud: ENV_P3.GOOGLE_CLIENTES });
  assert.deepEqual([login.status, login.corpo.erro], [401, 'CLIENTE_INCORRETO']);
  const pessoal = await adaptador(c, 'reservar', { execucao_id: uuid(9079) }, { email: G.seis });
  assert.deepEqual([pessoal.status, pessoal.corpo.resposta, pessoal.corpo.motivo], [403, 'NEGADO', 'CLIENTE_NAO_AUTORIZADO']);
  assert.equal((await adaptador(c, 'reservar', { execucao_id: uuid(9080) })).status, 200, 'a conta de execução registrada continua');
  registrar({ suite: 'gmail', caso: 'M12-8 token do Gmail na rota do adaptador', esperado: 'CLIENTE_INCORRETO e CLIENTE_NAO_AUTORIZADO', obtido: `${login.corpo.erro} e ${pessoal.corpo.motivo}`, http: pessoal.status, conta_ou_sessao_criada: false });
}));

test('M12: a incorporação de cadastro (DP-26) leva a admissão ainda não usada ao cadastro que fica', comGmail(async (c) => {
  const g = await gestor(c);
  await admitir(c, g, uuid(9081), uuid(9181), G.dup, { pessoa_id: P.DUP });
  const equipe = (await entrar(c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' })).enviar;
  await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
  const versao = (await um(c.db, 'SELECT versao FROM pes_pessoas WHERE id = ?1', P.DUP)).versao
  const inc = await op(c, 'PES.PESSOA.INCORPORAR', equipe, uuid(9082), { id: P.DUP, fica_id: P.ALUNO, versao, versao_fica: (await um(c.db, 'SELECT versao FROM pes_pessoas WHERE id = ?1', P.ALUNO)).versao });
  assert.equal(inc.corpo.resposta, 'SUCESSO', JSON.stringify(inc.corpo));
  assert.equal((await admissao(c.db, uuid(9181))).pessoa_id, P.ALUNO);
  const r = await gmail(c, 'sub-gmail-dup', G.dup);
  assert.equal(r.status, 200);
  assert.equal((await contaDe(c.db, 'sub-gmail-dup')).pessoa_id, P.ALUNO);
}));

test('M12 preparação da homologação: a admissão inicial do responsável (manutenção gerada fora do Git) e as receitas do Gmail pela API, sem e-mail nem token no relatório', comGmail(async (c) => {
  const dir = pastaTemporaria('admissao');
  try {
    const RESP = 'gradip_ficticio_responsavel@gmail.com';
    // Recusas do gerador: e-mail fora da regra, saída dentro do repositório, perfil malformado.
    for (const [args, erro] of [
      [{ email: 'Gradip_Ficticio@gmail.com', nome: 'X', saida: join(dir, 'a.sql') }, /E-mail inválido/],
      [{ email: 'gradip_ficticio@exemplo.invalid', nome: 'X', saida: join(dir, 'a.sql') }, /E-mail inválido/],
      [{ email: RESP, saida: join(dir, 'a.sql') }, /--nome/],
      [{ email: RESP, nome: 'X', perfis: ['ace'], saida: join(dir, 'a.sql') }, /Perfis/],
      [{ email: RESP, nome: 'X', saida: join(RAIZ, 'admissao.sql') }, /fora do repositório/],
    ]) assert.throws(() => gerarAdmissao(args), erro);
    let n = 9400;
    const { texto, ids } = gerarAdmissao({ email: RESP, nome: 'Responsavel Ficticio da Homologacao', saida: join(dir, 'admissao.sql'), novoUuid: () => uuid(++n) });
    await c.db.batch(instrucoesAdmissao(texto).map((s) => c.db.prepare(s)));
    // Rodar de novo é recusado pelo banco, e nada muda.
    const antes = await contagens(c.db);
    await assert.rejects(c.db.batch(instrucoesAdmissao(gerarAdmissao({ email: RESP, nome: 'Outro Nome', saida: join(dir, 'b.sql') }).texto).map((s) => c.db.prepare(s))), /UNIQUE/);
    assert.deepEqual(await contagens(c.db), antes);
    const ev = await um(c.db, "SELECT seq FROM aud_eventos WHERE operacao_codigo = 'AUD.MANUTENCAO.REGISTRAR' AND execucao_id = ?1", ids.evento);
    assert.deepEqual((await sql(c.db, 'SELECT tabela, campo, valor_omitido FROM aud_alteracoes WHERE evento_seq = ?1 ORDER BY id', ev.seq)).map((x) => `${x.tabela}.${x.campo}${x.valor_omitido ? '*' : ''}`), ['pes_pessoas.nome*', 'ace_admissoes.email*', 'ace_admissoes.pessoa_id', 'ace_atribuicoes.perfil_codigo', 'ace_atribuicoes.perfil_codigo', 'ace_atribuicoes.perfil_codigo']);
    assert.equal(JSON.stringify(await sql(c.db, 'SELECT * FROM aud_eventos')).includes(RESP), false);
    // As receitas, com o responsável (Gmail admitido) e uma conta Gmail de teste.
    const s = Math.floor(Date.parse(c.relogioW.agora) / 1000);
    const token = (cl) => c.g.token({ iss: 'https://accounts.google.com', aud: ENV_P3.GOOGLE_CLIENTES, email_verified: true, iat: s - 10, exp: s + 3600, ...cl });
    const credenciais = {
      gestor: { origem: ORIGEM_EQUIPE, token: await token({ sub: 'sub-gmail-responsavel', email: RESP }) },
      gmail_teste: { origem: ORIGEM_EQUIPE, token: await token({ sub: 'sub-gmail-teste', email: G.seis }) },
      gmail_outro: { origem: ORIGEM_EQUIPE, token: await token({ sub: 'sub-gmail-outro', email: G.intruso }) },
      workspace_outro: { origem: ORIGEM_EQUIPE, token: await token({ sub: 'sub-ws-outro', email: 'x@outro.invalid', hd: 'outro.invalid' }) },
    };
    let m = 9450;
    const novoUuid = () => uuid(++m);
    const clientes = () => Object.fromEntries(Object.entries(credenciais).map(([k, v]) => [k, criarCliente({ fetch: (req) => c.api.fetch(req), base: 'https://banco.exemplo.invalid', origem: v.origem, novoUuid })]));
    const recusas = await executarReceita({ receita: receita('p3_gmail_recusas.json'), clientes: clientes(), credenciais, novoUuid });
    assert.equal(recusas.aprovados, recusas.total, JSON.stringify(recusas.passos.filter((p) => !p.ok)));
    const entrada = await pedir(c.api, 'POST', '/api/sessao', { corpo: { credencial: await token({ sub: 'sub-gmail-responsavel', email: RESP }) } });
    assert.equal(entrada.status, 200, JSON.stringify(entrada.corpo));
    const responsavel = await contaDe(c.db, 'sub-gmail-responsavel');
    await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(ids.pessoa, responsavel.id, AGORA).run();
    const fluxo = await executarReceita({ receita: receita('p3_gmail.json'), clientes: clientes(), credenciais, valores: { GMAIL_TESTE: G.seis }, novoUuid });
    assert.equal(fluxo.aprovados, fluxo.total, JSON.stringify(fluxo.passos.filter((p) => !p.ok)));
    const conta = await contaDe(c.db, 'sub-gmail-responsavel');
    assert.deepEqual([conta.pessoa_id, conta.vinculacao], [ids.pessoa, 'MANUAL']);
    assert.equal((await admissao(c.db, ids.admissao)).identidade_id, conta.id);
    const relatorio = JSON.stringify([recusas, fluxo]);
    for (const v of Object.values(credenciais)) assert.equal(relatorio.includes(v.token), false);
    for (const e of [RESP, G.seis, '__Host-']) assert.equal(relatorio.includes(e), false, e);
    registrar({ suite: 'gmail', caso: 'M12 admissão inicial gerada e receitas p3_gmail e p3_gmail_recusas', esperado: 'todos os passos com o resultado esperado; sem e-mail nem token no relatório', obtido: `${fluxo.aprovados}/${fluxo.total} e ${recusas.aprovados}/${recusas.total}` });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}));
