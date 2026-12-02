// Anexos dos formulários (DOC-R11; migration 0060). O anexo só entra pelo
// campo do formulário: o envio do pedido registra o documento com o nome
// definitivo ("Rótulo do campo - Nome completo - protocolo.ext") e a ligação
// ao pedido; a página pede o bilhete de cada anexo (DOC.ANEXO.LIBERAR) e
// manda o arquivo ao adaptador REAL (Nucleo.js e Codigo.js, Drive simulado).
// O formulário aqui é o fictício TST, com o campo DOCUMENTO_ALUNO.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, um, sql, P, INICIO } from './apoio/cenario.mjs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';
import { anexosDoPedido, anexosDoTitular, validarAnexos } from '../../worker/banco/modulos/doc.mjs';
import { encerrarBilhetes } from '../../worker/banco/rotinas.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const PDF = Buffer.from('%PDF-1.4\nanexo ficticio do formulario');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const RAIZ_DRIVE = 'pasta-alunos-ficticia';
const NOME = 'Documento enviado pelo aluno - Pessoa Ficticia Um - TST-20271-00001';

async function preparar() {
  const c = await cenarioP3();
  await ligarAdaptador(c.db);
  await c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ_ALUNOS', 'Alunos', ?2, 'NO_DRIVE', ?3)").bind(uuid(890001), RAIZ_DRIVE, INICIO).run();
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia' } });
  s.arquivos.set(RAIZ_DRIVE, { id: RAIZ_DRIVE, pasta: true, pai: null, lixeira: false, appProperties: {} });
  const { N, g } = carregarAdaptador(s);
  const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
  let n = 890100;
  const novo = () => uuid(++n);
  const op = (codigo, dados, cookie = aluno) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { origem: ORIGEM_ALUNO, cookie, corpo: { execucao_id: novo(), dados } }).then((r) => r.corpo);
  const anexo = (bytes = PDF, formato = 'PDF') => ({ id: novo(), tipo_codigo: 'DOCUMENTO_ALUNO', formato, tamanho_bytes: bytes.length, sha256: sha(bytes) });
  const PEDIDO = uuid(890050);
  const enviar = (anexos, extra = {}) => op('TST.PEDIDO.ENVIAR', { id: PEDIDO, chave_envio: 'chave-ficticia-anexos', periodo: '20271', anexos, ...extra });
  const liberar = (documento_id, cookie) => op('DOC.ANEXO.LIBERAR', { documento_id }, cookie);
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  const receber = (bilhete, bytes = PDF) => Promise.resolve(N.receberArquivo(g, chamar, novo, { bilhete, conteudo_base64: bytes.toString('base64') })).then(simples);
  const noDrive = (id) => [...s.arquivos.values()].find((f) => f.appProperties?.gradipDocumento === id);
  return { c, s, op, anexo, enviar, liberar, receber, noDrive, PEDIDO, novo };
}
const com = (fn) => async () => { const x = await preparar(); try { await fn(x); } finally { await x.c.fechar(); } };

test('DOC-R11: validação dos anexos pelo campo do formulário', () => {
  const campos = { RG: { obrigatorio: true }, OUTROS: { maximo: 2 } };
  const a = (tipo_codigo, extra = {}) => ({ id: uuid(890900 + Math.floor(Math.random() * 90)), tipo_codigo, formato: 'PDF', tamanho_bytes: 10, sha256: 'a'.repeat(64), ...extra });
  assert.deepEqual(validarAnexos(undefined, campos), { motivo: 'ANEXO_OBRIGATORIO', campo: 'anexos.RG' });
  assert.equal(validarAnexos([a('RG')], campos), null);
  assert.equal(validarAnexos(undefined, { OUTROS: { maximo: 2 } }), null);
  assert.deepEqual(validarAnexos([a('RG'), { ...a('RG'), id: uuid(890990) }], campos), { motivo: 'ARQUIVOS_DEMAIS', campo: 'anexos.RG' });
  assert.equal(validarAnexos([a('XX')], campos).motivo, 'CAMPO_INVALIDO');
  assert.equal(validarAnexos([a('RG', { nome_arquivo: 'livre.pdf' })], campos).motivo, 'CAMPO_INVALIDO');
  assert.equal(validarAnexos([a('RG', { formato: 'GIF' })], campos).motivo, 'FORMATO_NAO_ACEITO');
  assert.equal(validarAnexos([a('RG', { tamanho_bytes: 10 * 1024 * 1024 + 1 })], campos).motivo, 'ARQUIVO_GRANDE_DEMAIS');
  assert.equal(validarAnexos([a('RG', { sha256: 'x' })], campos).motivo, 'CAMPO_INVALIDO');
  assert.equal(validarAnexos({}, campos).motivo, 'CAMPO_INVALIDO');
});

