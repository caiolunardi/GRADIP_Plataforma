// Módulo ins (Institucional). Cadastro institucional e serviços com
// janelas. Neste pacote: a habilitação com o código de quatro dígitos
// (DP-07), a regra de serviço aberto (INS-R02, INS-R04, INS-R06), usada
// pelo recebimento de pedidos no mesmo batch, e a consulta do aluno, que
// fecha o serviço quando a leitura falha (INS-R05).
import { MARCA, INSTANTE } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import {EQUIPE_SQL,MESTRE_ATOR} from '../pessoas-regras.mjs';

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

operacoes.push({codigo:'INS.SETOR.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ins_unidades',uuids:['id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
 validar(d){if(Object.keys(d).some(k=>!['id','sigla','nome','tipo','versao'].includes(k))||typeof d.sigla!=='string'||!d.sigla.trim()||d.sigla.length>40||typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.length>200||!['SETOR','DEPARTAMENTO','SERVICO'].includes(d.tipo)||!Number.isInteger(d.versao)||d.versao<0)return{motivo:'CAMPO_INVALIDO'};return null;},
 montar:({dados:d})=>({params:{sigla:d.sigla.trim().toUpperCase(),nome:d.nome.trim(),tipo:d.tipo,versao:d.versao},precondicao:[
  ['versao','VERSAO_SUPERADA',"(($versao=0 AND NOT EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade)) OR EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade AND versao=$versao AND encerrada_em IS NULL))"],
  ['sigla_livre','SETOR_EXISTENTE',"NOT EXISTS(SELECT 1 FROM ins_unidades WHERE sigla=$sigla AND ambito='IPUSP' AND id<>$entidade)"]
 ],escritas:[
  `INSERT INTO ins_tipos_unidade(codigo,nome) SELECT $tipo,CASE $tipo WHEN 'DEPARTAMENTO' THEN 'Departamento' WHEN 'SERVICO' THEN 'Serviço' ELSE 'Setor' END WHERE ${MARCA} AND NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo=$tipo)`,
  `INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) SELECT $entidade,$sigla,$nome,'IPUSP',$tipo,${INSTANTE},${INSTANTE} WHERE $versao=0 AND ${MARCA}`,
  `UPDATE ins_unidades SET sigla=$sigla,nome=$nome,tipo_codigo=$tipo,atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND $versao>0 AND ${MARCA}`,
  alteracao({tabela:'ins_unidades',registro:'$entidade',campo:'sigla'})
 ],leituras:[`SELECT id,sigla,nome,tipo_codigo,versao FROM ins_unidades WHERE id=$entidade AND ${MARCA}`]}),resultado:(_db,_id,l)=>l?.[0]??null});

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
