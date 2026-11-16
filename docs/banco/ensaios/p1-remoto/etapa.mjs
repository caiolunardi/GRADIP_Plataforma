// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): as etapas,
// chamadas uma a uma pelo prova_remota.ps1. Cada etapa lê o arquivo da prova
// (prova.json, na pasta de trabalho, fora do repositório), chama o Wrangler
// por lista de argumentos (sem shell) e grava uma linha JSON por passo em
// <saídas>/NN-<etapa>.jsonl, com o stdout e o stderr de cada chamada em
// <saídas>/brutos/. As saídas não levam o ID do banco, o da conta, e-mails
// nem caminhos locais (trocados por <id-do-banco>, <conta>, <e-mail>,
// <trabalho>, <ferramentas> e <repositorio>).
//
// Modo "local": tudo no D1 local do Wrangler (--local), para testar o
// roteiro sem conta. Modo "remoto": o D1 descartável (--remote) e, nas
// etapas do binding e das medições, a sessão remota do Wrangler
// (getPlatformProxy com "remote": true). Quem roda o modo remoto é o
// responsável, depois da auditoria e da autorização própria (D-040).
//
// Códigos de saída: 0 etapa concluída; 1 falha inesperada; 3 parada (o
// motivo está na última linha JSON e no stderr). Uso:
//   node --no-warnings etapa.mjs <etapa> <prova.json>
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { retratoDe, comparar, conferirRegistro } from '../p1-local/retrato.mjs';
import { separar, erroSql } from '../p1-local/mensagens.mjs';
import { instrucoes, semComentarios } from '../p1-local/sql.mjs';
import { lerBookmark, lerRestauracao } from './tt.mjs';

const [etapa, arquivoProva] = process.argv.slice(2);
const AQUI = dirname(fileURLToPath(import.meta.url)); const LOCAL = join(AQUI, '..', 'p1-local');
const P = JSON.parse(readFileSync(arquivoProva, 'utf8'));
const REMOTO = P.modo === 'remoto';
const WRANGLER_VERSAO = '4.162.0';
const SHA_PARTIDA = '743a406c311c65c085fc40d0fd51a9bc8f36ff15';
const DDL_SHA256 = '4c4585b1f38d5c9ee64d5f05592f883ad1477bb25fd313e90a9c85bb3137e22c';
const ID_LOCAL = '00000000-0000-4000-8000-0000000000d2';
const NUMERO = { preparar: '00', preflight: '01', criar: '02', migracoes: '03', binding: '04', controles: '05', medicoes: '06', recuperacao: '07', limpeza: '08', worker: '09' };
if (!(etapa in NUMERO)) throw new Error(`etapa desconhecida: ${etapa}`);

const T = P.trabalho; const O = P.saidas; const F = P.ferramentas;
const PROJ = join(T, 'projeto'); const PALCO = join(PROJ, 'palco'); const ESTADO = join(PROJ, '.wrangler', 'state');
const CONFIG = join(PROJ, 'wrangler.jsonc'); const GERADOS = join(T, 'gerados'); const LIB = join(T, 'arvore', 'docs', 'banco', 'ferramentas', 'ddl_lib_d1.mjs');
const BRUTOS = join(O, 'brutos'); const TMP = join(T, 'tmp'); const EXPORTS = join(T, 'exportacoes');
for (const d of [O, BRUTOS, TMP, EXPORTS]) mkdirSync(d, { recursive: true });
const SAIDA = join(O, `${NUMERO[etapa]}-${etapa}.jsonl`);
writeFileSync(SAIDA, ''); // rodar a etapa de novo substitui a saída dela (os brutos se acumulam, numerados)

// ---- Saídas sem identificadores ----
// As comparações (conta, nome e UUID) usam sempre a saída ORIGINAL do Wrangler, em memória; só o que é gravado
// (saídas, brutos) passa por limpar(). Além dos identificadores da prova, limpar() troca qualquer UUID que não seja
// fictício (os do ensaio começam com 00000000-) por <uuid> e qualquer sequência isolada de 32 caracteres hexadecimais
// (formato do Account ID) por <id-hex>; os bookmarks do Time Travel, que terminam em 32 hexadecimais depois de "-", ficam.
const trocas = () => [[P.id, '<id-do-banco>'], [P.conta_esperada, '<conta>'], [P.alvo?.conta, '<conta>'], [P.alvo?.id, '<id-do-banco>'], [T, '<trabalho>'], [F, '<ferramentas>'], [P.repositorio, '<repositorio>']]
  .filter(([v]) => v && String(v).length >= 6).sort((a, b) => b[0].length - a[0].length);
