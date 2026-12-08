// Regras do núcleo marcadas P2 (REGRAS_DE_NEGOCIO.md) e as decisões de
// cadastro da D-041 (DP-07, DP-22, DP-23, DP-26), no D1 local, com dados
// fictícios. O ID da regra está no nome de cada teste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario, uuid, P, I, S, A, AGORA, PEDIDO, CURSO, JANELA, enviar, concluir, evento, pedido, retrato, relogio, sql, um, falha } from './apoio/cenario.mjs';
import { servicosParaAluno } from '../../worker/banco/modulos/ins.mjs';
import { propriosDaConta } from '../../worker/banco/modulos/sol.mjs';
import { sha256Hex } from '../../worker/banco/impressao.mjs';

const comCenario = (fn) => async () => { const c = await cenario(); try { await fn(c); } finally { await c.fechar(); } };
const mestre = (c) => c.db.prepare('INSERT INTO ace_mestres (pessoa_id, identidade_id, registrada_em) VALUES (?1, ?2, ?3)').bind(P.EQUIPE, I.EQUIPE, AGORA).run();
// Para os testes que movem o relógio para longe do dia fictício: sessões que valem até 2031.
const sessoesLongas = (c) => c.db.prepare("UPDATE ace_sessoes SET expira_em = '2031-01-01T00:00:00.000Z'").run();
const alterar = (c, codigo, quem, exec, dados, opcoes) => c.servico.alterar(codigo, { identidade: quem, execucao_id: exec, dados }, opcoes);
const pdf = (texto = 'ficticio') => Buffer.from(`%PDF-1.4\n${texto}`).toString('base64');
const png = () => Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]).toString('base64');
const jpeg = () => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');

// ---------------------------------------------------------------- ins
test('INS-R02: janela inclusiva nas duas pontas, no instante da decisão', comCenario(async (c) => {
  await sessoesLongas(c);
  const casos = [['2027-02-15T00:00:00.000Z', 'SUCESSO'], ['2027-03-10T23:59:00.000Z', 'SUCESSO'], ['2027-03-10T23:59:00.001Z', 'CONFLITO'], ['2027-02-14T23:59:59.999Z', 'CONFLITO']];
  for (const [i, [t, esperado]] of casos.entries()) {
    await relogio(c.db, t);
    const r = await enviar(c, c.quem.aluno, uuid(400 + i), { id: uuid(130 + i), chave_envio: `chave-ficticia-r02-${i}` });
    assert.equal(r.resposta, esperado, t);
    if (esperado === 'CONFLITO') assert.equal(r.motivo, 'SERVICO_FECHADO');
    else assert.equal(r.resultado.janela_id, JANELA);
  }
}));

test('INS-R04: serviço CONTINUO aberto enquanto ativo; SAZONAL só dentro de uma janela; inativo fecha', comCenario(async (c) => {
  await sessoesLongas(c);
  const tsx = (exec, n) => alterar(c, 'TSX.PEDIDO.ENVIAR', c.quem.aluno, exec, { id: uuid(140 + n), chave_envio: `chave-ficticia-tsx-${n}` });
  await relogio(c.db, '2030-01-01T00:00:00.000Z');
  const continuo = await tsx(uuid(410), 0);
  assert.equal(continuo.resposta, 'SUCESSO'); assert.equal(continuo.resultado.janela_id, null); assert.equal(continuo.resultado.protocolo, null);
  const sazonal = await enviar(c, c.quem.aluno, uuid(411));
  assert.deepEqual([sazonal.resposta, sazonal.motivo], ['CONFLITO', 'SERVICO_FECHADO']);
  await c.db.prepare("UPDATE ins_servicos SET ativo = 0 WHERE codigo = 'TSX_SERVICO'").run();
  assert.equal((await tsx(uuid(412), 1)).motivo, 'SERVICO_FECHADO');
}));

test('INS-R06: o envio acha a janela pelo serviço do módulo do tipo; sem serviço do módulo, o tipo não recebe', comCenario(async (c) => {
  await c.db.prepare("UPDATE ins_servicos SET modulo_codigo = NULL WHERE codigo = 'TST_SERVICO'").run();
  const r = await enviar(c, c.quem.aluno, uuid(420));
  assert.deepEqual([r.resposta, r.motivo], ['CONFLITO', 'SERVICO_FECHADO']);
}));

test('INS-R05: falha ao ler as janelas fecha o serviço na consulta do aluno', comCenario(async (c) => {
  const ok = await servicosParaAluno(c.db, AGORA);
  assert.equal(ok.leitura, 'OK');
  // B2: o serviço contínuo HAB nasce com a 0052; B4/B5: os sazonais EXC (0056) e TRP (0057) nascem fechados.
  assert.deepEqual(ok.servicos.map((s) => [s.codigo, s.aberto]), [['BUSP', false], ['EXC', false], ['HAB', true], ['MIX_EXC', false], ['MIX_INC', false], ['TRP', false], ['TST_SERVICO', true], ['TSX_SERVICO', true]]);
  assert.equal((await servicosParaAluno(c.db, '2030-01-01T00:00:00.000Z')).servicos.find((s) => s.codigo === 'TST_SERVICO').aberto, false);
  const quebrado = { prepare: () => { throw new Error('D1 indisponível (simulado)'); } };
  assert.deepEqual(await servicosParaAluno(quebrado, AGORA), { leitura: 'FALHOU', servicos: [] });
  await c.db.prepare('ALTER TABLE ins_janelas RENAME TO ins_janelas_fora').run();
  assert.deepEqual(await servicosParaAluno(c.db, AGORA), { leitura: 'FALHOU', servicos: [] });
}));

