#!/usr/bin/env node
// =====================================================================
// Migrations do núcleo do banco (pacote P2, mandato 08; D-041).
// Gera e confere migrations/0001 a 0008 (pacote P2) e 0041 em diante
// (mudanças posteriores, a partir do pacote P3; PLANO_IMPLEMENTACAO.md,
// seção 10) a partir do DDL anotado (docs/banco/ddl/proposta/01 a 08 e 41
// em diante), que continua sendo a fonte
// (ADR-B007). Não fala com a Cloudflare: as conferências rodam num SQLite
// em memória (node:sqlite) ou leem o retrato de um banco que alguém
// exportou com `wrangler d1 execute ... --json` (modo catalogo).
//
//   node --no-warnings docs/banco/ferramentas/migracoes.mjs gerar
//       escreve as migrations do recorte (corpo do DDL na forma A, registro
//       com checksum no fim).
//   node --no-warnings docs/banco/ferramentas/migracoes.mjs conferir [pasta]
//       confere a pasta de migrations (padrão: migrations/) contra o DDL:
//       arquivos, corpo, registro, checksum, rota do prepare() (CL-2) e
//       o esquema montado pelas migrations contra o do mesmo recorte do DDL.
//   node --no-warnings docs/banco/ferramentas/migracoes.mjs consulta
//       imprime a consulta só de leitura do retrato do banco (catálogo,
//       d1_migrations e sis_migracoes_registro), para o `wrangler d1
//       execute <banco> --json --command`.
//   node --no-warnings docs/banco/ferramentas/migracoes.mjs catalogo <retrato.json> [fk.json] [pasta]
//       compara o retrato de um D1 (local ou de homologação) com o
//       esquema esperado pelas migrations e confere os dois registros.
//
// Toda conferência emite uma linha JSON por item e termina com o resumo;
// o código de saída é 1 se algum item falhar.
// =====================================================================
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, relative, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { instrucoes, semComentarios } from '../ensaios/p1-local/sql.mjs';

const emitirAviso = process.emitWarning;
process.emitWarning = (aviso, ...resto) => { if (String(aviso).includes('SQLite')) return; return emitirAviso.call(process, aviso, ...resto); };
const { DatabaseSync } = await import('node:sqlite');

const AQUI = dirname(fileURLToPath(import.meta.url));
const BANCO = join(AQUI, '..');
const RAIZ = join(BANCO, '..', '..');
const PROPOSTA = join(BANCO, 'ddl', 'proposta');
export const PASTA_MIGRATIONS = join(RAIZ, 'migrations');

// O recorte: o núcleo do P2, migrations 0001 a 0008 (MIGRACOES.md, seção 2;
// PLANO_IMPLEMENTACAO.md, seção 5), e as mudanças posteriores, a partir de
// 0041 (seção 10 do plano; pacote P3 em diante). As migrations de domínio
// (0010 a 0040) só entram com o módulo, no P4.
const PRIMEIRA = 1; const ULTIMA = 8; const POSTERIORES = 41;
const noRecorte = (n) => (n >= PRIMEIRA && n <= ULTIMA) || n >= POSTERIORES;
// Números ausentes de propósito, um por linha de quatro dígitos. As migrations
// 0065 e 0066 são da B8 (PR #80): pedido e trâmite do BUSP, e telefones.
// Quando esses arquivos existirem, apague a reserva: um número reservado que
// já tem migration reprova a contiguidade, para o buraco não continuar escondido.
export function numerosReservados(raiz = BANCO) {
  const caminho = join(raiz, 'MIGRACOES_RESERVADAS_B8.txt');
  if (!existsSync(caminho)) return [];
  return [...new Set(normalizar(readFileSync(caminho, 'utf8')).split('\n').map((l) => l.trim()).filter((l) => /^[0-9]{4}$/.test(l)).map(Number))].sort((a, b) => a - b);
}
export function posterioresContiguos(posteriores, reservadas) {
  const presentes = new Set(posteriores.map((f) => f.numero));
  if (reservadas.some((n) => presentes.has(n) || n < POSTERIORES)) return false;
  let esperado = POSTERIORES;
  for (const f of posteriores) {
    while (reservadas.includes(esperado)) esperado += 1;
    if (f.numero !== esperado) return false;
    esperado += 1;
  }
  return true;
}
const NOMES_DOS_MODULOS = { sis: 'Sistema', ins: 'Institucional', pes: 'Pessoas', ace: 'Acesso', int: 'Integrações', aud: 'Auditoria', doc: 'Documentos', sol: 'Núcleo de solicitações' };

