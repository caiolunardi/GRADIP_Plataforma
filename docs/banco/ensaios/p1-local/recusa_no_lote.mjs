// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): DN-2 e DN-3 da
// D-039. O registro da recusa (NEGADO) e do conflito (CONFLITO) dentro do
// mesmo batch da tentativa, em duas instruções condicionadas à marca não
// admitida, comparado com o caminho de dois batches da ferramenta
// (registrarRecusa do ddl.mjs para o NEGADO; para o CONFLITO, o segundo
// batch que a seção 3 de INTEGRIDADE_E_CONCORRENCIA.md descreve). As duas
// instruções novas são montadas da mesma lista de condições da guarda e
// da classificação e leem o instante da marca; vêm depois das escritas,
// antes de a marca sair, para que a classificação leia o estado anterior
// a elas. Cada caso roda no SQLite em memória (a ferramenta) e no D1 local
// (cópia do banco que o `wrangler d1 migrations apply --local` criou), com
// o relógio de teste do ddl.mjs. Dados fictícios. Uso:
//   node --no-warnings recusa_no_lote.mjs <ddl_lib_d1.mjs> <estado modelo> <pasta de trabalho> <ferramentas> <wrangler.jsonc>
import { pathToFileURL } from 'node:url';
import { abrirPonte, fabrica, config, fabricaUnicaCompartilhada } from './d1_sincrono.mjs';

const [lib, modelo, raiz, ferramentas, configuracao] = process.argv.slice(2);
const C = await import(pathToFileURL(lib).href);
const proposta = C.arquivosSql(C.PROPOSTA);
const emitir = (o) => console.log(JSON.stringify(o));
const { uuid } = C;

// ---- As duas instruções de registro no próprio batch ----
const NAO_ADMITIDA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 0)';
const CHAVE = 'CASE WHEN EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec) THEN $outra ELSE $exec END';
export function registroNoLote(uw, outra) {
  const conds = uw.autorizacao.map(([nome, motivo, f]) => [nome, motivo, f(C.INSTANTE)]);
  // A pré-condição de negócio (B) sai da própria guarda (instrução 2), conferida parte a parte.
  const partes = uw.instrucoes[1][0].split('\n        AND ');
  if (partes.length !== conds.length + 3 || conds.some(([, , sql], i) => partes[i + 1] !== sql) || !partes.at(-1).startsWith('NOT EXISTS (SELECT 1 FROM aud_eventos')) throw new Error(`guarda de ${uw.operacao} fora do formato`);
  const precondicao = partes.at(-2);
  const autorizada = conds.map(([, , sql]) => `(${sql})`).join(' AND ');
  const motivo = `CASE ${conds.map(([, m, sql]) => `WHEN NOT (${sql}) THEN '${m}'`).join(' ')} END`;
  const falsas = `'[' || substr(${conds.map(([n, , sql]) => `CASE WHEN NOT (${sql}) THEN ',"${n}"' ELSE '' END`).join(' || ')}, 2) || ']'`;
  const perfil = uw.p.atribuicao ? C.PERFIL_USADO : 'NULL';
  const p = { ...uw.p, outra, tabela: uw.entidade[0], entidade: uw.entidade[1] };
  const negado = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, detalhe_json)
      SELECT ${CHAVE}, ${C.INSTANTE}, 'ACE.ACESSO.NEGAR', 'NEGADO', ${motivo}, $conta, ${C.ATOR}, $sessao, 'API', $tabela, $entidade,
             json_object('operacao', '${uw.operacao}', 'execucao_pedida', $exec, 'condicoes_falsas', json(${falsas}))
      WHERE ${NAO_ADMITIDA} AND NOT (${autorizada})
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ${CHAVE})`;
  const conflito = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${C.INSTANTE}, '${uw.operacao}', 'CONFLITO', $conta, ${C.ATOR}, ${perfil}, $sessao, 'API', $tabela, $entidade
      WHERE ${NAO_ADMITIDA} AND ${autorizada}
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)
        AND NOT (${precondicao})`;
  const instrucoes = [...uw.instrucoes]; instrucoes.splice(-1, 0, [negado, p], [conflito, p]);
  return { ...uw, instrucoes };
}
// O segundo batch do CONFLITO, como a seção 3 descreve hoje (o do NEGADO é o registrarRecusa do ddl.mjs).
function registrarConflito(db, uw, decisao) {
  const perfil = uw.p.atribuicao ? C.PERFIL_USADO : 'NULL';
  return C.emTransacao(db, [[`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, $instante, '${uw.operacao}', 'CONFLITO', $conta, ${C.ATOR}, ${perfil}, $sessao, 'API', $tabela, $entidade
      WHERE NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)`, { ...uw.p, instante: decisao.instante, tabela: uw.entidade[0], entidade: uw.entidade[1] }]]);
}

