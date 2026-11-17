// Módulo aud (Auditoria). O evento de cada alteração é gravado pela própria
// unidade de trabalho (unidade.mjs), no mesmo batch (AUD-R01). Aqui ficam a
// instrução de "antes e depois" (aud_alteracoes) e as leituras. As tabelas
// de auditoria só aceitam inclusão (AUD-R02, gatilhos da migration 0006).
// Selo e âncora (AUD-R03) dependem da DP-09, decidida no P3.
import { MARCA, SEQ_DO_EVENTO } from '../unidade.mjs';
import { todas } from '../d1.mjs';

export const MODULO = 'aud';
export const operacoes = [];

// Campos de identificação que nunca são copiados para aud_alteracoes: fica
// só a marca de que o campo mudou (AUD-R04, escopo dos campos estruturados).
export const CAMPOS_OMITIDOS = new Set(['pes_pessoas.nome', 'pes_pessoas.nome_normalizado', 'pes_pessoas.numero_usp', 'pes_emails.endereco', 'ace_identidades.email_login', 'sol_solicitacoes.email_envio', 'sol_solicitacoes.nome_informado', 'sol_solicitacoes.numero_usp_informado']);

// Uma linha de aud_alteracoes do evento desta execução. anterior e novo são
// SQL (coluna, parâmetro ou literal); nos campos omitidos, ficam NULL e
// valor_omitido = 1.
export function alteracao({ tabela, registro, campo, operacao = 'ALTERACAO', anterior = 'NULL', novo = 'NULL', de = '', condicao = '' }) {
  const omitido = CAMPOS_OMITIDOS.has(`${tabela}.${campo}`);
  return `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo, valor_omitido)
      SELECT ${SEQ_DO_EVENTO}, '${tabela}', ${registro}, '${campo}', '${operacao}', ${omitido ? 'NULL' : anterior}, ${omitido ? 'NULL' : novo}, ${omitido ? 1 : 0}${de ? ` FROM ${de}` : ''}
      WHERE ${MARCA}${condicao ? ` AND ${condicao}` : ''}`;
}

export async function eventosDe(db, tabela, id) {
  return (await todas(db, 'SELECT seq, execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo FROM aud_eventos WHERE entidade_tabela = $tabela AND entidade_id = $id ORDER BY seq', { tabela, id })).linhas;
}
