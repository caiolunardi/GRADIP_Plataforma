import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { configTeste, cenarioLocal, PRODUTO, doProduto, tmp } from './apoio.mjs';
import { googleFalso, nucleoOriginal } from './google_falso.mjs';
import * as b5 from '../lotes/b5.mjs';
import { d1Local } from '../nucleo/d1.mjs';
import { rodarLote, planoDoLote, codigoDeSaida } from '../nucleo/fluxo.mjs';

const N = nucleoOriginal(PRODUTO);
const E3 = { fora_id: 'arquivo-e3-fora-ficticio', lixeira_id: 'arquivo-e3-lixeira-ficticio' };
const cfg = (m = (x) => x) => configTeste((x) => { x.recursos_google.e3 = { ...E3 }; return m(x) ?? x; });
const DIA = 24 * 3600000;

async function montar(config) {
  const L = await cenarioLocal(config, { cronDe5: false });
  const { c, rot } = L;
  await L.ligarAdaptador(c.db);
  const { adaptador } = await doProduto('tests/banco/apoio/p3.mjs');
  const { uuid } = await doProduto('tests/banco/apoio/cenario.mjs');
  const f = googleFalso(config);
  // Arquivos reais de teste do H-45 (aqui, na fachada) e os dois do E-3.
  for (const id of b5.arquivosH45(config)) f.objetos.set(id, { id, tipo: 'ARQUIVO', pai: config.recursos_google.pasta_raiz_teste_id, lixeira: false, props: {} });
  for (const id of [E3.fora_id, E3.lixeira_id]) f.objetos.set(id, { id, tipo: 'ARQUIVO', pai: config.recursos_google.pasta_raiz_teste_id, lixeira: false, props: {} });
  let k = 77000;
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  const ciclo = async () => { for (let i = 0; i < 3; i++) await N.ciclo(f.g, chamar, () => uuid(++k)); };
  const diaria = async () => { await L.avancar(DIA); await rot.rotinaDiaria(c.servico, c.db); await L.avancar(60000); await ciclo(); };
  let original = null;
  const passos = [];
  const passoExterno = async (nome, p) => {
    passos.push(nome);
    if (nome === 'MOVER_E_LIXEIRA_E3') { f.objetos.get(E3.fora_id).pai = 'outra-pasta-ficticia'; f.objetos.get(E3.lixeira_id).lixeira = true; }
    if (nome === 'AGUARDAR_ROTINA_DIARIA') await diaria();
    if (nome === 'EDITAR_CELULA_H36' || nome === 'RESTAURAR_CELULA_H36') {
      const seq = Number((await c.db.prepare('SELECT entidade_id s FROM int_tarefas WHERE id = ?1').bind(p.ids.t_h36).first()).s);
      const l = f.linhas.find((x) => Number(x[0]) === seq);
      if (nome === 'EDITAR_CELULA_H36') { original = l[1]; l[1] = 'f'.repeat(64); } else l[1] = original;
    }
    if (nome === 'CICLO_ADAPTADOR') { await L.avancar(60000); await ciclo(); }
  };
  // Pré-condição do H-36: já existe âncora exportada (uma rotina diária antes da carga).
  // A primeira rotina gera eventos; a segunda os sela, ancora e exporta.
  await diaria(); await diaria();
  return { ...L, f, passoExterno, passos, diaria };
}

test('B5 plano: sem efeitos; E-3 opcional; recusa itens <= 100', () => {
  const p = planoDoLote(b5, cfg());
  assert.equal(p.efeitos, 0); assert.ok(p.passos_externos.some((x) => x.passo === 'MOVER_E_LIXEIRA_E3'));
  const sem = planoDoLote(b5, configTeste());
  assert.ok(!sem.passos_externos.some((x) => x.passo === 'MOVER_E_LIXEIRA_E3'));
  assert.throws(() => configTeste((x) => { x.limites.b5_itens_no_drive = 100; }), /LIMITE_B5_INVALIDO/);
});

test('B5 recusa carga sem âncora exportada (H-36 precisa de uma linha real)', async () => {
  const config = cfg();
  const L = await cenarioLocal(config, { cronDe5: false });
  try {
    const r = await rodarLote({ lote: b5, config, dir: join(config.saidas, 'B5'), d1: d1Local(L.c.db, { escrita: true }), ambiente: {} });
    assert.equal(r.erro_original, 'SEM_ANCORA_EXPORTADA_PARA_H36'); assert.equal(r.limpeza, 'NAO_NECESSARIA');
    assert.equal(r.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r), 2);
  } finally { await L.c.fechar(); }
});

