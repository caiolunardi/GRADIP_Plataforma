import {esc} from './escape.js';
import {nuspCopiavel} from './copiar.js';
import {proximoPassoTrt,haQuanto} from './notificacoes.js';
const data = v => v ? new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}) : '';
const btn = (rotulo,acao,extra='') => `<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`; // S-03: rótulo escapado
export const renderAvisosTrt = s => `${s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-trt-error>${esc(s.erro)}</div>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;

export function renderFilaTrt(s) {
  if(s.buscando)return '<p role="status">Atualizando a fila…</p>';
  if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
  const c=s.context;
  const rows=(c.pedidos??[]).map(p=>`<tr><td><code title="${esc(p.id)}">${esc(p.protocolo??p.id.slice(0,8))}</code></td><td>${esc(p.nome)}</td><td>${nuspCopiavel(p.numero_usp)}</td><td>${esc(data(p.recebido_em))}</td><td>${esc(p.identificacao)}</td><td>${btn('Abrir pedido','abrir',`data-id="${esc(p.id)}" ${s.busy?'disabled':''}`)}</td></tr>`).join('');
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate);
  return `<p role="status">${esc(c.total)} pedido(s); página ${(s.pagina??0)+1}.</p><div class="table-scroll"><table><caption>Pedidos da equipe</caption><thead><tr><th>Referência</th><th>Nome</th><th>Número USP</th><th>Recebido em</th><th>Identificação</th><th>Ação</th></tr></thead><tbody>${rows}</tbody></table></div>${!rows?`<p>${filtrada?'Nenhum pedido corresponde aos filtros.':'Nenhum pedido nesta situação.'}</p>`:''}<div class="trt-actions">${btn('Anterior','anterior',s.pagina&&!s.busy?'':'disabled')}${btn('Próxima','proxima',((s.pagina+1)*50<c.total)&&!s.busy?'':'disabled')}</div>`;
}

const ROTULO_AVISO={AVISO_CONCLUSAO:'Aviso de atendimento',AVISO:'Mensagem da equipe',AVISO_REJEICAO:'Aviso de indeferimento'};
const SITUACAO={PENDENTE:'Pendente',CONCLUIDO:'Concluído',INDEFERIDO:'Indeferido'};

// Indeferimento (TRT-R10): motivo obrigatório, que vai ao aluno por e-mail;
// o segundo clique (s.confirmarIndeferir) confirma.
export function renderIndeferirTrt(s,f) {
  const travado=Boolean(s.busy)||f.identificacao!=='CONFIRMADA';
  return `<section class="trt-aviso" aria-labelledby="trt-indeferir-titulo"><h3 id="trt-indeferir-titulo">Indeferir o pedido</h3><label class="field" for="trt-indeferir-motivo"><span>Motivo do indeferimento</span><textarea id="trt-indeferir-motivo" name="indeferir_motivo" maxlength="2000" rows="4" aria-describedby="trt-indeferir-hint" ${travado?'disabled':''}>${esc(s.motivoIndeferimento??'')}</textarea></label><p id="trt-indeferir-hint" class="trt-section-hint">De 10 a 2.000 caracteres. ${f.ensaio?'No ensaio, o motivo fica registrado e nenhum e-mail é enviado.':'O motivo vai ao aluno por e-mail, com a assinatura da equipe, e aparece em Meus pedidos.'} O pedido indeferido pode ser reaberto.</p><div class="trt-actions">${btn(s.confirmarIndeferir?'Confirmar o indeferimento':'Indeferir pedido','indeferir',travado?'disabled':'')}</div></section>`;
}
const ESTADO_ENVIO={PENDENTE:'Na fila de envio',EM_EXECUCAO:'Sendo enviado',CONCLUIDA:'Enviado',FALHOU:'Não enviado',ENVIO_INCERTO:'Envio não confirmado',FALHA_REPROCESSAVEL:'Nova tentativa programada',FALHA_DEFINITIVA:'Não enviado',CANCELADA:'Envio cancelado'};

// Aviso ao aluno (TRT.ALUNO.AVISAR): o modelo de atendimento só com o pedido
// concluído; a mensagem livre a qualquer momento. Repetir o mesmo modelo
// pede um segundo clique (s.reenvio), que confirma o novo envio.
export function renderAvisoTrt(s,f) {
  const lista=(f.avisos??[]).map(a=>`<li><strong>${esc(ROTULO_AVISO[a.finalidade]??a.finalidade)}</strong> <time datetime="${esc(a.criado_em)}">${esc(data(a.criado_em))}</time> <span>${esc(ESTADO_ENVIO[a.estado]??'Situação do envio não registrada')}</span></li>`).join('');
  const travado=Boolean(s.busy);
  return `<section class="trt-aviso" aria-labelledby="trt-aviso-titulo"><h3 id="trt-aviso-titulo">Avisar o aluno por e-mail</h3><p class="trt-section-hint">O e-mail sai pela conta do Serviço de Graduação para a conta usada no pedido, com cópia ao contato informado quando ele for outro endereço.</p>${lista?`<ul class="trt-avisos">${lista}</ul>`:'<p>Nenhum aviso enviado por este pedido.</p>'}<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que o pedido foi atendido','avisar',`data-modelo="ATENDIDO" ${travado||f.estado!=='CONCLUIDO'?'disabled':''}`)}</div>${f.estado!=='CONCLUIDO'?'<p class="trt-section-hint">O aviso de atendimento fica disponível depois de registrar a conclusão.</p>':''}<label class="field" for="trt-aviso-texto"><span>Mensagem livre ao aluno</span><textarea id="trt-aviso-texto" name="aviso_texto" maxlength="2000" rows="4" aria-describedby="trt-aviso-hint" ${travado?'disabled':''}>${esc(s.avisoTexto??'')}</textarea></label><p id="trt-aviso-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O e-mail começa com "Olá" e o primeiro nome do aluno e termina com a assinatura da equipe.</p><div class="trt-actions">${btn(s.reenvio==='LIVRE'?'Confirmar nova mensagem':'Enviar mensagem','avisar',`data-modelo="LIVRE" ${travado?'disabled':''}`)}</div></section>`;
}

