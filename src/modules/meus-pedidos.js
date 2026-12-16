import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {esc} from '../ui/escape.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {avisoCorrecaoRetida} from '../../shared/colacao.mjs';
import {dataPedido} from '../ui/acompanhamento.js';

export const meusPedidosHost=()=>'<section data-meus-pedidos-host aria-label="Acompanhamento dos meus pedidos"><p role="status">Carregando seus pedidos…</p></section>';
const botao=(nome,acao,extra='')=>`<button class="btn btn-secondary" type="button" data-pedidos="${acao}" ${extra}>${nome}</button>`;
const ref=p=>p.protocolo??p.id;
// Exclusão de disciplinas: cada disciplina tem a própria decisão (EXC-R12).
// e no Trancamento parcial (TRP-R06).
const SITUACAO_DISCIPLINA={PENDENTE:'Em análise',EXCLUIDA:'Excluída',TRANCADA:'Trancada',INDEFERIDA:'Não excluída (indeferida)'};
const rotuloDisciplina=(p,situacao)=>situacao==='INDEFERIDA'&&p.servico==='TRP'?'Não trancada (indeferida)':SITUACAO_DISCIPLINA[situacao]??situacao;
const listaDisciplinas=v=>{const l=typeof v==='string'?(()=>{try{return JSON.parse(v);}catch{return [];}})():v;return Array.isArray(l)?l:[];};
const disciplinasPedido=p=>{const l=listaDisciplinas(p.disciplinas);return l.length?`<div><dt>Disciplina(s)</dt><dd><ul class="pedido-disciplinas">${l.map(d=>`<li><strong>${esc(d.codigo)}</strong>${d.nome?' - '+esc(d.nome):''}${d.turma?` (turma ${esc(d.turma)})`:''}: ${esc(rotuloDisciplina(p,d.situacao))}${d.situacao==='INDEFERIDA'&&d.motivo?`. Motivo: ${esc(d.motivo)}`:''}</li>`).join('')}</ul></dd></div>`:'';};
const resumoPedido=p=>`<dl class="pedido-dados"><div><dt>Serviço</dt><dd>${esc(p.tipo)}</dd></div>${p.programas?`<div><dt>Programa(s)</dt><dd>${esc(p.programas)}</dd></div>`:''}${disciplinasPedido(p)}<div><dt>${p.protocolo?'Protocolo':'Identificador do pedido'}</dt><dd class="pedido-referencia">${esc(ref(p))}</dd></div><div><dt>Recebido em</dt><dd>${esc(dataPedido(p.recebido_em))}</dd></div><div><dt>Situação atual do atendimento</dt><dd>${esc(p.situacao)}</dd></div>${p.motivo_identificacao?`<div><dt>Motivo da decisão de identificação</dt><dd>${esc(p.motivo_identificacao)}</dd></div>`:''}${p.encaminhamento_colacao==='CORRECAO_RETIDA'?`<div><dt>Correção recebida</dt><dd>${esc(avisoCorrecaoRetida(p.motivo_encaminhamento_colacao))}</dd></div>`:''}${p.etapa_colacao?`<div><dt>Andamento da colação</dt><dd>${esc(p.etapa_colacao)}</dd></div>`:''}${p.estado==='INDEFERIDO'&&p.motivo_indeferimento?`<div><dt>Motivo do indeferimento</dt><dd>${esc(p.motivo_indeferimento)}</dd></div>`:''}<div><dt>Atualizado em</dt><dd>${esc(dataPedido(p.alterado_em))}</dd></div></dl>`;

