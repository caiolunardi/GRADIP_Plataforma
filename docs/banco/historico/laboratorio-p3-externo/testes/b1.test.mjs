import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { configTeste, cenarioLocal } from './apoio.mjs';
import * as b1 from '../lotes/b1.mjs';
import { d1Local } from '../nucleo/d1.mjs';
import { rodarLote, planoDoLote, codigoDeSaida } from '../nucleo/fluxo.mjs';

test('B1 plano: sem efeitos, critérios H-11/H-13 e SQL só com hashes', () => {
  const config = configTeste();
  const p = planoDoLote(b1, config);
  assert.equal(p.modo, 'PLANO'); assert.equal(p.efeitos, 0);
  assert.deepEqual(p.criterios, ['H-11', 'H-13']);
  assert.ok(!JSON.stringify(p).includes('tokens'));
});

test('B1 local: fixture auditada, H-11 negado + EXPIRACAO pela rotina, H-13 <= 1 escrita/5 min, limpeza confirmada', async () => {
  const config = configTeste();
  const { c, amb, crons } = await cenarioLocal(config);
  try {
    const d1 = d1Local(c.db, { escrita: true });
    const dir = join(config.saidas, 'B1');
    const r = await rodarLote({ lote: b1, config, dir, d1, ambiente: { ...amb } });
    assert.equal(r.erro_original, null, JSON.stringify(r)); assert.equal(r.erro_limpeza, null);
    assert.equal(r.situacao, 'CONFERIDA'); assert.equal(r.limpeza, 'CONFIRMADA');
    assert.equal(r.resultado_geral, 'PASS', JSON.stringify(r.motivos_fail)); assert.equal(codigoDeSaida(r), 0);
    const [h11, h13] = r.casos;
    assert.equal(h11.status, 'LOCAL_OK', JSON.stringify(h11)); assert.equal(h13.status, 'LOCAL_OK', JSON.stringify(h13));
    assert.equal(h11.nivel, 'LOCAL'); assert.equal(h11.obtido.motivo_encerramento, 'EXPIRACAO');
    assert.ok(h13.obtido.sondas >= 15 && h13.obtido.escritas <= 5, JSON.stringify(h13.obtido));
    assert.ok(h13.obtido.intervalos_min.every((m) => m >= 5));
    assert.ok(crons.length >= 4);
    // Eventos auditados da carga e da limpeza; perfis externos intactos.
    const ev = (await c.db.prepare("SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND canal='MANUTENCAO'").first()).n;
    assert.equal(ev, 3);
    const alt = (await c.db.prepare("SELECT count(*) n FROM aud_alteracoes WHERE tabela='ace_sessoes' AND campo='token_hash' AND valor_omitido=1").first()).n;
    assert.equal(alt, 2);
    // Jornal e backup local registrados; token só no plano privado (0600).
    const j = JSON.parse(readFileSync(join(dir, 'jornal.json'), 'utf8'));
    assert.deepEqual(j.tentativas[0].etapas.map((e) => e.etapa), ['guardas', 'diagnostico', 'backup', 'recurso', 'execucao', 'conferencia', 'limpeza']);
    assert.ok(!readFileSync(join(dir, 'jornal.json'), 'utf8').includes(JSON.parse(readFileSync(join(dir, 'plano.privado.json'), 'utf8')).tokens.h11));
    assert.ok(existsSync(join(dir, 'backup-t1.privado.json')));
    // Retomada depois de encerrado: recusa nova execução, permite só conferir.
    await assert.rejects(Promise.resolve().then(async () => { const x = await rodarLote({ lote: b1, config, dir, d1, ambiente: amb }); if (x.erro_original) throw new Error(x.erro_original); }), /PLANO_JA_ENCERRADO_USE_NOVA_PASTA/);
  } finally { await c.fechar(); }
});

test('B1 local: sem rotina, H-11 fica LOCAL_FALHA (esperar não é prova) e a limpeza ainda roda', async () => {
  const config = configTeste((x) => { x.limites.espera_max_min = 10; x.limites.b1_h13_minutos = 15; return x; });
  const { c, amb } = await cenarioLocal(config, { cronDe5: false });
  try {
    const r = await rodarLote({ lote: b1, config, dir: join(config.saidas, 'B1'), d1: d1Local(c.db, { escrita: true }), ambiente: { ...amb } });
    assert.equal(r.casos[0].status, 'LOCAL_FALHA'); assert.equal(r.casos[0].obtido.motivo_encerramento, null);
    assert.equal(r.limpeza, 'CONFIRMADA');
    // Caso falho propaga: resultado geral FAIL e exit 2, mesmo com H-13 OK.
    assert.equal(r.resultado_geral, 'FAIL'); assert.ok(r.motivos_fail.includes('H-11:LOCAL_FALHA')); assert.equal(codigoDeSaida(r), 2);
  } finally { await c.fechar(); }
});

test('B1 recusa identidade de teste com perfil (não usa conta real com acesso)', async () => {
  const config = configTeste();
  const { c, amb } = await cenarioLocal(config);
  try {
    await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES ('00000000-0000-4000-8000-000000009099', ?1, 'tst', 'LEITOR', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')").bind(config.identidade_teste.pessoa_id).run();
    const r = await rodarLote({ lote: b1, config, dir: join(config.saidas, 'B1'), d1: d1Local(c.db, { escrita: true }), ambiente: amb });
    assert.equal(r.erro_original, 'IDENTIDADE_DE_TESTE_TEM_PERFIS_NAO_USAR');
    assert.equal((await c.db.prepare("SELECT count(*) n FROM ace_sessoes WHERE identidade_id=?1").bind(config.identidade_teste.identidade_id).first()).n, 0);
  } finally { await c.fechar(); }
});

test('B1 retomada: interrupção na execução limpa; plano alterado é recusado', async () => {
  const config = configTeste();
  const { c, amb } = await cenarioLocal(config);
  try {
    const dir = join(config.saidas, 'B1');
    const r = await rodarLote({ lote: b1, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: { ...amb, http: async () => { throw Object.assign(new Error('x'), { motivo: 'REDE_SIMULADA_CAIU' }); } } });
    assert.equal(r.erro_original, 'REDE_SIMULADA_CAIU'); assert.equal(r.limpeza, 'CONFIRMADA');
    assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
    const fs = await import('node:fs');
    const p = JSON.parse(fs.readFileSync(join(dir, 'plano.privado.json'), 'utf8')); p.minutos.h13 = 30;
    fs.writeFileSync(join(dir, 'plano.privado.json'), JSON.stringify(p));
    await assert.rejects(rodarLote({ lote: b1, config, dir, d1: d1Local(c.db, { escrita: true }), ambiente: amb }), /PLANO_DIVERGENTE_NA_RETOMADA/);
  } finally { await c.fechar(); }
});
