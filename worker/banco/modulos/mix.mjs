// Matrícula dos intercambistas (B9): inclusão e exclusão com janelas
// independentes, formulário do aluno e gerenciador da equipe.
// O e-mail gravado é o da sessão. A consulta só devolve o que é da conta.
// A decisão só altera disciplina ainda pendente do próprio pedido.
// Comportamento confirmado pelo Caio em 06/12/2026: a conta do portal não
// cria pessoa; a contagem oficial é por disciplina e o número de alunos
// também aparece; cada envio tem de 1 a 15 disciplinas; inclusão repetida é
// recusada; exclusão só vale depois de inclusão deferida vigente, sem linha
// livre; turma vazia é omitida; a busca de concluídos devolve no máximo 50
// e a lista inicial traz 10; esta versão não reabre; o protocolo é
// INT-AAAAS-NNNNN. A saudação dos e-mails está em intercambio-texto.mjs.
import { MARCA, INSTANTE, ATOR } from '../unidade.mjs';
import { CONTAS_DA_PESSOA } from '../pessoas-regras.mjs';
import { recebimento, validarRecebimento, pedidoGravado, eventoInterno, mudancaCondicional, notificacaoDoPedido } from './sol.mjs';
import { alteracao } from './aud.mjs';
import { servicoAbertoPorCodigo, instrucoesPeriodo } from './ins.mjs';
import { ehUuid } from '../uuid.mjs';
import { primeira, todas } from '../d1.mjs';
import { instrucoesDeMensagem, responderParaDaMensagem } from './int.mjs';
import { podeSolicitarSql } from '../trt-modo.mjs';
import { seloComposto } from '../../../shared/intercambio-selo.mjs';
import { LIMITE_DISCIPLINAS, LIMITE_DISCIPLINA, LIMITE_TURMA, LIMITE_OBSERVACOES, LIMITE_MOTIVO, RESPONDER_PARA, limparLivre, chaveDisciplina, assuntoConfirmacao, assuntoResultado, partesConfirmacao, textoResultado } from '../../../shared/intercambio-texto.mjs';

export const MODULO = 'mix';
const ALUNO = "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE = "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
const lit = (s) => `'${String(s).replaceAll("'", "''")}'`;
const da = (alias) => `(${alias}.identidade_id IN ${CONTAS_DA_PESSOA} OR ${alias}.solicitante_pessoa_id = (SELECT pessoa_id FROM ace_identidades WHERE id = $conta))`;
const parse = (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].dados) : null);

export function modoMix(env = {}) {
  if (env.PORTAL_REAL !== '1') return 'P3';
  return env.MIX_LIBERADO === '1' ? 'LIBERADO' : 'ENSAIO';
}
export const emEnsaioMix = (env) => modoMix(env) === 'ENSAIO';