test('DP-07 D-041: código da habilitação com quatro dígitos, como texto; número ou forma curta é recusado', comCenario(async (c) => {
  const hab = (exec, n, codigo) => alterar(c, 'INS.HABILITACAO.SALVAR', c.quem.equipe, exec, { id: uuid(150 + n), curso_id: CURSO, codigo_jupiter: codigo, nome: 'Habilitação fictícia', nome_curto: 'Fictícia' });
  const a = await hab(uuid(430), 0, '0100');
  assert.equal(a.resposta, 'SUCESSO'); assert.deepEqual([a.resultado.codigo_jupiter, a.resultado.tipo], ['0100', 'text']);
  for (const [n, ruim] of [[1, '100'], [2, 100], [3, '01000'], [4, '01a0'], [5, 0]]) {
    const r = await hab(uuid(431 + n), n, ruim);
    assert.deepEqual([r.resposta, r.motivo], ['RECUSADO', 'HABILITACAO_CODIGO_INVALIDO'], String(ruim));
  }
  const repetido = await hab(uuid(440), 6, '0100');
  assert.deepEqual([repetido.resposta, repetido.motivo], ['CONFLITO', 'HABILITACAO_CODIGO_EM_USO']);
  assert.equal((await hab(uuid(441), 7, null)).resposta, 'SUCESSO');
  assert.match(await falha(c.db, `INSERT INTO ins_habilitacoes (id, curso_id, codigo_jupiter, nome, nome_curto, criada_em) VALUES ('${uuid(159)}', '${CURSO}', '200', 'Hab', 'Hab', '${AGORA}')`), /CHECK/);
}));

// ---------------------------------------------------------------- pes
test('DP-22 D-041: um vínculo ativo por pessoa e por tipo; outro tipo e, depois do encerramento, o mesmo tipo são aceitos', comCenario(async (c) => {
  await mestre(c);
  const vinc = (exec, n, tipo) => alterar(c, 'PES.VINCULO.SALVAR', c.quem.equipe, exec, { id: uuid(160 + n), pessoa_id: P.ALUNO, tipo_codigo: tipo, inicio: '2027-02-01' });
  assert.equal((await vinc(uuid(450), 0, 'ALUNO')).resposta, 'SUCESSO');
  const dup = await vinc(uuid(451), 1, 'ALUNO');
  assert.deepEqual([dup.resposta, dup.motivo], ['CONFLITO', 'VINCULO_ATIVO_EXISTENTE']);
  assert.equal((await vinc(uuid(452), 2, 'DOCENTE')).resposta, 'SUCESSO');
  assert.equal((await alterar(c, 'PES.VINCULO.ENCERRAR', c.quem.equipe, uuid(453), { id: uuid(160), encerrado_em: '2027-02-28', motivo: 'Encerramento fictício', versao: 1 })).resposta, 'SUCESSO');
  assert.equal((await vinc(uuid(454), 3, 'ALUNO')).resposta, 'SUCESSO');
  assert.match(await falha(c.db, `INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, origem, registrado_em) VALUES ('${uuid(169)}', '${P.ALUNO}', 'ALUNO', 'EQUIPE', '${AGORA}')`), /UNIQUE/);
}));

test('DP-23 D-041 PES-R02 AUD-R04: um titular por endereço; o novo principal conserva o anterior como secundário; o endereço não vai à auditoria', comCenario(async (c) => {
  await mestre(c);
  const r = await alterar(c, 'PES.EMAIL.SALVAR', c.quem.equipe, uuid(460), { pessoa_id: P.ALUNO, endereco: ' Novo@Exemplo.INVALID ', tipo: 'OUTRO' });
  assert.equal(r.resposta, 'SUCESSO');
  assert.deepEqual(r.resultado.emails, [{ endereco: 'novo@exemplo.invalid', principal: 1 }, { endereco: 'um@exemplo.invalid', principal: 0 }]);
  const outra = await alterar(c, 'PES.EMAIL.SALVAR', c.quem.equipe, uuid(461), { pessoa_id: P.ALUNO, endereco: 'seis@exemplo.invalid', tipo: 'OUTRO' });
  assert.deepEqual([outra.resposta, outra.motivo], ['CONFLITO', 'EMAIL_DE_OUTRA_PESSOA']);
  const volta = await alterar(c, 'PES.EMAIL.SALVAR', c.quem.equipe, uuid(462), { pessoa_id: P.ALUNO, endereco: 'um@exemplo.invalid', tipo: 'INSTITUCIONAL' });
  assert.deepEqual(volta.resultado.emails, [{ endereco: 'novo@exemplo.invalid', principal: 0 }, { endereco: 'um@exemplo.invalid', principal: 1 }]);
  const omit = await sql(c.db, "SELECT valor_anterior, valor_novo, valor_omitido FROM aud_alteracoes WHERE tabela = 'pes_emails' AND campo = 'endereco'");
  assert.ok(omit.length >= 1); assert.ok(omit.every((x) => x.valor_omitido === 1 && x.valor_anterior === null && x.valor_novo === null));
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM aud_alteracoes WHERE valor_novo LIKE '%exemplo.invalid%' OR valor_anterior LIKE '%exemplo.invalid%'")).n, 0);
  assert.match(await falha(c.db, `INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) VALUES ('um@exemplo.invalid', '${P.OUTRA}', 'OUTRO', 0, 'EQUIPE', '${AGORA}')`), /UNIQUE|PRIMARY/);
}));

