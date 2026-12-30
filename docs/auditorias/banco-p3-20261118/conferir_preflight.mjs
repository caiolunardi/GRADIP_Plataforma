// Conferencia remota SOMENTE DE LEITURA, executada pelo responsavel (D-040).
// Uso: node conferir_preflight.mjs <preparo P3> <pasta P2> [ferramentas]
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const SHA = '2a904de5e6c2fe79e2bd1e6343dda56e241f8c39';
const P2 = 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba';
const BANCO = 'gradip-homologacao';
const PERFIL = 'gradip-institucional';
const VERSAO = '4.162.0';
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const FONTES = {
  'docs/banco/homologacao/p3_preflight.mjs': '01c2b0da5c0d971870d4922aae567b677054cec2',
  'docs/banco/ferramentas/migracoes.mjs': 'e21db7f3d2740ee4a3b1dcef1d28b0d226c488c0',
  'docs/banco/ensaios/p1-local/sql.mjs': '0b504d35609b15c4c62f242d8f781b87b428170a',
};

function recusar(motivo) { throw new Error(motivo); }
function json(texto, etapa) {
  try { return JSON.parse(texto); } catch { recusar(etapa + ': JSON_INVALIDO'); }
}
function ler(arquivo, etapa) {
  try { return readFileSync(arquivo, 'utf8'); } catch { recusar(etapa + ': ARQUIVO_AUSENTE_OU_ILEGIVEL'); }
}

