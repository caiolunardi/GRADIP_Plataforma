import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { PRODUTO } from './dependencias.mjs';

export const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const jsonl = (p) => readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const git = (dir, args) => {
  const r = spawnSync('git', ['-c', 'safe.directory=*', '-C', dir, ...args], { encoding: 'utf8' });
  assert.equal(r.status, 0, 'Git indisponivel'); return r.stdout.trim();
};

export function conferirFonte(dir, manifesto) {
  assert.equal(manifesto.produto, PRODUTO);
  assert.equal(git(dir, ['rev-parse', 'HEAD']), PRODUTO, 'Revisao de produto divergente');
  assert.equal(git(dir, ['rev-parse', 'HEAD^{tree}']), manifesto.arvore, 'Arvore Git divergente');
  for (const x of manifesto.arquivos) {
    assert.ok(!x.path.includes('..') && !x.path.startsWith('/') && ['100644', '100755'].includes(x.mode), 'Caminho ou modo nao autorizado');
    const b = readFileSync(join(dir, x.path));
    assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'), x.blob, `Fonte alterada: ${x.path}`);
  }
  assert.equal(git(dir, ['status', '--porcelain', '--untracked-files=no']), '', 'Checkout sujo');
  return { produto: PRODUTO, arquivos: manifesto.arquivos.length, arvore: manifesto.arvore, limpa: true };
}

export function conferirCobertura(m) {
  assert.equal(m.produto, PRODUTO);
  assert.equal(m.criterios.length, 61);
  assert.equal(new Set(m.criterios.map((x) => x.id)).size, 61);
  const h = m.criterios.filter((x) => x.id.startsWith('H-'));
  const e = m.criterios.filter((x) => x.id.startsWith('E-'));
  assert.equal(h.length, 54); assert.equal(e.length, 7);
  assert.equal(h.filter((x) => x.status_remoto.startsWith('ENCERRADO')).length, 20);
  assert.equal(h.filter((x) => !x.status_remoto.startsWith('ENCERRADO')).length, 34);
  assert.equal(e.filter((x) => x.status_remoto === 'PENDENTE').length, 5);
  assert.ok(m.criterios.every((x) => x.resultado_local_fecha_remoto === false));
  assert.equal(e.filter((x) => x.status_remoto === 'CONDICIONAL_NAO_ACIONADO').length, 1);
  return { h_encerrados_preservados: 20, h_abertos: 34, e_pendentes: 5, e_condicional: 1 };
}

const ETAPAS = ['ddl_conferir','ddl_conferir_relogio_5000ms','ddl_conferir_relogio_-5000ms','dicionario_conferir','campos_conferir','migracoes_conferir','aplicacao_limpa','expansao_homologacao','suites','controle_c13g_relogio_5000ms','controle_c13g_relogio_-5000ms'];
export function conferirBase(out, suitesEsperadas) {
  const etapas = jsonl(join(out, 'etapas.jsonl'));
  assert.deepEqual(etapas.map((x) => x.etapa), ETAPAS, 'Etapas ausentes ou repetidas');
  assert.ok(etapas.every((x) => x.saida === 0), 'Etapa falhou');
  const linhas = jsonl(join(out, 'matriz.jsonl')), resumo = linhas.at(-1).resumo;
  assert.deepEqual(resumo, { testes: 178, passam: 178, falham: 0, casos_registrados: 140 }, 'Suite incompleta');
  const suites = readdirSync(out).filter((f) => f.endsWith('.tap')).sort();
  assert.deepEqual(suites, suitesEsperadas.map((x) => `${x}.tap`).sort(), 'Suite original omitida');
  const porSuite = [];
  for (const s of suites) {
    const txt = readFileSync(join(out, s), 'utf8');
    assert.ok(!/^not ok /m.test(txt), `Teste falhou: ${s}`);
    assert.ok(!/^(?:ok|not ok) .*# (?:SKIP|TODO)/mi.test(txt), `Teste pulado: ${s}`);
    assert.match(txt, /^# fail 0$/m, `TAP incompleto: ${s}`);
    assert.match(txt, /^# cancelled 0$/m, `TAP cancelado: ${s}`);
    const n = Number(/^# tests (\d+)$/m.exec(txt)?.[1]);
    assert.equal([...txt.matchAll(/^ok \d+ - .+$/mg)].length, n, `TAP sem todas as provas: ${s}`);
    assert.ok(txt.split('\n').includes(`1..${n}`), `Plano TAP incompleto: ${s}`);
    porSuite.push({ suite: s.replace(/\.tap$/, ''), resultado: 'PASS', testes: n });
  }
  assert.equal(porSuite.reduce((n, x) => n + x.testes, 0), 178);
  for (const f of ['catalogo_local.jsonl', 'catalogo_homologacao.jsonl']) {
    const c = jsonl(join(out, f)); assert.equal(c.length, 6);
    assert.ok(c.slice(0, 5).every((x) => x.ok === true));
    assert.deepEqual(c.at(-1).resumo, { itens: 5, ok: 5, falhos: [] });
  }
  const v = json(join(out, 'versoes.json'));
  assert.equal(v.commit, PRODUTO); assert.equal(v.arvore_limpa, true);
  assert.equal(v.wrangler, '4.162.0');
  return { ...resumo, etapas: etapas.length, suites: porSuite, catalogo: '5/5', violacoes_fk: 0 };
}

export function avaliarGates(gates, integracao) {
  const nomes = ['fontes', 'ferramentas', 'contrato', 'base', 'integracao', 'fontes_depois'];
  return gates.length === nomes.length && new Set(gates.map((g) => g.id)).size === nomes.length && nomes.every((n) => gates.some((g) => g.id === n && g.resultado === 'PASS')) &&
    integracao?.resultado === 'PASS' && integracao.navegador_solicitado === true && integracao.nao_executadas === 0 && integracao.etapas.length === 17 && integracao.etapas.every((x) => x.resultado === 'PASS') ? 'PASS' : 'FAIL';
}

export function relatorioCobertura(m, base, integracao) {
  return m.criterios.map((c) => ({ ...c,
    suporte_local: c.suites_locais_relacionadas.map((s) => ({ suite: s, resultado: base?.suites?.find((x) => x.suite === s)?.resultado || 'NAO_EXECUTADO', alcance: 'REGRESSAO_LOCAL_RELACIONADA_NAO_FECHO_DO_CRITERIO' })),
    integracoes_relacionadas: (integracao?.etapas || []).filter((x) => x.criterios.includes(c.id)).map((x) => ({ etapa: x.id, resultado: x.resultado })),
    status_remoto_depois: c.status_remoto,
  }));
}