export const sha256 = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
// Fins de linha: CRLF e CR sozinho viram LF antes de qualquer hash ou
// comparação (um checkout no Windows com autocrlf não muda o checksum).
export const normalizar = (t) => t.replace(/\r\n?/g, '\n');
export const ZEROS = '0'.repeat(64);
export const MARCA_REGISTRO = '-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====';
const COLUNAS_REGISTRO = '(nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256)';
const RE_CHECKSUM_FINAL = /'([0-9a-f]{64})'\);\n$/;

// Checksum (I-3): SHA-256 do texto normalizado, com o próprio valor do
// checksum (o último literal de 64 hexadecimais, que fecha a instrução de
// registro) trocado por 64 zeros. Cobre o corpo e o registro inteiro.
export function checksum(texto) {
  const t = normalizar(texto);
  const m = t.match(RE_CHECKSUM_FINAL);
  if (!m) throw new Error('a migration não termina com o checksum do registro');
  return sha256(t.slice(0, m.index) + `'${ZEROS}');\n`);
}
export const checksumDeclarado = (texto) => (normalizar(texto).match(RE_CHECKSUM_FINAL) || [])[1] ?? null;

// Arquivos do DDL do recorte, com o nome da migration da anotação.
export function fontes() {
  return readdirSync(PROPOSTA).filter((n) => n.endsWith('.sql')).sort().map((nome) => {
    const sql = readFileSync(join(PROPOSTA, nome), 'utf8');
    const m = sql.match(/Migration: migrations\/([0-9]{4}_([a-z]+)_[a-z0-9_]+\.sql)/);
    // Mudança posterior: o cabeçalho do DDL diz a natureza, o pacote, o ADR,
    // as regras e a descrição do registro (MIGRACOES.md, seções 3 e 4). Sem
    // essas linhas, é uma migration de criação do P2.
    const cab = sql.match(/^-- Natureza: ([A-Z_]+) · Pacote: (P[0-9]) · ADR: (ADR-B[0-9]{3}) · Regras: (.*)$/m);
    const reg = sql.match(/^-- Registro: (.*)$/m);
    return { nome, caminho: join(PROPOSTA, nome), sql, migration: m ? m[1] : null, modulo: m ? m[2] : null, numero: m ? Number(m[1].slice(0, 4)) : null,
      natureza: cab ? cab[1] : 'CRIACAO', pacote: cab ? cab[2] : 'P2', adr: cab ? cab[3] : 'ADR-B007', regras: cab ? cab[4].trim() : null, descricao: reg ? reg[1].trim() : null };
  }).filter((f) => f.numero !== null && noRecorte(f.numero)).sort((a,b) => a.numero - b.numero);
}

// O corpo é o DDL anotado sem o bloco de cabeçalho (as linhas até o
// segundo "-- =====", que dizem o que o arquivo é), na forma A: nenhuma
// instrução, comentário ou espaço muda, inclusive os comentários depois do ";".
export function corpoDe(sql) {
  const linhas = normalizar(sql).split('\n');
  const fechos = linhas.map((l, i) => (l.startsWith('-- =====') ? i : -1)).filter((i) => i >= 0);
  if (fechos[0] !== 0 || fechos.length < 2) throw new Error('DDL sem o bloco de cabeçalho');
  const corpo = linhas.slice(fechos[1] + 1).join('\n');
  return corpo.endsWith('\n') ? corpo : corpo + '\n';
}
const literal = (s) => `'${s.replace(/'/g, "''")}'`;
export function registroDe(f, valorChecksum) {
  const descricao = f.descricao ?? `Cria o módulo ${f.modulo} (${NOMES_DOS_MODULOS[f.modulo]}) com as tabelas, índices, gatilhos, visões e dados de referência do DDL anotado docs/banco/ddl/proposta/${f.nome}, no recorte do núcleo do pacote P2 (D-041).`;
  return `INSERT INTO sis_migracoes_registro ${COLUNAS_REGISTRO} VALUES (${literal(f.migration)}, ${literal(f.modulo)}, ${literal(f.natureza ?? 'CRIACAO')}, 0, ${literal(descricao)}, ${literal(f.adr ?? 'ADR-B007')}, ${f.regras ? literal(f.regras) : 'NULL'}, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '${valorChecksum}');\n`;
}
export function gerarTexto(f) {
  const cabecalho = `-- =====================================================================
-- MIGRATION ${f.migration} · GRADIP Plataforma · banco, pacote ${f.pacote ?? 'P2'}
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/${f.nome} (sha256 ${sha256(normalizar(f.sql))}).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================
`;
  const semValor = cabecalho + corpoDe(f.sql) + MARCA_REGISTRO + '\n' + registroDe(f, ZEROS);
  return semValor.replace(new RegExp(`'${ZEROS}'\\);\\n$`), `'${checksum(semValor)}');\n`);
}

