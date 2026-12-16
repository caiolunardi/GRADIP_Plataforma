// Gerenciador do Trancamento parcial (B5) no padrão compacto aprovado no
// piloto da Abertura de Habilitações (revisão de UX de 16/12/2026). A decisão
// continua por disciplina (TRP-R06), na ordem de preferência do aluno: cada
// uma é trancada ou indeferida com motivo; a última decisão conclui o pedido;
// reabrir uma disciplina corrige engano (TRP-R08). O aviso com o resultado
// (TRP-R09) vai no mesmo Salvar, se marcado, ou depois pela aba E-mails.
import {esc} from './escape.js';
import {criarGerenciadorPorDisciplina} from './decisao-disciplinas.js';
export const ROTA_TRP='#/servidor/gerenciador-trancamento-parcial';
export const rotaTrp=estado=>ROTA_TRP+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
export const SITUACAO_TRP={PENDENTE:'Pendente',CONCLUIDO:'Concluído'};
export const DECISAO_TRP={PENDENTE:'Aguardando decisão',TRANCADA:'Trancada',INDEFERIDA:'Indeferida'};
const simNao=v=>v===1?'Sim':v===0?'Não':'Não informado';

const tabela=(titulo,cab,linhas,col='Pedidos')=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>${col}</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}${l.nome?` — ${esc(l.nome)}`:''}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;
export function renderRelatorioTrp(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos e as disciplinas por decisão, as disciplinas mais pedidas e os pedidos por ano e mês.</p>';
  const d=r.disciplinas??{},o=r.origens??{};
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Pedidos</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Disciplinas trancadas</dt><dd>${esc(d.trancadas??0)}</dd></div><div><dt>Disciplinas indeferidas</dt><dd>${esc(d.indeferidas??0)}</dd></div></dl>${tabela('Disciplinas mais pedidas','Disciplina',r.por_disciplina,'Vezes')}${tabela('Pedidos por origem','Origem',[{chave:'Portal',total:o.portal??0},{chave:'Planilha do formulário anterior',total:o.planilha??0}])}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

const g=criarGerenciadorPorDisciplina({
  prefixo:'trp',servico:'trancamento parcial',kicker:'Pedido de trancamento parcial',tituloFila:'Pedidos de trancamento parcial',
  placeholder:'Nome, número USP ou código da disciplina',
  sim:'TRANCADA',rotuloSim:'Trancar',feitas:'trancada(s)',DECISAO:DECISAO_TRP,
  linhaItem:x=>`${x.ordem}ª preferência${x.disciplina_id?'':' · fora do catálogo'}`,
  dados:f=>[
    ['Créditos-aula matriculados',esc(f.creditos??'Não informado')],
    ['Ficará com menos de 12 créditos-aula',esc(simNao(f.abaixo_minimo))],
    ['Concluirá o curso neste semestre',esc(simNao(f.concluira_curso))],
    ['Justificativa do aluno (acesso restrito)',esc(f.justificativa??'Não informada.'),{largo:true,classe:'trt-justificativa'}],
  ],
  textoPendente:'Faça o trancamento no Júpiter, na ordem de preferência do aluno, marque a decisão de cada uma e clique em Salvar.',
  passos:['Clique no pedido e confira identificação, créditos e disciplinas, na ordem de preferência.','Faça o trancamento de cada disciplina no Júpiter.','Em "Atendimento", marque Trancar ou Indeferir (com o motivo) em cada disciplina.','Deixe marcado "Avisar o aluno por e-mail" se ele deve receber o resultado, e clique em Salvar.'],
  relatorio:s=>renderRelatorioTrp(s),
 });
export const renderFilaTrp=g.renderFila,renderAvisoTrp=g.renderAviso,proximoPassoTrp=g.proximoPasso,renderFichaTrp=g.renderFicha,renderGuiaTrp=g.renderGuia,renderGerenciadorTrp=g.renderGerenciador;
