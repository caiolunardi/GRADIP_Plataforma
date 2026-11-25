// Testes negativos das três correções da revisão do PR #25:
//  (1) modo consulta/plano nunca alcança escrita (estrutural);
//  (2) autorização não clonável, de uso único e amarrada ao alvo conferido;
//  (3) falha de caso propaga para resultado_geral FAIL e exit code != 0,
//      com a limpeza executada mesmo assim.
// Tudo local: D1 Miniflare, "wrangler" espião, dados fictícios, sem rede.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { configTeste, provaFicticia, cenarioLocal, tmp, RAIZ, exemplo } from './apoio.mjs';
import * as b1 from '../lotes/b1.mjs';
import { d1Local, d1Remoto, somenteLeitura } from '../nucleo/d1.mjs';
import { rodarLote, veredito, codigoDeSaida } from '../nucleo/fluxo.mjs';
import { exigirSomenteLeitura } from '../nucleo/sql.mjs';
import { autorizar, reconferirAlvo, consumirAutorizacao, autorizacaoValida } from '../nucleo/guardas.mjs';
import { principal } from '../executar.mjs';

const GIT = process.env.GRADIP_PRODUTO_GIT;
if (!GIT) throw new Error('GRADIP_PRODUTO_GIT ausente (checkout git do produto 5c8376c)');
const PRE_OK = async () => ({ codigo: 0, saida: { preflight_p3: 'JA_APLICADA' } });
const recusa = (motivo) => (e) => { assert.equal(e.motivo, motivo); return true; };
const real = (m = (x) => x) => configTeste((x) => { x.ficticio = false; x.lotes_autorizados = ['B1', 'B4', 'B5']; x.produto.checkout = GIT; x.apps_script.projeto_confirmado_por_prova = true; return m(x) ?? x; });
const envelope = (linhas) => JSON.stringify([{ results: linhas, success: true, meta: {} }]);
const espiao = (responder = () => envelope([{ n: 1 }])) => { const ch = []; const f = (bin, args, o) => { ch.push({ args }); return { status: 0, stdout: responder(args), stderr: '' }; }; f.chamadas = ch; return f; };
const comando = (args) => args[args.indexOf('--command') + 1] ?? '';
const escreveu = (ch) => ch.some((c) => c.args.includes('--file') || c.args.includes('--yes'));
const contar = async (db, t) => (await db.prepare(`SELECT count(*) n FROM ${t}`).first()).n;

// ---------------------------------------------------------------- (1) consulta
test('consulta: exigirSomenteLeitura recusa toda forma de SQL mutante e aceita só leitura', () => {
  for (const sql of ['SELECT 1', "SELECT 'DELETE FROM x; DROP TABLE y' t", 'WITH a AS (SELECT 1 n) SELECT n FROM a', 'SELECT replace(nome,1,2) FROM pes_pessoas', 'PRAGMA foreign_key_check', 'SELECT * FROM "update"', 'SELECT 1;']) assert.equal(exigirSomenteLeitura(sql), sql);
  const mutantes = ['INSERT INTO t VALUES(1)', 'insert into t values(1)', 'UPDATE t SET a=1', 'DELETE FROM t', 'REPLACE INTO t VALUES(1)', 'WITH a AS (SELECT 1) INSERT INTO t SELECT * FROM a',
    'WITH a AS (SELECT 1) DELETE FROM t', 'DROP TABLE t', 'CREATE TABLE z(a)', 'ALTER TABLE t ADD c', "ATTACH DATABASE 'x' AS y", 'PRAGMA foreign_keys=OFF', 'PRAGMA writable_schema=1', 'VACUUM', 'BEGIN', 'SAVEPOINT s'];
  for (const sql of mutantes) assert.throws(() => exigirSomenteLeitura(sql), recusa('CONSULTA_MUTANTE_RECUSADA'), sql);
  for (const sql of ['SELECT 1; DELETE FROM t', 'SELECT 1 /* x */; UPDATE t SET a=1', "SELECT 'a", 'SELECT 1;\nINSERT INTO t VALUES(1)']) assert.throws(() => exigirSomenteLeitura(sql), recusa('CONSULTA_COM_MAIS_DE_UMA_INSTRUCAO'), sql);
});

