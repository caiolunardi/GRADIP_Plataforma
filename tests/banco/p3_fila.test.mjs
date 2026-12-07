// Pacote P3, mandato 09 (D-045): a fila de tarefas pelo adaptador, com a
// identidade da conta de execução conferida no Worker (INTEGRACOES_GOOGLE.md,
// seção 2), a reserva por tentativa (I-4), o desfecho incerto do e-mail
// (INT-R05), a reconciliação diária e o envio direto por bilhete (DP-08 c).
// Todos os tipos de int_tipos_tarefa são reservados e concluídos; cada
// conclusão repetida produz um efeito só.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, ORIGEM_ALUNO, CONTA_EXECUCAO, CLIENTE_OUTRO } from './apoio/p3.mjs';
import { AGORA, INICIO, P, uuid, um, sql, enviar } from './apoio/cenario.mjs';
import { selar, ancorar, reconciliar } from '../../worker/banco/rotinas.mjs';

const comP3 = (fn) => async () => { const c = await cenarioP3(); try { await fn(c); } finally { await c.fechar(); } };
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const sha = (b) => createHash('sha256').update(b).digest('hex');
const SHA_ENVIO = sha('conteudo-ficticio-do-envio');
const ID = { RAIZ: uuid(900), PASTA_NOVA: uuid(901), DESTINO: uuid(902), DOC_ENVIO: uuid(910), DOC_GERADO: uuid(911), DOC_MOVER: uuid(912) };
const T = { PASTA: uuid(920), ENVIO: uuid(921), MOVER: uuid(922), GERAR: uuid(923) };
const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };

// Pastas, documentos e as tarefas de Drive e Docs que um módulo de domínio
// pediria (os módulos de domínio são de pacotes seguintes).
async function fila(c) {
  const tarefa = (id, tipo, ent, entId, payload) => c.db.prepare(`INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, payload_json, disponivel_em, criada_em) VALUES (?1, ?2, 'doc', ?3, ?4, ?5, 'PENDENTE', ?6, ?7, ?7)`).bind(id, tipo, ent, entId, `${tipo}-${entId}`, JSON.stringify(payload), INICIO);
  await c.db.batch([
    c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ', 'Raiz fictícia', 'pasta-raiz-ficticia', 'NO_DRIVE', ?2)").bind(ID.RAIZ, INICIO),
    c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pessoa_id, pasta_superior_id, nome, estado, criada_em) VALUES (?1, 'PESSOA', ?2, ?3, 'Pasta fictícia', 'AGUARDANDO_CRIACAO', ?4)").bind(ID.PASTA_NOVA, P.ALUNO, ID.RAIZ, INICIO),
    c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pasta_superior_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PROVISORIA_PEDIDO', ?2, 'Destino fictício', 'pasta-destino-ficticia', 'NO_DRIVE', ?3)").bind(ID.DESTINO, ID.RAIZ, INICIO),
    c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em) VALUES (?1, 'RG', ?2, 'ENVIO_EQUIPE', 'rg-ficticio.pdf', 'PDF', 26, ?3, 'AGUARDANDO_TRANSFERENCIA', 'temporario-ficticio-1', ?4)").bind(ID.DOC_ENVIO, P.ALUNO, SHA_ENVIO, INICIO),
    c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, estado, recebido_em) VALUES (?1, 'HISTORICO_ESCOLAR', ?2, 'GERADO', 'oficio-ficticio', 'GDOC', 'AGUARDANDO_TRANSFERENCIA', ?3)").bind(ID.DOC_GERADO, P.ALUNO, INICIO),
    c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, pasta_id, recebido_em, transferido_em) VALUES (?1, 'CERTIDAO', ?2, 'ENVIO_EQUIPE', 'certidao-ficticia.pdf', 'PDF', 10, ?3, 'NO_DRIVE', 'arquivo-mover-ficticio', ?4, ?5, ?5)").bind(ID.DOC_MOVER, P.ALUNO, sha('x'), ID.RAIZ, INICIO),
    tarefa(T.PASTA, 'DRIVE.PASTA.CRIAR', 'doc_pastas', ID.PASTA_NOVA, { pasta_superior_drive_id: 'pasta-raiz-ficticia', nome: 'Pasta fictícia' }),
    tarefa(T.ENVIO, 'DRIVE.ARQUIVO.ENVIAR', 'doc_documentos', ID.DOC_ENVIO, { pasta_id: ID.PASTA_NOVA, temporario: 'temporario-ficticio-1', sha256: SHA_ENVIO }),
    tarefa(T.MOVER, 'DRIVE.ARQUIVO.MOVER', 'doc_documentos', ID.DOC_MOVER, { pasta_id: ID.DESTINO, drive_arquivo_id: 'arquivo-mover-ficticio', drive_pasta_id: 'pasta-destino-ficticia' }),
    tarefa(T.GERAR, 'DOCS.DOCUMENTO.GERAR', 'doc_documentos', ID.DOC_GERADO, { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-raiz-ficticia' }),
  ]);
}
const reservar = async (c, exec, limite) => adaptador(c, 'reservar', { execucao_id: exec, ...(limite ? { limite } : {}) });
const concluirT = (c, exec, t, resultado = 'SUCESSO', retorno = {}, erro = null) => adaptador(c, 'concluir', { execucao_id: exec, tarefa_id: t.id, reserva_id: t.reserva_id, resultado, retorno, erro });
const RETORNO = {
  'DRIVE.PASTA.CRIAR': () => ({ drive_pasta_id: 'pasta-nova-ficticia' }),
  'DRIVE.ARQUIVO.ENVIAR': () => ({ drive_arquivo_id: 'arquivo-enviado-ficticio', sha256: SHA_ENVIO }),
  'DRIVE.ARQUIVO.MOVER': () => ({ drive_pasta_id: 'pasta-destino-ficticia' }),
  'DOCS.DOCUMENTO.GERAR': () => ({ drive_arquivo_id: 'documento-gerado-ficticio' }),
  'GMAIL.MENSAGEM.ENVIAR': () => ({ gmail_mensagem_id: 'gmail-ficticio-1' }),
  'AUD.ANCORA.EXPORTAR': (t) => ({ evento_seq: t.payload.evento_seq, hash: t.payload.hash, linha: 2 }),
  'DRIVE.CONFERENCIA.EXECUTAR': () => ({ diferencas: [{ codigo: 'ARQUIVO_FORA_DO_LUGAR', tabela: 'doc_documentos', id: ID.DOC_MOVER }] }),
};
const efeitos = async (db) => JSON.stringify({
  tarefas: await sql(db, 'SELECT id, estado, tentativas, versao FROM int_tarefas ORDER BY id'), pastas: await sql(db, 'SELECT id, estado, drive_pasta_id, versao FROM doc_pastas ORDER BY id'),
  docs: await sql(db, 'SELECT id, estado, drive_arquivo_id, pasta_id, versao FROM doc_documentos ORDER BY id'), msgs: await sql(db, 'SELECT id, estado, versao FROM int_mensagens'),
  sol: await sql(db, 'SELECT tipo_evento_codigo FROM sol_eventos ORDER BY id'), div: await sql(db, 'SELECT codigo, entidade_id FROM int_divergencias ORDER BY codigo, entidade_id'),
  alts: (await um(db, 'SELECT count(*) AS n FROM aud_alteracoes')).n,
});

