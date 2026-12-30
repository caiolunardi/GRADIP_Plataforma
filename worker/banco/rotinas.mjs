// Rotinas agendadas do Worker do banco (pacote P3; DP-09, DP-10, I-4, ACE-R06).
// Só este arquivo emite a identidade de rotina (teste de arquitetura). Cada
// rotina passa pelo serviço como qualquer operação: a guarda do batch, o
// evento e o canal ROTINA_AGENDADA.
//   frequente (a cada 5 minutos): sela os eventos novos (aud-selo/1), encerra
//     as sessões vencidas com o motivo EXPIRACAO e, com os chamados ligados,
//     traz de volta o que esperava outra área e prepara os avisos por e-mail;
//   diária: cria a âncora do último selo (tarefa AUD.ANCORA.EXPORTAR para a
//     planilha externa), roda a reconciliação e apaga a navegação vencida.
import { identidadeDeRotina } from './identidade.mjs';
import { loteParaSelar } from './modulos/aud.mjs';
import { haSessoesVencidas } from './modulos/ace.mjs';
import { haPerdasDeAcesso } from './modulos/ate/filas.mjs';
import { haAvisosAPreparar, haResumos } from './modulos/ate/avisos-rotina.mjs';
import { haLembretes } from './modulos/cha/rotinas.mjs';
import { primeira } from './d1.mjs';

export const CRON_FREQUENTE = '*/5 * * * *';
export const CRON_DIARIO = '15 9 * * *';
const RODADAS_DE_SELO = 20;

const resumo = (codigo, r) => ({ operacao: codigo, resposta: r.resposta, motivo: r.motivo ?? null });

export async function selar(servico, db, rodadas = RODADAS_DE_SELO, lote = undefined) {
  const saida = [];
  for (let i = 0; i < rodadas; i++) {
    const l = await loteParaSelar(db, lote);
    if (!l) break;
    const r = await servico.alterar('AUD.SELO.GERAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: l });
    saida.push(resumo('AUD.SELO.GERAR', r));
    if (r.resposta !== 'SUCESSO') break;
  }
  return saida;
}

export async function expirarSessoes(servico, db) {
  if (!(await haSessoesVencidas(db, servico.agora()))) return [];
  return [resumo('ACE.SESSOES.EXPIRAR', await servico.alterar('ACE.SESSOES.EXPIRAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: {} }))];
}

// A âncora sai do último selo; repetir no mesmo seq dá CONFLITO
// ANCORA_EXISTENTE e não cria outra tarefa (DP-09).
export async function ancorar(servico, db) {
  const s = (await primeira(db, 'SELECT evento_seq, hash FROM aud_selos ORDER BY evento_seq DESC LIMIT 1')).linha;
  if (!s) return [];
  return [resumo('AUD.ANCORA.CRIAR', await servico.alterar('AUD.ANCORA.CRIAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: { evento_seq: s.evento_seq, hash: s.hash, tarefa: servico.novoUuid() } }))];
}

export async function reconciliar(servico) {
  return [resumo('INT.RECONCILIACAO.EXECUTAR', await servico.alterar('INT.RECONCILIACAO.EXECUTAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: { tarefa: servico.novoUuid() } }))];
}

// Destino das transferências do envio direto que não podem mais ser
// retomadas (bilhete vencido sem conclusão; P3-B-02).
export async function encerrarBilhetes(servico) {
  return [resumo('DOC.BILHETES.ENCERRAR', await servico.alterar('DOC.BILHETES.ENCERRAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: {} }))];
}

// Pedidos de quem perdeu o acesso voltam a "Sem responsável" (chamados, etapa
// 1B; ATE-R09). O alcance já não vale desde a perda; aqui fica o registro. Sem
// virada ou sem perda, nada é gravado.
export async function devolverSemAcesso(servico, db) {
  if (!(await haPerdasDeAcesso(db, servico.agora()))) return [];
  return [resumo('ATE.ROTINA.ACESSOS', await servico.alterar('ATE.ROTINA.ACESSOS', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: {} }))];
}

// Chamados, etapa 2: o que volta de "Outra área", os avisos que esperam dez
// minutos e o resumo diário da chefia. Cada um só vira operação quando há o que
// fazer; com os chamados desligados, nunca.
const seHouver = (ha, codigo) => async (servico, db) => (await ha(db, servico.agora()) ? [resumo(codigo, await servico.alterar(codigo, { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: {} }))] : []);
export const lembrarChamados = seHouver(haLembretes, 'CHA.ROTINA.LEMBRAR');
export const prepararAvisos = seHouver(haAvisosAPreparar, 'ATE.ROTINA.AVISAR');
export const resumirParaChefia = seHouver(haResumos, 'ATE.ROTINA.RESUMIR');

export async function expurgarNavegacao(servico) {
  return [resumo('AUD.NAVEGACAO.EXPURGAR', await servico.alterar('AUD.NAVEGACAO.EXPURGAR', { identidade: identidadeDeRotina(), execucao_id: servico.novoUuid(), dados: {} }))];
}

export async function rotinaFrequente(servico, db) {
  return [...(await selar(servico, db)), ...(await expirarSessoes(servico, db)), ...(await lembrarChamados(servico, db)), ...(await prepararAvisos(servico, db))];
}
// A âncora vem depois do selo do dia, para ancorar o último evento selado.
export async function rotinaDiaria(servico, db) {
  return [...(await selar(servico, db)), ...(await ancorar(servico, db)), ...(await encerrarBilhetes(servico)), ...(await reconciliar(servico)), ...(await expurgarNavegacao(servico)), ...(await devolverSemAcesso(servico, db)), ...(await resumirParaChefia(servico, db))];
}

export async function rodarAgendada(servico, db, cron) {
  if (cron === CRON_DIARIO) return rotinaDiaria(servico, db);
  return rotinaFrequente(servico, db);
}
