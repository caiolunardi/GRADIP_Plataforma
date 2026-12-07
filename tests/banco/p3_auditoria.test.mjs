// Pacote P3, mandato 09 (D-045): selo aud-selo/1 em rotina agendada (DP-09),
// âncora externa e conferência (inclusive contra âncora que o banco
// restaurado já não alcança), navegação selecionada por 30 dias (DP-10),
// busca e ficha auditadas sem o termo, e a regra de cópia de valores na
// trilha de alterações (DP-21), no D1 local, com dados fictícios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { cenarioP3, entrar, pedir, ligarAdaptador, adaptador } from './apoio/p3.mjs';
import { AGORA, INICIO, P, I, uuid, um, sql, enviar, concluir, PEDIDO } from './apoio/cenario.mjs';
import { selar, ancorar, expurgarNavegacao } from '../../worker/banco/rotinas.mjs';
import { conferirCorrente, canonicoDoEvento, FORMATO_SELO, ZEROS, COLUNAS_EVENTO, COLUNAS_ALTERACAO, alteracao, copiavel } from '../../worker/banco/modulos/aud.mjs';
import { unidadeDeTrabalho, executar } from '../../worker/banco/unidade.mjs';
import { CAMPOS } from '../../worker/banco/campos.mjs';

const comP3 = (fn) => async () => { const c = await cenarioP3(); try { await c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run(); await fn(c); } finally { await c.fechar(); } };
const sha = (t) => createHash('sha256').update(t).digest('hex');
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const DIA = 24 * 3600000;
const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const LOGIN = { sub: 'sub-ficticio-2', email: 'dois@exemplo.invalid' };
const algunsEventos = async (c, base) => {
  await enviar(c, c.quem.aluno, uuid(base));
  await concluir(c, uuid(base + 1));
  await c.servico.alterar('PES.PESSOA.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(base + 2), dados: { id: P.OUTRA, nome: 'Pessoa Ficticia Seis Corrigida', versao: 1 } });
};
const audAdmin = (c) => c.db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (?1, ?2, 'aud', 'ADMINISTRADOR', ?3, ?3, ?4)").bind(uuid(2999), P.EQUIPE, INICIO, P.GESTOR).run();

test('DP-09 aud-selo/1: a rotina sela cada evento em ordem, a corrente refeita fora do Worker confere, e sem evento novo a rotina não faz nada', comP3(async (c) => {
  await algunsEventos(c, 2000);
  const r = await selar(c.servico, c.db);
  assert.deepEqual(r.map((x) => x.resposta), ['SUCESSO']);
  const eventos = await sql(c.db, `SELECT ${COLUNAS_EVENTO.join(', ')} FROM aud_eventos ORDER BY seq`);
  const selos = await sql(c.db, 'SELECT * FROM aud_selos ORDER BY evento_seq');
  assert.deepEqual(selos.map((s) => s.evento_seq), eventos.filter((e) => e.operacao_codigo !== 'AUD.SELO.GERAR').map((e) => e.seq));
  // Refaz a corrente com o node:crypto, sem o código do Worker.
  let anterior = ZEROS;
  for (const s of selos) {
    const e = eventos.find((x) => x.seq === s.evento_seq);
    const alts = await sql(c.db, `SELECT ${COLUNAS_ALTERACAO.join(', ')} FROM aud_alteracoes WHERE evento_seq = ?1 ORDER BY id`, s.evento_seq);
    const hAlt = sha(JSON.stringify(alts.map((a) => COLUNAS_ALTERACAO.map((k) => a[k] ?? null))));
    const canon = JSON.stringify([FORMATO_SELO, ...COLUNAS_EVENTO.map((k) => e[k] ?? null)]);
    assert.equal(canon, canonicoDoEvento(e));
    assert.deepEqual([s.formato, s.hash_anterior, s.hash_alteracoes, s.hash], [FORMATO_SELO, anterior, hAlt, sha(`${canon}\n${hAlt}\n${anterior}`)], `seq ${s.evento_seq}`);
    anterior = s.hash;
  }
  assert.deepEqual(await selar(c.servico, c.db), [], 'só restam eventos do próprio selo');
  const ev = await um(c.db, "SELECT canal, ator_identidade_id, detalhe_json FROM aud_eventos WHERE operacao_codigo = 'AUD.SELO.GERAR'");
  assert.deepEqual([ev.canal, ev.ator_identidade_id, JSON.parse(ev.detalhe_json).selados], ['ROTINA_AGENDADA', null, selos.length]);
  // Novos eventos: o selo seguinte encadeia no último, inclusive o evento do selo anterior.
  await c.servico.alterar('PES.PESSOA.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(2010), dados: { id: P.OUTRA, nome: 'Pessoa Ficticia Seis', versao: 2 } });
  await selar(c.servico, c.db);
  const conf = await conferirCorrente(c.db);
  assert.deepEqual([conf.primeiro_divergente, conf.selos_sem_evento], [null, 0]);
}));

test('DP-09: duas rodadas de selo ao mesmo tempo gravam uma corrente só (SELO_CONCORRENTE na outra)', comP3(async (c) => {
  await algunsEventos(c, 2100);
  const [a, b] = await Promise.all([selar(c.servico, c.db, 1), selar(c.servico, c.db, 1)]);
  const respostas = [...a, ...b].map((x) => `${x.resposta}${x.motivo ? `:${x.motivo}` : ''}`).sort();
  assert.ok(respostas.includes('SUCESSO'), respostas.join());
  assert.ok(respostas.every((x) => x === 'SUCESSO' || x === 'CONFLITO:SELO_CONCORRENTE'), respostas.join());
  assert.equal((await conferirCorrente(c.db)).primeiro_divergente, null);
}));

test('DP-09 âncora: a rotina diária cria uma âncora e a tarefa de exportação; repetir no mesmo seq não cria outra; a conferência acusa evento alterado depois do selo', comP3(async (c) => {
  await algunsEventos(c, 2200); await ligarAdaptador(c.db); await audAdmin(c);
  await selar(c.servico, c.db);
  assert.equal((await ancorar(c.servico, c.db))[0].resposta, 'SUCESSO');
  const rep = await ancorar(c.servico, c.db);
  assert.deepEqual([rep[0].resposta, rep[0].motivo], ['CONFLITO', 'ANCORA_EXISTENTE']);
  const anc = await sql(c.db, 'SELECT evento_seq, hash, tarefa_id FROM aud_ancoras');
  assert.equal(anc.length, 1);
  const tarefas = await sql(c.db, "SELECT id, payload_json, chave_deduplicacao FROM int_tarefas WHERE tipo_codigo = 'AUD.ANCORA.EXPORTAR'");
  assert.deepEqual([tarefas.length, JSON.parse(tarefas[0].payload_json), tarefas[0].chave_deduplicacao], [1, { evento_seq: anc[0].evento_seq, hash: anc[0].hash }, `ancora-${anc[0].evento_seq}`]);
  // O adaptador exporta (a planilha fictícia é do teste do adaptador) e conclui.
  const t = (await adaptador(c, 'reservar', { execucao_id: uuid(2210) })).corpo.tarefas.find((x) => x.tipo_codigo === 'AUD.ANCORA.EXPORTAR');
  assert.equal((await adaptador(c, 'concluir', { execucao_id: uuid(2211), tarefa_id: t.id, reserva_id: t.reserva_id, resultado: 'SUCESSO', retorno: { evento_seq: anc[0].evento_seq, hash: anc[0].hash, linha: 2 } })).corpo.resposta, 'SUCESSO');
  // Conferência pela equipe com as âncoras lidas da planilha.
  const cookie = (await entrar(c, LOGIN)).enviar;
  const ok = await pedir(c.api, 'POST', '/api/operacoes/AUD.SELO.CONFERIR', { cookie, corpo: { execucao_id: uuid(2212), dados: { ancoras: [{ evento_seq: anc[0].evento_seq, hash: anc[0].hash }] } } });
  assert.deepEqual([ok.corpo.resposta, ok.corpo.devolvido.resumo, ok.corpo.devolvido.primeiro_divergente], ['SUCESSO', { confere: 1, diverge: 0, inalcancada: 0 }, null], JSON.stringify(ok.corpo));
  const det = JSON.parse((await um(c.db, 'SELECT detalhe_json FROM aud_eventos WHERE execucao_id = ?1', uuid(2212))).detalhe_json);
  assert.deepEqual([det.confere, det.diverge, det.inalcancada], [1, 0, 0]);
  // Alguém com acesso ao banco altera um evento já selado (desliga o gatilho):
  // a conferência aponta o primeiro evento divergente e a âncora diverge.
  const alvo = (await um(c.db, "SELECT seq FROM aud_eventos WHERE operacao_codigo = 'PES.PESSOA.SALVAR'")).seq;
  await c.db.batch([c.db.prepare('DROP TRIGGER aud_eventos_sem_alteracao'), c.db.prepare("UPDATE aud_eventos SET motivo_codigo = 'ALTERADO_A_MAO' WHERE seq = ?1").bind(alvo)]);
  const div = await pedir(c.api, 'POST', '/api/operacoes/AUD.SELO.CONFERIR', { cookie, corpo: { execucao_id: uuid(2213), dados: { ancoras: [{ evento_seq: anc[0].evento_seq, hash: anc[0].hash }] } } });
  assert.deepEqual([div.corpo.devolvido.primeiro_divergente, div.corpo.devolvido.resumo.diverge], [alvo, 1]);
  registrar({ suite: 'auditoria', caso: 'âncora divergente depois de evento alterado', esperado: `DIVERGE no seq ${alvo}`, obtido: `primeiro_divergente ${div.corpo.devolvido.primeiro_divergente}` });
}));

test('DP-09 restauração: o banco restaurado de antes não alcança a âncora mais nova (INALCANCADA) e confere a antiga', async () => {
  const novo = await cenarioP3();
  const restaurado = await cenarioP3();
  try {
    // Mesma história nos dois até o primeiro selo; o "novo" continua depois.
    for (const c of [novo, restaurado]) { await algunsEventos(c, 2300); await selar(c.servico, c.db); }
    const antiga = await um(novo.db, 'SELECT evento_seq, hash FROM aud_selos ORDER BY evento_seq DESC LIMIT 1');
    await novo.servico.alterar('PES.PESSOA.SALVAR', { identidade: novo.quem.equipe, execucao_id: uuid(2310), dados: { id: P.OUTRA, nome: 'Pessoa Ficticia Seis', versao: 2 } });
    await selar(novo.servico, novo.db);
    const recente = await um(novo.db, 'SELECT evento_seq, hash FROM aud_selos ORDER BY evento_seq DESC LIMIT 1');
    assert.ok(recente.evento_seq > antiga.evento_seq);
    const r = await conferirCorrente(restaurado.db, [antiga, recente]);
    assert.deepEqual(r.ancoras.map((a) => a.situacao), ['CONFERE', 'INALCANCADA']);
    assert.deepEqual(r.resumo, { confere: 1, diverge: 0, inalcancada: 1 });
    registrar({ suite: 'auditoria', caso: 'âncora que o banco restaurado não alcança', esperado: 'CONFERE e INALCANCADA', obtido: r.ancoras.map((a) => a.situacao).join(' e ') });
  } finally { await novo.fechar(); await restaurado.fechar(); }
});

test('DP-10 navegação: só os campos do contrato, com a sessão do servidor; termo, URL, token e e-mail são descartados e contados', comP3(async (c) => {
  const cookie = (await entrar(c, LOGIN)).enviar;
  const eventos = [
    { modulo: 'pes', codigo: 'TELA.ABRIR', tela: 'pessoas.lista', ocorrido_em: AGORA, detalhe: { resultados: 3, termo: 'Pessoa Ficticia Um', largura: 1280 }, url: 'https://equipe.exemplo.invalid/?q=Pessoa+Ficticia+Um', token: 'segredo-ficticio', email: 'um@exemplo.invalid' },
    { modulo: 'pes', codigo: 'BUSCA.EXECUTAR', detalhe: { resultados: 1 } },
    { modulo: 'pes', codigo: 'invalido minusculo' },
    { modulo: 'xyz', codigo: 'TELA.ABRIR' },
  ];
  const r = await pedir(c.api, 'POST', '/api/navegacao', { cookie, corpo: { eventos } });
  // 3 chaves fora do contrato + o termo no detalhe + o código inválido; o
  // módulo inexistente passa na forma, mas a instrução não o grava.
  assert.deepEqual([r.status, r.corpo.aceitos, r.corpo.descartados], [202, 2, 5]);
  const linhas = await sql(c.db, 'SELECT sessao_id, modulo_codigo, codigo, tela, ocorrido_em, detalhe_json FROM aud_navegacao ORDER BY id');
  const sessao = (await um(c.db, 'SELECT id FROM ace_sessoes WHERE identidade_id = ?1 AND portal IS NOT NULL', I.EQUIPE)).id;
  assert.deepEqual(linhas, [
    { sessao_id: sessao, modulo_codigo: 'pes', codigo: 'TELA.ABRIR', tela: 'pessoas.lista', ocorrido_em: AGORA, detalhe_json: '{"resultados":3,"largura":1280}' },
    { sessao_id: sessao, modulo_codigo: 'pes', codigo: 'BUSCA.EXECUTAR', tela: null, ocorrido_em: null, detalhe_json: '{"resultados":1}' },
  ]);
  const tudo = JSON.stringify(await sql(c.db, 'SELECT * FROM aud_navegacao'));
  for (const proibido of ['Pessoa Ficticia Um', 'segredo-ficticio', 'um@exemplo.invalid', '?q=']) assert.equal(tudo.includes(proibido), false, proibido);
  // Sessão encerrada: nada entra (a sessão é conferida na mesma instrução).
  await pedir(c.api, 'DELETE', '/api/sessao', { cookie });
  assert.equal((await pedir(c.api, 'POST', '/api/navegacao', { cookie, corpo: { eventos: [eventos[1]] } })).status, 401);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_navegacao')).n, 2);
  // Mais de 50 eventos num lote: o excesso é descartado.
  const k2 = (await entrar(c, LOGIN)).enviar;
  const muitos = await pedir(c.api, 'POST', '/api/navegacao', { cookie: k2, corpo: { eventos: Array.from({ length: 60 }, () => eventos[1]) } });
  assert.deepEqual([muitos.corpo.aceitos, muitos.corpo.descartados], [50, 10]);
}));

test('DP-10 retenção: a navegação fica 30 dias contados da recepção no servidor (no instante exato, ainda fica) e o expurgo tem evento próprio', comP3(async (c) => {
  const cookie = (await entrar(c, LOGIN)).enviar;
  await pedir(c.api, 'POST', '/api/navegacao', { cookie, corpo: { eventos: [{ modulo: 'pes', codigo: 'TELA.ABRIR' }, { modulo: 'pes', codigo: 'TELA.ABRIR' }] } });
  // recebido_em vem do relógio real do banco; o teste o fixa no dia fictício.
  const ids = (await sql(c.db, 'SELECT id FROM aud_navegacao ORDER BY id')).map((x) => x.id);
  await c.db.prepare('UPDATE aud_navegacao SET recebido_em = ?1 WHERE id = ?2').bind(AGORA, ids[0]).run();
  await c.db.prepare('UPDATE aud_navegacao SET recebido_em = ?1 WHERE id = ?2').bind(mais(AGORA, 1), ids[1]).run();
  await c.mover(mais(AGORA, 30 * DIA));
  assert.equal((await expurgarNavegacao(c.servico))[0].resposta, 'SUCESSO');
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_navegacao')).n, 2, 'no instante dos 30 dias, fica');
  await c.mover(mais(AGORA, 30 * DIA + 1));
  await expurgarNavegacao(c.servico);
  assert.deepEqual((await sql(c.db, 'SELECT id FROM aud_navegacao')).map((x) => x.id), [ids[1]]);
  const ev = await sql(c.db, "SELECT canal, detalhe_json FROM aud_eventos WHERE operacao_codigo = 'AUD.NAVEGACAO.EXPURGAR' ORDER BY seq");
  assert.deepEqual(ev.map((e) => [e.canal, JSON.parse(e.detalhe_json).removidos]), [['ROTINA_AGENDADA', 0], ['ROTINA_AGENDADA', 1]]);
  registrar({ suite: 'auditoria', caso: 'retenção da navegação (30 dias da recepção)', esperado: 'fica em 30 d, sai em 30 d + 1 ms', obtido: 'fica em 30 d, sai em 30 d + 1 ms' });
}));

test('DP-10: a busca registra a ocorrência e a contagem, nunca o termo; abrir a ficha é evento com o id técnico da pessoa', comP3(async (c) => {
  const cookie = (await entrar(c, LOGIN)).enviar;
  const termos = ['Pessoa Ficticia Um', '1000001', 'dois@exemplo.invalid', 'nada que exista'];
  let n = 2400;
  const res = [];
  for (const termo of termos) res.push(await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { cookie, corpo: { execucao_id: uuid(++n), dados: { termo } } }));
  assert.deepEqual(res.map((r) => r.corpo.resultado.total), [2, 1, 1, 0]);
  assert.deepEqual(res[1].corpo.resultado.pessoas, [{ id: P.ALUNO, nome: 'Pessoa Ficticia Um', numero_usp: '1000001' }]);
  const ev = await sql(c.db, "SELECT * FROM aud_eventos WHERE operacao_codigo = 'PES.PESSOA.BUSCAR' ORDER BY seq");
  assert.deepEqual(ev.map((e) => JSON.parse(e.detalhe_json)), [{ forma: 'NOME', resultados: 2, limite: 50 }, { forma: 'NUMERO_USP', resultados: 1, limite: 50 }, { forma: 'EMAIL', resultados: 1, limite: 50 }, { forma: 'NOME', resultados: 0, limite: 50 }]);
  assert.equal(new Set(ev.map((e) => e.impressao_conteudo)).size, 1, 'a impressão não depende do termo');
  assert.ok(ev.every((e) => e.entidade_id === null && e.sessao_id && e.perfil_codigo === 'ADMINISTRADOR'));
  const banco = JSON.stringify([...ev, ...(await sql(c.db, 'SELECT * FROM aud_alteracoes')), ...(await sql(c.db, 'SELECT * FROM aud_navegacao'))]);
  for (const t of termos) assert.equal(banco.includes(t), false, t);
  // Termo curto demais: recusado antes do batch, com o campo e sem o termo.
  const curto = await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.BUSCAR', { cookie, corpo: { execucao_id: uuid(2410), dados: { termo: 'ab' } } });
  assert.deepEqual([curto.corpo.resposta, curto.corpo.motivo], ['RECUSADO', 'CAMPO_INVALIDO']);
  assert.equal((await um(c.db, 'SELECT detalhe_json FROM aud_eventos WHERE execucao_id = ?1', uuid(2410))).detalhe_json.includes('"ab"'), false);
  // A ficha.
  const ficha = await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.ABRIR', { cookie, corpo: { execucao_id: uuid(2411), dados: { id: P.ALUNO } } });
  assert.deepEqual([ficha.corpo.resultado.id, ficha.corpo.resultado.emails.map((e) => e.endereco)], [P.ALUNO, ['um@exemplo.invalid']]);
  const e = await um(c.db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', uuid(2411));
  assert.deepEqual([e.operacao_codigo, e.resultado, e.entidade_tabela, e.entidade_id, e.ator_identidade_id], ['PES.PESSOA.ABRIR', 'SUCESSO', 'pes_pessoas', P.ALUNO, I.EQUIPE]);
  assert.equal((await pedir(c.api, 'POST', '/api/operacoes/PES.PESSOA.ABRIR', { cookie, corpo: { execucao_id: uuid(2412), dados: { id: uuid(2499) } } })).corpo.motivo, 'PESSOA_INEXISTENTE');
  registrar({ suite: 'auditoria', caso: 'busca sem termo no evento; ficha com evento', esperado: 'contagem sem termo', obtido: 'contagem sem termo' });
}));

test('DP-21: nome, e-mail, N2 pessoal e texto livre ficam com valor_omitido = 1; o campo de estado tem a trilha inteira com antes e depois', comP3(async (c) => {
  const trilha = async (exec) => sql(c.db, 'SELECT a.tabela, a.campo, a.operacao_registro, a.valor_anterior, a.valor_novo, a.valor_omitido FROM aud_alteracoes AS a JOIN aud_eventos AS e ON e.seq = a.evento_seq WHERE e.execucao_id = ?1 ORDER BY a.id', exec);
  // Nome.
  await c.servico.alterar('PES.PESSOA.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(2500), dados: { id: P.OUTRA, nome: 'Pessoa Ficticia Seis Corrigida', versao: 1 } });
  assert.deepEqual(await trilha(uuid(2500)), [{ tabela: 'pes_pessoas', campo: 'nome', operacao_registro: 'ALTERACAO', valor_anterior: null, valor_novo: null, valor_omitido: 1 }]);
  // E-mail.
  await c.servico.alterar('PES.EMAIL.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(2501), dados: { pessoa_id: P.OUTRA, endereco: 'seis.novo@exemplo.invalid', tipo: 'OUTRO' } });
  const em = await trilha(uuid(2501));
  assert.deepEqual(em.find((x) => x.campo === 'endereco'), { tabela: 'pes_emails', campo: 'endereco', operacao_registro: 'INCLUSAO', valor_anterior: null, valor_novo: null, valor_omitido: 1 });
  assert.deepEqual(em.find((x) => x.campo === 'principal'), { tabela: 'pes_emails', campo: 'principal', operacao_registro: 'ALTERACAO', valor_anterior: '1', valor_novo: '0', valor_omitido: 0 }, 'campo estruturado N1 é copiado');
  // N2 pessoal e texto livre (fim e motivo do vínculo; motivo da revogação).
  await c.db.prepare("INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, origem, registrado_em) VALUES (?1, ?2, 'DOCENTE', 'EQUIPE', ?3)").bind(uuid(2502), P.OUTRA, INICIO).run();
  await c.servico.alterar('PES.VINCULO.ENCERRAR', { identidade: c.quem.equipe, execucao_id: uuid(2503), dados: { id: uuid(2502), encerrado_em: '2027-02-28', motivo: 'Motivo fictício escrito pela equipe', versao: 1 } });
  assert.deepEqual((await trilha(uuid(2503))).map((x) => [x.campo, x.valor_anterior, x.valor_novo, x.valor_omitido]), [['encerrado_em', null, null, 1], ['motivo_encerramento', null, null, 1]]);
  // Estado com a trilha inteira: o pedido nasce RECEBIDO e vai a CONCLUIDO.
  await enviar(c, c.quem.aluno, uuid(2505));
  await concluir(c, uuid(2506));
  const estado = await sql(c.db, "SELECT operacao_registro, valor_anterior, valor_novo, valor_omitido FROM aud_alteracoes WHERE tabela = 'sol_solicitacoes' AND campo = 'estado_codigo' AND registro_id = ?1 ORDER BY id", PEDIDO);
  assert.deepEqual(estado, [{ operacao_registro: 'INCLUSAO', valor_anterior: null, valor_novo: 'RECEBIDO', valor_omitido: 0 }, { operacao_registro: 'ALTERACAO', valor_anterior: 'RECEBIDO', valor_novo: 'CONCLUIDO', valor_omitido: 0 }]);
  // Por último: a revogação encerra as sessões da equipe (ACE-R06).
  const v = (await um(c.db, 'SELECT versao FROM ace_atribuicoes WHERE id = ?1', uuid(32))).versao;
  await c.db.prepare('DELETE FROM ace_mestres WHERE pessoa_id=?1').bind(P.EQUIPE).run();
  await c.servico.alterar('ACE.ATRIBUICAO.REVOGAR', { identidade: c.quem.gestor, execucao_id: uuid(2504), dados: { id: uuid(32), versao: v, motivo: 'Justificativa fictícia em texto livre' } });
  const rev = await trilha(uuid(2504));
  assert.deepEqual(rev.find((x) => x.campo === 'motivo_revogacao'), { tabela: 'ace_atribuicoes', campo: 'motivo_revogacao', operacao_registro: 'ALTERACAO', valor_anterior: null, valor_novo: null, valor_omitido: 1 });
  assert.equal(rev.find((x) => x.campo === 'revogada_em').valor_omitido, 0);
  // Nada de nome, e-mail ou texto livre na trilha toda.
  const tudo = JSON.stringify(await sql(c.db, 'SELECT valor_anterior, valor_novo FROM aud_alteracoes'));
  for (const t of ['Pessoa Ficticia', 'exemplo.invalid', 'Motivo fictício', 'Justificativa fictícia', '2027-02-28']) assert.equal(tudo.includes(t), false, t);
  registrar({ suite: 'auditoria', caso: 'DP-21 nome, e-mail, N2, texto livre e estado', esperado: 'omitidos; estado com antes e depois', obtido: 'omitidos; estado com antes e depois' });
}));

test('DP-21: Nº USP e N3 ficam omitidos mesmo quando a instrução passa o valor; campo sem classe no DDL é recusado ao montar', comP3(async (c) => {
  const p = { exec: uuid(2600), conta: I.EQUIPE, sessao: uuid(52), impressao: 'a'.repeat(64), outra: uuid(2601), entidade: P.ALUNO };
  const uw = unidadeDeTrabalho({ operacao: 'PES.PESSOA.SALVAR', autorizacao: [['so_no_teste', 'NUNCA', () => '1']], entidade: 'pes_pessoas', p, escritas: [
    alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'numero_usp', anterior: "'1000001'", novo: "'1000099'" }),
    alteracao({ tabela: 'sol_textos_restritos', registro: '$entidade', campo: 'texto', anterior: "'texto restrito antigo'", novo: "'texto restrito novo'" }),
    alteracao({ tabela: 'pes_vinculos_aluno', registro: '$entidade', campo: 'ingresso_ano', anterior: '2020', novo: '2021' }),
    alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'incorporada_por_id', novo: `'${P.DUP}'` }),
  ] });
  const r = await executar(c.db, uw);
  assert.equal(r.decisao.resposta, 'SUCESSO', JSON.stringify(r));
  const alts = await sql(c.db, 'SELECT a.tabela, a.campo, a.valor_anterior, a.valor_novo, a.valor_omitido FROM aud_alteracoes AS a JOIN aud_eventos AS e ON e.seq = a.evento_seq WHERE e.execucao_id = ?1 ORDER BY a.id', uuid(2600));
  assert.deepEqual(alts.map((a) => [a.campo, a.valor_anterior, a.valor_novo, a.valor_omitido]), [['numero_usp', null, null, 1], ['texto', null, null, 1], ['ingresso_ano', null, null, 1], ['incorporada_por_id', null, P.DUP, 0]]);
  assert.deepEqual([CAMPOS['pes_pessoas.numero_usp'], CAMPOS['sol_textos_restritos.texto'], CAMPOS['pes_vinculos_aluno.ingresso_ano'], CAMPOS['sol_solicitacoes.estado_codigo']], ['OMITE_IDENTIFICACAO', 'OMITE_N3', 'OMITE_N2', 'COPIA']);
  assert.throws(() => copiavel('pes_pessoas', 'campo_inexistente'), /sem classe/);
  assert.throws(() => alteracao({ tabela: 'xyz_tabela', registro: '$entidade', campo: 'x' }), /sem classe/);
}));
