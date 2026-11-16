// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): o D1 local com a
// interface síncrona que a ferramenta usa (exec, prepare().get/all/run),
// para rodar os cenários do ddl.mjs sem reescrevê-los. As chamadas vão,
// por uma ponte com Atomics.wait, a uma worker thread que fala com o
// binding DB do Wrangler (ponte.mjs). Adaptações, todas registradas:
//   - parâmetros: o D1 só aceita ?N; cada $nome vira ?N na ordem da
//     primeira ocorrência, com o mesmo critério de parametros() do ddl.mjs;
//   - get(): o first() do D1 devolve null sem linha; aqui vira undefined,
//     como no node:sqlite; run() devolve changes do meta do D1;
//   - exec(): o texto é dividido pelo critério do sqlite3_complete (sql.mjs)
//     e cada instrução vai sozinha, em sequência, parando no primeiro erro,
//     como o exec() do node:sqlite. O exec() do D1 não é usado;
//   - transação explícita (BEGIN … COMMIT no mesmo texto): o D1 recusa
//     BEGIN; o miolo vai num DB.batch(), que é a transação do D1. ROLLBACK
//     sozinho responde como o SQLite sem transação aberta;
//   - emLote(): o lote da unidade de trabalho vai inteiro num DB.batch();
//     SELECT devolve a primeira linha, as demais instruções o número de
//     linhas que alteraram. O meta.changes do D1 local soma as linhas que
//     um gatilho altera (o do relógio de teste, por exemplo), e o changes
//     do node:sqlite não; com contagem = 'changes()', o ensaio lê esse
//     número com SELECT changes() logo depois de cada instrução, no mesmo
//     batch, e guarda o meta.changes ao lado.
import { Worker, MessageChannel, receiveMessageOnPort } from 'node:worker_threads';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { dividirSql, semComentarios } from './sql.mjs';

export const adaptacoes = [];
const anotar = (tipo, detalhe) => adaptacoes.push({ tipo, detalhe });

export function abrirPonte({ ferramentas, configuracao, maxAbertos = 3, limiteMs = 180000 }) {
  const sinal = new SharedArrayBuffer(4); const aviso = new Int32Array(sinal);
  const { port1, port2 } = new MessageChannel();
  const remoto = process.env.ENSAIO_D1_REMOTO === '1';
  const worker = new Worker(new URL('./ponte.mjs', import.meta.url), { workerData: { porta: port2, sinal, ferramentas, configuracao, maxAbertos, remoto }, transferList: [port2] });
  const esperar = () => {
    if (Atomics.wait(aviso, 0, 0, limiteMs) === 'timed-out') throw new Error('ponte D1: sem resposta no prazo');
    Atomics.store(aviso, 0, 0);
    const m = receiveMessageOnPort(port1); if (!m) throw new Error('ponte D1: aviso sem mensagem');
    return m.message;
  };
  esperar();
  const chamar = (msg) => { port1.postMessage(msg); return esperar(); };
  return { chamar, encerrar: () => { chamar({ op: 'fim' }); return worker.terminate(); } };
}

export function ordinal(sql, valores = {}) {
  const nomes = [];
  const texto = sql.replace(/\$([a-z_]+)/g, (_, nome) => { let i = nomes.indexOf(nome); if (i < 0) { nomes.push(nome); i = nomes.length - 1; } return `?${i + 1}`; });
  for (const n of nomes) if (valores[n] === undefined) throw new Error(`sem valor para $${n}`);
  return { sql: texto, params: nomes.map((n) => valores[n]) };
}
const eh = (sql, re) => re.test(semComentarios(sql));

export const config = { contagem: 'meta' }; // 'meta' (meta.changes do D1) ou 'changes()'
export const diferencasDeContagem = [];