test('consulta: adaptador local não escreve por consultar(); sem {escrita:true} aplicar recusa; visão somente leitura não tem marcador/exportar', async () => {
  const config = configTeste();
  const { c } = await cenarioLocal(config);
  try {
    const antes = await contar(c.db, 'aud_eventos');
    const leitura = d1Local(c.db);
    await assert.rejects(leitura.consultar('DELETE FROM aud_eventos'), recusa('CONSULTA_MUTANTE_RECUSADA'));
    await assert.rejects(leitura.consultar("SELECT 1; INSERT INTO pes_pessoas(id) VALUES('x')"), recusa('CONSULTA_COM_MAIS_DE_UMA_INSTRUCAO'));
    await assert.rejects(leitura.aplicar("UPDATE ace_sessoes SET encerrada_em='x';\n"), recusa('ESCRITA_NAO_HABILITADA_NO_ADAPTADOR'));
    const vis = somenteLeitura(d1Local(c.db, { escrita: true }));
    await assert.rejects(vis.aplicar('SELECT 1;\n'), recusa('ESCRITA_EM_MODO_CONSULTA'));
    await assert.rejects(vis.consultar('DELETE FROM aud_eventos'), recusa('CONSULTA_MUTANTE_RECUSADA'));
    assert.equal(vis.marcador, undefined); assert.equal(vis.exportar, undefined);
    assert.throws(() => { vis.aplicar = async () => ({}); }, TypeError, 'visão congelada');
    assert.equal(await contar(c.db, 'aud_eventos'), antes, 'nada foi escrito');
  } finally { await c.fechar(); }
});

test('consulta: --apenas-conferir com lote que tenta escrever é recusado no adaptador, banco intacto, FAIL', async () => {
  const config = configTeste();
  const { c, amb } = await cenarioLocal(config);
  try {
    const dir = join(config.saidas, 'B1');
    // Deixa a fixture CARREGADA (execução interrompida, limpeza neutra).
    const semLimpar = { ...b1, limpeza: () => 'SELECT 1;\n', avaliarLimpeza: () => true, executar: async () => { const e = new Error('x'); e.motivo = 'PARADA_DO_TESTE'; throw e; } };
    await rodarLote({ lote: semLimpar, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: amb });
    const sessoes = await contar(c.db, 'ace_sessoes'); const eventos = await contar(c.db, 'aud_eventos');
    // Mesmo com o adaptador de escrita entregue, o modo consulta só enxerga a visão somente leitura.
    const malicioso = { ...b1, consultasFecho: (p) => [...b1.consultasFecho(p), "UPDATE ace_sessoes SET encerrada_em='2026-01-01T00:00:00.000Z'"], limpeza: () => "DELETE FROM aud_eventos;\n" };
    const r = await rodarLote({ lote: malicioso, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: amb, apenasConferir: true });
    assert.equal(r.erro_original, 'CONSULTA_MUTANTE_RECUSADA'); assert.equal(r.limpeza, 'NAO_NECESSARIA');
    assert.equal(r.resultado_geral, 'FAIL'); assert.notEqual(codigoDeSaida(r), 0);
    const tentaAplicar = { ...b1, consultaEstado: () => 'DELETE FROM ace_sessoes' };
    const r2 = await rodarLote({ lote: tentaAplicar, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: amb, apenasConferir: true });
    assert.equal(r2.erro_original, 'CONSULTA_MUTANTE_RECUSADA'); assert.equal(r2.resultado_geral, 'FAIL');
    assert.equal(await contar(c.db, 'ace_sessoes'), sessoes); assert.equal(await contar(c.db, 'aud_eventos'), eventos);
    assert.equal((await c.db.prepare('SELECT count(*) n FROM ace_sessoes WHERE encerrada_em IS NOT NULL AND identidade_id=?1').bind(config.identidade_teste.identidade_id).first()).n, 0);
  } finally { await c.fechar(); }
});

