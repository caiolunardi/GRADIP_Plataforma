// Aplicacao exclusiva da 0046 pelo responsavel (D-040), apos as 13 migrations do P3.
// Aceita apenas os estados auditados 13 ou 14; nao importa dados nem publica Worker.
// Uso: node aplicar_p3.mjs <preparo P3> <pasta P2> [ferramentas]
import { readFileSync, writeFileSync, readdirSync, mkdirSync, mkdtempSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { conferir } from './conferir_preflight.mjs';

const SHA = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const BANCO = 'gradip-homologacao';
const VERSAO = '4.162.0';
const FONTES = {
  "docs/banco/ddl/proposta/01_sis.sql": "348736f7f92a846f8ce4e5e2d01b62d0be0904e2",
  "docs/banco/ddl/proposta/02_ins.sql": "1a9950db6b1e5f526ff0db1be45853c9bdf193c5",
  "docs/banco/ddl/proposta/03_pes.sql": "792a2ab0ae63a606903126c75c75da8eb6253a2c",
  "docs/banco/ddl/proposta/04_ace.sql": "a9dae195f5546925507307d91e354fe1c9459c92",
  "docs/banco/ddl/proposta/05_int.sql": "6be83f99e18aeb8815ec13493d01e913494c43cc",
  "docs/banco/ddl/proposta/06_aud.sql": "30a2ba2d0136b2b4953993f1eec41b4eac6e50e2",
  "docs/banco/ddl/proposta/07_doc.sql": "12ac73911b7adb04911d6b9c90553ebae83f3b7d",
  "docs/banco/ddl/proposta/08_sol.sql": "8122bbbbd46a76d30305d7d34200a53bd5050d83",
  "docs/banco/ddl/proposta/41_ace.sql": "8f4df351bfe2107cd19a759e3279b544ecb3e682",
  "docs/banco/ddl/proposta/42_int.sql": "087bc6d4f3616662a072bab9a6f5ab011ff06491",
  "docs/banco/ddl/proposta/43_aud.sql": "c9bc9c2c0380396c81c1fa8bcf5932ac74a50cbd",
  "docs/banco/ddl/proposta/44_doc.sql": "b7dd6bfde4218cc4d8544a44d495a75970a44097",
  "docs/banco/ddl/proposta/45_doc.sql": "906a34bfd19588ff1a85b5047018f1d320bdb6fb",
  "docs/banco/ddl/proposta/46_ace.sql": "79e818bfa74acf3a8ef48c046ff5f0412cd32450",
  "migrations/0001_sis_registro.sql": "284086052f8c0f646b8f6154ff686447991b421a",
  "migrations/0002_ins_estrutura_institucional.sql": "3cb545746120a38223876172c4f3635b8b357ede",
  "migrations/0003_pes_cadastro_unico.sql": "52c4079d1777ff6dcfc809e0915900f27b9182d5",
  "migrations/0004_ace_identidade_e_permissoes.sql": "475f275adbdaa57b322714368ce52a9335fa5645",
  "migrations/0005_int_fila_de_tarefas.sql": "373faecc95eb115f25d0fc1b6d94b84a8b8af6fd",
  "migrations/0006_aud_auditoria.sql": "d5833ad0c4228d273f9c92747326013cd3f1af65",
  "migrations/0007_doc_documentos.sql": "e7bc434125c5945a207c182449902799d5fe6d1a",
  "migrations/0008_sol_nucleo_solicitacoes.sql": "aadc6a0802e3eae01746c597b1a084580cf02060",
  "migrations/0041_ace_sessoes_e_entradas.sql": "7a0bd9c2a21bc1fc4bf938e93f1d6e07ce8f1fe1",
  "migrations/0042_int_reserva_por_tentativa.sql": "9565e522841054f37076251a9ed68cd50faf1418",
  "migrations/0043_aud_expurgo_da_navegacao.sql": "3337dbaabec97824c700c66aa1453153a9a657ef",
  "migrations/0044_doc_bilhetes_de_envio.sql": "c3f83c26954f5f2b408f82e9fb0d9abbfe8bcdd3",
  "migrations/0045_doc_transferencia_do_bilhete.sql": "4dfa74940d8a42987ccb55ebfe665314799e9c02",
  "migrations/0046_ace_admissoes_gmail.sql": "ecb0715338608995bf3866530942cee4c7ef9974",
  "docs/banco/homologacao/p3_preflight.mjs": "7d1c6c9ce2ca6aeb566c9fd960ddb2f54c26f22c",
  "docs/banco/ferramentas/migracoes.mjs": "e21db7f3d2740ee4a3b1dcef1d28b0d226c488c0",
  "docs/banco/ensaios/p1-local/sql.mjs": "0b504d35609b15c4c62f242d8f781b87b428170a"
};
const NOMES = Object.keys(FONTES).filter(n => n.startsWith('migrations/')).map(n => n.slice(11)).sort();
const hash = t => createHash('sha256').update(t).digest('hex');
const lf = t => t.replace(/\r\n/g, '\n');
function parar(motivo, codigo = 2) { const e = new Error(motivo); e.codigo = codigo; throw e; }
function ler(p) { try { return readFileSync(p, 'utf8'); } catch { parar('ARQUIVO_LOCAL_AUSENTE_OU_ILEGIVEL'); } }
function json(t, etapa) { try { return JSON.parse(t); } catch { parar(etapa + ': JSON_INVALIDO'); } }

export async function aplicar({ preparo, provaP2, ferramentas, chamar = spawnSync, informar = () => {} }) {
  preparo = resolve(preparo); provaP2 = resolve(provaP2);
  const codigo = join(preparo, 'codigo');
  const textos = {};
  for (const [nome, esperado] of Object.entries(FONTES)) {
    const t = lf(ler(join(codigo, nome))); const bytes = Buffer.from(t, 'utf8');
    const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (blob !== esperado) parar('FONTE_DIVERGE_DO_CODIGO_AUDITADO:' + nome);
    textos[nome] = t;
  }
  const presentes = readdirSync(join(codigo, 'migrations')).filter(n => n.endsWith('.sql')).sort();
  if (JSON.stringify(presentes) !== JSON.stringify(NOMES)) parar('PASTA_DE_MIGRATIONS_DIVERGENTE');
  const provaTexto = ler(join(provaP2, 'prova.json'));
  const configTexto = ler(join(preparo, 'wrangler.homologacao.jsonc'));
  const prova = json(provaTexto, 'PROVA_P2');
  // O invólucro de leitura valida prova/configuracao, autentica e confirma
  // conta/nome/UUID; sua consulta ainda nao produz nenhuma escrita.
  const guard = async () => {
    const g = await conferir({ preparo, provaP2, ferramentas, chamar });
    if (g.codigo !== 0) parar('PREFLIGHT_' + g.saida.preflight_p3, g.codigo);
    if (g.saida.tem_0042 !== 1 || g.saida.preflight_p3 !== 'JA_APLICADA') parar('ESTE_ROTEIRO_EXIGE_AS_13_MIGRATIONS_ANTERIORES');
    if (ler(join(provaP2, 'prova.json')) !== provaTexto || ler(join(preparo, 'wrangler.homologacao.jsonc')) !== configTexto) parar('ALVO_LOCAL_MUDOU_DURANTE_A_CONFERENCIA');
    return g;
  };
  const modulo = await import(pathToFileURL(join(codigo, 'docs/banco/ferramentas/migracoes.mjs')).href);
  const { conferirPasta, conferirRetrato, lerEnvelope, CONSULTA_RETRATO, CONSULTA_FK } = modulo;
  const saidas = mkdtempSync(join(preparo, 'aplicacao-'));
  const salvar = (nome, v) => writeFileSync(join(saidas, nome), JSON.stringify(v, null, 2) + '\n', { mode: 0o600 });
  const pastaM = join(saidas, 'migrations'); mkdirSync(pastaM);
  for (const nome of NOMES) writeFileSync(join(pastaM, nome), textos['migrations/' + nome]);
  const pastaCheck = conferirPasta(pastaM); salvar('01-pasta.json', pastaCheck);
  if (pastaCheck.length !== 77 || pastaCheck.some(c => !c.ok)) parar('CONFERENCIA_LOCAL_DAS_MIGRATIONS_FALHOU');
  informar('Conferindo conta, D1 e estado atual...');
  await guard();
  const candidatas = ferramentas ? [ferramentas] : [join(provaP2, 'ferramentas'), join(provaP2, '..', 'P1-e330bd6', 'ensaio', 'ferramentas'), join(preparo, '..', 'ferramentas')];
  let wrangler;
  for (const f of candidatas) {
    const p = join(f, 'node_modules/wrangler/package.json'), bin = join(f, 'node_modules/wrangler/bin/wrangler.js');
    if (existsSync(p) && existsSync(bin) && json(ler(p), 'WRANGLER').version === VERSAO) { wrangler = bin; break; }
  }
  if (!wrangler) parar('WRANGLER_4.162.0_NAO_LOCALIZADO');
  const config = join(saidas, 'wrangler.json');
  salvar('wrangler.json', { name: 'gradip-banco', compatibility_date: '2026-11-13', account_id: prova.conta_esperada, workers_dev: false,
    env: { homologacao: { name: 'gradip-banco-homologacao', account_id: prova.conta_esperada, workers_dev: false,
      d1_databases: [{ binding: 'BANCO', database_name: BANCO, database_id: prova.id, migrations_dir: pastaM }] } } });
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: prova.conta_esperada, CLOUDFLARE_AUTH_PROFILE: 'gradip-institucional', CI: '1',
    DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', WRANGLER_LOG_PATH: join(saidas, 'wrangler.log') };
  for (const k of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL']) delete env[k];
  let serial = 0;
  const wr = (args, etapa) => {
    const base = String(++serial).padStart(2, '0') + '-' + etapa;
    const r = chamar(process.execPath, [wrangler, ...args], { cwd: saidas, env, encoding: 'utf8', timeout: 300000, maxBuffer: 16 * 1024 * 1024 });
    writeFileSync(join(saidas, base + '.stdout.txt'), r.stdout ?? '', { mode: 0o600 });
    writeFileSync(join(saidas, base + '.stderr.txt'), r.stderr ?? '', { mode: 0o600 });
    if (r.status !== 0) parar('WRANGLER_FALHOU:' + etapa + '; logs privados em ' + saidas);
    return r.stdout;
  };
  const alvo = ['BANCO', '--env', 'homologacao', '--config', config];
  const consulta = (sql, etapa) => {
    const e = lerEnvelope(wr(['d1', 'execute', ...alvo, '--remote', '--json', '--command', sql], etapa));
    if (!e.ok) parar('LEITURA_RECUSADA:' + etapa + ':' + e.erro);
    return e.linhas;
  };
  const retratar = etapa => {
    const linhas = consulta(CONSULTA_RETRATO, etapa + '-retrato');
    if (linhas.length !== 1 || typeof linhas[0].retrato !== 'string') parar('RETRATO_INVALIDO:' + etapa);
    const r = json(linhas[0].retrato, 'RETRATO');
    const nomes = Array.isArray(r.d1_migrations) ? r.d1_migrations.map(x => x.name) : [];
    if (nomes.length < 13 || nomes.length > 14 || nomes.some((n, i) => n !== NOMES[i])) parar('HISTORICO_NAO_E_PREFIXO_AUDITADO:' + etapa);
    const prefixo = join(saidas, 'modelo-' + etapa); mkdirSync(prefixo);
    for (const nome of nomes) writeFileSync(join(prefixo, nome), textos['migrations/' + nome]);
    const fk = consulta(CONSULTA_FK, etapa + '-fk');
    const checks = conferirRetrato(r, fk, prefixo); salvar(etapa + '-catalogo.json', checks);
    if (checks.length !== 5 || checks.some(c => !c.ok)) parar('CATALOGO_OU_CHECKSUM_OU_FK_DIVERGENTE:' + etapa);
    return { quantidade: nomes.length, nomes, checks };
  };
  const antes = retratar('antes');
  informar('Salvando marcador de recuperacao e backup privado...');
  const tt = json(wr(['d1', 'time-travel', 'info', ...alvo, '--json'], 'bookmark'), 'BOOKMARK');
  if (typeof tt.bookmark !== 'string' || !/^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i.test(tt.bookmark)) parar('BOOKMARK_INVALIDO');
  salvar('bookmark-antes.json', { bookmark: tt.bookmark, em: new Date().toISOString() });
  const backup = join(saidas, 'backup-antes.sql');
  wr(['d1', 'export', ...alvo, '--remote', '--output', backup], 'export');
  const textoBackup = ler(backup);
  if (!/CREATE TABLE\b/i.test(textoBackup) || !/sis_migracoes_registro/.test(textoBackup)) parar('BACKUP_AUSENTE_OU_INCOMPLETO');
  salvar('backup-manifesto.json', { arquivo: 'backup-antes.sql', bytes: Buffer.byteLength(textoBackup), sha256: hash(textoBackup) });
  // Alvo e reservas reconfirmados imediatamente antes da primeira escrita.
  await guard();
  const atual = retratar('antes-final');
  if (atual.quantidade !== antes.quantidade) parar('HISTORICO_MUDOU_DURANTE_O_PREPARO');
  for (const nome of NOMES) if (ler(join(pastaM, nome)) !== textos['migrations/' + nome]) parar('COPIA_DE_MIGRATION_ALTERADA');
  informar('Aplicando somente a migration 0046 pendente (ou conferindo a reaplicacao)...');
  wr(['d1', 'migrations', 'apply', ...alvo, '--remote'], 'aplicar');
  const depois = retratar('depois');
  if (depois.quantidade !== 14) parar('P3_AINDA_INCOMPLETO_APOS_APLICACAO');
  const segunda = wr(['d1', 'migrations', 'apply', ...alvo, '--remote'], 'segunda-aplicacao');
  if (!/No migrations to apply/i.test(segunda)) parar('SEGUNDA_APLICACAO_NAO_CONFIRMOU_SEM_PENDENCIAS');
  const final = retratar('final');
  if (final.quantidade !== 14) parar('HISTORICO_FINAL_DIVERGENTE');
  const resumo = { aplicacao_p3: 'OK', revisao: SHA, banco: BANCO, wrangler: VERSAO,
    migrations_antes: antes.quantidade, migrations_depois: 14, migrations_aplicadas: 14 - antes.quantidade,
    conferencia_pasta: '77/77', catalogo: '5/5', violacoes_fk: 0, segunda_aplicacao: 'SEM_PENDENTES',
    backup: 'SALVO', marcador_recuperacao: 'SALVO', dados_carregados_nesta_execucao: false, worker_publicado_nesta_execucao: false, pasta_saidas: saidas };
  salvar('resumo.json', resumo);
  return resumo;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length < 4 || process.argv.length > 5) parar('USO: node aplicar_p3.mjs <preparo P3> <pasta P2> [ferramentas]');
    console.log(JSON.stringify(await aplicar({ preparo: process.argv[2], provaP2: process.argv[3], ferramentas: process.argv[4], informar: m => console.log(m) })));
  } catch (e) {
    console.log(JSON.stringify({ aplicacao_p3: 'INTERROMPIDA', motivo: e.message, orientacao: 'Preserve os logs privados; nenhuma etapa posterior foi executada.' }));
    process.exitCode = e.codigo ?? 2;
  }
}

