// Módulo pes (Pessoas). Só este módulo grava o cadastro (PES-R08): os
// outros módulos chamam as instruções daqui. Regras de cadastro do P2
// (D-041): um vínculo ativo por pessoa e por tipo (DP-22); um endereço
// pertence a uma pessoa, e a troca do principal conserva o anterior como
// secundário (DP-23); a incorporação de um cadastro duplicado reaponta, no
// mesmo batch, as referências de estado atual pelas reações declaradas dos
// módulos, e é recusada inteira se o reapontamento violar uma unicidade
// (DP-26, PES-R04). Nome, Nº USP e e-mail não vão para aud_alteracoes (AUD-R04).
import { MARCA, INSTANTE } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import { reacoesDe } from '../catalogo.mjs';

export const MODULO = 'pes';
export const FATO_INCORPORACAO = 'pes.PESSOA_INCORPORADA';

export const normalizarNome = (nome) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const normalizarEmail = (e) => (typeof e === 'string' ? e.trim().toLowerCase() : e);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATA = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const PESSOA_ATIVA = (p) => `EXISTS (SELECT 1 FROM pes_pessoas WHERE id = ${p} AND incorporada_por_id IS NULL)`;

// DP-23: torna o endereço o principal da pessoa. O principal anterior fica
// registrado como secundário (principal = 0), nunca apagado. Usada por
// PES.EMAIL.SALVAR e pela decisão de identificação (SOL.IDENTIFICACAO.DECIDIR).
export function instrucoesDeEmailPrincipal({ pessoa = '$pessoa', endereco = '$endereco', tipo = '$tipo_email', origem = "'EQUIPE'" } = {}) {
  return [
    alteracao({ tabela: 'pes_emails', registro: pessoa, campo: 'principal', anterior: "'1'", novo: "'0'", condicao: `EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = ${pessoa} AND principal = 1 AND endereco <> ${endereco})` }),
    `UPDATE pes_emails SET principal = 0, versao = versao + 1 WHERE pessoa_id = ${pessoa} AND principal = 1 AND endereco <> ${endereco} AND ${MARCA}`,
    alteracao({ tabela: 'pes_emails', registro: pessoa, campo: 'endereco', operacao: 'INCLUSAO', condicao: `NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco})` }),
    `INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) SELECT ${endereco}, ${pessoa}, ${tipo}, 1, ${origem}, ${INSTANTE} WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco})`,
    `UPDATE pes_emails SET principal = 1, versao = versao + 1 WHERE endereco = ${endereco} AND pessoa_id = ${pessoa} AND principal = 0 AND ${MARCA}`,
  ];
}
// O endereço é livre ou já é desta pessoa (DP-23: um endereço, uma pessoa).
export const emailDisponivel = (pessoa = '$pessoa', endereco = '$endereco') => `NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco} AND pessoa_id <> ${pessoa})`;

// Conflitos que a própria pes confere na incorporação (DP-22).
const CONFLITOS_PES = [
  ['sem_vinculo_ativo_duplicado', 'VINCULO_ATIVO_DUPLICADO', 'NOT EXISTS (SELECT 1 FROM pes_vinculos AS a JOIN pes_vinculos AS b ON b.tipo_codigo = a.tipo_codigo AND b.pessoa_id = $fica AND b.encerrado_em IS NULL WHERE a.pessoa_id = $entidade AND a.encerrado_em IS NULL)'],
];