export async function conferir({ preparo, provaP2, ferramentas, chamar = spawnSync }) {
  preparo = resolve(preparo); provaP2 = resolve(provaP2);
  const prova = json(ler(join(provaP2, 'prova.json'), 'PROVA_P2'), 'PROVA_P2');
  if (prova?.nome !== BANCO || prova.revisao !== P2 || !UUID.test(prova.id ?? '') ||
      !/^[0-9a-f]{32}$/i.test(prova.conta_esperada ?? '') ||
      /^00000000-0000-4000-8000-0000000000d[23]$/i.test(prova.id)) recusar('PROVA_P2_INVALIDA');
  const resumo = json(ler(join(preparo, 'preparo.json'), 'PREPARO_P3'), 'PREPARO_P3');
  if (resumo.preparo_p3 !== 'OK' || resumo.revisao !== SHA || resumo.wrangler !== VERSAO ||
      resumo.banco !== BANCO || resumo.empacotamento !== 'OK' || resumo.operacoes_remotas !== 0) recusar('PREPARO_P3_DIVERGENTE');
  const config = join(preparo, 'wrangler.homologacao.jsonc');
  const cfg = json(ler(config, 'CONFIGURACAO').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), 'CONFIGURACAO');
  const h = cfg.env?.homologacao;
  if (cfg.account_id !== prova.conta_esperada || (h?.account_id && h.account_id !== prova.conta_esperada) ||
      h?.name !== 'gradip-banco-homologacao' || !Array.isArray(h.d1_databases) || h.d1_databases.length !== 1 ||
      h.d1_databases[0].binding !== 'BANCO' || h.d1_databases[0].database_name !== BANCO ||
      h.d1_databases[0].database_id !== prova.id) recusar('CONFIGURACAO_DIVERGE_DA_PROVA_P2');
  const codigo = join(preparo, 'codigo');
  for (const [nome, esperado] of Object.entries(FONTES)) {
    // git archive aplica core.autocrlf: no Windows a exportacao pode ter
    // CRLF. O blob Git esperado usa LF. Normalizar so os finais CRLF;
    // nenhum outro byte, BOM, espaco ou conteudo e descartado.
    const texto = ler(join(codigo, nome), 'FONTE_AUDITADA').replace(/\r\n/g, '\n');
    const bytes = Buffer.from(texto, 'utf8');
    const obtido = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (obtido !== esperado) recusar('FONTE_DIVERGE_DO_CODIGO_AUDITADO:' + nome);
  }
  const { CONSULTA, avaliarSaida } = await import(pathToFileURL(join(codigo, 'docs/banco/homologacao/p3_preflight.mjs')).href);
  let bin;
  const candidatas = ferramentas ? [ferramentas] : [
    join(provaP2, 'ferramentas'), join(provaP2, '..', 'P1-e330bd6', 'ensaio', 'ferramentas'),
    join(preparo, '..', 'ferramentas'),
  ];
  for (const pasta of candidatas) {
    const manifesto = join(pasta, 'node_modules/wrangler/package.json');
    const candidato = join(pasta, 'node_modules/wrangler/bin/wrangler.js');
    if (existsSync(manifesto) && existsSync(candidato) && json(ler(manifesto, 'WRANGLER'), 'WRANGLER').version === VERSAO) {
      bin = candidato; break;
    }
  }
  if (!bin) recusar('WRANGLER_4.162.0_NAO_LOCALIZADO');
  const saidas = mkdtempSync(join(preparo, 'preflight-'));
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: prova.conta_esperada, CLOUDFLARE_AUTH_PROFILE: PERFIL,
    CI: '1', DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false',
    WRANGLER_LOG_PATH: join(saidas, 'wrangler.log') };
  for (const k of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL']) delete env[k];
  const wr = (etapa, args) => {
    const r = chamar(process.execPath, [bin, ...args], { cwd: preparo, env, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
    writeFileSync(join(saidas, etapa + '.stdout.json'), r.stdout ?? '', { mode: 0o600 });
    writeFileSync(join(saidas, etapa + '.stderr.txt'), r.stderr ?? '', { mode: 0o600 });
    if (r.status !== 0) recusar(etapa + ': WRANGLER_FALHOU; confira o log privado em ' + saidas);
    return r.stdout;
  };
  const sessao = json(wr('01-whoami', ['whoami', '--json']), 'WHOAMI');
  if (!Array.isArray(sessao?.accounts) || !sessao.accounts.some(a => a?.id === prova.conta_esperada)) recusar('PERFIL_GRADIP_INSTITUCIONAL_SEM_ACESSO_A_CONTA_ESPERADA');
  const bancos = json(wr('02-d1-list', ['d1', 'list', '--json']), 'D1_LIST');
  if (!Array.isArray(bancos) || bancos.some(b => typeof b?.name !== 'string' || !UUID.test(b?.uuid ?? ''))) recusar('D1_LIST_INVALIDO');
  const alvos = bancos.filter(b => b.name === BANCO);
  if (alvos.length !== 1 || alvos[0].uuid !== prova.id) recusar('NOME_OU_UUID_DIVERGE_DA_PROVA_P2');
  const info = json(wr('03-d1-info', ['d1', 'info', BANCO, '--json']), 'D1_INFO');
  if (info?.uuid !== prova.id || (info.name !== undefined && info.name !== BANCO)) recusar('D1_INFO_DIVERGE_DA_PROVA_P2');
  const bruto = wr('04-preflight', ['d1', 'execute', 'BANCO', '--env', 'homologacao', '--config', config, '--remote', '--json', '--command', CONSULTA]);
  const resultado = avaliarSaida(bruto);
  const saida = { preflight_p3: resultado.situacao, revisao: SHA, banco: BANCO,
    conta_confirmada: true, nome_confirmado: true, uuid_confirmado: true,
    somente_leitura: true, tem_0042: resultado.tem_0042 ?? null, em_execucao: resultado.em_execucao ?? null,
    vigentes: resultado.vigentes ?? null, vencidas: resultado.vencidas ?? null,
    motivo: resultado.motivo ?? null, pasta_saidas: saidas };
  writeFileSync(join(saidas, 'resumo.json'), JSON.stringify(saida, null, 2) + '\n', { mode: 0o600 });
  return { saida, codigo: resultado.saida };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length < 4 || process.argv.length > 5) recusar('USO: node conferir_preflight.mjs <preparo P3> <pasta P2> [ferramentas]');
    const r = await conferir({ preparo: process.argv[2], provaP2: process.argv[3], ferramentas: process.argv[4] });
    console.log(JSON.stringify(r.saida));
    process.exitCode = r.codigo;
  } catch (e) {
    console.log(JSON.stringify({ preflight_p3: 'RECUSADO', motivo: e.message, somente_leitura: true }));
    process.exitCode = 2;
  }
}