test('INTEGRACOES §2: o adaptador entra com o token da conta de execução; outro público, outra conta, cliente sem conta configurada ou sem o cabeçalho são recusados', comP3(async (c) => {
  await fila(c);
  const semConta = await reservar(c, uuid(1000));
  assert.deepEqual([semConta.status, semConta.corpo.motivo], [403, 'CLIENTE_NAO_AUTORIZADO'], 'falha fechada até a equipe configurar a conta');
  const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(1000));
  assert.deepEqual([e.canal, e.ator_identidade_id, e.motivo_codigo], ['ADAPTADOR', null, 'CLIENTE_NAO_AUTORIZADO']);
  // A equipe configura a conta de execução (int ADMINISTRADOR fictício).
  await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'int', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(1001), P.EQUIPE, INICIO, P.GESTOR).run();
  const salvo = await c.servico.alterar('INT.CLIENTE.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(1002), dados: { codigo: 'ADAPTADOR_WORKSPACE', conta_execucao: CONTA_EXECUCAO, ativo: true } });
  assert.deepEqual(salvo.resultado, { codigo: 'ADAPTADOR_WORKSPACE', ativo: 1, configurado: 1 });
  const alt = await um(c.db, "SELECT valor_novo, valor_omitido FROM aud_alteracoes WHERE tabela = 'int_clientes' AND campo = 'conta_execucao'");
  assert.equal(alt.valor_omitido, 1, 'e-mail da conta de execução omitido (DP-21)');
  assert.equal((await adaptador(c, 'reservar', { execucao_id: uuid(1003) }, { aud: CLIENTE_OUTRO })).corpo.erro, 'CLIENTE_INCORRETO');
  assert.equal((await adaptador(c, 'reservar', { execucao_id: uuid(1004) }, { email: 'outra@exemplo.invalid' })).corpo.motivo, 'CLIENTE_NAO_AUTORIZADO');
  assert.equal((await adaptador(c, 'reservar', { execucao_id: uuid(1005) }, { cliente: '' })).corpo.erro, 'CLIENTE_AUSENTE');
  // Cliente que não existe em int_clientes: nenhuma candidata e, desde a
  // correção do SEG-005 (auditoria de 02/12), também nenhum SUCESSO.
  assert.deepEqual((await adaptador(c, 'reservar', { execucao_id: uuid(1006) }, { cliente: 'OUTRO_CLIENTE' })).corpo, { resposta: 'NEGADO', motivo: 'CLIENTE_NAO_AUTORIZADO', instante: null });
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_tarefas WHERE estado = 'EM_EXECUCAO'")).n, 0);
  const ok = await reservar(c, uuid(1007));
  assert.deepEqual([ok.status, ok.corpo.tarefas.length], [200, 4]);
}));

