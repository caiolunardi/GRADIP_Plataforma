// Matrícula dos intercambistas (B9): duas janelas, selo, trâmite e permissões.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, P, S, I, sql, um, INICIO } from './apoio/cenario.mjs';
import { seloComposto } from '../../shared/intercambio-selo.mjs';

const env = { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',mix' };
let serial = 860000;
const novo = () => uuid(++serial);
const envio = (modalidade, disciplinas, extra = {}) => ({ id: novo(), chave_envio: novo(), modalidade, disciplinas, ...extra });
async function base(t, modulos = '') {
  const c = await cenarioP3({ env: { ...env, MODULOS_HABILITADOS: env.MODULOS_HABILITADOS + modulos } });
  t.after(() => c.fechar());
  const login = await entrar(c, { sub: 'sub-ficticio-mix', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200, JSON.stringify(login.corpo));
  c.cookie = login.enviar;
  c.chamar = (codigo, dados = {}, exec = novo()) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { corpo: { execucao_id: exec, dados }, cookie: c.cookie, origem: ORIGEM_ALUNO });
  c.janela = async (servico) => { await c.db.prepare("INSERT INTO ins_janelas (id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) VALUES (?1,?2,'20271','2027-02-01T00:00:00.000Z','2027-04-01T23:59:59.999Z',?3,?3)").bind(novo(), servico, INICIO).run(); };
  c.equipe = async (perfil = 'ADMINISTRADOR') => {
    await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
    await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'mix',?3,?4,?4,?5)").bind(novo(), P.EQUIPE, perfil, INICIO, P.GESTOR).run();
    return (codigo, dados) => c.servico.alterar(codigo, { identidade: c.quem.equipe, execucao_id: novo(), dados });
  };
  return c;
}
const corpo = async (r) => { assert.equal(r.status, 200, JSON.stringify(r.corpo)); assert.equal(r.corpo.resposta, 'SUCESSO', JSON.stringify(r.corpo)); return r.corpo.resultado; };

test('MIX: selo composto e janelas fechadas recusam os dois tipos', async (t) => {
  assert.equal(seloComposto({ inclusao: true, exclusao: true }).statusTexto, 'Aberto para inclusão e exclusão de disciplinas');
  assert.equal(seloComposto({ inclusao: true, exclusao: false }).statusTexto, 'Aberto somente para inclusão de disciplinas');
  assert.equal(seloComposto({ inclusao: false, exclusao: true }).statusTexto, 'Aberto somente para exclusão de disciplinas');
  assert.equal(seloComposto({ inclusao: false, exclusao: false }).statusTexto, 'Fechado para inclusão e exclusão de disciplinas');
  assert.equal(seloComposto({}).aberto, false);
  const c = await base(t);
  const consulta = await corpo(await c.chamar('MIX.FORMULARIO.CONSULTAR'));
  assert.equal(consulta.selo.statusTexto, 'Fechado para inclusão e exclusão de disciplinas');
  assert.equal(consulta.selo.statusTextoEn, 'Closed for course inclusion and removal');
  assert.equal(consulta.email, 'um@exemplo.invalid');
  const fechado = await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PSA0001', turma: '1' }]));
  assert.equal(fechado.corpo.motivo, 'SERVICO_FECHADO');
  await c.janela('MIX_INC');
  const soInclusao = await corpo(await c.chamar('MIX.FORMULARIO.CONSULTAR'));
  assert.equal(soInclusao.selo.statusTexto, 'Aberto somente para inclusão de disciplinas');
  const exclusao = await c.chamar('MIX.PEDIDO.ENVIAR', envio('EXCLUSAO', [{ codigo: 'PSA0001' }]));
  assert.equal(exclusao.corpo.motivo, 'SERVICO_FECHADO');
});

