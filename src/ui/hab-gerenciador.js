// Gerenciador da Abertura de Habilitações (B2): fila em cartões, ficha em
// janela sobreposta, fechamento como no gerenciador do legado (Deferir ou
// Indeferir, "Avisar o aluno por e-mail" e um Salvar; revisão de UX de
// 16/12/2026), notas internas e relatórios. Os botões usam data-trt para
// reaproveitar o controle do trancamento total.
import {esc} from './escape.js';
import {nuspCopiavel} from './copiar.js';
import {haQuanto} from './notificacoes.js';
import {renderAvisosTrt} from './trt-gerenciador.js';
import {renderFichaModal,renderDadosFicha,renderAbasFicha} from './ficha-modal.js';
const data = v => v ? new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}) : '';
const btn = (rotulo,acao,extra='') => `<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`; // S-03: rótulo escapado
export const ROTA_HAB='#/servidor/gerenciador-habilitacoes';
export const rotaHab=estado=>ROTA_HAB+'?estado='+(['CONCLUIDO','INDEFERIDO'].includes(estado)?estado:'PENDENTE');
export const PROGRAMAS_HAB=[['BACHARELADO','Bacharelado em Psicologia'],['LICENCIATURA','Licenciatura em Psicologia']];
const SITUACAO={PENDENTE:'Pendente',CONCLUIDO:'Concluído',INDEFERIDO:'Indeferido'};
const historico=p=>p.origem==='HISTORICO_2021_2022'?' <span class="hab-selo">Só consulta</span>':'';

// Fila em cartões (como no gerenciador do legado): o cartão inteiro abre o
// pedido. O nº USP para copiar fica dentro da ficha.
export function renderFilaHab(s) {
  if(s.buscando)return '<p role="status">Atualizando a fila…</p>';
  if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
  const c=s.context,concluidos=s.filtro!=='PENDENTE';
  const cartoes=(c.pedidos??[]).map(p=>{
    const quando=concluidos&&p.concluido_em?`${s.filtro==='INDEFERIDO'?'indeferido':'concluído'} em ${data(p.concluido_em)}`:`pedido em ${data(p.recebido_em)}`;
    const selo=p.identificacao!=='CONFIRMADA'&&p.estado==='PENDENTE'?'<span class="ficha-selo ficha-selo-atencao">Identificação pendente</span>':`<span class="ficha-selo ficha-selo-${esc(String(p.estado).toLowerCase())}">${esc(SITUACAO[p.estado]??p.estado)}</span>`;
    return `<li><button type="button" class="hab-cartao" data-trt="abrir" data-id="${esc(p.id)}" ${s.busy?'disabled':''}><span class="visually-hidden">Abrir pedido de </span><span class="hab-cartao-texto"><strong class="hab-cartao-nome">${esc(p.nome??'Nome não informado')}</strong>${p.origem==='HISTORICO_2021_2022'?' <span class="hab-selo">Só consulta</span>':''}<span class="hab-cartao-linha">Nº USP ${esc(p.numero_usp??'não informado')} · ${esc(p.programas||'Programa não informado')} · ${esc(quando)}</span>${p.email?`<span class="hab-cartao-email">${esc(p.email)}</span>`:''}</span>${selo}</button></li>`;}).join('');
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate||s.programa);
  const paginas=c.total>50?`<div class="trt-actions">${btn('Anterior','anterior',s.pagina&&!s.busy?'':'disabled')}${btn('Próxima','proxima',((s.pagina+1)*50<c.total)&&!s.busy?'':'disabled')}</div>`:'';
  return `<p role="status">${esc(c.total)} pedido(s)${c.total>50?`; página ${(s.pagina??0)+1}`:''}.</p>${cartoes?`<ul class="hab-cartoes" aria-label="Pedidos de abertura de habilitação">${cartoes}</ul>`:`<p>${filtrada?'Nenhum pedido corresponde aos filtros.':'Nenhum pedido nesta situação.'}</p>`}${paginas}`;
}

