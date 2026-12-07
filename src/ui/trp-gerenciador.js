// Gerenciador do Trancamento parcial (B5). Mesmo desenho do gerenciador da
// Exclusão de disciplinas, com a decisão por disciplina (TRP-R06): cada
// disciplina, na ordem de preferência do aluno, é trancada ou indeferida
// com motivo; a última decisão conclui o pedido; reabrir uma disciplina
// corrige engano (TRP-R08); o aviso com o resultado é ação separada (TRP-R09).
import {esc} from './escape.js';
import {nuspCopiavel,codigoCopiavel,codigosCopiaveis} from './copiar.js';
import {haQuanto} from './notificacoes.js';
import {renderAvisosTrt} from './trt-gerenciador.js';
import {renderNotasHab} from './hab-gerenciador.js';
const data = v => v ? new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}) : '';
const btn = (rotulo,acao,extra='') => `<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`; // S-03: rótulo escapado
export const ROTA_TRP='#/servidor/gerenciador-trancamento-parcial';
export const rotaTrp=estado=>ROTA_TRP+'?estado='+(estado==='CONCLUIDO'?'CONCLUIDO':'PENDENTE');
export const SITUACAO_TRP={PENDENTE:'Pendente',CONCLUIDO:'Concluído'};
export const DECISAO_TRP={PENDENTE:'Aguardando decisão',TRANCADA:'Trancada',INDEFERIDA:'Indeferida'};

export function renderFilaTrp(s) {
  if(s.buscando)return '<p role="status">Atualizando a fila…</p>';
  if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
  const c=s.context,concluidos=s.filtro!=='PENDENTE';
  const situacao=p=>concluidos?`${p.itens-p.indeferidas} trancada(s)${p.indeferidas?`, ${p.indeferidas} indeferida(s)`:''}`:`${p.pendentes} de ${p.itens} a decidir`;
  const rows=(c.pedidos??[]).map(p=>`<tr><td><code title="${esc(p.id)}">${esc(p.protocolo??p.id.slice(0,8))}</code></td><td>${esc(p.nome)}</td><td>${nuspCopiavel(p.numero_usp)}</td><td>${codigosCopiaveis(p.disciplinas||'')}</td><td>${esc(situacao(p))}</td><td>${esc(data(p.recebido_em))}</td>${concluidos?`<td>${esc(data(p.concluido_em))}</td>`:`<td>${esc(p.identificacao)}</td>`}<td>${btn('Abrir pedido','abrir',`data-id="${esc(p.id)}" ${s.busy?'disabled':''}`)}</td></tr>`).join('');
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate);
  return `<p role="status">${esc(c.total)} pedido(s); página ${(s.pagina??0)+1}.</p><div class="table-scroll"><table><caption>Pedidos de trancamento parcial</caption><thead><tr><th>Referência</th><th>Nome</th><th>Número USP</th><th>Disciplinas</th><th>Decisões</th><th>Recebido em</th><th>${concluidos?'Concluído em':'Identificação'}</th><th>Ação</th></tr></thead><tbody>${rows}</tbody></table></div>${!rows?`<p>${filtrada?'Nenhum pedido corresponde aos filtros.':'Nenhum pedido nesta situação.'}</p>`:''}<div class="trt-actions">${btn('Anterior','anterior',s.pagina&&!s.busy?'':'disabled')}${btn('Próxima','proxima',((s.pagina+1)*50<c.total)&&!s.busy?'':'disabled')}</div>`;
}

const ROTULO_AVISO={AVISO_CONCLUSAO:'Aviso com o resultado',AVISO:'Mensagem da equipe'};
const ESTADO_ENVIO={PENDENTE:'Na fila de envio',EM_EXECUCAO:'Sendo enviado',CONCLUIDA:'Enviado',FALHOU:'Não enviado',ENVIO_INCERTO:'Envio não confirmado',FALHA_REPROCESSAVEL:'Nova tentativa programada',FALHA_DEFINITIVA:'Não enviado',CANCELADA:'Envio cancelado'};