test('I-4 e todos os tipos: cada tipo é reservado com identificador da tentativa, concluído com o efeito no módulo dono, e a conclusão repetida produz um efeito só', comP3(async (c) => {
  await fila(c); await ligarAdaptador(c.db);
  assert.equal((await enviar(c, c.quem.aluno, uuid(1010))).resposta, 'SUCESSO'); // recibo: GMAIL.MENSAGEM.ENVIAR
  assert.ok((await selar(c.servico, c.db)).length >= 1);
  assert.equal((await ancorar(c.servico, c.db))[0].resposta, 'SUCESSO'); // AUD.ANCORA.EXPORTAR
  assert.equal((await reconciliar(c.servico))[0].resposta, 'SUCESSO'); // DRIVE.CONFERENCIA.EXECUTAR
  const r = await reservar(c, uuid(1011));
  const tipos = r.corpo.tarefas.map((t) => t.tipo_codigo).sort();
  assert.deepEqual(tipos, ['AUD.ANCORA.EXPORTAR', 'DOCS.DOCUMENTO.GERAR', 'DRIVE.ARQUIVO.ENVIAR', 'DRIVE.ARQUIVO.MOVER', 'DRIVE.CONFERENCIA.EXECUTAR', 'DRIVE.PASTA.CRIAR', 'GMAIL.MENSAGEM.ENVIAR']);
  const todos = (await sql(c.db, 'SELECT codigo FROM int_tipos_tarefa WHERE ativo = 1 ORDER BY codigo')).map((x) => x.codigo);
  assert.deepEqual(tipos, todos, 'todos os tipos ativos');
  for (const t of r.corpo.tarefas) {
    assert.equal(t.tentativas, 1);
    const tent = await um(c.db, 'SELECT numero, reserva_id, cliente_codigo, resultado FROM int_tentativas WHERE tarefa_id = ?1', t.id);
    assert.deepEqual(tent, { numero: 1, reserva_id: t.reserva_id, cliente_codigo: 'ADAPTADOR_WORKSPACE', resultado: null });
  }
  const gmail = r.corpo.tarefas.find((t) => t.tipo_codigo === 'GMAIL.MENSAGEM.ENVIAR');
  assert.deepEqual(gmail.mensagem.destinatarios.map((d) => d.endereco), ['um@exemplo.invalid']);
  let n = 1020;
  for (const t of r.corpo.tarefas) {
    const exec = uuid(++n);
    const fim = await concluirT(c, exec, t, 'SUCESSO', RETORNO[t.tipo_codigo](t));
    assert.equal(fim.corpo.resposta, 'SUCESSO', `${t.tipo_codigo}: ${JSON.stringify(fim.corpo)}`);
    const antes = await efeitos(c.db);
    const repetida = await concluirT(c, exec, t, 'SUCESSO', RETORNO[t.tipo_codigo](t));
    assert.deepEqual([repetida.corpo.resposta, repetida.corpo.resultado?.estado], ['REPETICAO', 'CONCLUIDA'], t.tipo_codigo);
    const outraChave = await concluirT(c, uuid(++n), t, 'SUCESSO', RETORNO[t.tipo_codigo](t));
    assert.deepEqual([outraChave.status, outraChave.corpo.motivo], [409, 'RESERVA_DIVERGENTE'], t.tipo_codigo);
    assert.equal(await efeitos(c.db), antes, `${t.tipo_codigo}: a repetição não muda nada`);
    registrar({ suite: 'fila', caso: `idempotência ${t.tipo_codigo}`, esperado: 'REPETICAO e RESERVA_DIVERGENTE', obtido: `${repetida.corpo.resposta} e ${outraChave.corpo.motivo}` });
  }
  // Os efeitos, gravados pelas reações dos módulos donos no mesmo batch.
  assert.deepEqual(await um(c.db, 'SELECT estado, drive_pasta_id FROM doc_pastas WHERE id = ?1', ID.PASTA_NOVA), { estado: 'NO_DRIVE', drive_pasta_id: 'pasta-nova-ficticia' });
  assert.deepEqual(await um(c.db, 'SELECT estado, drive_arquivo_id, pasta_id, armazenamento_temporario_ref FROM doc_documentos WHERE id = ?1', ID.DOC_ENVIO), { estado: 'NO_DRIVE', drive_arquivo_id: 'arquivo-enviado-ficticio', pasta_id: ID.PASTA_NOVA, armazenamento_temporario_ref: null });
  assert.deepEqual(await um(c.db, 'SELECT estado, drive_arquivo_id FROM doc_documentos WHERE id = ?1', ID.DOC_GERADO), { estado: 'NO_DRIVE', drive_arquivo_id: 'documento-gerado-ficticio' });
  assert.equal((await um(c.db, 'SELECT pasta_id FROM doc_documentos WHERE id = ?1', ID.DOC_MOVER)).pasta_id, ID.DESTINO);
  assert.deepEqual(await um(c.db, 'SELECT estado, gmail_mensagem_id FROM int_mensagens'), { estado: 'ENVIADA', gmail_mensagem_id: 'gmail-ficticio-1' });
  assert.deepEqual((await sql(c.db, 'SELECT tipo_evento_codigo FROM sol_eventos ORDER BY id')).map((x) => x.tipo_evento_codigo).slice(-1), ['RECIBO_ENVIADO']);
  assert.deepEqual(await sql(c.db, "SELECT codigo, entidade_tabela, entidade_id FROM int_divergencias WHERE codigo = 'ARQUIVO_FORA_DO_LUGAR'"), [{ codigo: 'ARQUIVO_FORA_DO_LUGAR', entidade_tabela: 'doc_documentos', entidade_id: ID.DOC_MOVER }]);
  const ev = await um(c.db, "SELECT canal, ator_identidade_id, entidade_tabela, detalhe_json FROM aud_eventos WHERE operacao_codigo = 'INT.TAREFA.CONCLUIR' AND resultado = 'SUCESSO' LIMIT 1");
  assert.deepEqual([ev.canal, ev.ator_identidade_id, ev.entidade_tabela, JSON.parse(ev.detalhe_json).efeito], ['ADAPTADOR', null, 'int_tarefas', 'CONCLUIDA']);
}));

