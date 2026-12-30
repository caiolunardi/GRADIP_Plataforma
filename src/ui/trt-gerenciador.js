// Gerenciador do Trancamento total (B1) no padrão compacto aprovado no
// piloto da Abertura de Habilitações (revisão de UX de 16/12/2026): fila em
// cartões, ficha em janela sobreposta, fechamento com Deferir ou Indeferir,
// "Avisar o aluno por e-mail" e um Salvar, e E-mails numa aba.
import {podeAtenderPedido} from '../modules/filas-estado.js';
import {faixaAtendimento} from './encaminhar.js';
import {esc} from './escape.js';
import {nuspCopiavel} from './copiar.js';
import {proximoPassoTrt} from './notificacoes.js';
import {renderFichaModal,renderDadosFicha,renderAbasFicha} from './ficha-modal.js';
import {SITUACAO,seloDoPedido,quandoDoPedido,renderCartoesPedidos,renderPaginasFila,renderAtendimento,renderPassoFicha,renderRodapeFicha,renderGuiaCompacta} from './gerenciador-compacto.js';
const data = v => v ? new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}) : '';
export const ROTA_TRT='#/servidor/gerenciador-trancamento';
const btn = (rotulo,acao,extra='') => `<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`; // S-03: rótulo escapado
export const renderAvisosTrt = s => `${s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-trt-error>${esc(s.erro)}</div>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;

// Fila em cartões (como no gerenciador do legado): o cartão inteiro abre o
// pedido. O nº USP para copiar fica dentro da ficha.
export function renderFilaTrt(s) {
  if(s.buscando)return '<p role="status">Atualizando a fila…</p>';
  if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
  const c=s.context;
  const cartoes=renderCartoesPedidos((c.pedidos??[]).map(p=>({id:p.id,nome:p.nome,linha:`Nº USP ${p.numero_usp??'não informado'} · ${quandoDoPedido(p,s.filtro)}`,email:p.email,psi:p.selo_psi,selo:seloDoPedido(p)})),{aria:'Pedidos de trancamento total',busy:s.busy});
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate);
  return `<p role="status">${esc(c.total)} pedido(s)${c.total>50?`; página ${(s.pagina??0)+1}`:''}.</p>${cartoes||`<p>${filtrada?'Nenhum pedido corresponde aos filtros.':'Nenhum pedido nesta situação.'}</p>`}${renderPaginasFila(s,c)}`;
}

const ROTULO_AVISO={AVISO_CONCLUSAO:'Aviso de atendimento',AVISO:'Mensagem da equipe',AVISO_REJEICAO:'Aviso de indeferimento'};

const ESTADO_ENVIO={PENDENTE:'Na fila de envio',EM_EXECUCAO:'Sendo enviado',CONCLUIDA:'Enviado',FALHOU:'Não enviado',ENVIO_INCERTO:'Envio não confirmado',FALHA_REPROCESSAVEL:'Nova tentativa programada',FALHA_DEFINITIVA:'Não enviado',CANCELADA:'Envio cancelado'};

// Aviso ao aluno (TRT.ALUNO.AVISAR): o modelo de atendimento só com o pedido
// concluído; a mensagem livre a qualquer momento. Repetir o mesmo modelo
// pede um segundo clique (s.reenvio), que confirma o novo envio.
export function renderAvisoTrt(s,f) {
  const lista=(f.avisos??[]).map(a=>`<li><strong>${esc(ROTULO_AVISO[a.finalidade]??a.finalidade)}</strong> <time datetime="${esc(a.criado_em)}">${esc(data(a.criado_em))}</time> <span>${esc(ESTADO_ENVIO[a.estado]??'Situação do envio não registrada')}</span></li>`).join('');
  const travado=Boolean(s.busy);
  return `<section class="trt-aviso" aria-labelledby="trt-aviso-titulo"><h3 id="trt-aviso-titulo">E-mails ao aluno</h3><p class="trt-section-hint">O e-mail sai pela conta do Serviço de Graduação para a conta usada no pedido, com cópia ao contato informado quando ele for outro endereço.</p>${lista?`<ul class="trt-avisos">${lista}</ul>`:'<p>Nenhum aviso enviado por este pedido.</p>'}${f.estado==='CONCLUIDO'?`<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que o pedido foi atendido','avisar',`data-modelo="ATENDIDO" ${travado?'disabled':''}`)}</div>`:''}<label class="field" for="trt-aviso-texto"><span>Mensagem livre ao aluno</span><textarea id="trt-aviso-texto" name="aviso_texto" maxlength="2000" rows="4" aria-describedby="trt-aviso-hint" ${travado?'disabled':''}>${esc(s.avisoTexto??'')}</textarea></label><p id="trt-aviso-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O e-mail começa com "Olá" e o primeiro nome do aluno e termina com a assinatura da equipe.</p><div class="trt-actions">${btn(s.reenvio==='LIVRE'?'Confirmar nova mensagem':'Enviar mensagem','avisar',`data-modelo="LIVRE" ${travado?'disabled':''}`)}</div></section>`;
}