test('DOC-R11: o envio grava o pedido e os anexos com o nome definitivo; o bilhete de cada um leva o arquivo à pasta do aluno com esse nome', com(async (x) => {
  const a = x.anexo(), b = x.anexo(PNG, 'PNG');
  const r = await x.enviar([a, b]);
  assert.equal(r.resposta, 'SUCESSO', JSON.stringify(r));
  assert.equal(r.resultado.protocolo, 'TST-20271-00001');
  const docs = await sql(x.c.db, 'SELECT d.id, d.nome_arquivo, d.estado, d.pessoa_id, l.ordem FROM doc_documentos AS d JOIN doc_solicitacao_documentos AS l ON l.documento_id = d.id WHERE l.solicitacao_id = ?1 ORDER BY l.ordem', x.PEDIDO);
  assert.deepEqual(docs.map((d) => [d.id, d.nome_arquivo, d.estado, d.pessoa_id, d.ordem]), [
    [a.id, NOME + ' (1).pdf', 'AGUARDANDO_TRANSFERENCIA', P.ALUNO, 1], [b.id, NOME + ' (2).png', 'AGUARDANDO_TRANSFERENCIA', P.ALUNO, 2]]);
  assert.equal((await sql(x.c.db, "SELECT 1 FROM aud_alteracoes WHERE tabela = 'doc_documentos' AND registro_id IN (?1, ?2) AND operacao_registro = 'INCLUSAO'", a.id, b.id)).length, 2);
  assert.equal((await sql(x.c.db, 'SELECT 1 FROM doc_bilhetes')).length, 0);

  const la = await x.liberar(a.id);
  assert.equal(la.resposta, 'SUCESSO', JSON.stringify(la));
  assert.deepEqual(await x.receber(la.devolvido.bilhete), { ok: true, erro: null, documento_id: a.id });
  const lb = await x.liberar(b.id);
  assert.deepEqual(await x.receber(lb.devolvido.bilhete, PNG), { ok: true, erro: null, documento_id: b.id });
  const fa = x.noDrive(a.id), fb = x.noDrive(b.id);
  assert.equal(fa.nome, NOME + ' (1).pdf');
  assert.equal(fb.nome, NOME + ' (2).png');
  assert.equal(fa.pai, fb.pai);
  assert.equal(x.s.arquivos.get(fa.pai).nome, 'Pessoa Ficticia Um 1000001');

  // A equipe vê o rótulo do campo, o nome, a situação e o ID do Drive; o titular, sem o ID.
  const equipe = JSON.parse((await um(x.c.db, `SELECT json_object(${anexosDoPedido('s.id')}) AS j FROM sol_solicitacoes AS s WHERE s.id = ?1`, x.PEDIDO)).j).anexos;
  assert.deepEqual(equipe.map((d) => [d.campo, d.nome_arquivo, d.estado, d.drive_arquivo_id]), [
    ['Documento enviado pelo aluno', NOME + ' (1).pdf', 'NO_DRIVE', fa.id], ['Documento enviado pelo aluno', NOME + ' (2).png', 'NO_DRIVE', fb.id]]);
  const titular = (await um(x.c.db, `SELECT json_object(${anexosDoTitular('s.id')}) AS j FROM sol_solicitacoes AS s WHERE s.id = ?1`, x.PEDIDO)).j;
  assert.ok(!titular.includes(fa.id) && titular.includes(NOME));
  const meus = (await x.op('DOC.DOCUMENTOS.CONSULTAR', {})).resultado;
  assert.deepEqual(meus.documentos.map((d) => d.protocolo), ['TST-20271-00001', 'TST-20271-00001']);
  assert.ok(!JSON.stringify(meus).includes(fa.id));

  // Concluído, o anexo não recebe outro bilhete.
  assert.equal((await x.liberar(a.id)).motivo, 'DOCUMENTO_NAO_AGUARDA');
  assert.equal((await sql(x.c.db, 'PRAGMA foreign_key_check')).length, 0);
}));

