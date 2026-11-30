// Mandato 10, achado P3-NB-03: a preparação da homologação, validada no
// local. A configuração gerada fora do Git tem o alvo conferido (UUID e conta
// da prova do criar_d1.mjs) e um endereço (workers.dev ou domínio), e passa
// no `wrangler deploy --dry-run` (sem envio). O cliente de ensaio exerce as
// receitas pela API do Worker no D1 local com o Google fictício. Os públicos
// do login e do adaptador não podem coincidir. Nada sai da máquina.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { cenarioP3, claims, adaptador, ligarAdaptador, ORIGEM_EQUIPE, ENV_P3, CLIENTE_OAUTH } from './apoio/p3.mjs';
import { P, uuid, um } from './apoio/cenario.mjs';
import { RAIZ, WRANGLER_BIN, AMBIENTE_WRANGLER, pastaTemporaria } from './apoio/d1_local.mjs';
import { gerar, lerJsonc } from '../../docs/banco/homologacao/p3_configuracao.mjs';
import { criarCliente, executarReceita } from '../../docs/banco/homologacao/cliente_ensaio.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const PROVA = { conta_esperada: '0123456789abcdef0123456789abcdef', nome: 'gradip-homologacao', id: '12345678-1234-4123-8123-123456789abc' };
const receita = (n) => JSON.parse(readFileSync(join(RAIZ, 'docs', 'banco', 'homologacao', 'receitas', n), 'utf8'));

