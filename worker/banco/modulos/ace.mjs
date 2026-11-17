// Módulo ace (Acesso). Concessão e revogação de perfis e bloqueio de conta.
// Revogar e bloquear encerram, no mesmo batch, as sessões abertas da pessoa
// ou da conta (ACE-R06). A autorização de cada escrita é conferida pela
// guarda da unidade de trabalho (ACE-R09). O login e a vinculação da conta
// (ACE-R01, ACE-R02, ACE-R07) são do pacote P3. Reação à incorporação de
// cadastro (DP-26): as contas e as atribuições vigentes passam ao cadastro
// que fica; as revogadas, que são histórico, ficam com o incorporado.
import { MARCA, INSTANTE, ATOR } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';

export const MODULO = 'ace';
const INSTANTE_ISO = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/;
const MOTIVO = (m) => typeof m === 'string' && m.trim().length >= 3 && m.length <= 300;

// Encerra as sessões abertas das contas escolhidas por `contas` (SQL que devolve ids).
const encerrarSessoes = (contas, motivo) => `UPDATE ace_sessoes SET encerrada_em = ${INSTANTE}, motivo_encerramento = '${motivo}'
      WHERE encerrada_em IS NULL AND identidade_id IN (${contas}) AND ${MARCA}`;

export const operacoes = [
  {
    codigo: 'ACE.ATRIBUICAO.CONCEDER', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_atribuicoes',
    uuids: ['id', 'pessoa_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.modulo !== 'string' || !/^[a-z]{3}$/.test(d.modulo)) return { motivo: 'CAMPO_INVALIDO', campo: 'modulo' };
      if (typeof d.perfil !== 'string' || !/^[A-Z0-9_]{3,40}$/.test(d.perfil)) return { motivo: 'CAMPO_INVALIDO', campo: 'perfil' };
      for (const c of ['inicio_em', 'fim_em']) if (d[c] !== undefined && d[c] !== null && !(typeof d[c] === 'string' && INSTANTE_ISO.test(d[c]))) return { motivo: 'CAMPO_INVALIDO', campo: c };
      if (d.observacao !== undefined && d.observacao !== null && !(typeof d.observacao === 'string' && d.observacao.length <= 200)) return { motivo: 'CAMPO_INVALIDO', campo: 'observacao' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, modulo: dados.modulo, perfil: dados.perfil, inicio: dados.inicio_em ?? null, fim: dados.fim_em ?? null, observacao: dados.observacao ?? null },
      precondicao: [
        ['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $pessoa AND incorporada_por_id IS NULL)'],
        ['perfil_ativo', 'PERFIL_INATIVO', 'EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = $modulo AND codigo = $perfil AND ativo = 1)'],
        ['atribuicao_nova', 'ATRIBUICAO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $entidade)'],
        // ACE-R04: um perfil vigente por pessoa e módulo (o índice único também barra).
        ['sem_vigente_no_modulo', 'ATRIBUICAO_VIGENTE_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes WHERE pessoa_id = $pessoa AND modulo_codigo = $modulo AND revogada_em IS NULL)'],
      ],
      escritas: [
        `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, observacao, inicio_em, fim_em, concedida_em, concedida_por_pessoa_id)
      SELECT $entidade, $pessoa, $modulo, $perfil, $observacao, coalesce($inicio, ${INSTANTE}), $fim, ${INSTANTE}, ${ATOR} WHERE ${MARCA}`,
        alteracao({ tabela: 'ace_atribuicoes', registro: '$entidade', campo: 'perfil_codigo', operacao: 'INCLUSAO', novo: '$perfil' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, modulo_codigo, perfil_codigo, revogada_em, versao FROM ace_atribuicoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.ATRIBUICAO.REVOGAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_atribuicoes',
    uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (!MOTIVO(d.motivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, motivo_texto: dados.motivo },
      precondicao: [['vigente_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $entidade AND versao = $versao AND revogada_em IS NULL)']],
      escritas: [
        alteracao({ tabela: 'ace_atribuicoes', registro: '$entidade', campo: 'revogada_em', novo: INSTANTE }),
        `UPDATE ace_atribuicoes SET revogada_em = ${INSTANTE}, revogada_por_pessoa_id = ${ATOR}, motivo_revogacao = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        // ACE-R06: as sessões das contas da pessoa (ou da conta de setor) que tinha o perfil.
        encerrarSessoes(`SELECT i.id FROM ace_identidades AS i JOIN ace_atribuicoes AS a ON a.id = $entidade
          WHERE (a.pessoa_id IS NOT NULL AND i.pessoa_id = a.pessoa_id) OR (a.unidade_id IS NOT NULL AND i.unidade_id = a.unidade_id)`, 'REVOGACAO'),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, revogada_em, versao FROM ace_atribuicoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.IDENTIDADE.BLOQUEAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_identidades',
    uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (typeof d.bloquear !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'bloquear' };
      if (d.bloquear && !MOTIVO(d.motivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, motivo_texto: dados.bloquear ? dados.motivo : null, bloquear: dados.bloquear ? 1 : 0 },
      precondicao: [['conta_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $entidade AND versao = $versao)']],
      escritas: [
        alteracao({ tabela: 'ace_identidades', registro: '$entidade', campo: 'bloqueada_em', novo: `CASE WHEN $bloquear = 1 THEN ${INSTANTE} END` }),
        `UPDATE ace_identidades SET bloqueada_em = CASE WHEN $bloquear = 1 THEN ${INSTANTE} END, bloqueio_motivo = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        encerrarSessoes('SELECT $entidade WHERE $bloquear = 1', 'BLOQUEIO'),
      ],
    }),
  },
];

// DP-26: reação do ace à incorporação (pes.PESSOA_INCORPORADA). $entidade é
// o cadastro incorporado e $fica o que fica.
export const reacoes = [
  {
    fato: 'pes.PESSOA_INCORPORADA',
    conflitos: [['sem_atribuicao_vigente_duplicada', 'ATRIBUICAO_VIGENTE_DUPLICADA', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_atribuicoes AS b ON b.modulo_codigo = a.modulo_codigo AND b.pessoa_id = $fica AND b.revogada_em IS NULL WHERE a.pessoa_id = $entidade AND a.revogada_em IS NULL)']],
    instrucoes: () => [
      alteracao({ tabela: 'ace_identidades', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'ace_identidades', condicao: 'pessoa_id = $entidade' }),
      `UPDATE ace_identidades SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
      alteracao({ tabela: 'ace_atribuicoes', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'ace_atribuicoes', condicao: 'pessoa_id = $entidade AND revogada_em IS NULL' }),
      `UPDATE ace_atribuicoes SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND revogada_em IS NULL AND ${MARCA}`,
    ],
  },
];
