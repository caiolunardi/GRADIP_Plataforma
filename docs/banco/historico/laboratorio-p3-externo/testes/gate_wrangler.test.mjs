// Gate do arquivo efetivamente passado ao Wrangler (--config) e validação
// por lote. Só arquivos e UUIDs fictícios; o "wrangler" é um processo simulado
// que registra a chamada e lê o arquivo recebido NO MOMENTO da chamada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync, readFileSync, chmodSync, unlinkSync, symlinkSync, existsSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { configTeste, provaFicticia, cenarioLocal, tmp } from './apoio.mjs';
import { autorizar } from '../nucleo/guardas.mjs';
import { d1Remoto, textoConfigWrangler } from '../nucleo/d1.mjs';
import { validarConfig, exigirConfigDoLote } from '../nucleo/config.mjs';
import { planoDoLote } from '../nucleo/fluxo.mjs';
import * as b1 from '../lotes/b1.mjs';
import * as b4 from '../lotes/b4.mjs';
import * as b5 from '../lotes/b5.mjs';

const GIT = process.env.GRADIP_PRODUTO_GIT;
if (!GIT) throw new Error('GRADIP_PRODUTO_GIT ausente (checkout git do produto 5c8376c)');
const PRE_OK = async () => ({ codigo: 0, saida: { preflight_p3: 'JA_APLICADA' } });
const recusa = (motivo) => (e) => { assert.equal(e.motivo, motivo); return true; };
const real = (m = (x) => x) => configTeste((x) => { x.ficticio = false; x.lotes_autorizados = ['B1', 'B4', 'B5']; x.produto.checkout = GIT; x.apps_script.projeto_confirmado_por_prova = true; return m(x) ?? x; });
const envelope = (linhas) => JSON.stringify([{ results: linhas, success: true, meta: {} }]);
const comando = (args) => args[args.indexOf('--command') + 1] ?? '';
const OUTRO_UUID = '00000000-0000-4000-8000-0000000000e9';
// Processo simulado: registra args e o conteúdo do --config lido durante a chamada.
const espiao = (responder = () => envelope([{ n: 1 }])) => {
  const ch = [];
  const f = (bin, args) => { const cfg = args[args.indexOf('--config') + 1]; ch.push({ args, cfgLido: existsSync(cfg) ? readFileSync(cfg, 'utf8') : null }); return { status: 0, stdout: responder(args), stderr: '' }; };
  f.chamadas = ch; return f;
};
const adulterar = (arq, mudar) => { chmodSync(arq, 0o600); const w = JSON.parse(readFileSync(arq, 'utf8')); mudar(w); writeFileSync(arq, JSON.stringify(w, null, 2)); };
const leitura = async (c, chamar, saidas = tmp()) => d1Remoto({ config: c, lote: 'B1', autorizacao: await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK }), saidas, chamar });

test('gate --config (positivo): arquivo exclusivo por instância, criado sem sobrescrever; o processo recebe exatamente os bytes do alvo', async () => {
  const c = real(); provaFicticia(c);
  const saidas = tmp();
  // Um arquivo legado com outro UUID no mesmo diretório não é usado nem alterado.
  const legado = join(saidas, 'wrangler.privado.json'); writeFileSync(legado, textoConfigWrangler({ ...c, alvo: { ...c.alvo, d1_uuid: OUTRO_UUID } }));
  const antesLegado = readFileSync(legado, 'utf8');
  const chamar = espiao();
  const a = await leitura(c, chamar, saidas); const b = await leitura(c, chamar, saidas);
  assert.notEqual(a.arquivo_config, b.arquivo_config, 'cada instância tem seu arquivo');
  await a.consultar('SELECT 1 n'); await b.consultar('SELECT 1 n');
  assert.equal(chamar.chamadas.length, 2);
  for (const [i, d] of [[0, a], [1, b]]) {
    const ch = chamar.chamadas[i];
    assert.equal(ch.args[ch.args.indexOf('--config') + 1], d.arquivo_config);
    assert.equal(ch.cfgLido, textoConfigWrangler(c), 'bytes recebidos = texto canônico do alvo');
    assert.equal(JSON.parse(ch.cfgLido).env.homologacao.d1_databases[0].database_id, c.alvo.d1_uuid);
  }
  assert.equal(readFileSync(legado, 'utf8'), antesLegado);
  assert.ok(!chamar.chamadas.some((x) => x.args.includes(legado)));
  assert.equal(readdirSync(saidas).filter((f) => /^wrangler-[0-9a-f-]{36}\.privado\.json$/.test(f)).length, 2);
});

