// Gerenciadores com decisão por disciplina (Exclusão de disciplinas e
// Trancamento parcial) no padrão compacto aprovado no piloto da Abertura de
// Habilitações (revisão de UX de 16/12/2026): fila em cartões, ficha em
// janela sobreposta, um bloco "Atendimento" com a decisão de cada
// disciplina, "Avisar o aluno por e-mail" e um Salvar; Notas e E-mails em
// abas. As regras não mudam: cada disciplina é decidida (com motivo quando
// indeferida), a última decisão conclui o pedido e reabrir uma disciplina
// corrige engano. O aviso com o resultado vai no mesmo Salvar quando todas
// as disciplinas ficam decididas, ou depois, pela aba E-mails.
import {podeAtenderPedido} from '../modules/filas-estado.js';
import {faixaAtendimento} from './encaminhar.js';
import {esc} from './escape.js';
import {nuspCopiavel,codigoCopiavel} from './copiar.js';
import {renderFichaModal,renderDadosFicha,renderAbasFicha} from './ficha-modal.js';
import {SITUACAO,seloDoPedido,quandoDoPedido,renderCartoesPedidos,renderPaginasFila,renderPassoFicha,renderGuiaCompacta} from './gerenciador-compacto.js';
import {renderAvisosTrt} from './trt-gerenciador.js';
import {renderNotasHab} from './hab-gerenciador.js';

const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const btn=(rotulo,acao,extra='')=>`<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`;
const ROTULO_AVISO={AVISO_CONCLUSAO:'Aviso com o resultado',AVISO:'Mensagem da equipe'};
const ESTADO_ENVIO={PENDENTE:'Na fila de envio',EM_EXECUCAO:'Sendo enviado',CONCLUIDA:'Enviado',FALHOU:'Não enviado',ENVIO_INCERTO:'Envio não confirmado',FALHA_REPROCESSAVEL:'Nova tentativa programada',FALHA_DEFINITIVA:'Não enviado',CANCELADA:'Envio cancelado'};

