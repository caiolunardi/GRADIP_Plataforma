// GRA-2-A1 (correção candidata, PR separado; sem deploy): a conferência da
// reconciliação devolve uma diferença por item da página (até 100 por dia).
// No produto original (5c8376c) INT.TAREFA.CONCLUIR recusava qualquer retorno
// com mais de 4000 caracteres: a partir de 41 diferenças a página nunca
// concluía e a reconciliação repetia o mesmo trecho todo dia, sem registrar
// nenhuma divergência. Aqui:
//   - 41 e 100 diferenças viram 41 e 100 int_divergencias, sem duplicar;
//   - a tarefa conclui, resultado_json guarda só o resumo (<= 4000) e a página
//     seguinte avança;
//   - a repetição é idempotente (REPETICAO, RESERVA_DIVERGENTE, ciclo novo);
//   - a exceção depende do tipo real da tarefa no D1, da reserva do cliente e
//     da página gravada: forma, tamanho, item fora da página, conferidos
//     divergente, falha com retorno grande e outro tipo são recusados;
//   - os demais tipos continuam com 4000; o CHECK da coluna não muda;
//   - a gravação é atômica: uma falha no meio do batch não deixa nada.
// Tudo com o D1 local do Wrangler, adaptador e Drive fictícios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import { cenarioP3, adaptador, ligarAdaptador } from './apoio/p3.mjs';
import { AGORA, INICIO, P, uuid, um, sql, enviar, falha } from './apoio/cenario.mjs';
import { carregarAdaptador, servicosGoogle } from './apoio/google_apps.mjs';
import { reconciliar } from '../../worker/banco/rotinas.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const comP3 = (fn) => async () => { const c = await cenarioP3(); try { await ligarAdaptador(c.db); await fn(c); } finally { await c.fechar(); } };
const dia = (n) => new Date(Date.parse(AGORA) + n * 86400000).toISOString();
const RAIZ_ID = uuid(9000);
const doc = (i) => uuid(9100 + i);
const SHA = 'b'.repeat(64);
const CONFERENCIA = 'DRIVE.CONFERENCIA.EXECUTAR';

