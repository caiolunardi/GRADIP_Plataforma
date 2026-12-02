// Módulos fictícios tst e tsx, só dos testes do pacote P2: exercitam os
// construtores do núcleo (sol.recebimento e sol.mudancaDeEstado) como um
// módulo de domínio faria. Entram no Worker só pelo parâmetro `extras` do
// serviço, que é recusado fora do AMBIENTE "teste-local".
import { MARCA } from '../../../worker/banco/unidade.mjs';
import { recebimento, mudancaDeEstado, validarRecebimento, pedidoGravado } from '../../../worker/banco/modulos/sol.mjs';
import { validarAnexos, anexosNoEnvio } from '../../../worker/banco/modulos/doc.mjs';

// Campo de anexo fictício do TST (DOC-R11): até dois "Documento enviado pelo aluno".
export const CAMPOS_TST = { DOCUMENTO_ALUNO: { obrigatorio: false, maximo: 2 } };

const enviar = ({ codigo, tipo, modulo, estadoPendente, subtipo, limites, anexos }) => ({
  codigo, natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'sol_solicitacoes', envio: true,
  uuids: ['id'], entidadeId: (d) => d.id,
  validar: (d) => (d.id ? validarRecebimento(d, limites) ?? (anexos ? validarAnexos(d.anexos, anexos) : null) : { motivo: 'CAMPO_INVALIDO', campo: 'id' }),
  montar: ({ dados }) => {
    const r = recebimento({ tipo, modulo, estadoPendente, dados });
    if (anexos) anexosNoEnvio(r, dados.anexos);
    if (subtipo) {
      r.params.detalhe = dados.detalhe ?? null;
      r.escritas.push(`INSERT INTO tst_pedidos (solicitacao_id, tipo_codigo, detalhe) SELECT $entidade, '${tipo}', $detalhe WHERE ${MARCA}`);
    }
    return r;
  },
  resultado: pedidoGravado,
});
const mudar = (codigo, para) => ({
  codigo, natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'sol_solicitacoes', uuids: ['id'], entidadeId: (d) => d.id,
  // Escopo fictício por recurso e atribuição: pedido com detalhe RESERVADO
  // fica fora (cenário C12j), salvo para a atribuição com a observação
  // RESERVADOS (seleção da atribuição, rodada 048).
  escopo: "(NOT EXISTS (SELECT 1 FROM tst_pedidos WHERE solicitacao_id = $entidade AND detalhe = 'RESERVADO') OR EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND observacao = 'RESERVADOS'))",
  validar: (d) => (d.id && Number.isInteger(d.versao) ? null : { motivo: 'CAMPO_INVALIDO', campo: 'versao' }),
  montar: ({ dados }) => { const m = mudancaDeEstado({ tipo: 'TST', de: ['RECEBIDO'], para }); m.params.versao = dados.versao; return m; },
  resultado: pedidoGravado,
});

export const tst = {
  MODULO: 'tst',
  operacoes: [
    enviar({ codigo: 'TST.PEDIDO.ENVIAR', tipo: 'TST', modulo: 'tst', estadoPendente: 'AGUARDANDO_IDENTIFICACAO', subtipo: true, limites: { OBSERVACOES: 2000 }, anexos: CAMPOS_TST }),
    mudar('TST.PEDIDO.CONCLUIR', 'CONCLUIDO'),
    // Estado que não existe no tipo: a chave estrangeira composta recusa a
    // escrita depois de a guarda admitir (C2, C13f).
    mudar('TST.PEDIDO.FALHAR', 'INEXISTENTE'),
  ],
};
export const tsx = {
  MODULO: 'tsx',
  operacoes: [enviar({ codigo: 'TSX.PEDIDO.ENVIAR', tipo: 'TSX', modulo: 'tsx', estadoPendente: null, subtipo: false })],
};