export class BancoD1 {
  constructor(ponte, id, persistencia) { this.ponte = ponte; this.id = id; this.valor(ponte.chamar({ op: 'registrar', id, persistencia })); }
  valor(r) { if (!r.ok) { const e = new Error(r.erro); e.causa = r.causa; throw e; } return r.valor; }
  um(sql, v, modo) { const o = ordinal(sql, v || {}); return this.valor(this.ponte.chamar({ op: 'um', id: this.id, sql: o.sql, params: o.params, modo })); }
  lote(instrucoes) { return this.ponte.chamar({ op: 'lote', id: this.id, instrucoes }); }
  prepare(sql) {
    return { get: (v) => this.um(sql, v, 'first') ?? undefined, all: (v) => this.um(sql, v, 'all'),
      run: (v) => { const m = this.um(sql, v, 'run'); return { changes: m.changes, lastInsertRowid: m.last_row_id }; } };
  }
  exec(sql) {
    const partes = dividirSql(sql);
    if (partes.length && eh(partes[0], /^BEGIN( TRANSACTION)?$/i)) {
      if (!eh(partes[partes.length - 1], /^(COMMIT|END)( TRANSACTION)?$/i)) throw new Error('ensaio: BEGIN sem COMMIT no fim do mesmo texto');
      const miolo = partes.slice(1, -1);
      anotar('transacao_explicita_em_batch', `${miolo.length} instruções; a primeira: ${semComentarios(miolo[0]).slice(0, 60)}`);
      this.valor(this.lote(miolo.map((s) => ({ sql: s, params: [] }))));
      return;
    }
    for (const s of partes) {
      if (eh(s, /^ROLLBACK( TRANSACTION)?$/i)) { anotar('rollback_sem_transacao', 'respondido como no SQLite'); throw new Error('cannot rollback - no transaction is active'); }
      this.um(s, {}, 'run');
    }
  }
  emLote(preparadas) {
    const ler = config.contagem === 'changes()';
    const lote = [];
    for (const [sql, v] of preparadas) { lote.push(ordinal(sql, v)); if (ler && !/^\s*SELECT\b/.test(sql)) lote.push({ sql: 'SELECT changes() AS n', params: [] }); }
    const r = this.lote(lote);
    if (!r.ok) return { ok: false, erro: r.erro };
    const mudancas = []; const leituras = []; const metaChanges = []; let k = 0;
    for (const [sql] of preparadas) {
      const x = r.valor[k++];
      if (/^\s*SELECT\b/.test(sql)) { leituras.push(x.results[0]); continue; }
      metaChanges.push(x.meta.changes);
      if (!ler) { mudancas.push(x.meta.changes); continue; }
      const n = r.valor[k++].results[0].n; mudancas.push(n);
      if (n !== x.meta.changes) diferencasDeContagem.push({ instrucao: semComentarios(sql).slice(0, 70), meta_changes: x.meta.changes, changes: n });
    }
    return { ok: true, mudancas, leituras, metaChanges };
  }
  fechar() { this.valor(this.ponte.chamar({ op: 'fechar', id: this.id })); }
}

// Banco novo = cópia da pasta de estado que o `wrangler d1 migrations apply --local` gravou.
export function fabrica(ponte, modelo, raiz) {
  if (process.env.ENSAIO_BANCO_UNICO) return fabricaUnicaCompartilhada(ponte);
  let n = 0;
  return () => { const dir = join(raiz, `banco-${String(++n).padStart(3, '0')}`); cpSync(modelo, dir, { recursive: true }); return new BancoD1(ponte, `b${n}`, join(dir, 'v3')); };
}

