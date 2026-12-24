// Peças do gerenciador compacto (revisão de UX de 16/12/2026), aprovadas no
// piloto da Abertura de Habilitações e levadas aos demais gerenciadores:
// fila em cartões clicáveis inteiros, bloco "Atendimento" com Deferir ou
// Indeferir, "Avisar o aluno por e-mail" e um Salvar, e o guia numa linha.
// Só apresentação: operações, permissões e conferências ficam no Worker.
import {esc} from './escape.js';
import {seloPsi} from './selo-psi.js';
import {haQuanto} from './notificacoes.js';

const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const btn=(rotulo,acao,extra='')=>`<button type="button" class="btn btn-secondary" data-trt="${acao}" ${extra}>${esc(rotulo)}</button>`;
export const SITUACAO={PENDENTE:'Pendente',CONCLUIDO:'Concluído',INDEFERIDO:'Indeferido'};

// Selo da situação; pedido pendente sem identificação confirmada avisa isso.
export function seloDoPedido(p){
  if(p.identificacao!=='CONFIRMADA'&&p.estado==='PENDENTE')return '<span class="ficha-selo ficha-selo-atencao">Identificação pendente</span>';
  return `<span class="ficha-selo ficha-selo-${esc(String(p.estado).toLowerCase())}">${esc(SITUACAO[p.estado]??p.estado)}</span>`;
}

// Quando o pedido chegou ou foi decidido, conforme a situação filtrada.
export function quandoDoPedido(p,filtro){
  if(filtro!=='PENDENTE'&&p.concluido_em)return `${filtro==='INDEFERIDO'?'indeferido':'concluído'} em ${data(p.concluido_em)}`;
  return `pedido em ${data(p.recebido_em)}`;
}

// Fila em cartões: o cartão inteiro abre o pedido. `linha` é o texto da
// segunda linha (sem HTML); `extra`, HTML já escapado ao lado do nome;
// `psi`, o selo do Psicólogo que veio do servidor.
export function renderCartoesPedidos(itens,{aria,busy=false}){
  const cartoes=itens.map(i=>`<li><button type="button" class="ger-cartao" data-trt="abrir" data-id="${esc(i.id)}" ${busy?'disabled':''}><span class="visually-hidden">Abrir pedido de </span><span class="ger-cartao-texto"><strong class="ger-cartao-nome">${esc(i.nome??'Nome não informado')}</strong>${i.extra??''}<span class="ger-cartao-linha">${esc(i.linha)}</span>${i.email?`<span class="ger-cartao-email">${esc(i.email)}</span>`:''}</span>${seloPsi(i.psi)}${i.selo}</button></li>`).join('');
  return cartoes?`<ul class="ger-cartoes" aria-label="${esc(aria)}">${cartoes}</ul>`:'';
}

export function renderPaginasFila(s,c){
  return c.total>50?`<div class="trt-actions">${btn('Anterior','anterior',s.pagina&&!s.busy?'':'disabled')}${btn('Próxima','proxima',((s.pagina+1)*50<c.total)&&!s.busy?'':'disabled')}</div>`:'';
}

// Bloco "Atendimento" (pedido pendente): Deferir ou Indeferir, excludentes;
// Indeferir abre o motivo; "Avisar o aluno por e-mail" vem marcado e pode ser
// desmarcado. O Salvar do rodapé grava tudo numa operação.
export function renderAtendimento(s,f,{prefixo,dicaDeferir,emailDeferir,dicaIndeferir='O pedido não pode ser atendido.'}){
  const travado=Boolean(s.busy)||f.identificacao!=='CONFIRMADA',d=s.decisao,avisa=s.avisarAluno!==false&&!f.ensaio;
  const opcao=(v,rotulo,dica)=>`<label class="ger-decisao"><input type="radio" name="decisao" value="${v}" ${d===v?'checked':''} ${travado?'disabled':''}><span><strong>${rotulo}</strong><small>${esc(dica)}</small></span></label>`;
  const motivo=d==='INDEFERIR'?`<label class="field" for="${prefixo}-motivo"><span>Motivo do indeferimento</span><textarea id="${prefixo}-motivo" name="indeferir_motivo" maxlength="2000" rows="3" aria-describedby="${prefixo}-motivo-hint" ${travado?'disabled':''}>${esc(s.motivoIndeferimento??'')}</textarea></label><p id="${prefixo}-motivo-hint" class="trt-section-hint">De 10 a 2.000 caracteres. O aluno vê o motivo em Meus pedidos${avisa?' e no e-mail':''}.</p>`:'';
  const dicaAviso=f.ensaio?'No ensaio, nenhum e-mail é enviado.':!avisa?'Desmarcado: o aluno não recebe e-mail desta decisão.':d==='INDEFERIR'?'O aluno recebe o e-mail com o motivo.':d==='DEFERIR'?emailDeferir:'O aluno recebe o e-mail com a decisão.';
  return `<section class="ger-atendimento" aria-labelledby="${prefixo}-atendimento-titulo"><h3 id="${prefixo}-atendimento-titulo" class="ger-atendimento-titulo">Atendimento</h3><fieldset class="ger-decisoes" ${travado?'disabled':''}><legend class="visually-hidden">Decisão sobre o pedido</legend>${opcao('DEFERIR','Deferir',dicaDeferir)}${opcao('INDEFERIR','Indeferir',dicaIndeferir)}</fieldset>${motivo}<label class="ger-avisar"><input type="checkbox" name="avisar_aluno" ${avisa?'checked':''} ${travado||f.ensaio?'disabled':''}><span><strong>Avisar o aluno por e-mail</strong><small>${esc(dicaAviso)}</small></span></label></section>`;
}