export function renderAvisoTrp(s,f) {
  const lista=(f.avisos??[]).map(a=>`<li><strong>${esc(ROTULO_AVISO[a.finalidade]??a.finalidade)}</strong> <time datetime="${esc(a.criado_em)}">${esc(data(a.criado_em))}</time> <span>${esc(ESTADO_ENVIO[a.estado]??'Situação do envio não registrada')}</span></li>`).join('');
  const travado=Boolean(s.busy);
  return `<section class="trt-aviso" aria-labelledby="trp-aviso-titulo"><h3 id="trp-aviso-titulo">Avisar o aluno por e-mail</h3><p class="trt-section-hint">O e-mail sai pela conta do Serviço de Graduação para o e-mail usado no pedido, com o resultado de cada disciplina e o motivo das indeferidas.</p>${lista?`<ul class="trt-avisos">${lista}</ul>`:'<p>Nenhum aviso enviado por este pedido.</p>'}<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso com o resultado':'Avisar o resultado ao aluno','avisar',`data-modelo="ATENDIDO" ${travado||f.estado!=='CONCLUIDO'?'disabled':''}`)}</div>${f.estado!=='CONCLUIDO'?'<p class="trt-section-hint">O aviso com o resultado fica disponível depois de decidir todas as disciplinas.</p>':''}<label class="field" for="trp-aviso-texto"><span>Mensagem livre ao aluno</span><textarea id="trp-aviso-texto" name="aviso_texto" maxlength="2000" rows="4" aria-describedby="trp-aviso-hint" ${travado?'disabled':''}>${esc(s.avisoTexto??'')}</textarea></label><p id="trp-aviso-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O e-mail começa com "Olá" e o primeiro nome do aluno e termina com a assinatura da equipe.</p><div class="trt-actions">${btn(s.reenvio==='LIVRE'?'Confirmar nova mensagem':'Enviar mensagem','avisar',`data-modelo="LIVRE" ${travado?'disabled':''}`)}</div></section>`;
}

// Uma disciplina do pedido, com a decisão ou os botões para decidir.
function renderDisciplina(s,f,x,pode){
  const travado=s.busy||f.identificacao!=='CONFIRMADA';
  const motivo=s.motivos?.[x.ordem]??'';
  const decidir=pode&&x.situacao==='PENDENTE'?`<div class="trp-decisao"><div class="trt-actions">${btn('Registrar trancamento','trancar',`data-ordem="${x.ordem}" ${travado?'disabled':''}`).replace('btn-secondary','btn-primary')}</div>
   <label class="field" for="trp-motivo-${x.ordem}"><span>Motivo, se for indeferir</span><textarea id="trp-motivo-${x.ordem}" name="motivo" data-ordem="${x.ordem}" maxlength="2000" rows="2" ${travado?'disabled':''}>${esc(motivo)}</textarea></label>
   <div class="trt-actions">${btn(s.confirmarIndeferir===x.ordem?'Confirmar indeferimento':'Indeferir esta disciplina','indeferir',`data-ordem="${x.ordem}" ${travado?'disabled':''}`)}</div></div>`:'';
  const reabrir=pode&&x.situacao!=='PENDENTE'?btn(s.confirmarReabrir===x.ordem?'Confirmar reabertura':'Reabrir para corrigir','reabrir',`data-ordem="${x.ordem}" ${s.busy?'disabled':''}`):'';
  return `<li class="trp-item trp-item-${x.situacao.toLowerCase()}"><div><strong>${codigoCopiavel(x.codigo)} — ${esc(x.nome)}</strong><span>${x.ordem}ª preferência${x.disciplina_id?'':' · fora do catálogo'}</span></div>
   <p><span class="trt-history-status">${esc(DECISAO_TRP[x.situacao]??x.situacao)}</span>${x.decidida_em?` <small>${esc(data(x.decidida_em))}${x.decidida_por?' · '+esc(x.decidida_por):''}</small>`:''}</p>${x.motivo?`<p class="trt-justificativa">Motivo: ${esc(x.motivo)}</p>`:''}${decidir}${reabrir?`<div class="trt-actions">${reabrir}</div>`:''}</li>`;
}