const ROTULO_AVISO={AVISO_CONCLUSAO:'Aviso de atendimento',AVISO:'Mensagem da equipe',AVISO_REJEICAO:'Aviso de indeferimento'};
const ESTADO_ENVIO={PENDENTE:'Na fila de envio',EM_EXECUCAO:'Sendo enviado',CONCLUIDA:'Enviado',FALHOU:'Não enviado',ENVIO_INCERTO:'Envio não confirmado',FALHA_REPROCESSAVEL:'Nova tentativa programada',FALHA_DEFINITIVA:'Não enviado',CANCELADA:'Envio cancelado'};

// Aviso ao aluno (HAB.ALUNO.AVISAR): ação separada do concluir; não muda a
// data de conclusão (HAB-R05, HAB-R06).
export function renderAvisoHab(s,f) {
  const lista=(f.avisos??[]).map(a=>`<li><strong>${esc(ROTULO_AVISO[a.finalidade]??a.finalidade)}</strong> <time datetime="${esc(a.criado_em)}">${esc(data(a.criado_em))}</time> <span>${esc(ESTADO_ENVIO[a.estado]??'Situação do envio não registrada')}</span></li>`).join('');
  const travado=Boolean(s.busy);
  return `<section class="trt-aviso" aria-labelledby="hab-aviso-titulo"><h3 id="hab-aviso-titulo">E-mails ao aluno</h3><p class="trt-section-hint">O e-mail sai pela conta do Serviço de Graduação para o e-mail usado no pedido. Avisar não muda a data de conclusão.</p>${lista?`<ul class="trt-avisos">${lista}</ul>`:'<p>Nenhum aviso enviado por este pedido.</p>'}${f.estado==='CONCLUIDO'?`<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que a habilitação foi aberta','avisar',`data-modelo="ATENDIDO" ${travado?'disabled':''}`)}</div>`:''}<label class="field" for="hab-aviso-texto"><span>Mensagem livre ao aluno</span><textarea id="hab-aviso-texto" name="aviso_texto" maxlength="2000" rows="4" aria-describedby="hab-aviso-hint" ${travado?'disabled':''}>${esc(s.avisoTexto??'')}</textarea></label><p id="hab-aviso-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O e-mail começa com "Olá" e o primeiro nome do aluno e termina com a assinatura da equipe.</p><div class="trt-actions">${btn(s.reenvio==='LIVRE'?'Confirmar nova mensagem':'Enviar mensagem','avisar',`data-modelo="LIVRE" ${travado?'disabled':''}`)}</div></section>`;
}

// Notas internas (no legado, a coluna J): só acrescentadas, com autor e data.
export function renderNotasHab(s,f) {
  const notas=(f.notas??[]).map(n=>`<li><p>${esc(n.texto)}</p><small>${esc(n.autor??'Autor não registrado')} · <time datetime="${esc(n.registrada_em)}">${esc(data(n.registrada_em))}</time></small></li>`).join('');
  const pode=s.context?.editar!==0&&!f.somente_leitura;
  return `<section class="trt-aviso" aria-labelledby="hab-notas-titulo"><h3 id="hab-notas-titulo">Notas da equipe</h3><p class="trt-section-hint">Só a equipe vê. Uma nota não muda a situação do pedido e não pode ser apagada.</p>${notas?`<ul class="hab-notas">${notas}</ul>`:'<p>Nenhuma nota registrada.</p>'}${pode?`<label class="field" for="hab-nota-texto"><span>Nova nota</span><textarea id="hab-nota-texto" name="nota_texto" maxlength="2000" rows="3" ${s.busy?'disabled':''}>${esc(s.notaTexto??'')}</textarea></label><div class="trt-actions">${btn('Acrescentar nota','nota',s.busy?'disabled':'')}</div>`:''}</section>`;
}

const tabela=(titulo,cab,linhas)=>`<div class="table-scroll"><table><caption>${titulo}</caption><thead><tr><th>${cab}</th><th>Pedidos</th></tr></thead><tbody>${(linhas??[]).map(l=>`<tr><td>${esc(l.chave)}</td><td>${esc(l.total)}</td></tr>`).join('')||'<tr><td colspan="2">Sem pedidos.</td></tr>'}</tbody></table></div>`;
const mes=m=>/^\d{4}-\d{2}$/.test(m??'')?`${m.slice(5)}/${m.slice(0,4)}`:m;