test('MIX: inclusão e exclusão seguem o resultado, a conta e a decisão pendente', async (t) => {
  const c = await base(t);
  await c.janela('MIX_INC');
  await c.janela('MIX_EXC');
  const formula = await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: '=PSA0001' }]));
  assert.equal(formula.corpo.motivo, 'DISCIPLINA_INVALIDA');
  const outroEmail = await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PSA0001', turma: '1' }], { email: 'outro@exemplo.invalid' }));
  assert.equal(outroEmail.corpo.motivo, 'CAMPO_INVALIDO');
  const enviado = await corpo(await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'psa0001', turma: '1' }, { codigo: 'PSE0003', turma: '2' }])));
  assert.match(enviado.protocolo, /^INT-20271-\d{5}$/);
  const repetido = await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PSA0001', turma: '9' }]));
  assert.equal(repetido.corpo.motivo, 'DISCIPLINA_JA_SOLICITADA');
  const mensagem = await um(c.db, "SELECT m.assunto, m.corpo_texto, m.responder_para, d.endereco FROM int_mensagens AS m JOIN int_mensagem_destinatarios AS d ON d.mensagem_id = m.id WHERE m.finalidade = 'MIX.CONFIRMACAO'");
  assert.equal(mensagem.endereco, 'um@exemplo.invalid');
  assert.equal(mensagem.responder_para, 'gradip@usp.br');
  assert.match(mensagem.assunto, /Course Inclusion Request/);
  assert.match(mensagem.corpo_texto, new RegExp(enviado.protocolo));
  assert.match(mensagem.corpo_texto, /Good morning/);
  const confirmacaoEn = mensagem.corpo_texto.split('------------------------------')[1];
  assert.match(confirmacaoEn, /class 1/);
  assert.match(confirmacaoEn, /Protocol: /);
  assert.match(confirmacaoEn, /Best regards/);
  assert.doesNotMatch(confirmacaoEn, /\bturma\b/);
  assert.equal((await um(c.db, 'SELECT email_envio AS email FROM sol_solicitacoes WHERE id = ?1', enviado.id)).email, 'um@exemplo.invalid');
  const equipe = await c.equipe();
  const fila = (await equipe('MIX.PEDIDOS.LISTAR', { aba: 'INCLUSAO' })).resultado;
  assert.equal(fila.inclusao, 2);
  assert.equal(fila.inclusao_alunos, 1);
  assert.equal(fila.pedidos.length, 1);
  assert.equal(fila.pedidos[0].protocolo, enviado.protocolo);
  // O selo da Central conta pedidos (cards), não disciplinas (16/12/2026).
  const resumo = (await equipe('MIX.PEDIDOS.LISTAR', { resumo: true })).resultado;
  assert.equal(resumo.pendentes, 2);
  assert.equal(resumo.pedidos_pendentes, 1);
  const aberto = (await equipe('MIX.PEDIDO.ABRIR', { id: enviado.id })).resultado;
  const parcial = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: aberto.versao, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }, { ordem: 2, resultado: 'INDEFERIDO', motivo: 'Turma sem vagas' }] });
  assert.equal(parcial.resposta, 'SUCESSO', JSON.stringify(parcial));
  assert.equal(parcial.resultado.estado_codigo, 'CONCLUIDO');
  const deNovo = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: parcial.resultado.versao, decisoes: [{ ordem: 1, resultado: 'INDEFERIDO', motivo: 'Tentativa de sobrescrever' }] });
  assert.equal(deNovo.motivo, 'ITENS_INDISPONIVEIS');
  const aviso = await um(c.db, "SELECT corpo_texto, d.endereco FROM int_mensagens AS m JOIN int_mensagem_destinatarios AS d ON d.mensagem_id = m.id WHERE m.finalidade = 'MIX.RESULTADO'");
  assert.equal(aviso.endereco, 'um@exemplo.invalid');
  assert.match(aviso.corpo_texto, /PSA0001/);
  assert.match(aviso.corpo_texto, /Turma sem vagas/);
  assert.match(aviso.corpo_texto, /Reason: Turma sem vagas/);
  const resultadoEn = aviso.corpo_texto.split('------------------------------')[1];
  assert.match(resultadoEn, /Good morning/);
  assert.match(resultadoEn, /class 1/);
  assert.match(resultadoEn, /Protocol:/);
  assert.match(resultadoEn, /Best regards/);
  assert.doesNotMatch(resultadoEn, /\bturma\b/);
  assert.doesNotMatch(aviso.corpo_texto, /PSE0003 — turma 2\n\nAtenciosamente/);
  const depois = await corpo(await c.chamar('MIX.FORMULARIO.CONSULTAR'));
  assert.deepEqual(depois.matriculadas.map((x) => x.codigo), ['PSA0001']);
  const fora = await c.chamar('MIX.PEDIDO.ENVIAR', envio('EXCLUSAO', [{ codigo: 'PSE0003' }]));
  assert.equal(fora.corpo.motivo, 'DISCIPLINA_NAO_MATRICULADA');
  const exclusao = await corpo(await c.chamar('MIX.PEDIDO.ENVIAR', envio('EXCLUSAO', [{ codigo: 'PSA0001', turma: '1' }])));
  const abertoExc = (await equipe('MIX.PEDIDO.ABRIR', { id: exclusao.id })).resultado;
  const negada = await equipe('MIX.DECISOES.SALVAR', { id: exclusao.id, versao: abertoExc.versao, decisoes: [{ ordem: 1, resultado: 'INDEFERIDO', motivo: 'A disciplina continua necessária' }] });
  assert.equal(negada.resposta, 'SUCESSO', JSON.stringify(negada));
  const segue = await corpo(await c.chamar('MIX.FORMULARIO.CONSULTAR'));
  assert.deepEqual(segue.matriculadas.map((x) => x.codigo), ['PSA0001']);
  const alheio = await entrar(c, { sub: 'sub-ficticio-4', email: 'dup@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  const vista = await pedir(c.api, 'POST', '/api/operacoes/MIX.FORMULARIO.CONSULTAR', { corpo: { execucao_id: novo(), dados: {} }, cookie: alheio.enviar, origem: ORIGEM_ALUNO });
  assert.equal(vista.corpo.resultado.matriculadas.length, 0);
  assert.equal(vista.corpo.resultado.email, 'dup@exemplo.invalid');
});