test('B5 local: 3 rotinas diárias, paginação >100 que fecha e recomeça, âncoras únicas, H-36 divergente, E-3; limpeza auditada', async () => {
  const config = cfg();
  const L = await montar(config);
  try {
    const r = await rodarLote({ lote: b5, config, dir: join(config.saidas, 'B5'), d1: d1Local(L.c.db, { escrita: true }), ambiente: { passoExterno: L.passoExterno } });
    assert.equal(r.erro_original, null, JSON.stringify(r)); assert.equal(r.limpeza, 'CONFIRMADA', JSON.stringify(r));
    assert.equal(r.resultado_geral, 'PASS', JSON.stringify(r.motivos_fail)); assert.equal(codigoDeSaida(r), 0);
    const por = Object.fromEntries(r.casos.map((c) => [c.criterio, c]));
    for (const k of ['H-45', 'H-40', 'H-35', 'H-36', 'E-3']) assert.equal(por[k].status, 'LOCAL_OK', JSON.stringify(por[k]));
    assert.equal(por['H-38'].status, 'NAO_EXECUTADO_ROTEIRO');
    assert.ok(por['H-45'].obtido.paginas >= 3 && por['H-45'].obtido.primeira_pagina === 100);
    // A planilha nunca foi sobrescrita (ANCORA_DIVERGENTE) e a célula voltou ao original.
    assert.equal(new Set(L.f.linhas.map((l) => l[0])).size, L.f.linhas.length);
    assert.ok(!L.f.linhas.some((l) => l[1] === 'f'.repeat(64)));
    assert.equal((await L.c.db.prepare("SELECT count(*) n FROM doc_documentos WHERE estado='NO_DRIVE' AND nome_arquivo LIKE 'gradip-ensaio-b5-%'").first()).n, 0);
  } finally { await L.c.fechar(); }
});

test('B5 host: sem confirmação para em MOVER_E_LIXEIRA_E3; com --confirmar segue e espera a rotina natural', async () => {
  const config = cfg();
  const L = await montar(config);
  try {
    const dir = join(config.saidas, 'B5'); const d1 = d1Local(L.c.db, { escrita: true });
    const r1 = await rodarLote({ lote: b5, config, dir, d1, ambiente: {} });
    assert.equal(r1.pendente.passo, 'MOVER_E_LIXEIRA_E3'); assert.equal(r1.limpeza, 'ADIADA_ATE_O_PASSO_EXTERNO');
    assert.equal(r1.resultado_geral, 'FAIL'); assert.equal(codigoDeSaida(r1), 3);
    const antes = (await L.c.db.prepare("SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='INT.RECONCILIACAO.EXECUTAR'").first()).n;
    const r2 = await rodarLote({ lote: b5, config, dir, d1, ambiente: { confirmados: new Set(['MOVER_E_LIXEIRA_E3']) } });
    assert.equal(r2.pendente.passo, 'AGUARDAR_ROTINA_DIARIA');
    assert.equal((await L.c.db.prepare("SELECT count(*) n FROM aud_eventos WHERE operacao_codigo='INT.RECONCILIACAO.EXECUTAR'").first()).n, antes, 'o driver nunca chama a rotina');
  } finally { await L.c.fechar(); }
});

test('B5 lista H-45: config real sem lista recusa; lista curta, repetida ou dentro do Git recusa', async () => {
  const fs = await import('node:fs');
  assert.throws(() => b5.arquivosH45(cfg((x) => { x.ficticio = false; })), /LISTA_H45_AUSENTE/);
  const d = tmp('p3x-h45-');
  const l = join(d, 'h45.json');
  fs.writeFileSync(l, JSON.stringify(['arquivo-real-0001', 'arquivo-real-0001']));
  assert.throws(() => b5.arquivosH45(cfg((x) => { x.ficticio = false; x.recursos_google.h45_lista = l; })), /LISTA_H45_INVALIDA/);
  fs.writeFileSync(l, JSON.stringify(Array.from({ length: 105 }, (_, i) => `arquivo-real-${String(i).padStart(4, '0')}`)));
  assert.equal(b5.arquivosH45(cfg((x) => { x.ficticio = false; x.recursos_google.h45_lista = l; })).length, 105);
  fs.mkdirSync(join(d, '.git'));
  assert.throws(() => b5.arquivosH45(cfg((x) => { x.ficticio = false; x.recursos_google.h45_lista = l; })), /DENTRO_DE_GIT/);
});