// Relatórios: um pedido com os dois programas conta nos dois, por isso a
// soma por programa pode passar do total.
export function renderRelatorioHab(s) {
  if(s.gerandoRelatorio)return '<p role="status">Gerando os relatórios…</p>';
  const r=s.relatorio;if(!r)return '<p>Os relatórios contam os pedidos por situação, programa, origem, ano de ingresso, ano e mês de recebimento.</p>';
  const o=r.origens??{};
  return `${r.ensaio?'<p class="notice notice-info">Durante o ensaio, os pedidos de ensaio entram nas contagens.</p>':''}<dl class="trt-relatorio-totais"><div><dt>Total</dt><dd>${esc(r.total)}</dd></div><div><dt>Pendentes</dt><dd>${esc(r.pendentes)}</dd></div><div><dt>Concluídos</dt><dd>${esc(r.concluidos)}</dd></div><div><dt>Indeferidos</dt><dd>${esc(r.indeferidos??0)}</dd></div></dl>${tabela('Pedidos por programa','Programa',r.por_programa)}<p class="trt-section-hint">Um pedido com Bacharelado e Licenciatura conta nos dois programas: a soma pode passar do total.${r.sem_programa?` ${esc(r.sem_programa)} pedido(s) do histórico sem programa identificado.`:''}</p>${tabela('Pedidos por origem','Origem',[{chave:'Portal',total:o.portal??0},{chave:'Planilha do formulário anterior',total:o.planilha_atual??0},{chave:'Planilha 2021–2022',total:o.planilha_2021_2022??0}])}${tabela('Pedidos por ano de ingresso','Ingresso',r.por_ingresso)}${tabela('Pedidos por ano de recebimento','Ano',r.por_ano)}${tabela('Pedidos por mês de recebimento','Mês',(r.por_mes??[]).map(l=>({...l,chave:mes(l.chave)})))}`;
}

export function proximoPassoHab(f,{editar=true}={}){
  if(!f)return null;
  const avisos=f.avisos??[],ultimo=avisos.at(-1),falhou=['FALHOU','ENVIO_INCERTO','FALHA_DEFINITIVA'].includes(ultimo?.estado);
  if(f.somente_leitura)return {nivel:'info',texto:'Pedido do histórico 2021–2022, trazido da planilha só para consulta. Não dá para alterar, anotar nem avisar.'};
  if(!editar)return {nivel:'info',texto:'Seu acesso permite consultar este pedido. O atendimento é feito por quem tem permissão de edição.'};
  if(f.estado==='PENDENTE'&&f.identificacao!=='CONFIRMADA')return {nivel:'atencao',texto:'A identificação deste pedido ainda não foi confirmada. Enquanto isso, não dá para concluir nem indeferir. A conferência fica no quadro “Pedidos aguardando identificação”, no fim desta página, para quem tem permissão de edição em Pessoas.'};
  if(f.estado==='PENDENTE')return {nivel:'acao',texto:'Abra o programa no Júpiter. Depois escolha Deferir ou Indeferir em "Atendimento", decida se o aluno recebe e-mail e clique em Salvar.'};
  if(falhou)return {nivel:'atencao',texto:'O último e-mail ao aluno não foi entregue. Confira o endereço e envie de novo pela aba "E-mails".'};
  if(f.estado==='CONCLUIDO'&&!f.ensaio&&f.origem_planilha==null&&!avisos.some(a=>a.finalidade==='AVISO_CONCLUSAO'))return {nivel:'feito',texto:'Pedido deferido sem aviso por e-mail. Se quiser avisar o aluno agora, use o botão abaixo.',botaoAviso:true};
  if(f.estado==='INDEFERIDO')return {nivel:'feito',texto:f.ensaio?'Pedido de ensaio indeferido. Nenhum e-mail é enviado no ensaio.':'Pedido indeferido. Reabra só se a decisão mudar.'};
  return {nivel:'feito',texto:f.ensaio?'Ensaio concluído. Pedidos de ensaio não enviam e-mail.':'Conclusão registrada. Reabra só para corrigir um engano: a nova conclusão passa a valer como data de conclusão.'};
}
const TITULO_PASSO={acao:'Próximo passo',atencao:'Atenção',feito:'Situação',info:'Situação'};

