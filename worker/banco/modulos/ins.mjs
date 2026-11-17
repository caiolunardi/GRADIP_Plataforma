// Módulo ins (Institucional). Cadastro institucional e serviços com
// janelas. Neste pacote: a habilitação com o código de quatro dígitos
// (DP-07), a regra de serviço aberto (INS-R02, INS-R04, INS-R06), usada
// pelo recebimento de pedidos no mesmo batch, e a consulta do aluno, que
// fecha o serviço quando a leitura falha (INS-R05).
import { MARCA, INSTANTE } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';

export const MODULO = 'ins';

// DP-07 (D-041): quatro dígitos do Júpiter, como texto, com os zeros à
// esquerda. Número ou forma curta do legado (0, 100, 200) é recusado aqui;
// a equivalência dessas formas é da migração de dados (pacote P5).
export const CODIGO_HABILITACAO = /^[0-9]{4}$/;

// INS-R04 e INS-R02: serviço CONTINUO aberto enquanto ativo; SAZONAL só
// dentro de uma janela, inclusiva nas duas pontas, no instante t. INS-R06:
// o serviço é achado pelo módulo do tipo de pedido.
export const servicoAberto = (modulo, t = INSTANTE) => `EXISTS (SELECT 1 FROM ins_servicos AS sv WHERE sv.modulo_codigo = ${modulo} AND sv.ativo = 1
      AND (sv.regime = 'CONTINUO' OR EXISTS (SELECT 1 FROM ins_janelas AS jn WHERE jn.servico_codigo = sv.codigo AND jn.abre_em <= ${t} AND ${t} <= jn.fecha_em)))`;
// A janela que vale no instante t (NULL no serviço contínuo).
export const janelaVigente = (modulo, t = INSTANTE) => `(SELECT jn.id FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo = jn.servico_codigo
      WHERE sv.modulo_codigo = ${modulo} AND sv.ativo = 1 AND sv.regime = 'SAZONAL' AND jn.abre_em <= ${t} AND ${t} <= jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;

export const operacoes = [
  {
    codigo: 'INS.HABILITACAO.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ins_habilitacoes',
    uuids: ['id', 'curso_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (d.codigo_jupiter !== null && d.codigo_jupiter !== undefined && !(typeof d.codigo_jupiter === 'string' && CODIGO_HABILITACAO.test(d.codigo_jupiter))) return { motivo: 'HABILITACAO_CODIGO_INVALIDO', campo: 'codigo_jupiter' };
      if (typeof d.nome !== 'string' || d.nome.length < 2 || d.nome.length > 200) return { motivo: 'CAMPO_INVALIDO', campo: 'nome' };
      if (typeof d.nome_curto !== 'string' || d.nome_curto.length < 2 || d.nome_curto.length > 60) return { motivo: 'CAMPO_INVALIDO', campo: 'nome_curto' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { curso: dados.curso_id, codigo: dados.codigo_jupiter ?? null, nome: dados.nome, nome_curto: dados.nome_curto },
      precondicao: [
        ['curso_existe', 'CURSO_INEXISTENTE', 'EXISTS (SELECT 1 FROM ins_cursos WHERE id = $curso)'],
        ['habilitacao_nova', 'HABILITACAO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ins_habilitacoes WHERE id = $entidade)'],
        ['codigo_livre', 'HABILITACAO_CODIGO_EM_USO', '($codigo IS NULL OR NOT EXISTS (SELECT 1 FROM ins_habilitacoes WHERE curso_id = $curso AND codigo_jupiter = $codigo))'],
      ],
      escritas: [
        `INSERT INTO ins_habilitacoes (id, curso_id, codigo_jupiter, nome, nome_curto, criada_em) SELECT $entidade, $curso, $codigo, $nome, $nome_curto, ${INSTANTE} WHERE ${MARCA}`,
        alteracao({ tabela: 'ins_habilitacoes', registro: '$entidade', campo: 'codigo_jupiter', operacao: 'INCLUSAO', novo: '$codigo' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, codigo_jupiter, typeof(codigo_jupiter) AS tipo FROM ins_habilitacoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// INS.SERVICOS.CONSULTAR (leitura): os serviços dos módulos e se cada um
// está aberto no instante dado. Falha ao ler as janelas fecha tudo (INS-R05).
export async function servicosParaAluno(db, instante) {
  try {
    const { linhas } = await todas(db, `SELECT s.codigo, s.modulo_codigo, ${servicoAberto('s.modulo_codigo', '$instante')} AS aberto FROM ins_servicos AS s WHERE s.ativo = 1 AND s.modulo_codigo IS NOT NULL ORDER BY s.codigo`, { instante });
    return { leitura: 'OK', servicos: linhas.map((l) => ({ codigo: l.codigo, modulo: l.modulo_codigo, aberto: l.aberto === 1 })) };
  } catch {
    return { leitura: 'FALHOU', servicos: [] };
  }
}