test('PES-R04 DP-26 D-041: a incorporação reaponta, no mesmo batch, o estado atual de pes, ace, doc e sol; o histórico fica com o incorporado', comCenario(async (c) => {
  await mestre(c);
  // Estado fictício do duplicado: vínculo ativo, conta, atribuição vigente e revogada, documento, pasta, pedido.
  await c.db.batch([
    `INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, origem, registrado_em) VALUES ('${uuid(170)}', '${P.DUP}', 'SERVIDOR', 'EQUIPE', '${AGORA}')`,
    `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id, revogada_em, revogada_por_pessoa_id, motivo_revogacao) VALUES ('${uuid(171)}', '${P.DUP}', 'pes', 'LEITOR', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z', '${P.GESTOR}', '2027-01-15T00:00:00.000Z', '${P.GESTOR}', 'Revogação fictícia')`,
    `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${A.DUP_TST}', '${P.DUP}', 'ace', 'LEITOR', '${AGORA}', '${AGORA}', '${P.GESTOR}')`,
    `INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, estado, criada_em) VALUES ('${uuid(172)}', 'PESSOA', '${P.DUP}', 'Pasta fictícia', 'AGUARDANDO_CRIACAO', '${AGORA}')`,
  ].map((q) => c.db.prepare(q)));
  assert.equal((await alterar(c, 'DOC.ARQUIVO.RECEBER', c.quem.dup, uuid(470), { arquivos: [{ id: uuid(173), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', conteudo_base64: pdf() }] })).resposta, 'SUCESSO');
  assert.equal((await enviar(c, c.quem.dup, uuid(471), { id: uuid(174), chave_envio: 'chave-ficticia-dup' })).resposta, 'SUCESSO');
  const r = await alterar(c, 'PES.PESSOA.INCORPORAR', c.quem.equipe, uuid(472), { id: P.DUP, fica_id: P.ALUNO, versao: 1, versao_fica: 1 });
  assert.equal(r.resposta, 'SUCESSO', JSON.stringify(r));
  assert.deepEqual([r.resultado.incorporada_por_id, r.resultado.versao], [P.ALUNO, 2]);
  assert.ok(await um(c.db, 'SELECT 1 AS x FROM pes_pessoas WHERE id = ?1', P.DUP), 'nunca apagado');
  assert.deepEqual(await sql(c.db, 'SELECT endereco, principal FROM pes_emails WHERE pessoa_id = ?1 ORDER BY endereco', P.ALUNO), [{ endereco: 'dup@exemplo.invalid', principal: 0 }, { endereco: 'um@exemplo.invalid', principal: 1 }]);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM pes_vinculos WHERE id = ?1', uuid(170))).pessoa_id, P.ALUNO);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM ace_identidades WHERE id = ?1', I.DUP)).pessoa_id, P.ALUNO);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM ace_atribuicoes WHERE id = ?1', A.DUP_TST)).pessoa_id, P.ALUNO);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM ace_atribuicoes WHERE id = ?1', uuid(171))).pessoa_id, P.DUP, 'revogada é histórico');
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM doc_pastas WHERE id = ?1', uuid(172))).pessoa_id, P.ALUNO);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM doc_documentos WHERE id = ?1', uuid(173))).pessoa_id, P.ALUNO);
  assert.equal((await pedido(c.db, uuid(174))).solicitante_pessoa_id, P.ALUNO);
  const seq = (await evento(c.db, uuid(472))).seq;
  const tabelas = (await sql(c.db, 'SELECT DISTINCT tabela FROM aud_alteracoes WHERE evento_seq = ?1 ORDER BY tabela', seq)).map((x) => x.tabela);
  assert.deepEqual(tabelas, ['ace_atribuicoes', 'ace_identidades', 'doc_documentos', 'doc_pastas', 'pes_pessoas', 'sol_solicitacoes']);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM aud_eventos WHERE ator_pessoa_id = ?1', P.DUP)).n, 2, 'os eventos do incorporado continuam dele');
}));

test('PES-R04 DP-26: conflito de unicidade no reapontamento recusa a incorporação inteira e diz qual é', comCenario(async (c) => {
  await mestre(c);
  await c.db.batch([
    `INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, origem, registrado_em) VALUES ('${uuid(175)}', '${P.DUP}', 'ALUNO', 'EQUIPE', '${AGORA}'), ('${uuid(176)}', '${P.ALUNO}', 'ALUNO', 'EQUIPE', '${AGORA}')`,
    `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${A.DUP_TST}', '${P.DUP}', 'tst', 'LEITOR', '${AGORA}', '${AGORA}', '${P.GESTOR}'), ('${uuid(177)}', '${P.ALUNO}', 'tst', 'LEITOR', '${AGORA}', '${AGORA}', '${P.GESTOR}')`,
    `INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, estado, criada_em) VALUES ('${uuid(178)}', 'PESSOA', '${P.DUP}', 'Pasta fictícia A', 'AGUARDANDO_CRIACAO', '${AGORA}'), ('${uuid(179)}', 'PESSOA', '${P.ALUNO}', 'Pasta fictícia B', 'AGUARDANDO_CRIACAO', '${AGORA}')`,
  ].map((q) => c.db.prepare(q)));
  const antes = await retrato(c.db);
  const r = await alterar(c, 'PES.PESSOA.INCORPORAR', c.quem.equipe, uuid(480), { id: P.DUP, fica_id: P.ALUNO, versao: 1, versao_fica: 1 });
  assert.deepEqual([r.resposta, r.motivo], ['CONFLITO', 'VINCULO_ATIVO_DUPLICADO']);
  assert.deepEqual(r.falsas, ['sem_vinculo_ativo_duplicado', 'sem_atribuicao_vigente_duplicada', 'sem_pasta_de_pessoa_duplicada']);
  const e = await evento(c.db, uuid(480));
  assert.deepEqual(JSON.parse(e.detalhe_json).conflitos, ['VINCULO_ATIVO_DUPLICADO', 'ATRIBUICAO_VIGENTE_DUPLICADA', 'PASTA_DA_PESSOA_DUPLICADA']);
  assert.equal((await um(c.db, 'SELECT incorporada_por_id FROM pes_pessoas WHERE id = ?1', P.DUP)).incorporada_por_id, null);
  assert.equal((await um(c.db, 'SELECT pessoa_id FROM ace_identidades WHERE id = ?1', I.DUP)).pessoa_id, P.DUP);
  const d = await retrato(c.db); assert.equal(d.alteracoes, antes.alteracoes); assert.equal(d.sucessos, antes.sucessos);
  const velha = await alterar(c, 'PES.PESSOA.INCORPORAR', c.quem.equipe, uuid(481), { id: P.DUP, fica_id: P.ALUNO, versao: 7, versao_fica: 1 });
  assert.equal(velha.motivo, 'VERSAO_SUPERADA');
  const si = await alterar(c, 'PES.PESSOA.INCORPORAR', c.quem.equipe, uuid(482), { id: P.DUP, fica_id: P.DUP, versao: 1, versao_fica: 1 });
  assert.deepEqual([si.resposta, si.motivo], ['RECUSADO', 'INCORPORACAO_EM_SI_MESMA']);
}));

