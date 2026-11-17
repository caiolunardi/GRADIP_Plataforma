// Unidade de trabalho do Worker (pacote P2 do banco; INTEGRIDADE_E_CONCORRENCIA.md,
// seção 3; ADR-B004 aceito pela D-041). Toda alteração é um batch só:
//   1. marca, com o instante da decisão lido uma vez do relógio do banco e
//      a impressão digital do conteúdo (I-1);
//   2. guarda: admite a marca só se valem, nesse instante e no estado da
//      transação, a autorização (A, ACE-R09), a pré-condição de negócio (B),
//      a execução nova (C) e, no envio, a chave de envio livre;
//   3. classificação: as mesmas condições, com o mesmo instante, para o
//      Worker saber depois por que a marca não foi admitida;
//   4. o evento de auditoria do sucesso (AUD-R01), as escritas do módulo e
//      as reações no mesmo batch, todas presas à marca admitida;
//   5. o registro da recusa (NEGADO), do conflito (CONFLITO) e da repetição
//      com conteúdo divergente (RECUSADO), presos à marca não admitida, com
//      o mesmo instante (DN-2 e DN-3, decididos pela D-041);
//   6. a retirada da marca, admitida ou não.
// A guarda, a classificação e os registros saem da mesma lista de condições,
// para que nunca divirjam. Nenhuma instrução usa a hora do Worker.
import { lote } from './d1.mjs';

export const RELOGIO_DO_BANCO = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
export const INSTANTE = '(SELECT iniciada_em FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
export const IMPRESSAO = '(SELECT impressao FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
export const MARCA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)';
export const NAO_ADMITIDA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 0)';
export const ATOR = '(SELECT pessoa_id FROM ace_identidades WHERE id = $conta)';
export const PERFIL_USADO = '(SELECT perfil_codigo FROM ace_atribuicoes WHERE id = $atribuicao)';
export const SEQ_DO_EVENTO = '(SELECT seq FROM aud_eventos WHERE execucao_id = $exec)';
const EXECUCAO_NOVA = 'NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)';
const CHAVE_LIVRE = 'NOT EXISTS (SELECT 1 FROM sol_solicitacoes WHERE chave_envio = $chave)';
// SOL-R03: a chave de envio ocupada só devolve o pedido à conta que o enviou.
const CHAVE_DA_CONTA = 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE chave_envio = $chave AND identidade_id IS $conta)';

// [condição, motivo da recusa, SQL em função do instante t], na ordem em
// que o motivo é escolhido: a causa (bloqueio, revogação, vigência) antes
// da sessão, porque revogar e bloquear também encerram as sessões (ACE-R06).
// Início da atribuição inclusivo; fim e expiração da sessão exclusivos.
export const CONTA_ATIVA = ['conta_ativa', 'CONTA_BLOQUEADA', () => 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND bloqueada_em IS NULL)'];
export const SESSAO_ABERTA = ['sessao_aberta', 'SESSAO_INVALIDA', (t) => `EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND identidade_id = $conta AND encerrada_em IS NULL AND ${t} < expira_em)`];
// A operação do código precisa estar em ace_operacoes no mesmo módulo, com a
// mesma natureza e a mesma classe de autorização que o código usa (ACE-R09,
// ADR-B009): uma divergência no catálogo do banco recusa a alteração no
// próprio batch, mesmo que tenha surgido depois da preparação.
const operacaoConforme = (operacao, exige, { modulo, natureza } = {}) => ['operacao_conforme', 'OPERACAO_DIVERGENTE_DO_CATALOGO',
  () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND modulo_codigo = '${modulo ?? operacao.split('.')[0].toLowerCase()}' AND natureza = '${natureza ?? 'ALTERACAO'}' AND exige = '${exige}')`];
export const autorizacaoPerfil = (operacao, escopo, classe) => [
  CONTA_ATIVA,
  operacaoConforme(operacao, 'PERFIL', classe),
  ['atribuicao_da_conta', 'ATRIBUICAO_DE_OUTRA_CONTA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta WHERE a.id = $atribuicao AND (a.pessoa_id = i.pessoa_id OR a.unidade_id = i.unidade_id))'],
  ['atribuicao_nao_revogada', 'ATRIBUICAO_REVOGADA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)'],
  ['atribuicao_vigente', 'ATRIBUICAO_FORA_DA_VIGENCIA', (t) => `EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND inicio_em <= ${t} AND (fim_em IS NULL OR ${t} < fim_em))`],
  ['perfil_com_operacao', 'PERFIL_SEM_OPERACAO', () => `EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_perfis AS p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1 JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo JOIN ace_operacoes AS o ON o.codigo = po.operacao_codigo AND o.ativa = 1 WHERE a.id = $atribuicao AND po.operacao_codigo = '${operacao}')`],
  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', () => escopo]] : []),
  SESSAO_ABERTA,
];
export const autorizacaoConta = (operacao, titular, classe) => [
  CONTA_ATIVA,
  operacaoConforme(operacao, 'CONTA_INSTITUCIONAL', classe),
  ['operacao_ativa', 'OPERACAO_INATIVA', () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND ativa = 1)`],
  ...(titular ? [['titular', 'FORA_DO_ESCOPO', () => titular]] : []),
  SESSAO_ABERTA,
];

