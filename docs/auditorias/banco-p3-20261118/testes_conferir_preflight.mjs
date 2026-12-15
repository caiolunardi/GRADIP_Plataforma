import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { conferir } from './conferir_preflight.mjs';

const origem = resolve(process.argv[2] ?? new URL('./codigo', import.meta.url).pathname);
const raiz = mkdtempSync(join(tmpdir(), 'gradip-p3-preflight-ficticio-'));
const conta = '1'.repeat(32), id = '11111111-1111-4111-8111-111111111111';
const configBase = { account_id: conta, env: { homologacao: { name: 'gradip-banco-homologacao',
  d1_databases: [{ binding: 'BANCO', database_name: 'gradip-homologacao', database_id: id }] } } };
const linha = { tem_0042: 0, em_execucao: 0, vigentes: 0, vencidas: 0, emails: 0,
  ultima_reserva_ate: null, tratamento_registrado: 0, agora: '2026-11-18T15:30:00.000Z' };
const variantes = [
  ['ok', {}, 0, 4, 'OK'],
  ['crlf-Windows', { crlf: true }, 0, 4, 'OK'],
  ['crlf-conteudo-alterado', { crlf: true, alterarFonte: true }, 2, 0],
  ['conta-divergente', { conta: '2'.repeat(32) }, 2, 1],
  ['whoami-invalido', { whoami: '' }, 2, 1],
  ['uuid-divergente-na-lista', { idLista: '22222222-2222-4222-8222-222222222222' }, 2, 2],
  ['uuid-divergente-no-info', { idInfo: '22222222-2222-4222-8222-222222222222' }, 2, 3],
  ['erro-wrangler-com-json-de-sucesso', { status: 1 }, 2, 4],
  ['success-falso', { bruto: JSON.stringify([{ success: false, results: [linha] }]) }, 2, 4, 'RECUSADO'],
  ['json-vazio', { bruto: '' }, 2, 4, 'RECUSADO'],
  ['duas-linhas', { bruto: JSON.stringify([{ success: true, results: [linha, linha] }]) }, 2, 4, 'RECUSADO'],
  ['reserva-vigente', { linha: { ...linha, em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2026-11-18T15:31:00.000Z' } }, 3, 4, 'PARADA'],
  ['reserva-vencida', { linha: { ...linha, em_execucao: 1, vencidas: 1, emails: 1, ultima_reserva_ate: '2026-11-18T15:29:00.000Z' } }, 4, 4, 'TRATAR'],
  ['0042-ja-aplicada', { linha: { ...linha, tem_0042: 1 } }, 0, 4, 'JA_APLICADA'],
  ['configuracao-divergente', { config: { ...configBase, account_id: '2'.repeat(32) } }, 2, 0],
  ['fonte-alterada', { alterarFonte: true }, 2, 0],
  ['prova-ausente', { semProva: true }, 2, 0],
];
let passou = 0;
for (const [nome, v, esperado, chamadasEsperadas, situacao] of variantes) {
  const caso = join(raiz, nome), preparo = join(caso, 'preparo'), provaP2 = join(caso, 'p2'), ferramentas = join(caso, 'ferramentas');
  mkdirSync(preparo, { recursive: true }); mkdirSync(provaP2);
  cpSync(origem, join(preparo, 'codigo'), { recursive: true });
  if (v.crlf) {
    for (const nome of ['docs/banco/homologacao/p3_preflight.mjs', 'docs/banco/ferramentas/migracoes.mjs', 'docs/banco/ensaios/p1-local/sql.mjs']) {
      const arquivo = join(preparo, 'codigo', nome);
      writeFileSync(arquivo, readFileSync(arquivo, 'utf8').replace(/\r?\n/g, '\r\n'));
    }
  }
  mkdirSync(join(ferramentas, 'node_modules/wrangler/bin'), { recursive: true });
  writeFileSync(join(ferramentas, 'node_modules/wrangler/package.json'), '{"version":"4.162.0"}');
  writeFileSync(join(ferramentas, 'node_modules/wrangler/bin/wrangler.js'), '// nao executado');
  if (!v.semProva) writeFileSync(join(provaP2, 'prova.json'), JSON.stringify({ nome: 'gradip-homologacao', conta_esperada: conta, id,
    revisao: 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba' }));
  writeFileSync(join(preparo, 'preparo.json'), JSON.stringify({ preparo_p3: 'OK', revisao: '2a904de5e6c2fe79e2bd1e6343dda56e241f8c39',
    wrangler: '4.162.0', banco: 'gradip-homologacao', empacotamento: 'OK', operacoes_remotas: 0 }));
  writeFileSync(join(preparo, 'wrangler.homologacao.jsonc'), JSON.stringify(v.config ?? configBase));
  if (v.alterarFonte) {
    const arquivo = join(preparo, 'codigo/docs/banco/homologacao/p3_preflight.mjs');
    const texto = readFileSync(arquivo, 'utf8');
    assert.ok(texto.includes('AS tem_0042'));
    writeFileSync(arquivo, texto.replace('AS tem_0042', 'AS tem_0043'));
  }
  const chamadas = [];
  const chamar = (executavel, args, opts) => {
    const cmd = args.slice(1); chamadas.push(cmd);
    assert.equal(opts.env.CLOUDFLARE_ACCOUNT_ID, conta);
    assert.equal(opts.env.CLOUDFLARE_AUTH_PROFILE, 'gradip-institucional');
    for (const k of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL']) assert.equal(opts.env[k], undefined);
    if (cmd[0] === 'whoami') return { status: 0, stdout: v.whoami ?? JSON.stringify({ accounts: [{ id: v.conta ?? conta }] }), stderr: '' };
    if (cmd[1] === 'list') return { status: 0, stdout: JSON.stringify([{ name: 'gradip-homologacao', uuid: v.idLista ?? id }]), stderr: '' };
    if (cmd[1] === 'info') return { status: 0, stdout: JSON.stringify({ name: 'gradip-homologacao', uuid: v.idInfo ?? id }), stderr: '' };
    assert.deepEqual(cmd.slice(0, 5), ['d1', 'execute', 'BANCO', '--env', 'homologacao']);
    assert.ok(cmd.includes('--remote')); assert.ok(cmd.includes('--json'));
    assert.match(cmd.at(-1), /^SELECT /); assert.equal(cmd.at(-2), '--command');
    return { status: v.status ?? 0, stdout: v.bruto ?? JSON.stringify([{ success: true, results: [v.linha ?? linha] }]), stderr: '' };
  };
  let codigo = 2, resultado;
  try { resultado = await conferir({ preparo, provaP2, ferramentas, chamar }); codigo = resultado.codigo; }
  catch (e) { assert.ok(e instanceof Error); }
  assert.equal(codigo, esperado, nome);
  assert.equal(chamadas.length, chamadasEsperadas, nome);
  if (situacao) assert.equal(resultado.saida.preflight_p3, situacao, nome);
  if (resultado) {
    const texto = JSON.stringify(resultado.saida);
    assert.ok(!texto.includes(conta)); assert.ok(!texto.includes(id));
    assert.equal(resultado.saida.somente_leitura, true);
  }
  console.log(JSON.stringify({ caso: nome, ok: true, saida: codigo, chamadas: chamadas.length })); passou++;
}
console.log(JSON.stringify({ testes: variantes.length, ok: passou, falhos: 0, wrangler_real_executado: false, dados: 'ficticios' }));