// ---- Leituras ----
const NEGOCIO = `SELECT
  (SELECT json_group_array(json_array(id, estado_codigo, versao, estado_alterado_em, encerrado_em, protocolo)) FROM (SELECT * FROM sol_solicitacoes ORDER BY id)) AS solicitacoes,
  (SELECT count(*) FROM sol_eventos) AS linha_do_tempo, (SELECT count(*) FROM aud_alteracoes) AS alteracoes,
  (SELECT count(*) FROM int_tarefas) AS tarefas, (SELECT count(*) FROM int_mensagens) AS mensagens,
  (SELECT json_group_array(json_array(id, sala, versao)) FROM (SELECT * FROM gh_linhas ORDER BY id)) AS linhas_da_grade,
  (SELECT json_group_array(json_array(tipo_codigo, periodo_chave, ultimo_numero)) FROM sol_sequencias_protocolo) AS sequencias,
  (SELECT json_group_array(json_array(solicitacao_id, conferencia_iniciada_em)) FROM col_pedidos) AS col_pedidos,
  (SELECT count(*) FROM aud_eventos WHERE resultado = 'SUCESSO') AS sucessos`;
const negocio = (db) => ({ ...db.prepare(NEGOCIO).get() });
const marcas = (db) => db.prepare('SELECT count(*) AS n FROM sis_execucoes_em_curso').get().n;
const eventos = (db) => db.prepare('SELECT * FROM aud_eventos ORDER BY seq').all().map(({ seq, ...e }) => ({ ...e, detalhe_json: e.detalhe_json ? JSON.parse(e.detalhe_json) : null }));