const CODIGO = /^[A-Z][A-Z0-9_]*\.[A-Z0-9_]+\.[A-Z0-9_]+$/;
const TABELA = /^[a-z]+_[a-z0-9_]+$/;
const ou = (lista) => lista.map((s) => `(${s})`).join(' AND ') || '1';

// operacao: código; autorizacao: lista acima; precondicao: [[nome, motivo, sql]];
// entidade: tabela do registro afetado (o id vai em p.entidade);
// envio: true quando a operação cria um pedido com chave de envio (p.chave);
// escritas: SQL das alterações, todas com a marca (MARCA) na condição;
// p: parâmetros, com exec, conta, sessao, impressao e outra (e atribuicao na classe PERFIL).
export function unidadeDeTrabalho({ operacao, autorizacao, precondicao = [], entidade, envio = false, escritas, p, detalheConflito }) {
  if (!CODIGO.test(operacao)) throw new Error(`código de operação fora da forma: ${operacao}`);
  if (!TABELA.test(entidade)) throw new Error(`tabela da entidade fora da forma: ${entidade}`);
  for (const k of ['exec', 'conta', 'sessao', 'impressao', 'outra', 'entidade']) if (p[k] === undefined) throw new Error(`unidade de trabalho sem $${k}`);
  if (envio && p.chave === undefined) throw new Error('envio sem $chave');
  if (escritas.some((sql) => !sql.includes(MARCA))) throw new Error(`${operacao}: escrita sem a marca admitida na condição`);
  const auth = autorizacao.map(([nome, motivo, f]) => [nome, motivo, f(INSTANTE)]);
  const pre = precondicao.map(([nome, motivo, sql]) => [`pre_${nome}`, motivo, sql]);
  const autorizada = ou(auth.map(([, , s]) => s));
  const preValida = ou(pre.map(([, , s]) => s));
  const guarda = [...auth.map(([, , s]) => s), ...pre.map(([, , s]) => s), ...(envio ? [CHAVE_LIVRE] : []), EXECUCAO_NOVA].join('\n        AND ');
  const perfil = p.atribuicao !== undefined ? PERFIL_USADO : 'NULL';
  const classificacao = `SELECT m.admitida, m.iniciada_em AS instante, m.impressao AS impressao,
        ${[...auth, ...pre].map(([nome, , s]) => `${s} AS ${nome}`).join(',\n        ')},
        ${envio ? `${CHAVE_LIVRE} AS chave_livre, ${CHAVE_DA_CONTA} AS chave_da_conta, (SELECT envio_impressao FROM sol_solicitacoes WHERE chave_envio = $chave AND identidade_id IS $conta) AS chave_impressao, (SELECT id FROM sol_solicitacoes WHERE chave_envio = $chave AND identidade_id IS $conta) AS chave_entidade,` : ''}
        e.operacao_codigo AS anterior_operacao, e.resultado AS anterior_resultado, e.motivo_codigo AS anterior_motivo,
        e.ator_identidade_id AS anterior_conta, e.impressao_conteudo AS anterior_impressao, e.entidade_id AS anterior_entidade,
        json_extract(e.detalhe_json, '$.operacao') AS anterior_pedida
      FROM sis_execucoes_em_curso AS m LEFT JOIN aud_eventos AS e ON e.execucao_id = m.execucao_id
      WHERE m.execucao_id = $exec`;
  const sucesso = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo)
      SELECT $exec, ${INSTANTE}, '${operacao}', 'SUCESSO', $conta, ${ATOR}, ${perfil}, $sessao, 'API', '${entidade}', $entidade, ${IMPRESSAO} WHERE ${MARCA}`;
  // NEGADO: na chave pedida, se ela ainda não tem evento; senão, na chave nova ($outra), que aponta a pedida.
  const chaveDaRecusa = 'CASE WHEN EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec) THEN $outra ELSE $exec END';
  const motivoAuth = `CASE ${auth.map(([, m, s]) => `WHEN NOT (${s}) THEN '${m}'`).join(' ')} END`;
  const falsasAuth = `'[' || substr(${auth.map(([n, , s]) => `CASE WHEN NOT (${s}) THEN ',"${n}"' ELSE '' END`).join(' || ')}, 2) || ']'`;
  const negado = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json)
      SELECT ${chaveDaRecusa}, ${INSTANTE}, 'ACE.ACESSO.NEGAR', 'NEGADO', ${motivoAuth}, $conta, ${ATOR}, $sessao, 'API', '${entidade}', $entidade, ${IMPRESSAO},
             json_object('operacao', '${operacao}', 'execucao_pedida', $exec, 'condicoes_falsas', json(${falsasAuth}))
      WHERE ${NAO_ADMITIDA} AND NOT (${autorizada})
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ${chaveDaRecusa})`;
  // CONFLITO: autorizado, execução nova, chave de envio livre e pré-condição falsa; na chave pedida.
  const motivoPre = pre.length ? `CASE ${pre.map(([, m, s]) => `WHEN NOT (${s}) THEN '${m}'`).join(' ')} END` : 'NULL';
  const falsasPre = pre.length ? `'[' || substr(${pre.map(([n, , s]) => `CASE WHEN NOT (${s}) THEN ',"${n.slice(4)}"' ELSE '' END`).join(' || ')}, 2) || ']'` : "'[]'";
  const conflito = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json)
      SELECT $exec, ${INSTANTE}, '${operacao}', 'CONFLITO', ${motivoPre}, $conta, ${ATOR}, ${perfil}, $sessao, 'API', '${entidade}', $entidade, ${IMPRESSAO},
             json_object('condicoes_falsas', json(${falsasPre})${detalheConflito ? `, 'conflitos', json(${detalheConflito})` : ''})
      WHERE ${NAO_ADMITIDA} AND ${autorizada} AND ${EXECUCAO_NOVA}${envio ? ` AND ${CHAVE_LIVRE}` : ''}
        AND NOT (${preValida})`;
  // RECUSADO: autorizado, mas a chave já tem evento de outra conta ou operação,
  // ou o mesmo pedido com outro conteúdo, ou a chave de envio já tem pedido
  // de outra conta (CHAVE_EM_USO, SOL-R03) ou com outro conteúdo (CL-1, I-1).
  // Vai na chave nova, que aponta a pedida; nada do evento anterior nem do
  // pedido da chave é copiado.
  const mesmaOrigem = `EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec AND ator_identidade_id IS $conta AND (operacao_codigo = '${operacao}' OR (operacao_codigo = 'ACE.ACESSO.NEGAR' AND json_extract(detalhe_json, '$.operacao') = '${operacao}')))`;
  const mesmoConteudo = `EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec AND impressao_conteudo IS ${IMPRESSAO})`;
  const chaveDivergente = envio ? `(${EXECUCAO_NOVA} AND NOT ${CHAVE_LIVRE} AND NOT EXISTS (SELECT 1 FROM sol_solicitacoes WHERE chave_envio = $chave AND identidade_id IS $conta AND envio_impressao IS ${IMPRESSAO}))` : '0';
  const recusado = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json)
      SELECT $outra, ${INSTANTE}, '${operacao}', 'RECUSADO',
             CASE WHEN NOT ${EXECUCAO_NOVA} AND NOT ${mesmaOrigem} THEN 'CHAVE_REAPROVEITADA' WHEN NOT ${EXECUCAO_NOVA} THEN 'CONTEUDO_DIVERGENTE'${envio ? ` WHEN NOT ${CHAVE_DA_CONTA} THEN 'CHAVE_EM_USO'` : ''} ELSE 'CHAVE_ENVIO_DIVERGENTE' END,
             $conta, ${ATOR}, $sessao, 'API', '${entidade}', $entidade, ${IMPRESSAO}, json_object('operacao', '${operacao}', 'execucao_pedida', $exec)
      WHERE ${NAO_ADMITIDA} AND ${autorizada}
        AND ((NOT ${EXECUCAO_NOVA} AND NOT (${mesmaOrigem} AND ${mesmoConteudo})) OR ${chaveDivergente})
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $outra)`;
  const instrucoes = [
    [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em, impressao) VALUES ($exec, '${operacao}', ${RELOGIO_DO_BANCO}, $impressao)`, p],
    [`UPDATE sis_execucoes_em_curso SET admitida = 1
      WHERE execucao_id = $exec
        AND ${guarda}`, p],
    [classificacao, p],
    [sucesso, p],
    ...escritas.map((sql) => [sql, p]),
    [negado, p], [conflito, p], [recusado, p],
    ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],
  ];
  return { operacao, autorizacao: auth, precondicao: pre, envio, entidade, p, instrucoes, escritas: escritas.length };
}

// O que o Worker responde, só com o resultado do batch: a linha da
// classificação (instrução 3), que traz a admissão e o instante da decisão.
// Precedência: autorização, repetição da execução, chave de envio, pré-condição.
export function decidir(res, uw) {
  if (!res.ok) return { resposta: 'FALHA', motivo: res.erro };
  const c = res.leituras[0];
  if (!c) return { resposta: 'FALHA', motivo: 'SEM_CLASSIFICACAO' };
  const instante = c.instante;
  if (c.admitida === 1) return { resposta: 'SUCESSO', instante };
  const falsas = uw.autorizacao.filter(([nome]) => c[nome] !== 1);
  if (falsas.length) return { resposta: 'NEGADO', motivo: falsas[0][1], falsas: falsas.map(([nome]) => nome), chaveLivre: c.anterior_resultado === null, instante };
  if (c.anterior_resultado !== null) {
    const mesmaConta = c.anterior_conta === (uw.p.conta ?? null);
    const mesmaOperacao = c.anterior_operacao === uw.operacao || (c.anterior_operacao === 'ACE.ACESSO.NEGAR' && c.anterior_pedida === uw.operacao);
    if (!(mesmaConta && mesmaOperacao)) return { resposta: 'RECUSADO', motivo: 'CHAVE_REAPROVEITADA', instante };
    if (c.anterior_impressao !== c.impressao) return { resposta: 'RECUSADO', motivo: 'CONTEUDO_DIVERGENTE', instante };
    return { resposta: 'REPETICAO', registrado: c.anterior_resultado, motivo: c.anterior_motivo, entidade: c.anterior_entidade, instante };
  }
  if (uw.envio && c.chave_livre !== 1) {
    if (c.chave_da_conta !== 1) return { resposta: 'RECUSADO', motivo: 'CHAVE_EM_USO', instante };
    if (c.chave_impressao !== null && c.chave_impressao === c.impressao) return { resposta: 'REPETICAO', registrado: 'SUCESSO', entidade: c.chave_entidade, instante };
    return { resposta: 'RECUSADO', motivo: 'CHAVE_ENVIO_DIVERGENTE', instante };
  }
  const prefalsas = uw.precondicao.filter(([nome]) => c[nome] !== 1);
  if (prefalsas.length) return { resposta: 'CONFLITO', motivo: prefalsas[0][1], falsas: prefalsas.map(([nome]) => nome.slice(4)), instante };
  return { resposta: 'FALHA', motivo: 'MARCA_NAO_ADMITIDA', instante };
}

export async function executar(db, uw) {
  const res = await lote(db, uw.instrucoes);
  return { ...res, decisao: decidir(res, uw) };
}

// Recusa antes do batch de alteração (validação, módulo não habilitado,
// checagem prévia): o Worker grava só o evento, num batch próprio, com a
// hora em que decidiu, a dele ($agora). Nada do negócio é tocado.
export function recusaPrevia({ operacao, resultado, motivo, entidade, p, detalhe = {} }) {
  const negar = resultado === 'NEGADO';
  const chave = 'CASE WHEN EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec) THEN $outra ELSE $exec END';
  return [[`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json)
      SELECT ${chave}, $agora, '${negar ? 'ACE.ACESSO.NEGAR' : operacao}', '${resultado}', '${motivo}', $conta, ${ATOR}, $sessao, 'API', ${entidade && p.entidade != null ? `'${entidade}', $entidade` : 'NULL, NULL'}, $impressao, $detalhe
      WHERE NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ${chave})`,
  { ...p, detalhe: JSON.stringify({ operacao, execucao_pedida: p.exec_pedida ?? null, etapa: 'antes_do_batch', ...detalhe }) }]];
}