export function renderMeusPedidos(s){
 const aviso=s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-pedidos-erro>${esc(s.erro)}</p>`:'';
 if(!s.context){
  if(s.carregando)return '<p role="status">Carregando seus pedidos…</p>';
  return `${aviso}<section class="panel"><h2>Entre para acompanhar seus pedidos</h2><p>Use a conta Google cadastrada com a qual você enviou a solicitação.</p><div data-pedidos-google></div>${botao('Tentar novamente','atualizar')}</section>`;
 }
 const c=s.context,f=c.detalhe;
 const detalhes=f?`<section class="panel pedido-detalhe" data-pedidos-detail tabindex="-1" aria-label="Detalhes do pedido"><div data-pedido-comprovante><p class="pedido-kicker">COMPROVANTE DE RECEBIMENTO</p><h2>${esc(f.tipo)}</h2>${resumoPedido(f)}<p>O registro comprova o recebimento do requerimento. A efetivação acadêmica segue o procedimento do Serviço de Graduação.</p>${f.ensaio?'<p>Ensaio de apresentação: nenhum ato acadêmico ou e-mail é produzido.</p>':''}</div><div class="pedidos-actions">${botao('Imprimir comprovante','imprimir',s.carregando?'disabled':'')}${botao('Voltar aos meus pedidos','fechar',s.carregando?'disabled':'')}</div><h3>Andamento do pedido</h3>${f.eventos?.length?`<ol class="pedido-timeline">${f.eventos.map(e=>`<li><strong>${esc(e.rotulo)}</strong><time>${esc(dataPedido(e.ocorrido_em))}</time></li>`).join('')}</ol>`:'<p>Não há movimentações disponíveis para exibição.</p>'}</section>`:'';
 return `${aviso}${(c.pedidos??[]).some(p=>p.ensaio)?'<p class="notice notice-info">Há pedidos de ensaio no acompanhamento. O comprovante identifica esses registros.</p>':''}<section class="panel meus-pedidos-lista" aria-busy="${Boolean(s.carregando)}"><header class="panel-head"><div><h2>Seus pedidos</h2><p>Solicitações enviadas por esta conta Google. O acompanhamento reúne o trancamento total, a abertura de habilitação, a exclusão de disciplinas, o trancamento parcial, a colação de grau, a 2ª via do BUSP e a matrícula dos intercambistas.</p></div>${botao('Atualizar pedidos','atualizar',s.carregando?'disabled':'')}</header><div class="pedidos-filtros"><label class="field" for="meus-pedidos-estado"><span>Situação do atendimento</span><select id="meus-pedidos-estado" data-pedidos-filtro ${s.carregando?'disabled':''}>${[['','Todas as situações'],['PENDENTE','Pendentes'],['CONCLUIDO','Concluídos'],['INDEFERIDO','Indeferidos']].map(([v,n])=>`<option value="${v}" ${s.filtro===v?'selected':''}>${n}</option>`).join('')}</select></label>${c.pode_solicitar?'<a class="btn btn-secondary" href="#/aluno/trancamento-total">Novo pedido de trancamento total</a>':''}</div><p role="status">${s.carregando?'Atualizando seus pedidos…':`${c.total} pedido(s) · página ${s.pagina+1}`}</p><ul class="pedidos-lista ger-cartoes">${(c.pedidos??[]).map(p=>`<li><button type="button" class="ger-cartao pedido-cartao" data-pedidos="abrir" data-id="${esc(p.id)}" ${s.carregando?'disabled':''}><span class="ger-cartao-texto"><span class="visually-hidden">Ver pedido: </span><strong class="ger-cartao-nome">${esc(p.tipo)}</strong><span class="ger-cartao-linha">Recebido em ${esc(dataPedido(p.recebido_em))} · ${p.protocolo?'Protocolo '+esc(p.protocolo):'Referência '+esc(p.id)}</span></span><span class="pedido-situacao">${esc(p.situacao)}</span></button></li>`).join('')}</ul>${!c.pedidos?.length?`<p class="pedido-vazio">${s.filtro?'Nenhum pedido nesta situação.':'Você ainda não tem pedidos registrados por esta conta.'}</p>`:''}<div class="pedidos-actions">${botao('Anterior','anterior',s.carregando||!s.pagina?'disabled':'')}${botao('Próxima','proxima',s.carregando||(s.pagina+1)*20>=c.total?'disabled':'')}</div><p class="atendimento-atualizado">Consulta atualizada em ${esc(dataPedido(c.atualizado_em))}</p></section>${detalhes}`;
}

export function criarControleMeusPedidos({config=trtConfig}={}){
 const api=criarClienteTrt(config.api);let host,abort,geracao=0,consulta=0;
 let s={carregando:true,filtro:'',pagina:0,pedido:null};
 // Meus documentos acompanha o pedido aberto: só os anexos dele aparecem no comprovante.
 const avisarPedido=()=>globalThis.dispatchEvent?.(new CustomEvent('gradip-pedido-aberto',{detail:{id:s.context?.detalhe?s.pedido:null}}));
 function paint(){if(!host?.isConnected)return;host.innerHTML=renderMeusPedidos(s);avisarPedido();if(!s.context&&!s.carregando){const stamp=geracao;void montarLoginGoogle(host.querySelector('[data-pedidos-google]'),config.googleClient,async cred=>{try{await api.entrar(cred);if(stamp===geracao)await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);}}
 function limpar(){geracao++;consulta++;s={carregando:false,filtro:'',pagina:0,pedido:null};paint();}
 globalThis.addEventListener?.('gradip-sessao-encerrada',limpar);
 async function carregar({focarDetalhe=false,focarLista=false}={}){
  const stamp=geracao,chamada=++consulta,foco=host?captureFocus(host):null;s.carregando=true;s.erro='';paint();
  try{const {resultado:r}=await api.operacao('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:s.pagina,estado:s.filtro,pedido_id:s.pedido});
   if(stamp!==geracao||chamada!==consulta)return;if(!r||!Array.isArray(r.pedidos))throw new Error('O serviço não devolveu seus pedidos. Tente atualizar novamente.');
   if(s.pagina>0&&s.pagina*20>=r.total){s.pagina=Math.max(0,Math.ceil(r.total/20)-1);return carregar({focarDetalhe,focarLista});}s.context=r;
  }catch(e){if(stamp!==geracao||chamada!==consulta)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_BLOQUEADA','CONTA_NAO_ADMITIDA'].includes(e.codigo)){s.context=null;s.pedido=null;}}
  finally{if(stamp===geracao&&chamada===consulta){s.carregando=false;paint();if(s.erro)host?.querySelector('[data-pedidos-erro]')?.focus();else if(focarDetalhe)host?.querySelector('[data-pedidos-detail]')?.focus();else if(focarLista)host?.querySelector('[data-pedidos-filtro]')?.focus();else if(host)restoreFocus(host,foco);}}
 }
 async function acao(e){const b=e.target.closest('[data-pedidos]');if(!b||b.disabled||s.carregando)return;const a=b.dataset.pedidos;
  if(a==='imprimir'){globalThis.print();return;}
  if(a==='abrir')s.pedido=b.dataset.id;
  if(a==='fechar')s.pedido=null;
  if(a==='anterior'||a==='proxima'){s.pagina+=a==='anterior'?-1:1;s.pedido=null;}
  await carregar({focarDetalhe:a==='abrir',focarLista:a==='fechar'});
 }
 return {montar(el){if(host===el)return;abort?.abort();geracao++;consulta++;host=el;s={carregando:true,filtro:'',pagina:0,pedido:null};if(!host)return;abort=new AbortController();const o={signal:abort.signal};host.addEventListener('click',e=>{void acao(e);},o);host.addEventListener('change',e=>{if(e.target.matches('[data-pedidos-filtro]')){s.filtro=e.target.value;s.pagina=0;s.pedido=null;void carregar();}},o);void carregar();}};
}
