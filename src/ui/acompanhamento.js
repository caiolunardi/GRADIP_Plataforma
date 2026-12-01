import {esc} from './escape.js';
import {tarefasAtendimento,renderTarefasPainel} from './notificacoes.js';

export const dataPedido=value=>value?new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
export const rotaAtendimento=estado=>'#/servidor/gerenciador-trancamento?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
const contagensValidas=r=>r&&['total','pendentes','concluidos'].every(k=>Number.isInteger(r[k])&&r[k]>=0);
export function renderResumoAtendimento(s){
 const r=s.atendimento;
 if(s.atendimentoErro||!contagensValidas(r))return `<section class="panel atendimento-resumo" aria-label="Resumo de atendimento"><h2>Atendimento</h2><p role="alert">${esc(s.atendimentoErro||'Não foi possível carregar o resumo.')}</p><button class="btn btn-secondary" type="button" data-pes="carregar">Atualizar atendimento</button></section>`;
 return `<section class="panel atendimento-resumo" aria-label="Resumo de atendimento"><header class="panel-head"><div><h2>Atendimento</h2><p>Trancamento total${r.ensaio?' · ensaio de apresentação':''}</p></div><button type="button" class="btn btn-secondary" data-pes="carregar">Atualizar atendimento</button></header>${renderTarefasPainel(tarefasAtendimento(r))}<div class="atendimento-grid"><a class="atendimento-card" href="${rotaAtendimento('PENDENTE')}"><span>Pendentes</span><strong>${r.pendentes}</strong><small>Abrir pedidos pendentes</small></a><a class="atendimento-card" href="${rotaAtendimento('CONCLUIDO')}"><span>Concluídos</span><strong>${r.concluidos}</strong><small>Abrir atendimentos concluídos</small></a></div><p class="atendimento-atualizado">${r.total} pedido(s) no serviço · atualizado em ${esc(dataPedido(r.atualizado_em))}</p></section>`;
}
