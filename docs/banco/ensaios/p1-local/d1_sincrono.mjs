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
  const worker = new Worker(new URL('./ponte.mjs', import.meta.url), { workerData: { porta: port2, sinal, ferramentas, configuracao, maxAbertos }, transferList: [port2] });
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
  let n = 0;
  return () => { const dir = join(raiz, `banco-${String(++n).padStart(3, '0')}`); cpSync(modelo, dir, { recursive: true }); return new BancoD1(ponte, `b${n}`, join(dir, 'v3')); };
}