const tabela=(titulo,cab,linhas)=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>Pedidos</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;

// Relatórios (TRT.RELATORIO.GERAR): contagens no horário de Brasília.
export function renderRelatorioTrt(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos por situação, ano de ingresso, ano e mês de recebimento.</p>';
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Total</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Indeferidos</dt><dd>${esc(r.indeferidos??0)}</dd></div></dl>${tabela('Pedidos por ano de ingresso','Ingresso',r.por_ingresso)}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

export function renderFichaTrt(s) {
  if(s.abrindo)return '<p role="status">Carregando o pedido…</p>';
  const f=s.ficha;if(!f)return '';
  const eventos=(f.eventos??[]).map(e=>`<li><strong>${esc(e.rotulo)}</strong><time datetime="${esc(e.ocorrido_em)}">${esc(data(e.ocorrido_em))}</time><span>Responsável: ${esc(e.responsavel??'Não registrado na trilha')}</span></li>`).join('');
  return `<section class="panel" tabindex="-1" data-trt-detail aria-busy="${Boolean(s.busy)}"><header class="trt-detail-head"><h2>Pedido de ${esc(f.nome)}</h2>${btn('Voltar à fila','voltar',s.busy?'disabled':'')}</header>${f.ensaio?'<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>':''}${renderProximoPassoTrt(s,f)}<dl><dt>Referência</dt><dd>${esc(f.protocolo??f.id)}</dd><dt>Situação</dt><dd>${esc(SITUACAO[f.estado]??f.estado)}</dd>${f.estado==='INDEFERIDO'?`<dt>Motivo do indeferimento</dt><dd class="trt-justificativa">${esc(f.motivo_indeferimento??'Não registrado.')}</dd>`:''}<dt>Identificação</dt><dd>${esc(f.identificacao)}</dd><dt>Número USP</dt><dd>${nuspCopiavel(f.numero_usp)}</dd><dt>Contato</dt><dd>${esc(f.email_contato)}</dd><dt>Ingresso</dt><dd>${esc(f.ingresso_ano??'Não informado')}</dd><dt>Recebido em</dt><dd>${esc(data(f.recebido_em))}</dd><dt>Justificativa (acesso restrito)</dt><dd class="trt-justificativa">${esc(f.justificativa??'Não informada.')}</dd></dl><h3>Histórico do atendimento</h3><p class="trt-section-hint">Datas no horário de Brasília. O responsável é o nome cadastrado da pessoa registrada na trilha.</p>${(f.eventos_total??0)>(f.eventos?.length??0)?`<p>Exibindo os últimos ${f.eventos.length} de ${esc(f.eventos_total)} eventos de recebimento e situação.</p>`:''}${eventos?`<ol class="trt-timeline">${eventos}</ol>`:'<p>Não há eventos de recebimento ou situação registrados.</p>'}<p>Concluir registra o atendimento no GRADIP. A efetivação acadêmica segue o procedimento da equipe.</p>${f.ensaio||s.context.editar===0?'':renderAvisoTrt(s,f)}${s.context.editar!==0&&f.estado==='PENDENTE'?renderIndeferirTrt(s,f):''}<div class="trt-actions">${btn('Atualizar pedido','abrir',`data-id="${esc(f.id)}" ${s.busy?'disabled':''}`)}${s.context.editar===0?'':btn(f.estado==='PENDENTE'?'Registrar conclusão':'Reabrir pedido','mudar',s.busy||f.identificacao!=='CONFIRMADA'?'disabled':'')}</div></section>`;
}

export function renderGerenciadorTrt(s) {
  return `<div data-trt-queue-message>${renderAvisosTrt(s)}</div><div data-trt-guia>${renderGuiaTrt(s)}</div><section class="panel"><h2>Pedidos de trancamento total</h2><form id="trt-busca"><fieldset class="trt-queue-filters" ${s.busy?'disabled':''}><legend class="visually-hidden">Filtrar pedidos</legend><label class="field trt-queue-search" for="trt-termo"><span>Buscar pedido</span><input id="trt-termo" type="search" name="termo" maxlength="100" value="${esc(s.termo??'')}" placeholder="Nome, número USP ou referência" aria-describedby="trt-busca-hint"></label><label class="field" for="trt-estado"><span>Situação</span><select id="trt-estado" data-trt-filter name="estado"><option value="PENDENTE" ${s.filtro==='PENDENTE'?'selected':''}>Pendentes</option><option value="CONCLUIDO" ${s.filtro==='CONCLUIDO'?'selected':''}>Concluídos</option><option value="INDEFERIDO" ${s.filtro==='INDEFERIDO'?'selected':''}>Indeferidos</option></select></label><label class="field" for="trt-recebido-de"><span>Recebido de</span><input id="trt-recebido-de" type="date" name="recebido_de" value="${esc(s.recebido_de??'')}"></label><label class="field" for="trt-recebido-ate"><span>Recebido até</span><input id="trt-recebido-ate" type="date" name="recebido_ate" value="${esc(s.recebido_ate??'')}"></label><div class="trt-actions"><button class="btn btn-secondary" type="submit">Atualizar fila</button>${btn('Limpar filtros','limpar')}</div></fieldset></form><p id="trt-busca-hint" class="trt-section-hint">A busca atualiza enquanto você digita. O período considera os dias completos no horário de Brasília.</p><div data-trt-resultados aria-busy="${Boolean(s.buscando)}">${renderFilaTrt(s)}</div></section><div data-trt-ficha>${renderFichaTrt(s)}</div><section class="panel" aria-labelledby="trt-relatorio-titulo"><h2 id="trt-relatorio-titulo">Relatórios</h2><div data-trt-relatorio aria-busy="${Boolean(s.gerandoRelatorio)}">${renderRelatorioTrt(s)}</div><div class="trt-actions">${btn(s.relatorio?'Atualizar relatórios':'Gerar relatórios','relatorio',s.busy||s.gerandoRelatorio?'disabled':'')}</div></section>`;
}

// Guia da fila: na situação Pendentes, diz por onde começar e quais são os
// passos do atendimento. A fila já vem do mais antigo para o mais novo.
const PASSOS=['Abra o pedido e confira identificação, dados e justificativa.','Efetive o trancamento conforme o procedimento da equipe.','Clique em "Registrar conclusão" ou indefira com o motivo.','Avise o aluno por e-mail de que o pedido foi atendido.'];
export function renderGuiaTrt(s) {
  const c=s.context;if(!c||s.filtro!=='PENDENTE'||s.buscando||s.erroBusca)return '';
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate),primeiro=(c.pedidos??[])[0];
  if(!c.total&&!filtrada)return '<section class="trt-guia trt-guia-em-dia" aria-label="Situação da fila"><strong>Tudo em dia</strong><span>Nenhum pedido de trancamento total aguarda atendimento.</span></section>';
  if(!c.total||filtrada||s.pagina)return '';
  const quem=c.total===1?'1 pedido aguarda atendimento':`${c.total} pedidos aguardam atendimento`;
  const desde=primeiro?.recebido_em?` ${c.total===1?'Ele chegou':'O mais antigo chegou'} ${haQuanto(primeiro.recebido_em)}.`:'';
  return `<section class="trt-guia" aria-labelledby="trt-guia-titulo"><div class="trt-guia-cabeca"><div><p class="trt-guia-kicker">POR ONDE COMEÇAR</p><h2 id="trt-guia-titulo">${esc(quem)}</h2><p>${c.total===1?'':'Atenda do mais antigo para o mais novo.'}${esc(desde)}</p></div>${primeiro&&c.editar!==0?btn(c.total===1?'Abrir o pedido':'Abrir o mais antigo','abrir',`data-id="${esc(primeiro.id)}" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):''}</div><ol class="trt-guia-passos">${PASSOS.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>${c.editar===0?'<p class="trt-section-hint">Seu acesso permite consultar a fila. O atendimento é feito por quem tem permissão de edição.</p>':''}</section>`;
}

const TITULO_PASSO={acao:'Próximo passo',atencao:'Atenção',feito:'Situação',info:'Situação'};
export function renderProximoPassoTrt(s,f) {
  const proximo=s.filtro==='PENDENTE'?(s.context?.pedidos??[]).find(p=>p.id!==f.id&&p.estado==='PENDENTE'):null;
  const p=proximoPassoTrt(f,{editar:s.context?.editar!==0,proximo:proximo?.id??null});if(!p)return '';
  const acoes=[p.botaoAviso?btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que o pedido foi atendido','avisar',`data-modelo="ATENDIDO" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):'',p.proximo?btn('Abrir o próximo pendente','abrir',`data-id="${esc(p.proximo)}" ${s.busy?'disabled':''}`):''].join('');
  return `<div class="trt-proximo trt-proximo-${p.nivel}" role="note" aria-label="${TITULO_PASSO[p.nivel]}"><strong>${TITULO_PASSO[p.nivel]}</strong><p>${esc(p.texto)}</p>${acoes?`<div class="trt-actions">${acoes}</div>`:''}</div>`;
}