test('I-4 disputa de reservas: dois ciclos ao mesmo tempo reservam cada tarefa uma vez; a candidata já reservada não volta ao segundo', comP3(async (c) => {
  await fila(c); await ligarAdaptador(c.db);
  const [a, b] = await Promise.all([reservar(c, uuid(1100)), reservar(c, uuid(1101))]);
  const ids = [...a.corpo.tarefas, ...b.corpo.tarefas].map((t) => t.id).sort();
  assert.deepEqual(ids, [T.PASTA, T.ENVIO, T.MOVER, T.GERAR].sort());
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM int_tentativas')).n, 4);
  assert.equal((await um(c.db, 'SELECT max(tentativas) AS n FROM int_tarefas')).n, 1);
  // Candidata lida antes de outro ciclo reservar (versão velha): nada muda.
  const { identidadeDoAdaptador } = await import('../../worker/banco/identidade.mjs');
  const antes = await um(c.db, 'SELECT reserva_id, versao FROM int_tarefas WHERE id = ?1', T.PASTA);
  const velha = await c.servico.alterar('INT.TAREFA.RESERVAR', { identidade: identidadeDoAdaptador({ cliente: 'ADAPTADOR_WORKSPACE', contaExecucao: CONTA_EXECUCAO }), execucao_id: uuid(1102), dados: { candidatas: [{ id: T.PASTA, versao: antes.versao - 1 }], reservas: [uuid(1103)] } });
  assert.equal(velha.resposta, 'SUCESSO');
  assert.deepEqual(await um(c.db, 'SELECT reserva_id, versao FROM int_tarefas WHERE id = ?1', T.PASTA), antes);
  assert.deepEqual(JSON.parse((await um(c.db, 'SELECT detalhe_json FROM aud_eventos WHERE execucao_id = ?1', uuid(1102))).detalhe_json), { candidatas: 1, reservadas: 0 });
  assert.deepEqual((await reservar(c, uuid(1104))).corpo.tarefas, [], 'nada reservável');
  registrar({ suite: 'fila', caso: 'disputa de reservas simultâneas', esperado: 'cada tarefa reservada uma vez', obtido: `${ids.length} tarefas, 4 tentativas` });
}));