// ACHADO GRA-2-A1 (código original, não corrigido aqui): o retorno da
// conferência é limitado a 4000 caracteres; com ~41+ diferenças numa página
// a conclusão é RECUSADA (CAMPO_INVALIDO), a tarefa esgota as tentativas e a
// página seguinte repete o mesmo trecho. Este teste registra o comportamento.
test('ACHADO GRA-2-A1: página de conferência com 41 diferenças não conclui (retorno > 4000)', async () => {
  const config = configTeste();
  const L = await cenarioLocal(config, { cronDe5: false });
  try {
    const { c, rot } = L; await L.ligarAdaptador(c.db);
    const { adaptador } = await doProduto('tests/banco/apoio/p3.mjs');
    const { uuid, P } = await doProduto('tests/banco/apoio/cenario.mjs');
    await c.db.batch(Array.from({ length: 60 }, (_, i) => c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, recebido_em, transferido_em) VALUES (?1,'CERTIDAO',?2,'ENVIO_EQUIPE','x.pdf','PDF',1,?3,'NO_DRIVE',?4,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')").bind(uuid(60001 + i), P.ALUNO, '0'.repeat(64), `ausente-ficticio-${i}`)));
    await L.avancar(60000); await rot.reconciliar(c.servico);
    const t = (await adaptador(c, 'reservar', { execucao_id: uuid(70001) })).corpo.tarefas.find((x) => x.tipo_codigo === 'DRIVE.CONFERENCIA.EXECUTAR');
    const dif = t.payload.itens.map((i) => ({ codigo: 'ARQUIVO_AUSENTE', tabela: i.tabela, id: i.id }));
    assert.ok(JSON.stringify({ diferencas: dif.slice(0, 40) }).length <= 4000);
    const r41 = await adaptador(c, 'concluir', { execucao_id: uuid(70002), tarefa_id: t.id, reserva_id: t.reserva_id, resultado: 'SUCESSO', retorno: { diferencas: dif.slice(0, 41) }, erro: null });
    assert.deepEqual([r41.status, r41.corpo.motivo], [422, 'CAMPO_INVALIDO']);
    assert.equal((await c.db.prepare('SELECT estado FROM int_tarefas WHERE id = ?1').bind(t.id).first()).estado, 'EM_EXECUCAO');
  } finally { await L.c.fechar(); }
});

test('GRA-2-A1 no host: H-45/H-40/E-3 nunca viram PROPOSTA_DE_FECHO com o produto original; H-35/H-36 sim; local intacto', async () => {
  const B5 = await import('../lotes/b5.mjs');
  const itens = 101;
  const p = { itens, e3: true, ids: { base_h45: '00000000-0000-4000-8000-000000000000', t_h36: 'x', liberar_h36: 'y', e3_fora: 'f', e3_lixeira: 'l' } };
  const ids = Array.from({ length: itens }, (_, i) => `${p.ids.base_h45.slice(0, 24)}${(i + 1).toString(16).padStart(12, '0')}`);
  const pag = (dia, ciclo, ini, fim, de, ate, inicio_do_ciclo) => ({ estado: 'CONCLUIDA', dia, ids: ids.slice(de, ate), cob: { universo: itens, ciclo, inicio_do_ciclo, fim, desde: ini, ate: fim ? null : ate } });
  const conferencias = [
    { ...pag('d1', 1, null, 0, 0, 100, 1) },
    { ...pag('d2', 1, 100, 1, 100, 101, 0) },
    { ...pag('d3', 2, null, 0, 0, 100, 1) },
  ];
  const r = { conferencias: JSON.stringify(conferencias), h45_ausentes: 0, reconciliacoes_por_dia: JSON.stringify([{ d: 'd1', n: 1 }, { d: 'd2', n: 1 }, { d: 'd3', n: 1 }]), divergencias_repetidas: 0,
    ancoras_novas: 2, ancoras_duplicadas: 0, ancoras_exportadas: 2, h36_liberada: 1, h36_estado: 'FALHA_DEFINITIVA', h36_erro: 'ANCORA_DIVERGENTE', e3_fora: 1, e3_lixeira: 1 };
  const host = Object.fromEntries(B5.avaliarFecho([r], { local: false, plano: p }).map((c) => [c.criterio, c]));
  for (const k of B5.AFETADOS_GRA_2_A1) {
    assert.notEqual(host[k].status, 'PROPOSTA_DE_FECHO', k);
    assert.match(host[k].limitacao, /GRA-2-A1/, k);
  }
  assert.equal(host['H-45'].status, 'PARCIAL_BLOQUEADO_GRA-2-A1');
  assert.equal(host['H-40'].status, 'PARCIAL_BLOQUEADO_GRA-2-A1');
  for (const k of ['H-35', 'H-36']) assert.doesNotMatch(host[k].limitacao ?? '', /GRA-2-A1/, k);
  const loc = Object.fromEntries(B5.avaliarFecho([r], { local: true, plano: p }).map((c) => [c.criterio, c]));
  for (const k of ['H-45', 'H-40', 'H-35', 'H-36', 'E-3']) assert.equal(loc[k].status, 'LOCAL_OK', k);
});