// Bloco "Atendimento" (pedido pendente): Deferir ou Indeferir, excludentes;
// Indeferir abre o motivo; "Avisar o aluno por e-mail" vem marcado e pode ser
// desmarcado. O Salvar do rodapé grava tudo numa operação.
export function renderAtendimentoHab(s,f) {
  const travado=Boolean(s.busy)||f.identificacao!=='CONFIRMADA',d=s.decisao,avisa=s.avisarAluno!==false&&!f.ensaio;
  const opcao=(v,rotulo,dica)=>`<label class="hab-decisao"><input type="radio" name="decisao" value="${v}" ${d===v?'checked':''} ${travado?'disabled':''}><span><strong>${rotulo}</strong><small>${dica}</small></span></label>`;
  const motivo=d==='INDEFERIR'?`<label class="field" for="hab-motivo"><span>Motivo do indeferimento</span><textarea id="hab-motivo" name="indeferir_motivo" maxlength="2000" rows="3" aria-describedby="hab-motivo-hint" ${travado?'disabled':''}>${esc(s.motivoIndeferimento??'')}</textarea></label><p id="hab-motivo-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O aluno vê o motivo em Meus pedidos${avisa?' e no e-mail':''}.</p>`:'';
  const dicaAviso=f.ensaio?'No ensaio, nenhum e-mail é enviado.':!avisa?'Desmarcado: o aluno não recebe e-mail desta decisão.':d==='INDEFERIR'?'O aluno recebe o e-mail com o motivo.':d==='DEFERIR'?'O aluno recebe o e-mail de que a habilitação foi aberta.':'O aluno recebe o e-mail com a decisão.';
  return `<section class="hab-atendimento" aria-labelledby="hab-atendimento-titulo"><h3 id="hab-atendimento-titulo" class="hab-atendimento-titulo">Atendimento</h3><fieldset class="hab-decisoes" ${travado?'disabled':''}><legend class="visually-hidden">Decisão sobre o pedido</legend>${opcao('DEFERIR','Deferir','A habilitação foi aberta no Júpiter.')}${opcao('INDEFERIR','Indeferir','O pedido não pode ser atendido.')}</fieldset>${motivo}<label class="hab-avisar"><input type="checkbox" name="avisar_aluno" ${avisa?'checked':''} ${travado||f.ensaio?'disabled':''}><span><strong>Avisar o aluno por e-mail</strong><small>${dicaAviso}</small></span></label></section>`;
}

