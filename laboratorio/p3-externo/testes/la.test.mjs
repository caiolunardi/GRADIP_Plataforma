import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { configTeste, cenarioLocal, doProduto } from './apoio.mjs';
import * as la from '../lotes/la.mjs';
import { d1Local } from '../nucleo/d1.mjs';
import { rodarLote, planoDoLote, codigoDeSaida, veredito } from '../nucleo/fluxo.mjs';
import { exigirConfigDoLote } from '../nucleo/config.mjs';
import { principal } from '../executar.mjs';

const configLA = () => configTeste((c) => { c.lotes_autorizados = ['LA']; delete c.apps_script; delete c.recursos_google; return c; });
const lerPlano = (dir) => JSON.parse(readFileSync(join(dir, 'plano.privado.json'), 'utf8'));
const local = async (fn) => {
  const config = configLA(); const x = await cenarioLocal(config, { cronDe5: false });
  const d1 = d1Local(x.c.db, { escrita: true });
  // LA não ensaia prazos: a cada requisição o cenário controlado recebe a
  // hora nativa atual do D1, posterior à carga. Só o teste move esse relógio.
  const amb = { ...x.amb, http: async (...args) => { await x.c.mover(await d1.agora()); return x.amb.http(...args); } };
  try { await fn({ ...x, amb, config, d1, dir: join(config.saidas, 'LA') }); } finally { await x.c.fechar(); }
};
const loginLocal = (c) => async ({ sujeito, email }) => {
  await c.mover((await c.db.prepare("SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') agora").first()).agora);
  return (await doProduto('tests/banco/apoio/p3.mjs')).entrar(c, { sub: sujeito, email });
};

test('LA plano: quatro critérios, nenhum token/ID/email e nenhum recurso Google exigido', () => {
  const config = configLA(); assert.equal(exigirConfigDoLote(config, 'LA'), true);
  const p = la.novoPlano(config); const r = planoDoLote(la, config, p);
  assert.deepEqual(r.criterios, ['H-12', 'H-23', 'H-24', 'H-04e']);
  assert.equal(r.efeitos, 0);
  for (const v of [...Object.values(p.ids), ...Object.values(p.tokens), '@gmail.com']) assert.ok(!JSON.stringify(r).includes(v));
});

test('LA local: API original confirma escopo, bloqueio e revogação atômica; limpeza preserva terceiros', async () => local(async ({ config, c, amb, d1, dir }) => {
  const r = await rodarLote({ lote: la, config, dir, d1, ambiente: { ...amb, loginLocal: loginLocal(c) } });
  assert.equal(r.erro_original, null, JSON.stringify(r)); assert.equal(r.erro_limpeza, null, JSON.stringify(r));
  assert.equal(r.resultado_geral, 'PASS', JSON.stringify(r)); assert.equal(codigoDeSaida(r), 0);
  assert.deepEqual(r.casos.map((k) => k.status), Array(4).fill('LOCAL_OK'));
  assert.equal(r.limpeza, 'CONFIRMADA');
  assert.equal(r.casos[0].obtido.controles_d1.sessoes_bloqueio, 2);
  assert.equal(r.casos[3].obtido.controles_d1.revogacao_atomica, 1);
  assert.equal(r.observacoes.novo_login_google_real, false);
  assert.equal(r.observacoes.perfis_contas_admissoes_externos_preservados, true);
  assert.equal(r.observacoes.login_local.motivo, 'CONTA_BLOQUEADA');
  const p = lerPlano(dir);
  assert.equal(la.avaliarEstado((await d1.consultar(la.consultaEstado(p)))[0], p), 'ENCERRADA');
  assert.equal((await c.db.prepare('SELECT bloqueada_em FROM ace_identidades WHERE id=?1').bind(config.identidade_teste.identidade_id).first()).bloqueada_em, null);
  assert.equal((await c.db.prepare('PRAGMA foreign_key_check').all()).results.length, 0);
  const diario = readFileSync(join(dir, 'jornal.json'), 'utf8');
  for (const token of Object.values(p.tokens)) assert.ok(!diario.includes(token));
  assert.ok(!JSON.stringify(r).includes('@gmail.com'));
  // Não repete uma rodada encerrada, mesmo que o resultado local seja PASS.
  const repetido = await rodarLote({ lote: la, config, dir, d1, ambiente: amb });
  assert.equal(repetido.erro_original, 'PLANO_JA_ENCERRADO_USE_NOVA_PASTA');
}));

