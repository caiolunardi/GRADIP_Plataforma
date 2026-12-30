// Confronto do mandato 03, caso CC-F1: as regras de f1_regras.json
// sondadas na proposta Claude (PR #13, fb9d607), com o DDL e as funções da
// própria ferramenta (ddl_lib.mjs: ddl.mjs sem a linha de comando, mais
// exportações) num SQLite em memória com dados fictícios. Uso:
//   node --no-warnings f1_claude.mjs <caminho de ddl_lib.mjs>
import { pathToFileURL } from 'node:url';
import { linha } from './f1_regras.mjs';

const C = await import(pathToFileURL(process.argv[2]).href);
const PROPOSTA = 'Claude'; const SHA = 'fb9d6077b6e125e7a6c6544e8e51586762b07a1e';
const novo = () => { const db = C.novoBanco(C.arquivosSql(C.PROPOSTA)); C.dadosFicticios(db); return db; };
const falha = (db, sql) => { try { db.exec(sql); return null; } catch (e) { try { db.exec('ROLLBACK'); } catch { /* sem transação */ } return e.message; } };
const um = (db, sql) => Object.values(db.prepare(sql).get() ?? { x: null })[0];
const saida = []; const reg = (regra, x) => { const r = linha(PROPOSTA, SHA, regra, x); saida.push(r); console.log(JSON.stringify(r)); };
let n = 7000; const id = () => C.uuid(++n);
const pedido = (db, sid, chave, extra = '') => `INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em)
  VALUES ('${sid}', 'TRT', '${chave}', 'PORTAL', '${C.I_ALUNO}', 'um@exemplo.invalid', '${C.P_ALUNO}', 'CONFIRMADA', '20271', '${C.AGORA}', 'PENDENTE', '${C.AGORA}'); ${extra}`;
const REGRAS_MD = 'docs/banco/REGRAS_DE_NEGOCIO.md';

