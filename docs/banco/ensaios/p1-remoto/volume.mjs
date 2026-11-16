// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md, H-P1-07):
// projeção de 10 anos com o DDL real, no SQLite local (o arquivo do D1 tem o
// mesmo formato de página). Mede, pelo dbstat, os bytes de cada linha (tabela
// e índices) das tabelas que mais crescem, num banco da ferramenta com os
// dados fictícios e a sequência de escritas do H-P1-04; multiplica pelos
// volumes de volumes_hipotese.json (HIPÓTESE, a validar) e compara com os
// limites. Se receber as saídas da etapa das medições, estima também o pico
// diário de linhas lidas com as frequências do mesmo arquivo. A calibração
// contra o banco real (tamanho informado pelo D1 do mesmo estado) está na
// etapa das medições. Uso:
//   node --no-warnings volume.mjs <ddl_lib_d1.mjs> [volumes.json] [06-medicoes.jsonl]
import { pathToFileURL, fileURLToPath } from 'node:url';
import { readFileSync, existsSync } from 'node:fs';

const [lib, arqVolumes = fileURLToPath(new URL('./volumes_hipotese.json', import.meta.url)), medicoes] = process.argv.slice(2);
const C = await import(pathToFileURL(lib).href);
const H = JSON.parse(readFileSync(arqVolumes, 'utf8'));
const emitir = (o) => console.log(JSON.stringify(o));
const db = C.novoBanco(C.arquivosSql(C.PROPOSTA)); C.dadosFicticios(db);
for (const uw of [C.concluirPedido(C.uuid(101), 1), C.concluirPedido(C.uuid(102), 1), C.avisarAluno(C.uuid(180), C.uuid(181), C.uuid(182)),
  C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', C.uuid(161)), C.receberColacao(C.PEDIDO_COL_B, 'chave-ficticia-col-b', C.uuid(162))]) C.executar(db, uw);
// Selo de ensaio, para aud_selos ter linhas no mesmo formato da tabela.
for (const e of db.prepare('SELECT seq FROM aud_eventos ORDER BY seq').all()) db.prepare("INSERT INTO aud_selos (evento_seq, hash_anterior, hash_alteracoes, hash, formato, selado_em) VALUES (?, ?, ?, ?, 'aud-selo/0', '2027-03-01T12:00:00.000Z')").run(e.seq, '0'.repeat(64), 'a'.repeat(64), e.seq.toString(16).padStart(64, '0'));
const CELULA = { tabela: 7, indice: 4 }; // cabeçalho de célula e ponteiro, em bytes (aproximação; documentada no relatório)
const btree = db.prepare("SELECT name, sum(payload) AS payload, sum(CASE WHEN pagetype = 'leaf' THEN ncell ELSE 0 END) AS celulas FROM dbstat GROUP BY name").all();
const porNome = Object.fromEntries(btree.map((x) => [x.name, x]));
const linhas = []; let total = 0; let cheio = 0; // cheio: páginas 100% ocupadas (limite inferior)
for (const [t, porAno] of Object.entries(H.linhas_por_ano)) {
  const n = db.prepare(`SELECT count(*) AS n FROM "${t}"`).get().n;
  const indices = db.prepare(`SELECT name FROM pragma_index_list('${t}')`).all().map((x) => x.name);
  if (!n) { linhas.push({ tabela: t, amostra: 0, observacao: 'sem linha de amostra; fica de fora da soma' }); continue; }
  const bt = porNome[t]; const ix = indices.map((i) => porNome[i]).filter(Boolean);
  const util = (bt.payload + CELULA.tabela * bt.celulas + ix.reduce((s, i) => s + i.payload + CELULA.indice * i.celulas, 0)) / n;
  const bytes = util / H.fator_de_ocupacao_das_paginas;
  const em10 = porAno * H.anos * bytes; total += em10; cheio += porAno * H.anos * util;
  linhas.push({ tabela: t, amostra: n, indices: indices.length, bytes_uteis_por_linha: Math.round(util), bytes_por_linha: Math.round(bytes), linhas_por_ano: porAno, mb_em_10_anos: +(em10 / 1e6).toFixed(1) });
}
for (const l of linhas) emitir({ passo: 'volume-por-tabela', ...l });
const mb = (b) => +(b / 1e6).toFixed(1);
emitir({ passo: 'volume-10-anos', aviso: H.aviso, fonte: H.fonte ?? null, tabelas_fora_da_soma: Object.keys(H.linhas_por_ano).length - linhas.filter((l) => l.amostra).length, fator_de_ocupacao: H.fator_de_ocupacao_das_paginas, esperado_mb: mb(total), esperado_com_paginas_cheias_mb: mb(cheio), dez_vezes_mb: mb(total * 10), metade_do_free: H.limites.free_bytes / 2 / 1e6, metade_do_paid: H.limites.paid_bytes / 2 / 1e6,
  esperado_abaixo_de_metade_do_free: total < H.limites.free_bytes / 2, dez_vezes_abaixo_de_metade_do_free: total * 10 < H.limites.free_bytes / 2, dez_vezes_abaixo_de_metade_do_paid: total * 10 < H.limites.paid_bytes / 2 });
if (medicoes && existsSync(medicoes)) {
  const m = readFileSync(medicoes, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const lidas = Object.fromEntries(m.filter((x) => x.passo === 'consulta-frequente').map((x) => [x.nome, x.rows_read]));
  const tipico = m.find((x) => x.passo === 'latencia-batch-tipico')?.linhas_por_batch?.lidas?.max ?? null;
  const partes = Object.entries(H.por_dia_no_pico.consultas).map(([nome, f]) => ({ nome, por_dia: f, rows_read: lidas[nome] ?? null, linhas: (lidas[nome] ?? 0) * f }));
  const dia = partes.reduce((s, p) => s + p.linhas, 0) + (tipico ?? 0) * H.por_dia_no_pico.batch_tipico;
  emitir({ passo: 'pico-de-linhas-lidas', aviso: H.aviso, partes, batch_tipico: { por_dia: H.por_dia_no_pico.batch_tipico, rows_read_maximo: tipico }, linhas_lidas_por_dia: dia,
    metade_do_limite_free: H.limites.free_linhas_lidas_por_dia / 2, abaixo_de_metade: dia < H.limites.free_linhas_lidas_por_dia / 2, consultas_sem_medicao: partes.filter((p) => p.rows_read === null).map((p) => p.nome) });
}