test('PES-R08: a decisão de identificação muda o cadastro pelas instruções de pes (vinculada com troca de e-mail)', comCenario(async (c) => {
  const env = await enviar(c, c.quem.sem, uuid(490), { id: uuid(180), chave_envio: 'chave-ficticia-sem', nome_informado: 'Pessoa Ficticia Seis' });
  assert.deepEqual([env.resposta, env.resultado.identificacao_estado, env.resultado.estado_codigo], ['SUCESSO', 'PENDENTE', 'AGUARDANDO_IDENTIFICACAO']);
  const d = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(491), { id: uuid(181), solicitacao_id: uuid(180), decisao: 'VINCULADA', pessoa_id: P.OUTRA, trocar_email: true, versao: 1 });
  assert.equal(d.resposta, 'SUCESSO', JSON.stringify(d));
  assert.deepEqual([d.resultado.identificacao_estado, d.resultado.solicitante_pessoa_id, d.resultado.estado_codigo, d.resultado.versao], ['CONFIRMADA', P.OUTRA, 'RECEBIDO', 2]);
  assert.deepEqual(await sql(c.db, 'SELECT endereco, principal, origem FROM pes_emails WHERE pessoa_id = ?1 ORDER BY endereco', P.OUTRA), [{ endereco: 'seis@exemplo.invalid', principal: 0, origem: 'EQUIPE' }, { endereco: 'sem@exemplo.invalid', principal: 1, origem: 'DECISAO_IDENTIFICACAO' }]);
  assert.deepEqual(await um(c.db, 'SELECT decisao, email_anterior, email_novo, decidida_por_pessoa_id FROM sol_decisoes_identificacao WHERE id = ?1', uuid(181)), { decisao: 'VINCULADA', email_anterior: 'seis@exemplo.invalid', email_novo: 'sem@exemplo.invalid', decidida_por_pessoa_id: P.EQUIPE });
  const de_novo = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(492), { id: uuid(182), solicitacao_id: uuid(180), decisao: 'VINCULADA', pessoa_id: P.OUTRA, versao: 1 });
  assert.equal(de_novo.motivo, 'VERSAO_SUPERADA');
}));

test('PES-R08 DP-23: vincular sem troca não mexe no cadastro; com e-mail de outra pessoa é CONFLITO', comCenario(async (c) => {
  await enviar(c, c.quem.sem, uuid(493), { id: uuid(183), chave_envio: 'chave-ficticia-sem', nome_informado: 'Pessoa Ficticia' });
  await c.db.prepare(`INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) VALUES ('sem@exemplo.invalid', '${P.LEITOR}', 'OUTRO', 1, 'EQUIPE', '${AGORA}')`).run();
  const conflito = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(494), { id: uuid(184), solicitacao_id: uuid(183), decisao: 'VINCULADA', pessoa_id: P.OUTRA, trocar_email: true, versao: 1 });
  assert.deepEqual([conflito.resposta, conflito.motivo], ['CONFLITO', 'EMAIL_DE_OUTRA_PESSOA']);
  const antes = await sql(c.db, 'SELECT * FROM pes_emails ORDER BY endereco');
  const ok = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(495), { id: uuid(185), solicitacao_id: uuid(183), decisao: 'VINCULADA', pessoa_id: P.OUTRA, versao: 1 });
  assert.equal(ok.resposta, 'SUCESSO');
  assert.deepEqual(await sql(c.db, 'SELECT * FROM pes_emails ORDER BY endereco'), antes);
}));

// ---------------------------------------------------------------- ace
test('ACE-R06: revogar encerra no mesmo batch as sessões da pessoa', comCenario(async (c) => {
  const r = await alterar(c, 'ACE.ATRIBUICAO.REVOGAR', c.quem.gestor, uuid(500), { id: A.TST, versao: 1, motivo: 'Revogação fictícia' });
  assert.equal(r.resposta, 'SUCESSO'); assert.equal(r.resultado.revogada_em, AGORA);
  assert.deepEqual(await um(c.db, 'SELECT encerrada_em, motivo_encerramento FROM ace_sessoes WHERE id = ?1', S.EQUIPE), { encerrada_em: AGORA, motivo_encerramento: 'REVOGACAO' });
  assert.equal((await um(c.db, 'SELECT encerrada_em FROM ace_sessoes WHERE id = ?1', S.ALUNO)).encerrada_em, null);
  const b = await alterar(c, 'ACE.IDENTIDADE.BLOQUEAR', c.quem.gestor, uuid(501), { id: I.ALUNO, versao: 1, bloquear: true, motivo: 'Bloqueio fictício' });
  assert.equal(b.resposta, 'SUCESSO');
  assert.equal((await um(c.db, 'SELECT motivo_encerramento FROM ace_sessoes WHERE id = ?1', S.ALUNO)).motivo_encerramento, 'BLOQUEIO');
  assert.equal((await enviar(c, c.quem.aluno, uuid(502))).motivo, 'CONTA_BLOQUEADA');
}));

test('ACE-R04 C5b C5c: um perfil vigente por pessoa e módulo; depois de revogar, o novo é aceito e o antigo fica', comCenario(async (c) => {
  const conceder = (exec, n) => alterar(c, 'ACE.ATRIBUICAO.CONCEDER', c.quem.gestor, exec, { id: uuid(190 + n), pessoa_id: P.EQUIPE, modulo: 'tst', perfil: 'LEITOR' });
  const dup = await conceder(uuid(510), 0);
  assert.deepEqual([dup.resposta, dup.motivo], ['CONFLITO', 'ATRIBUICAO_VIGENTE_EXISTENTE']);
  assert.match(await falha(c.db, `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES ('${uuid(199)}', '${P.EQUIPE}', 'tst', 'LEITOR', '${AGORA}', '${AGORA}')`), /UNIQUE/);
  await alterar(c, 'ACE.ATRIBUICAO.REVOGAR', c.quem.gestor, uuid(511), { id: A.TST, versao: 1, motivo: 'Troca fictícia' });
  const ok = await conceder(uuid(512), 1);
  assert.equal(ok.resposta, 'SUCESSO'); assert.equal(ok.resultado.concedida_por_pessoa_id, undefined);
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM ace_atribuicoes WHERE pessoa_id = ?1 AND modulo_codigo = 'tst'", P.EQUIPE)).n, 2);
}));