const instanteDe = (agora) => Date.parse(typeof agora === 'function' ? agora() : agora);
function periodoDe(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const semestre = Number(p.month) <= 6 ? 1 : 2;
  return { id: `${p.year}${semestre}`, ano: Number(p.year), semestre };
}
const servicoDa = (modalidade) => (modalidade === 'INCLUSAO' ? 'MIX_INC' : 'MIX_EXC');
const abertoDe = (codigo) => servicoAbertoPorCodigo(`'${codigo}'`);
const fimDe = (codigo) => `(SELECT jn.fecha_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo = jn.servico_codigo WHERE sv.codigo = '${codigo}' AND sv.ativo = 1 AND jn.abre_em <= ${INSTANTE} AND ${INSTANTE} <= jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
const proximaDe = (codigo) => `(SELECT min(jn.abre_em) FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo = jn.servico_codigo WHERE sv.codigo = '${codigo}' AND sv.ativo = 1 AND jn.abre_em > ${INSTANTE})`;

const matriculada = (chave) => `EXISTS (
  SELECT 1 FROM mix_itens AS i JOIN mix_pedidos AS p ON p.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id
  WHERE i.chave = ${chave} AND p.modalidade = 'INCLUSAO' AND i.situacao = 'DEFERIDO' AND ${da('s')}
  AND NOT EXISTS (
    SELECT 1 FROM mix_itens AS e JOIN mix_pedidos AS pe ON pe.solicitacao_id = e.solicitacao_id JOIN sol_solicitacoes AS se ON se.id = e.solicitacao_id
    WHERE e.chave = i.chave AND pe.modalidade = 'EXCLUSAO' AND e.situacao = 'DEFERIDO' AND e.decidida_em >= i.decidida_em AND ${da('se')}))`;
const pendenteTipo = (chave, modalidade) => `EXISTS (
  SELECT 1 FROM mix_itens AS i JOIN mix_pedidos AS p ON p.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id
  WHERE i.chave = ${chave} AND p.modalidade = '${modalidade}' AND i.situacao = 'PENDENTE' AND ${da('s')})`;

const CAMPOS_ENVIO = new Set(['id', 'chave_envio', 'modalidade', 'disciplinas', 'observacoes', 'nome_informado', 'numero_usp_informado']);
export function validarEnvioMix(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { motivo: 'CAMPO_INVALIDO' };
  const extra = Object.keys(d).find((k) => !CAMPOS_ENVIO.has(k));
  if (extra) return { motivo: 'CAMPO_INVALIDO', campo: extra };
  if (!['INCLUSAO', 'EXCLUSAO'].includes(d.modalidade)) return { motivo: 'CAMPO_INVALIDO', campo: 'modalidade' };
  if (!Array.isArray(d.disciplinas) || !d.disciplinas.length || d.disciplinas.length > LIMITE_DISCIPLINAS) return { motivo: 'LIMITE_DE_DISCIPLINAS', campo: 'disciplinas' };
  const chaves = [];
  for (const item of d.disciplinas) {
    if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).some((k) => !['codigo', 'turma'].includes(k))) return { motivo: 'CAMPO_INVALIDO', campo: 'disciplinas' };
    const codigo = limparLivre(item.codigo, LIMITE_DISCIPLINA);
    if (!codigo) return { motivo: 'DISCIPLINA_INVALIDA', campo: 'disciplinas' };
    if (item.turma !== undefined && item.turma !== null && item.turma !== '' && !limparLivre(item.turma, LIMITE_TURMA)) return { motivo: 'TURMA_INVALIDA', campo: 'disciplinas' };
    chaves.push(chaveDisciplina(codigo));
  }
  if (new Set(chaves).size !== chaves.length) return { motivo: 'DISCIPLINA_REPETIDA', campo: 'disciplinas' };
  if (d.observacoes !== undefined && d.observacoes !== null && d.observacoes !== '' && !limparLivre(d.observacoes, LIMITE_OBSERVACOES)) return { motivo: 'TEXTO_LONGO_DEMAIS', campo: 'observacoes' };
  if (d.nome_informado !== undefined && d.nome_informado !== null && d.nome_informado !== '' && !limparLivre(d.nome_informado, 200)) return { motivo: 'CAMPO_INVALIDO', campo: 'nome_informado' };
  if (d.numero_usp_informado !== undefined && d.numero_usp_informado !== null && d.numero_usp_informado !== '' && !/^[0-9]{1,15}$/.test(d.numero_usp_informado)) return { motivo: 'CAMPO_INVALIDO', campo: 'numero_usp_informado' };
  return validarRecebimento({ ...d, textos: d.observacoes ? { OBSERVACOES: limparLivre(d.observacoes, LIMITE_OBSERVACOES) } : {} });
}
function disciplinasLimpas(lista) {
  return lista.map((item) => {
    const bruto = limparLivre(item.codigo, LIMITE_DISCIPLINA);
    const codigo = /^[A-Za-z0-9]+$/.test(bruto) ? bruto.toUpperCase() : bruto;
    const turma = item.turma ? limparLivre(item.turma, LIMITE_TURMA) : null;
    return { codigo, chave: chaveDisciplina(codigo), turma };
  });
}

const HISTORICO = `SELECT s.id, s.protocolo, x.modalidade, e.rotulo_publico AS situacao, s.estado_codigo AS estado, s.recebido_em,
 (SELECT group_concat(codigo_informado, ', ') FROM (SELECT codigo_informado FROM mix_itens WHERE solicitacao_id = s.id ORDER BY ordem)) AS disciplinas
 FROM sol_solicitacoes AS s JOIN mix_pedidos AS x ON x.solicitacao_id = s.id JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
 WHERE s.tipo_codigo = 'MIX' AND ${da('s')} ORDER BY s.recebido_em DESC, s.id DESC LIMIT 20`;

export const operacoes = [
  {
    codigo: 'MIX.FORMULARIO.CONSULTAR', natureza: 'LEITURA', exige: 'CONTA_INSTITUCIONAL', entidade: 'mix_pedidos',
    titular: ALUNO, entidadeId: () => null,
    validar: (d) => (Object.keys(d).length ? { motivo: 'CAMPO_INVALIDO' } : null),
    montar: ({ env }) => {
      const modo = modoMix(env);
      return { precondicao: modo === 'P3' ? [] : [['pode_solicitar', 'CONTA_NAO_ADMITIDA', podeSolicitarSql(modo)]], escritas: [], leituras: [`SELECT json_object(
        'email', i.email_login, 'nome', p.nome, 'numero_usp', p.numero_usp, 'cadastro', p.id IS NOT NULL,
        'ensaio', ${emEnsaioMix(env) ? 1 : 0}, 'limite_disciplinas', ${LIMITE_DISCIPLINAS},
        'inclusao_aberta', ${abertoDe('MIX_INC')}, 'exclusao_aberta', ${abertoDe('MIX_EXC')},
        'inclusao_encerra_em', ${fimDe('MIX_INC')}, 'exclusao_encerra_em', ${fimDe('MIX_EXC')},
        'inclusao_proxima', ${proximaDe('MIX_INC')}, 'exclusao_proxima', ${proximaDe('MIX_EXC')},
        'matriculadas', json((SELECT json_group_array(json_object('codigo', codigo, 'turma', turma, 'chave', chave, 'exclusao_pendente', exclusao_pendente)) FROM (
          SELECT i.codigo_informado AS codigo, i.turma AS turma, i.chave AS chave, CASE WHEN ${pendenteTipo('i.chave', 'EXCLUSAO')} THEN 1 ELSE 0 END AS exclusao_pendente
          FROM mix_itens AS i JOIN mix_pedidos AS mp ON mp.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id
          WHERE mp.modalidade = 'INCLUSAO' AND i.situacao = 'DEFERIDO' AND ${da('s')} AND ${matriculada('i.chave')}
            AND i.decidida_em = (SELECT max(i2.decidida_em) FROM mix_itens AS i2 JOIN mix_pedidos AS p2 ON p2.solicitacao_id = i2.solicitacao_id JOIN sol_solicitacoes AS s2 ON s2.id = i2.solicitacao_id
              WHERE i2.chave = i.chave AND p2.modalidade = 'INCLUSAO' AND i2.situacao = 'DEFERIDO' AND ${da('s2')})))),
        'pendentes_inclusao', json((SELECT json_group_array(chave) FROM (SELECT DISTINCT i.chave AS chave FROM mix_itens AS i JOIN mix_pedidos AS mp ON mp.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE mp.modalidade = 'INCLUSAO' AND i.situacao = 'PENDENTE' AND ${da('s')}))),
        'pedidos', json((SELECT json_group_array(json_object('id', id, 'protocolo', protocolo, 'modalidade', modalidade, 'situacao', situacao, 'estado', estado, 'recebido_em', recebido_em, 'disciplinas', disciplinas)) FROM (${HISTORICO})))
      ) AS dados FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND ${MARCA}`] };
    },
    resultado: (_db, _id, leituras) => {
      const dados = parse(_db, _id, leituras);
      if (!dados) return null;
      const reabre = !dados.inclusao_aberta && !dados.exclusao_aberta ? [dados.inclusao_proxima, dados.exclusao_proxima].filter(Boolean).sort()[0] ?? null : null;
      dados.selo = seloComposto({ inclusao: dados.inclusao_aberta === 1, exclusao: dados.exclusao_aberta === 1, reabre });
      return dados;
    },
  },
  {
    codigo: 'MIX.PEDIDO.ENVIAR', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'sol_solicitacoes', envio: true,
    titular: ALUNO, uuids: ['id'], entidadeId: (d) => d.id, validar: validarEnvioMix,
    montar: async ({ dados, env, db, identidade, agora }) => {
      const pessoa = (await primeira(db, 'SELECT p.nome AS nome, p.numero_usp AS numero_usp FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta', { conta: identidade.conta })).linha;
      const nome = pessoa?.nome ? pessoa.nome : limparLivre(dados.nome_informado, 200);
      const numero = pessoa?.numero_usp ? pessoa.numero_usp : (typeof dados.numero_usp_informado === 'string' && /^[0-9]{1,15}$/.test(dados.numero_usp_informado) ? dados.numero_usp_informado : null);
      const disciplinas = disciplinasLimpas(dados.disciplinas);
      const observacoes = dados.observacoes ? limparLivre(dados.observacoes, LIMITE_OBSERVACOES) : null;
      const quando = instanteDe(agora);
      const periodo = periodoDe(quando);
      const ensaio = emEnsaioMix(env);
      const servico = servicoDa(dados.modalidade);
      const textos = observacoes ? { OBSERVACOES: observacoes } : {};
      const r = recebimento({ tipo: 'MIX', modulo: 'mix', estadoPendente: 'PENDENTE', emitirRecibo: false, servico, dados: { ...dados, nome_informado: nome, numero_usp_informado: numero, divergencia: false, periodo: periodo.id, textos } });
      const partes = nome ? partesConfirmacao({ modalidade: dados.modalidade, nome, disciplinas, quando }) : null;
      const protocolo = "coalesce((SELECT protocolo FROM sol_solicitacoes WHERE id = $entidade), '')";
      Object.assign(r.params, {
        modalidade: dados.modalidade, servico_codigo: servico, ensaio: ensaio ? 1 : 0, ano: periodo.ano, semestre: periodo.semestre,
        disciplinas: JSON.stringify(disciplinas), responder: RESPONDER_PARA, finalidade: 'RECIBO',
      });
      if (!nome) r.precondicao.push(['nome_da_conta', 'IDENTIFICACAO_INCOMPLETA', '0']);
      if (!pessoa?.numero_usp && !numero) r.precondicao.push(['numero_usp', 'IDENTIFICACAO_INCOMPLETA', '0']);
      const modo = modoMix(env);
      if (modo !== 'P3') r.precondicao.push(['pode_solicitar', 'CONTA_NAO_ADMITIDA', podeSolicitarSql(modo)]);
      const chaveSql = "json_extract(j.value, '$.chave')";
      r.precondicao.push(
        ['inclusao_livre', 'DISCIPLINA_JA_SOLICITADA', `($modalidade <> 'INCLUSAO' OR NOT EXISTS (SELECT 1 FROM json_each($disciplinas) AS j WHERE ${pendenteTipo(chaveSql, 'INCLUSAO')} OR ${matriculada(chaveSql)}))`],
        ['exclusao_vigente', 'DISCIPLINA_NAO_MATRICULADA', `($modalidade <> 'EXCLUSAO' OR NOT EXISTS (SELECT 1 FROM json_each($disciplinas) AS j WHERE NOT (${matriculada(chaveSql)} AND NOT ${pendenteTipo(chaveSql, 'EXCLUSAO')})))`],
      );
      r.escritas.unshift(...instrucoesPeriodo({ id: '$periodo', ano: '$ano', semestre: '$semestre' }));
      r.escritas.push(
        `INSERT INTO mix_pedidos (solicitacao_id, tipo_codigo, modalidade, servico_codigo, ensaio) SELECT $entidade, 'MIX', $modalidade, $servico_codigo, $ensaio WHERE ${MARCA}`,
        `INSERT INTO mix_itens (solicitacao_id, ordem, codigo_informado, chave, turma, situacao) SELECT $entidade, CAST(j.key AS INTEGER) + 1, json_extract(j.value, '$.codigo'), json_extract(j.value, '$.chave'), json_extract(j.value, '$.turma'), 'PENDENTE' FROM json_each($disciplinas) AS j WHERE ${MARCA}`,
      );
      if (!ensaio && partes) {
        const corpo = `${lit(partes.antes)} || ${protocolo} || ${lit(partes.meio)} || ${protocolo} || ${lit(partes.depois)}`;
        r.escritas.push(
          ...instrucoesDeMensagem({ modulo: 'mix', finalidade: 'MIX.CONFIRMACAO', destinatario: 'SELECT email_login AS endereco, pessoa_id FROM ace_identidades WHERE id = $conta', assunto: lit(assuntoConfirmacao(dados.modalidade)), corpo }),
          ...responderParaDaMensagem(),
          ...notificacaoDoPedido(),
        );
      }
      return r;
    },
    resultado: pedidoGravado,
  },
  {
    codigo: 'MIX.PEDIDOS.LISTAR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'mix_pedidos', escopo: EQUIPE,
    validar: (d) => {
      if (d.resumo === true) return Object.keys(d).length === 1 ? null : { motivo: 'CAMPO_INVALIDO' };
      if (!['INCLUSAO', 'EXCLUSAO', 'CONCLUIDOS'].includes(d.aba)) return { motivo: 'CAMPO_INVALIDO', campo: 'aba' };
      if (d.termo !== undefined && typeof d.termo !== 'string') return { motivo: 'CAMPO_INVALIDO', campo: 'termo' };
      if (d.aba === 'CONCLUIDOS' && d.termo && d.termo.trim().length === 1) return { motivo: 'TERMO_CURTO', campo: 'termo' };
      if (Object.keys(d).some((k) => !['aba', 'termo', 'resumo'].includes(k))) return { motivo: 'CAMPO_INVALIDO' };
      return null;
    },
    montar: ({ dados, env }) => {
      if (dados.resumo === true) return { escritas: [], leituras: [resumoSql(emEnsaioMix(env))] };
      const termo = (dados.termo ?? '').trim().toLowerCase();
      const limite = dados.aba === 'CONCLUIDOS' ? (termo ? 50 : 10) : 100;
      return { params: { aba: dados.aba, termo, limite }, escritas: [], leituras: [dados.aba === 'CONCLUIDOS' ? concluidosSql() : pendentesSql()] };
    },
    resultado: parse,
  },
  {
    codigo: 'MIX.PEDIDO.ABRIR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'sol_solicitacoes', escopo: EQUIPE, uuids: ['id'], entidadeId: (d) => d.id,
    validar: (d) => (Object.keys(d).some((k) => k !== 'id') || !ehUuid(d.id) ? { motivo: 'CAMPO_INVALIDO', campo: 'id' } : null),
    montar: () => ({ precondicao: [['pedido_mix', 'PEDIDO_INEXISTENTE', "EXISTS (SELECT 1 FROM mix_pedidos WHERE solicitacao_id = $entidade)"]], escritas: [], leituras: [abrirSql()] }),
    resultado: parse,
  },
  {
    codigo: 'MIX.DECISOES.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'sol_solicitacoes', escopo: EQUIPE, uuids: ['id'], entidadeId: (d) => d.id,
    validar: validarDecisoes,
    montar: async ({ dados, env, db, agora }) => montarDecisao(dados, env, db, agora),
    resultado: async (db, id) => {
      const pedido = await pedidoGravado(db, id);
      const avisos = (await todas(db, "SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade = 'AVISO'", { id })).linhas[0].n;
      return { ...pedido, avisos };
    },
  },
];

function validarDecisoes(d) {
  if (!d || Object.keys(d).some((k) => !['id', 'versao', 'decisoes', 'avisar'].includes(k)) || !ehUuid(d.id) || !Number.isInteger(d.versao) || d.versao < 1) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
  // "Avisar o aluno por e-mail" (revisão de UX de 16/12/2026): opcional; sem
  // ele, o resultado vai por e-mail como no legado.
  if (d.avisar !== undefined && typeof d.avisar !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'avisar' };
  if (!Array.isArray(d.decisoes) || !d.decisoes.length || d.decisoes.length > LIMITE_DISCIPLINAS) return { motivo: 'CAMPO_INVALIDO', campo: 'decisoes' };
  const ordens = new Set();
  for (const item of d.decisoes) {
    if (!item || typeof item !== 'object' || !Number.isInteger(item.ordem) || item.ordem < 1 || item.ordem > LIMITE_DISCIPLINAS || ordens.has(item.ordem)) return { motivo: 'CAMPO_INVALIDO', campo: 'decisoes' };
    ordens.add(item.ordem);
    if (!['DEFERIDO', 'INDEFERIDO'].includes(item.resultado)) return { motivo: 'CAMPO_INVALIDO', campo: 'resultado' };
    if (item.resultado === 'INDEFERIDO') {
      const motivo = limparLivre(item.motivo, LIMITE_MOTIVO);
      if (!motivo) return { motivo: 'MOTIVO_OBRIGATORIO', campo: 'motivo' };
    } else if (item.motivo !== undefined && item.motivo !== null && item.motivo !== '') return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
  }
  return null;
}

async function montarDecisao(dados, env, db, agora) {
  const pedido = (await primeira(db, `SELECT s.protocolo, s.versao, s.email_envio, x.modalidade, x.ensaio, coalesce(p.nome, s.nome_informado, 'Aluno(a)') AS nome
    FROM mix_pedidos AS x JOIN sol_solicitacoes AS s ON s.id = x.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id = s.solicitante_pessoa_id WHERE s.id = $id`, { id: dados.id })).linha;
  const itens = (await todas(db, 'SELECT ordem, codigo_informado, turma, situacao FROM mix_itens WHERE solicitacao_id = $id', { id: dados.id })).linhas;
  const porOrdem = new Map(itens.map((i) => [i.ordem, i]));
  const escolhidos = dados.decisoes.map((d) => ({ ...d, item: porOrdem.get(d.ordem) }));
  const params = { versao: dados.versao, responder: RESPONDER_PARA };
  const ordens = dados.decisoes.map((d, i) => { params[`ordem${i}`] = d.ordem; params[`sit${i}`] = d.resultado; params[`mot${i}`] = d.resultado === 'INDEFERIDO' ? limparLivre(d.motivo, LIMITE_MOTIVO) : null; return `$ordem${i}`; });
  const precondicao = [
    ['pedido_mix', 'PEDIDO_INEXISTENTE', "EXISTS (SELECT 1 FROM mix_pedidos WHERE solicitacao_id = $entidade)"],
    ['pedido_na_versao', 'VERSAO_SUPERADA', "EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade AND tipo_codigo = 'MIX' AND versao = $versao)"],
    ['itens_pendentes', 'ITENS_INDISPONIVEIS', `(SELECT count(*) FROM mix_itens WHERE solicitacao_id = $entidade AND situacao = 'PENDENTE' AND ordem IN (${ordens.join(', ')})) = ${dados.decisoes.length}`],
  ];
  const escritas = [];
  dados.decisoes.forEach((_d, i) => {
    const item = `solicitacao_id = $entidade AND ordem = $ordem${i}`;
    escritas.push(
      alteracao({ tabela: 'mix_itens', registro: `$entidade || '|' || $ordem${i}`, campo: 'situacao', anterior: 'situacao', novo: `$sit${i}`, de: 'mix_itens', condicao: item }),
      `UPDATE mix_itens SET situacao = $sit${i}, motivo = $mot${i}, decidida_em = ${INSTANTE}, decidida_por_pessoa_id = ${ATOR}, versao = versao + 1 WHERE ${item} AND situacao = 'PENDENTE' AND ${MARCA}`,
      eventoInterno(`(SELECT codigo_informado FROM mix_itens WHERE ${item}) || CASE $sit${i} WHEN 'DEFERIDO' THEN ' deferida' ELSE ' indeferida' END`),
    );
  });
  escritas.push(...mudancaCondicional({ de: 'PENDENTE', para: 'CONCLUIDO', condicao: "NOT EXISTS (SELECT 1 FROM mix_itens WHERE solicitacao_id = $entidade AND situacao = 'PENDENTE')" }));
  const deferidos = escolhidos.filter((d) => d.resultado === 'DEFERIDO' && d.item).map((d) => ({ codigo: d.item.codigo_informado, turma: d.item.turma }));
  const indeferidos = escolhidos.filter((d) => d.resultado === 'INDEFERIDO' && d.item).map((d) => ({ codigo: d.item.codigo_informado, turma: d.item.turma, motivo: limparLivre(d.motivo, LIMITE_MOTIVO) }));
  if (dados.avisar !== false && pedido && !pedido.ensaio && !emEnsaioMix(env) && pedido.email_envio) {
    const corpo = textoResultado({ modalidade: pedido.modalidade, nome: pedido.nome, deferidos, indeferidos, protocolo: pedido.protocolo ?? '', quando: instanteDe(agora) });
    params.finalidade = 'AVISO';
    params.assunto = assuntoResultado(pedido.modalidade);
    params.corpo = corpo;
    params.tarefa = crypto.randomUUID();
    params.mensagem = crypto.randomUUID();
    escritas.push(
      ...instrucoesDeMensagem({ modulo: 'mix', finalidade: 'MIX.RESULTADO', destinatario: 'SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id = $entidade' }),
      ...responderParaDaMensagem(),
      ...notificacaoDoPedido(),
    );
  }
  return { params, precondicao, escritas, detalheSucesso: `json_object('quantidade', ${dados.decisoes.length})` };
}

// pedidos_pendentes: pedidos (cards da fila da Central) com alguma disciplina pendente.
const resumoSql = (ensaio) => `SELECT json_object(
  'servico', 'MIX', 'ensaio', ${ensaio ? 1 : 0}, 'atualizado_em', ${INSTANTE},
  'inclusao', (SELECT count(*) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'INCLUSAO'),
  'exclusao', (SELECT count(*) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'EXCLUSAO'),
  'inclusao_alunos', (SELECT count(DISTINCT lower(s.email_envio)) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'INCLUSAO'),
  'exclusao_alunos', (SELECT count(DISTINCT lower(s.email_envio)) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'EXCLUSAO'),
  'pendentes', (SELECT count(*) FROM mix_itens AS i JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> ''),
  'pedidos_pendentes', (SELECT count(DISTINCT i.solicitacao_id) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> ''),
  'concluidos', (SELECT count(*) FROM mix_itens AS i JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao <> 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> ''),
  'total', (SELECT count(*) FROM mix_itens AS i JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.codigo_informado <> '' AND s.email_envio <> ''),
  'pendente_mais_recente_em', (SELECT max(s.recebido_em) FROM mix_itens AS i JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE'),
  'pendente_mais_antigo_em', (SELECT min(s.recebido_em) FROM mix_itens AS i JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE')
) AS dados WHERE ${MARCA}`;

const pendentesSql = () => `SELECT json_object('aba', $aba, 'inclusao', (SELECT count(*) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'INCLUSAO'),
  'exclusao', (SELECT count(*) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'EXCLUSAO'),
  'inclusao_alunos', (SELECT count(DISTINCT lower(s.email_envio)) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'INCLUSAO'),
  'exclusao_alunos', (SELECT count(DISTINCT lower(s.email_envio)) FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id WHERE i.situacao = 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> '' AND x.modalidade = 'EXCLUSAO'),
  'pedidos', json((SELECT json_group_array(json_object(
    'id', id, 'protocolo', protocolo, 'modalidade', modalidade, 'email', email, 'nome', nome, 'numero_usp', numero_usp,
    'recebido_em', recebido_em, 'versao', versao, 'identificacao', identificacao,
    'nomes_divergentes', nomes_divergentes, 'disciplinas', json(disciplinas))) FROM (
    SELECT s.id AS id, s.protocolo AS protocolo, x.modalidade AS modalidade, s.email_envio AS email,
      coalesce(p.nome, s.nome_informado) AS nome, coalesce(p.numero_usp, s.numero_usp_informado) AS numero_usp,
      s.recebido_em AS recebido_em, s.versao AS versao, s.identificacao_estado AS identificacao,
      (SELECT count(DISTINCT coalesce(p2.nome, s2.nome_informado, '')) FROM sol_solicitacoes AS s2 LEFT JOIN pes_pessoas AS p2 ON p2.id = s2.solicitante_pessoa_id JOIN mix_pedidos AS x2 ON x2.solicitacao_id = s2.id WHERE lower(s2.email_envio) = lower(s.email_envio) AND x2.modalidade = x.modalidade) > 1 AS nomes_divergentes,
      (SELECT json_group_array(json_object('ordem', ordem, 'codigo', codigo_informado, 'turma', turma, 'situacao', situacao, 'observacoes', observacoes)) FROM (
        SELECT i.ordem, i.codigo_informado, i.turma, i.situacao, (SELECT texto FROM sol_textos_restritos WHERE solicitacao_id = s.id AND campo = 'OBSERVACOES' ORDER BY revisao DESC LIMIT 1) AS observacoes
        FROM mix_itens AS i WHERE i.solicitacao_id = s.id ORDER BY i.ordem)) AS disciplinas
    FROM mix_pedidos AS x JOIN sol_solicitacoes AS s ON s.id = x.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id = s.solicitante_pessoa_id
    WHERE x.modalidade = $aba AND s.email_envio <> '' AND EXISTS (SELECT 1 FROM mix_itens AS i WHERE i.solicitacao_id = s.id AND i.situacao = 'PENDENTE' AND i.codigo_informado <> '')
    ORDER BY nome, s.recebido_em LIMIT $limite)))
) AS dados WHERE ${MARCA}`;

const concluidosSql = () => `SELECT json_object('aba', 'CONCLUIDOS',
  'alunos', json((SELECT json_group_array(json_object('email', email, 'nome', nome, 'numero_usp', numero_usp, 'quantidade', quantidade, 'concluido_em', concluido_em, 'disciplinas', json(disciplinas))) FROM (
    SELECT s.email_envio AS email, max(coalesce(p.nome, s.nome_informado)) AS nome, max(coalesce(p.numero_usp, s.numero_usp_informado)) AS numero_usp,
      count(*) AS quantidade, max(i.decidida_em) AS concluido_em,
      (SELECT json_group_array(json_object('protocolo', protocolo, 'modalidade', modalidade, 'codigo', codigo, 'turma', turma, 'situacao', situacao, 'motivo', motivo, 'decidida_em', decidida_em)) FROM (
        SELECT s3.protocolo AS protocolo, x3.modalidade AS modalidade, i3.codigo_informado AS codigo, i3.turma AS turma, i3.situacao AS situacao, i3.motivo AS motivo, i3.decidida_em AS decidida_em
        FROM mix_itens AS i3 JOIN mix_pedidos AS x3 ON x3.solicitacao_id = i3.solicitacao_id JOIN sol_solicitacoes AS s3 ON s3.id = i3.solicitacao_id
        WHERE lower(s3.email_envio) = lower(s.email_envio) AND i3.situacao <> 'PENDENTE' AND i3.codigo_informado <> ''
        ORDER BY i3.decidida_em DESC)) AS disciplinas
    FROM mix_itens AS i JOIN mix_pedidos AS x ON x.solicitacao_id = i.solicitacao_id JOIN sol_solicitacoes AS s ON s.id = i.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id = s.solicitante_pessoa_id
    WHERE i.situacao <> 'PENDENTE' AND i.codigo_informado <> '' AND s.email_envio <> ''
      AND ($termo = '' OR lower(coalesce(p.nome, s.nome_informado, '')) LIKE '%' || $termo || '%' OR lower(coalesce(p.numero_usp, s.numero_usp_informado, '')) LIKE '%' || $termo || '%' OR lower(s.email_envio) LIKE '%' || $termo || '%')
    GROUP BY lower(s.email_envio) ORDER BY concluido_em DESC LIMIT $limite)))
) AS dados WHERE ${MARCA}`;

const abrirSql = () => `SELECT json_object(
  'id', s.id, 'protocolo', s.protocolo, 'modalidade', x.modalidade, 'email', s.email_envio,
  'nome', coalesce(p.nome, s.nome_informado), 'numero_usp', coalesce(p.numero_usp, s.numero_usp_informado),
  'recebido_em', s.recebido_em, 'estado', s.estado_codigo, 'versao', s.versao, 'identificacao', s.identificacao_estado, 'ensaio', x.ensaio,
  'observacoes', (SELECT texto FROM sol_textos_restritos WHERE solicitacao_id = s.id AND campo = 'OBSERVACOES' ORDER BY revisao DESC LIMIT 1),
  'disciplinas', json((SELECT json_group_array(json_object('ordem', ordem, 'codigo', codigo_informado, 'turma', turma, 'situacao', situacao, 'motivo', motivo, 'decidida_em', decidida_em)) FROM (SELECT * FROM mix_itens WHERE solicitacao_id = s.id ORDER BY ordem))),
  'avisos', (SELECT count(*) FROM sol_notificacoes WHERE solicitacao_id = s.id AND finalidade IN ('RECIBO', 'AVISO'))
) AS dados FROM mix_pedidos AS x JOIN sol_solicitacoes AS s ON s.id = x.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id = s.solicitante_pessoa_id WHERE s.id = $entidade AND ${MARCA}`;