const tabela=(titulo,cab,linhas)=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>Pedidos</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;

// Relatórios (TRT.RELATORIO.GERAR): contagens no horário de Brasília.
export function renderRelatorioTrt(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos por situação, ano de ingresso, ano e mês de recebimento.</p>';
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Total</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Indeferidos</dt><dd>${esc(r.indeferidos??0)}</dd></div></dl>${tabela('Pedidos por ano de ingresso','Ingresso',r.por_ingresso)}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

// Ficha em janela sobreposta: dados em "rótulo: valor", o bloco Atendimento,
// E-mails numa aba, e Fechar e Salvar no rodapé fixo. Referência e trilha de
// eventos continuam gravadas para a auditoria, fora da ficha (pedido de
// 16/12/2026: a busca pelo nº USP já mostra os pedidos da pessoa).
export function renderFichaTrt(s) {
  if(s.abrindo)return renderFichaModal({id:'trt-ficha',kicker:'Pedido de trancamento total',titulo:'Carregando o pedido…',corpo:'<p role="status">Carregando o pedido…</p>',carregando:true});
  const f=s.ficha;if(!f)return '';
  const editar=s.context?.editar!==0&&podeAtenderPedido(f),pendente=f.estado==='PENDENTE';
  const p=proximoPassoTrt(f,{editar});
  const passo=renderPassoFicha(p,p?.botaoAviso?btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que o pedido foi atendido','avisar',`data-modelo="ATENDIDO" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):'');
  const contato=f.email_contato&&String(f.email_contato).toLowerCase()!==String(f.email??'').toLowerCase()?['E-mail de contato',esc(f.email_contato)]:null;
  const dados=renderDadosFicha([
    ['Situação',esc(SITUACAO[f.estado]??f.estado)],
    f.concluido_em?['Concluído em',esc(data(f.concluido_em))]:null,
    f.estado==='INDEFERIDO'?['Motivo do indeferimento',esc(f.motivo_indeferimento??'Não registrado.'),{largo:true,classe:'trt-justificativa'}]:null,
    ['Identificação',esc(f.identificacao)],
    ['E-mail',esc(f.email??'Não informado')],
    contato,
    ['Ingresso',esc(f.ingresso_ano??'Não informado')],
    ['Recebido em',esc(data(f.recebido_em))],
    ['Justificativa (acesso restrito)',esc(f.justificativa??'Não informada.'),{largo:true,classe:'trt-justificativa'}],
  ]);
  const atendimento=editar&&pendente?renderAtendimento(s,f,{prefixo:'trt',dicaDeferir:'O trancamento foi efetivado conforme o procedimento da equipe.',emailDeferir:'O aluno recebe o e-mail de que o pedido foi atendido, com cópia ao contato informado quando for outro endereço.'}):'';
  const abas=f.ensaio||!editar?'':renderAbasFicha([{id:'emails',rotulo:'E-mails',contagem:(f.avisos??[]).length,html:renderAvisoTrt(s,f)}],s.abaFicha,'trt-ficha');
  const reabrir=editar&&!pendente?'<p class="trt-section-hint">Reabra só para corrigir um engano. Ao concluir de novo, a nova data passa a valer; o histórico guarda as duas.</p>':'';
  const corpo=`${renderAvisosTrt(s)}${f.ensaio?'<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>':''}${faixaAtendimento(f)}${passo}${dados}${atendimento}${abas}${reabrir}`;
  const sub=`${nuspCopiavel(f.numero_usp)} <span class="ficha-selo ficha-selo-${esc(String(f.estado).toLowerCase())}">${esc(SITUACAO[f.estado]??f.estado)}</span>`;
  return renderFichaModal({id:'trt-ficha',kicker:'Pedido de trancamento total',titulo:f.nome?`Pedido de ${f.nome}`:'Pedido sem nome informado',subtitulo:sub,corpo,rodape:renderRodapeFicha(s,f,{atende:editar}),busy:s.busy});
}

export function renderGerenciadorTrt(s) {
  const opcao=(v,r)=>`<option value="${v}" ${s.filtro===v?'selected':''}>${r}</option>`;
  return `<div data-trt-queue-message>${s.ficha||s.abrindo?'':renderAvisosTrt(s)}</div><div data-trt-guia>${renderGuiaTrt(s)}</div><section class="panel trt-fila-compacta"><h2>Pedidos de trancamento total</h2><form id="trt-busca"><fieldset class="trt-queue-filters" ${s.busy?'disabled':''}><legend class="visually-hidden">Filtrar pedidos</legend><label class="field trt-queue-search" for="trt-termo"><span>Buscar pedido</span><input id="trt-termo" type="search" name="termo" maxlength="100" value="${esc(s.termo??'')}" placeholder="Nome ou número USP" aria-describedby="trt-busca-hint"></label><label class="field" for="trt-estado"><span>Situação</span><select id="trt-estado" data-trt-filter name="estado">${opcao('PENDENTE','Pendentes')}${opcao('CONCLUIDO','Concluídos')}${opcao('INDEFERIDO','Indeferidos')}</select></label><label class="field" for="trt-recebido-de"><span>Recebido de</span><input id="trt-recebido-de" type="date" name="recebido_de" value="${esc(s.recebido_de??'')}"></label><label class="field" for="trt-recebido-ate"><span>Recebido até</span><input id="trt-recebido-ate" type="date" name="recebido_ate" value="${esc(s.recebido_ate??'')}"></label><div class="trt-actions"><button class="btn btn-secondary" type="submit">Atualizar fila</button>${btn('Limpar filtros','limpar')}</div></fieldset></form><details class="trt-busca-ajuda"><summary>Como a fila é ordenada</summary><p id="trt-busca-hint" class="trt-section-hint">A busca atualiza enquanto você digita. Pendentes aparecem do mais antigo para o mais novo; concluídos e indeferidos, da decisão mais recente. O período considera os dias completos no horário de Brasília.</p></details><div data-trt-resultados aria-busy="${Boolean(s.buscando)}">${renderFilaTrt(s)}</div></section><div data-trt-ficha>${renderFichaTrt(s)}</div><section class="panel trt-relatorios-compacto" aria-labelledby="trt-relatorio-titulo"><div class="trt-linha-titulo"><h2 id="trt-relatorio-titulo">Relatórios</h2>${btn(s.relatorio?'Atualizar relatórios':'Gerar relatórios','relatorio',s.busy||s.gerandoRelatorio?'disabled':'')}</div><div data-trt-relatorio aria-busy="${Boolean(s.gerandoRelatorio)}">${renderRelatorioTrt(s)}</div></section>`;
}

const PASSOS=['Clique no pedido e confira identificação, dados e justificativa.','Efetive o trancamento conforme o procedimento da equipe.','Em "Atendimento", escolha Deferir ou Indeferir (com o motivo).','Deixe marcado "Avisar o aluno por e-mail" se ele deve receber o e-mail, e clique em Salvar.'];
export const renderGuiaTrt=s=>renderGuiaCompacta(s,{prefixo:'trt',servico:'trancamento total',passos:PASSOS,filtrada:Boolean(s.termo||s.recebido_de||s.recebido_ate)});