// Raiz e `total` documentos NO_DRIVE com a mesma data: a página 1 são doc(1..100), pela ordem (quando, tabela, id).
async function acervo(c, total = 105) {
  const ins = [c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ', 'Raiz fictícia', 'pasta-raiz-ficticia', 'NO_DRIVE', ?2)").bind(RAIZ_ID, INICIO)];
  for (let i = 1; i <= total; i++) {
    ins.push(c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, pasta_id, recebido_em, transferido_em) VALUES (?1, 'CERTIDAO', ?2, 'ENVIO_EQUIPE', 'certidao-ficticia.pdf', 'PDF', 10, ?3, 'NO_DRIVE', ?4, ?5, ?6, ?6)").bind(doc(i), P.ALUNO, SHA, `arquivo-ficticio-${i}`, RAIZ_ID, INICIO));
  }
  await c.db.batch(ins);
}
const conferencias = async (c) => (await sql(c.db, `SELECT id, estado, tentativas, payload_json, resultado_json FROM int_tarefas WHERE tipo_codigo = '${CONFERENCIA}' ORDER BY criada_em, id`)).map((t) => ({ ...t, p: JSON.parse(t.payload_json), r: t.resultado_json === null ? null : JSON.parse(t.resultado_json) }));
const reservar = async (c, exec) => (await adaptador(c, 'reservar', { execucao_id: exec })).corpo.tarefas;
const concluir = (c, exec, t, retorno, resultado = 'SUCESSO', erro = null) => adaptador(c, 'concluir', { execucao_id: exec, tarefa_id: t.id, reserva_id: t.reserva_id, resultado, retorno, erro });
const diferenca = (codigo, i) => ({ codigo, tabela: 'doc_documentos', id: doc(i) });
const divergencias = async (c) => sql(c.db, "SELECT codigo, entidade_tabela, entidade_id FROM int_divergencias WHERE descricao LIKE 'Conferência do Drive:%' ORDER BY entidade_id, codigo");
const efeitos = async (db) => JSON.stringify({
  tarefas: await sql(db, 'SELECT id, estado, tentativas, versao, reserva_id, resultado_json FROM int_tarefas ORDER BY id'),
  tentativas: await sql(db, 'SELECT tarefa_id, numero, resultado FROM int_tentativas ORDER BY id'),
  docs: await sql(db, 'SELECT id, estado, versao FROM doc_documentos ORDER BY id'),
  div: await sql(db, 'SELECT codigo, entidade_id, estado FROM int_divergencias ORDER BY codigo, entidade_id'),
  msgs: await sql(db, 'SELECT id, estado, versao FROM int_mensagens ORDER BY id'),
  alts: (await um(db, 'SELECT count(*) AS n FROM aud_alteracoes')).n,
});
const semDuplicata = async (c) => (await um(c.db, "SELECT count(*) - count(DISTINCT codigo || '/' || entidade_tabela || '/' || entidade_id) AS n FROM int_divergencias WHERE estado = 'ABERTA'")).n;

test('GRA-2-A1: 41 diferenças pelo adaptador real (Nucleo.ciclo): a página conclui, as 41 viram divergências sem duplicar, resultado_json fica no limite, a repetição é idempotente e a página seguinte avança', comP3(async (c) => {
  await acervo(c);
  const { N, g: fachada } = carregarAdaptador(servicosGoogle());
  // Drive fictício: doc 1..20 ausentes, 21..30 na lixeira, 31..41 fora do lugar; os demais no lugar.
  const drive = new Map();
  for (let i = 1; i <= 105; i++) {
    if (i <= 20) continue;
    drive.set(`arquivo-ficticio-${i}`, { pai: i > 30 && i <= 41 ? 'outra-pasta-ficticia' : 'pasta-raiz-ficticia', lixeira: i > 20 && i <= 30 });
  }
  const g = { ...fachada, drive: { estado: (id) => drive.get(id) ?? null } };
  const enviados = [];
  let n = 9800;
  const chamar = (rota, corpo) => { enviados.push({ rota, corpo: JSON.parse(JSON.stringify(corpo)) }); return adaptador(c, rota, corpo).then((r) => r.corpo); };
  await c.mover(dia(0));
  assert.equal((await reconciliar(c.servico))[0].resposta, 'SUCESSO');
  const resumo = JSON.parse(JSON.stringify(await N.ciclo(g, chamar, () => uuid(++n))));
  assert.deepEqual(resumo, [{ tipo: CONFERENCIA, resultado: 'SUCESSO', resposta: 'SUCESSO', motivo: null }], 'no produto original: RECUSADO / CAMPO_INVALIDO');
  const pedido = enviados.find((e) => e.rota === 'concluir').corpo;
  const tamanho = JSON.stringify(pedido.retorno).length;
  assert.equal(pedido.retorno.diferencas.length, 41);
  assert.ok(tamanho > 4000, `o retorno de 41 diferenças passa de 4000 (${tamanho})`);

  const [t1] = await conferencias(c);
  assert.deepEqual([t1.estado, t1.tentativas], ['CONCLUIDA', 1]);
  assert.deepEqual(t1.r, { conferidos: 100, diferencas_total: 41, diferencas_em: 'int_divergencias', resumido: 1 });
  assert.ok(t1.resultado_json.length <= 4000);
  const esperadas = Array.from({ length: 41 }, (_, k) => ({ codigo: k < 20 ? 'ARQUIVO_AUSENTE' : k < 30 ? 'ARQUIVO_NA_LIXEIRA' : 'ARQUIVO_FORA_DO_LUGAR', entidade_tabela: 'doc_documentos', entidade_id: doc(k + 1) }));
  assert.deepEqual(await divergencias(c), esperadas, 'as 41, integralmente');
  assert.equal(await semDuplicata(c), 0);
  // Reação do módulo doc no mesmo batch: ausentes e na lixeira ficam INDISPONIVEL.
  assert.deepEqual((await sql(c.db, "SELECT estado, count(*) AS n FROM doc_documentos WHERE id <> ?1 GROUP BY estado ORDER BY estado", RAIZ_ID)), [{ estado: 'INDISPONIVEL', n: 30 }, { estado: 'NO_DRIVE', n: 75 }]);

  // Repetição: a mesma execução é REPETICAO; outra execução, RESERVA_DIVERGENTE; nada muda.
  const antes = await efeitos(c.db);
  const repetida = await adaptador(c, 'concluir', pedido);
  assert.deepEqual([repetida.status, repetida.corpo.resposta, repetida.corpo.resultado.estado], [200, 'REPETICAO', 'CONCLUIDA']);
  const outra = await adaptador(c, 'concluir', { ...pedido, execucao_id: uuid(9899) });
  assert.deepEqual([outra.status, outra.corpo.motivo], [409, 'RESERVA_DIVERGENTE']);
  await reconciliar(c.servico); // a rotina de novo no mesmo dia
  assert.equal(await efeitos(c.db), antes, 'repetir não cria divergência, tarefa ou efeito');

  // Dia seguinte: a página avança (não repete), a partir do último item da página concluída.
  await c.mover(dia(1));
  await reconciliar(c.servico);
  const t2 = (await conferencias(c))[1];
  assert.deepEqual([t2.p.cobertura.repetida, t2.p.cobertura.inicio_do_ciclo, t2.p.cobertura.desde.id, t2.p.cobertura.fim], [0, 0, doc(100), 1]);
  assert.deepEqual(t2.p.itens.map((x) => x.id), [101, 102, 103, 104, 105].map(doc));
  registrar({ suite: 'gra-2-a1', caso: '41 diferenças (adaptador real)', esperado: 'CONCLUIDA, 41 divergências, resumo <= 4000, página seguinte avança', obtido: `${t1.estado}, ${esperadas.length} divergências, resumo ${t1.resultado_json.length} car., retorno ${tamanho} car., página 2 desde ${t2.p.cobertura.desde.id === doc(100) ? 'doc 100' : '?'}` });
}));

test('GRA-2-A1: 100 diferenças (o maior código, página cheia) persistidas integralmente; o ciclo seguinte reconfere a mesma página sem duplicar as divergências abertas', comP3(async (c) => {
  await acervo(c);
  const todas = Array.from({ length: 100 }, (_, k) => diferenca('ARQUIVO_FORA_DO_LUGAR', k + 1));
  await c.mover(dia(0));
  await reconciliar(c.servico);
  const [t] = await reservar(c, uuid(9900));
  const retorno = { diferencas: todas, conferidos: 100 };
  const tamanho = JSON.stringify(retorno).length;
  const r = await concluir(c, uuid(9901), t, retorno);
  assert.deepEqual([r.status, r.corpo.resposta, r.corpo.resultado.estado], [200, 'SUCESSO', 'CONCLUIDA'], JSON.stringify(r.corpo));
  const [t1] = await conferencias(c);
  assert.deepEqual(t1.r, { conferidos: 100, diferencas_total: 100, diferencas_em: 'int_divergencias', resumido: 1 });
  const div = await divergencias(c);
  assert.deepEqual(div.map((d) => d.entidade_id), todas.map((d) => d.id), 'as 100, integralmente, sem truncar');
  assert.ok(div.every((d) => d.codigo === 'ARQUIVO_FORA_DO_LUGAR'));
  assert.equal(await semDuplicata(c), 0);
  // FORA_DO_LUGAR não torna o documento INDISPONIVEL.
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM doc_documentos WHERE estado = 'INDISPONIVEL'")).n, 0);

  // Dia 1: a página 2 (doc 101..105) fecha o ciclo sem diferenças.
  await c.mover(dia(1));
  await reconciliar(c.servico);
  const [t2] = await reservar(c, uuid(9902));
  assert.equal(JSON.parse((await um(c.db, 'SELECT payload_json FROM int_tarefas WHERE id = ?1', t2.id)).payload_json).cobertura.desde.id, doc(100));
  assert.equal((await concluir(c, uuid(9903), t2, { diferencas: [], conferidos: 5 })).corpo.resposta, 'SUCESSO');
  // Dia 2: ciclo 2 recomeça em doc 1; as mesmas 100 diferenças continuam abertas: nenhuma duplicada.
  await c.mover(dia(2));
  await reconciliar(c.servico);
  const [t3] = await reservar(c, uuid(9904));
  const p3 = JSON.parse((await um(c.db, 'SELECT payload_json FROM int_tarefas WHERE id = ?1', t3.id)).payload_json);
  assert.deepEqual([p3.cobertura.ciclo, p3.cobertura.inicio_do_ciclo, p3.itens[0].id], [2, 1, doc(1)]);
  assert.equal((await concluir(c, uuid(9905), t3, retorno)).corpo.resposta, 'SUCESSO');
  assert.equal((await divergencias(c)).length, 100);
  assert.equal(await semDuplicata(c), 0);
  assert.deepEqual((await conferencias(c)).map((x) => x.estado), ['CONCLUIDA', 'CONCLUIDA', 'CONCLUIDA']);
  registrar({ suite: 'gra-2-a1', caso: '100 diferenças', esperado: '100 divergências, sem duplicar no ciclo seguinte', obtido: `retorno ${tamanho} car., ${div.length} divergências, ciclo 2 sem duplicata` });
}));

test('GRA-2-A1: na fronteira, a maior página que cabe em 4000 e o retorno inteiro continua em resultado_json (comportamento original); diferença repetida num retorno pequeno vira uma divergência só', comP3(async (c) => {
  await acervo(c);
  await c.mover(dia(0));
  await reconciliar(c.servico);
  const [t] = await reservar(c, uuid(9910));
  // Maior página de diferenças com o código mais longo que ainda cabe em 4000 (37 com estes UUIDs).
  const de = (k) => ({ diferencas: Array.from({ length: k }, (_, j) => diferenca('ARQUIVO_FORA_DO_LUGAR', j + 1)), conferidos: 100 });
  let k = 1;
  while (JSON.stringify(de(k + 1)).length <= 4000) k++;
  const quarenta = de(k);
  assert.ok(JSON.stringify(quarenta).length <= 4000 && JSON.stringify(de(k + 1)).length > 4000, `fronteira em ${k}`);
  assert.equal((await concluir(c, uuid(9911), t, quarenta)).corpo.resposta, 'SUCESSO');
  assert.deepEqual((await conferencias(c))[0].r, quarenta, 'até 4000: o retorno inteiro, como antes');
  assert.equal((await divergencias(c)).length, k);
  registrar({ suite: 'gra-2-a1', caso: 'fronteira', esperado: 'até 4000 o retorno inteiro em resultado_json', obtido: `${k} diferenças = ${JSON.stringify(quarenta).length} car., gravado inteiro` });

  // Retorno pequeno com o mesmo item duas vezes (o INSERT não enxerga o que ele mesmo grava): uma divergência.
  await c.mover(dia(1));
  await reconciliar(c.servico);
  const [t2] = await reservar(c, uuid(9912));
  const dup = { diferencas: [diferenca('ARQUIVO_AUSENTE', 101), diferenca('ARQUIVO_AUSENTE', 101)], conferidos: 5 };
  assert.equal((await concluir(c, uuid(9913), t2, dup)).corpo.resposta, 'SUCESSO');
  assert.deepEqual((await sql(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo = 'ARQUIVO_AUSENTE' AND entidade_id = ?1", doc(101)))[0].n, 1);
  assert.equal(await semDuplicata(c), 0);
}));

test('GRA-2-A1: recusas da exceção: forma, tamanho, item fora da página, conferidos divergente e falha com retorno grande não gravam nada; a reserva continua válida e a conclusão correta passa depois', comP3(async (c) => {
  await acervo(c);
  await c.mover(dia(0));
  await reconciliar(c.servico);
  const [t] = await reservar(c, uuid(9920));
  const base = Array.from({ length: 60 }, (_, k) => diferenca('ARQUIVO_FORA_DO_LUGAR', k + 1));
  const ok = { diferencas: base, conferidos: 100 };
  assert.ok(JSON.stringify(ok).length > 4000);
  const antes = await efeitos(c.db);
  let n = 9930;
  const longo = (k) => `id-ficticio-${String(k).padStart(4, '0')}-`.padEnd(64, 'x');
  const casos = [
    // Antes do batch (forma), 422 CAMPO_INVALIDO.
    ['acima de 20000 caracteres', { diferencas: Array.from({ length: 200 }, (_, k) => ({ codigo: 'ARQUIVO_FORA_DO_LUGAR', tabela: 'doc_documentos', id: longo(k) })), conferidos: 300 }, 422, 'CAMPO_INVALIDO'],
    ['chave a mais', { ...ok, extra: 1 }, 422, 'CAMPO_INVALIDO'],
    ['código fora da lista', { diferencas: [...base.slice(1), { codigo: 'ARQUIVO_INVENTADO', tabela: 'doc_documentos', id: doc(1) }], conferidos: 100 }, 422, 'CAMPO_INVALIDO'],
    ['código de pasta em documento', { diferencas: [...base.slice(1), { codigo: 'PASTA_AUSENTE', tabela: 'doc_documentos', id: doc(1) }], conferidos: 100 }, 422, 'CAMPO_INVALIDO'],
    ['campo a mais na diferença', { diferencas: [...base.slice(1), { ...base[0], nome: 'x' }], conferidos: 100 }, 422, 'CAMPO_INVALIDO'],
    ['item repetido', { diferencas: [...base, base[0]], conferidos: 100 }, 422, 'CAMPO_INVALIDO'],
    ['mais diferenças que conferidos', { diferencas: base, conferidos: 59 }, 422, 'CAMPO_INVALIDO'],
    ['outra forma acima de 4000', { texto: 'x'.repeat(4001) }, 422, 'CAMPO_INVALIDO'],
    // No batch, contra a tarefa gravada: 409 RETORNO_ACIMA_DO_LIMITE.
    ['item fora da página gravada', { diferencas: [...base.slice(1), diferenca('ARQUIVO_FORA_DO_LUGAR', 103)], conferidos: 100 }, 409, 'RETORNO_ACIMA_DO_LIMITE'],
    ['item de outra tabela', { diferencas: [...base.slice(1), { codigo: 'PASTA_AUSENTE', tabela: 'doc_pastas', id: doc(1) }], conferidos: 100 }, 409, 'RETORNO_ACIMA_DO_LIMITE'],
    ['conferidos diferente da página', { diferencas: base, conferidos: 99 }, 409, 'RETORNO_ACIMA_DO_LIMITE'],
  ];
  for (const [nome, retorno, status, motivo] of casos) {
    const r = await concluir(c, uuid(++n), t, retorno);
    assert.deepEqual([r.status, r.corpo.motivo], [status, motivo], `${nome}: ${JSON.stringify(r.corpo)}`);
    registrar({ suite: 'gra-2-a1', caso: `recusa: ${nome}`, esperado: `${status} ${motivo}`, obtido: `${r.status} ${r.corpo.motivo}` });
  }
  const falhou = await concluir(c, uuid(++n), t, ok, 'FALHA_REPROCESSAVEL', { codigo: 'DRIVE_INDISPONIVEL' });
  assert.deepEqual([falhou.status, falhou.corpo.motivo], [409, 'RETORNO_ACIMA_DO_LIMITE'], 'retorno grande só no sucesso da conferência');
  const pre = await um(c.db, "SELECT motivo_codigo, json_extract(detalhe_json, '$.campo') AS campo FROM aud_eventos WHERE execucao_id = ?1", uuid(9931));
  assert.deepEqual(pre, { motivo_codigo: 'CAMPO_INVALIDO', campo: 'retorno' }, 'a recusa antes do batch fica auditada');
  assert.equal(await efeitos(c.db), antes, 'nenhuma recusa grava divergência, estado ou tentativa');
  // Reserva de outro cliente/forjada: a precondição da reserva vem antes.
  const forjada = await adaptador(c, 'concluir', { execucao_id: uuid(++n), tarefa_id: t.id, reserva_id: uuid(9999), resultado: 'SUCESSO', retorno: ok });
  assert.deepEqual([forjada.status, forjada.corpo.motivo], [409, 'RESERVA_DIVERGENTE']);
  // A conclusão correta, depois de todas as recusas.
  const certo = await concluir(c, uuid(++n), t, ok);
  assert.equal(certo.corpo.resposta, 'SUCESSO');
  assert.equal((await divergencias(c)).length, 60);
}));

test('GRA-2-A1: os demais tipos conservam o limite de 4000; a forma da conferência num e-mail é recusada pelo tipo gravado no D1; o CHECK de resultado_json continua 4000', comP3(async (c) => {
  await acervo(c, 3);
  assert.equal((await enviar(c, c.quem.aluno, uuid(9950))).resposta, 'SUCESSO'); // recibo: GMAIL.MENSAGEM.ENVIAR (sem campo exigido no retorno)
  const [g] = await reservar(c, uuid(9951));
  assert.equal(g.tipo_codigo, 'GMAIL.MENSAGEM.ENVIAR');
  // Forma válida de conferência acima de 4000 (45 ids fictícios de 64 caracteres), mandada para a tarefa de e-mail.
  const forma = { diferencas: Array.from({ length: 45 }, (_, k) => ({ codigo: 'ARQUIVO_AUSENTE', tabela: 'doc_documentos', id: `id-ficticio-${k}`.padEnd(64, 'f') })), conferidos: 45 };
  assert.ok(JSON.stringify(forma).length > 4000);
  const antes = await efeitos(c.db);
  const r1 = await concluir(c, uuid(9952), g, forma);
  assert.deepEqual([r1.status, r1.corpo.motivo], [409, 'RETORNO_ACIMA_DO_LIMITE'], 'a aparência de conferência não abre a exceção para outro tipo');
  const r2 = await concluir(c, uuid(9953), g, { gmail_mensagem_id: 'gmail-ficticio', sobra: 'y'.repeat(4000) });
  assert.deepEqual([r2.status, r2.corpo.motivo], [422, 'CAMPO_INVALIDO']);
  assert.equal(await efeitos(c.db), antes, 'o e-mail não muda (nem ENVIADA, nem tentativa terminada)');
  const r3 = await concluir(c, uuid(9954), g, { gmail_mensagem_id: 'gmail-ficticio' });
  assert.equal(r3.corpo.resposta, 'SUCESSO');
  assert.equal((await um(c.db, 'SELECT resultado_json FROM int_tarefas WHERE id = ?1', g.id)).resultado_json, '{"gmail_mensagem_id":"gmail-ficticio"}');
  // Esquema intacto: a coluna recusa 4001.
  const erro = await falha(c.db, `UPDATE int_tarefas SET resultado_json = json_object('x', '${'z'.repeat(4001)}') WHERE id = '${g.id}'`);
  assert.match(erro ?? '', /CHECK constraint failed/);
  registrar({ suite: 'gra-2-a1', caso: 'outros tipos', esperado: '409 pela forma de conferência num e-mail, 422 acima de 4000, CHECK 4000', obtido: `${r1.status} ${r1.corpo.motivo}, ${r2.status} ${r2.corpo.motivo}, CHECK ok` });
}));

test('GRA-2-A1: atomicidade: uma falha no meio do batch (gatilho de teste que aborta a 77ª divergência) não deixa tarefa concluída, divergência, resumo nem efeito; sem o gatilho, a mesma reserva conclui com as 100', comP3(async (c) => {
  await acervo(c);
  await c.mover(dia(0));
  await reconciliar(c.servico);
  const [t] = await reservar(c, uuid(9960));
  const retorno = { diferencas: Array.from({ length: 100 }, (_, k) => diferenca(k % 2 ? 'ARQUIVO_AUSENTE' : 'ARQUIVO_FORA_DO_LUGAR', k + 1)), conferidos: 100 };
  await c.db.prepare(`CREATE TRIGGER teste_aborta_divergencia BEFORE INSERT ON int_divergencias WHEN NEW.entidade_id = '${doc(77)}' BEGIN SELECT RAISE(ABORT, 'falha simulada no meio do batch'); END`).run();
  const antes = await efeitos(c.db);
  const r = await concluir(c, uuid(9961), t, retorno);
  assert.equal(r.corpo.resposta, 'FALHA', JSON.stringify(r.corpo));
  assert.equal(await efeitos(c.db), antes, 'nada parcial: nem a tarefa, nem as 76 primeiras, nem os documentos');
  assert.deepEqual(await um(c.db, 'SELECT estado, resultado_json FROM int_tarefas WHERE id = ?1', t.id), { estado: 'EM_EXECUCAO', resultado_json: null });
  await c.db.prepare('DROP TRIGGER teste_aborta_divergencia').run();
  const r2 = await concluir(c, uuid(9962), t, retorno);
  assert.equal(r2.corpo.resposta, 'SUCESSO');
  assert.equal((await divergencias(c)).length, 100);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM doc_documentos WHERE estado = 'INDISPONIVEL'")).n, 50);
}));