const limpar = (t) => {
  let s = String(t).replace(/\x1b\[[0-9;]*m/g, '');
  for (const [v, r] of trocas()) s = s.split(v).join(r).split(v.replaceAll('\\', '/')).join(r).split(v.replaceAll('\\', '\\\\')).join(r);
  s = s.replace(/(?<![0-9a-fA-F-])(?!00000000-)[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}(?![0-9a-fA-F-])/g, '<uuid>');
  s = s.replace(/(?<![0-9a-fA-F-])[0-9a-fA-F]{32}(?![0-9a-fA-F-])/g, '<id-hex>');
  return s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<e-mail>');
};
const emitir = (o) => { const l = limpar(JSON.stringify(o)); appendFileSync(SAIDA, l + '\n'); console.log(l); };
const avisar = (t) => process.stderr.write(`${t}\n`); // só no console do responsável (transcrição), não nas saídas
const parar = (motivo, extra = {}) => { emitir({ passo: 'parada', etapa, motivo, ...extra }); avisar(`PARADA: ${motivo}`); process.exit(3); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const gravarProva = () => writeFileSync(arquivoProva, JSON.stringify(P, null, 2) + '\n');

// ---- Wrangler ----
const require = createRequire(join(F, 'package.json'));
const versaoDe = (p) => { try { return JSON.parse(readFileSync(require.resolve(`${p}/package.json`), 'utf8')).version; } catch { return null; } };
const WRANGLER = existsSync(join(F, 'node_modules', 'wrangler')) ? join(dirname(require.resolve('wrangler/package.json')), 'bin', 'wrangler.js') : null;
// Sem telemetria; registros do Wrangler na pasta de trabalho. No modo local, nenhuma variável CLOUDFLARE_*;
// no remoto, as do responsável (CLOUDFLARE_ACCOUNT_ID e, se usar, o token) passam e nunca são gravadas.
const AMBIENTE = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1', WRANGLER_LOG_PATH: join(T, 'logs-wrangler') };
if (!REMOTO) for (const k of Object.keys(AMBIENTE)) if (/^CLOUDFLARE_/.test(k)) delete AMBIENTE[k];
let chamada = existsSync(BRUTOS) ? readdirSync(BRUTOS).filter((n) => n.endsWith('.stdout.txt')).length : 0;
// Uma chamada do Wrangler. alvo: acrescenta --remote, ou --local (com --persist-to quando o comando aceita).
// Devolve a saída original em `original` (só em memória, para as comparações) e grava nos brutos a versão limpa;
// `gravar` transforma a saída original antes de limpar (por exemplo, para tirar os nomes de outros bancos da conta).
function wr(args, { alvo = true, persist = false, cwd = PROJ, config = true, rotulo = args.slice(0, 3).join('-'), gravar = (x) => x } = {}) {
  const extra = [];
  if (config) extra.push('--config', CONFIG);
  if (alvo) extra.push(REMOTO ? '--remote' : '--local');
  if (alvo && persist && !REMOTO) extra.push('--persist-to', ESTADO);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [WRANGLER, ...args, ...extra], { cwd, env: AMBIENTE, encoding: 'utf8', timeout: 1800000, maxBuffer: 256 * 1024 * 1024 });
  const ms = Date.now() - t0;
  const original = r.stdout || ''; const erroOriginal = r.stderr || '';
  const bruto = `${String(++chamada).padStart(3, '0')}-${NUMERO[etapa]}-${rotulo.replace(/[^a-z0-9-]+/gi, '-')}`;
  const regravar = () => { writeFileSync(join(BRUTOS, `${bruto}.stdout.txt`), limpar(gravar(original))); writeFileSync(join(BRUTOS, `${bruto}.stderr.txt`), limpar(erroOriginal)); };
  regravar();
  const saida = limpar(original);
  const { mensagens, avisos_runtime } = separar(limpar(erroOriginal));
  const res = { status: r.status, ms, saida, erros: mensagens.slice(0, 12), avisos_runtime, ...(r.status ? erroSql(mensagens) : {}), bruto, comando: limpar(['wrangler', ...args, ...extra].join(' ')) };
  Object.defineProperty(res, 'original', { value: original, enumerable: false }); // nunca entra num JSON emitido
  Object.defineProperty(res, 'regravar', { value: regravar, enumerable: false });
  return res;
}
const resumoWr = ({ saida, ...r }) => r;
const jsonDe = (texto) => { const i = String(texto ?? '').search(/[[{]/); if (i < 0) return null; try { return JSON.parse(texto.slice(i)); } catch { return null; } };
const tabelaDeStatus = (saida) => Object.fromEntries([...saida.matchAll(/│ ([0-9]{4}_[a-z0-9_]+\.sql)\s*│ (\S+)\s*│/g)].map((m) => [m[1], m[2] === '✅' ? 'aplicada' : m[2] === '❌' ? 'falhou' : 'pendente']));
function aplicar() {
  const r = wr(['d1', 'migrations', 'apply', P.nome], { persist: true });
  return { ...resumoWr(r), nada_a_aplicar: /No migrations to apply/.test(r.saida), resultado: tabelaDeStatus(r.saida) };
}
function listar() {
  const r = wr(['d1', 'migrations', 'list', P.nome], { persist: true });
  return { status: r.status, pendentes: [...r.saida.matchAll(/│ ([0-9]{4}_[a-z0-9_]+\.sql)\s*│/g)].map((m) => m[1]), nada_a_aplicar: /No migrations to apply/.test(r.saida), bruto: r.bruto, ...(r.status ? { erro_sql: r.erro_sql } : {}) };
}
function executarArquivo(arquivo) { const r = wr(['d1', 'execute', P.nome, '--file', arquivo, '--yes'], { persist: true }); return { ...resumoWr(r), sucesso: /executed successfully|Executed \d+ (queries|commands)/i.test(r.saida) }; }
function executarComando(sql, rotulo) { const r = wr(['d1', 'execute', P.nome, '--command', sql, '--json', '--yes'], { persist: true, rotulo }); return { ...resumoWr(r), json: jsonDe(r.original) }; }

// ---- Identidade da conta e do banco (só no remoto), sempre pela saída original ----
// Qualquer falha de comando, saída ausente ou JSON inválido é falha da verificação: devolve { ok: false, motivo }.
// Os brutos gravados não levam os nomes de outras contas nem de outros bancos da conta.
function lerConta() {
  const gravar = (t) => { const j = jsonDe(t); if (!j || !Array.isArray(j.accounts)) return t; return JSON.stringify({ ...j, accounts: j.accounts.map((a) => (a.id === P.conta_esperada ? a : { ...a, name: '<outra conta>' })) }, null, 2); };
  const r = wr(['whoami', '--json'], { alvo: false, config: false, cwd: T, gravar });
  if (r.status !== 0) return { ok: false, motivo: `wrangler whoami falhou (código ${r.status})`, bruto: r.bruto };
  const j = jsonDe(r.original);
  if (!j || !Array.isArray(j.accounts)) return { ok: false, motivo: 'wrangler whoami sem JSON válido com a lista de contas', bruto: r.bruto };
  const contas = j.accounts.filter((a) => a && typeof a.id === 'string').map((a) => ({ id: a.id, nome: a.name ?? null }));
  const certa = contas.find((a) => a.id === P.conta_esperada);
  const ambiente = { CLOUDFLARE_ACCOUNT_ID_definida: !!process.env.CLOUDFLARE_ACCOUNT_ID, igual_a_esperada: process.env.CLOUDFLARE_ACCOUNT_ID === P.conta_esperada, CLOUDFLARE_API_TOKEN_definido: !!process.env.CLOUDFLARE_API_TOKEN };
  const base = { contas: contas.length, conta_esperada_visivel: !!certa, nome_da_conta: certa?.nome ?? null, ambiente, bruto: r.bruto, contas_no_console: contas };
  if (!P.conta_esperada) return { ok: false, motivo: 'falta a conta esperada (-ContaEsperada)', ...base };
  if (!certa) return { ok: false, motivo: 'a conta esperada não aparece no wrangler whoami', ...base };
  if (contas.length > 1 && !ambiente.igual_a_esperada) return { ok: false, motivo: 'mais de uma conta visível e CLOUDFLARE_ACCOUNT_ID não fixa a esperada', ...base };
  if (process.env.CLOUDFLARE_ACCOUNT_ID && !ambiente.igual_a_esperada) return { ok: false, motivo: 'CLOUDFLARE_ACCOUNT_ID diferente da conta esperada', ...base };
  return { ok: true, ...base };
}
function listarBancos(rotulo = 'd1-list') {
  const gravar = (t) => { const j = jsonDe(t); if (!Array.isArray(j)) return t; return JSON.stringify(j.map((b) => (b?.uuid === P.id || b?.name === P.nome ? b : { ...b, name: '<outro banco>', uuid: '<outro banco>' })), null, 2); };
  const r = wr(['d1', 'list', '--json'], { alvo: false, config: false, cwd: T, rotulo, gravar });
  if (r.status !== 0) return { ok: false, motivo: `wrangler d1 list falhou (código ${r.status})`, bruto: r.bruto };
  const j = jsonDe(r.original);
  if (!Array.isArray(j) || !j.every((b) => b && typeof b.uuid === 'string' && typeof b.name === 'string')) return { ok: false, motivo: 'wrangler d1 list sem JSON válido (lista de bancos com uuid e name)', bruto: r.bruto };
  return { ok: true, bancos: j, bruto: r.bruto };
}
function infoBanco() {
  const r = wr(['d1', 'info', P.nome, '--json'], { alvo: false, config: false, cwd: T });
  if (r.status !== 0) return { ok: false, motivo: `wrangler d1 info falhou (código ${r.status})`, bruto: r.bruto };
  const j = jsonDe(r.original);
  if (!j || typeof j !== 'object' || Array.isArray(j) || typeof j.uuid !== 'string') return { ok: false, motivo: 'wrangler d1 info sem JSON válido com o uuid', bruto: r.bruto };
  return { ok: true, info: j, bruto: r.bruto };
}
// Antes de escrever, restaurar ou excluir: a conta e o banco desta execução têm de ser os mesmos confirmados na
// criação (P.alvo), e a Cloudflare tem de confirmar agora a conta, o nome e o UUID. Vale também na retomada por -Etapas.
function confirmarAlvo(antes_de) {
  if (!REMOTO) {
    if (P.id !== ID_LOCAL || P.alvo?.id !== ID_LOCAL || P.alvo?.nome !== P.nome) parar('o banco local da prova não confere com o criado (rode a etapa criar)', { antes_de });
    emitir({ passo: 'alvo-confirmado', modo: 'local', antes_de, conta: null, nome: true, uuid: true, observacao: 'modo local: sem conta; o ID é o fictício da prova' });
    return;
  }
  const falha = (motivo, extra = {}) => parar(`alvo não confirmado antes de ${antes_de}: ${motivo}. Nada foi feito nesta operação.`, { antes_de, ...extra });
  if (!P.alvo || !P.alvo.conta || !P.alvo.nome || !P.alvo.id) falha('a prova não tem o alvo confirmado na criação (rode preflight e criar)');
  if (P.alvo.conta !== P.conta_esperada) falha('a -ContaEsperada desta execução é diferente da conta em que o banco foi criado');
  if (P.alvo.nome !== P.nome) falha('o -NomeBanco desta execução é diferente do banco criado');
  if (P.alvo.id !== P.id) falha('o ID desta execução é diferente do banco criado');
  const c = lerConta(); if (!c.ok) falha(c.motivo, { bruto: c.bruto });
  const l = listarBancos(); if (!l.ok) falha(l.motivo, { bruto: l.bruto });
  const comNome = l.bancos.filter((b) => b.name === P.nome); const comId = l.bancos.filter((b) => b.uuid === P.id);
  if (comNome.length !== 1) falha(`${comNome.length} bancos com o nome da prova na conta`, { bruto: l.bruto });
  if (comNome[0].uuid !== P.id) falha('há um banco com o nome da prova, mas com outro UUID', { bruto: l.bruto });
  if (comId.length !== 1 || comId[0].name !== P.nome) falha('o UUID da prova não corresponde a um banco com o nome da prova', { bruto: l.bruto });
  const i = infoBanco(); if (!i.ok) falha(i.motivo, { bruto: i.bruto });
  if (i.info.uuid !== P.id) falha('o d1 info devolveu outro UUID', { bruto: i.bruto });
  if (i.info.name !== undefined && i.info.name !== P.nome) falha('o d1 info devolveu outro nome', { bruto: i.bruto });
  emitir({ passo: 'alvo-confirmado', modo: 'remoto', antes_de, conta: true, nome: true, uuid: true, brutos: [c.bruto, l.bruto, i.bruto] });
}

// Retrato pela exportação: `wrangler d1 export` e a carga do arquivo num SQLite em memória (node:sqlite).
// Daqui vêm o integrity_check e o foreign_key_check da cópia, que o binding não dá (integrity_check é
// recusado pelo binding). Alcance: a cópia é reconstruída do SQL exportado, então confere o conteúdo
// lógico (tipos, CHECK e NOT NULL na carga, unicidade ao recriar os índices, chaves estrangeiras), não as
// páginas do arquivo remoto.
let exportacoes = 0;
function exportar(rotulo) {
  const arquivo = join(EXPORTS, `${String(++exportacoes).padStart(2, '0')}-${NUMERO[etapa]}-${rotulo}.sql`);
  const r = wr(['d1', 'export', P.nome, '--output', arquivo], { rotulo: `export-${rotulo}` });
  if (r.status !== 0 || !existsSync(arquivo)) return { ok: false, exportacao: resumoWr(r) };
  const texto = readFileSync(arquivo);
  // Carga sem a checagem imediata de chave estrangeira (a exportação sai na ordem de criação das tabelas, e uma
  // tabela pode vir antes da que ela referencia); o foreign_key_check do retrato confere tudo depois da carga.
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  try {
    db.exec(texto.toString('utf8'));
    const retrato = retratoDe(db);
    return { ok: true, retrato, arquivo, exportacao: { status: r.status, ms: r.ms, bytes: texto.length, sha256: sha(texto), bruto: r.bruto } };
  } catch (e) { return { ok: false, exportacao: { status: r.status, ms: r.ms, bytes: texto.length, carga: limpar(e.message) } }; } finally { db.close(); }
}
const resumo = (r) => ({ esquema_sha256: r.esquema_sha256, objetos: r.objetos, tabelas: Object.keys(r.tabelas).length,
  linhas: Object.values(r.tabelas).reduce((n, t) => n + t.linhas, 0), d1_migrations: r.d1_migrations.length, registro: r.registro.length,
  integrity_check: r.integrity_check, foreign_key_check: r.foreign_key_check });
const semD1 = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !/(^|:)(d1_migrations|sqlite_sequence)$/.test(k)));
function exigirExport(rotulo) { const e = exportar(rotulo); if (!e.ok) parar(`exportação ${rotulo} falhou`, { exportacao: e.exportacao }); return e; }

function escreverConfiguracao() {
  mkdirSync(PALCO, { recursive: true });
  writeFileSync(CONFIG, JSON.stringify({ name: 'gradip-ensaio-p1-prova', compatibility_date: '2026-11-13',
    d1_databases: [{ binding: 'DB', database_name: P.nome, database_id: P.id, migrations_dir: 'palco', ...(REMOTO ? { remote: true } : {}) }] }, null, 2) + '\n');
}
// Controles com o Wrangler falso (controle_remoto.mjs): a instalação falsa tem "ensaio_falso": true no package.json
// do wrangler, o que uma instalação do npm nunca tem. Só nesse caso, um script com o mesmo nome em <ferramentas>/falsos
// substitui o do roteiro (o selo, que usa o binding). As saídas registram se o Wrangler era o falso, e a matriz recusa.
const FALSO = (() => { try { return JSON.parse(readFileSync(join(F, 'node_modules', 'wrangler', 'package.json'), 'utf8')).ensaio_falso === true; } catch { return false; } })();
const roteiro = (script) => { const f = join(F, 'falsos', basename(script)); return FALSO && existsSync(f) ? f : script; };
const node = (script, args, env = {}) => {
  const r = spawnSync(process.execPath, ['--no-warnings', roteiro(script), ...args], { cwd: T, env: { ...AMBIENTE, ...env }, encoding: 'utf8', timeout: 3600000, maxBuffer: 256 * 1024 * 1024 });
  return { status: r.status, stdout: limpar(r.stdout || ''), stderr: limpar(r.stderr || '') };
};
// O getPlatformProxy pode imprimir mensagens de sessão no stdout junto à evidência JSONL.
const linhasJson = (t) => t.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
function relatoNode(r, acao) {
  if (r.status !== 0) return null;
  const linhas = linhasJson(r.stdout);
  return linhas.length === 1 && linhas[0].acao === acao ? linhas[0] : null;
}
function montarBiblioteca() {
  const r = node(join(LOCAL, 'montar_lib.mjs'), [join(T, 'arvore', 'docs', 'banco', 'ferramentas', 'ddl.mjs'), DDL_SHA256, LIB]);
  if (r.status !== 0) parar('montar_lib.mjs falhou', { erro: r.stderr.slice(0, 400) });
  return JSON.parse(r.stdout);
}
const ferramentaSqlite = async () => { const C = await import(pathToFileURL(LIB).href); return { C, retrato: retratoDe(C.novoBanco(C.arquivosSql(C.PROPOSTA))) }; };

// DP-25: a cópia exportada restaurada fora da Cloudflare. Carrega o arquivo da exportação num D1 local novo,
// vazio (pasta e ID fictício próprios, sem conta), exporta de novo e compara o retrato com o do ponto. Primeiro
// como a exportação sai; se a carga falhar, de novo com as instruções reordenadas (todas as tabelas, depois os
// dados, depois índices, gatilhos e visões), porque o d1 export segue a ordem de criação e o D1 mantém as chaves
// estrangeiras ligadas: um INSERT numa tabela filha cuja mãe ainda não existe falha com "no such table".
function reordenar(texto) {
  const partes = { pragma: [], tabelas: [], dados: [], resto: [] };
  for (const { texto: t } of instrucoes(texto)) {
    const inicio = semComentarios(t).trim();
    if (!inicio) continue;
    const k = /^PRAGMA\b/i.test(inicio) ? 'pragma' : /^CREATE\s+TABLE\b/i.test(inicio) ? 'tabelas' : /^(INSERT|DELETE)\b/i.test(inicio) ? 'dados' : 'resto';
    partes[k].push(`${t.trim()}\n;`);
  }
  return { texto: [...partes.pragma, ...partes.tabelas, ...partes.dados, ...partes.resto].join('\n') + '\n', contagem: Object.fromEntries(Object.entries(partes).map(([k, v]) => [k, v.length])) };
}
function carregarCopia(ponto, arquivo, rotulo) {
  const pasta = join(T, `copia-local-${rotulo}`); rmSync(pasta, { recursive: true, force: true }); mkdirSync(pasta, { recursive: true });
  const cfg = join(pasta, 'wrangler.jsonc'); const nome = 'gradip-ensaio-p1-copia';
  writeFileSync(cfg, JSON.stringify({ name: 'gradip-ensaio-p1-copia', compatibility_date: '2026-11-13', d1_databases: [{ binding: 'DB', database_name: nome, database_id: '00000000-0000-4000-8000-0000000000d3' }] }, null, 2) + '\n');
  const carga = wr(['d1', 'execute', nome, '--local', '--file', arquivo, '--yes', '--config', cfg], { alvo: false, config: false, cwd: pasta, rotulo: `copia-carga-${rotulo}` });
  const c = { status: carga.status, ms: carga.ms, bruto: carga.bruto, ...(carga.status ? { erro_sql: carga.erro_sql, origem: carga.origem } : {}) };
  if (carga.status !== 0) return { ok: false, carga: c };
  const saida = join(EXPORTS, `copia-local-${rotulo}-${NUMERO[etapa]}.sql`);
  const ex = wr(['d1', 'export', nome, '--local', '--output', saida, '--config', cfg], { alvo: false, config: false, cwd: pasta, rotulo: `copia-export-${rotulo}` });
  if (ex.status !== 0 || !existsSync(saida)) return { ok: false, carga: c, exportacao: resumoWr(ex) };
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  try {
    db.exec(readFileSync(saida, 'utf8')); const r = retratoDe(db); const dif = comparar(ponto.retrato, r);
    return { ok: dif.igual && r.integrity_check === 'ok' && r.foreign_key_check === 0, igual_ao_ponto: dif.igual, mudou: dif.igual ? undefined : dif, retrato: resumo(r), carga: c };
  } catch (e) { return { ok: false, carga: c, leitura: limpar(e.message) }; } finally { db.close(); }
}
function reimportar(ponto) {
  const como_sai = carregarCopia(ponto, ponto.arquivo, 'como-sai');
  if (como_sai.ok) return { ok: true, procedimento: 'como sai', como_sai };
  const r = reordenar(readFileSync(ponto.arquivo, 'utf8'));
  const arquivo = join(EXPORTS, `ponto-reordenado-${NUMERO[etapa]}.sql`); writeFileSync(arquivo, r.texto);
  const reordenada = carregarCopia(ponto, arquivo, 'reordenada');
  return { ok: reordenada.ok, procedimento: 'reordenada: tabelas, dados, depois índices, gatilhos e visões', como_sai, reordenada: { ...reordenada, instrucoes: r.contagem },
    observacao: 'o arquivo do d1 export começa com PRAGMA defer_foreign_keys=TRUE e segue a ordem de criação das tabelas; depois de uma reconstrução (C8d), a tabela mãe recriada vem depois das filhas, e o D1 recusa o INSERT na filha (no such table), porque as chaves estrangeiras ficam ligadas' };
}

// =====================================================================
const etapas = {
  // Ferramentas, árvore de docs/banco no SHA de partida, biblioteca da ferramenta e migrations de ensaio.
  async preparar() {
    if (!WRANGLER || versaoDe('wrangler') !== WRANGLER_VERSAO) parar(`wrangler ${versaoDe('wrangler')} em <ferramentas>; esperado ${WRANGLER_VERSAO} (o roteiro instala com -Instalar)`);
    const g = (args) => spawnSync('git', ['-C', P.repositorio, ...args], { encoding: 'utf8' });
    const head = g(['rev-parse', 'HEAD']).stdout.trim(); const sujo = g(['status', '--porcelain', '--', 'docs/banco']).stdout.trim();
    if (g(['cat-file', '-e', `${SHA_PARTIDA}^{commit}`]).status !== 0) parar(`o SHA de partida ${SHA_PARTIDA} não está no repositório`);
    rmSync(join(T, 'arvore'), { recursive: true, force: true }); mkdirSync(join(T, 'arvore'), { recursive: true });
    const tar = join(T, 'arvore.tar');
    // core.autocrlf=false: o arquivo sai com as quebras de linha do Git, e o sha256 do ddl.mjs confere no Windows.
    const a = spawnSync('git', ['-c', 'core.autocrlf=false', '-C', P.repositorio, 'archive', '--format=tar', '-o', tar, SHA_PARTIDA, 'docs/banco'], { encoding: 'utf8' });
    if (a.status !== 0) parar('git archive falhou', { erro: limpar(a.stderr) });
    const x = spawnSync('tar', ['-xf', tar, '-C', join(T, 'arvore')], { encoding: 'utf8' });
    if (x.status !== 0) parar('tar -xf falhou', { erro: limpar(x.stderr) });
    const montar = montarBiblioteca();
    rmSync(GERADOS, { recursive: true, force: true });
    const gerar = node(join(LOCAL, 'gerar.mjs'), [LIB, GERADOS]);
    if (gerar.status !== 0) parar('gerar.mjs falhou', { erro: gerar.stderr.slice(0, 400) });
    const npm = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' }).stdout?.trim() || null;
    emitir({ passo: 'versoes', modo: P.modo, node: process.version, npm, wrangler: versaoDe('wrangler'), miniflare: versaoDe('miniflare'), workerd: versaoDe('workerd'),
      plataforma: `${process.platform}-${process.arch}`, wrangler_falso: FALSO, sha_partida: SHA_PARTIDA, head_do_roteiro: head, docs_banco_sem_mudanca_local: sujo === '' });
    emitir({ passo: 'insumos', montar_lib: montar, gerar: JSON.parse(gerar.stdout), forma_pedida: P.forma,
      migrations_A: readdirSync(join(GERADOS, 'A')).length, migrations_B: readdirSync(join(GERADOS, 'B')).length, dados_ensaio_sha256: sha(readFileSync(join(GERADOS, 'dados_ensaio.sql'))) });
  },

  // Identidade da conta e banco proposto. Nada é criado nem alterado.
  async preflight() {
    const v = spawnSync(process.execPath, [WRANGLER, '--version'], { env: AMBIENTE, encoding: 'utf8' });
    const versao = ((v.stdout || '').match(/\d+\.\d+\.\d+/) || [])[0];
    if (v.status !== 0 || versao !== WRANGLER_VERSAO) parar(`wrangler ${versao ?? '(sem versão)'}; esperado ${WRANGLER_VERSAO}`);
    if (!REMOTO) {
      emitir({ passo: 'conta', modo: 'local', wrangler_falso: FALSO, observacao: 'modo local: sem conta, sem token; o banco é o D1 local do Wrangler, com ID fictício', banco: { nome: P.nome, id: ID_LOCAL } });
      return;
    }
    const c = lerConta();
    avisar(`Contas visíveis: ${(c.contas_no_console || []).map((a) => `${a.nome} (${a.id})`).join('; ') || 'nenhuma'}`);
    emitir({ passo: 'conta', modo: 'remoto', wrangler_falso: FALSO, verificada: c.ok, autenticado: (c.contas ?? 0) > 0, contas: c.contas ?? 0, conta_esperada_visivel: !!c.conta_esperada_visivel, nome_da_conta: c.nome_da_conta ?? null, ambiente: c.ambiente ?? null, bruto: c.bruto, ...(c.ok ? {} : { motivo: c.motivo }) });
    if (!c.ok) parar(c.motivo, { bruto: c.bruto });
    const l = listarBancos();
    if (!l.ok) parar(l.motivo, { bruto: l.bruto });
    const comNome = l.bancos.filter((x) => x.name === P.nome); const comId = P.id ? l.bancos.filter((x) => x.uuid === P.id) : [];
    emitir({ passo: 'banco-proposto', nome: P.nome, lista_valida: true, bancos_na_conta: l.bancos.length, ja_existe: comNome.length > 0, id_informado: !!P.id, id_confere: P.id ? comNome.length === 1 && comNome[0].uuid === P.id && comId.length === 1 : null, bruto: l.bruto });
    if (comNome.length > 1) parar('mais de um banco com o nome proposto');
    if (comNome.length && !P.id) parar('já existe um banco com o nome proposto; informe -IdBanco para usá-lo ou escolha outro -NomeBanco');
    if (P.id && (comNome.length !== 1 || comNome[0].uuid !== P.id || comId.length !== 1)) parar('o -IdBanco informado não corresponde ao banco com esse nome');
  },

  // Cria o D1 descartável (ou confere o informado), grava a configuração do projeto de ensaio e fixa o alvo da prova
  // (conta, nome e UUID confirmados), que as etapas seguintes reconfirmam antes de escrever, restaurar ou excluir.
  async criar() {
    if (!REMOTO) {
      P.id = ID_LOCAL; P.alvo = { conta: null, nome: P.nome, id: ID_LOCAL }; gravarProva(); escreverConfiguracao();
      const r = executarComando('SELECT 1 AS um', 'criar-local');
      emitir({ passo: 'banco', modo: 'local', criado: r.status === 0, nome: P.nome, id: ID_LOCAL, comando: r.comando });
      if (r.status !== 0) parar('não consegui iniciar o D1 local', { erro_sql: r.erro_sql });
      return;
    }
    const c = lerConta(); if (!c.ok) parar(`conta não confirmada antes de criar: ${c.motivo}`, { bruto: c.bruto });
    let criado = false; let saidaCriar = null;
    if (!P.id) {
      const l = listarBancos(); if (!l.ok) parar(`${l.motivo}; nada foi criado`, { bruto: l.bruto });
      if (l.bancos.some((x) => x.name === P.nome)) parar('já existe um banco com o nome proposto; nada foi criado');
      const pasta = join(T, 'criar'); mkdirSync(pasta, { recursive: true }); // sem wrangler.jsonc: o create não oferece mudar configuração
      const args = ['d1', 'create', P.nome, ...(P.localizacao ? ['--location', P.localizacao] : [])];
      const r = wr(args, { alvo: false, config: false, cwd: pasta, rotulo: 'd1-create' });
      // O UUID sai da saída original; os brutos são regravados depois, já com o UUID na lista do que se oculta.
      const id = (r.original.match(/"database_id":\s*"([0-9a-f-]{36})"/) || r.original.match(/database_id\s*=\s*"([0-9a-f-]{36})"/) || [])[1];
      if (id) { P.id = id; r.regravar(); }
      saidaCriar = { status: r.status, bruto: r.bruto, id_lido: !!id, ...(r.status ? { erro_sql: r.erro_sql, erro_wrangler: r.erro_wrangler } : {}) };
      if (r.status !== 0 || !id) parar('d1 create falhou ou não devolveu o ID', saidaCriar);
      criado = true; gravarProva();
      avisar(`Banco criado: ${P.nome} (${P.id})`);
    }
    escreverConfiguracao();
    const l = listarBancos(); if (!l.ok) parar(l.motivo, { bruto: l.bruto });
    const comNome = l.bancos.filter((x) => x.name === P.nome);
    if (comNome.length !== 1 || comNome[0].uuid !== P.id) parar('o d1 list não confirma um só banco com o nome e o UUID da prova', { bruto: l.bruto });
    const i = infoBanco(); if (!i.ok) parar(i.motivo, { bruto: i.bruto });
    const j = i.info;
    emitir({ passo: 'banco', modo: 'remoto', criado, criar: saidaCriar, nome: P.nome, id_confere: j.uuid === P.id, nome_confere: j.name === undefined || j.name === P.nome, lista_confere: true,
      info: { versao: j.version ?? null, tabelas: j.num_tables ?? null, tamanho: j.database_size ?? j.file_size ?? null, regiao: j.running_in_region ?? j.created_in_region ?? null, lido: Object.keys(j) }, bruto: i.bruto });
    if (j.uuid !== P.id || (j.name !== undefined && j.name !== P.nome)) parar('d1 info não confirma o nome e o ID do banco');
    P.alvo = { conta: P.conta_esperada, nome: P.nome, id: P.id, confirmado_em: new Date().toISOString() }; gravarProva();
    emitir({ passo: 'alvo-fixado', conta: true, nome: true, uuid: true });
  },

  // CL-2 e H-P1-03 na rota remota: a forma pedida (A, como está; ou B, reposicionada), pelo migrations apply.
  async migracoes() {
    escreverConfiguracao();
    confirmarAlvo('aplicar as migrations');
    const forma = P.forma || 'A';
    for (const n of readdirSync(PALCO)) rmSync(join(PALCO, n));
    for (const n of readdirSync(join(GERADOS, forma))) cpSync(join(GERADOS, forma, n), join(PALCO, n));
    const antes = listar(); const ap = aplicar();
    const aplicadas = Object.entries(ap.resultado).filter(([, s]) => s === 'aplicada').map(([n]) => n);
    const e = exigirExport('depois-das-migrations');
    const { C, retrato: ferramenta } = await ferramentaSqlite();
    const esquemaIgual = JSON.stringify(semD1(e.retrato.esquema)) === JSON.stringify(semD1(ferramenta.esquema));
    const dados = (r, fora) => JSON.stringify(Object.fromEntries(Object.entries(semD1(r.tabelas)).filter(([t]) => !fora.includes(t))));
    const fora = forma === 'B' ? ['sis_migracoes_registro'] : [];
    // O esquema que o ensaio local registrou para a mesma forma (p1-local/saidas, passo 1 ou 2).
    const local = readFileSync(join(LOCAL, 'saidas', 'migracoes_cli.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
      .find((x) => x.passo === (forma === 'A' ? '1-rota-A-como-esta' : '2-rota-B-reposicionada'))?.retrato ?? null;
    emitir({ passo: `rota-${forma}`, forma, pendentes_antes: antes.pendentes.length, aplicar: ap, aplicadas: aplicadas.length,
      falhou: Object.entries(ap.resultado).filter(([, s]) => s === 'falhou').map(([n]) => n), retrato: resumo(e.retrato), exportacao: e.exportacao,
      d1_migrations_em_ordem: e.retrato.d1_migrations.map((x) => x.name).join() === readdirSync(PALCO).sort().slice(0, e.retrato.d1_migrations.length).join(),
      esquema_igual_ao_da_ferramenta: esquemaIgual, linhas_iguais_as_da_ferramenta: dados(e.retrato, fora) === dados(ferramenta, fora),
      esquema_igual_ao_do_ensaio_local: local ? local.esquema_sha256 === e.retrato.esquema_sha256 : null, esquema_do_ensaio_local: local?.esquema_sha256 ?? null,
      registro: { forma, linhas_em_sis_migracoes_registro: e.retrato.registro.length, efeito: forma === 'A' ? 'a forma A não grava sis_migracoes_registro: as 18 ficam só em d1_migrations; o registro e o checksum valem a partir das 0041' : 'a forma B grava as 18 em sis_migracoes_registro, com o checksum do corpo' } });
    if (ap.status !== 0) parar(`migrations apply da forma ${forma} falhou (${aplicadas.length} aplicadas)`, { erro_sql: ap.erro_sql, origem: ap.origem_do_erro_sql, aplicadas: aplicadas.length });
    void C;
  },

  // G-D1-01, G-D1-03, H-P1-04, DN-2 e DN-3 pelo binding, no banco único (sem cópia de pasta): C1 a C13,
  // o registro da recusa e do conflito no próprio batch e o relógio. Termina com o banco como as migrations o deixaram.
  async binding() {
    escreverConfiguracao();
    confirmarAlvo('abrir a sessão pelo binding');
    emitir({ passo: 'biblioteca-do-binding', ...montarBiblioteca() });
    const unico = REMOTO ? 'remoto' : join(ESTADO, 'v3');
    const env = { ENSAIO_BANCO_UNICO: unico, ...(REMOTO ? { ENSAIO_D1_REMOTO: '1' } : {}) };
    const foto = join(T, 'foto-migrations.json');
    const bancoUnico = (acao) => node(join(AQUI, 'banco_unico.mjs'), [acao, foto, F, CONFIG, unico], env);
    function reporFoto(passo) {
      const r = bancoUnico('restaurar');
      const restaurado = relatoNode(r, 'restaurar');
      if (restaurado?.igual_a_foto !== true) parar('não confirmei a volta à foto das migrations', { status: r.status, erro: r.stderr.slice(-600) });
      emitir({ passo, ...restaurado });
    }
    if (REMOTO && existsSync(foto)) {
      // Em uma retomada, a foto original vem de antes dos dados de cenário.
      // O restaurador não altera d1_migrations, que deve estar no mesmo ponto.
      const antes = exigirExport('antes-da-retomada-do-binding');
      const registradas = antes.retrato.d1_migrations.map((m) => m.name);
      const esperadas = readdirSync(join(GERADOS, P.forma || 'A')).sort();
      if (JSON.stringify(registradas) !== JSON.stringify(esperadas)) {
        parar('as migrations registradas divergem da partida do binding', { esperadas: esperadas.length, registradas: registradas.length });
      }
      reporFoto('foto-original-restaurada');
    } else {
      const f = bancoUnico('foto');
      const fotografado = relatoNode(f, 'foto');
      if (!fotografado) parar('não consegui ler a foto do banco pelo binding', { status: f.status, erro: f.stderr.slice(-600) });
      emitir({ passo: 'foto-do-banco', ...fotografado });
    }
    const rodar = (nome, script, args, arquivo, extra = {}) => {
      const t0 = Date.now(); const r = node(script, args, { ...env, ...extra }); const ms = Date.now() - t0;
      const linhas = linhasJson(r.stdout);
      writeFileSync(join(O, arquivo), linhas.map((l) => JSON.stringify(l) + '\n').join(''));
      writeFileSync(join(BRUTOS, `${NUMERO[etapa]}-${nome}.stderr.txt`), r.stderr);
      emitir({ passo: nome, status: r.status, ms, linhas: linhas.length, arquivo, custo: linhas.find((x) => x.id === 'custo-banco-unico') ?? null });
      if (r.status !== 0) parar(`${nome} falhou`, { erro: separar(r.stderr).mensagens.slice(-6) });
      if (linhas.length === 0) parar(`${nome} não produziu evidência JSONL`, { arquivo });
    };
    rodar('cenarios', join(LOCAL, 'cenarios_d1.mjs'), [LIB, PROJ, join(T, 'cenarios'), F, CONFIG], '04a-cenarios.jsonl');
    rodar('recusa-no-lote', join(LOCAL, 'recusa_no_lote.mjs'), [LIB, PROJ, join(T, 'recusa'), F, CONFIG], '04b-recusa_no_lote.jsonl');
    rmSync(join(T, 'relogio'), { recursive: true, force: true });
    rodar('relogio', join(LOCAL, 'relogio.mjs'), [LIB, PROJ, join(GERADOS, 'dados_ensaio.sql'), join(T, 'relogio'), F], '04c-relogio.jsonl',
      { ENSAIO_RELOGIO_PROXY: CONFIG, ENSAIO_RELOGIO_LINHAS: String(P.linhas_relogio || 20000) });
    reporFoto('volta-a-foto');
    const e = exigirExport('depois-do-binding');
    emitir({ passo: 'estado-depois-do-binding', retrato: resumo(e.retrato), exportacao: e.exportacao });
  },

  // G-D1-02, H-P1-05, H-P1-06 e a ordem de aplicação: os mesmos passos 3 a 5 do ensaio local, no banco da prova.
  async controles() {
    escreverConfiguracao();
    confirmarAlvo('rodar os controles');
    const r0e = exigirExport('antes-da-carga');
    const carga = executarArquivo(join(GERADOS, 'dados_ensaio.sql'));
    const r0 = exigirExport('com-dados').retrato;
    const v = (nome, arquivo) => cpSync(join(GERADOS, 'variantes', nome, arquivo), join(PALCO, arquivo));
    const tirar = (arquivo) => rmSync(join(PALCO, arquivo));
    const consultar = (r, f) => f(r);
    v('0041-expansao', '0041_pes_nome_social.sql');
    const ap41 = aplicar(); const r1 = exigirExport('depois-da-0041').retrato;
    const conferir = (r) => {
      const c = conferirRegistro(r, PALCO);
      const forma = P.forma || 'A'; const daForma = readdirSync(join(GERADOS, forma));
      const soD1 = c.so_em_d1_migrations.filter((n) => !(forma === 'A' && daForma.includes(n)));
      return { ...c, forma, so_em_d1_migrations_fora_da_forma_A: soD1, ok_considerada_a_forma: c.aplicadas_sem_arquivo.length === 0 && soD1.length === 0 && c.so_no_registro.length === 0 && c.sem_checksum.filter((n) => !(forma === 'A' && daForma.includes(n))).length === 0 && c.checksum_divergente.length === 0 };
    };
    emitir({ passo: '3a-carga-e-0041', carga, retrato_antes: resumo(r0e.retrato), retrato_com_dados: resumo(r0), aplicar_0041: ap41, mudou: comparar(r0, r1), conferencia: conferir(r1) });
    const tentativas = [];
    for (const variante of ['0042-com-begin', '0042-sem-defer', '0042-receita-comum']) {
      v(variante, '0042_gh_grupos_sem_departamento.sql');
      const ap = aplicar(); const lista = listar(); const r = exigirExport(`controle-${variante}`).retrato; const dif = comparar(r1, r);
      tentativas.push({ variante, aplicar: ap, banco_igual_ao_anterior: dif.igual, mudou: dif, pendentes_depois: lista.pendentes, foreign_key_check: r.foreign_key_check });
      tirar('0042_gh_grupos_sem_departamento.sql');
    }
    emitir({ passo: '3b-0042-controles', tentativas });
    const grupos = (r) => r.tabelas.gh_grupos?.sha256;
    v('0042-secao6', '0042_gh_grupos_sem_departamento.sql');
    const ap42 = aplicar(); const r5 = exigirExport('depois-da-0042').retrato;
    const colunas = (r5.esquema['table:gh_grupos'] || '');
    emitir({ passo: '3c-0042-secao-6', aplicar: ap42, mudou: comparar(r1, r5), foreign_key_check: r5.foreign_key_check, integrity_check_da_copia: r5.integrity_check,
      filhos: { gh_linhas: [r1.tabelas.gh_linhas?.sha256 === r5.tabelas.gh_linhas?.sha256, r5.tabelas.gh_linhas?.linhas], gh_escopos_edicao: [r1.tabelas.gh_escopos_edicao?.sha256 === r5.tabelas.gh_escopos_edicao?.sha256, r5.tabelas.gh_escopos_edicao?.linhas] },
      gh_grupos_mudou_de_conteudo: grupos(r1) !== grupos(r5), sem_departamento_id: !/departamento_id/.test(colunas), conferencia: conferir(r5) });
    v('0043-falha-tardia', '0043_ensaio_falha_tardia.sql');
    const ap43 = aplicar(); const lista43 = listar(); const r6 = exigirExport('depois-da-0043').retrato;
    emitir({ passo: '4-0043-falha-na-ultima-instrucao', aplicar: ap43, mudou: comparar(r5, r6), pendentes_depois: lista43.pendentes,
      sem_tabela_nova: !('table:ens_falha_tardia' in r6.esquema), sem_coluna_nova: !/ensaio_falha/.test(r6.esquema['table:pes_pessoas'] || '') });
    tirar('0043_ensaio_falha_tardia.sql');
    const reaplicar = aplicar(); const r7 = exigirExport('reaplicacao').retrato;
    v('0050-ordem', '0050_ensaio_ordem_b.sql'); const ap50 = aplicar();
    v('0045-ordem', '0045_ensaio_ordem_a.sql'); const lista45 = listar(); const ap45 = aplicar(); const r9 = exigirExport('depois-da-0045').retrato;
    const manual = executarArquivo(join(PALCO, '0050_ensaio_ordem_b.sql')); const r10 = exigirExport('execucao-manual').retrato;
    const original = readFileSync(join(PALCO, '0045_ensaio_ordem_a.sql'), 'utf8');
    const alterado = original.replace('CREATE TABLE IF NOT EXISTS ens_ordem_a (id INTEGER NOT NULL PRIMARY KEY);', 'CREATE TABLE IF NOT EXISTS ens_ordem_a (id INTEGER NOT NULL PRIMARY KEY, texto TEXT NULL);');
    if (alterado === original) parar('0045: trecho a alterar não encontrado');
    writeFileSync(join(PALCO, '0045_ensaio_ordem_a.sql'), alterado);
    const listaAlterado = listar(); const apAlterado = aplicar(); const r11 = exigirExport('arquivo-alterado').retrato;
    const conferenciaAlterado = conferir(r11);
    writeFileSync(join(PALCO, '0045_ensaio_ordem_a.sql'), original);
    emitir({ passo: '5-registro-das-migrations',
      reaplicacao: { aplicar: reaplicar, banco_igual: comparar(r6, r7).igual },
      ordem: { aplicar_0050: ap50, pendentes_ao_entrar_0045: lista45.pendentes, aplicar_0045: ap45, d1_migrations_fim: r9.d1_migrations.slice(-4).map((x) => `${x.id} ${x.name}`), conferencia: conferir(r9) },
      execucao_manual_de_migration_aplicada: { arquivo: '0050_ensaio_ordem_b.sql', resultado: manual, banco_igual: comparar(r9, r10).igual },
      arquivo_alterado_depois_de_aplicado: { arquivo: '0045_ensaio_ordem_a.sql', wrangler_list: listaAlterado, wrangler_apply: apAlterado, banco_igual: comparar(r9, r11).igual,
        coluna_texto_no_banco: (r11.esquema['table:ens_ordem_a'] || '').includes('texto'), conferencia: conferenciaAlterado },
      arquivo_restaurado: { conferencia: conferir(r11) }, final: { retrato: resumo(r11) } });
    void consultar;
  },

  // Latência, linhas lidas (meta.rows_read) e calibração do volume, pelo binding; tempo decorrido medido neste
  // processo, não CPU de Worker (a CPU fica para a etapa opcional "worker").
  async medicoes() {
    escreverConfiguracao();
    confirmarAlvo('rodar as medições');
    const r = node(join(AQUI, 'medicoes.mjs'), [LIB, F, CONFIG, REMOTO ? 'remoto' : join(ESTADO, 'v3'), String(P.repeticoes || 20)], REMOTO ? { ENSAIO_D1_REMOTO: '1' } : {});
    writeFileSync(join(BRUTOS, `${NUMERO[etapa]}-medicoes.stderr.txt`), r.stderr);
    if (r.status !== 0) parar('medicoes.mjs falhou', { erro: separar(r.stderr).mensagens.slice(-6) });
    for (const x of linhasJson(r.stdout)) emitir(x);
    const info = REMOTO ? wr(['d1', 'info', P.nome, '--json'], { alvo: false }) : null;
    const j = info ? jsonDe(info.saida) || {} : {};
    const e = exigirExport('para-o-volume');
    emitir({ passo: 'calibracao-do-volume', tamanho_informado_pelo_d1: REMOTO ? (j.database_size ?? j.file_size ?? null) : null,
      tamanho_do_arquivo_local: REMOTO ? null : (() => { const d = join(ESTADO, 'v3', 'd1', 'miniflare-D1DatabaseObject'); const n = readdirSync(d).find((x) => x.endsWith('.sqlite') && x !== 'metadata.sqlite'); return statSync(join(d, n)).size; })(),
      linhas: resumo(e.retrato).linhas, exportacao: e.exportacao, observacao: 'a projeção de 10 anos sai de volume.mjs (local, mesmo formato de arquivo); este ponto compara o tamanho real do banco com o do mesmo estado no SQLite' });
    // Projeção de 10 anos (local, com os volumes de hipótese) e pico de linhas lidas com as medições acima.
    const vol = node(join(AQUI, 'volume.mjs'), [LIB, P.volumes || join(AQUI, 'volumes_hipotese.json'), SAIDA]);
    writeFileSync(join(O, '06b-volume.jsonl'), vol.stdout);
    emitir({ passo: 'projecao', status: vol.status, arquivo: '06b-volume.jsonl', volumes: P.volumes ? 'informados' : 'volumes_hipotese.json (HIPÓTESE, a validar)' });
    if (vol.status !== 0) parar('volume.mjs falhou', { erro: vol.stderr.slice(-400) });
  },

  // H-P1-09: exportação, Time Travel (bookmark, restauração no ponto escolhido, bookmark de desfazer) e
  // conferências na cópia exportada (integrity_check, foreign_key_check) e do selo de ensaio.
  async recuperacao() {
    escreverConfiguracao();
    confirmarAlvo('selar e exportar o ponto');
    const selo = (acao) => node(join(AQUI, 'selo.mjs'), [acao, F, CONFIG, REMOTO ? 'remoto' : join(ESTADO, 'v3')], REMOTO ? { ENSAIO_D1_REMOTO: '1' } : {});
    const s1 = selo('selar');
    const selado = relatoNode(s1, 'selar');
    if (!selado) parar('não consegui ler o resultado de selo.mjs selar', { status: s1.status, erro: s1.stderr.slice(-400) });
    emitir({ passo: 'selo-de-ensaio', ...selado });
    const ponto = exigirExport('ponto-escolhido');
    emitir({ passo: 'copia-fora-da-cloudflare', ...reimportar(ponto) });
    if (!REMOTO) {
      emitir({ passo: 'time-travel', modo: 'local', rodado: false, motivo: 'o Time Travel só existe no D1 remoto; no modo local o roteiro confere só a exportação, as conferências da cópia e a leitura das saídas de exemplo da documentação (amostras.mjs)' });
      const a = node(join(AQUI, 'amostras.mjs'), []); for (const x of linhasJson(a.stdout)) emitir({ passo: 'leitura-das-amostras', ...x });
      const conf = selo('conferir');
      const conferido = relatoNode(conf, 'conferir');
      if (!conferido) parar('não consegui ler o resultado de selo.mjs conferir', { status: conf.status, erro: conf.stderr.slice(-400) });
      emitir({ passo: 'conferencia-do-selo', ...conferido });
      emitir({ passo: 'copia-exportada', retrato: resumo(ponto.retrato), exportacao: ponto.exportacao });
      return;
    }
    // Remoto: bookmark do ponto escolhido; uma mudança de controle depois dele, confirmada por consulta; nova
    // confirmação do alvo; restauração ao ponto; e conferências. Sem a mudança confirmada, nada é restaurado.
    const info1 = wr(['d1', 'time-travel', 'info', P.nome, '--json'], { alvo: false });
    const bm1 = info1.status === 0 ? lerBookmark(info1.original) : null;
    if (!bm1) parar('time-travel info falhou ou não devolveu o bookmark; nada foi restaurado', { status: info1.status, bruto: info1.bruto });
    const mudanca = executarComando("CREATE TABLE ens_depois_do_ponto (id INTEGER NOT NULL PRIMARY KEY); INSERT INTO ens_depois_do_ponto (id) VALUES (1)", 'mudanca-depois-do-ponto');
    const verif = executarComando('SELECT count(*) AS n FROM ens_depois_do_ponto', 'mudanca-conferida');
    const linhas = Array.isArray(verif.json) ? verif.json.at(-1)?.results?.[0]?.n ?? null : null;
    const controle = { status: mudanca.status, bruto: mudanca.bruto, ...(mudanca.status ? { erro_sql: mudanca.erro_sql } : {}), conferencia: { status: verif.status, bruto: verif.bruto, linhas }, presente_antes_de_restaurar: mudanca.status === 0 && verif.status === 0 && linhas === 1 };
    emitir({ passo: 'mudanca-de-controle', bookmark_do_ponto: bm1, ...controle });
    if (!controle.presente_antes_de_restaurar) parar('a mudança de controle depois do ponto não foi feita ou não foi confirmada; nada foi restaurado', { mudanca: controle });
    confirmarAlvo('restaurar pelo Time Travel');
    const r = wr(['d1', 'time-travel', 'restore', P.nome, '--bookmark', bm1, '--json'], { alvo: false });
    const lido = lerRestauracao(r.original); const desfazer = lido.desfazer;
    if (r.status !== 0) parar('time-travel restore falhou', { status: r.status, bruto: r.bruto, erro_wrangler: r.erro_wrangler });
    const depois = exigirExport('depois-da-restauracao');
    const conf = selo('conferir');
    emitir({ passo: 'time-travel', modo: 'remoto', bookmark_do_ponto: bm1, mudanca_de_controle: { status: controle.status, presente_antes_de_restaurar: controle.presente_antes_de_restaurar, linhas_antes: linhas },
      restaurar: { status: r.status, ms: r.ms, bruto: r.bruto, restaurado_para_o_ponto: lido.restaurado_para === bm1, formato: lido.formato },
      bookmark_de_desfazer: desfazer, igual_ao_ponto: comparar(ponto.retrato, depois.retrato), sem_a_mudanca: !('table:ens_depois_do_ponto' in depois.retrato.esquema),
      copia_exportada: { integrity_check: depois.retrato.integrity_check, foreign_key_check: depois.retrato.foreign_key_check }, exportacao: depois.exportacao,
      selo: relatoNode(conf, 'conferir') ?? { ok: false, erro: 'selo.mjs conferir sem resultado', status: conf.status } });
  },

  // Encerramento: excluir o D1 descartável (separado da prova) e conferir que ele não aparece mais. Só passa com o
  // alvo reconfirmado, a exclusão com código 0 e uma nova listagem válida sem o banco.
  async limpeza() {
    confirmarAlvo('excluir o banco');
    if (!REMOTO) {
      rmSync(join(PROJ, '.wrangler'), { recursive: true, force: true });
      emitir({ passo: 'limpeza', modo: 'local', apagado: !existsSync(join(PROJ, '.wrangler')), observacao: 'modo local: apaga a pasta de estado do D1 local' });
      return;
    }
    const r = wr(['d1', 'delete', P.nome, '--skip-confirmation'], { alvo: false, config: false, cwd: T });
    const l = listarBancos('d1-list-depois');
    const ainda = l.ok ? l.bancos.some((b) => b.uuid === P.id || b.name === P.nome) : null;
    emitir({ passo: 'limpeza', modo: 'remoto', excluir: resumoWr(r), lista_valida: l.ok, ...(l.ok ? {} : { motivo_lista: l.motivo }), ainda_listado: ainda, bancos_na_conta: l.ok ? l.bancos.length : null, bruto_lista: l.bruto });
    if (r.status !== 0) parar('d1 delete falhou', { status: r.status });
    if (!l.ok) parar(`a exclusão não foi confirmada: ${l.motivo}`);
    if (ainda) parar('o banco continua no d1 list depois da exclusão');
    P.alvo = { ...P.alvo, excluido_em: new Date().toISOString() }; gravarProva();
  },

  // Opcional, com autorização própria: Worker temporário para a CPU (RI-17) e a hora do Worker na Cloudflare.
  async worker() {
    confirmarAlvo('publicar o Worker de medição');
    const w = node(join(AQUI, 'worker.mjs'), [F, CONFIG, REMOTO ? 'remoto' : 'local', LIB, join(T, 'worker')], AMBIENTE);
    writeFileSync(join(BRUTOS, `${NUMERO[etapa]}-worker.stderr.txt`), w.stderr);
    for (const x of linhasJson(w.stdout)) emitir(x);
    if (w.status !== 0) parar('worker.mjs falhou', { erro: separar(w.stderr).mensagens.slice(-6) });
  },
};

await etapas[etapa]();