// Ficha em janela sobreposta (revisão de UX de 16/12/2026): dados em
// "rótulo: valor", o bloco Atendimento, Notas e E-mails em abas, e Fechar e
// Salvar no rodapé fixo.
export function renderFichaHab(s) {
  if(s.abrindo)return renderFichaModal({id:'hab-ficha',kicker:'Pedido de abertura de habilitação',titulo:'Carregando o pedido…',corpo:'<p role="status">Carregando o pedido…</p>',carregando:true});
  const f=s.ficha;if(!f)return '';
  const editar=s.context?.editar!==0,leitura=Boolean(f.somente_leitura);
  const p=proximoPassoHab(f,{editar});
  const passo=p?`<div class="trt-proximo trt-proximo-${p.nivel}" role="note" aria-label="${TITULO_PASSO[p.nivel]}"><strong>${TITULO_PASSO[p.nivel]}</strong><p>${esc(p.texto)}</p>${p.botaoAviso?`<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso de atendimento':'Avisar que a habilitação foi aberta','avisar',`data-modelo="ATENDIDO" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary')}</div>`:''}</div>`:'';
  const programas=(f.programas??[]).map(x=>x.nome).join(', ')||'Não informado';
  const trancamento=f.realizou_trancamento===1?'Sim':f.realizou_trancamento===0?'Não':'Não informado';
  const pendente=f.estado==='PENDENTE',atende=editar&&!leitura;
  const dados=renderDadosFicha([
    ['Programa(s) pedido(s)',esc(programas)],
    ['Situação',esc(SITUACAO[f.estado]??f.estado)],
    f.concluido_em?['Concluído em',esc(data(f.concluido_em))]:null,
    f.estado==='INDEFERIDO'?['Motivo do indeferimento',esc(f.motivo_indeferimento??'Não registrado.'),{largo:true,classe:'trt-justificativa'}]:null,
    ['Identificação',esc(f.identificacao)],
    ['E-mail',esc(f.email??'Não informado')],
    ['Ingresso',esc(f.ingresso_ano??'Não informado')],
    ['Já trancou a matrícula',esc(trancamento)],
    ['Recebido em',esc(data(f.recebido_em))],
    ['Observações do aluno (acesso restrito)',esc(f.observacoes??'Não informadas.'),{largo:true,classe:'trt-justificativa'}],
  ]);
  // A trilha de conclusões e reaberturas continua gravada (sol_eventos) e vai
  // para a auditoria; a ficha não mostra mais a aba Histórico (pedido de
  // 16/12/2026: a busca pelo nº USP já mostra os pedidos da pessoa).
  const atendimento=atende&&pendente?renderAtendimentoHab(s,f):'';
  const abas=renderAbasFicha([
    {id:'notas',rotulo:'Notas',contagem:(f.notas??[]).length,html:renderNotasHab(s,f)},
    f.ensaio||!atende?null:{id:'emails',rotulo:'E-mails',contagem:(f.avisos??[]).length,html:renderAvisoHab(s,f)},
  ],s.abaFicha,'hab-ficha');
  const reabrir=editar&&!leitura&&f.estado==='CONCLUIDO'?'<p class="trt-section-hint">Reabra só para corrigir um engano. Ao concluir de novo, a nova data passa a valer; o histórico guarda as duas.</p>':'';
  const corpo=`${renderAvisosTrt(s)}${f.ensaio?'<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>':''}${passo}${dados}${atendimento}${abas}${reabrir}`;
  const salvar=atende&&pendente?btn('Salvar','salvar',s.busy||f.identificacao!=='CONFIRMADA'||!s.decisao?'disabled':'').replace('btn-secondary','btn-primary'):'';
  const reabrirBtn=atende&&!pendente?btn(s.confirmarReabrir?'Confirmar reabertura':'Reabrir pedido','mudar',s.busy?'disabled':''):'';
  const rodape=`<div class="trt-actions">${btn('Fechar','voltar')}${reabrirBtn}${salvar}</div>`;
  const sub=`${nuspCopiavel(f.numero_usp)} <span class="ficha-selo ficha-selo-${esc(String(f.estado).toLowerCase())}">${esc(SITUACAO[f.estado]??f.estado)}</span>${historico(f)}`;
  return renderFichaModal({id:'hab-ficha',kicker:'Pedido de abertura de habilitação',titulo:f.nome?`Pedido de ${f.nome}`:'Pedido sem nome informado',subtitulo:sub,corpo,rodape,busy:s.busy});
}

