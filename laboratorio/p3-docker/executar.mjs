import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { AQUI, FERRAMENTAS, PRODUTO, versoes } from './dependencias.mjs';
import { json, sha256, conferirFonte, conferirCobertura, conferirBase, avaliarGates, relatorioCobertura } from './contrato.mjs';
import assert from 'node:assert/strict';

const args = process.argv.slice(2);
const valor = (flag, padrao) => { const i = args.indexOf(flag); return i < 0 ? padrao : args[i + 1]; };
const desenvolvimento = args.includes('--desenvolvimento');
const origem = resolve(valor('--fonte', '/input/product'));
const work = resolve(valor('--trabalho', '/work/execucao'));
const saidas = resolve(valor('--saidas', '/reports'));
const dentro = (a, b) => { const r = relative(a, b); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };
assert.ok(!dentro(origem, saidas) && !dentro(origem, work), 'Saidas e trabalho precisam ficar fora do produto');
assert.ok(!dentro(work, saidas) && !dentro(saidas, work), 'Trabalho e saidas precisam ser independentes');
// Não reaproveitar arquivos de uma execução anterior como provas novas.
assert.ok(!existsSync(join(saidas, 'summary.json')), 'Pasta ja executada; crie nova rodada');
assert.ok(!existsSync(work) || readdirSync(work).length === 0, 'Trabalho precisa estar vazio');
mkdirSync(work, { recursive: true }); mkdirSync(saidas, { recursive: true });
const inicio = new Date().toISOString(), gates = [];
const mapa = json(join(AQUI, 'cobertura.json'));
const manifesto = json(join(AQUI, 'fontes.json'));
const fonte = join(work, 'produto');
let base, integracao, erroFatal;
const safeEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLOUDFLARE_|CF_|GOOGLE_|GITHUB_|GH_|AWS_|AZURE_|OPENAI_|ANTHROPIC_)/.test(k)));
const env = { ...safeEnv, CI: '1', DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', WRANGLER_FERRAMENTAS: FERRAMENTAS };

async function comando(cmd, argv, file, cwd, timeout = 1800000) {
  const { createWriteStream } = await import('node:fs');
  const log = createWriteStream(join(saidas, file), { flags: 'wx' });
  const filho = spawn(cmd, argv, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  filho.stdout.pipe(log, { end: false }); filho.stderr.pipe(log, { end: false });
  // Mensagem de atividade para o operador, sem despejar stdout/credenciais.
  const heartbeat = setInterval(() => console.log(JSON.stringify({ laboratorio: 'EM_EXECUCAO', etapa: file })), 30000);
  const timer = setTimeout(() => filho.kill('SIGTERM'), timeout);
  let reason;
  const code = await new Promise((ok) => { filho.once('error', (e) => { reason = e.code; ok(-1); }); filho.once('close', (c) => ok(c ?? -1)); });
  clearTimeout(timer); clearInterval(heartbeat);
  await new Promise((ok) => log.end(ok));
  assert.equal(code, 0, `Falhou ${file}: ${reason || code}`);
}
async function gate(id, fn) {
  console.log(JSON.stringify({ laboratorio: id, estado: 'INICIANDO' }));
  const start = performance.now();
  try { const prova = await fn(); gates.push({ id, resultado: 'PASS', tempo_ms: Math.round(performance.now() - start), prova: prova || {} }); }
  catch (e) { gates.push({ id, resultado: 'FAIL', tempo_ms: Math.round(performance.now() - start), motivo: e.code || e.name }); throw e; }
}
try {
  await gate('fontes', async () => {
    const v = conferirFonte(origem, manifesto);
    // Cópia descartável: o ensaio original pode gerar seus temporários.
    cpSync(origem, fonte, { recursive: true });
    conferirFonte(fonte, manifesto); conferirCobertura(mapa);
    return v;
  });
  await gate('ferramentas', async () => {
    const v = versoes(), expected = json(join(AQUI, 'package.json')).dependencies;
    assert.deepEqual(v, expected);
    const [major, minor] = process.versions.node.split('.').map(Number); assert.ok(major > 22 || major === 22 && minor >= 13);
    await import('node:sqlite');
    if (!desenvolvimento) {
      assert.equal(process.env.GRADIP_DOCKER_CONTAINER, '1', 'Use o Compose ou declare desenvolvimento');
      assert.ok(Object.values(networkInterfaces()).flat().filter(Boolean).every((x) => x.internal), 'Runtime precisa estar sem rede externa');
    }
    return { node: process.versions.node, ...v, modo: desenvolvimento ? 'COMPONENTES_DIRETOS' : 'DOCKER_OFFLINE' };
  });
  await gate('contrato', async () => {
    await comando(process.execPath, ['--no-warnings', '--test', ...readdirSync(join(AQUI, 'testes')).filter((f) => f.endsWith('.test.mjs')).map((f) => join(AQUI, 'testes', f))], 'contrato.tap', AQUI, 120000);
  });
  await gate('base', async () => {
    const out = join(saidas, 'base');
    await comando('bash', [join(fonte, 'docs/banco/ensaios/p3-local/reproduzir.sh'), join(work, 'base'), out], 'base.log', fonte);
    const suites = readdirSync(join(fonte, 'tests/banco')).filter((f) => f.endsWith('.test.mjs')).map((f) => f.replace('.test.mjs', ''));
    base = conferirBase(out, suites); return base;
  });
  await gate('integracao', async () => {
    // Processo separado dá prazo e término definidos ao navegador/workerd.
    const out = join(saidas, 'integracao');
    await comando(process.execPath, ['--no-warnings', join(AQUI, 'integracao.mjs'), fonte, out], 'integracao.log', fonte, 180000);
    integracao = json(join(out, 'integracao.json'));
    assert.equal(integracao.resultado, 'PASS'); assert.equal(integracao.nao_executadas, 0);
    return { etapas: integracao.etapas.length, navegador: true };
  });
  await gate('fontes_depois', async () => { conferirFonte(origem, manifesto); return conferirFonte(fonte, manifesto); });
} catch (e) { erroFatal = e; console.error(`Laboratorio interrompido: ${e.message}`); }

// Mesmo com falha de um subprocesso, preservar os resultados parciais.
if (!integracao && existsSync(join(saidas, 'integracao/integracao.json'))) integracao = json(join(saidas, 'integracao/integracao.json'));
const resultado = avaliarGates(gates, integracao);
const cobertura = relatorioCobertura(mapa, base, integracao);
writeFileSync(join(saidas, 'cobertura-resultados.json'), JSON.stringify({ schema: 1, criterios: cobertura }, null, 2) + '\n');
const summary = {
  schema: 1, laboratorio_p3: resultado, execucao: desenvolvimento ? 'COMPONENTES_DIRETOS_SEM_DOCKER' : 'DOCKER_OFFLINE',
  inicio, fim: new Date().toISOString(), produto: PRODUTO, gates,
  testes_originais: base ? { passam: base.passam, total: base.testes, casos: base.casos_registrados } : null,
  integracao: integracao ? { resultado: integracao.resultado, passam: integracao.etapas.filter((x) => x.resultado === 'PASS').length, total_obrigatorio: 17, nao_executadas: integracao.nao_executadas } : null,
  remoto: { h_encerrados_antes: 20, h_encerrados_depois: 20, h_abertos: 34, e_abertos: 5, e_condicional: 1, p3_integral: 'PENDENTE', alterado_por_este_executor: false },
  docker_validado_nesta_execucao: !desenvolvimento && resultado === 'PASS',
  credenciais_reais: 'NAO_CARREGADAS', google: 'SIMULADO', d1: 'LOCAL', deploy: false,
  proxima_acao: resultado === 'PASS' ? 'REVISAR_RELATORIO_E_AGRUPAR_PROVAS_EXTERNAS' : 'CORRIGIR_HARNESS_OU_REPORTAR_DEFEITO_SEM_MUDAR_PRODUTO',
};
writeFileSync(join(saidas, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
let md = `# GRADIP P3 — relatório automático\n\nResultado local: **${resultado}**. Execução: ${summary.execucao}.\n\nProduto: \`${PRODUTO}\`. Google simulado; D1/workerd local. Os resultados locais não encerram critérios remotos.\n\n`;
md += `Testes originais: ${base ? `${base.passam}/${base.testes}; ${base.casos_registrados} casos` : 'não concluídos'}. Integração: ${summary.integracao?.passam || 0}/17.\n\n`;
md += '| Gate | Resultado |\n|---|---|\n' + gates.map((g) => `| ${g.id} | ${g.resultado} |`).join('\n');
md += '\n\nEstado remoto preservado: 20 H encerrados, 34 H abertos, 5 E pendentes e E6 condicional. P3 integral permanece pendente.\n\n';
md += '| Critério | Estado remoto | Modo residual |\n|---|---|---|\n' + cobertura.map((c) => `| ${c.id} | ${c.status_remoto_depois} | ${c.modo_residual} |`).join('\n') + '\n';
writeFileSync(join(saidas, 'report.md'), md);
const arquivos = [];
function listar(dir, prefix = '') { for (const d of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, d.name), r = prefix + d.name; if (d.isDirectory()) listar(p, r + '/'); else if (d.isFile() && r !== 'SHA256SUMS') arquivos.push(`${sha256(readFileSync(p))}  ${r}`); } }
listar(saidas); writeFileSync(join(saidas, 'SHA256SUMS'), arquivos.sort().join('\n') + '\n');
console.log(JSON.stringify({ laboratorio_p3: resultado, execucao: summary.execucao, originais: summary.testes_originais, integracao: summary.integracao, p3_integral: 'PENDENTE', saidas }));
process.exitCode = resultado === 'PASS' && !erroFatal ? 0 : 1;