test('LA sem login local: não inventa prova H-12; parcial mantém FAIL/exit 2 com limpeza', async () => local(async ({ config, amb, d1, dir }) => {
  const r = await rodarLote({ lote: la, config, dir, d1, ambiente: amb });
  assert.equal(r.erro_original, null, JSON.stringify(r)); assert.equal(r.limpeza, 'CONFIRMADA');
  assert.deepEqual(r.casos.map((k) => k.status), ['PARCIAL', 'LOCAL_OK', 'LOCAL_OK', 'LOCAL_OK']);
  assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
  const p = lerPlano(dir);
  const obs = { preservados: true, login: { http: 403, motivo: 'CONTA_BLOQUEADA' } };
  const rs = [(await d1.consultar(la.consultasFecho(p)[0]))[0]];
  const host = la.avaliarFecho(rs, { observacoes: obs, local: false });
  assert.deepEqual(host.map((k) => k.status), ['PARCIAL', 'PROPOSTA_DE_FECHO', 'PROPOSTA_DE_FECHO', 'PROPOSTA_DE_FECHO']);
  assert.equal(veredito({ situacao: 'CONFERIDA', limpeza: 'CONFIRMADA', casos: host }, la.criterios).resultado_geral, 'FAIL');
}));

test('LA erro HTTP: mantém causa original e remove somente privilégios sintéticos', async () => local(async ({ config, d1, dir }) => {
  const r = await rodarLote({ lote: la, config, dir, d1, ambiente: { http: async () => { throw Object.assign(new Error('queda controlada'), { motivo: 'REDE_SIMULADA' }); } } });
  assert.equal(r.erro_original, 'REDE_SIMULADA', JSON.stringify(r)); assert.equal(r.limpeza, 'CONFIRMADA');
  assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
  const p = lerPlano(dir); assert.ok(la.avaliarLimpeza((await d1.consultar(la.consultaLimpeza(p)))[0]));
}));

test('LA carga parcial: marcador permite limpar apenas as linhas próprias já inseridas', async () => local(async ({ config, d1, dir }) => {
  const { instrucoes } = await import('../nucleo/sql.mjs');
  let primeira = true;
  const parcial = { ...d1, aplicar: async (sql, etapa) => {
    if (etapa === 'recurso' && primeira) {
      primeira = false;
      // Início da carga: guarda, marcador, tipo, unidade e curso.
      const st = instrucoes(sql).slice(0, 8); await d1.aplicar(st.join(';\n') + ';\n');
      throw Object.assign(new Error('interrupção controlada'), { motivo: 'CARGA_PARCIAL_SIMULADA' });
    }
    return d1.aplicar(sql, etapa);
  } };
  const r = await rodarLote({ lote: la, config, dir, d1: parcial, ambiente: {} });
  assert.equal(r.erro_original, 'CARGA_PARCIAL_SIMULADA'); assert.equal(r.limpeza, 'CONFIRMADA', JSON.stringify(r));
  assert.equal(r.resultado_geral, 'FAIL');
}));

test('LA colisão entre diagnóstico e carga: recusa cleanup sem marcador; não altera a linha externa', async () => local(async ({ config, c, d1, dir }) => {
  let externo;
  const r = await rodarLote({ lote: la, config, dir, d1, ambiente: { antesDaEscrita: async () => {
    const p = lerPlano(dir); externo = p.ids.conta_admin;
    await c.db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE','sub-terceiro-colisao','terceiro@exemplo.invalid',?2,'MANUAL','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").bind(externo, config.identidade_teste.pessoa_id).run();
  } } });
  assert.equal(r.resultado_geral, 'FAIL'); assert.equal(r.limpeza, 'NAO_NECESSARIA');
  const conta = await c.db.prepare('SELECT bloqueada_em,sujeito FROM ace_identidades WHERE id=?1').bind(externo).first();
  assert.deepEqual(conta, { bloqueada_em: null, sujeito: 'sub-terceiro-colisao' });
  // SQL de limpeza sem o marcador de propriedade também é recusado.
  const p = la.novoPlano(config); await assert.rejects(d1.aplicar(la.limpeza(p)), /malformed JSON|LIMPEZA_LA_SEM_PROPRIEDADE_RECUSADA/);
}));

test('LA falha na carga após último diagnóstico: cleanup não bloqueia UUID colidido sem marcador', async () => local(async ({ config, c, d1, dir }) => {
  let externo;
  const corrida = { ...d1, aplicar: async (sql, etapa) => {
    if (etapa === 'recurso') {
      const p = lerPlano(dir); externo = p.ids.conta_admin;
      await c.db.prepare("INSERT INTO ace_identidades(id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES(?1,'GOOGLE','sub-colisao-tardia','terceiro-tardio@exemplo.invalid',?2,'MANUAL','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").bind(externo, config.identidade_teste.pessoa_id).run();
    }
    return d1.aplicar(sql, etapa);
  } };
  const r = await rodarLote({ lote: la, config, dir, d1: corrida, ambiente: {} });
  assert.equal(r.resultado_geral, 'FAIL'); assert.equal(r.limpeza, 'FALHOU'); assert.ok(r.erro_limpeza);
  assert.equal((await c.db.prepare('SELECT bloqueada_em FROM ace_identidades WHERE id=?1').bind(externo).first()).bloqueada_em, null);
  assert.equal((await c.db.prepare("SELECT count(*) n FROM aud_eventos WHERE canal='MANUTENCAO'").first()).n, 0);
}));