const tabela=(titulo,cab,linhas,col='Pedidos')=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>${col}</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}${l.nome?` — ${esc(l.nome)}`:''}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;
export function renderRelatorioTrp(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos e as disciplinas por decisão, as disciplinas mais pedidas e os pedidos por ano e mês.</p>';
  const d=r.disciplinas??{},o=r.origens??{};
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Pedidos</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Disciplinas trancadas</dt><dd>${esc(d.trancadas??0)}</dd></div><div><dt>Disciplinas indeferidas</dt><dd>${esc(d.indeferidas??0)}</dd></div></dl>${tabela('Disciplinas mais pedidas','Disciplina',r.por_disciplina,'Vezes')}${tabela('Pedidos por origem','Origem',[{chave:'Portal',total:o.portal??0},{chave:'Planilha do formulário anterior',total:o.planilha??0}])}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

export function proximoPassoTrp(f,{editar=true}={}){
  if(!f)return null;
  const avisos=f.avisos??[],ultimo=avisos.at(-1),falhou=['FALHOU','ENVIO_INCERTO','FALHA_DEFINITIVA'].includes(ultimo?.estado);
  const faltam=(f.disciplinas??[]).filter(x=>x.situacao==='PENDENTE').length;
  if(!editar)return {nivel:'info',texto:'Seu acesso permite consultar este pedido. O atendimento é feito por quem tem permissão de edição.'};
  if(f.estado==='PENDENTE'&&f.identificacao!=='CONFIRMADA')return {nivel:'atencao',texto:'A identificação deste pedido ainda não foi confirmada. Enquanto isso, não dá para decidir as disciplinas. A conferência fica no quadro “Pedidos aguardando identificação”, no fim desta página, para quem tem permissão de edição em Pessoas.'};
  if(f.estado==='PENDENTE')return {nivel:'acao',texto:`${faltam===1?'Falta decidir 1 disciplina':`Faltam decidir ${faltam} disciplinas`}. Faça o trancamento no Júpiter, na ordem de preferência do aluno, e registre cada disciplina aqui; se alguma não puder ser trancada, indefira com o motivo. Quando todas estiverem decididas, avise o aluno.`};
  if(falhou)return {nivel:'atencao',texto:'O último e-mail ao aluno não foi entregue. Confira o endereço e envie de novo pelo quadro "Avisar o aluno por e-mail".'};
  if(!f.ensaio&&!f.origem_planilha&&!avisos.some(a=>a.finalidade==='AVISO_CONCLUSAO'))return {nivel:'acao',texto:'Todas as disciplinas foram decididas. Falta avisar o aluno do resultado.',botaoAviso:true};
  return {nivel:'feito',texto:f.ensaio?'Ensaio concluído. Pedidos de ensaio não enviam e-mail.':'Pedido concluído. Reabra uma disciplina só para corrigir um engano.'};
}
const TITULO_PASSO={acao:'Próximo passo',atencao:'Atenção',feito:'Situação',info:'Situação'};

const simNao=v=>v===1?'Sim':v===0?'Não':'Não informado';
export function renderFichaTrp(s) {
  if(s.abrindo)return '<p role="status">Carregando o pedido…</p>';
  const f=s.ficha;if(!f)return '';
  const editar=s.context?.editar!==0;
  const p=proximoPassoTrp(f,{editar});
  const passo=p?`<div class="trt-proximo trt-proximo-${p.nivel}" role="note" aria-label="${TITULO_PASSO[p.nivel]}"><strong>${TITULO_PASSO[p.nivel]}</strong><p>${esc(p.texto)}</p>${p.botaoAviso?`<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso com o resultado':'Avisar o resultado ao aluno','avisar',`data-modelo="ATENDIDO" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary')}</div>`:''}</div>`:'';
  const eventos=(f.eventos??[]).map(e=>`<li><strong>${esc(e.rotulo)}</strong><time datetime="${esc(e.ocorrido_em)}">${esc(data(e.ocorrido_em))}</time><span>Responsável: ${esc(e.responsavel??'Não registrado na trilha')}</span></li>`).join('');
  const concluira=simNao(f.concluira_curso);
  return `<section class="panel" tabindex="-1" data-trt-detail aria-busy="${Boolean(s.busy)}"><header class="trt-detail-head"><h2>Pedido de ${esc(f.nome)}</h2>${btn('Voltar à fila','voltar',s.busy?'disabled':'')}</header>${f.ensaio?'<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>':''}${passo}
   <h3>Disciplinas pedidas</h3><ol class="trp-itens">${(f.disciplinas??[]).map(x=>renderDisciplina(s,f,x,editar)).join('')}</ol>
   <dl><dt>Referência</dt><dd>${esc(f.protocolo??f.id)}</dd><dt>Situação</dt><dd>${esc(SITUACAO_TRP[f.estado]??f.estado)}</dd>${f.concluido_em?`<dt>Concluído em</dt><dd>${esc(data(f.concluido_em))}</dd>`:''}<dt>Créditos-aula matriculados (antes do trancamento)</dt><dd>${esc(f.creditos??'Não informado')}</dd><dt>Ficará com menos de 12 créditos-aula</dt><dd>${esc(simNao(f.abaixo_minimo))}</dd><dt>Concluirá o curso neste semestre</dt><dd>${esc(concluira)}</dd><dt>Identificação</dt><dd>${esc(f.identificacao)}</dd><dt>Número USP</dt><dd>${nuspCopiavel(f.numero_usp)}</dd><dt>E-mail</dt><dd>${esc(f.email??'Não informado')}</dd><dt>Recebido em</dt><dd>${esc(data(f.recebido_em))}</dd><dt>Origem</dt><dd>${f.origem_planilha?'Planilha do formulário anterior':'Portal'}</dd><dt>Justificativa do aluno (acesso restrito)</dt><dd class="trt-justificativa">${esc(f.justificativa??'Não informada.')}</dd></dl>
   <h3>Histórico do atendimento</h3><p class="trt-section-hint">Datas no horário de Brasília. Cada decisão, correção e nota fica registrada.</p>${(f.eventos_total??0)>(f.eventos?.length??0)?`<p>Exibindo os últimos ${f.eventos.length} de ${esc(f.eventos_total)} eventos.</p>`:''}${eventos?`<ol class="trt-timeline">${eventos}</ol>`:'<p>Não há eventos registrados.</p>'}
   ${renderNotasHab(s,f)}${f.ensaio||!editar?'':renderAvisoTrp(s,f)}<div class="trt-actions">${btn('Atualizar pedido','abrir',`data-id="${esc(f.id)}" ${s.busy?'disabled':''}`)}</div></section>`;
}