// ---- Preparações (as mesmas instruções dos cenários C11, C12 e C13 do ddl.mjs) ----
const revogarComSessoes = (db) => C.emTransacao(db, [
  ["UPDATE ace_atribuicoes SET revogada_em = $agora, revogada_por_pessoa_id = $gestor, motivo_revogacao = 'revogacao ficticia (cenario C12)', versao = versao + 1 WHERE id = $atribuicao AND revogada_em IS NULL", { agora: C.AGORA, gestor: C.P_GESTOR, atribuicao: C.ATRIB_TRT }],
  ["UPDATE ace_sessoes SET encerrada_em = $agora, motivo_encerramento = 'REVOGACAO' WHERE encerrada_em IS NULL AND identidade_id IN (SELECT i.id FROM ace_identidades AS i JOIN ace_atribuicoes AS a ON a.pessoa_id = i.pessoa_id WHERE a.id = $atribuicao)", { agora: C.AGORA, atribuicao: C.ATRIB_TRT }],
  ["INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal, entidade_tabela, entidade_id) VALUES ($exec, $agora, 'ACE.ATRIBUICAO.REVOGAR', 'SUCESSO', $conta, $gestor, 'API', 'ace_atribuicoes', $atribuicao)", { exec: uuid(141), agora: C.AGORA, conta: C.I_GESTOR, gestor: C.P_GESTOR, atribuicao: C.ATRIB_TRT }],
]);
const revogarSo = (db) => db.exec(`UPDATE ace_atribuicoes SET revogada_em = '${C.AGORA}', revogada_por_pessoa_id = '${C.P_GESTOR}', motivo_revogacao = 'revogacao ficticia (cenario C12)', versao = versao + 1 WHERE id = '${C.ATRIB_TRT}'`);
const PRAZO = '2027-03-01T13:00:00.000Z'; const NA_DECISAO = '2027-03-01T13:00:01.000Z';
const gradeDoC12j = (db) => db.exec(`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal) VALUES ('${uuid(201)}', '${C.AGORA}', 'GH.ENVIO.APLICAR', 'SUCESSO', '${C.I_EQUIPE}', '${C.P_EQUIPE}', 'API');
  INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20271', 'ATUAL', 'ENVIO', '${C.AGORA}');
  INSERT INTO gh_envios (id, periodo_letivo_id, modo, formato, previa_assinatura, linhas_total, aplicado_em, aplicado_por_pessoa_id, execucao_id) VALUES ('${uuid(202)}', '20271', 'ABERTURA', 'grade-horaria-envio/1', '${'0'.repeat(64)}', 2, '${C.AGORA}', '${C.P_EQUIPE}', '${uuid(201)}');
  INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, criada_em, atualizada_em) VALUES ('${C.DISC_PSC}', 'PSC9901', 'Disciplina Ficticia Dois', 'IP', 'ATIVA', '${C.AGORA}', '${C.AGORA}');
  INSERT INTO gh_linhas (id, periodo_letivo_id, grupo_codigo, ordem, origem, envio_id, disciplina_id, codigo_no_envio, nome_no_envio, atualizada_em) VALUES
    ('${uuid(203)}', '20271', 'PSA', 1, 'ENVIO', '${uuid(202)}', '${C.DISC}', 'PSA9901', 'Disciplina Ficticia', '${C.AGORA}'),
    ('${uuid(204)}', '20271', 'PSC', 1, 'ENVIO', '${uuid(202)}', '${C.DISC_PSC}', 'PSC9901', 'Disciplina Ficticia Dois', '${C.AGORA}');
  INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em, definido_por_pessoa_id) VALUES ('${C.ATRIB_GH}', 'PSA', '${C.AGORA}', '${C.P_GESTOR}');`);
// C13f: uma escrita que falha depois de a guarda admitir.
const comEscritaQueFalha = (uw) => { const i = [...uw.instrucoes]; i.splice(-1, 0, [`UPDATE sol_solicitacoes SET estado_codigo = 'INEXISTENTE' WHERE id = $id AND ${C.MARCA}`, uw.p]); return { ...uw, instrucoes: i }; };