const TITULO_PASSO={acao:'Próximo passo',atencao:'Atenção',feito:'Situação',info:'Situação'};
// Faixa "Próximo passo" da ficha. `botao` é HTML já pronto (ou vazio).
export function renderPassoFicha(p,botao=''){
  if(!p)return '';
  return `<div class="trt-proximo trt-proximo-${p.nivel}" role="note" aria-label="${TITULO_PASSO[p.nivel]}"><strong>${TITULO_PASSO[p.nivel]}</strong><p>${esc(p.texto)}</p>${botao?`<div class="trt-actions">${botao}</div>`:''}</div>`;
}

// Rodapé da ficha: Fechar, e Salvar (pendente) ou Reabrir (decidido).
export function renderRodapeFicha(s,f,{atende}){
  const pendente=f.estado==='PENDENTE';
  const salvar=atende&&pendente?btn('Salvar','salvar',s.busy||f.identificacao!=='CONFIRMADA'||!s.decisao?'disabled':'').replace('btn-secondary','btn-primary'):'';
  const reabrir=atende&&!pendente?btn(s.confirmarReabrir?'Confirmar reabertura':'Reabrir pedido','mudar',s.busy?'disabled':''):'';
  return `<div class="trt-actions">${btn('Fechar','voltar')}${reabrir}${salvar}</div>`;
}

// Guia da fila numa linha: contagem, idade do mais antigo e o atalho; os
// passos ficam recolhidos em "Como atender".
export function renderGuiaCompacta(s,{prefixo,servico,passos,filtrada}){
  const c=s.context;if(!c||s.filtro!=='PENDENTE'||s.buscando||s.erroBusca)return '';
  const primeiro=(c.pedidos??[])[0];
  if(!c.total&&!filtrada)return `<section class="trt-guia trt-guia-em-dia" aria-label="Situação da fila"><strong>Tudo em dia</strong><span>Nenhum pedido de ${esc(servico)} aguarda atendimento.</span></section>`;
  if(!c.total||filtrada||s.pagina)return '';
  const quem=c.total===1?'1 pedido aguarda atendimento':`${c.total} pedidos aguardam atendimento`;
  const desde=primeiro?.recebido_em?`${c.total===1?'Ele chegou':'O mais antigo chegou'} ${haQuanto(primeiro.recebido_em)}.`:'';
  return `<section class="trt-guia trt-guia-compacta" aria-labelledby="${prefixo}-guia-titulo"><div class="trt-guia-cabeca"><h2 id="${prefixo}-guia-titulo">${esc(quem)}</h2><p>${esc(desde)}</p>${primeiro&&c.editar!==0?btn(c.total===1?'Abrir o pedido':'Abrir o mais antigo','abrir',`data-id="${esc(primeiro.id)}" ${s.busy?'disabled':''}`).replace('btn-secondary','btn-primary'):''}</div><details class="trt-guia-como"><summary>Como atender</summary><ol class="trt-guia-passos">${passos.map(p=>`<li>${esc(p)}</li>`).join('')}</ol></details>${c.editar===0?'<p class="trt-section-hint">Seu acesso permite consultar a fila. O atendimento é feito por quem tem permissão de edição.</p>':''}</section>`;
}