test('consulta (CLI): --apenas-conferir não emite autorização de ESCRITA, não lê catálogo para escrever e nunca chama wrangler com --file/--yes; plano não chama nada', async () => {
  const c = real(); provaFicticia(c);
  const arq = join(tmp('p3x-cli-'), 'config.json'); writeFileSync(arq, JSON.stringify(c));
  const chamar = espiao(() => envelope([{}]));
  const r = await principal(['--config', arq, '--lote', 'B1', '--executar', '--apenas-conferir'], { chamar, conferirPreflight: PRE_OK, informar: () => {} });
  assert.equal(r.erro_original, 'ESTADO_REMOTO_INVALIDO'); assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
  assert.ok(chamar.chamadas.length >= 1);
  assert.ok(!escreveu(chamar.chamadas), 'nenhuma importação');
  assert.ok(!chamar.chamadas.some((x) => x.args.includes('time-travel') || x.args.includes('export')), 'sem bookmark/export em consulta');
  assert.ok(!chamar.chamadas.some((x) => comando(x.args).includes('retrato')), 'catálogo de escrita não lido');
  assert.ok(chamar.chamadas.every((x) => /^\s*(SELECT|WITH)/i.test(comando(x.args))));
  const plano = espiao();
  const p = await principal(['--config', arq, '--lote', 'B1'], { chamar: plano, conferirPreflight: async () => { throw new Error('nao'); } });
  assert.equal(p.modo, 'PLANO'); assert.equal(plano.chamadas.length, 0); assert.equal(codigoDeSaida(p), 0);
});

test('consulta (remoto): consultar() com SQL mutante é recusado antes de chamar o wrangler', async () => {
  const c = real(); provaFicticia(c);
  const chamar = espiao();
  const d1 = await d1Remoto({ config: c, lote: 'B1', autorizacao: await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK }), saidas: tmp(), chamar });
  await assert.rejects(d1.consultar('DELETE FROM aud_eventos'), recusa('CONSULTA_MUTANTE_RECUSADA'));
  await assert.rejects(d1.consultar('SELECT 1; DROP TABLE x'), recusa('CONSULTA_COM_MAIS_DE_UMA_INSTRUCAO'));
  await assert.rejects(somenteLeitura(d1).aplicar('SELECT 1;\n'), recusa('ESCRITA_EM_MODO_CONSULTA'));
  assert.equal(chamar.chamadas.length, 0);
});

// ----------------------------------------------------------- (2) autorização
test('autorização: cópia, clone, protótipo e reconstrução por JSON são recusados; não serializa', async () => {
  const c = real(); provaFicticia(c);
  const a = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  assert.throws(() => JSON.stringify(a), recusa('AUTORIZACAO_NAO_SERIALIZAVEL'));
  assert.equal(Object.getOwnPropertySymbols(a).length, 0, 'nenhum selo copiável no objeto');
  const copias = [{ ...a }, Object.assign({}, a), Object.create(a), structuredClone(a), JSON.parse(JSON.stringify({ nivel: a.nivel, lote: a.lote, alvo_digest: a.alvo_digest, provas: a.provas }))];
  const chamar = espiao();
  for (const x of copias) {
    assert.throws(() => consumirAutorizacao(x, { config: c, lote: 'B1', nivel: 'LEITURA' }), recusa('AUTORIZACAO_INVALIDA_OU_COPIADA'));
    await assert.rejects(d1Remoto({ config: c, lote: 'B1', autorizacao: x, saidas: tmp(), chamar }), recusa('AUTORIZACAO_INVALIDA_OU_COPIADA'));
  }
  assert.equal(chamar.chamadas.length, 0);
  // Outra execução (outro processo) não reconhece nada desta: o registro vive só em memória.
  const filho = spawnSync(process.execPath, ['--input-type=module', '-e', `import { consumirAutorizacao } from ${JSON.stringify(pathToFileURL(join(RAIZ, 'nucleo', 'guardas.mjs')).href)}; try { consumirAutorizacao(${JSON.stringify({ nivel: a.nivel, lote: a.lote, alvo_digest: a.alvo_digest })}, {}); console.log('ACEITOU'); } catch (e) { console.log(e.motivo); }`], { encoding: 'utf8' });
  assert.equal(filho.stdout.trim(), 'AUTORIZACAO_INVALIDA_OU_COPIADA');
});