{ // FL-01: estados do tipo e estado fora do catálogo.
  const db = novo();
  const estados = um(db, "SELECT group_concat(codigo) FROM (SELECT codigo FROM sol_estados WHERE tipo_codigo = 'TRT' ORDER BY ordem)");
  const fora = falha(db, `UPDATE sol_solicitacoes SET estado_codigo = 'INDEFERIDO', versao = versao + 1 WHERE id = '${C.PEDIDO_TRT}'`);
  reg('FL-01', { onde: 'DDL (catálogo sol_estados e chave estrangeira composta)', sondagem: 'estados do TRT; UPDATE para INDEFERIDO',
    observado: { estados, estadoForaDoCatalogo: fora }, classe: estados === 'PENDENTE,CONCLUIDO' && fora ? 'FIEL' : 'DIVERGENTE',
    fonte: 'docs/banco/ddl/proposta/22_trt.sql L15–17' });
}
{ // FL-02: concluir pela ferramenta e reabrir por UPDATE direto (a operação TRT.PEDIDO.REABRIR não tem roteiro na ferramenta).
  const db = novo(); const x = C.executar(db, C.concluirPedido(id(), 1));
  const depoisDeConcluir = db.prepare(`SELECT estado_codigo AS estado, encerrado_em FROM sol_solicitacoes WHERE id = '${C.PEDIDO_TRT}'`).get();
  const erro = falha(db, `UPDATE sol_solicitacoes SET estado_codigo = 'PENDENTE', versao = versao + 1 WHERE id = '${C.PEDIDO_TRT}'`);
  const depoisDeReabrir = db.prepare(`SELECT estado_codigo AS estado, encerrado_em FROM sol_solicitacoes WHERE id = '${C.PEDIDO_TRT}'`).get();
  reg('FL-02', { onde: 'operação TRT.PEDIDO.REABRIR (registrada; sem roteiro na ferramenta)', sondagem: 'conclusão pela ferramenta; volta a PENDENTE por UPDATE direto, sem limpar encerrado_em',
    observado: { conclusao: x.decisao.resposta, depoisDeConcluir, reaberturaDireta: erro ?? 'aceita pelo DDL', depoisDeReabrir },
    classe: !erro && depoisDeReabrir.encerrado_em ? 'PREVISTO' : 'FIEL',
    fonte: `${REGRAS_MD} L349 (TRT-R02, Documentado); docs/banco/ddl/proposta/22_trt.sql L51` });
}
{ // FL-03: ciência obrigatória no DDL.
  const db = novo(); const sid = id();
  const erro = falha(db, pedido(db, sid, 'chave-fl03-0001', `INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES ('${sid}', 0);`));
  reg('FL-03', { onde: 'DDL (CHECK confirmou_trancamento = 1)', sondagem: 'pedido com confirmou_trancamento = 0', observado: { erro },
    classe: /CHECK/.test(erro || '') ? 'FIEL' : 'DIVERGENTE', fonte: 'docs/banco/ddl/proposta/22_trt.sql L34; ' + REGRAS_MD + ' L352 (TRT-R05)' });
}
{ // FL-04: segundo pedido pendente sem a confirmação.
  const db = novo(); const sid = id();
  const erro = falha(db, pedido(db, sid, 'chave-fl04-0001', `INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento, ciente_pedido_pendente) VALUES ('${sid}', 1, 0);`));
  const pendentes = um(db, `SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo = 'TRT' AND identidade_id = '${C.I_ALUNO}' AND estado_codigo = 'PENDENTE'`);
  reg('FL-04', { onde: 'serviço P2 (TRT.PEDIDO.ENVIAR, sem roteiro na ferramenta); DDL só guarda ciente_pedido_pendente', sondagem: 'segundo pedido PENDENTE da mesma conta com ciente_pedido_pendente = 0',
    observado: { erro: erro ?? 'aceito pelo DDL', pendentesDaConta: pendentes }, classe: !erro ? 'PREVISTO' : 'FIEL',
    fonte: `${REGRAS_MD} L348 (TRT-R01, P2); docs/banco/ddl/proposta/22_trt.sql L35, L45` });
}
{ // FL-05 e FL-06: ano de ingresso e e-mail de contato no DDL.
  const db = novo(); const a = id(); const b = id(); const c = id();
  const ano1950 = falha(db, pedido(db, a, 'chave-fl05-0001', `INSERT INTO trt_pedidos (solicitacao_id, ingresso_ano_informado, email_contato, confirmou_trancamento) VALUES ('${a}', 1950, 'um@exemplo.invalid', 1);`));
  const ano1899 = falha(db, pedido(db, b, 'chave-fl05-0002', `INSERT INTO trt_pedidos (solicitacao_id, ingresso_ano_informado, email_contato, confirmou_trancamento) VALUES ('${b}', 1899, 'um@exemplo.invalid', 1);`));
  const contatoNulo = falha(db, pedido(db, c, 'chave-fl06-0001', `INSERT INTO trt_pedidos (solicitacao_id, ingresso_ano_informado, email_contato, confirmou_trancamento) VALUES ('${c}', 2024, NULL, 1);`));
  reg('FL-05', { onde: 'serviço P2; DDL aceita de 1900 a 2200', sondagem: 'ano 1950; ano 1899', observado: { ano1950: ano1950 ?? 'aceito', ano1899: ano1899 ?? 'aceito' },
    classe: !ano1950 ? 'PREVISTO' : 'FIEL', fonte: `${REGRAS_MD} L351 (TRT-R04, P2); docs/banco/ddl/proposta/22_trt.sql L32` });
  reg('FL-06', { onde: 'serviço P2; DDL aceita NULL (comentário: só em linha migrada)', sondagem: 'pedido novo do portal com email_contato NULL', observado: { contatoNulo: contatoNulo ?? 'aceito' },
    classe: !contatoNulo ? 'PREVISTO' : 'FIEL', fonte: `${REGRAS_MD} L355 (TRT-R08, P2); docs/banco/ddl/proposta/22_trt.sql L33` });
}
{ // FL-07: recibo. O envio do TRT não tem roteiro na ferramenta; só se confere que as tabelas da mensagem existem.
  const db = novo();
  const tabelas = ['int_mensagens', 'int_mensagem_destinatarios', 'int_tarefas'].filter((t) => um(db, `SELECT count(*) FROM sqlite_master WHERE name = '${t}'`) === 1);
  reg('FL-07', { onde: 'pacote P4 (mensagem e tarefa no batch do envio)', sondagem: 'nenhuma escrita: o envio do TRT não tem roteiro; conferidas as tabelas da mensagem', observado: { tabelas },
    classe: 'PREVISTO', fonte: `${REGRAS_MD} L356 (TRT-R09, P4); docs/banco/ddl/proposta/05_int.sql L140, L171` });
}
{ // FL-08: aviso como operação própria; segundo aviso.
  const db = novo();
  const p1 = C.executar(db, C.avisarAluno(id(), id(), id())); const p2 = C.executar(db, C.avisarAluno(id(), id(), id()));
  const mensagens = um(db, 'SELECT count(*) FROM int_mensagens'); const tarefas = um(db, 'SELECT count(*) FROM int_tarefas');
  reg('FL-08', { onde: 'operação TRT.ALUNO.AVISAR, separada da conclusão; a confirmação de reenvio é do P4', sondagem: 'dois avisos do mesmo pedido, sem confirmação',
    observado: { primeiro: p1.decisao.resposta, segundo: p2.decisao.resposta, mensagens, tarefas, nota: 'a pré-condição da ferramenta recusa qualquer segundo aviso; o reenvio confirmado não existe ainda' },
    classe: p1.decisao.resposta === 'SUCESSO' && p2.decisao.resposta !== 'SUCESSO' && mensagens === 1 ? 'PREVISTO' : 'DIVERGENTE',
    fonte: `${REGRAS_MD} L354 (TRT-R07, P4); docs/banco/ferramentas/ddl.mjs L439–445` });
}
{ // FL-09: versão.
  const db = novo(); const x1 = C.executar(db, C.concluirPedido(id(), 1)); const x2 = C.executar(db, C.concluirPedido(id(), 1));
  reg('FL-09', { onde: 'batch (pré-condição de versão)', sondagem: 'duas conclusões com a versão 1', observado: { primeira: x1.decisao.resposta, segunda: x2.decisao.resposta, versao: um(db, `SELECT versao FROM sol_solicitacoes WHERE id = '${C.PEDIDO_TRT}'`) },
    classe: x1.decisao.resposta === 'SUCESSO' && x2.decisao.resposta === 'CONFLITO' ? 'FIEL' : 'DIVERGENTE', fonte: `${REGRAS_MD} L350 (TRT-R03); docs/banco/ferramentas/ddl.mjs L378–397` });
}
{ // FL-10: sem janela.
  const db = novo(); const sid = id();
  const erro = falha(db, pedido(db, sid, 'chave-fl10-0001', `INSERT INTO trt_pedidos (solicitacao_id, email_contato, ingresso_ano_informado, confirmou_trancamento) VALUES ('${sid}', 'um@exemplo.invalid', 2024, 1);`));
  reg('FL-10', { onde: 'DDL (janela_id NULL em serviço contínuo)', sondagem: 'pedido novo sem janela', observado: { erro: erro ?? 'aceito', janela: um(db, `SELECT janela_id FROM sol_solicitacoes WHERE id = '${sid}'`) },
    classe: !erro ? 'FIEL' : 'DIVERGENTE', fonte: 'docs/banco/ddl/proposta/08_sol.sql L140' });
}
{ // FL-11: autorização dentro da escrita (diferença deliberada).
  const db = novo();
  db.exec(`UPDATE ace_atribuicoes SET revogada_em = '${C.AGORA}', revogada_por_pessoa_id = '${C.P_GESTOR}', motivo_revogacao = 'revogacao ficticia', versao = versao + 1 WHERE id = '${C.ATRIB_TRT}'`);
  const x = C.executar(db, C.concluirPedido(id(), 1));
  reg('FL-11', { onde: 'batch (ACE-R09: autorização no instante da decisão)', sondagem: 'conclusão com a atribuição revogada', observado: { resposta: x.decisao.resposta, motivo: x.decisao.motivo },
    classe: x.decisao.resposta === 'NEGADO' ? 'DIFERENCA_DELIBERADA' : 'DIVERGENTE', fonte: `docs/banco/ddl/proposta/22_trt.sql L42 (o perfil registra o achado do legado); ${REGRAS_MD} L204, L263 (ACE-R09)` });
}
{ // FL-12: histórico de estados (diferença deliberada).
  const db = novo(); const x = C.executar(db, C.concluirPedido(id(), 1));
  reg('FL-12', { onde: 'sol_eventos no mesmo batch', sondagem: 'uma conclusão', observado: { resposta: x.decisao.resposta, eventosDoPedido: um(db, `SELECT count(*) FROM sol_eventos WHERE solicitacao_id = '${C.PEDIDO_TRT}'`) },
    classe: x.decisao.resposta === 'SUCESSO' ? 'DIFERENCA_DELIBERADA' : 'DIVERGENTE', fonte: 'docs/banco/ddl/proposta/08_sol.sql L177; docs/banco/ddl/proposta/22_trt.sql L6–9' });
}
const cont = {}; for (const r of saida) cont[r.classe] = (cont[r.classe] ?? 0) + 1;
console.log(JSON.stringify({ resumo: { proposta: PROPOSTA, sha: SHA, caso: 'CC-F1', regras: saida.length, classes: cont,
  ambiente: { node: process.version, sqlite: new (await import('node:sqlite')).DatabaseSync(':memory:').prepare('SELECT sqlite_version() AS v').get().v } } }));