const PASSOS=['Abra o pedido e confira identificação, créditos e disciplinas, na ordem de preferência.','Faça o trancamento de cada disciplina no Júpiter.','Registre cada disciplina como trancada, ou indefira com o motivo.','Quando todas estiverem decididas, avise o aluno do resultado.'];
export function renderGuiaTrp(s) {
  const c=s.context;if(!c||s.filtro!=='PENDENTE'||s.buscando||s.erroBusca)return '';
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate),primeiro=(c.pedidos??[])[0];
  if(!c.total&&!filtrada)return '<section class="trt-guia trt-guia-em-dia" aria-label="Situação da fila"><strong>Tudo em dia</strong><span>Nenhum pedido de trancamento parcial aguarda atendimento.</span></section>';
  if(!c.total||filtrada||s.pagina)return '';
  const quem=c.total===1?'1 pedido aguarda atendimento':`${c.total} pedidos aguardam atendimento`;
  const desde=primeiro?.recebido_em?` ${c.total===1?'Ele chegou':'O mais antigo chegou'} ${haQuanto(primeiro.recebido_em)}.`:'';
  return `<section class="trt-guia" aria-labelledby="trp-guia-titulo"><div class="trt-guia-cabeca"><div><p class="trt-guia-kicker">POR ONDE COMEÇAR</p><h2 id="trp-guia-titulo">${esc(quem)}</h2><p>${c.total===1?'':'Atenda do mais antigo para o mais novo.'}${esc(desde)}</p></div>${primeiro&&c.editar!==0?btn(c.total===1?'Abrir o pedido':'Abrir o mais antigo','abrir',`data-id="${esc(primeiro.id)}" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):''}</div><ol class="trt-guia-passos">${PASSOS.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>${c.editar===0?'<p class="trt-section-hint">Seu acesso permite consultar a fila. O atendimento é feito por quem tem permissão de edição.</p>':''}</section>`;
}

export function renderGerenciadorTrp(s) {
  const opcao=(v,r,atual)=>`<option value="${v}" ${atual===v?'selected':''}>${r}</option>`;
  return `<div data-trt-queue-message>${renderAvisosTrt(s)}</div><div data-trt-guia>${renderGuiaTrp(s)}</div><section class="panel"><h2>Pedidos de trancamento parcial</h2><form id="trt-busca"><fieldset class="trt-queue-filters" ${s.busy?'disabled':''}><legend class="visually-hidden">Filtrar pedidos</legend><label class="field trt-queue-search" for="trt-termo"><span>Buscar pedido</span><input id="trt-termo" type="search" name="termo" maxlength="100" value="${esc(s.termo??'')}" placeholder="Nome, número USP, e-mail, referência ou código da disciplina" aria-describedby="trt-busca-hint"></label><label class="field" for="trt-estado"><span>Situação</span><select id="trt-estado" data-trt-filter name="estado">${opcao('PENDENTE','Pendentes',s.filtro)}${opcao('CONCLUIDO','Concluídos',s.filtro)}</select></label><label class="field" for="trt-recebido-de"><span>Recebido de</span><input id="trt-recebido-de" type="date" name="recebido_de" value="${esc(s.recebido_de??'')}"></label><label class="field" for="trt-recebido-ate"><span>Recebido até</span><input id="trt-recebido-ate" type="date" name="recebido_ate" value="${esc(s.recebido_ate??'')}"></label><div class="trt-actions"><button class="btn btn-secondary" type="submit">Atualizar fila</button>${btn('Limpar filtros','limpar')}</div></fieldset></form><p id="trt-busca-hint" class="trt-section-hint">A busca atualiza enquanto você digita. Pendentes aparecem do mais antigo para o mais novo; concluídos, do mais recente.</p><div data-trt-resultados aria-busy="${Boolean(s.buscando)}">${renderFilaTrp(s)}</div></section><div data-trt-ficha>${renderFichaTrp(s)}</div><section class="panel" aria-labelledby="trt-relatorio-titulo"><h2 id="trt-relatorio-titulo">Relatórios</h2><div data-trt-relatorio aria-busy="${Boolean(s.gerandoRelatorio)}">${renderRelatorioTrp(s)}</div><div class="trt-actions">${btn(s.relatorio?'Atualizar relatórios':'Gerar relatórios','relatorio',s.busy||s.gerandoRelatorio?'disabled':'')}</div></section>`;
}