test('autorização: uso único; outro lote; outro alvo; catálogo lido de outro alvo', async () => {
  const c = real(); provaFicticia(c);
  const chamar = espiao();
  const a = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  await d1Remoto({ config: c, lote: 'B1', autorizacao: a, saidas: tmp(), chamar });
  await assert.rejects(d1Remoto({ config: c, lote: 'B1', autorizacao: a, saidas: tmp(), chamar }), recusa('AUTORIZACAO_JA_USADA'));
  const b = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  await assert.rejects(d1Remoto({ config: c, lote: 'B4', autorizacao: b, saidas: tmp(), chamar }), recusa('AUTORIZACAO_DE_OUTRO_LOTE'));
  const outro = real((x) => { x.alvo.d1_uuid = '00000000-0000-4000-8000-0000000000f2'; }); provaFicticia(outro);
  const d = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  await assert.rejects(d1Remoto({ config: outro, lote: 'B1', autorizacao: d, saidas: tmp(), chamar }), recusa('ALVO_DIFERENTE_DA_AUTORIZACAO'));
  const leOutro = await d1Remoto({ config: outro, lote: 'B1', autorizacao: await autorizar({ config: outro, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK }), saidas: tmp(), chamar });
  await assert.rejects(autorizar({ config: c, lote: 'B1', executar: true, nivel: 'ESCRITA', conferirPreflight: PRE_OK, d1Leitura: leOutro }), recusa('CATALOGO_LIDO_DE_OUTRO_ALVO'));
  await assert.rejects(autorizar({ config: c, lote: 'B1', executar: true, nivel: 'TUDO', conferirPreflight: PRE_OK }), recusa('NIVEL_DE_AUTORIZACAO_INVALIDO'));
  assert.ok(!escreveu(chamar.chamadas));
});

test('autorização: alvo alterado depois da conferência revoga; escrita recusada no ponto de escrita; config imutável', async () => {
  // Catálogo verdadeiro vem de um D1 local do produto, servido pelo espião.
  const local = configTeste();
  const { c: cen } = await cenarioLocal(local);
  try {
    const { CONSULTA_RETRATO, CONSULTA_FK } = await import(pathToFileURL(join(GIT, 'docs', 'banco', 'ferramentas', 'migracoes.mjs')).href);
    // O cenário de teste do produto acrescenta 3 objetos só de teste; fora deles, o esquema é o das migrations.
    for (const x of ['DROP TRIGGER teste_relogio_na_marca', 'DROP TABLE tst_pedidos', 'DROP TABLE teste_relogio']) await cen.db.prepare(x).run();
    const retrato = (await cen.db.prepare(CONSULTA_RETRATO).all()).results;
    const fk = (await cen.db.prepare(CONSULTA_FK).all()).results;
    const chamar = espiao((args) => { const s = comando(args); return s.includes('foreign_key_check') ? envelope(fk) : s.includes("'catalogo'") ? envelope(retrato) : envelope([{ n: 1 }]); });
    const c = real(); provaFicticia(c);
    assert.throws(() => { c.alvo.d1_uuid = '00000000-0000-4000-8000-0000000000f3'; }, TypeError, 'config congelada em profundidade');
    const leitura = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
    const d1Leitura = await d1Remoto({ config: c, lote: 'B1', autorizacao: leitura, saidas: tmp(), chamar });
    const escrita = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'ESCRITA', conferirPreflight: PRE_OK, d1Leitura });
    assert.equal(escrita.provas.catalogo.catalogo, '5/5');
    const d1 = await d1Remoto({ config: c, lote: 'B1', autorizacao: escrita, saidas: tmp(), chamar });
    await reconferirAlvo(escrita, c); // alvo intacto: passa
    // Prova privada trocada depois da conferência (outro UUID na prova).
    provaFicticia(c, { id: '00000000-0000-4000-8000-0000000000f4' });
    await assert.rejects(reconferirAlvo(escrita, c), recusa('ALVO_MUDOU_APOS_CONFERENCIA'));
    assert.equal(autorizacaoValida(escrita), false);
    await assert.rejects(d1.aplicar('SELECT 1;\n'), recusa('AUTORIZACAO_REVOGADA'));
    // Ponto de escrita sozinho também pega a mudança (sem reconferência prévia).
    provaFicticia(c);
    const l2 = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
    const e2 = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'ESCRITA', conferirPreflight: PRE_OK, d1Leitura: await d1Remoto({ config: c, lote: 'B1', autorizacao: l2, saidas: tmp(), chamar }) });
    const d2 = await d1Remoto({ config: c, lote: 'B1', autorizacao: e2, saidas: tmp(), chamar });
    writeFileSync(c.prova_privada.allowlist, JSON.stringify([...c.caixas_permitidas, 'outra@exemplo.invalid']));
    await assert.rejects(d2.aplicar('SELECT 1;\n'), recusa('ALVO_MUDOU_APOS_CONFERENCIA'));
    await assert.rejects(d2.consultar('SELECT 1'), recusa('AUTORIZACAO_REVOGADA'));
    assert.ok(!escreveu(chamar.chamadas), 'nenhuma importação chegou ao wrangler');
  } finally { await cen.fechar(); }
});