test('I-4 reserva errada, vencida e retomada: a tentativa vencida fecha como RESERVA_VENCIDA, a nova tem outro identificador e a antiga não conclui mais', comP3(async (c) => {
  await fila(c); await ligarAdaptador(c.db);
  const r = await reservar(c, uuid(1200), 1);
  const t = r.corpo.tarefas[0];
  assert.equal(t.id, T.PASTA);
  const errada = await concluirT(c, uuid(1201), { ...t, reserva_id: uuid(1299) }, 'SUCESSO', RETORNO['DRIVE.PASTA.CRIAR']());
  assert.deepEqual([errada.status, errada.corpo.motivo], [409, 'RESERVA_DIVERGENTE']);
  const incompleto = await concluirT(c, uuid(1202), t, 'SUCESSO', {});
  assert.deepEqual([incompleto.status, incompleto.corpo.motivo], [409, 'RETORNO_INCOMPLETO']);
  // O prazo da reserva (reserva_segundos do tipo) acaba pelo relógio do banco.
  const ate = (await um(c.db, 'SELECT reservada_ate FROM int_tarefas WHERE id = ?1', T.PASTA)).reservada_ate;
  await c.mover(ate);
  const tarde = await concluirT(c, uuid(1203), t, 'SUCESSO', RETORNO['DRIVE.PASTA.CRIAR']());
  assert.deepEqual([tarde.status, tarde.corpo.motivo], [409, 'RESERVA_VENCIDA'], 'fim exclusivo');
  assert.equal((await um(c.db, 'SELECT estado FROM doc_pastas WHERE id = ?1', ID.PASTA_NOVA)).estado, 'AGUARDANDO_CRIACAO');
  // Retomada: outro ciclo reserva de novo.
  const r2 = await reservar(c, uuid(1204), 1);
  const t2 = r2.corpo.tarefas[0];
  assert.deepEqual([t2.id, t2.tentativas, t2.reserva_id !== t.reserva_id], [T.PASTA, 2, true]);
  assert.deepEqual(await sql(c.db, 'SELECT numero, resultado, erro_codigo FROM int_tentativas WHERE tarefa_id = ?1 ORDER BY numero', T.PASTA), [{ numero: 1, resultado: 'RESERVA_VENCIDA', erro_codigo: 'RESERVA_VENCIDA' }, { numero: 2, resultado: null, erro_codigo: null }]);
  assert.equal((await concluirT(c, uuid(1205), t, 'SUCESSO', RETORNO['DRIVE.PASTA.CRIAR']())).corpo.motivo, 'RESERVA_DIVERGENTE', 'a reserva antiga não conclui');
  assert.equal((await concluirT(c, uuid(1206), t2, 'SUCESSO', RETORNO['DRIVE.PASTA.CRIAR']())).corpo.resposta, 'SUCESSO');
  for (const [caso, obtido, esperado] of [['reserva com identificador errado', errada.corpo.motivo, 'RESERVA_DIVERGENTE'], ['conclusão depois do prazo', tarde.corpo.motivo, 'RESERVA_VENCIDA'], ['retomada com nova reserva', 'SUCESSO', 'SUCESSO']]) registrar({ suite: 'fila', caso, esperado, obtido });
}));

