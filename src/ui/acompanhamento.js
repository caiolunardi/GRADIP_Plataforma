import {esc} from './escape.js';
import {tarefasAtendimento,renderTarefasPainel} from './notificacoes.js';

export const dataPedido=value=>value?new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
export const rotaAtendimento=(estado,menu='gerenciador-trancamento')=>'#/servidor/'+menu+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
const SERVICO={TRT:{nome:'Trancamento total',menu:'gerenciador-trancamento',campo:'atendimento'},HAB:{nome:'Abertura de habilitação',menu:'gerenciador-habilitacoes',campo:'atendimentoHab'},EXC:{nome:'Exclusão de disciplinas',menu:'gerenciador-exclusao',campo:'atendimentoExc'},TRP:{nome:'Trancamento parcial',menu:'gerenciador-trancamento-parcial',campo:'atendimentoTrp'}};
const contagensValidas=r=>r&&['total','pendentes','concluidos'].every(k=>Number.isInteger(r[k])&&r[k]>=0);
export function renderResumoAtendimento(s,servico='TRT'){
 const sv=SERVICO[servico]??SERVICO.TRT,r=s[sv.campo],erro=s[sv.campo+'Erro'];
 if(erro||!contagensValidas(r))return `<section class="panel atendimento-resumo" aria-label="Resumo de atendimento${servico!=='TRT'?' · '+sv.nome:''}"><h2>Atendimento${servico!=='TRT'?' · '+sv.nome:''}</h2><p role="alert">${esc(erro||'Não foi possível carregar o resumo.')}</p><button class="btn btn-secondary" type="button" data-pes="carregar">Atualizar atendimento</button></section>`;
 return `<section class="panel atendimento-resumo" aria-label="Resumo de atendimento${servico!=='TRT'?' · '+sv.nome:''}"><header class="panel-head"><div><h2>Atendimento</h2><p>${sv.nome}${r.ensaio?' · ensaio de apresentação':''}</p></div><button type="button" class="btn btn-secondary" data-pes="carregar">Atualizar atendimento</button></header>${renderTarefasPainel(tarefasAtendimento(r))}<div class="atendimento-grid"><a class="atendimento-card" href="${rotaAtendimento('PENDENTE',sv.menu)}"><span>Pendentes</span><strong>${r.pendentes}</strong><small>Abrir pedidos pendentes</small></a><a class="atendimento-card" href="${rotaAtendimento('CONCLUIDO',sv.menu)}"><span>Concluídos</span><strong>${r.concluidos}</strong><small>Abrir atendimentos concluídos</small></a></div><p class="atendimento-atualizado">${r.total} pedido(s) no serviço · atualizado em ${esc(dataPedido(r.atualizado_em))}</p></section>`;
}