// ---- Banco único (prova remota, docs/banco/ensaios/P1_REMOTO.md) ----
// No D1 descartável não há cópia de pasta: um só banco serve de "banco novo" a cada chamada. A primeira
// chamada fotografa o estado (o das migrations, sem dados) e cada chamada seguinte o devolve a essa foto
// num só batch, mexendo só no que mudou: apaga os objetos criados depois da foto e, em cada tabela cujo
// conteúdo difere, tira os gatilhos que barram a exclusão, apaga as linhas, regrava as da foto (com o mesmo
// rowid e o mesmo tipo, por quote()) e recria os gatilhos. Se um objeto da foto sumiu ou mudou (uma
// reconstrução que passou), refaz o esquema inteiro. Depois confere: o estado tem de ser igual à foto.
// O custo de cada reinício (linhas lidas e escritas, pelo meta do D1) fica em custoDoBancoUnico.
// Ativado por ENSAIO_BANCO_UNICO=<pasta de estado> (D1 local) ou =remoto (com ENSAIO_D1_REMOTO=1).
export const custoDoBancoUnico = { reinicios: 0, refeitos_por_inteiro: 0, linhas_lidas: 0, linhas_escritas: 0, instrucoes: 0, bancos_com_marca: 0, marcas: 0 };
// O catálogo pode listar tabelas do provedor que o D1 não permite consultar.
export const FILTRO_CATALOGO = "lower(name) NOT GLOB 'sqlite_*' AND lower(name) NOT GLOB '_cf_*' AND lower(name) <> 'd1_migrations'";
const somar = (r) => { for (const x of r) { custoDoBancoUnico.linhas_lidas += x.meta.rows_read ?? 0; custoDoBancoUnico.linhas_escritas += x.meta.rows_written ?? 0; } };
export function retratoUnico(db) {
  // Em ordem de nome, para comparar; "criacao" guarda a ordem de criação (rowid do sqlite_master), que o
  // reinício por inteiro reproduz: a exportação do D1 sai nessa ordem, com as linhas logo depois de cada tabela.
  const objetos = db.valor(db.lote([{ sql: `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE ${FILTRO_CATALOGO} ORDER BY type, name`, params: [] },
    { sql: `SELECT type || ':' || name AS k FROM sqlite_master WHERE ${FILTRO_CATALOGO} ORDER BY rowid`, params: [] }]));
  somar(objetos);
  const lista = objetos[0].results; const criacao = objetos[1].results.map((x) => x.k);
  const tabelas = lista.filter((o) => o.type === 'table');
  const colunas = db.valor(db.lote(tabelas.map((t) => ({ sql: `SELECT name FROM pragma_table_xinfo('${t.name}') WHERE hidden = 0 ORDER BY cid`, params: [] }))));
  somar(colunas);
  const cols = Object.fromEntries(tabelas.map((t, i) => [t.name, colunas[i].results.map((c) => c.name)]));
  const conteudo = db.valor(db.lote(tabelas.map((t) => ({ sql: `SELECT rowid AS r, ${cols[t.name].map((c) => `quote("${c}")`).join(" || ',' || ")} AS v FROM "${t.name}" ORDER BY rowid`, params: [] }))));
  somar(conteudo);
  return { objetos: lista, criacao, cols, linhas: Object.fromEntries(tabelas.map((t, i) => [t.name, conteudo[i].results.map((x) => `${x.r}|${x.v}`)])) };
}
const chave = (o) => `${o.type}:${o.name}`;
const ordemDeQueda = { trigger: 0, view: 1, index: 2, table: 3 };
// Marcas (sis_execucoes_em_curso) que o cenário anterior deixou: contadas antes de cada reinício.
export function contarMarcas(retrato) { return (retrato.linhas.sis_execucoes_em_curso || []).length; }
export function reiniciar(db, foto) {
  const agora = retratoUnico(db);
  if (!foto.forcarInteiro) { const m = contarMarcas(agora); custoDoBancoUnico.marcas += m; if (m) custoDoBancoUnico.bancos_com_marca++; }
  const daFoto = new Map(foto.objetos.map((o) => [chave(o), o])); const atuais = new Map(agora.objetos.map((o) => [chave(o), o]));
  const sobrando = agora.objetos.filter((o) => !daFoto.has(chave(o)));
  const mudados = foto.objetos.filter((o) => atuais.get(chave(o))?.sql !== o.sql);
  const inteiro = !!foto.forcarInteiro || mudados.length > 0;
  const lote = [{ sql: 'PRAGMA defer_foreign_keys = ON', params: [] }];
  const cair = (o) => lote.push({ sql: `DROP ${o.type.toUpperCase()} IF EXISTS "${o.name}"`, params: [] });
  const regravar = (t) => { for (const l of foto.linhas[t]) { const i = l.indexOf('|'); lote.push({ sql: `INSERT INTO "${t}" (rowid, ${foto.cols[t].map((c) => `"${c}"`).join(', ')}) VALUES (${l.slice(0, i)}, ${l.slice(i + 1)})`, params: [] }); } };
  if (inteiro) {
    // Refaz tudo: cai o que existe (fora o do sistema) e entra o esquema da foto, na ordem de criação, com as linhas.
    for (const o of [...agora.objetos].filter((x) => x.sql && !/^sqlite_autoindex/.test(x.name)).sort((a, b) => ordemDeQueda[a.type] - ordemDeQueda[b.type])) cair(o);
    const naOrdem = foto.criacao ? foto.criacao.map((k) => daFoto.get(k)).filter(Boolean) : foto.objetos;
    const criar = (tipo) => naOrdem.filter((o) => o.type === tipo && o.sql);
    for (const o of criar('table')) lote.push({ sql: o.sql, params: [] });
    for (const t of Object.keys(foto.linhas)) regravar(t);
    for (const tipo of ['index', 'view', 'trigger']) for (const o of criar(tipo)) lote.push({ sql: o.sql, params: [] });
    custoDoBancoUnico.refeitos_por_inteiro++;
  } else {
    for (const o of [...sobrando].filter((x) => x.sql).sort((a, b) => ordemDeQueda[a.type] - ordemDeQueda[b.type])) cair(o);
    const mudou = Object.keys(foto.linhas).filter((t) => JSON.stringify(agora.linhas[t]) !== JSON.stringify(foto.linhas[t]));
    const gatilhos = foto.objetos.filter((o) => o.type === 'trigger' && mudou.includes(o.tbl_name));
    for (const g of gatilhos) cair(g);
    for (const t of mudou) { lote.push({ sql: `DELETE FROM "${t}"`, params: [] }); regravar(t); }
    for (const g of gatilhos) lote.push({ sql: g.sql, params: [] });
  }
  if (lote.length > 1) { const r = db.valor(db.lote(lote)); somar(r); custoDoBancoUnico.instrucoes += lote.length; }
  custoDoBancoUnico.reinicios++;
  const depois = retratoUnico(db);
  if (JSON.stringify(depois.objetos) !== JSON.stringify(foto.objetos) || JSON.stringify(depois.linhas) !== JSON.stringify(foto.linhas)) {
    if (!inteiro) { reiniciar(db, { ...foto, forcarInteiro: true }); return; }
    throw new Error('banco único: o reinício não devolveu o banco à foto');
  }
}
export function fabricaUnica(ponte, persistencia) {
  let foto = null; let atual = null;
  const novo = () => {
    if (atual) atual.vencido = true;
    const db = new BancoD1Unico(ponte, 'unico', persistencia);
    if (!foto) foto = retratoUnico(db); else reiniciar(db, foto);
    atual = db; return db;
  };
  // Fim: conta as marcas do último banco e devolve o banco à foto (o estado das migrations, sem dados).
  novo.encerrar = () => { const db = novo(); db.vencido = true; return { ...custoDoBancoUnico, reinicios: custoDoBancoUnico.reinicios }; };
  return novo;
}
// O mesmo BancoD1, mas um banco antigo usado depois de outro ser pedido é erro (o reinício o apagou).
export class BancoD1Unico extends BancoD1 {
  constructor(ponte, id, persistencia) { super(ponte, id, persistencia); this.vencido = false; }
  um(...a) { if (this.vencido) throw new Error('banco único: banco antigo usado depois do reinício'); return super.um(...a); }
  lote(i) { if (this.vencido) throw new Error('banco único: banco antigo usado depois do reinício'); return super.lote(i); }
  fechar() { this.vencido = true; } // a conexão fica aberta para o próximo "banco novo"
}
// Uma só fábrica por ponte: todas as chamadas a fabrica() no modo banco único partilham a foto.
const fabricasUnicas = new WeakMap();
export function fabricaUnicaCompartilhada(ponte) {
  if (!fabricasUnicas.has(ponte)) fabricasUnicas.set(ponte, fabricaUnica(ponte, process.env.ENSAIO_BANCO_UNICO === 'remoto' ? null : process.env.ENSAIO_BANCO_UNICO));
  return fabricasUnicas.get(ponte);
}
