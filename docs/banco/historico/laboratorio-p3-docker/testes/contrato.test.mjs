// Testes do executor: uma saída truncada/antiga ou um navegador pulado
// não pode transformar o laboratório em PASS. Não são critérios H remotos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AQUI, PRODUTO } from '../dependencias.mjs';
import { json, conferirBase, conferirCobertura, avaliarGates, relatorioCobertura } from '../contrato.mjs';

const etapas = ['ddl_conferir','ddl_conferir_relogio_5000ms','ddl_conferir_relogio_-5000ms','dicionario_conferir','campos_conferir','migracoes_conferir','aplicacao_limpa','expansao_homologacao','suites','controle_c13g_relogio_5000ms','controle_c13g_relogio_-5000ms'];
const suites = ['p3_login', 'p3_adaptador', 'p3_gmail'];
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'gradip-contrato-'));
  const jl = (f, xs) => writeFileSync(join(dir, f), xs.map((x) => JSON.stringify(x)).join('\n') + '\n');
  jl('etapas.jsonl', etapas.map((etapa) => ({ etapa, saida: 0 })));
  jl('matriz.jsonl', [{ resumo: { testes: 178, passam: 178, falham: 0, casos_registrados: 140 } }]);
  for (const [i, s] of suites.entries()) {
    const n = i < 2 ? 60 : 58;
    writeFileSync(join(dir, s + '.tap'), `TAP version 13\n${Array.from({ length: n }, (_, j) => `ok ${j + 1} - fixture ${j + 1}`).join('\n')}\n1..${n}\n# tests ${n}\n# fail 0\n# cancelled 0\n`);
  }
  const c = [...Array.from({ length: 5 }, (_, i) => ({ id: i, ok: true })), { resumo: { itens: 5, ok: 5, falhos: [] } }];
  jl('catalogo_local.jsonl', c); jl('catalogo_homologacao.jsonl', c);
  writeFileSync(join(dir, 'versoes.json'), JSON.stringify({ commit: PRODUTO, arvore_limpa: true, wrangler: '4.162.0' }));
  return { dir, fechar: () => rmSync(dir, { recursive: true, force: true }) };
}

test('contrato: saída completa e consistente é aceita', () => {
  const f = fixture(); try { assert.equal(conferirBase(f.dir, suites).passam, 178); } finally { f.fechar(); }
});
test('contrato: não confia só em exit 0/resumo se houve teste pulado', () => {
  const f = fixture(); try {
    writeFileSync(join(f.dir, 'p3_login.tap'), 'ok 1 - login # SKIP\n# tests 60\n# fail 0\n# cancelled 0\n');
    assert.throws(() => conferirBase(f.dir, suites), /Teste pulado/);
  } finally { f.fechar(); }
});
test('contrato: catálogo divergente não passa apesar de resumo de testes verde', () => {
  const f = fixture(); try {
    writeFileSync(join(f.dir, 'catalogo_local.jsonl'), '{"ok":false}\n');
    assert.throws(() => conferirBase(f.dir, suites));
  } finally { f.fechar(); }
});
test('contrato: TAP truncado e etapa ausente são recusados', () => {
  const f = fixture(); try {
    writeFileSync(join(f.dir, 'p3_login.tap'), 'ok 1 - inicio\n');
    assert.throws(() => conferirBase(f.dir, suites), /TAP incompleto/);
    writeFileSync(join(f.dir, 'etapas.jsonl'), '{"etapa":"suites","saida":0}\n');
    assert.throws(() => conferirBase(f.dir, suites), /Etapas ausentes/);
  } finally { f.fechar(); }
});
test('contrato: revisão diferente não herda a prova', () => {
  const f = fixture(); try {
    writeFileSync(join(f.dir, 'versoes.json'), JSON.stringify({ commit: 'outro', arvore_limpa: true, wrangler: '4.162.0' }));
    assert.throws(() => conferirBase(f.dir, suites));
  } finally { f.fechar(); }
});
test('contrato: falta de navegador, integração omitida ou gate falho nunca dão PASS', () => {
  const gates = ['fontes','ferramentas','contrato','base','integracao','fontes_depois'].map((id) => ({ id, resultado: 'PASS' }));
  const i = { resultado: 'PASS', navegador_solicitado: true, nao_executadas: 0, etapas: Array.from({ length: 17 }, () => ({ resultado: 'PASS' })) };
  assert.equal(avaliarGates(gates, i), 'PASS');
  assert.equal(avaliarGates(gates, { ...i, navegador_solicitado: false }), 'FAIL');
  assert.equal(avaliarGates(gates, { ...i, etapas: i.etapas.slice(1) }), 'FAIL');
  assert.equal(avaliarGates(gates.slice(1), i), 'FAIL');
  assert.equal(avaliarGates([...gates, gates[0]], i), 'FAIL');
  assert.equal(avaliarGates([...gates.slice(0, -1), { id: 'fontes_depois', resultado: 'FAIL' }], i), 'FAIL');
});
test('contrato: matriz completa preserva 20 fechos e não promove local a remoto', () => {
  const m = json(join(AQUI, 'cobertura.json')); assert.equal(conferirCobertura(m).h_abertos, 34);
  const r = relatorioCobertura(m, { suites: suites.map((suite) => ({ suite, resultado: 'PASS' })) }, { etapas: [] });
  assert.ok(r.every((x) => x.status_remoto_depois === x.status_remoto));
  const adulterada = structuredClone(m); adulterada.criterios[0].resultado_local_fecha_remoto = true;
  assert.throws(() => conferirCobertura(adulterada));
  const duplicada = structuredClone(m); duplicada.criterios[0].id = duplicada.criterios[1].id;
  assert.throws(() => conferirCobertura(duplicada));
});
