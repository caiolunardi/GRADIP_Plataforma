// Módulo int (Integrações). Toda tarefa no Google nasce no mesmo batch do
// fato (INT-R01), por estas instruções, chamadas pelo módulo que pede. A
// reserva e a conclusão das tarefas pelo adaptador são do pacote P3 (I-4).
import { MARCA, INSTANTE } from '../unidade.mjs';

export const MODULO = 'int';
export const operacoes = [];

// Mensagem pronta e a tarefa de envio, presas à marca. destinatario é SQL
// que devolve (endereco, pessoa_id) numa linha; assunto e corpo são
// SQL (por padrão, os parâmetros $assunto e $corpo). Recibos saem sem
// "responder para" (INT-R02).
export function instrucoesDeMensagem({ modulo, finalidade, destinatario, entidadeTabela = 'int_mensagens', assunto = '$assunto', corpo = '$corpo' }) {
  return [
    `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, disponivel_em, criada_em)
      SELECT $tarefa, 'GMAIL.MENSAGEM.ENVIAR', '${modulo}', '${entidadeTabela}', $mensagem, 'mensagem-' || $mensagem, 'PENDENTE', ${INSTANTE}, ${INSTANTE} WHERE ${MARCA}`,
    `INSERT INTO int_mensagens (id, modulo_codigo, finalidade, estado, assunto, corpo_texto, responder_para, tarefa_id, criada_em)
      SELECT $mensagem, '${modulo}', '${finalidade}', 'PRONTA', ${assunto}, ${corpo}, NULL, $tarefa, ${INSTANTE} WHERE ${MARCA}`,
    `INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id)
      SELECT $mensagem, d.endereco, 'PARA', d.pessoa_id FROM (${destinatario}) AS d WHERE ${MARCA}`,
  ];
}
