import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { configTeste, cenarioLocal, PRODUTO } from './apoio.mjs';
import { googleFalso, nucleoOriginal } from './google_falso.mjs';
import * as b4 from '../lotes/b4.mjs';
import { d1Local } from '../nucleo/d1.mjs';
import { rodarLote, planoDoLote, codigoDeSaida } from '../nucleo/fluxo.mjs';

const CONTEUDO = Buffer.from('%PDF-1.4 conteudo ficticio B4');
const cfg = (m = (x) => x) => configTeste((x) => { x.recursos_google.temporario_sha256 = createHash('sha256').update(CONTEUDO).digest('hex'); x.recursos_google.temporario_bytes = CONTEUDO.length; return m(x) ?? x; });
const N = nucleoOriginal(PRODUTO);

async function montar(config) {
  const L = await cenarioLocal(config, { cronDe5: false });
  const { c } = L;
  await L.ligarAdaptador(c.db);
  const { adaptador } = await import(join(PRODUTO, 'tests/banco/apoio/p3.mjs'));
  const { uuid, P } = await import(join(PRODUTO, 'tests/banco/apoio/cenario.mjs'));
  // Equipe fictícia com o perfil que reprocessa (o que a equipe real faria pelo portal).
  await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'int', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(8801), P.EQUIPE, '2026-01-01T00:00:00.000Z', P.GESTOR).run();
  const f = googleFalso(config, { conteudo: CONTEUDO });
  let k = 88000;
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  const decisoes = [];
  const passos = [];
  const passoExterno = async (nome, p) => {
    passos.push(nome);
    // O relógio virtual avança: as tarefas nascem com o 'now' do D1, à frente dele.
    if (nome === 'CICLO_ADAPTADOR') { await L.avancar(60000); for (let i = 0; i < 3; i++) await N.ciclo(f.g, chamar, () => uuid(++k)); return; }
    if (nome === 'DECISAO_EQUIPE_H33') {
      const v = (await c.db.prepare('SELECT versao FROM int_tarefas WHERE id = ?1').bind(p.ids.t_h33).first()).versao;
      decisoes.push(await c.servico.alterar('INT.TAREFA.REPROCESSAR', { identidade: c.quem.equipe, execucao_id: uuid(++k), dados: { id: p.ids.t_h33, versao: v } }));
      decisoes.push(await c.servico.alterar('INT.TAREFA.REPROCESSAR', { identidade: c.quem.equipe, execucao_id: uuid(++k), dados: { id: p.ids.t_h33, versao: v, confirmar_reenvio: true } }));
    }
  };
  return { ...L, f, passoExterno, decisoes, passos };
}

test('B4 plano: sem efeitos; recusa allowlist curta, sentinela na allowlist e envios acima do limite', () => {
  const p = planoDoLote(b4, cfg());
  assert.equal(p.efeitos, 0); assert.equal(p.passos_externos.length, 4);
  assert.throws(() => b4.novoPlano(cfg((x) => { x.caixas_permitidas = x.caixas_permitidas.slice(0, 2); })), /B4_EXIGE_TRES_CAIXAS_NA_ALLOWLIST/);
  assert.throws(() => b4.novoPlano(cfg((x) => { x.caixas_permitidas[2] = b4.SENTINELA_H34; })), /SENTINELA_H34_NA_ALLOWLIST/);
  assert.throws(() => b4.novoPlano(cfg((x) => { x.limites.envios_max = 1; })), /ENVIOS_ACIMA_DO_LIMITE/);
  const pl = b4.novoPlano(cfg()); pl.destinatarios.m_h44[1].endereco = 'intruso@exemplo.invalid';
  assert.throws(() => b4.validarPlano(pl, cfg()), /DESTINO_FORA_DA_ALLOWLIST/);
});