export const operacoes = [
  {
    codigo: 'PES.PESSOA.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.nome !== 'string' || !d.nome.trim() || d.nome.length > 500) return { motivo: 'CAMPO_INVALIDO', campo: 'nome' };
      if (d.numero_usp !== undefined && d.numero_usp !== null && !(typeof d.numero_usp === 'string' && /^[0-9]{1,15}$/.test(d.numero_usp))) return { motivo: 'CAMPO_INVALIDO', campo: 'numero_usp' };
      if (d.versao !== undefined && !Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados }) => {
      const params = { nome: dados.nome, nome_normalizado: normalizarNome(dados.nome), numero_usp: dados.numero_usp ?? null, versao: dados.versao ?? 0 };
      if (dados.versao === undefined) {
        return { params, precondicao: [['pessoa_nova', 'PESSOA_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade)'], ['numero_usp_livre', 'NUMERO_USP_EM_USO', '($numero_usp IS NULL OR NOT EXISTS (SELECT 1 FROM pes_pessoas WHERE numero_usp = $numero_usp))']],
          escritas: [
            `INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) SELECT $entidade, $nome, $nome_normalizado, $numero_usp, 'EQUIPE', ${INSTANTE}, ${INSTANTE} WHERE ${MARCA}`,
            alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'nome', operacao: 'INCLUSAO' }),
          ] };
      }
      return { params, precondicao: [['versao_lida', 'VERSAO_SUPERADA', `EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND versao = $versao)`], ['pessoa_ativa', 'PESSOA_INCORPORADA', PESSOA_ATIVA('$entidade')]],
        escritas: [
          alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'nome', condicao: 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND nome <> $nome)' }),
          `UPDATE pes_pessoas SET nome = $nome, nome_normalizado = $nome_normalizado, atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        ] };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'PES.EMAIL.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['pessoa_id'], entidadeId: (d) => d.pessoa_id,
    conteudo: (d) => ({ ...d, endereco: normalizarEmail(d.endereco) }),
    validar(d) {
      const e = normalizarEmail(d.endereco);
      if (typeof e !== 'string' || e.length < 6 || e.length > 254 || !EMAIL.test(e)) return { motivo: 'EMAIL_INVALIDO', campo: 'endereco' };
      if (!['INSTITUCIONAL', 'OUTRO'].includes(d.tipo)) return { motivo: 'CAMPO_INVALIDO', campo: 'tipo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, endereco: normalizarEmail(dados.endereco), tipo_email: dados.tipo },
      precondicao: [['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', PESSOA_ATIVA('$pessoa')], ['email_da_pessoa_ou_livre', 'EMAIL_DE_OUTRA_PESSOA', emailDisponivel()]],
      escritas: instrucoesDeEmailPrincipal(),
    }),
    resultado: async (db, id) => ({ emails: (await todas(db, 'SELECT endereco, principal FROM pes_emails WHERE pessoa_id = $id ORDER BY endereco', { id })).linhas }),
  },
  {
    codigo: 'PES.VINCULO.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_vinculos', uuids: ['id', 'pessoa_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.tipo_codigo !== 'string' || !/^[A-Z0-9_]{2,40}$/.test(d.tipo_codigo)) return { motivo: 'CAMPO_INVALIDO', campo: 'tipo_codigo' };
      if (d.inicio !== undefined && d.inicio !== null && !(typeof d.inicio === 'string' && DATA.test(d.inicio))) return { motivo: 'CAMPO_INVALIDO', campo: 'inicio' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, tipo: dados.tipo_codigo, inicio: dados.inicio ?? null },
      precondicao: [
        ['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', PESSOA_ATIVA('$pessoa')],
        ['tipo_ativo', 'TIPO_DE_VINCULO_INATIVO', 'EXISTS (SELECT 1 FROM pes_tipos_vinculo WHERE codigo = $tipo AND ativo = 1)'],
        ['vinculo_novo', 'VINCULO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_vinculos WHERE id = $entidade)'],
        ['sem_vinculo_ativo_do_tipo', 'VINCULO_ATIVO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_vinculos WHERE pessoa_id = $pessoa AND tipo_codigo = $tipo AND encerrado_em IS NULL)'],
      ],
      escritas: [
        `INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, inicio, origem, registrado_em) SELECT $entidade, $pessoa, $tipo, $inicio, 'EQUIPE', ${INSTANTE} WHERE ${MARCA}`,
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'tipo_codigo', operacao: 'INCLUSAO', novo: '$tipo' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, tipo_codigo, encerrado_em FROM pes_vinculos WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'PES.VINCULO.ENCERRAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_vinculos', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.encerrado_em !== 'string' || !DATA.test(d.encerrado_em)) return { motivo: 'CAMPO_INVALIDO', campo: 'encerrado_em' };
      if (typeof d.motivo !== 'string' || !d.motivo.trim() || d.motivo.length > 300) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { encerrado: dados.encerrado_em, motivo_texto: dados.motivo, versao: dados.versao },
      precondicao: [['vinculo_ativo_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_vinculos WHERE id = $entidade AND versao = $versao AND encerrado_em IS NULL)']],
      escritas: [
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'encerrado_em', novo: '$encerrado' }),
        // Texto livre (DP-21): só a marca da mudança, nunca o motivo escrito.
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'motivo_encerramento', novo: '$motivo_texto' }),
        `UPDATE pes_vinculos SET encerrado_em = $encerrado, motivo_encerramento = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
      ],
    }),
  },
  {
    codigo: 'PES.PESSOA.INCORPORAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id', 'fica_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (d.id === d.fica_id) return { motivo: 'INCORPORACAO_EM_SI_MESMA', campo: 'fica_id' };
      if (!Number.isInteger(d.versao) || !Number.isInteger(d.versao_fica)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados, extras }) => {
      const reacoes = reacoesDe(FATO_INCORPORACAO, extras);
      const conflitos = [...CONFLITOS_PES, ...reacoes.flatMap((r) => r.conflitos ?? [])];
      return {
        params: { fica: dados.fica_id, versao: dados.versao, versao_fica: dados.versao_fica },
        precondicao: [
          ['duplicada_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND versao = $versao AND incorporada_por_id IS NULL)'],
          ['fica_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $fica AND versao = $versao_fica AND incorporada_por_id IS NULL)'],
          ...conflitos,
        ],
        // Para a equipe saber o que resolver: os conflitos que valem agora.
        detalheConflito: `'[' || substr(${conflitos.map(([, motivo, sql]) => `CASE WHEN NOT (${sql}) THEN ',"${motivo}"' ELSE '' END`).join(' || ')}, 2) || ']'`,
        escritas: [
          alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'incorporada_por_id', novo: '$fica' }),
          `UPDATE pes_pessoas SET incorporada_por_id = $fica, incorporada_em = ${INSTANTE}, atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
          `UPDATE pes_pessoas SET atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $fica AND ${MARCA}`,
          `UPDATE pes_emails SET principal = 0, versao = versao + 1 WHERE pessoa_id = $entidade AND principal = 1 AND EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = $fica AND principal = 1) AND ${MARCA}`,
          `UPDATE pes_emails SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
          `UPDATE pes_vinculos SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND encerrado_em IS NULL AND ${MARCA}`,
          ...reacoes.flatMap((r) => r.instrucoes()),
        ],
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, incorporada_por_id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// Leituras auditadas (P3; DP-02 e DP-10 da D-045). A busca roda no servidor
// e o evento guarda só a ocorrência e a contagem de resultados: o termo não
// vai para o evento, para a impressão digital nem para o log. Abrir a ficha
// é trilha administrativa (evento com o id técnico da pessoa). Conta de setor
// só vê as pessoas com vínculo ativo na própria unidade.
const UNIDADE_DA_ATRIBUICAO = '(SELECT unidade_id FROM ace_atribuicoes WHERE id = $atribuicao)';
export const noEscopoDaUnidade = (pessoa) => `(${UNIDADE_DA_ATRIBUICAO} IS NULL OR EXISTS (SELECT 1 FROM pes_vinculos WHERE pessoa_id = ${pessoa} AND unidade_id = ${UNIDADE_DA_ATRIBUICAO} AND encerrado_em IS NULL))`;
export const LIMITE_BUSCA = 50;
const comoPadrao = (t) => `%${t.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const ACHADAS = `SELECT p.id FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND ${noEscopoDaUnidade('p.id')}
        AND (($forma = 'NUMERO_USP' AND p.numero_usp = $termo) OR ($forma = 'EMAIL' AND EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = p.id AND endereco = $termo))
          OR ($forma = 'NOME' AND p.nome_normalizado LIKE $padrao ESCAPE '\\'))`;
const formaDoTermo = (t) => (/^[0-9]{1,15}$/.test(t) ? 'NUMERO_USP' : t.includes('@') ? 'EMAIL' : 'NOME');

operacoes.push(
  {
    codigo: 'PES.PESSOA.BUSCAR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'pes_pessoas', entidadeId: () => null,
    conteudo: () => ({}),
    validar(d) {
      if (typeof d.termo !== 'string' || d.termo.trim().length < 3 || d.termo.length > 100) return { motivo: 'CAMPO_INVALIDO', campo: 'termo' };
      return null;
    },
    montar: ({ dados }) => {
      const forma = formaDoTermo(dados.termo.trim());
      const termo = forma === 'NOME' ? normalizarNome(dados.termo) : normalizarEmail(dados.termo);
      return {
        params: { forma, termo, padrao: forma === 'NOME' ? comoPadrao(termo) : '' },
        escritas: [],
        detalheSucesso: `json_object('forma', $forma, 'resultados', (SELECT count(*) FROM (${ACHADAS})), 'limite', ${LIMITE_BUSCA})`,
        leituras: [`SELECT (SELECT json_group_array(json_object('id', id, 'nome', nome, 'numero_usp', numero_usp)) FROM (SELECT p.id, p.nome, p.numero_usp FROM pes_pessoas AS p WHERE p.id IN (${ACHADAS}) ORDER BY p.nome_normalizado, p.id LIMIT ${LIMITE_BUSCA})) AS pessoas,
            (SELECT count(*) FROM (${ACHADAS})) AS total WHERE ${MARCA}`],
      };
    },
    resultado: async (_db, _id, leituras) => (leituras?.[0] ? { pessoas: JSON.parse(leituras[0].pessoas), total: leituras[0].total, limite: LIMITE_BUSCA } : null),
  },
  {
    codigo: 'PES.PESSOA.ABRIR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id'], entidadeId: (d) => d.id,
    escopo: noEscopoDaUnidade('$entidade'),
    montar: () => ({
      precondicao: [['pessoa_existe', 'PESSOA_INEXISTENTE', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade)']],
      escritas: [],
      leituras: [`SELECT json_object('id', p.id, 'nome', p.nome, 'numero_usp', p.numero_usp, 'genero_gramatical', p.genero_gramatical, 'incorporada_por_id', p.incorporada_por_id, 'versao', p.versao,
            'emails', (SELECT json_group_array(json_object('endereco', endereco, 'tipo', tipo, 'principal', principal)) FROM pes_emails WHERE pessoa_id = p.id),
            'vinculos', (SELECT json_group_array(json_object('id', id, 'tipo_codigo', tipo_codigo, 'unidade_id', unidade_id, 'inicio', inicio, 'encerrado_em', encerrado_em, 'versao', versao)) FROM pes_vinculos WHERE pessoa_id = p.id)) AS ficha
          FROM pes_pessoas AS p WHERE p.id = $entidade AND ${MARCA}`],
    }),
    resultado: async (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].ficha) : null),
  },
);

export async function pessoa(db, id) {
  return (await todas(db, 'SELECT id, nome, numero_usp, incorporada_por_id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null;
}