// CL-2: instrução isolada para o prepare() do binding. O divisor é o do
// sqlite3_complete (o mesmo critério do Wrangler local); cada instrução vai
// do primeiro token útil até antes do ";" que a completa. Assim o
// comentário que vem depois do ";" (que o prepare() do D1 recusa: "SQL code
// did not contain a statement") e o que fica antes do começo da instrução
// saem, e o texto que o SQLite guarda em sqlite_master, com os comentários
// de dentro do CREATE, fica igual ao da rota do Wrangler.
export const instrucoesParaPrepare = (texto) => { const t = normalizar(texto); return instrucoes(t).map((x) => t.slice(x.ini, x.pontoEVirgula < 0 ? undefined : x.pontoEVirgula).trimEnd()).filter((s) => s.length > 0); };
// O mesmo texto com o comentário que vem depois do ";" (controle negativo da CL-2).
export const instrucoesComComentarioFinal = (texto) => { const t = normalizar(texto); return instrucoes(t).filter((x) => x.pontoEVirgula >= 0).map((x) => { const f = t.indexOf('\n', x.pontoEVirgula); return { texto: t.slice(x.ini, f < 0 ? undefined : f), comComentario: /^[ \t]*--/.test(t.slice(x.pontoEVirgula + 1, f < 0 ? undefined : f)) }; }).filter((x) => x.comComentario).map((x) => x.texto); };

// ---- Retratos ----
export const CONSULTA_ESQUEMA = "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name <> 'd1_migrations' ORDER BY type, name";
// Uma instrução só de leitura, que o responsável roda com `wrangler d1
// execute <banco> --remote --json --command "<esta consulta>"` (ou --local).
export const CONSULTA_RETRATO = `SELECT json_object('catalogo', (SELECT json_group_array(json_object('type', type, 'name', name, 'tbl_name', tbl_name, 'sql', sql)) FROM (${CONSULTA_ESQUEMA})), 'd1_migrations', (SELECT json_group_array(json_object('id', id, 'name', name)) FROM (SELECT id, name FROM d1_migrations ORDER BY id)), 'registro', (SELECT json_group_array(json_object('nome', nome, 'modulo_codigo', modulo_codigo, 'natureza', natureza, 'reversivel', reversivel, 'adr', adr, 'checksum_sha256', checksum_sha256, 'aplicada_em', aplicada_em)) FROM (SELECT * FROM sis_migracoes_registro ORDER BY nome))) AS retrato`;
export const CONSULTA_FK = 'PRAGMA foreign_key_check';