test('B4 local ponta a ponta: Nucleo.js original + API original; H-31 (4 tipos), H-34, H-44, H-47, H-33 LOCAL_OK; limpeza auditada', async () => {
  const config = cfg();
  const L = await montar(config);
  try {
    const r = await rodarLote({ lote: b4, config, dir: join(config.saidas, 'B4'), d1: d1Local(L.c.db, { escrita: true }), ambiente: { passoExterno: L.passoExterno, observacoes: null } });
    assert.equal(r.erro_original, null, JSON.stringify(r)); assert.equal(r.limpeza, 'CONFIRMADA', JSON.stringify(r));
    assert.equal(r.resultado_geral, 'PASS', JSON.stringify(r.motivos_fail)); assert.equal(codigoDeSaida(r), 0);
    assert.deepEqual(r.nao_executados, ['H-30:NAO_EXECUTADO_ROTEIRO', 'H-32:NAO_EXECUTADO_ROTEIRO', 'H-41:NAO_EXECUTADO_ROTEIRO']);
    // Evidência "externa" local: a chamada do Gmail com CCO separado e a cópia H-47 intacta.
    const h44 = L.f.enviados.find((m) => m.cco.length);
    assert.deepEqual([h44.para.length, h44.cc.length, h44.cco.length], [1, 1, 1]);
    assert.equal(L.f.enviados.length, 2, 'H-44 e o reenvio confirmado do H-33; H-34 não envia');
    assert.ok(!L.f.enviados.some((m) => [...m.para, ...m.cc, ...m.cco].includes(b4.SENTINELA_H34)));
    const copias = [...L.f.objetos.values()].filter((o) => o.props?.gradipEstado === 'COPIA');
    assert.equal(copias.length, 2); assert.ok(copias.every((o) => o.texto === L.f.textoModelo));
    assert.deepEqual(L.decisoes.map((d) => d.motivo ?? d.resposta), ['REENVIO_NAO_CONFIRMADO', 'SUCESSO']);
    const casos = r.casos;
    for (const c of casos.filter((c) => !['H-30', 'H-32', 'H-41'].includes(c.criterio))) assert.equal(c.status, 'LOCAL_OK', JSON.stringify(c));
    assert.equal(casos.filter((c) => c.criterio === 'H-31').length, 4);
    assert.deepEqual(casos.filter((c) => ['H-30', 'H-32', 'H-41'].includes(c.criterio)).map((c) => c.status), Array(3).fill('NAO_EXECUTADO_ROTEIRO'));
  } finally { await L.c.fechar(); }
});

test('B4 host sem passo externo: para em AGUARDANDO_PASSO_EXTERNO sem limpar; retomada continua do D1', async () => {
  const config = cfg();
  const L = await montar(config);
  try {
    const dir = join(config.saidas, 'B4');
    const d1 = d1Local(L.c.db, { escrita: true });
    const r1 = await rodarLote({ lote: b4, config, dir, d1, ambiente: {} });
    assert.equal(r1.situacao, 'AGUARDANDO_PASSO_EXTERNO'); assert.equal(r1.pendente.passo, 'CICLO_ADAPTADOR'); assert.equal(r1.limpeza, 'ADIADA_ATE_O_PASSO_EXTERNO');
    assert.equal(r1.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r1), 3);
    assert.equal((await L.c.db.prepare("SELECT count(*) n FROM int_tarefas WHERE estado='PENDENTE'").first()).n, 7);
    // O responsável roda o ciclo (aqui simulado) e retoma: próximo passo é a decisão da equipe.
    await L.passoExterno('CICLO_ADAPTADOR');
    const r2 = await rodarLote({ lote: b4, config, dir, d1, ambiente: {} });
    assert.equal(r2.pendente.passo, 'DECISAO_EQUIPE_H33');
    // Interrupção com a fila aberta: a limpeza cancela, auditado, sem apagar.
    const r3 = await rodarLote({ lote: b4, config, dir, d1, ambiente: { passoExterno: async () => { throw Object.assign(new Error('x'), { motivo: 'EDITOR_INTERROMPIDO' }); } } });
    assert.equal(r3.erro_original, 'EDITOR_INTERROMPIDO'); assert.equal(r3.limpeza, 'CONFIRMADA');
    assert.equal(r3.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r3), 2);
    assert.equal((await L.c.db.prepare("SELECT count(*) n FROM int_tarefas WHERE estado='CANCELADA'").first()).n, 0, 'nada na fila para cancelar');
  } finally { await L.c.fechar(); }
});

test('B4 interrupção antes do ciclo: limpeza cancela as 7 tarefas e as 2 mensagens prontas, auditado, sem apagar', async () => {
  const config = cfg();
  const L = await montar(config);
  try {
    const r = await rodarLote({ lote: b4, config, dir: join(config.saidas, 'B4'), d1: d1Local(L.c.db, { escrita: true }), ambiente: { passoExterno: async () => { throw Object.assign(new Error('x'), { motivo: 'GATILHO_INDISPONIVEL' }); } } });
    assert.equal(r.erro_original, 'GATILHO_INDISPONIVEL'); assert.equal(r.limpeza, 'CONFIRMADA'); assert.equal(r.erro_limpeza, null);
    const n = async (s) => (await L.c.db.prepare(s).first()).n;
    assert.equal(await n("SELECT count(*) n FROM int_tarefas WHERE estado='CANCELADA'"), 7);
    assert.equal(await n("SELECT count(*) n FROM int_mensagens WHERE finalidade='INT.ENSAIO.B4' AND estado='CANCELADA'"), 2);
    assert.equal(await n("SELECT count(*) n FROM aud_alteracoes WHERE tabela='int_tarefas' AND campo='estado' AND valor_novo='CANCELADA'"), 7);
    assert.equal(await n("SELECT count(*) n FROM int_tarefas"), 8, 'nada apagado');
    assert.equal(L.f.enviados.length, 0);
  } finally { await L.c.fechar(); }
});
