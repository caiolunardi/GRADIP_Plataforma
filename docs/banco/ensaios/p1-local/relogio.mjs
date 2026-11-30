// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md), portão G-D1-01:
// o relógio do banco medido de dentro de um Worker. O relogio_worker.js
// roda no Miniflare que o próprio Wrangler instala, com o binding DB sobre
// a cópia de um banco D1 local (o da rota das migrations), carregado com
// dados fictícios. Mede: formato e resolução de strftime('%Y-%m-%dT%H:%M:%fZ',
// 'now'); valor dentro de uma instrução; mudança entre instruções do mesmo
// batch; avanço entre batches; diferença para a hora do Worker. E roda o
// C13g (a unidade de trabalho do ddl.mjs com o relógio real) dentro do
// Worker. As mesmas sondas rodam no node:sqlite, para comparar. Uso:
//   node --no-warnings relogio.mjs <ddl_lib_d1.mjs> <estado modelo> <dados_ensaio.sql> <pasta de trabalho vazia> <ferramentas>
import { createRequire } from 'node:module';
import { cpSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { dividirSql } from './sql.mjs';
import { ordinal } from './d1_sincrono.mjs';

const [lib, modelo, dados, trabalho, ferramentas] = process.argv.slice(2);
if (existsSync(trabalho) && readdirSync(trabalho).length) throw new Error(`pasta de trabalho não vazia: ${trabalho}`);
mkdirSync(trabalho, { recursive: true });
const C = await import(pathToFileURL(lib).href);
const emitir = (o) => console.log(JSON.stringify(o));
const ms = (iso) => Date.parse(iso);
const FORMATO = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/;

const require = createRequire(join(ferramentas, 'package.json'));
// Prova remota (docs/banco/ensaios/P1_REMOTO.md): com ENSAIO_RELOGIO_PROXY=<wrangler.jsonc>, o mesmo
// relogio_worker.js roda dentro deste processo Node, com o binding DB do getPlatformProxy (o D1 descartável
// com ENSAIO_D1_REMOTO=1; um D1 local no teste do roteiro). A "hora do Worker" passa a ser a hora deste
// processo, e ENSAIO_RELOGIO_LINHAS reduz o INSERT … SELECT das sondas (linhas escritas contam na cota).
const PROXY = process.env.ENSAIO_RELOGIO_PROXY; const LINHAS = process.env.ENSAIO_RELOGIO_LINHAS ? Number(process.env.ENSAIO_RELOGIO_LINHAS) : undefined;
let mf = null; let proxy = null; let pedir;
if (PROXY) {
  const wrangler = await import(pathToFileURL(require.resolve('wrangler')).href);
  proxy = await wrangler.getPlatformProxy(process.env.ENSAIO_D1_REMOTO === '1' ? { configPath: PROXY, remoteBindings: true } : { configPath: PROXY, persist: { path: process.env.ENSAIO_BANCO_UNICO } });
  const worker = (await import('./relogio_worker.js')).default;
  pedir = async (corpo) => (await worker.fetch(new Request('http://ensaio.invalid/', { method: 'POST', body: JSON.stringify({ ...corpo, linhas: LINHAS }) }), { DB: proxy.env.DB })).json();
} else {
  cpSync(modelo, join(trabalho, 'estado'), { recursive: true });
  const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, scriptPath: fileURLToPath(new URL('./relogio_worker.js', import.meta.url)), compatibilityDate: '2026-11-13',
    resourcePersistencePath: join(trabalho, 'estado', 'v3'), d1Databases: { DB: '00000000-0000-4000-8000-0000000000d1' } }));
  pedir = async (corpo) => (await mf.dispatchFetch('http://ensaio.invalid/', { method: 'POST', body: JSON.stringify(corpo), headers: { 'content-type': 'application/json' } })).json();
}
if (PROXY) emitir({ id: 'relogio-executor', executor: 'processo Node local com o binding do getPlatformProxy (não é um Worker na Cloudflare)', remoto: process.env.ENSAIO_D1_REMOTO === '1', linhas_do_insert_select: LINHAS ?? 200000 });
try {
  // Carga: dados fictícios sem o relógio de teste; atribuição e sessão vigentes ao redor de agora (como o C13g).
  const carga = await pedir({ op: 'lote', instrucoes: dividirSql(readFileSync(dados, 'utf8')).map((sql) => ({ sql, params: [] })) });
  const iso = (t) => new Date(t).toISOString(); const t0 = Date.now();
  const vigencia = await pedir({ op: 'lote', instrucoes: [
    { sql: 'UPDATE ace_atribuicoes SET inicio_em = ?1 WHERE id = ?2', params: [iso(t0 - 3600e3), C.ATRIB_TRT] },
    { sql: 'UPDATE ace_sessoes SET criada_em = ?1, expira_em = ?2 WHERE id = ?3', params: [iso(t0 - 3600e3), iso(t0 + 3600e3), C.S_EQUIPE] }] });
  if (!carga.ok || !vigencia.ok) throw new Error(`carga: ${carga.erro || vigencia.erro}`);

  // Sondas no D1, de dentro do Worker.
  const s = await pedir({ op: 'sondas' });
  const eb = s.entre_batches;
  const passos = eb.slice(1).map((x, i) => ms(x.banco) - ms(eb[i].banco));
  const d1 = {
    formato_com_milissegundos: FORMATO.test(s.formato), exemplo: s.formato,
    mesma_linha_tres_chamadas_iguais: s.tres_chamadas_numa_linha.a === s.tres_chamadas_numa_linha.b && s.tres_chamadas_numa_linha.b === s.tres_chamadas_numa_linha.c,
    agregacao_de_um_passo: s.agregacao_um_passo, insert_select_de_um_passo: s.insert_select_um_passo, instrucao_que_devolve_muitas_linhas: s.muitas_linhas,
    no_mesmo_batch: { ...s.no_mesmo_batch, diferenca_ms: ms(s.no_mesmo_batch.terceira) - ms(s.no_mesmo_batch.primeira) },
    entre_batches: { batches: eb.length, nunca_recua: passos.every((d) => d >= 0), menor_passo_positivo_ms: Math.min(...passos.filter((d) => d > 0)), maior_passo_ms: Math.max(...passos),
      banco_entre_as_horas_do_worker: eb.every((x) => x.worker_antes <= ms(x.banco) && ms(x.banco) <= x.worker_depois),
      maior_diferenca_banco_menos_worker_antes_ms: Math.max(...eb.map((x) => ms(x.banco) - x.worker_antes)), menor_diferenca_ms: Math.min(...eb.map((x) => ms(x.banco) - x.worker_antes)) },
    hora_do_worker_sem_es_avancou_ms: s.worker_sem_es.depois - s.worker_sem_es.antes,
  };
  emitir({ id: 'G-D1-01-relogio-d1-no-worker', ...d1 });

  // As mesmas sondas no node:sqlite (o motor da ferramenta).
  const R = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"; const SEQ = (n) => `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${n})`;
  const m = new DatabaseSync(':memory:');
  const linhas = m.prepare(`${SEQ(3000)} SELECT i, ${R} AS x, (${SEQ(300)} SELECT sum(i) FROM n) AS carga FROM n`).all();
  m.exec('CREATE TABLE ens_relogio (i INTEGER NOT NULL, x TEXT NOT NULL)'); m.exec(`INSERT INTO ens_relogio (i, x) ${SEQ(200000)} SELECT i, ${R} FROM n`);
  m.exec('BEGIN'); const p1 = m.prepare(`SELECT ${R} AS v`).get().v; m.prepare(`${SEQ(300000)} SELECT count(*) AS n FROM n`).get(); const p3 = m.prepare(`SELECT ${R} AS v`).get().v; m.exec('COMMIT');
  emitir({ id: 'G-D1-01-relogio-node-sqlite', sqlite: m.prepare('SELECT sqlite_version() AS v').get().v,
    agregacao_de_um_passo: { ...m.prepare(`${SEQ(300000)} SELECT count(DISTINCT x) AS distintos, count(*) AS linhas FROM (SELECT ${R} AS x FROM n)`).get() },
    insert_select_de_um_passo: { ...m.prepare('SELECT count(DISTINCT x) AS distintos, count(*) AS linhas FROM ens_relogio').get() },
    instrucao_que_devolve_muitas_linhas: { linhas: linhas.length, distintos: new Set(linhas.map((l) => l.x)).size, primeiro: linhas[0].x, ultimo: linhas.at(-1).x },
    na_mesma_transacao: { primeira: p1, terceira: p3, diferenca_ms: ms(p3) - ms(p1) } });

  // C13g dentro do Worker: a unidade de trabalho do ddl.mjs, sem o relógio de teste.
  const uw = C.concluirPedido(C.uuid(211), 1);
  // As sondas delimitam a unidade de trabalho no relógio do próprio D1.
  // A janela do executor continua registrada para comparar os relógios.
  const sondaHora = { sql: `SELECT ${C.RELOGIO_DO_BANCO} AS instante`, params: [] };
  const instrucoes = uw.instrucoes.map(([sql, p]) => ordinal(sql, C.parametros(sql, p || {})));
  const x = await pedir({ op: 'lote', instrucoes: [sondaHora, ...instrucoes, sondaHora] });
  const bancoAntes = x.ok ? x.resultados[0].results[0].instante : null;
  const bancoDepois = x.ok ? x.resultados.at(-1).results[0].instante : null;
  const classificacao = x.ok ? x.resultados[3].results[0] : null;
  const decisao = C.decidir(x.ok ? { ok: true, leituras: [classificacao] } : { ok: false, erro: x.erro }, uw);
  const datas = (await pedir({ op: 'lote', instrucoes: [{ sql: `SELECT s.estado_alterado_em, s.encerrado_em, (SELECT group_concat(ocorrido_em) FROM sol_eventos WHERE solicitacao_id = s.id) AS linha_do_tempo,
      (SELECT group_concat(ocorrido_em) FROM aud_eventos WHERE entidade_id = s.id AND resultado = 'SUCESSO') AS sucessos, (SELECT count(*) FROM sis_execucoes_em_curso) AS marcas FROM sol_solicitacoes AS s WHERE s.id = ?1`, params: [C.PEDIDO_TRT] }] })).resultados[0].results[0];
  const i = decisao.instante;
  const intervaloD1 = [bancoAntes, i, bancoDepois].every((t) => FORMATO.test(t || '')) && bancoAntes <= i && i <= bancoDepois;
  emitir({ id: 'G-D1-01-C13g-no-worker', resposta: decisao.resposta, instante: i, formato_com_milissegundos: FORMATO.test(i || ''), mudancas: x.ok ? x.resultados.slice(1, -1).map((r) => r.changes) : null,
    banco_antes: bancoAntes, banco_depois: bancoDepois, instante_entre_as_horas_do_banco: intervaloD1,
    worker_antes: new Date(x.worker_antes).toISOString(), worker_depois: new Date(x.worker_depois).toISOString(),
    instante_entre_as_horas_do_worker: x.worker_antes <= ms(i) && ms(i) <= x.worker_depois,
    datas_gravadas_iguais_ao_instante: datas.estado_alterado_em === i && datas.encerrado_em === i && datas.linha_do_tempo === i && datas.sucessos === i, marcas_sobrando: datas.marcas,
    ok: decisao.resposta === 'SUCESSO' && intervaloD1 && datas.estado_alterado_em === i && datas.encerrado_em === i && datas.linha_do_tempo === i && datas.sucessos === i && datas.marcas === 0 });
} finally { if (mf) await mf.dispose(); if (proxy) await proxy.dispose(); }