test('LA modo conferir não usa HTTP nem escreve e não transforma D1 isolado em fecho', async () => local(async ({ config, c, amb, d1, dir }) => {
  await rodarLote({ lote: la, config, dir, d1, ambiente: { ...amb, loginLocal: loginLocal(c) } });
  const antes = (await c.db.prepare('SELECT count(*) n FROM aud_eventos').first()).n;
  const r = await rodarLote({ lote: la, config, dir, d1: { ...d1, aplicar: () => assert.fail('não pode escrever') }, apenasConferir: true, ambiente: { http: () => assert.fail('não pode chamar HTTP') } });
  assert.equal(r.erro_original, null, JSON.stringify(r));
  assert.ok(r.casos.every((k) => k.status === 'PARCIAL')); assert.equal(r.resultado_geral, 'FAIL');
  assert.equal((await c.db.prepare('SELECT count(*) n FROM aud_eventos').first()).n, antes);
}));

test('LA marcador próprio não autoriza cleanup de linha com proprietário alterado', async () => local(async ({ config, c, d1 }) => {
  const p = la.novoPlano(config); await d1.aplicar(la.fixture(p));
  await c.db.prepare("UPDATE ace_identidades SET sujeito='sub-terceiro-divergente' WHERE id=?1").bind(p.ids.conta_bloqueio).run();
  await assert.rejects(d1.aplicar(la.limpeza(p)), /malformed JSON|LIMPEZA_LA_SEM_PROPRIEDADE_RECUSADA/);
  assert.equal((await c.db.prepare('SELECT bloqueada_em FROM ace_identidades WHERE id=?1').bind(p.ids.conta_bloqueio).first()).bloqueada_em, null);
  assert.equal((await c.db.prepare("SELECT count(*) n FROM aud_eventos WHERE execucao_id=?1").bind(p.ids.limpeza).first()).n, 0);
}));

test('LA marcador de outro plano não concede propriedade nem autorização de limpeza', async () => local(async ({ config, c, d1 }) => {
  const p = la.novoPlano(config);
  // Não altera a trilha append-only: insere desde o início um marcador que
  // declara outro hash, mantendo os demais campos da fixture deste teste.
  await d1.aplicar(la.fixture(p).replace(/'plano_sha256','[a-f0-9]{64}'/, `'plano_sha256','${'0'.repeat(64)}'`));
  await assert.rejects(d1.aplicar(la.limpeza(p)), /malformed JSON|LIMPEZA_LA_SEM_PROPRIEDADE_RECUSADA/);
  assert.equal((await c.db.prepare('SELECT count(*) n FROM ace_sessoes WHERE identidade_id=?1 AND encerrada_em IS NULL').bind(p.ids.conta_bloqueio).first()).n, 2);
}));

test('LA retomada de carga parcial reconhecida: só limpa, sem HTTP nem nova carga', async () => local(async ({ config, d1, dir }) => {
  const { abrirJornal } = await import('../nucleo/jornal.mjs');
  const { instrucoes } = await import('../nucleo/sql.mjs');
  const j = abrirJornal(dir, la.id, () => la.novoPlano(config)); const p = j.plano; j.encerrar('INTERRUPCAO_SIMULADA');
  await d1.aplicar(instrucoes(la.fixture(p)).slice(0, 8).join(';\n') + ';\n');
  const r = await rodarLote({ lote: la, config, dir, d1, ambiente: { http: () => assert.fail('não chama HTTP em carga parcial') } });
  assert.equal(r.erro_original, 'FIXTURE_LA_INCOMPLETA_SOMENTE_LIMPEZA');
  assert.equal(r.limpeza, 'CONFIRMADA'); assert.equal(r.resultado_geral, 'FAIL');
}));

test('LA plano privado alterado na retomada é recusado antes de novo efeito', async () => local(async ({ config, amb, d1, dir }) => {
  await rodarLote({ lote: la, config, dir, d1, ambiente: amb });
  const p = lerPlano(dir); p.ids.alvo_h24 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  writeFileSync(join(dir, 'plano.privado.json'), JSON.stringify(p));
  await assert.rejects(rodarLote({ lote: la, config, dir, d1, ambiente: amb }), /PLANO_DIVERGENTE_NA_RETOMADA/);
}));

test('LA config sem autorização explícita: recusa antes do preflight e do D1', async () => {
  const config = configTeste((c) => { c.ficticio = false; delete c.apps_script; delete c.recursos_google; return c; });
  const arq = join(config.saidas, '..', 'config.json'); writeFileSync(arq, JSON.stringify(config));
  let chamadas = 0;
  await assert.rejects(principal(['--config', arq, '--lote', 'LA', '--executar'], { conferirPreflight: () => { chamadas++; }, chamar: () => { chamadas++; } }), /LOTE_NAO_AUTORIZADO/);
  assert.equal(chamadas, 0);
});