// ---------------------------------------------------------------- doc
test('DOC-R01: formato pelo conteúdo, até 10 MB e o limite do tipo, até 5 por envio, com SHA-256', comCenario(async (c) => {
  const receber = (exec, arquivos) => alterar(c, 'DOC.ARQUIVO.RECEBER', c.quem.aluno, exec, { arquivos });
  const arq = (n, tipo, conteudo, nome = 'arquivo.pdf') => ({ id: uuid(600 + n), tipo_codigo: tipo, nome_arquivo: nome, conteudo_base64: conteudo });
  const ok = await receber(uuid(520), [arq(0, 'RG', pdf()), arq(1, 'RG', png(), 'rg.png'), arq(2, 'CERTIDAO', jpeg(), 'c.jpg')]);
  assert.equal(ok.resposta, 'SUCESSO', JSON.stringify(ok));
  const docs = await sql(c.db, 'SELECT formato, sha256, estado, pessoa_id, origem FROM doc_documentos ORDER BY id');
  assert.deepEqual(docs.map((d) => d.formato), ['PDF', 'PNG', 'JPEG']);
  assert.equal(docs[0].sha256, await sha256Hex(Buffer.from(pdf(), 'base64')));
  assert.ok(docs.every((d) => d.estado === 'AGUARDANDO_TRANSFERENCIA' && d.pessoa_id === P.ALUNO && d.origem === 'ENVIO_TITULAR'));
  const disfarcado = await receber(uuid(521), [arq(3, 'RG', Buffer.from('texto comum, não é PDF').toString('base64'), 'falso.pdf')]);
  assert.deepEqual([disfarcado.resposta, disfarcado.motivo], ['RECUSADO', 'FORMATO_NAO_ACEITO']);
  const grande = await receber(uuid(522), [arq(4, 'HISTORICO_ESCOLAR', Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(10 * 1024 * 1024)]).toString('base64'))]);
  assert.deepEqual([grande.resposta, grande.motivo], ['RECUSADO', 'ARQUIVO_GRANDE_DEMAIS']);
  const muitos = await receber(uuid(523), [0, 1, 2, 3, 4, 5].map((i) => arq(10 + i, 'RG', pdf(String(i)))));
  assert.deepEqual([muitos.resposta, muitos.motivo], ['RECUSADO', 'ARQUIVOS_DEMAIS']);
  const tipo = await receber(uuid(524), [arq(5, 'HISTORICO_ESCOLAR', png(), 'h.png')]);
  assert.deepEqual([tipo.resposta, tipo.motivo], ['CONFLITO', 'FORMATO_NAO_ACEITO_PELO_TIPO']);
  await c.db.prepare("UPDATE doc_tipos SET tamanho_maximo_bytes = 8 WHERE codigo = 'CERTIDAO'").run();
  const limite = await receber(uuid(525), [arq(6, 'CERTIDAO', pdf())]);
  assert.deepEqual([limite.resposta, limite.motivo], ['CONFLITO', 'ARQUIVO_GRANDE_DEMAIS']);
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM doc_documentos')).n, 3);
}));