test('I-4 falha reprocessável: espera crescente pelo relógio do banco; esgotadas as tentativas, FALHA_DEFINITIVA e divergência na reconciliação', comP3(async (c) => {
  await fila(c); await ligarAdaptador(c.db);
  const max = (await um(c.db, "SELECT max_tentativas AS n FROM int_tipos_tarefa WHERE codigo = 'DRIVE.PASTA.CRIAR'")).n;
  let instante = AGORA; let n = 1300;
  await c.db.prepare("UPDATE int_tarefas SET disponivel_em = '2099-01-01T00:00:00.000Z' WHERE id <> ?1").bind(T.PASTA).run();
  for (let i = 1; i <= max; i++) {
    const t = (await reservar(c, uuid(++n), 1)).corpo.tarefas[0];
    assert.equal(t.tentativas, i);
    const f = await concluirT(c, uuid(++n), t, 'FALHA_REPROCESSAVEL', null, { codigo: 'COTA_EXCEDIDA', mensagem: 'Cota fictícia excedida.' });
    assert.equal(f.corpo.resposta, 'SUCESSO');
    const linha = await um(c.db, 'SELECT estado, disponivel_em FROM int_tarefas WHERE id = ?1', T.PASTA);
    if (i < max) {
      assert.deepEqual(linha, { estado: 'FALHA_REPROCESSAVEL', disponivel_em: mais(instante, 60000 * (1 << (i - 1))) });
      assert.equal((await reservar(c, uuid(++n), 1)).corpo.tarefas.find((x) => x.id === T.PASTA), undefined, 'antes da espera não volta');
      instante = linha.disponivel_em; await c.mover(instante);
    } else assert.equal(linha.estado, 'FALHA_DEFINITIVA');
  }
  assert.equal((await reconciliar(c.servico))[0].resposta, 'SUCESSO');
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo = 'TAREFA_EM_FALHA_DEFINITIVA' AND entidade_id = ?1", T.PASTA)).n, 1);
}));

test('INT-R05: o e-mail com desfecho incerto ou reserva vencida fica ENVIO_INCERTO, nunca é reenviado sozinho, e só volta com a confirmação da equipe', comP3(async (c) => {
  await ligarAdaptador(c.db);
  await c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'int', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(1401), P.EQUIPE, INICIO, P.GESTOR).run();
  assert.equal((await enviar(c, c.quem.aluno, uuid(1400))).resposta, 'SUCESSO');
  const t = (await reservar(c, uuid(1402))).corpo.tarefas[0];
  assert.equal(t.tipo_codigo, 'GMAIL.MENSAGEM.ENVIAR');
  const inc = await concluirT(c, uuid(1403), t, 'INCERTO', null, { codigo: 'TEMPO_ESGOTADO', mensagem: 'Sem resposta do Gmail fictício.' });
  assert.equal(inc.corpo.resposta, 'SUCESSO');
  assert.deepEqual(await um(c.db, 'SELECT estado, erro_codigo FROM int_tarefas WHERE id = ?1', t.id), { estado: 'FALHA_DEFINITIVA', erro_codigo: 'ENVIO_INCERTO' });
  assert.equal((await um(c.db, 'SELECT estado FROM int_mensagens WHERE tarefa_id = ?1', t.id)).estado, 'ENVIO_INCERTO');
  assert.equal((await sql(c.db, 'SELECT tipo_evento_codigo FROM sol_eventos ORDER BY id')).at(-1).tipo_evento_codigo, 'RECIBO_FALHOU');
  assert.deepEqual((await reservar(c, uuid(1404))).corpo.tarefas, [], 'não volta à fila');
  // Reconciliação depois de um dia: divergência ENVIO_INCERTO, uma vez só.
  await c.mover(mais(AGORA, 25 * 3600000));
  await reconciliar(c.servico); await reconciliar(c.servico);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo = 'ENVIO_INCERTO'")).n, 1);
  // Reprocessar sem confirmar o reenvio: CONFLITO.
  await c.db.prepare("UPDATE ace_sessoes SET expira_em = '2031-01-01T00:00:00.000Z'").run();
  const v = (await um(c.db, 'SELECT versao FROM int_tarefas WHERE id = ?1', t.id)).versao;
  const sem = await c.servico.alterar('INT.TAREFA.REPROCESSAR', { identidade: c.quem.equipe, execucao_id: uuid(1405), dados: { id: t.id, versao: v } });
  assert.deepEqual([sem.resposta, sem.motivo], ['CONFLITO', 'REENVIO_NAO_CONFIRMADO']);
  const com = await c.servico.alterar('INT.TAREFA.REPROCESSAR', { identidade: c.quem.equipe, execucao_id: uuid(1406), dados: { id: t.id, versao: v, confirmar_reenvio: true } });
  assert.equal(com.resposta, 'SUCESSO', JSON.stringify(com));
  assert.deepEqual([com.resultado.estado, com.resultado.tentativas, JSON.parse(com.resultado.payload_json).reenvio_autorizado], ['PENDENTE', 0, true]);
  assert.equal((await um(c.db, 'SELECT estado FROM int_mensagens WHERE tarefa_id = ?1', t.id)).estado, 'PRONTA');
  const de_novo = (await reservar(c, uuid(1407))).corpo.tarefas[0];
  assert.deepEqual([de_novo.id, de_novo.payload.reenvio_autorizado, de_novo.tentativas], [t.id, true, 1]);
  assert.deepEqual((await sql(c.db, 'SELECT numero FROM int_tentativas WHERE tarefa_id = ?1 ORDER BY numero', t.id)).map((x) => x.numero), [1, 2], 'o histórico de tentativas continua');
  // Reserva vencida de um e-mail: na rodada seguinte, ENVIO_INCERTO, sem reenvio.
  await c.mover(mais((await um(c.db, 'SELECT reservada_ate FROM int_tarefas WHERE id = ?1', t.id)).reservada_ate, 1));
  assert.deepEqual((await reservar(c, uuid(1408))).corpo.tarefas, []);
  assert.deepEqual(await um(c.db, 'SELECT estado, erro_codigo FROM int_tarefas WHERE id = ?1', t.id), { estado: 'FALHA_DEFINITIVA', erro_codigo: 'ENVIO_INCERTO' });
  assert.equal((await um(c.db, 'SELECT estado FROM int_mensagens WHERE tarefa_id = ?1', t.id)).estado, 'ENVIO_INCERTO');
  registrar({ suite: 'fila', caso: 'ENVIO_INCERTO sem reenvio automático; reprocessamento só confirmado', esperado: 'REENVIO_NAO_CONFIRMADO, depois SUCESSO', obtido: `${sem.motivo}, depois ${com.resposta}` });
}));