// ------------------------------------------------------- (3) falhas e saída
test('falhas: veredito só dá PASS com todos os casos executados OK; FAIL/ERRO/ausente/pendente/limpeza falha dão FAIL', () => {
  const base = { situacao: 'CONFERIDA', erro_original: null, erro_limpeza: null, limpeza: 'CONFIRMADA' };
  const ok = (k) => ({ criterio: k, status: 'LOCAL_OK' });
  const v = (s, crit = ['H-1', 'H-2']) => veredito({ ...base, ...s }, crit);
  assert.equal(v({ casos: [ok('H-1'), ok('H-2')] }).resultado_geral, 'PASS');
  assert.equal(v({ casos: [ok('H-1'), ok('H-2'), { criterio: 'H-3', status: 'NAO_EXECUTADO_ROTEIRO' }] }, ['H-1', 'H-2', 'H-3']).resultado_geral, 'PASS');
  const falhas = [
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'LOCAL_FALHA' }] }, 'H-2:LOCAL_FALHA'],
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'DIVERGENTE' }] }, 'H-2:DIVERGENTE'],
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'ERRO' }] }, 'H-2:ERRO'],
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'PENDENTE' }] }, 'H-2:PENDENTE'],
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA' }] }, 'H-2:PARCIAL_D1_CONFERIDO_AGUARDA_EVIDENCIA_EXTERNA'],
    [{ casos: [ok('H-1'), { criterio: 'H-2', status: 'QUALQUER_OUTRO' }] }, 'H-2:QUALQUER_OUTRO'],
    [{ casos: [ok('H-1')] }, 'CASO_AUSENTE:H-2'],
    [{ casos: [ok('H-1'), { criterio: 'H-2' }] }, 'CASO_MALFORMADO'],
    [{ casos: [] }, 'SEM_CASOS'],
    [{ casos: null }, 'SEM_CASOS'],
    [{ casos: [{ criterio: 'H-1', status: 'NAO_EXECUTADO_ROTEIRO' }, { criterio: 'H-2', status: 'NAO_EXECUTADO_ROTEIRO' }] }, 'NENHUM_CASO_EXECUTADO'],
    [{ casos: [ok('H-1'), ok('H-2')], erro_limpeza: 'X', limpeza: 'FALHOU' }, 'LIMPEZA:X'],
    [{ casos: [ok('H-1'), ok('H-2')], erro_original: 'Y' }, 'ERRO:Y'],
    [{ casos: null, situacao: 'INTERROMPIDA', erro_original: 'Z' }, 'SITUACAO:INTERROMPIDA'],
    [{ casos: null, situacao: 'AGUARDANDO_PASSO_EXTERNO', limpeza: 'ADIADA_ATE_O_PASSO_EXTERNO' }, 'SITUACAO:AGUARDANDO_PASSO_EXTERNO'],
  ];
  for (const [s, motivo] of falhas) { const r = v(s); assert.equal(r.resultado_geral, 'FAIL', motivo); assert.ok(r.motivos_fail.includes(motivo), `${motivo}: ${r.motivos_fail}`); }
  assert.equal(codigoDeSaida({ modo: 'PLANO' }), 0);
  assert.equal(codigoDeSaida({ resultado_geral: 'PASS' }), 0);
  assert.equal(codigoDeSaida({ resultado_geral: 'PASS', erro_limpeza: 'X' }), 2);
  assert.equal(codigoDeSaida({ resultado_geral: 'FAIL' }), 2);
  assert.equal(codigoDeSaida({ resultado_geral: 'FAIL', situacao: 'AGUARDANDO_PASSO_EXTERNO' }), 3);
  assert.equal(codigoDeSaida({}), 2, 'sem veredito não é PASS');
  assert.equal(codigoDeSaida(undefined), 2);
});