test('P3-NB-03: configuração de homologação gerada fora do Git com o alvo da prova e o endereço escolhido; recusas; o deploy --dry-run local aceita', () => {
  const dir = pastaTemporaria('configuracao');
  try {
    const w = gerar({ prova: PROVA, subdominio: 'conta-ficticia', saida: join(dir, 'w.jsonc') });
    assert.equal(w.url, 'https://gradip-banco-homologacao.conta-ficticia.workers.dev');
    assert.deepEqual([w.cfg.account_id, w.cfg.env.homologacao.workers_dev, w.cfg.env.homologacao.d1_databases[0].database_id, w.cfg.env.homologacao.routes], [PROVA.conta_esperada, true, PROVA.id, undefined]);
    const d = gerar({ prova: PROVA, dominio: 'banco-homologacao.exemplo.invalid', saida: join(dir, 'd.jsonc') });
    assert.deepEqual([d.url, d.cfg.env.homologacao.workers_dev, d.cfg.env.homologacao.routes], ['https://banco-homologacao.exemplo.invalid', false, [{ pattern: 'banco-homologacao.exemplo.invalid', custom_domain: true }]]);
    // A configuração do repositório continua sem endereço e com UUID fictício.
    const repo = lerJsonc(readFileSync(join(RAIZ, 'wrangler.banco.jsonc'), 'utf8'));
    assert.deepEqual([repo.env.homologacao.workers_dev, repo.env.homologacao.routes, repo.env.homologacao.d1_databases[0].database_id], [false, undefined, '00000000-0000-4000-8000-0000000000d3']);
    const recusas = [
      [{ prova: { ...PROVA, id: '00000000-0000-4000-8000-0000000000d3' }, subdominio: 'x', saida: join(dir, 'a') }, /UUID real/],
      [{ prova: { ...PROVA, nome: 'outro-banco' }, subdominio: 'x', saida: join(dir, 'a') }, /gradip-homologacao/],
      [{ prova: PROVA, saida: join(dir, 'a') }, /Escolha um alvo/],
      [{ prova: PROVA, subdominio: 'x', dominio: 'a.exemplo.invalid', saida: join(dir, 'a') }, /Escolha um alvo/],
      [{ prova: PROVA, subdominio: 'x', saida: join(RAIZ, 'wrangler.homologacao.jsonc') }, /fora do repositório/],
    ];
    for (const [args, erro] of recusas) assert.throws(() => gerar(args), erro);
    writeFileSync(join(dir, 'w.jsonc'), w.texto);
    const r = spawnSync(process.execPath, [WRANGLER_BIN, 'deploy', '--env', 'homologacao', '--config', join(dir, 'w.jsonc'), '--dry-run', '--outdir', join(dir, 'saida')], { cwd: dir, env: { ...AMBIENTE_WRANGLER, WRANGLER_LOG_PATH: join(dir, 'logs') }, encoding: 'utf8', timeout: 300000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /env\.BANCO \(gradip-homologacao\)/);
    assert.match(r.stdout, /--dry-run: exiting now/);
    registrar({ suite: 'ensaio', caso: 'P3-NB-03 configuração gerada e deploy --dry-run', esperado: 'WORKER_URL definido, alvo da prova, dry-run aceito, 5 recusas', obtido: `${w.url}, dry-run ${r.status}` });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('P3-NB-03: o cliente de ensaio exerce as receitas (H-20, H-21, H-10 e o passo 2.5) pela API, com cookie e cabeçalhos de página, sem token no relatório', async () => {
  const c = await cenarioP3();
  try {
    await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'int', 'ADMINISTRADOR', ?3, ?3, ?2)").bind(uuid(8000), P.GESTOR, c.relogioW.agora).run();
    const token = async (sub, email) => c.g.token(claims(c.relogioW.agora, { sub, email }));
    const credenciais = { gestor: { origem: ORIGEM_EQUIPE, token: await token('sub-ficticio-3', 'tres@exemplo.invalid') }, servidor: { origem: ORIGEM_EQUIPE, token: await token('sub-ficticio-5', 'cinco@exemplo.invalid') } };
    let n = 8100;
    const novoUuid = () => uuid(++n);
    const clientes = () => Object.fromEntries(Object.entries(credenciais).map(([k, v]) => [k, criarCliente({ fetch: (req) => c.api.fetch(req), base: 'https://banco.exemplo.invalid', origem: v.origem, novoUuid })]));
    const acesso = await executarReceita({ receita: receita('p3_acesso.json'), clientes: clientes(), credenciais, valores: { PESSOA_SERVIDOR: P.LEITOR }, novoUuid });
    assert.equal(acesso.aprovados, acesso.total, JSON.stringify(acesso.passos.filter((p) => !p.ok)));
    const adapt = await executarReceita({ receita: receita('p3_cliente_adaptador.json'), clientes: clientes(), credenciais, valores: { CONTA_EXECUCAO: 'execucao@exemplo.invalid' }, novoUuid });
    assert.equal(adapt.aprovados, adapt.total, JSON.stringify(adapt.passos.filter((p) => !p.ok)));
    assert.equal((await um(c.db, "SELECT conta_execucao FROM int_clientes WHERE codigo = 'ADAPTADOR_WORKSPACE'")).conta_execucao, 'execucao@exemplo.invalid');
    assert.equal((await adaptador(c, 'reservar', { execucao_id: uuid(8199) })).status, 200, 'o adaptador entra depois do passo 2.5');
    const texto = JSON.stringify([acesso, adapt]);
    for (const v of Object.values(credenciais)) assert.equal(texto.includes(v.token), false);
    assert.equal(texto.includes('__Host-'), false);
    registrar({ suite: 'ensaio', caso: 'P3-NB-03 cliente de ensaio com as receitas', esperado: 'todos os passos com o resultado esperado; sem token no relatório', obtido: `${acesso.aprovados}/${acesso.total} e ${adapt.aprovados}/${adapt.total}` });
  } finally { await c.fechar(); }
});

test('P3-NB-03: o mesmo público no login dos portais e no adaptador é erro de configuração; as duas entradas falham fechadas', async () => {
  const c = await cenarioP3({ env: { ...ENV_P3, ADAPTADOR_AUDIENCIAS: `outro.apps.googleusercontent.invalid,${CLIENTE_OAUTH}` } });
  try {
    await ligarAdaptador(c.db);
    const credencial = await c.g.token(claims(c.relogioW.agora, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' }));
    const r = await c.api.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'POST', headers: { origin: ORIGEM_EQUIPE, 'x-gradip-requisicao': '1', 'content-type': 'application/json' }, body: JSON.stringify({ credencial }) }));
    assert.deepEqual([r.status, (await r.json()).erro], [500, 'CONFIGURACAO_INVALIDA']);
    const a = await adaptador(c, 'reservar', { execucao_id: uuid(8200) }, { aud: CLIENTE_OAUTH });
    assert.deepEqual([a.status, a.corpo.erro], [500, 'CONFIGURACAO_INVALIDA']);
    assert.equal((await um(c.db, 'SELECT count(*) AS n FROM ace_sessoes WHERE criada_em = ?1', c.relogioW.agora)).n, 0);
    registrar({ suite: 'ensaio', caso: 'P3-NB-03 públicos iguais no login e no adaptador', esperado: '500 CONFIGURACAO_INVALIDA nas duas entradas', obtido: `${r.status} e ${a.status}` });
  } finally { await c.fechar(); }
});

test('P3-NB-03: a página de login do ensaio não traz ID de cliente nem envia o token a lugar nenhum', () => {
  const html = readFileSync(join(RAIZ, 'docs', 'banco', 'homologacao', 'login_ensaio.html'), 'utf8');
  assert.match(html, /accounts\.google\.com\/gsi\/client/);
  assert.equal(/apps\.googleusercontent\.com['"]/.test(html), false);
  assert.equal(/fetch\(|XMLHttpRequest|localStorage|sessionStorage|document\.cookie/.test(html), false);
});