test('gate --config (consulta): arquivo alterado, apagado ou trocado por link depois da criação impede a chamada', async () => {
  const c = real(); provaFicticia(c);
  const chamar = espiao();
  const d = await leitura(c, chamar);
  adulterar(d.arquivo_config, (w) => { w.env.homologacao.d1_databases[0].database_id = OUTRO_UUID; });
  await assert.rejects(d.consultar('SELECT 1 n'), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
  await assert.rejects(d.marcador(), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
  await assert.rejects(d.exportar(join(tmp(), 'b.sql')), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
  // Mesmo conteúdo reformatado (alvo igual, bytes diferentes) também é recusado.
  const e = await leitura(c, chamar);
  chmodSync(e.arquivo_config, 0o600); writeFileSync(e.arquivo_config, JSON.stringify(JSON.parse(readFileSync(e.arquivo_config, 'utf8'))));
  await assert.rejects(e.consultar('SELECT 1 n'), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
  const f = await leitura(c, chamar);
  chmodSync(f.arquivo_config, 0o600); unlinkSync(f.arquivo_config);
  await assert.rejects(f.consultar('SELECT 1 n'), recusa('CONFIG_WRANGLER_AUSENTE_ANTES_DA_CHAMADA'));
  const g = await leitura(c, chamar);
  const copia = join(tmp(), 'copia.json'); writeFileSync(copia, readFileSync(g.arquivo_config));
  chmodSync(g.arquivo_config, 0o600); unlinkSync(g.arquivo_config);
  let link = true; try { symlinkSync(copia, g.arquivo_config); } catch { link = false; }
  if (link) await assert.rejects(g.consultar('SELECT 1 n'), recusa('CONFIG_WRANGLER_NAO_E_ARQUIVO_REGULAR'));
  assert.equal(chamar.chamadas.length, 0, 'nenhuma chamada ao processo');
});

test('gate --config (escrita): arquivo alterado depois da criação impede aplicar() antes do processo; caminho positivo preservado', async () => {
  const local = configTeste();
  const { c: cen } = await cenarioLocal(local);
  try {
    const { CONSULTA_RETRATO, CONSULTA_FK } = await import(pathToFileURL(join(GIT, 'docs', 'banco', 'ferramentas', 'migracoes.mjs')).href);
    for (const x of ['DROP TRIGGER teste_relogio_na_marca', 'DROP TABLE tst_pedidos', 'DROP TABLE teste_relogio']) await cen.db.prepare(x).run();
    const retrato = (await cen.db.prepare(CONSULTA_RETRATO).all()).results;
    const fk = (await cen.db.prepare(CONSULTA_FK).all()).results;
    const chamar = espiao((args) => { const s = comando(args); return s.includes('foreign_key_check') ? envelope(fk) : s.includes("'catalogo'") ? envelope(retrato) : envelope([{ n: 1 }]); });
    const c = real(); provaFicticia(c);
    const nova = async () => {
      const l = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
      const e = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'ESCRITA', conferirPreflight: PRE_OK, d1Leitura: await d1Remoto({ config: c, lote: 'B1', autorizacao: l, saidas: tmp(), chamar }) });
      const saidas = tmp();
      return { saidas, d1: await d1Remoto({ config: c, lote: 'B1', autorizacao: e, saidas, chamar }) };
    };
    // Positivo: aplicar chama o processo com --file e o --config íntegro.
    const ok = await nova();
    const n0 = chamar.chamadas.length;
    await ok.d1.aplicar('SELECT 1;\n', 'positivo');
    const ch = chamar.chamadas.at(-1);
    assert.equal(chamar.chamadas.length, n0 + 1); assert.ok(ch.args.includes('--file') && ch.args.includes('--yes'));
    assert.equal(ch.cfgLido, textoConfigWrangler(c));
    assert.ok(!existsSync(join(ok.saidas, 'positivo.privado.sql')), 'SQL privado apagado depois da chamada');
    // Negativo: config adulterada depois da criação.
    const ruim = await nova();
    adulterar(ruim.d1.arquivo_config, (w) => { w.env.homologacao.account_id = 'f'.repeat(32); });
    const n1 = chamar.chamadas.length;
    await assert.rejects(ruim.d1.aplicar('SELECT 1;\n', 'negativo'), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
    await assert.rejects(ruim.d1.consultar('SELECT 1 n'), recusa('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA'));
    assert.equal(chamar.chamadas.length, n1, 'nenhuma chamada ao processo');
    assert.ok(!existsSync(join(ruim.saidas, 'negativo.privado.sql')), 'SQL privado apagado mesmo na recusa');
  } finally { await cen.fechar(); }
});

test('config por lote: B1 sem blocos Google/Apps Script valida e planeja; B4/B5 recusam a ausência; bloco presente inválido continua recusado', () => {
  const semGoogle = configTeste((x) => { delete x.recursos_google; delete x.apps_script; return x; });
  assert.equal(exigirConfigDoLote(semGoogle, 'B1'), true);
  assert.equal(planoDoLote(b1, semGoogle).modo, 'PLANO');
  assert.throws(() => exigirConfigDoLote(semGoogle, 'B4'), recusa('APPS_SCRIPT_AUSENTE_PARA_O_LOTE'));
  assert.throws(() => exigirConfigDoLote(semGoogle, 'B5'), recusa('APPS_SCRIPT_AUSENTE_PARA_O_LOTE'));
  const semRecursos = configTeste((x) => { delete x.recursos_google; return x; });
  assert.throws(() => exigirConfigDoLote(semRecursos, 'B4'), recusa('RECURSOS_GOOGLE_AUSENTES_PARA_O_LOTE'));
  const parcial = configTeste((x) => { delete x.recursos_google.modelo_g10_id; return x; });
  assert.throws(() => exigirConfigDoLote(parcial, 'B4'), recusa('RECURSOS_GOOGLE_AUSENTES_PARA_O_LOTE'));
  assert.equal(exigirConfigDoLote(parcial, 'B5'), true);
  assert.throws(() => exigirConfigDoLote(configTeste((x) => { x.caixas_permitidas = x.caixas_permitidas.slice(0, 1); return x; }), 'B4'), recusa('ALLOWLIST_CURTA_PARA_B4'));
  assert.throws(() => configTeste((x) => { x.recursos_google.pasta_raiz_teste_id = 'x'; return x; }), recusa('RECURSO_GOOGLE_INVALIDO'));
  assert.throws(() => configTeste((x) => { x.apps_script = { script_id: 'curto' }; return x; }), recusa('APPS_SCRIPT_INVALIDO'));
  assert.ok(planoDoLote(b4, configTeste()).modo === 'PLANO' && planoDoLote(b5, configTeste()).modo === 'PLANO');
});

test('config por lote (CLI e autorização): B1 sem Google chega às guardas; B4 sem Apps Script recusa antes de qualquer processo', async () => {
  const { principal } = await import('../executar.mjs');
  const c = real((x) => { delete x.recursos_google; delete x.apps_script; return x; }); provaFicticia(c);
  const arq = join(tmp('p3x-cli-'), 'config.json'); writeFileSync(arq, JSON.stringify(c));
  const p = await principal(['--config', arq, '--lote', 'B1']);
  assert.equal(p.modo, 'PLANO');
  const chamar = espiao(() => envelope([{}]));
  const r = await principal(['--config', arq, '--lote', 'B1', '--executar', '--apenas-conferir'], { chamar, conferirPreflight: PRE_OK, informar: () => {} });
  assert.equal(r.erro_original, 'ESTADO_REMOTO_INVALIDO', 'B1 passou das guardas sem campos Google');
  const n = chamar.chamadas.length;
  await assert.rejects(principal(['--config', arq, '--lote', 'B4', '--executar'], { chamar, conferirPreflight: PRE_OK }), recusa('APPS_SCRIPT_AUSENTE_PARA_O_LOTE'));
  assert.equal(chamar.chamadas.length, n);
});