test('DOC-R04: nenhuma operação apaga pasta ou documento; a incorporação move, não apaga', comCenario(async (c) => {
  await mestre(c);
  const doc = [...c.servico.catalogo.values()].filter((o) => o.modulo === 'doc').map((o) => o.codigo);
  assert.deepEqual(doc, ['DOC.ARQUIVO.RECEBER', 'DOC.BILHETE.EMITIR', 'DOC.BILHETE.USAR', 'DOC.BILHETE.CONCLUIR', 'DOC.BILHETES.ENCERRAR', 'DOC.ANEXO.TROCAR', 'DOC.ANEXO.LIBERAR', 'DOC.LEITURA.USAR', 'DOC.LEITURA.AUSENTE', 'DOC.DOCUMENTO.ABRIR', 'DOC.DOCUMENTOS.CONSULTAR']);
  assert.equal((await alterar(c, 'DOC.ARQUIVO.RECEBER', c.quem.dup, uuid(530), { arquivos: [{ id: uuid(610), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', conteudo_base64: pdf() }] })).resposta, 'SUCESSO');
  await alterar(c, 'PES.PESSOA.INCORPORAR', c.quem.equipe, uuid(531), { id: P.DUP, fica_id: P.ALUNO, versao: 1, versao_fica: 1 });
  assert.equal((await um(c.db, 'SELECT count(*) AS n FROM doc_documentos')).n, 1);
}));

// ---------------------------------------------------------------- sol
test('SOL-R01: a consulta do aluno mostra o rótulo público, e nenhum rótulo público diz "deferido"', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(540));
  const p = await propriosDaConta(c.db, I.ALUNO);
  assert.deepEqual(p, [{ protocolo: 'TST-20271-00001', tipo: 'Pedido fictício', situacao: 'Recebido', recebido_em: AGORA, motivo_da_rejeicao: null }]);
  // "Indeferido" (TRT-R10, 0051) é negativa explícita e não se confunde com deferimento.
  assert.equal((await um(c.db, "SELECT count(*) AS n FROM sol_estados WHERE lower(rotulo_publico) LIKE '%deferid%' AND lower(rotulo_publico) NOT LIKE '%indeferid%'")).n, 0);
}));

test('SOL-R02: sem cadastro, o tipo que aceita identificação pendente recebe; o que não aceita recusa', comCenario(async (c) => {
  const a = await enviar(c, c.quem.sem, uuid(550), { nome_informado: 'Pessoa Ficticia Sem Cadastro', numero_usp_informado: '9999999' });
  assert.deepEqual([a.resposta, a.resultado.identificacao_estado, a.resultado.estado_codigo, a.resultado.protocolo], ['SUCESSO', 'PENDENTE', 'AGUARDANDO_IDENTIFICACAO', 'TST-20271-00001']);
  assert.equal((await pedido(c.db)).identificacao_motivo_codigo, 'SEM_CADASTRO');
  const b = await alterar(c, 'TSX.PEDIDO.ENVIAR', c.quem.sem, uuid(551), { id: uuid(111), chave_envio: 'chave-ficticia-tsx', nome_informado: 'Pessoa Ficticia' });
  assert.deepEqual([b.resposta, b.motivo], ['CONFLITO', 'CADASTRO_NECESSARIO']);
  const c2 = await enviar(c, c.quem.sem, uuid(552), { id: uuid(112), chave_envio: 'chave-ficticia-semnome' });
  assert.deepEqual([c2.resposta, c2.motivo], ['CONFLITO', 'IDENTIFICACAO_INCOMPLETA']);
  const div = await enviar(c, c.quem.aluno, uuid(553), { id: uuid(113), chave_envio: 'chave-ficticia-div', divergencia: true });
  assert.equal(div.resultado.identificacao_estado, 'PENDENTE');
  assert.deepEqual(await um(c.db, 'SELECT identificacao_motivo_codigo AS m, pessoa_provavel_id AS p, solicitante_pessoa_id AS s FROM sol_solicitacoes WHERE id = ?1', uuid(113)), { m: 'DIVERGENCIA_APONTADA', p: P.ALUNO, s: null });
}));

test('SOL-R04: o prazo é conferido uma vez, no recebimento; a repetição depois do fechamento devolve o pedido, e recebido_em não muda', comCenario(async (c) => {
  await sessoesLongas(c);
  await relogio(c.db, '2027-03-10T23:58:00.000Z');
  const a = await enviar(c, c.quem.aluno, uuid(560));
  await relogio(c.db, '2027-03-11T10:00:00.000Z');
  const b = await enviar(c, c.quem.aluno, uuid(561));
  assert.deepEqual([a.resposta, b.resposta, b.registrado], ['SUCESSO', 'REPETICAO', 'SUCESSO']);
  assert.equal(b.resultado.recebido_em, '2027-03-10T23:58:00.000Z');
  assert.equal((await pedido(c.db)).recebido_em, '2027-03-10T23:58:00.000Z');
}));

test('SOL-R05: o protocolo devolvido é o relido do banco depois do batch', comCenario(async (c) => {
  const r = await enviar(c, c.quem.aluno, uuid(565));
  assert.equal(r.resultado.protocolo, (await pedido(c.db)).protocolo);
  assert.equal(r.resultado.versao, 1);
}));

test('SOL-R06: o motivo da pendência nunca vai à consulta do aluno nem ao recibo', comCenario(async (c) => {
  await enviar(c, c.quem.sem, uuid(570), { nome_informado: 'Pessoa Ficticia Sem Cadastro' });
  const p = await propriosDaConta(c.db, I.SEM);
  const texto = JSON.stringify(p);
  assert.doesNotMatch(texto, /SEM_CADASTRO|PENDENTE|motivo_codigo|identificacao|00000000-/);
  const m = await um(c.db, 'SELECT assunto, corpo_texto FROM int_mensagens');
  assert.doesNotMatch(`${m.assunto} ${m.corpo_texto}`, /SEM_CADASTRO|pendente|cadastro|identifica/i);
  assert.match(m.corpo_texto, /TST-20271-00001/);
}));

test('SOL-R08: a rejeição encerra o pedido, mostra o motivo ao aluno e permite novo pedido; sem estado de rejeição no tipo, CONFLITO', comCenario(async (c) => {
  await enviar(c, c.quem.sem, uuid(580), { nome_informado: 'Pessoa Ficticia Sem Cadastro' });
  await c.db.prepare("UPDATE sol_estados SET identificacao_rejeitada = 0 WHERE tipo_codigo = 'TST'").run();
  const semEstado = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(581), { id: uuid(186), solicitacao_id: PEDIDO, decisao: 'REJEITADA', motivo: 'Dados não conferem (fictício)', versao: 1 });
  assert.deepEqual([semEstado.resposta, semEstado.motivo], ['CONFLITO', 'TIPO_SEM_ESTADO_DE_REJEICAO']);
  await c.db.prepare("UPDATE sol_estados SET identificacao_rejeitada = 1 WHERE tipo_codigo = 'TST' AND codigo = 'IDENTIFICACAO_REJEITADA'").run();
  const r = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(582), { id: uuid(187), solicitacao_id: PEDIDO, decisao: 'REJEITADA', motivo: 'Dados não conferem (fictício)', versao: 1 });
  assert.equal(r.resposta, 'SUCESSO', JSON.stringify(r));
  assert.deepEqual([r.resultado.identificacao_estado, r.resultado.estado_codigo], ['REJEITADA', 'IDENTIFICACAO_REJEITADA']);
  assert.equal((await pedido(c.db)).encerrado_em, AGORA);
  assert.deepEqual((await propriosDaConta(c.db, I.SEM)).map((x) => [x.situacao, x.motivo_da_rejeicao]), [['Identificação não confirmada', 'Dados não conferem (fictício)']]);
  const novo = await enviar(c, c.quem.sem, uuid(583), { id: uuid(114), chave_envio: 'chave-ficticia-nova', nome_informado: 'Pessoa Ficticia Sem Cadastro' });
  assert.equal(novo.resposta, 'SUCESSO');
  const fora = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(584), { id: uuid(188), solicitacao_id: PEDIDO, decisao: 'PESSOA_CRIADA', versao: 2 });
  assert.equal(fora.motivo, 'CAMPO_INVALIDO');
}));