// Entrada única "Pedidos" (24/12/2026): o intercambista acompanha no mesmo lugar.
test('MIX: o pedido aparece em Meus pedidos, com a decisão de cada disciplina, só para o dono', async (t) => {
  const c = await base(t, ',trt');
  await c.janela('MIX_INC');
  const proprios = async (dados = {}, cookie = c.cookie) => pedir(c.api, 'POST', '/api/operacoes/TRT.FORMULARIO.CONSULTAR', { corpo: { execucao_id: novo(), dados: { acompanhamento: true, ...dados } }, cookie, origem: ORIGEM_ALUNO });
  const enviado = await corpo(await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PSA0001', turma: '1' }, { codigo: 'PSE0003' }], { observacoes: 'OBSERVACAO_RESTRITA_NAO_MOSTRAR' })));
  const aberto = await corpo(await proprios({ estado: 'ABERTA' }));
  assert.equal(aberto.total, 1);
  assert.equal(aberto.pedidos[0].servico, 'MIX');
  assert.equal(aberto.pedidos[0].tipo, 'Matrícula em disciplinas / Course enrollment');
  assert.equal(aberto.pedidos[0].protocolo, enviado.protocolo);
  assert.equal(aberto.pedidos[0].ensaio, 0);
  assert.deepEqual([aberto.resumo.abertos, aberto.resumo.encerrados], [1, 0]);
  const equipe = await c.equipe();
  const ficha = (await equipe('MIX.PEDIDO.ABRIR', { id: enviado.id })).resultado;
  assert.equal((await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: ficha.versao, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }, { ordem: 2, resultado: 'INDEFERIDO', motivo: 'Turma sem vagas' }] })).resposta, 'SUCESSO');
  assert.equal((await corpo(await proprios({ estado: 'ABERTA' }))).total, 0);
  const fim = await corpo(await proprios({ estado: 'ENCERRADA', pedido_id: enviado.id }));
  assert.equal(fim.total, 1);
  assert.deepEqual([fim.resumo.abertos, fim.resumo.encerrados], [0, 1]);
  assert.deepEqual(fim.detalhe.disciplinas, [{ codigo: 'PSA0001', turma: '1', situacao: 'DEFERIDO', motivo: null }, { codigo: 'PSE0003', turma: null, situacao: 'INDEFERIDO', motivo: 'Turma sem vagas' }]);
  assert.equal(fim.detalhe.eventos[0].rotulo, 'Pedido recebido');
  assert.ok(fim.detalhe.eventos.some((e) => e.rotulo === 'Atendimento concluído'), JSON.stringify(fim.detalhe.eventos));
  assert.ok(!JSON.stringify(fim).includes('OBSERVACAO_RESTRITA'));
  const alheio = await entrar(c, { sub: 'sub-ficticio-4', email: 'dup@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal((await corpo(await proprios({}, alheio.enviar))).total, 0);
  assert.equal((await proprios({ pedido_id: enviado.id }, alheio.enviar)).status, 403);
});