test('DOC-R11: nome do anexo sem caracteres proibidos; um anexo só do campo fica sem número', com(async (x) => {
  await x.c.db.prepare("UPDATE pes_pessoas SET nome = 'Pessoa: Ficticia/Um \"Teste\"' WHERE id = ?1").bind(P.ALUNO).run();
  const a = x.anexo();
  const r = await x.enviar([a]);
  assert.equal(r.resposta, 'SUCESSO', JSON.stringify(r));
  assert.equal((await um(x.c.db, 'SELECT nome_arquivo FROM doc_documentos WHERE id = ?1', a.id)).nome_arquivo, 'Documento enviado pelo aluno - Pessoa Ficticia Um Teste - TST-20271-00001.pdf');
}));

test('DOC-R11: o envio recusa o anexo fora do campo e o pedido com a pasta do aluno a escolher, sem gravar nada', com(async (x) => {
  assert.equal((await x.enviar([{ ...x.anexo(), nome_arquivo: 'livre.pdf' }])).motivo, 'CAMPO_INVALIDO');
  assert.equal((await x.enviar([x.anexo(), x.anexo(), x.anexo()])).motivo, 'ARQUIVOS_DEMAIS');
  await x.c.db.prepare("INSERT INTO doc_pastas_importadas (pessoa_id, drive_pasta_id, fonte_json, registrada_em) VALUES (?1, 'importada-um', '[]', ?2), (?1, 'importada-dois', '[]', ?2)").bind(P.ALUNO, INICIO).run();
  assert.equal((await x.enviar([x.anexo()])).motivo, 'PASTA_DO_ALUNO_A_ESCOLHER');
  assert.equal((await sql(x.c.db, 'SELECT 1 FROM sol_solicitacoes')).length, 0);
  assert.equal((await sql(x.c.db, 'SELECT 1 FROM doc_documentos')).length, 0);
  // Sem anexo, o pedido não depende da pasta.
  assert.equal((await x.enviar([])).resposta, 'SUCESSO');
}));

test('DOC.ANEXO.LIBERAR: só o titular; nova chamada troca o bilhete; fora do prazo recusa e a rotina encerra o anexo esquecido', com(async (x) => {
  const a = x.anexo(), b = x.anexo(PNG, 'PNG');
  assert.equal((await x.enviar([a, b])).resposta, 'SUCESSO');
  const outro = (await entrar(x.c, { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
  const negado = await x.liberar(a.id, outro);
  assert.equal(negado.resposta, 'NEGADO', JSON.stringify(negado));
  assert.equal(negado.devolvido, undefined);

  const primeiro = (await x.liberar(a.id)).devolvido.bilhete;
  const segundo = (await x.liberar(a.id)).devolvido.bilhete;
  assert.notEqual(primeiro, segundo);
  assert.equal((await sql(x.c.db, 'SELECT 1 FROM doc_bilhetes WHERE documento_id = ?1', a.id)).length, 1);
  assert.equal((await x.receber(primeiro)).erro, 'BILHETE_INEXISTENTE');
  assert.deepEqual(await x.receber(segundo), { ok: true, erro: null, documento_id: a.id });

  // Documento avulso (sem pedido) não recebe bilhete por aqui.
  const avulso = x.novo();
  await x.op('DOC.BILHETE.EMITIR', { id: avulso, bilhete_id: x.novo(), tipo_codigo: 'DOCUMENTO_ALUNO', nome_arquivo: 'avulso.pdf', formato: 'PDF', tamanho_bytes: PDF.length, sha256: sha(PDF) });
  assert.equal((await x.liberar(avulso)).motivo, 'DOCUMENTO_INEXISTENTE');

  // Passado o prazo do anexo (24 h), não há bilhete e a rotina encerra o que nunca foi enviado.
  await x.c.db.prepare("UPDATE doc_documentos SET recebido_em = '2027-02-28T11:59:59.999Z' WHERE id = ?1").bind(b.id).run();
  assert.equal((await x.liberar(b.id)).motivo, 'PRAZO_DO_ANEXO_ENCERRADO');
  await encerrarBilhetes(x.c.servico);
  assert.equal((await um(x.c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', b.id)).estado, 'FALHA_TRANSFERENCIA');
  assert.equal((await um(x.c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', a.id)).estado, 'NO_DRIVE');
}));