function bancoEmMemoria() { const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON'); return db; }
const esquemaDe = (db) => db.prepare(CONSULTA_ESQUEMA).all().map((x) => ({ type: x.type, name: x.name, tbl_name: x.tbl_name, sql: x.sql }));
const tabelasDe = (db) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB 'sqlite_*' ORDER BY name").all().map((x) => x.name);
function linhasDe(db, excluir = []) {
  const o = {};
  for (const t of tabelasDe(db)) if (!excluir.includes(t)) o[t] = db.prepare(`SELECT * FROM "${t}"`).all().map((l) => JSON.stringify(Object.entries(l).map(([k, v]) => [k, typeof v, v === null ? null : String(v)]))).sort();
  return o;
}
const chave = (o) => `${o.type}:${o.name}`;
function diferencas(a, b) {
  const ma = new Map(a.map((o) => [chave(o), o])); const mb = new Map(b.map((o) => [chave(o), o]));
  const so_a = [...ma.keys()].filter((k) => !mb.has(k)); const so_b = [...mb.keys()].filter((k) => !ma.has(k));
  const sql_diferente = [...ma.keys()].filter((k) => mb.has(k) && (ma.get(k).sql !== mb.get(k).sql || ma.get(k).tbl_name !== mb.get(k).tbl_name));
  return { so_no_primeiro: so_a, so_no_segundo: so_b, sql_diferente };
}
const semDiferenca = (d) => !d.so_no_primeiro.length && !d.so_no_segundo.length && !d.sql_diferente.length;

// O esquema esperado: as migrations aplicadas em ordem num SQLite vazio.
export function aplicarEmMemoria(pasta) {
  const db = bancoEmMemoria();
  for (const n of readdirSync(pasta).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(join(pasta, n), 'utf8'));
  return db;
}

// ---- Conferência da pasta de migrations ----
export function conferirPasta(pasta = PASTA_MIGRATIONS) {
  const itens = [];
  const item = (id, ok, detalhe = {}) => itens.push({ id, ok: !!ok, ...detalhe });
  const fs = fontes();
  const esperados = fs.map((f) => f.migration);
  // O núcleo do P2 completo e contíguo (0001 a 0008); as posteriores, em
  // ordem, sem repetição e a partir de 0041, também contíguas: um buraco
  // indicaria arquivo do DDL sem a anotação da migration.
  const nucleo = fs.filter((f) => f.numero <= ULTIMA); const posteriores = fs.filter((f) => f.numero >= POSTERIORES);
  const reservadas = numerosReservados();
  item('M-01 fontes do recorte', nucleo.length === ULTIMA - PRIMEIRA + 1 && nucleo.every((f, i) => f.numero === PRIMEIRA + i) && posterioresContiguos(posteriores, reservadas), { fontes: fs.map((f) => `${f.nome} -> ${f.migration}`), reservadas });
  const presentes = existsSync(pasta) ? readdirSync(pasta).sort() : [];
  item('M-02 arquivos da pasta = migrations do recorte, na ordem', JSON.stringify(presentes) === JSON.stringify(esperados), { esperados, presentes });
  for (const f of fs) {
    const caminho = join(pasta, f.migration);
    if (!existsSync(caminho)) { item(`M-03 ${f.migration}`, false, { erro: 'arquivo ausente' }); continue; }
    const bruto = readFileSync(caminho, 'utf8'); const texto = normalizar(bruto);
    const gerado = gerarTexto(f);
    const partes = instrucoes(texto);
    const ultima = partes.length ? semComentarios(partes.at(-1).texto) : '';
    const registros = partes.filter((x) => /^INSERT INTO sis_migracoes_registro\b/.test(semComentarios(x.texto)));
    const declarado = checksumDeclarado(texto); let calculado = null; try { calculado = checksum(texto); } catch { /* sem registro */ }
    const nomeNoRegistro = (ultima.match(/VALUES \('([^']+)', '([a-z]+)'/) || []);
    const comentariosDepoisDoPontoEVirgula = partes.filter((x) => x.pontoEVirgula >= 0 && /^[ \t]*--/.test(texto.slice(x.pontoEVirgula + 1, texto.indexOf('\n', x.pontoEVirgula)))).length;
    const corpoNaMigration = texto.includes(corpoDe(f.sql));
    item(`M-03 ${f.migration}: igual ao gerado do DDL`, texto === gerado, { linhas_diferentes: texto === gerado ? 0 : texto.split('\n').filter((l, i) => l !== gerado.split('\n')[i]).length });
    item(`M-04 ${f.migration}: corpo = DDL na forma A`, corpoNaMigration, { comentarios_depois_do_ponto_e_virgula: comentariosDepoisDoPontoEVirgula });
    item(`M-05 ${f.migration}: última instrução é o próprio registro, único`, registros.length === 1 && /^INSERT INTO sis_migracoes_registro\b/.test(ultima) && nomeNoRegistro[1] === f.migration && nomeNoRegistro[2] === f.modulo, { nome_no_registro: nomeNoRegistro[1] ?? null, modulo_no_registro: nomeNoRegistro[2] ?? null, registros: registros.length });
    item(`M-06 ${f.migration}: checksum declarado = calculado`, declarado !== null && declarado === calculado, { declarado, calculado });
    item(`M-07 ${f.migration}: fins de linha LF no arquivo`, bruto === texto && texto.endsWith('\n'), {});
  }
  // Esquemas: o DDL do recorte e as migrations, cada um num SQLite vazio.
  let ddl = null; let mig = null; let rotaPrepare = null;
  try {
    ddl = bancoEmMemoria();
    // O SQLite preserva as quebras de linha no sqlite_master. Use a mesma
    // forma LF da geração das migrations, inclusive após exportar no Windows.
    for (const f of fs) ddl.exec(normalizar(f.sql));
  } catch (e) {
    item('M-08 DDL do recorte compila', false, { erro: e.message });
    ddl = null;
  }
  try { mig = aplicarEmMemoria(pasta); } catch (e) { item('M-09 migrations aplicam em banco vazio', false, { erro: e.message }); mig = null; }
  // CL-2: a mesma pasta, instrução por instrução, sem comentários, como o prepare() do binding recebe.
  try { rotaPrepare = bancoEmMemoria(); for (const n of presentes) for (const s of instrucoesParaPrepare(readFileSync(join(pasta, n), 'utf8'))) rotaPrepare.prepare(s).run(); } catch (e) { item('M-10 rota do prepare() (CL-2)', false, { erro: e.message }); rotaPrepare = null; }
  if (ddl && mig) {
    const d = diferencas(esquemaDe(ddl), esquemaDe(mig));
    item('M-08 esquema das migrations = esquema do mesmo recorte do DDL', semDiferenca(d), { objetos: esquemaDe(mig).length, ...d });
    const la = linhasDe(ddl, ['sis_migracoes_registro']); const lb = linhasDe(mig, ['sis_migracoes_registro']);
    const tabelasComDiferenca = Object.keys({ ...la, ...lb }).filter((t) => JSON.stringify(la[t]) !== JSON.stringify(lb[t]));
    item('M-09 dados de referência iguais, em valor e tipo', tabelasComDiferenca.length === 0, { linhas: Object.values(lb).reduce((n, x) => n + x.length, 0), tabelas_com_diferenca: tabelasComDiferenca });
    const reg = mig.prepare('SELECT nome, modulo_codigo, natureza, checksum_sha256 FROM sis_migracoes_registro ORDER BY nome').all();
    item('M-11 sis_migracoes_registro: uma linha por arquivo, com o checksum do arquivo', JSON.stringify(reg.map((r) => r.nome)) === JSON.stringify(presentes)
      && reg.every((r) => existsSync(join(pasta, r.nome)) && r.checksum_sha256 === checksumDeclarado(readFileSync(join(pasta, r.nome), 'utf8'))), { registros: reg.length });
    item('M-12 chaves estrangeiras conferem', mig.prepare('PRAGMA foreign_key_check').all().length === 0, {});
    if (rotaPrepare) item('M-10 rota do prepare() (CL-2): mesmo esquema e mesmos dados', semDiferenca(diferencas(esquemaDe(mig), esquemaDe(rotaPrepare))) && JSON.stringify(linhasDe(mig, ['sis_migracoes_registro'])) === JSON.stringify(linhasDe(rotaPrepare, ['sis_migracoes_registro'])),
      { instrucoes: presentes.reduce((n, x) => n + instrucoesParaPrepare(readFileSync(join(pasta, x), 'utf8')).length, 0) });
  }
  return itens;
}

// ---- Conferência de um retrato de D1 ----
// Lê a saída de `wrangler d1 execute --json --command` com uma consulta só:
// uma lista com um envelope, que precisa ter success: true e results[]. Sem
// isso, a leitura falha: uma saída vazia, de erro ou com outro formato
// nunca vale como "zero linhas" (R-05).
export function lerEnvelope(texto) {
  let v;
  try { v = JSON.parse(String(texto ?? '').trim()); } catch { return { ok: false, erro: 'SAIDA_SEM_JSON' }; }
  if (!Array.isArray(v)) return { ok: false, erro: v && typeof v === 'object' && 'error' in v ? 'SAIDA_DE_ERRO' : 'SAIDA_FORA_DO_FORMATO' };
  if (v.length !== 1) return { ok: false, erro: v.length === 0 ? 'SAIDA_SEM_ENVELOPE' : 'SAIDA_COM_MAIS_DE_UM_ENVELOPE' };
  if (v[0]?.success !== true) return { ok: false, erro: 'INSTRUCAO_SEM_SUCESSO' };
  if (!Array.isArray(v[0].results)) return { ok: false, erro: 'ENVELOPE_SEM_RESULTS' };
  return { ok: true, linhas: v[0].results };
}
export function lerSaidaWrangler(texto) {
  const e = lerEnvelope(texto);
  if (!e.ok) throw new Error(`saída do Wrangler recusada: ${e.erro}`);
  return e.linhas;
}
export function conferirRetrato(retrato, fk, pasta = PASTA_MIGRATIONS) {
  const itens = [];
  const item = (id, ok, detalhe = {}) => itens.push({ id, ok: !!ok, ...detalhe });
  const esperado = esquemaDe(aplicarEmMemoria(pasta));
  const catalogo = retrato.catalogo ?? [];
  const d = diferencas(esperado, catalogo);
  item('R-01 catálogo do banco = esquema das migrations', semDiferenca(d), { objetos_banco: catalogo.length, objetos_esperados: esperado.length, ...d });
  const arquivos = readdirSync(pasta).filter((x) => x.endsWith('.sql')).sort();
  const nomesD1 = (retrato.d1_migrations ?? []).map((x) => x.name);
  item('R-02 d1_migrations = arquivos da pasta, na ordem de aplicação', JSON.stringify(nomesD1) === JSON.stringify(arquivos), { d1_migrations: nomesD1, arquivos });
  const reg = retrato.registro ?? [];
  const nomesReg = reg.map((x) => x.nome).sort();
  item('R-03 d1_migrations e sis_migracoes_registro com os mesmos nomes', JSON.stringify([...nomesD1].sort()) === JSON.stringify(nomesReg), { sem_registro: nomesD1.filter((n) => !nomesReg.includes(n)), registro_sem_d1: nomesReg.filter((n) => !nomesD1.includes(n)) });
  const divergentes = reg.filter((r) => !existsSync(join(pasta, r.nome)) || r.checksum_sha256 !== checksum(readFileSync(join(pasta, r.nome), 'utf8'))).map((r) => r.nome);
  item('R-04 checksum gravado = checksum do arquivo (I-3)', reg.length > 0 && divergentes.length === 0, { divergentes });
  // fk: as linhas lidas por lerSaidaWrangler, ou { erro } quando a leitura foi recusada.
  if (fk !== undefined) item('R-05 PRAGMA foreign_key_check sem violação', Array.isArray(fk) && fk.length === 0, { violacoes: Array.isArray(fk) ? fk.length : null, ...(Array.isArray(fk) ? {} : { erro: fk?.erro ?? 'FK_SEM_LEITURA' }) });
  return itens;
}

// ---- Linha de comando ----
function resumir(itens) {
  for (const i of itens) console.log(JSON.stringify(i));
  const falhos = itens.filter((i) => !i.ok).map((i) => i.id);
  console.log(JSON.stringify({ resumo: { itens: itens.length, ok: itens.length - falhos.length, falhos } }));
  return falhos.length ? 1 : 0;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [comando, ...args] = process.argv.slice(2);
  if (comando === 'gerar') {
    mkdirSync(PASTA_MIGRATIONS, { recursive: true });
    for (const f of fontes()) { writeFileSync(join(PASTA_MIGRATIONS, f.migration), gerarTexto(f)); console.log(`Gerada migrations/${f.migration} (checksum ${checksumDeclarado(gerarTexto(f))}).`); }
  } else if (comando === 'conferir') {
    process.exitCode = resumir(conferirPasta(args[0] || PASTA_MIGRATIONS));
  } else if (comando === 'consulta') {
    console.log(args[0] === 'fk' ? CONSULTA_FK : CONSULTA_RETRATO);
  } else if (comando === 'catalogo') {
    const [arquivo, arquivoFk, pasta] = args;
    if (!arquivo) { console.error('uso: migracoes.mjs catalogo <retrato.json> [fk.json] [pasta]'); process.exit(2); }
    const lido = lerEnvelope(readFileSync(arquivo, 'utf8'));
    if (!lido.ok) { console.error(`retrato: saída do Wrangler recusada (${lido.erro})`); process.exit(2); }
    const linhas = lido.linhas;
    if (linhas.length !== 1 || typeof linhas[0].retrato !== 'string') { console.error('retrato: esperada uma linha com a coluna "retrato"'); process.exit(2); }
    const envelope = arquivoFk ? lerEnvelope(readFileSync(arquivoFk, 'utf8')) : undefined;
    const fk = envelope === undefined ? undefined : envelope.ok ? envelope.linhas : { erro: envelope.erro };
    process.exitCode = resumir(conferirRetrato(JSON.parse(linhas[0].retrato), fk, pasta || PASTA_MIGRATIONS));
  } else {
    console.error('uso: migracoes.mjs gerar | conferir [pasta] | consulta [fk] | catalogo <retrato.json> [fk.json] [pasta]'); process.exit(2);
  }
}