const PASSOS=['Clique no pedido e confira identificação, programa e observações.','Abra o programa do aluno no Júpiter.','Em "Atendimento", escolha Deferir ou Indeferir (com o motivo).','Deixe marcado "Avisar o aluno por e-mail" se ele deve receber o e-mail, e clique em Salvar.'];
export function renderGuiaHab(s) {
  const c=s.context;if(!c||s.filtro!=='PENDENTE'||s.buscando||s.erroBusca)return '';
  const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate||s.programa),primeiro=(c.pedidos??[])[0];
  if(!c.total&&!filtrada)return '<section class="trt-guia trt-guia-em-dia" aria-label="Situação da fila"><strong>Tudo em dia</strong><span>Nenhum pedido de abertura de habilitação aguarda atendimento.</span></section>';
  if(!c.total||filtrada||s.pagina)return '';
  const quem=c.total===1?'1 pedido aguarda atendimento':`${c.total} pedidos aguardam atendimento`;
  const desde=primeiro?.recebido_em?`${c.total===1?'Ele chegou':'O mais antigo chegou'} ${haQuanto(primeiro.recebido_em)}.`:'';
  // Uma linha: contagem, idade do mais antigo e o atalho. Os passos ficam
  // recolhidos em "Como atender" (revisão de UX de 16/12/2026).
  return `<section class="trt-guia trt-guia-compacta" aria-labelledby="hab-guia-titulo"><div class="trt-guia-cabeca"><h2 id="hab-guia-titulo">${esc(quem)}</h2><p>${esc(desde)}</p>${primeiro&&c.editar!==0?btn(c.total===1?'Abrir o pedido':'Abrir o mais antigo','abrir',`data-id="${esc(primeiro.id)}" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):''}</div><details class="trt-guia-como"><summary>Como atender</summary><ol class="trt-guia-passos">${PASSOS.map(p=>`<li>${esc(p)}</li>`).join('')}</ol></details>${c.editar===0?'<p class="trt-section-hint">Seu acesso permite consultar a fila. O atendimento é feito por quem tem permissão de edição.</p>':''}</section>`;
}

export function renderGerenciadorHab(s) {
  const opcao=(v,r,atual)=>`<option value="${v}" ${atual===v?'selected':''}>${r}</option>`;
  return `<div data-trt-queue-message>${s.ficha||s.abrindo?'':renderAvisosTrt(s)}</div><div data-trt-guia>${renderGuiaHab(s)}</div><section class="panel trt-fila-compacta"><h2>Pedidos de abertura de habilitação</h2><form id="trt-busca"><fieldset class="trt-queue-filters" ${s.busy?'disabled':''}><legend class="visually-hidden">Filtrar pedidos</legend><label class="field trt-queue-search" for="trt-termo"><span>Buscar pedido</span><input id="trt-termo" type="search" name="termo" maxlength="100" value="${esc(s.termo??'')}" placeholder="Nome, número USP ou e-mail" aria-describedby="trt-busca-hint"></label><label class="field" for="trt-estado"><span>Situação</span><select id="trt-estado" data-trt-filter name="estado">${opcao('PENDENTE','Pendentes',s.filtro)}${opcao('CONCLUIDO','Concluídos',s.filtro)}${opcao('INDEFERIDO','Indeferidos',s.filtro)}</select></label><label class="field" for="hab-programa"><span>Programa</span><select id="hab-programa" name="programa">${opcao('','Todos os programas',s.programa??'')}${PROGRAMAS_HAB.map(([v,r])=>opcao(v,r,s.programa)).join('')}</select></label><label class="field" for="trt-recebido-de"><span>Recebido de</span><input id="trt-recebido-de" type="date" name="recebido_de" value="${esc(s.recebido_de??'')}"></label><label class="field" for="trt-recebido-ate"><span>Recebido até</span><input id="trt-recebido-ate" type="date" name="recebido_ate" value="${esc(s.recebido_ate??'')}"></label><div class="trt-actions"><button class="btn btn-secondary" type="submit">Atualizar fila</button>${btn('Limpar filtros','limpar')}</div></fieldset></form><details class="trt-busca-ajuda"><summary>Como a fila é ordenada</summary><p id="trt-busca-hint" class="trt-section-hint">A busca atualiza enquanto você digita. Pendentes aparecem do mais antigo para o mais novo; concluídos, do mais recente. Os pedidos do histórico 2021–2022 aparecem em Concluídos, só para consulta.</p></details><div data-trt-resultados aria-busy="${Boolean(s.buscando)}">${renderFilaHab(s)}</div></section><div data-trt-ficha>${renderFichaHab(s)}</div><section class="panel trt-relatorios-compacto" aria-labelledby="trt-relatorio-titulo"><div class="trt-linha-titulo"><h2 id="trt-relatorio-titulo">Relatórios</h2>${btn(s.relatorio?'Atualizar relatórios':'Gerar relatórios','relatorio',s.busy||s.gerandoRelatorio?'disabled':'')}</div><div data-trt-relatorio aria-busy="${Boolean(s.gerandoRelatorio)}">${renderRelatorioHab(s)}</div></section>`;
}