test('SOL-R08 rodada 048: a pendência por divergência (pessoa provável, sem nome informado) é rejeitada, mostra o motivo e permite novo pedido', comCenario(async (c) => {
  const div = await enviar(c, c.quem.aluno, uuid(1580), { id: uuid(1110), chave_envio: 'chave-ficticia-r08', divergencia: true });
  assert.equal(div.resposta, 'SUCESSO', JSON.stringify(div));
  const antes = await pedido(c.db, uuid(1110));
  assert.deepEqual([antes.identificacao_estado, antes.pessoa_provavel_id, antes.nome_informado, antes.identificacao_motivo_codigo], ['PENDENTE', P.ALUNO, null, 'DIVERGENCIA_APONTADA']);
  const r = await alterar(c, 'SOL.IDENTIFICACAO.DECIDIR', c.quem.equipe, uuid(1581), { id: uuid(1186), solicitacao_id: uuid(1110), decisao: 'REJEITADA', motivo: 'Dados não conferem (fictício)', versao: 1 });
  assert.equal(r.resposta, 'SUCESSO', JSON.stringify(r));
  const depois = await pedido(c.db, uuid(1110));
  assert.deepEqual([depois.identificacao_estado, depois.estado_codigo, depois.pessoa_provavel_id, depois.solicitante_pessoa_id, depois.encerrado_em, depois.versao], ['REJEITADA', 'IDENTIFICACAO_REJEITADA', null, null, AGORA, 2]);
  // O vínculo anterior fica na trilha (aud_alteracoes); a decisão e a linha do tempo ficam.
  const seq = (await evento(c.db, uuid(1581))).seq;
  assert.deepEqual(await sql(c.db, 'SELECT campo, valor_anterior, valor_novo FROM aud_alteracoes WHERE evento_seq = ?1 ORDER BY campo', seq), [{ campo: 'identificacao_estado', valor_anterior: 'PENDENTE', valor_novo: 'REJEITADA' }, { campo: 'pessoa_provavel_id', valor_anterior: P.ALUNO, valor_novo: null }]);
  assert.deepEqual(await um(c.db, 'SELECT decisao, pessoa_id, motivo FROM sol_decisoes_identificacao WHERE id = ?1', uuid(1186)), { decisao: 'REJEITADA', pessoa_id: null, motivo: 'Dados não conferem (fictício)' });
  // O titular vê o motivo, e nada interno da identificação.
  const meus = await propriosDaConta(c.db, I.ALUNO);
  assert.deepEqual(meus.map((x) => [x.situacao, x.motivo_da_rejeicao]), [['Identificação não confirmada', 'Dados não conferem (fictício)']]);
  assert.doesNotMatch(JSON.stringify(meus), /DIVERGENCIA|PENDENTE|pessoa_provavel|00000000-/);
  // Novo pedido da mesma conta é aceito.
  const novo = await enviar(c, c.quem.aluno, uuid(1582), { id: uuid(1111), chave_envio: 'chave-ficticia-r08b' });
  assert.equal(novo.resposta, 'SUCESSO', JSON.stringify(novo));
  // O CHECK do DDL continua exigindo nome ou pessoa provável enquanto pendente.
  assert.match(await falha(c.db, `INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, identificacao_estado, identificacao_motivo_codigo, recebido_em, estado_codigo, estado_alterado_em) VALUES ('${uuid(1112)}', 'TST', 'chave-ficticia-r08c', 'PORTAL', '${I.ALUNO}', 'um@exemplo.invalid', 'PENDENTE', 'DIVERGENCIA_APONTADA', '${AGORA}', 'AGUARDANDO_IDENTIFICACAO', '${AGORA}')`), /CHECK constraint failed/);
}));

test('SOL-R09: texto acima do limite é recusado, nunca cortado (4.000; 2.000 nas observações do tipo)', comCenario(async (c) => {
  const a = await enviar(c, c.quem.aluno, uuid(590), { textos: { OBSERVACOES: 'x'.repeat(2001) } });
  assert.deepEqual([a.resposta, a.motivo], ['RECUSADO', 'TEXTO_LONGO_DEMAIS']);
  const b = await enviar(c, c.quem.aluno, uuid(591), { textos: { JUSTIFICATIVA: 'x'.repeat(4001) } });
  assert.deepEqual([b.resposta, b.motivo], ['RECUSADO', 'TEXTO_LONGO_DEMAIS']);
  const ok = await enviar(c, c.quem.aluno, uuid(592), { textos: { JUSTIFICATIVA: 'é'.repeat(4000), OBSERVACOES: 'y'.repeat(2000) } });
  assert.equal(ok.resposta, 'SUCESSO');
  assert.deepEqual(await sql(c.db, 'SELECT campo, length(texto) AS n FROM sol_textos_restritos ORDER BY campo'), [{ campo: 'JUSTIFICATIVA', n: 4000 }, { campo: 'OBSERVACOES', n: 2000 }]);
  assert.match(await falha(c.db, `INSERT INTO sol_textos_restritos (solicitacao_id, campo, revisao, texto, registrado_em) VALUES ('${PEDIDO}', 'JUSTIFICATIVA', 2, '${'z'.repeat(4001)}', '${AGORA}')`), /CHECK/);
}));

test('INT-R04 INT-R02: reenvio do recibo no máximo a cada 2 minutos, ao e-mail da sessão, só pelo titular', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(595));
  const reenviar = (exec, quem = c.quem.aluno) => alterar(c, 'SOL.RECIBO.REENVIAR', quem, exec, { solicitacao_id: PEDIDO });
  const cedo = await reenviar(uuid(596));
  assert.deepEqual([cedo.resposta, cedo.motivo], ['CONFLITO', 'RECIBO_RECENTE']);
  await relogio(c.db, '2027-03-01T12:01:59.999Z');
  assert.equal((await reenviar(uuid(597))).motivo, 'RECIBO_RECENTE');
  await relogio(c.db, '2027-03-01T12:02:00.000Z');
  const ok = await reenviar(uuid(598));
  assert.deepEqual([ok.resposta, ok.resultado.recibos], ['SUCESSO', 2]);
  const outro = await reenviar(uuid(599), c.quem.dup);
  assert.deepEqual([outro.resposta, outro.motivo], ['NEGADO', 'FORA_DO_ESCOPO']);
  assert.deepEqual(await sql(c.db, 'SELECT d.endereco, m.responder_para FROM int_mensagens AS m JOIN int_mensagem_destinatarios AS d ON d.mensagem_id = m.id'), [{ endereco: 'um@exemplo.invalid', responder_para: null }, { endereco: 'um@exemplo.invalid', responder_para: null }]);
}));