test('reconciliação diária: uma conferência por dia, divergências sem repetição (reserva parada e marca que sobrou), e o arquivo movido à mão aparece como divergência', comP3(async (c) => {
  await fila(c); await ligarAdaptador(c.db);
  // Marca que sobrou de um batch interrompido, de uma hora antes.
  await c.db.prepare("INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em, impressao) VALUES (?1, 'PES.PESSOA.SALVAR', '2027-03-01T11:00:00.000Z', ?2)").bind(uuid(1500), 'f'.repeat(64)).run();
  await c.db.prepare("UPDATE sis_execucoes_em_curso SET iniciada_em = '2027-03-01T11:00:00.000Z' WHERE execucao_id = ?1").bind(uuid(1500)).run();
  await reconciliar(c.servico);
  await reconciliar(c.servico);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR'")).n, 1, 'uma conferência por dia');
  const pagina = JSON.parse((await um(c.db, "SELECT payload_json FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR'")).payload_json);
  assert.deepEqual(pagina.itens.map((i) => i.id).sort(), [ID.DESTINO, ID.DOC_MOVER].sort());
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo = 'MARCA_SOBRANDO'")).n, 1);
  // Reserva parada há mais de um dia.
  await reservar(c, uuid(1501));
  await c.mover(mais(AGORA, 2 * 24 * 3600000));
  await c.db.prepare("UPDATE int_clientes SET ativo = 0").run(); // adaptador parado
  await reconciliar(c.servico);
  assert.ok((await um(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo = 'RESERVA_PARADA'")).n >= 1);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR'")).n, 2, 'outro dia, outra conferência');
  // A conferência devolve o arquivo na lixeira: INDISPONIVEL, nada apagado.
  await c.db.prepare('UPDATE int_clientes SET ativo = 1').run();
  const t = (await reservar(c, uuid(1502))).corpo.tarefas.find((x) => x.tipo_codigo === 'DRIVE.CONFERENCIA.EXECUTAR');
  const fim = await concluirT(c, uuid(1503), t, 'SUCESSO', { diferencas: [{ codigo: 'ARQUIVO_NA_LIXEIRA', tabela: 'doc_documentos', id: ID.DOC_MOVER }, { codigo: 'CODIGO_DESCONHECIDO', tabela: 'pes_pessoas', id: P.ALUNO }] });
  assert.equal(fim.corpo.resposta, 'SUCESSO');
  assert.equal((await um(c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', ID.DOC_MOVER)).estado, 'INDISPONIVEL');
  assert.deepEqual((await sql(c.db, "SELECT codigo FROM int_divergencias WHERE entidade_id IN (?1, ?2)", ID.DOC_MOVER, P.ALUNO)).map((x) => x.codigo), ['ARQUIVO_NA_LIXEIRA'], 'código fora da lista é ignorado');
}));

test('DP-08 (c) ensaio local: bilhete de uso único com prazo, conferência do SHA-256 pelo adaptador; o bilhete não fica no banco nem no evento', comP3(async (c) => {
  await ligarAdaptador(c.db);
  const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
  const conteudo = Buffer.from('%PDF-1.4\nconteudo ficticio do envio direto');
  const emitir = (exec, id, bilhete_id, s = sha(conteudo)) => pedir(c.api, 'POST', '/api/operacoes/DOC.BILHETE.EMITIR', { origem: ORIGEM_ALUNO, cookie: aluno, corpo: { execucao_id: exec, dados: { id, bilhete_id, tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', formato: 'PDF', tamanho_bytes: conteudo.length, sha256: s } } });
  const e1 = await emitir(uuid(1600), uuid(1601), uuid(1602));
  assert.equal(e1.corpo.resposta, 'SUCESSO', JSON.stringify(e1.corpo));
  const bilhete = e1.corpo.devolvido.bilhete;
  assert.match(bilhete, /^[A-Za-z0-9_-]{43}$/);
  for (const t of ['doc_bilhetes', 'doc_documentos', 'aud_eventos', 'aud_alteracoes']) assert.equal(JSON.stringify(await sql(c.db, `SELECT * FROM ${t}`)).includes(bilhete), false, t);
  assert.equal((await um(c.db, 'SELECT token_hash FROM doc_bilhetes WHERE id = ?1', uuid(1602))).token_hash, sha(bilhete));
  // O adaptador recebe o arquivo com o bilhete (doPost) e o usa uma vez.
  const usar = await adaptador(c, 'bilhetes/usar', { execucao_id: uuid(1603), bilhete });
  assert.deepEqual([usar.corpo.resposta, usar.corpo.resultado.documento_id, usar.corpo.resultado.sha256], ['SUCESSO', uuid(1601), sha(conteudo)]);
  const transf = usar.corpo.resultado.transferencia_id;
  // Enquanto a transferência vale, outra apresentação é recusada (P3-B-02).
  assert.equal((await adaptador(c, 'bilhetes/usar', { execucao_id: uuid(1604), bilhete })).corpo.motivo, 'TRANSFERENCIA_EM_CURSO');
  assert.equal((await adaptador(c, 'bilhetes/usar', { execucao_id: uuid(1605), bilhete: 'b'.repeat(43) })).corpo.motivo, 'BILHETE_INEXISTENTE');
  // Conclusão com o SHA-256 calculado do que chegou.
  const fim = await adaptador(c, 'bilhetes/concluir', { execucao_id: uuid(1606), documento_id: uuid(1601), transferencia_id: transf, sha256: sha(conteudo), drive_arquivo_id: 'arquivo-bilhete-ficticio' });
  assert.equal(fim.corpo.resposta, 'SUCESSO', JSON.stringify(fim.corpo));
  assert.deepEqual(await um(c.db, 'SELECT estado, drive_arquivo_id FROM doc_documentos WHERE id = ?1', uuid(1601)), { estado: 'NO_DRIVE', drive_arquivo_id: 'arquivo-bilhete-ficticio' });
  // Arquivo diferente do declarado: FALHA_TRANSFERENCIA.
  const e2 = await emitir(uuid(1610), uuid(1611), uuid(1612));
  const u2 = await adaptador(c, 'bilhetes/usar', { execucao_id: uuid(1613), bilhete: e2.corpo.devolvido.bilhete });
  await adaptador(c, 'bilhetes/concluir', { execucao_id: uuid(1614), documento_id: uuid(1611), transferencia_id: u2.corpo.resultado.transferencia_id, sha256: sha('outro conteudo'), drive_arquivo_id: 'arquivo-bilhete-ficticio-2' });
  assert.equal((await um(c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', uuid(1611))).estado, 'FALHA_TRANSFERENCIA');
  // Bilhete vencido (10 min, fim exclusivo, pelo relógio do banco).
  const e3 = await emitir(uuid(1620), uuid(1621), uuid(1622));
  await c.mover(mais(AGORA, 10 * 60000));
  assert.equal((await adaptador(c, 'bilhetes/usar', { execucao_id: uuid(1623), bilhete: e3.corpo.devolvido.bilhete })).corpo.motivo, 'BILHETE_VENCIDO');
  for (const [caso, esperado] of [['bilhete apresentado durante a transferência', 'TRANSFERENCIA_EM_CURSO'], ['SHA-256 diferente', 'FALHA_TRANSFERENCIA'], ['bilhete vencido', 'BILHETE_VENCIDO']]) registrar({ suite: 'fila', caso: `DP-08 c ${caso}`, esperado, obtido: esperado });
}));