// cfg: prefixo ('exc'|'trp'), servico, kicker, tituloFila, placeholder,
// sim (EXCLUIDA|TRANCADA), rotuloSim, dicaSim, feitas ('excluída(s)'),
// DECISAO, linhaItem(x) (HTML), dados(f) (linhas de renderDadosFicha),
// textoPendente(faltam), passos, relatorio(s).
export function criarGerenciadorPorDisciplina(cfg){
  const {prefixo:px,DECISAO}=cfg;
  const pendentesDe=f=>(f.disciplinas??[]).filter(x=>x.situacao==='PENDENTE');

  function renderFila(s){
    if(s.buscando)return '<p role="status">Atualizando a fila…</p>';
    if(s.erroBusca)return `<p class="notice notice-warning" role="alert">${esc(s.erroBusca)}</p>`;
    const c=s.context,concluidos=s.filtro!=='PENDENTE';
    const situacao=p=>concluidos?`${p.itens-p.indeferidas} ${cfg.feitas}${p.indeferidas?`, ${p.indeferidas} indeferida(s)`:''}`:`${p.pendentes} de ${p.itens} a decidir`;
    const cartoes=renderCartoesPedidos((c.pedidos??[]).map(p=>({id:p.id,nome:p.nome,linha:`Nº USP ${p.numero_usp??'não informado'} · ${p.disciplinas||'disciplinas não informadas'} · ${situacao(p)} · ${quandoDoPedido(p,s.filtro)}`,email:p.email,psi:p.selo_psi,selo:seloDoPedido(p)})),{aria:cfg.tituloFila,busy:s.busy});
    const filtrada=Boolean(s.termo||s.recebido_de||s.recebido_ate);
    return `<p role="status">${esc(c.total)} pedido(s)${c.total>50?`; página ${(s.pagina??0)+1}`:''}.</p>${cartoes||`<p>${filtrada?'Nenhum pedido corresponde aos filtros.':'Nenhum pedido nesta situação.'}</p>`}${renderPaginasFila(s,c)}`;
  }

  // Aba "E-mails": avisos já enviados, o aviso com o resultado (pedido
  // concluído) e a mensagem livre.
  function renderAviso(s,f){
    const lista=(f.avisos??[]).map(a=>`<li><strong>${esc(ROTULO_AVISO[a.finalidade]??a.finalidade)}</strong> <time datetime="${esc(a.criado_em)}">${esc(data(a.criado_em))}</time> <span>${esc(ESTADO_ENVIO[a.estado]??'Situação do envio não registrada')}</span></li>`).join('');
    const travado=Boolean(s.busy);
    return `<section class="trt-aviso" aria-labelledby="${px}-aviso-titulo"><h3 id="${px}-aviso-titulo">E-mails ao aluno</h3><p class="trt-section-hint">O e-mail sai pela conta do Serviço de Graduação para o e-mail usado no pedido, com o resultado de cada disciplina e o motivo das indeferidas.</p>${lista?`<ul class="trt-avisos">${lista}</ul>`:'<p>Nenhum aviso enviado por este pedido.</p>'}${f.estado==='CONCLUIDO'?`<div class="trt-actions">${btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso com o resultado':'Avisar o resultado ao aluno','avisar',`data-modelo="ATENDIDO" ${travado?'disabled':''}`)}</div>`:''}<label class="field" for="${px}-aviso-texto"><span>Mensagem livre ao aluno</span><textarea id="${px}-aviso-texto" name="aviso_texto" maxlength="2000" rows="4" aria-describedby="${px}-aviso-hint" ${travado?'disabled':''}>${esc(s.avisoTexto??'')}</textarea></label><p id="${px}-aviso-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O e-mail começa com "Olá" e o primeiro nome do aluno e termina com a assinatura da equipe.</p><div class="trt-actions">${btn(s.reenvio==='LIVRE'?'Confirmar nova mensagem':'Enviar mensagem','avisar',`data-modelo="LIVRE" ${travado?'disabled':''}`)}</div></section>`;
  }

  function proximoPasso(f,{editar=true}={}){
    if(!f)return null;
    const avisos=f.avisos??[],ultimo=avisos.at(-1),falhou=['FALHOU','ENVIO_INCERTO','FALHA_DEFINITIVA'].includes(ultimo?.estado);
    const faltam=pendentesDe(f).length;
    if(!editar)return {nivel:'info',texto:'Seu acesso permite consultar este pedido. O atendimento é feito por quem tem permissão de edição.'};
    if(f.estado==='PENDENTE'&&f.identificacao!=='CONFIRMADA')return {nivel:'atencao',texto:'A identificação deste pedido ainda não foi confirmada. Enquanto isso, não dá para decidir as disciplinas. A conferência fica no quadro “Pedidos aguardando identificação”, no fim desta página, para quem tem permissão de edição em Pessoas.'};
    if(f.estado==='PENDENTE')return {nivel:'acao',texto:`${faltam===1?'Falta decidir 1 disciplina':`Faltam decidir ${faltam} disciplinas`}. ${cfg.textoPendente}`};
    if(falhou)return {nivel:'atencao',texto:'O último e-mail ao aluno não foi entregue. Confira o endereço e envie de novo pela aba "E-mails".'};
    if(!f.ensaio&&!f.origem_planilha&&!avisos.some(a=>a.finalidade==='AVISO_CONCLUSAO'))return {nivel:'feito',texto:'Pedido concluído sem aviso por e-mail. Se quiser avisar o aluno do resultado agora, use o botão abaixo.',botaoAviso:true};
    return {nivel:'feito',texto:f.ensaio?'Ensaio concluído. Pedidos de ensaio não enviam e-mail.':'Pedido concluído. Reabra uma disciplina só para corrigir um engano.'};
  }

  // Uma disciplina: decidida (resultado e, para quem atende, "Reabrir para
  // corrigir") ou pendente (Excluir/Trancar ou Indeferir, com o motivo).
  function renderItem(s,f,x,{atende,travado}){
    const cab=`<div class="ger-item-cabeca"><strong>${codigoCopiavel(x.codigo)} — ${esc(x.nome??'Nome não informado')}</strong><span class="ger-item-linha">${cfg.linhaItem(x)}</span></div>`;
    if(x.situacao!=='PENDENTE'){
      const selo=`<span class="ficha-selo ficha-selo-${x.situacao==='INDEFERIDA'?'indeferido':'concluido'}">${esc(DECISAO[x.situacao]??x.situacao)}</span>`;
      const quem=x.decidida_em?`<small class="ger-item-quando">${esc(data(x.decidida_em))}${x.decidida_por?' · '+esc(x.decidida_por):''}</small>`:'';
      const reabrir=atende?btn(s.confirmarReabrir===x.ordem?'Confirmar reabertura':'Reabrir para corrigir','reabrir',`data-ordem="${x.ordem}" ${s.busy?'disabled':''}`):'';
      return `<li class="ger-item ger-item-decidido">${cab}<div class="ger-item-resultado">${selo}${quem}${reabrir}</div>${x.motivo?`<p class="ger-item-motivo trt-justificativa">Motivo: ${esc(x.motivo)}</p>`:''}</li>`;
    }
    if(!atende)return `<li class="ger-item">${cab}<div class="ger-item-resultado"><span class="ficha-selo ficha-selo-pendente">${esc(DECISAO.PENDENTE)}</span></div></li>`;
    const escolha=s.decisoes?.[x.ordem];
    const opcao=(v,rotulo)=>`<label class="ger-decisao"><input type="radio" name="decisao_${x.ordem}" data-ordem="${x.ordem}" value="${v}" ${escolha===v?'checked':''} ${travado?'disabled':''}><span><strong>${esc(rotulo)}</strong></span></label>`;
    const motivo=escolha==='INDEFERIDA'?`<label class="field" for="${px}-motivo-${x.ordem}"><span>Motivo do indeferimento de ${esc(x.codigo)}</span><textarea id="${px}-motivo-${x.ordem}" name="motivo" data-ordem="${x.ordem}" maxlength="2000" rows="2" aria-describedby="${px}-motivo-hint-${x.ordem}" ${travado?'disabled':''}>${esc(s.motivos?.[x.ordem]??'')}</textarea></label><p id="${px}-motivo-hint-${x.ordem}" class="trt-section-hint">De 10 a 2.000 caracteres. O aluno vê o motivo em Meus pedidos e no e-mail com o resultado.</p>`:'';
    const desmarcar=escolha?btn('Desmarcar','desmarcar',`data-ordem="${x.ordem}" ${travado?'disabled':''}`):'';
    return `<li class="ger-item">${cab}<fieldset class="ger-decisoes ger-decisoes-item" ${travado?'disabled':''}><legend class="visually-hidden">Decisão sobre ${esc(x.codigo)}</legend>${opcao(cfg.sim,cfg.rotuloSim)}${opcao('INDEFERIDA','Indeferir')}${desmarcar}</fieldset>${motivo}</li>`;
  }

  function renderAtendimento(s,f,{atende}){
    const travado=Boolean(s.busy)||f.identificacao!=='CONFIRMADA';
    const pend=pendentesDe(f),todas=pend.length>0&&pend.every(x=>s.decisoes?.[x.ordem]);
    const itens=(f.disciplinas??[]).map(x=>renderItem(s,f,x,{atende,travado})).join('');
    let aviso='';
    if(atende&&pend.length){
      const avisa=todas&&s.avisarAluno!==false&&!f.ensaio;
      const dica=f.ensaio?'No ensaio, nenhum e-mail é enviado.':!todas?'Marque a decisão de todas as disciplinas para avisar o aluno neste Salvar. Se salvar só parte, o aviso fica para depois.':!avisa?'Desmarcado: o aluno não recebe e-mail com o resultado. Dá para avisar depois pela aba E-mails.':'O aluno recebe o e-mail com o resultado de cada disciplina e o motivo das indeferidas.';
      aviso=`<label class="ger-avisar"><input type="checkbox" name="avisar_aluno" ${avisa?'checked':''} ${travado||f.ensaio||!todas?'disabled':''}><span><strong>Avisar o aluno por e-mail</strong><small>${esc(dica)}</small></span></label>`;
    }
    const titulo=atende&&pend.length?'Atendimento':'Disciplinas';
    return `<section class="ger-atendimento" aria-labelledby="${px}-atendimento-titulo"><h3 id="${px}-atendimento-titulo" class="ger-atendimento-titulo">${titulo}</h3><ol class="ger-itens">${itens}</ol>${aviso}</section>`;
  }

  function renderRodape(s,f,{atende}){
    const escolhidas=pendentesDe(f).filter(x=>s.decisoes?.[x.ordem]).length;
    const salvar=atende&&f.estado==='PENDENTE'?btn('Salvar','salvar',s.busy||f.identificacao!=='CONFIRMADA'||!escolhidas?'disabled':'').replace('btn-secondary','btn-primary'):'';
    return `<div class="trt-actions">${btn('Fechar','voltar')}${salvar}</div>`;
  }

  function renderFicha(s){
    if(s.abrindo)return renderFichaModal({id:`${px}-ficha`,kicker:cfg.kicker,titulo:'Carregando o pedido…',corpo:'<p role="status">Carregando o pedido…</p>',carregando:true});
    const f=s.ficha;if(!f)return '';
    const editar=s.context?.editar!==0&&podeAtenderPedido(f);
    const p=proximoPasso(f,{editar});
    const passo=renderPassoFicha(p,p?.botaoAviso?btn(s.reenvio==='ATENDIDO'?'Confirmar novo aviso com o resultado':'Avisar o resultado ao aluno','avisar',`data-modelo="ATENDIDO" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):'');
    const dados=renderDadosFicha([
      ['Situação',esc(SITUACAO[f.estado]??f.estado)],
      f.concluido_em?['Concluído em',esc(data(f.concluido_em))]:null,
      ['Identificação',esc(f.identificacao)],
      ['E-mail',esc(f.email??'Não informado')],
      ...cfg.dados(f),
      ['Recebido em',esc(data(f.recebido_em))],
    ]);
    const abas=renderAbasFicha([
      {id:'notas',rotulo:'Notas',contagem:(f.notas??[]).length,html:renderNotasHab(s,f)},
      f.ensaio||!editar?null:{id:'emails',rotulo:'E-mails',contagem:(f.avisos??[]).length,html:renderAviso(s,f)},
    ],s.abaFicha,`${px}-ficha`);
    const corpo=`${renderAvisosTrt(s)}${f.ensaio?'<p class="notice notice-info">Ensaio de apresentação. Este atendimento não efetiva um ato acadêmico.</p>':''}${faixaAtendimento(f)}${passo}${dados}${renderAtendimento(s,f,{atende:editar})}${abas}`;
    const sub=`${nuspCopiavel(f.numero_usp)} <span class="ficha-selo ficha-selo-${esc(String(f.estado).toLowerCase())}">${esc(SITUACAO[f.estado]??f.estado)}</span>`;
    return renderFichaModal({id:`${px}-ficha`,kicker:cfg.kicker,titulo:f.nome?`Pedido de ${f.nome}`:'Pedido sem nome informado',subtitulo:sub,corpo,rodape:renderRodape(s,f,{atende:editar}),busy:s.busy});
  }

  const renderGuia=s=>renderGuiaCompacta(s,{prefixo:px,servico:cfg.servico,passos:cfg.passos,filtrada:Boolean(s.termo||s.recebido_de||s.recebido_ate)});

  function renderGerenciador(s){
    const opcao=v=>`<option value="${v}" ${s.filtro===v?'selected':''}>${v==='PENDENTE'?'Pendentes':'Concluídos'}</option>`;
    return `<div data-trt-queue-message>${s.ficha||s.abrindo?'':renderAvisosTrt(s)}</div><div data-trt-guia>${renderGuia(s)}</div><section class="panel trt-fila-compacta"><h2>${esc(cfg.tituloFila)}</h2><form id="trt-busca"><fieldset class="trt-queue-filters" ${s.busy?'disabled':''}><legend class="visually-hidden">Filtrar pedidos</legend><label class="field trt-queue-search" for="trt-termo"><span>Buscar pedido</span><input id="trt-termo" type="search" name="termo" maxlength="100" value="${esc(s.termo??'')}" placeholder="${esc(cfg.placeholder)}" aria-describedby="trt-busca-hint"></label><label class="field" for="trt-estado"><span>Situação</span><select id="trt-estado" data-trt-filter name="estado">${opcao('PENDENTE')}${opcao('CONCLUIDO')}</select></label><label class="field" for="trt-recebido-de"><span>Recebido de</span><input id="trt-recebido-de" type="date" name="recebido_de" value="${esc(s.recebido_de??'')}"></label><label class="field" for="trt-recebido-ate"><span>Recebido até</span><input id="trt-recebido-ate" type="date" name="recebido_ate" value="${esc(s.recebido_ate??'')}"></label><div class="trt-actions"><button class="btn btn-secondary" type="submit">Atualizar fila</button>${btn('Limpar filtros','limpar')}</div></fieldset></form><details class="trt-busca-ajuda"><summary>Como a fila é ordenada</summary><p id="trt-busca-hint" class="trt-section-hint">A busca atualiza enquanto você digita e também procura pelo e-mail, pela referência e pelo código da disciplina. Pendentes aparecem do mais antigo para o mais novo; concluídos, da conclusão mais recente. O período considera os dias completos no horário de Brasília.</p></details><div data-trt-resultados aria-busy="${Boolean(s.buscando)}">${renderFila(s)}</div></section><div data-trt-ficha>${renderFicha(s)}</div><section class="panel trt-relatorios-compacto" aria-labelledby="trt-relatorio-titulo"><div class="trt-linha-titulo"><h2 id="trt-relatorio-titulo">Relatórios</h2>${btn(s.relatorio?'Atualizar relatórios':'Gerar relatórios','relatorio',s.busy||s.gerandoRelatorio?'disabled':'')}</div><div data-trt-relatorio aria-busy="${Boolean(s.gerandoRelatorio)}">${cfg.relatorio(s)}</div></section>`;
  }

  return {renderFila,renderAviso,proximoPasso,renderFicha,renderGuia,renderGerenciador};
}

// Decisões marcadas na ficha, prontas para a operação *.ITEM.DECIDIR em lote.
// Devolve {erro} quando falta motivo, ou {decisoes, todas, avisar}.
export function decisoesParaSalvar(s,f){
  const pend=(f.disciplinas??[]).filter(x=>x.situacao==='PENDENTE'),escolhidas=pend.filter(x=>s.decisoes?.[x.ordem]);
  if(!escolhidas.length)return {erro:'Marque a decisão de pelo menos uma disciplina antes de salvar.'};
  const semMotivo=escolhidas.find(x=>s.decisoes[x.ordem]==='INDEFERIDA'&&(s.motivos?.[x.ordem]??'').trim().length<10);
  if(semMotivo)return {erro:`Escreva o motivo do indeferimento de ${semMotivo.codigo}, com pelo menos 10 caracteres. O aluno recebe este texto.`};
  const todas=escolhidas.length===pend.length;
  return {todas,restam:pend.length-escolhidas.length,avisar:todas&&s.avisarAluno!==false&&!f.ensaio,
    decisoes:escolhidas.map(x=>({ordem:x.ordem,decisao:s.decisoes[x.ordem],...(s.decisoes[x.ordem]==='INDEFERIDA'?{motivo:s.motivos[x.ordem].trim()}:{})}))};
}

// Mensagem depois do Salvar.
export function mensagemDoSalvar({todas,restam,avisar,decisoes},ensaio){
  if(!todas)return `${decisoes.length===1?'1 disciplina registrada':`${decisoes.length} disciplinas registradas`}. ${restam===1?'Falta decidir 1 disciplina.':`Faltam decidir ${restam} disciplinas.`}`;
  return 'Pedido concluído.'+(ensaio?'':avisar?' O e-mail com o resultado está na fila de envio.':' O aluno não foi avisado por e-mail.');
}