test('MIX: leitor consulta e não decide; aluno não lista a fila', async (t) => {
  const c = await base(t);
  await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.LEITOR).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES (?1,?2,'mix','LEITOR',?3,?3,?4)").bind(novo(), P.LEITOR, INICIO, P.GESTOR).run();
  const leitura = await c.servico.alterar('MIX.PEDIDOS.LISTAR', { identidade: c.quem.leitor, execucao_id: novo(), dados: { resumo: true } });
  assert.equal(leitura.resposta, 'SUCESSO', JSON.stringify(leitura));
  assert.equal(leitura.resultado.servico, 'MIX');
  assert.equal(leitura.resultado.pendentes, 0);
  const negado = await c.servico.alterar('MIX.DECISOES.SALVAR', { identidade: c.quem.leitor, execucao_id: novo(), dados: { id: novo(), versao: 1, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }] } });
  assert.equal(negado.resposta, 'NEGADO');
  assert.equal(negado.motivo, 'PERFIL_SEM_OPERACAO');
  const aluno = await c.chamar('MIX.PEDIDOS.LISTAR', { aba: 'INCLUSAO' });
  assert.equal(aluno.corpo.resposta, 'NEGADO');
});

test('MIX: decisão parcial mantém o pedido pendente e a segunda versão não sobrescreve', async (t) => {
  const c = await base(t);
  await c.janela('MIX_INC');
  const enviado = await corpo(await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PST0004' }, { codigo: 'PSP0008', turma: '1' }])));
  const equipe = await c.equipe();
  const aberto = (await equipe('MIX.PEDIDO.ABRIR', { id: enviado.id })).resultado;
  const umItem = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: aberto.versao, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }] });
  assert.equal(umItem.resultado.estado_codigo, 'PENDENTE');
  const corrida = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: aberto.versao, decisoes: [{ ordem: 2, resultado: 'DEFERIDO' }] });
  assert.equal(corrida.motivo, 'VERSAO_SUPERADA');
  const atual = (await equipe('MIX.PEDIDO.ABRIR', { id: enviado.id })).resultado;
  assert.equal(atual.disciplinas.find((d) => d.ordem === 2).situacao, 'PENDENTE');
  const fecha = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: atual.versao, decisoes: [{ ordem: 2, resultado: 'DEFERIDO' }] });
  assert.equal(fecha.resultado.estado_codigo, 'CONCLUIDO');
  const quem = await um(c.db, 'SELECT decidida_por_pessoa_id AS quem FROM mix_itens WHERE solicitacao_id = ?1 AND ordem = 2', enviado.id);
  assert.equal(quem.quem, P.EQUIPE);
});

test('MIX: "Avisar o aluno por e-mail" desmarcado grava a decisão sem e-mail (16/12/2026)', async (t) => {
  const c = await base(t);
  await c.janela('MIX_INC');
  const enviado = await corpo(await c.chamar('MIX.PEDIDO.ENVIAR', envio('INCLUSAO', [{ codigo: 'PST0004' }, { codigo: 'PSP0008', turma: '1' }])));
  const equipe = await c.equipe();
  const avisos = async () => (await um(c.db, "SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = ?1 AND finalidade = 'AVISO'", enviado.id)).n;
  const aberto = (await equipe('MIX.PEDIDO.ABRIR', { id: enviado.id })).resultado;
  assert.equal((await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: aberto.versao, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }], avisar: 'nao' })).motivo, 'CAMPO_INVALIDO');
  const sem = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: aberto.versao, decisoes: [{ ordem: 1, resultado: 'DEFERIDO' }], avisar: false });
  assert.equal(sem.resposta, 'SUCESSO', JSON.stringify(sem));
  assert.equal(sem.resultado.avisos, 0);
  assert.equal(await avisos(), 0);
  const com = await equipe('MIX.DECISOES.SALVAR', { id: enviado.id, versao: sem.resultado.versao, decisoes: [{ ordem: 2, resultado: 'INDEFERIDO', motivo: 'Turma sem vagas' }], avisar: true });
  assert.equal(com.resultado.estado_codigo, 'CONCLUIDO');
  assert.equal(await avisos(), 1);
});