test('SOL-R07 C7b: a visão de pendências conta o pedido pelo critério requer_acao_equipe', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(620));
  assert.deepEqual(await sql(c.db, 'SELECT tipo_codigo, estado_codigo, quantidade FROM sol_vw_pendencias'), [{ tipo_codigo: 'TST', estado_codigo: 'RECEBIDO', quantidade: 1 }]);
  await concluir(c, uuid(621));
  assert.deepEqual(await sql(c.db, 'SELECT * FROM sol_vw_pendencias'), []);
}));

// ---------------------------------------------------------------- invariantes do DDL (C4 a C11)
test('C4a C4b C4c C4d AUD-R02 AUD-R07: a auditoria só aceita inclusão; só o expurgo dos valores é aceito', comCenario(async (c) => {
  await concluir(c, uuid(631), 1).catch(() => null);
  await enviar(c, c.quem.aluno, uuid(630));
  assert.match(await falha(c.db, "UPDATE aud_eventos SET resultado = 'FALHA'"), /só inclusão/);
  assert.match(await falha(c.db, 'DELETE FROM aud_eventos'), /só inclusão/);
  assert.match(await falha(c.db, "UPDATE aud_alteracoes SET valor_novo = 'outro'"), /expurgo|inclusão|ABORT/);
  assert.match(await falha(c.db, 'DELETE FROM aud_alteracoes'), /só inclusão/);
  assert.equal(await falha(c.db, `UPDATE aud_alteracoes SET valor_anterior = NULL, valor_novo = NULL, expurgado_em = '${AGORA}'`), null);
}));

test('C5d INS-R06: segundo serviço do mesmo módulo é recusado; serviço sem módulo é aceito', comCenario(async (c) => {
  assert.match(await falha(c.db, `INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, criado_em) VALUES ('TST_OUTRO', 'Outro serviço', 'CONTINUO', 'tst', '${AGORA}')`), /UNIQUE/);
  assert.equal(await falha(c.db, `INSERT INTO ins_servicos (codigo, nome, regime, criado_em) VALUES ('FORA_DA_PLATAFORMA', 'Serviço externo', 'CONTINUO', '${AGORA}')`), null);
}));

test('C6 ADR-B002: o subtipo do tipo fictício não se prende a pedido de outro tipo', comCenario(async (c) => {
  await alterar(c, 'TSX.PEDIDO.ENVIAR', c.quem.aluno, uuid(640), { id: uuid(115), chave_envio: 'chave-ficticia-tsx' });
  assert.match(await falha(c.db, `INSERT INTO tst_pedidos (solicitacao_id, tipo_codigo) VALUES ('${uuid(115)}', 'TSX')`), /CHECK/);
  assert.match(await falha(c.db, `INSERT INTO tst_pedidos (solicitacao_id, tipo_codigo) VALUES ('${uuid(115)}', 'TST')`), /FOREIGN KEY|internal error/);
}));

test('C11a C11b: evento de reação exige a causa (e só ele a tem); cada tipo tem no máximo um estado de rejeição, encerrado', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(650));
  const reacao = (n, canal, causa) => `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, causa_execucao_id) VALUES ('${uuid(n)}', '${AGORA}', 'TST.PEDIDO.CONCLUIR', 'SUCESSO', '${canal}', ${causa ? `'${causa}'` : 'NULL'})`;
  assert.match(await falha(c.db, reacao(651, 'REACAO', null)), /CHECK/);
  assert.match(await falha(c.db, reacao(652, 'ROTINA_AGENDADA', uuid(650))), /CHECK/);
  assert.equal(await falha(c.db, reacao(653, 'REACAO', uuid(650))), null);
  const estado = (codigo, classe) => `INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, identificacao_rejeitada, ordem, descricao) VALUES ('TST', '${codigo}', 'Ficticio', 'Ficticio', '${classe}', 0, 1, 9, 'Estado fictício do cenário C11.')`;
  assert.match(await falha(c.db, estado('OUTRO_REJEITADO', 'ENCERRADA')), /UNIQUE/);
  assert.match(await falha(c.db, estado('ABERTO_REJEITADO', 'ABERTA')), /CHECK/);
}));

test('C9 MIGRACOES-6: a receita comum de reconstrução de tabela referenciada falha no D1 mesmo com defer_foreign_keys, e nada muda', comCenario(async (c) => {
  await enviar(c, c.quem.aluno, uuid(660));
  const antes = await sql(c.db, "SELECT type, name, sql FROM sqlite_master WHERE name LIKE 'sol_tipos%' ORDER BY name");
  let erro = null;
  try {
    await c.db.batch(['PRAGMA defer_foreign_keys = ON', 'CREATE TABLE sol_tipos_nova AS SELECT * FROM sol_tipos', 'DROP TABLE sol_tipos', 'ALTER TABLE sol_tipos_nova RENAME TO sol_tipos'].map((q) => c.db.prepare(q)));
  } catch (e) { erro = String(e?.message ?? e); }
  assert.match(erro ?? '', /FOREIGN KEY|internal error/);
  assert.deepEqual(await sql(c.db, "SELECT type, name, sql FROM sqlite_master WHERE name LIKE 'sol_tipos%' ORDER BY name"), antes);
  assert.deepEqual(await sql(c.db, 'PRAGMA foreign_key_check'), []);
}));
