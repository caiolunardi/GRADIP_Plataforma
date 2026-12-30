// Módulo cha (Chamados, etapa 2): "Outros assuntos", para quem tem cadastro, e
// o registro pela equipe. A conversa pública, as notas internas e o histórico
// moram aqui; responsável, fila, prazo, avaliação e cargo são do módulo ate,
// o mesmo dos formulários e dos diplomas.
//
// Três chaves: CHAMADOS_1B=ligada no Worker da equipe, as filas em vigor e a
// posição gravada em cha_entradas (projeto, seção 2). Com ela em DESLIGADA, o
// portal é o da etapa 1B.
//
//  pedido.mjs        quem pede: abrir, acompanhar, responder, cobrar, cancelar
//  atendimento.mjs   a equipe: ler, responder, concluir, registrar
//  configuracao.mjs  a chave, os assuntos e as respostas prontas
//  avisos.mjs        os e-mails a quem pediu
//  arquivos.mjs      a ligação dos arquivos com as mensagens e a pasta
//  rotinas.mjs       o lembrete e as reações
import {operacoes as pedido} from './cha/pedido.mjs';
import {operacoes as atendimento} from './cha/atendimento.mjs';
import {operacoes as configuracao} from './cha/configuracao.mjs';
import {operacoes as rotinas,reacoes} from './cha/rotinas.mjs';
import {MODULO} from './cha/pecas.mjs';

export {MODULO,reacoes};
export const operacoes=[...pedido,...atendimento,...configuracao,...rotinas];