// Cada caso: preparação e passos; um passo é [uw, chave livre para a recusa, resposta esperada, motivo esperado] ou uma ação.
const CASOS = [
  ['versao_superada_e_repeticoes (C1)', null, [
    [() => C.concluirPedido(uuid(101), 1), uuid(301), 'SUCESSO'],
    [() => C.concluirPedido(uuid(101), 2), uuid(302), 'REPETICAO'],
    [() => C.concluirPedido(uuid(102), 1), uuid(303), 'CONFLITO'],
    [() => C.concluirPedido(uuid(102), 1), uuid(304), 'REPETICAO'],
  ]],
  ['revogacao_confirmada (C12b)', revogarComSessoes, [
    [() => C.concluirPedido(uuid(132), 1), uuid(142), 'NEGADO', 'ATRIBUICAO_REVOGADA'],
    [() => C.concluirPedido(uuid(132), 1), uuid(305), 'NEGADO', 'ATRIBUICAO_REVOGADA'],
  ]],
  ['repeticao_depois_da_revogacao (C12e)', null, [
    [() => C.concluirPedido(uuid(135), 1), uuid(306), 'SUCESSO'],
    [() => C.concluirPedido(uuid(135), 1), uuid(307), 'REPETICAO'],
    [revogarSo],
    [() => C.concluirPedido(uuid(135), 1), uuid(144), 'NEGADO', 'ATRIBUICAO_REVOGADA'],
  ]],
  ['vigencia_no_instante_da_decisao (C13a)', (db) => { db.exec(`UPDATE ace_atribuicoes SET fim_em = '${PRAZO}' WHERE id = '${C.ATRIB_TRT}'`); C.acertarRelogio(db, NA_DECISAO); }, [
    [() => C.concluirPedido(uuid(190), 1), uuid(191), 'NEGADO', 'ATRIBUICAO_FORA_DA_VIGENCIA'],
  ]],
  ['sessao_no_instante_da_decisao (C13b)', (db) => { db.exec(`UPDATE ace_sessoes SET expira_em = '${PRAZO}' WHERE id IN ('${C.S_EQUIPE}', '${C.S_ALUNO}')`); C.acertarRelogio(db, NA_DECISAO); }, [
    [() => C.concluirPedido(uuid(192), 1), uuid(193), 'NEGADO', 'SESSAO_INVALIDA'],
    [() => C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(194)), uuid(195), 'NEGADO', 'SESSAO_INVALIDA'],
  ]],
  ['fora_do_escopo (C12j)', gradeDoC12j, [
    [() => C.salvarLinha(uuid(205), uuid(203), 'Sala ficticia 1', 1), uuid(308), 'SUCESSO'],
    [() => C.salvarLinha(uuid(206), uuid(204), 'Sala ficticia 2', 1), uuid(207), 'NEGADO', 'FORA_DO_ESCOPO'],
  ]],
  ['correcao_depois_da_conferencia (C11c)', (db) => { C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(161))); db.exec(`INSERT INTO col_pedidos (solicitacao_id, colacao_periodo_id) VALUES ('${C.PEDIDO_COL_A}', '20271')`); }, [
    [() => C.corrigirColacao(uuid(121)), uuid(309), 'SUCESSO'],
    [(db) => db.exec(`UPDATE col_pedidos SET conferencia_iniciada_em = '${C.AGORA}' WHERE solicitacao_id = '${C.PEDIDO_COL_A}' AND conferencia_iniciada_em IS NULL`)],
    [() => C.corrigirColacao(uuid(122)), uuid(310), 'CONFLITO'],
    [() => C.corrigirColacao(uuid(122)), uuid(311), 'REPETICAO'],
  ]],
  ['falha_do_proprio_batch (C13f)', null, [
    [() => comEscritaQueFalha(C.concluirPedido(uuid(210), 1)), uuid(312), 'FALHA'],
  ]],
];

// Roda um caso por um caminho; devolve, passo a passo, a resposta, a trilha depois do 1º batch e no fim, e o negócio.
function rodar(novo, [nome, preparar, passos], caminho) {
  const db = novo(); C.dadosFicticios(db); if (preparar) preparar(db);
  const saida = [];
  for (const passo of passos) {
    if (passo.length === 1) { passo[0](db); continue; }
    const [montar, outra, esperada, motivo] = passo;
    const uw = montar(); const n0 = eventos(db).length; const antes = negocio(db);
    const x = C.executar(db, caminho === 'um_batch' ? registroNoLote(uw, outra) : uw);
    const depoisDoPrimeiro = eventos(db).slice(n0);
    let segundo = null;
    if (caminho === 'dois_batches' && x.decisao.resposta === 'NEGADO') segundo = C.registrarRecusa(db, uw, x.decisao, outra).ok;
    if (caminho === 'dois_batches' && x.decisao.resposta === 'CONFLITO') segundo = registrarConflito(db, uw, x.decisao).ok;
    const novos = eventos(db).slice(n0); const depois = negocio(db);
    const d = x.decisao;
    const ok = d.resposta === esperada && (!motivo || d.motivo === motivo)
      && (['NEGADO', 'CONFLITO'].includes(esperada) ? novos.length === 1 && novos[0].ocorrido_em === d.instante && novos[0].resultado === esperada : novos.length === (esperada === 'SUCESSO' ? 1 : 0))
      && (esperada === 'SUCESSO' || JSON.stringify(antes) === JSON.stringify(depois)) && marcas(db) === 0;
    saida.push({ exec: uw.p.exec.slice(-3), resposta: d.resposta, motivo: d.motivo ?? null, registrado: d.registrado ?? null, instante: d.instante ?? null,
      segundo_batch: segundo, trilha_depois_do_1o_batch: depoisDoPrimeiro.map((e) => e.resultado), eventos_novos: novos,
      negocio_igual: JSON.stringify(antes) === JSON.stringify(depois), negocio_depois: depois, marcas: marcas(db), ok });
  }
  return saida;
}

