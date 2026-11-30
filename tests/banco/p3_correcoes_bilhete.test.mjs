// Mandato 10, achado P3-B-02: retomada autenticada do envio direto por
// bilhete. O núcleo e a fachada REAIS do adaptador (Nucleo.js e Codigo.js,
// com o Drive simulado de apoio/google_apps.mjs) falam com a API real do
// Worker no D1 local, com o relógio controlado. Cada falha é injetada num
// ponto do caminho (resposta do USAR perdida, falha antes de criar, criação
// com a resposta perdida, conclusão com a resposta perdida, duas chamadas
// ao mesmo tempo, prazo vencido) e a retomada não duplica o arquivo nem
// troca o hash. Falham no código auditado (61707c9) e passam na correção.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, ORIGEM_ALUNO, ENV_P3 } from './apoio/p3.mjs';
import { uuid, um, sql } from './apoio/cenario.mjs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';
import * as rotinas from '../../worker/banco/rotinas.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const PDF = Buffer.from('%PDF-1.4\nconteudo ficticio do envio direto');
const OUTRO = Buffer.from('%PDF-1.4\noutro conteudo ficticio, mesmo tamanho!');

async function preparar(env) {
  const c = await cenarioP3(env ? { env } : undefined);
  await ligarAdaptador(c.db);
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia' } });
  const { N, g } = carregarAdaptador(s);
  const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
  let n = 5000;
  const novo = () => uuid(++n);
  const perder = new Set();
  const bilhetes = [];
  // A chamada chega ao Worker; a resposta da rota marcada se perde uma vez.
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => { if (perder.has(rota)) { perder.delete(rota); throw new Error('Timeout ficticio do UrlFetchApp'); } return r.corpo; });
  async function emitir(bytes = PDF) {
    const id = novo();
    const r = await pedir(c.api, 'POST', '/api/operacoes/DOC.BILHETE.EMITIR', { origem: ORIGEM_ALUNO, cookie: aluno, corpo: { execucao_id: novo(), dados: { id, bilhete_id: novo(), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', formato: 'PDF', tamanho_bytes: bytes.length, sha256: sha(bytes) } } });
    assert.equal(r.corpo.resposta, 'SUCESSO', JSON.stringify(r.corpo));
    bilhetes.push(r.corpo.devolvido.bilhete);
    return { bilhete: r.corpo.devolvido.bilhete, doc: id };
  }
  // O que o doPost devolveria: o resultado, ou FALHA_TEMPORARIA na exceção.
  const receber = (bilhete, bytes = PDF) => Promise.resolve().then(() => N.receberArquivo(g, chamar, novo, { bilhete, conteudo_base64: bytes.toString('base64') })).then(simples, () => ({ ok: false, erro: 'FALHA_TEMPORARIA' }));
  const arquivos = (doc) => [...s.arquivos.values()].filter((a) => a.appProperties?.gradipDocumento === doc);
  const documento = (id) => um(c.db, 'SELECT estado, drive_arquivo_id, sha256 FROM doc_documentos WHERE id = ?1', id);
  const bilheteDe = (doc) => um(c.db, 'SELECT tentativas, transferencia_id, transferencia_ate, usado_em IS NOT NULL AS usado, concluido_em IS NOT NULL AS concluido FROM doc_bilhetes WHERE documento_id = ?1', doc);
  const passar = (ms) => c.mover(mais(c.relogioW.agora, ms));
  return { c, s, N, g, novo, perder, emitir, receber, arquivos, documento, bilheteDe, passar, bilhetes };
}
const com = (fn, env) => async () => { const x = await preparar(env); try { await fn(x); } finally { await x.c.fechar(); } };

test('P3-B-02: resposta do USAR perdida; a repetição enquanto a transferência vale ouve TRANSFERENCIA_EM_CURSO e, depois dela, retoma e conclui com um arquivo', com(async (x) => {
  const { bilhete, doc } = await x.emitir();
  x.perder.add('bilhetes/usar');
  assert.deepEqual(await x.receber(bilhete), { ok: false, erro: 'FALHA_TEMPORARIA' });
  assert.equal(x.arquivos(doc).length, 0);
  assert.deepEqual(await x.receber(bilhete), { ok: false, erro: 'TRANSFERENCIA_EM_CURSO' });
  await x.passar(121000);
  assert.deepEqual(await x.receber(bilhete), { ok: true, erro: null, documento_id: doc });
  const [f] = x.arquivos(doc);
  assert.deepEqual([x.arquivos(doc).length, (await x.documento(doc)).estado, (await x.documento(doc)).drive_arquivo_id, (await x.bilheteDe(doc)).tentativas], [1, 'NO_DRIVE', f.id, 2]);
  registrar({ suite: 'correcoes', caso: 'P3-B-02 resposta do USAR perdida', esperado: 'FALHA_TEMPORARIA, TRANSFERENCIA_EM_CURSO, depois ok com 1 arquivo', obtido: `ok, ${x.arquivos(doc).length} arquivo, ${(await x.documento(doc)).estado}` });
}));

test('P3-B-02: falha do Drive antes de criar e criação com a resposta perdida; a retomada acha o arquivo pela propriedade gradipDocumento e não cria outro', com(async (x) => {
  const a = await x.emitir();
  x.s.falhas.criarAntes = 1;
  assert.equal((await x.receber(a.bilhete)).erro, 'FALHA_TEMPORARIA');
  assert.equal(x.arquivos(a.doc).length, 0);
  await x.passar(121000);
  assert.equal((await x.receber(a.bilhete)).ok, true);
  assert.equal(x.arquivos(a.doc).length, 1);

  const b = await x.emitir();
  x.s.falhas.criarDepois = 1;
  assert.equal((await x.receber(b.bilhete)).erro, 'FALHA_TEMPORARIA');
  assert.equal(x.arquivos(b.doc).length, 1, 'o arquivo ficou no Drive');
  assert.equal((await x.documento(b.doc)).estado, 'AGUARDANDO_TRANSFERENCIA');
  await x.passar(121000);
  const criados = x.s.conta.criados;
  assert.deepEqual(await x.receber(b.bilhete), { ok: true, erro: null, documento_id: b.doc });
  assert.deepEqual([x.s.conta.criados, x.arquivos(b.doc).length, (await x.documento(b.doc)).drive_arquivo_id], [criados, 1, x.arquivos(b.doc)[0].id]);
  registrar({ suite: 'correcoes', caso: 'P3-B-02 falha antes de criar / criação com resposta perdida', esperado: '1 arquivo por documento, NO_DRIVE', obtido: `${x.arquivos(a.doc).length} e ${x.arquivos(b.doc).length} arquivo` });
}));

test('P3-B-02: conclusão com a resposta perdida e repetição depois do sucesso; a repetição só confirma; CONCLUIR repetido é idempotente e com outro arquivo é recusado', com(async (x) => {
  const { bilhete, doc } = await x.emitir();
  x.perder.add('bilhetes/concluir');
  assert.equal((await x.receber(bilhete)).erro, 'FALHA_TEMPORARIA');
  assert.equal((await x.documento(doc)).estado, 'NO_DRIVE', 'a conclusão chegou ao Worker');
  const criados = x.s.conta.criados;
  assert.deepEqual(await x.receber(bilhete), { ok: true, erro: null, documento_id: doc, ja_concluido: true });
  assert.deepEqual(await x.receber(bilhete), { ok: true, erro: null, documento_id: doc, ja_concluido: true });
  assert.equal(x.s.conta.criados, criados);
  const { transferencia_id } = await x.bilheteDe(doc);
  const [f] = x.arquivos(doc);
  const repetir = (drive) => adaptador(x.c, 'bilhetes/concluir', { execucao_id: x.novo(), documento_id: doc, transferencia_id, sha256: sha(PDF), drive_arquivo_id: drive });
  assert.equal((await repetir(f.id)).corpo.resposta, 'SUCESSO');
  assert.equal((await repetir('outro-arquivo-ficticio')).corpo.motivo, 'CONCLUSAO_DIVERGENTE');
  assert.deepEqual(await x.documento(doc), { estado: 'NO_DRIVE', drive_arquivo_id: f.id, sha256: sha(PDF) });
  registrar({ suite: 'correcoes', caso: 'P3-B-02 conclusão com resposta perdida e repetição depois do sucesso', esperado: 'ja_concluido sem nova criação; repetição com outro arquivo CONCLUSAO_DIVERGENTE', obtido: 'ja_concluido, CONCLUSAO_DIVERGENTE' });
}));

test('P3-B-02: duas chamadas ao mesmo tempo com o mesmo bilhete: uma conclui, a outra ouve TRANSFERENCIA_EM_CURSO; um arquivo', com(async (x) => {
  const { bilhete, doc } = await x.emitir();
  const rs = await Promise.all([x.receber(bilhete), x.receber(bilhete)]);
  assert.deepEqual(rs.map((r) => r.erro).sort(), [null, 'TRANSFERENCIA_EM_CURSO'].sort());
  assert.deepEqual([x.arquivos(doc).length, (await x.documento(doc)).estado], [1, 'NO_DRIVE']);
  registrar({ suite: 'correcoes', caso: 'P3-B-02 duas chamadas simultâneas', esperado: 'uma ok, uma TRANSFERENCIA_EM_CURSO, 1 arquivo', obtido: `${rs.map((r) => r.erro ?? 'ok').join(', ')}, ${x.arquivos(doc).length} arquivo` });
}));

test('P3-B-02: prazo vencido sem conclusão: BILHETE_VENCIDO, conclusão atrasada recusada, a rotina leva o documento a FALHA_TRANSFERENCIA e a reconciliação lista o arquivo órfão', com(async (x) => {
  const { bilhete, doc } = await x.emitir();
  x.s.falhas.criarDepois = 1;
  assert.equal((await x.receber(bilhete)).erro, 'FALHA_TEMPORARIA');
  const { transferencia_id } = await x.bilheteDe(doc);
  await x.passar(10 * 60000);
  assert.deepEqual(await x.receber(bilhete), { ok: false, erro: 'BILHETE_VENCIDO' });
  const tarde = await adaptador(x.c, 'bilhetes/concluir', { execucao_id: x.novo(), documento_id: doc, transferencia_id, sha256: sha(PDF), drive_arquivo_id: x.arquivos(doc)[0].id });
  assert.equal(tarde.corpo.motivo, 'TRANSFERENCIA_VENCIDA');
  assert.equal((await x.documento(doc)).estado, 'AGUARDANDO_TRANSFERENCIA');
  await rotinas.encerrarBilhetes(x.c.servico);
  assert.equal((await x.documento(doc)).estado, 'FALHA_TRANSFERENCIA');
  const alt = await um(x.c.db, "SELECT valor_anterior, valor_novo FROM aud_alteracoes WHERE tabela = 'doc_documentos' AND registro_id = ?1 AND campo = 'estado'", doc);
  assert.deepEqual(alt, { valor_anterior: 'AGUARDANDO_TRANSFERENCIA', valor_novo: 'FALHA_TRANSFERENCIA' });
  await rotinas.reconciliar(x.c.servico);
  assert.deepEqual(await sql(x.c.db, "SELECT codigo, entidade_id FROM int_divergencias WHERE codigo = 'TRANSFERENCIA_NAO_CONCLUIDA'"), [{ codigo: 'TRANSFERENCIA_NAO_CONCLUIDA', entidade_id: doc }]);
  assert.equal(x.arquivos(doc).length, 1, 'o órfão fica no Drive, marcado, para a equipe decidir');
  // Repetida, a rotina não muda mais nada.
  await rotinas.encerrarBilhetes(x.c.servico);
  assert.equal((await um(x.c.db, "SELECT count(*) AS n FROM aud_alteracoes WHERE tabela = 'doc_documentos' AND registro_id = ?1 AND campo = 'estado'", doc)).n, 1);
  registrar({ suite: 'correcoes', caso: 'P3-B-02 prazo vencido', esperado: 'BILHETE_VENCIDO, TRANSFERENCIA_VENCIDA, FALHA_TRANSFERENCIA, divergência TRANSFERENCIA_NAO_CONCLUIDA', obtido: `${tarde.corpo.motivo}, ${(await x.documento(doc)).estado}, TRANSFERENCIA_NAO_CONCLUIDA` });
}));

test('P3-B-02: negativos: conteúdo divergente (com e sem arquivo certo já no Drive), transferência de outro documento, limite de tentativas; o bilhete não fica no banco', com(async (x) => {
  // Conteúdo diferente do declarado, sem arquivo anterior: FALHA_TRANSFERENCIA e nada no Drive.
  const a = await x.emitir();
  assert.deepEqual(await x.receber(a.bilhete, OUTRO), { ok: false, erro: 'CONTEUDO_DIVERGENTE', documento_id: a.doc });
  assert.deepEqual([x.arquivos(a.doc).length, (await x.documento(a.doc)).estado], [0, 'FALHA_TRANSFERENCIA']);
  // Arquivo certo já no Drive (criação com resposta perdida) e a repetição
  // com outro conteúdo: o hash não é trocado; o arquivo certo conclui e quem
  // mandou o outro conteúdo ouve CONTEUDO_DIVERGENTE.
  const b = await x.emitir();
  x.s.falhas.criarDepois = 1;
  await x.receber(b.bilhete);
  await x.passar(121000);
  assert.deepEqual(await x.receber(b.bilhete, OUTRO), { ok: false, erro: 'CONTEUDO_DIVERGENTE', documento_id: b.doc });
  assert.deepEqual([x.arquivos(b.doc).length, (await x.documento(b.doc)).estado, (await x.documento(b.doc)).sha256], [1, 'NO_DRIVE', sha(PDF)]);
  // A transferência de um documento não conclui outro.
  const c1 = await x.emitir();
  const d1 = await x.emitir();
  const u = await adaptador(x.c, 'bilhetes/usar', { execucao_id: x.novo(), bilhete: c1.bilhete });
  const troca = await adaptador(x.c, 'bilhetes/concluir', { execucao_id: x.novo(), documento_id: d1.doc, transferencia_id: u.corpo.resultado.transferencia_id, sha256: sha(PDF), drive_arquivo_id: 'arquivo-ficticio' });
  assert.equal(troca.corpo.motivo, 'TRANSFERENCIA_DIVERGENTE');
  assert.equal((await x.documento(d1.doc)).estado, 'AGUARDANDO_TRANSFERENCIA');
  // Nenhum bilhete em texto no banco (só o hash), nem nos eventos.
  for (const t of ['doc_bilhetes', 'doc_documentos', 'aud_eventos', 'aud_alteracoes', 'int_tarefas', 'int_divergencias']) {
    const texto = JSON.stringify(await sql(x.c.db, `SELECT * FROM ${t}`));
    for (const bl of x.bilhetes) assert.equal(texto.includes(bl), false, t);
  }
  registrar({ suite: 'correcoes', caso: 'P3-B-02 negativos', esperado: 'CONTEUDO_DIVERGENTE (sem e com arquivo certo), TRANSFERENCIA_DIVERGENTE, bilhete fora do banco', obtido: `CONTEUDO_DIVERGENTE, CONTEUDO_DIVERGENTE com ${(await x.documento(b.doc)).estado}, ${troca.corpo.motivo}` });
}));

test('P3-B-02: limite de tentativas por bilhete: a sexta apresentação depois de cinco transferências vencidas é recusada', com(async (x) => {
  const { bilhete, doc } = await x.emitir();
  for (let i = 1; i <= 5; i++) {
    const u = await adaptador(x.c, 'bilhetes/usar', { execucao_id: x.novo(), bilhete });
    assert.equal(u.corpo.resposta, 'SUCESSO', `tentativa ${i}: ${JSON.stringify(u.corpo)}`);
    await x.passar(31000);
  }
  const sexta = await adaptador(x.c, 'bilhetes/usar', { execucao_id: x.novo(), bilhete });
  assert.equal(sexta.corpo.motivo, 'BILHETE_TENTATIVAS_ESGOTADAS');
  assert.deepEqual([(await x.bilheteDe(doc)).tentativas, (await x.documento(doc)).estado], [5, 'AGUARDANDO_TRANSFERENCIA']);
  registrar({ suite: 'correcoes', caso: 'P3-B-02 limite de tentativas', esperado: 'BILHETE_TENTATIVAS_ESGOTADAS na sexta', obtido: sexta.corpo.motivo });
}, { ...ENV_P3, BILHETE_TRANSFERENCIA_SEGUNDOS: '30' }));