test('falhas (processo): o CLI sai 0 só no plano; recusa sai 1; o exit vem de codigoDeSaida', () => {
  const d = tmp('p3x-exit-'); const arq = join(d, 'c.json'); const c = exemplo(); c.produto.checkout = d; writeFileSync(arq, JSON.stringify(c));
  const cli = (args) => spawnSync(process.execPath, [join(RAIZ, 'executar.mjs'), ...args], { encoding: 'utf8' });
  assert.equal(cli(['--config', arq, '--lote', 'B1']).status, 0);
  const r = cli(['--config', arq, '--lote', 'B1', '--executar']);
  assert.equal(r.status, 1); assert.equal(JSON.parse(r.stdout).recusa, 'CONFIG_FICTICIA_NAO_EXECUTA');
  assert.equal(cli(['--config', join(d, 'nao.json'), '--lote', 'B1']).status, 1);
  assert.match(readFileSync(join(RAIZ, 'executar.mjs'), 'utf8'), /process\.exitCode = codigoDeSaida\(r\)/);
});

test('falhas (fluxo): erro na conferência dá FAIL, exit 2 e a limpeza roda e é confirmada; falha da limpeza não apaga o erro original', async () => {
  const config = configTeste();
  const { c, amb } = await cenarioLocal(config);
  try {
    const dir = join(config.saidas, 'B1');
    const quebrado = { ...b1, avaliarFecho: () => { const e = new Error('x'); e.motivo = 'FECHO_QUEBRADO_NO_TESTE'; throw e; } };
    const r = await rodarLote({ lote: quebrado, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: { ...amb } });
    assert.equal(r.erro_original, 'FECHO_QUEBRADO_NO_TESTE'); assert.equal(r.limpeza, 'CONFIRMADA'); assert.equal(r.erro_limpeza, null);
    assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
    assert.equal((await c.db.prepare("SELECT count(*) n FROM ace_sessoes WHERE identidade_id=?1 AND encerrada_em IS NULL").bind(config.identidade_teste.identidade_id).first()).n, 0, 'sessões sintéticas encerradas');
    const arquivo = readdirSync(dir).find((f) => /^resultado-t\d+\.json$/.test(f));
    assert.equal(JSON.parse(readFileSync(join(dir, arquivo), 'utf8')).resultado_geral, 'FAIL');
  } finally { await c.fechar(); }
  const config2 = configTeste();
  const L = await cenarioLocal(config2);
  try {
    const dir = join(config2.saidas, 'B1');
    const limpezaRuim = { ...b1, limpeza: () => "SELECT json_extract('nao json','$');\n" };
    const r = await rodarLote({ lote: limpezaRuim, config: config2, dir, d1: d1Local(L.c.db, { escrita: true }), ambiente: { ...L.amb, http: async () => { const e = new Error('x'); e.motivo = 'REDE_SIMULADA_CAIU'; throw e; } } });
    assert.equal(r.erro_original, 'REDE_SIMULADA_CAIU'); assert.equal(r.limpeza, 'FALHOU'); assert.ok(r.erro_limpeza);
    assert.equal(r.resultado_geral, 'FAIL'); assert.ok(r.motivos_fail.some((m) => m.startsWith('LIMPEZA:'))); assert.equal(codigoDeSaida(r), 2);
  } finally { await L.c.fechar(); }
});
