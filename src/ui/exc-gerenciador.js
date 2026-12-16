// Gerenciador da Exclusão de disciplinas (B4) no padrão compacto aprovado no
// piloto da Abertura de Habilitações (revisão de UX de 16/12/2026). A decisão
// continua por disciplina (EXC-R12): cada uma é excluída ou indeferida com
// motivo; a última decisão conclui o pedido (EXC-R05); reabrir uma disciplina
// corrige engano (EXC-R13). O aviso com o resultado (EXC-R14) vai no mesmo
// Salvar, se marcado, ou depois pela aba E-mails.
import {esc} from './escape.js';
import {criarGerenciadorPorDisciplina} from './decisao-disciplinas.js';
export const ROTA_EXC='#/servidor/gerenciador-exclusao';
export const rotaExc=estado=>ROTA_EXC+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
export const SITUACAO_EXC={PENDENTE:'Pendente',CONCLUIDO:'Concluído'};
export const DECISAO_EXC={PENDENTE:'Aguardando decisão',EXCLUIDA:'Excluída',INDEFERIDA:'Indeferida'};
const simNao=v=>v===1?'Sim':v===0?'Não':'Não informado';

const tabela=(titulo,cab,linhas,col='Pedidos')=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>${col}</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}${l.nome?` — ${esc(l.nome)}`:''}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;
export function renderRelatorioExc(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos e as disciplinas por decisão, as disciplinas mais pedidas e os pedidos por ano e mês.</p>';
  const d=r.disciplinas??{},o=r.origens??{};
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Pedidos</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Disciplinas excluídas</dt><dd>${esc(d.excluidas??0)}</dd></div><div><dt>Disciplinas indeferidas</dt><dd>${esc(d.indeferidas??0)}</dd></div></dl>${tabela('Disciplinas mais pedidas','Disciplina',r.por_disciplina,'Vezes')}${tabela('Pedidos por origem','Origem',[{chave:'Portal',total:o.portal??0},{chave:'Planilha do formulário anterior',total:o.planilha??0}])}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

const g=criarGerenciadorPorDisciplina({
  prefixo:'exc',servico:'exclusão de disciplinas',kicker:'Pedido de exclusão de disciplinas',tituloFila:'Pedidos de exclusão de disciplinas',
  placeholder:'Nome, número USP ou código da disciplina',
  sim:'EXCLUIDA',rotuloSim:'Excluir',feitas:'excluída(s)',DECISAO:DECISAO_EXC,
  linhaItem:x=>`Turma ${esc(x.turma??'não informada')}${x.disciplina_id?'':' · fora do catálogo'}`,
  dados:f=>[
    ['Curso e habilitação',esc((f.habilitacoes??[]).join(', ')||'Não informado')],
    ['Concluirá o curso neste semestre',esc(simNao(f.concluira_curso))],
    ['Ingresso',esc(f.ingresso_ano??'Não informado')],
    ['Observações do aluno (acesso restrito)',esc(f.observacoes??'Não informadas.'),{largo:true,classe:'trt-justificativa'}],
  ],
  textoPendente:'Faça a exclusão no Júpiter, marque a decisão de cada uma e clique em Salvar.',
  passos:['Clique no pedido e confira identificação, disciplinas e turmas.','Faça a exclusão de cada disciplina no Júpiter.','Em "Atendimento", marque Excluir ou Indeferir (com o motivo) em cada disciplina.','Deixe marcado "Avisar o aluno por e-mail" se ele deve receber o resultado, e clique em Salvar.'],
  relatorio:s=>renderRelatorioExc(s),
 });
export const renderFilaExc=g.renderFila,renderAvisoExc=g.renderAviso,proximoPassoExc=g.proximoPasso,renderFichaExc=g.renderFicha,renderGuiaExc=g.renderGuia,renderGerenciadorExc=g.renderGerenciador;