const sqlite = () => C.novoBanco(proposta);
config.contagem = 'changes()';
const ponte = abrirPonte({ ferramentas, configuracao, maxAbertos: 3 });
const d1 = fabrica(ponte, modelo, raiz);
const tiraVariavel = (passos) => passos.map(({ negocio_depois, ...p }) => p);
const resumo = [];
for (const caso of CASOS) {
  const r = { sqlite_um: rodar(sqlite, caso, 'um_batch'), sqlite_dois: rodar(sqlite, caso, 'dois_batches'), d1_um: rodar(d1, caso, 'um_batch'), d1_dois: rodar(d1, caso, 'dois_batches') };
  const semTrilha1 = (ps) => ps.map(({ trilha_depois_do_1o_batch, segundo_batch, ...p }) => p);
  // Na FALHA, o texto do erro é do motor (o D1 acrescenta "D1_ERROR:" e o código estendido); compara-se a causa.
  const motor = (ps) => JSON.stringify(ps.map((p) => (p.resposta === 'FALHA' ? { ...p, motivo: /FOREIGN KEY constraint failed/.test(p.motivo) ? 'FOREIGN KEY constraint failed' : p.motivo } : p)));
  const iguaisEntreMotores = motor(r.sqlite_um) === motor(r.d1_um) && motor(r.sqlite_dois) === motor(r.d1_dois);
  const iguaisEntreCaminhos = JSON.stringify(semTrilha1(r.sqlite_um)) === JSON.stringify(semTrilha1(r.sqlite_dois)) && JSON.stringify(semTrilha1(r.d1_um)) === JSON.stringify(semTrilha1(r.d1_dois));
  const todosOk = Object.values(r).every((ps) => ps.every((p) => p.ok));
  emitir({ caso: caso[0], todos_ok: todosOk, iguais_entre_sqlite_e_d1: iguaisEntreMotores, mesmo_resultado_em_um_e_dois_batches: iguaisEntreCaminhos,
    passos: r.d1_um.map((p, i) => ({ resposta: p.resposta, motivo: p.motivo, ...(p.resposta === 'FALHA' ? { motivo_no_sqlite: r.sqlite_um[i].motivo } : {}), registrado: p.registrado, instante: p.instante,
      trilha_depois_do_1o_batch: { um_batch: p.trilha_depois_do_1o_batch, dois_batches: r.d1_dois[i].trilha_depois_do_1o_batch },
      evento_registrado: p.eventos_novos.filter((e) => e.resultado !== 'SUCESSO'), negocio_igual: p.negocio_igual })),
    ...(iguaisEntreMotores ? {} : { divergencia: { sqlite_um: tiraVariavel(r.sqlite_um), d1_um: tiraVariavel(r.d1_um) } }) });
  resumo.push({ caso: caso[0], todos_ok: todosOk, iguais_entre_sqlite_e_d1: iguaisEntreMotores, mesmo_resultado_em_um_e_dois_batches: iguaisEntreCaminhos });
}
emitir({ resumo_dn2_dn3: { casos: resumo.length, todos_ok: resumo.every((x) => x.todos_ok), iguais_entre_sqlite_e_d1: resumo.every((x) => x.iguais_entre_sqlite_e_d1), mesmo_resultado_em_um_e_dois_batches: resumo.every((x) => x.mesmo_resultado_em_um_e_dois_batches) } });
if (process.env.ENSAIO_BANCO_UNICO) {
  // Banco único (prova remota): devolve o banco à foto e registra o custo dos reinícios.
  const fim = fabricaUnicaCompartilhada(ponte).encerrar();
  emitir({ id: 'custo-banco-unico', reinicios: fim.reinicios, refeitos_por_inteiro: fim.refeitos_por_inteiro, marcas_antes_do_reinicio: fim.marcas, reinicio: { instrucoes: fim.instrucoes, linhas_lidas: fim.linhas_lidas, linhas_escritas: fim.linhas_escritas }, total_da_ponte: ponte.chamar({ op: 'custo' }).valor });
}
await ponte.encerrar();
