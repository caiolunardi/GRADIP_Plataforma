import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {esc} from '../ui/escape.js';
import {icon} from '../ui/icons.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {avisoCorrecaoRetida} from '../../shared/colacao.mjs';
import {dataPedido} from '../ui/acompanhamento.js';
import {dia} from '../ui/chamado-textos.js';
import {rotaDoPedido,rotaSobre} from '../ui/pedido-chamado.js';

// Meus pedidos: a parte de cima da página Pedidos (24/12/2026). Duas listas, em
// andamento e concluídos; o pedido aberto toma o lugar delas.
const quadro=(corpo,extra='')=>`<section class="panel meus-pedidos-lista" aria-labelledby="meus-pedidos-titulo" ${extra}>${corpo}</section>`;
const titulo='<h2 id="meus-pedidos-titulo">Meus pedidos</h2>';
export const meusPedidosHost=()=>`<div data-meus-pedidos-host>${quadro(titulo+'<p role="status">Carregando seus pedidos…</p>')}</div>`;
// Na lista, dia e hora bastam; o número comprido de quem não tem protocolo fica no comprovante.
const recebido=v=>new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const botao=(nome,acao,extra='')=>`<button class="btn btn-secondary" type="button" data-pedidos="${acao}" ${extra}>${nome}</button>`;
const ref=p=>p.protocolo??p.id;
const SEM_SESSAO=['SESSAO_AUSENTE','SESSAO_INVALIDA'],SEM_ACESSO=[...SEM_SESSAO,'PORTAL_DIVERGENTE','CONTA_BLOQUEADA','CONTA_NAO_ADMITIDA'];
const ABAS=[['ABERTA','Em andamento','abertos'],['ENCERRADA','Concluídos','encerrados']];
// Exclusão de disciplinas: cada disciplina tem a própria decisão (EXC-R12),
// como no Trancamento parcial (TRP-R06) e nos intercambistas (B9).
const SITUACAO_DISCIPLINA={PENDENTE:'Em análise',EXCLUIDA:'Excluída',TRANCADA:'Trancada',INDEFERIDA:'Não excluída (indeferida)',DEFERIDO:'Deferida / Approved',INDEFERIDO:'Indeferida / Not approved'};
const rotuloDisciplina=(p,situacao)=>situacao==='INDEFERIDA'&&p.servico==='TRP'?'Não trancada (indeferida)':SITUACAO_DISCIPLINA[situacao]??situacao;
const listaDisciplinas=v=>{const l=typeof v==='string'?(()=>{try{return JSON.parse(v);}catch{return [];}})():v;return Array.isArray(l)?l:[];};
const disciplinasPedido=p=>{const l=listaDisciplinas(p.disciplinas);return l.length?`<div><dt>Disciplina(s)</dt><dd><ul class="pedido-disciplinas">${l.map(d=>`<li><strong>${esc(d.codigo)}</strong>${d.nome?' - '+esc(d.nome):''}${d.turma?` (turma ${esc(d.turma)})`:''}: ${esc(rotuloDisciplina(p,d.situacao))}${['INDEFERIDA','INDEFERIDO'].includes(d.situacao)&&d.motivo?`. Motivo: ${esc(d.motivo)}`:''}</li>`).join('')}</ul></dd></div>`:'';};
const resumoPedido=p=>`<dl class="pedido-dados"><div><dt>Serviço</dt><dd>${esc(p.tipo)}</dd></div>${p.programas?`<div><dt>Programa(s)</dt><dd>${esc(p.programas)}</dd></div>`:''}${disciplinasPedido(p)}<div><dt>${p.protocolo?'Protocolo':'Identificador do pedido'}</dt><dd class="pedido-referencia">${esc(ref(p))}</dd></div><div><dt>Recebido em</dt><dd>${esc(dataPedido(p.recebido_em))}</dd></div><div><dt>Situação atual do atendimento</dt><dd>${esc(p.situacao)}</dd></div>${p.com_equipe_desde?`<div><dt>Com a equipe desde</dt><dd>${esc(dataPedido(p.com_equipe_desde))}</dd></div>`:''}${p.motivo_identificacao?`<div><dt>Motivo da decisão de identificação</dt><dd>${esc(p.motivo_identificacao)}</dd></div>`:''}${p.encaminhamento_colacao==='CORRECAO_RETIDA'?`<div><dt>Correção recebida</dt><dd>${esc(avisoCorrecaoRetida(p.motivo_encaminhamento_colacao))}</dd></div>`:''}${p.etapa_colacao?`<div><dt>Andamento da colação</dt><dd>${esc(p.etapa_colacao)}</dd></div>`:''}${p.estado==='INDEFERIDO'&&p.motivo_indeferimento?`<div><dt>Motivo do indeferimento</dt><dd>${esc(p.motivo_indeferimento)}</dd></div>`:''}<div><dt>Atualizado em</dt><dd>${esc(dataPedido(p.alterado_em))}</dd></div></dl>`;

function detalhe(f,ocupado,perguntar){
 return `<section class="panel pedido-detalhe" data-pedidos-detail tabindex="-1" aria-label="Detalhes do pedido"><button type="button" class="aluno-back" data-pedidos="fechar" ${ocupado}>${icon('chevron-right',16)}Voltar aos pedidos</button><div data-pedido-comprovante><p class="pedido-kicker">COMPROVANTE DE RECEBIMENTO</p><h2>${esc(f.tipo)}</h2>${resumoPedido(f)}<p>O registro comprova o recebimento do requerimento. A efetivação acadêmica segue o procedimento do Serviço de Graduação.</p>${f.ensaio?'<p>Ensaio de apresentação: nenhum ato acadêmico ou e-mail é produzido.</p>':''}</div><div class="pedidos-actions">${botao('Imprimir comprovante','imprimir',ocupado)}${perguntar?`<a class="btn btn-secondary" href="${rotaSobre('SOL',f.id)}">Perguntar sobre este pedido</a>`:''}</div><h3>Andamento do pedido</h3>${f.eventos?.length?`<ol class="pedido-timeline">${f.eventos.map(e=>`<li><strong>${esc(e.rotulo)}</strong><time>${esc(dataPedido(e.ocorrido_em))}</time></li>`).join('')}</ol>`:'<p>Não há movimentações disponíveis para exibição.</p>'}</section>`;
}
const cartao=(p,ocupado)=>`<li><button type="button" class="ger-cartao pedido-cartao" data-pedidos="abrir" data-id="${esc(p.id)}" ${ocupado}><span class="ger-cartao-texto"><span class="visually-hidden">Ver pedido: </span><strong class="ger-cartao-nome">${esc(p.tipo)}</strong><span class="ger-cartao-linha">Recebido em ${esc(recebido(p.recebido_em))}${p.protocolo?' · Protocolo '+esc(p.protocolo):''}</span>${p.com_equipe_desde?`<span class="ger-cartao-linha">Com a equipe desde ${esc(recebido(p.com_equipe_desde).slice(0,10))}</span>`:''}</span><span class="pedido-situacao">${esc(p.situacao)}</span></button></li>`;

// ---- Outros assuntos na mesma lista (Chamados, etapa 2) ----
// Os formulários vêm em páginas de vinte; os chamados, todos de uma vez. Cada
// chamado entra na página em que a data dele cabe, e nenhum aparece duas vezes.
export function chamadosDaPagina(chamados,{aba,pagina,formularios,total,limites=[]}){
 const doGrupo=(chamados??[]).filter(p=>(p.situacao==='ENCERRADO')===(aba==='ENCERRADA')),ultima=(pagina+1)*20>=total;
 const desde=ultima?'':formularios.at(-1)?.recebido_em??'',ate=pagina?limites[pagina-1]??'':null;
 return doGrupo.filter(p=>p.recebido_em>=desde&&(ate===null||p.recebido_em<ate));
}
const precisa=p=>p.chamado&&p.situacao==='AGUARDANDO_SOLICITANTE';
export const juntarPedidos=(formularios,chamados)=>[...formularios,...chamados.map(p=>({...p,chamado:true}))].sort((a,b)=>precisa(b)-precisa(a)||(a.recebido_em<b.recebido_em?1:a.recebido_em>b.recebido_em?-1:0));
const prazoDoChamado=p=>p.situacao==='ENCERRADO'?`${p.situacao_publica} em ${dia(p.encerrado_em)}`:p.situacao==='AGUARDANDO_SOLICITANTE'?'Responda para continuarmos':p.prazo?.vencido?`O prazo passou em ${dia(p.prazo.data)}`:p.prazo?.data?`Resposta até ${dia(p.prazo.data)}`:'';
const cartaoChamado=p=>`<li><a class="ger-cartao pedido-cartao" href="${rotaDoPedido(p.id)}"><span class="ger-cartao-texto"><span class="visually-hidden">Ver pedido: </span><strong class="ger-cartao-nome">${esc(p.resumo)}</strong><span class="ger-cartao-linha">${esc(p.assunto)} · Recebido em ${esc(recebido(p.recebido_em))} · Protocolo ${esc(p.protocolo)}</span><span class="ger-cartao-linha">${esc(prazoDoChamado(p))}</span></span><span class="pedido-situacao${precisa(p)?' pedido-situacao-atencao':''}">${esc(p.situacao_publica)}</span></a></li>`;

export function renderMeusPedidos(s){
 const aviso=s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-pedidos-erro>${esc(s.erro)}</p>`:'',c=s.context,ocupado=s.carregando?'disabled':'';
 if(!c)return quadro(s.carregando?titulo+'<p role="status">Carregando seus pedidos…</p>':`${titulo}${aviso}<div class="pedidos-entrar"><p>Entre com sua conta Google cadastrada para ver os pedidos que você já fez.</p><div data-pedidos-google></div></div>${s.erro?botao('Tentar novamente','atualizar'):''}`);
 if(c.detalhe)return aviso+detalhe(c.detalhe,ocupado,c.aba==='ENCERRADA'&&c.outros?.posicao==='ABERTA');
 const aba=ABAS.find(([id])=>id===s.aba)??ABAS[0],meus=c.outros?.pedidos??[],encerrados=meus.filter(p=>p.situacao==='ENCERRADO').length;
 const resumo={...c.resumo,total:(Number(c.resumo?.total)||0)+meus.length,abertos:(Number(c.resumo?.abertos)||0)+meus.length-encerrados,encerrados:(Number(c.resumo?.encerrados)||0)+encerrados};
 const pedidos=juntarPedidos(c.pedidos??[],chamadosDaPagina(meus,{aba:aba[0],pagina:s.pagina??0,formularios:c.pedidos??[],total:c.total??0,limites:s.limites}));
 const topo=`<header class="panel-head">${titulo}${botao('Atualizar','atualizar',ocupado)}</header>${aviso}${c.outrosFalhou?'<p class="notice notice-warning" role="status">Os pedidos de “Outros assuntos” não carregaram agora. Use Atualizar para tentar de novo.</p>':''}`;
 if(!resumo.total&&!c.total)return quadro(topo+'<p class="pedido-vazio">Você ainda não tem pedidos. Para fazer o primeiro, escolha o tipo em Novo pedido.</p>');
 const abas=`<div class="pedidos-abas" role="group" aria-label="Situação dos pedidos">${ABAS.map(([id,nome,campo])=>`<button type="button" data-pedidos="aba" data-aba="${id}" aria-pressed="${id===aba[0]}" ${ocupado}>${nome} <span class="pedidos-aba-total">${Number(resumo[campo])||0}</span>${id==='ENCERRADA'&&s.novidades?'<span class="pedidos-aba-nova">novidade</span>':''}</button>`).join('')}</div>`;
 const paginas=c.total>20?`<div class="pedidos-actions">${botao('Anterior','anterior',s.carregando||!s.pagina?'disabled':'')}<span role="status">Página ${s.pagina+1} de ${Math.ceil(c.total/20)}</span>${botao('Próxima','proxima',s.carregando||(s.pagina+1)*20>=c.total?'disabled':'')}</div>`:'';
 return quadro(`${topo}${pedidos.some(p=>p.ensaio)?'<p class="notice notice-info">Há pedidos de ensaio no acompanhamento. O comprovante identifica esses registros.</p>':''}${abas}${c.aba&&c.aba!==aba[0]?'<p role="status">Carregando seus pedidos…</p>':pedidos.length?`<ul class="pedidos-lista ger-cartoes" aria-label="${aba[1]}">${pedidos.map(p=>p.chamado?cartaoChamado(p):cartao(p,ocupado)).join('')}</ul>`:`<p class="pedido-vazio">${aba[0]==='ABERTA'?'Nenhum pedido em andamento.':'Nenhum pedido concluído.'}</p>`}${paginas}`,`aria-busy="${Boolean(s.carregando)}"`);
}

export function criarControleMeusPedidos({config=trtConfig}={}){
 const api=criarClienteTrt(config.api);let host,abort,geracao=0,consulta=0,novidades=0;
 const inicio=carregando=>({carregando,aba:'ABERTA',pagina:0,pedido:null,limites:[]});
 let s=inicio(true);
 // Meus documentos acompanha o pedido aberto: só os anexos dele aparecem no
 // comprovante. O bloco Novo pedido sai enquanto um pedido está aberto.
 function avisar(){
  host.closest('[data-pedidos-pagina]')?.toggleAttribute('data-pedido-aberto',Boolean(s.context?.detalhe));
  globalThis.dispatchEvent?.(new CustomEvent('gradip-pedido-aberto',{detail:{id:s.context?.detalhe?s.pedido:null,conta:Boolean(s.context)}}));
  if(vendoConcluidos())globalThis.dispatchEvent?.(new Event('gradip-concluidos-vistos'));
 }
 const vendoConcluidos=()=>Boolean(host?.isConnected&&s.context&&!s.carregando&&s.aba==='ENCERRADA');
 function paint(){if(!host?.isConnected)return;host.innerHTML=renderMeusPedidos({...s,novidades});avisar();if(!s.context&&!s.carregando){const stamp=geracao;void montarLoginGoogle(host.querySelector('[data-pedidos-google]'),config.googleClient,async cred=>{try{await api.entrar(cred);if(stamp===geracao)await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);}}
 function limpar(){geracao++;consulta++;s=inicio(false);paint();}
 globalThis.addEventListener?.('gradip-sessao-encerrada',limpar);
 const focar=seletor=>host?.querySelector(seletor)?.focus();
 async function carregar({foco=''}={}){
  const stamp=geracao,chamada=++consulta,antes=host?captureFocus(host):null;s.carregando=true;s.erro='';paint();
  try{
   // Uma parte que falha não esconde a outra.
   const outros=api.operacao('CHA.PEDIDO.CONSULTAR',{}).then(x=>({outros:x.resultado}),e=>({outrosFalhou:!['OPERACAO_FORA_DO_PILOTO','MODULO_NAO_HABILITADO','OPERACAO_DESCONHECIDA'].includes(e.codigo)}));
   const {resultado:r}=await api.operacao('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:s.pagina,estado:s.aba,pedido_id:s.pedido}),mais=await outros;
   if(stamp!==geracao||chamada!==consulta)return;if(!r||!Array.isArray(r.pedidos))throw new Error('O serviço não devolveu seus pedidos. Tente atualizar novamente.');
   if(s.pagina>0&&s.pagina*20>=r.total){s.pagina=Math.max(0,Math.ceil(r.total/20)-1);return carregar({foco});}s.context={...r,...mais,aba:s.aba};s.limites[s.pagina]=r.pedidos.at(-1)?.recebido_em??'';
  }catch(e){if(stamp!==geracao||chamada!==consulta)return;
   // Quem ainda não entrou não fez nada de errado: aparece só o convite para entrar.
   s.erro=e.codigo==='SESSAO_AUSENTE'?'':e.message;if(SEM_ACESSO.includes(e.codigo)){s.context=null;s.pedido=null;}}
  finally{if(stamp===geracao&&chamada===consulta){s.carregando=false;paint();if(s.erro)focar('[data-pedidos-erro]');else if(foco)focar(foco);else if(host)restoreFocus(host,antes);}}
 }
 async function acao(e){const b=e.target.closest('[data-pedidos]');if(!b||b.disabled||s.carregando)return;const a=b.dataset.pedidos;
  if(a==='imprimir'){globalThis.print();return;}
  if(a==='fechar'){const id=s.pedido;s.pedido=null;s.context.detalhe=null;paint();const volta=[...host.querySelectorAll('[data-pedidos="abrir"]')].find(x=>x.dataset.id===id);(volta??host.querySelector('[data-aba][aria-pressed="true"]'))?.focus();return;}
  if(a==='abrir'){s.pedido=b.dataset.id;await carregar({foco:'[data-pedidos-detail]'});return;}
  if(a==='aba'){if(s.aba===b.dataset.aba)return;s.aba=b.dataset.aba;s.pagina=0;s.limites=[];await carregar({foco:`[data-aba="${s.aba}"]`});return;}
  if(a==='anterior'||a==='proxima')s.pagina+=a==='anterior'?-1:1;
  await carregar({foco:a==='atualizar'?'[data-pedidos="atualizar"]':'[data-aba][aria-pressed="true"]'});
 }
 return {
  montar(el){if(host===el)return;abort?.abort();geracao++;consulta++;host=el;s=inicio(true);if(!host)return;abort=new AbortController();host.addEventListener('click',e=>{void acao(e);},{signal:abort.signal});void carregar();},
  // Decisões ainda não vistas: o aviso fica na aba Concluídos até ela ser aberta.
  definirNovidades(n){if(n===novidades)return;novidades=n;if(!host?.isConnected||!s.context||s.carregando||s.context.detalhe)return;const antes=captureFocus(host);paint();restoreFocus(host,antes);},
  vendoConcluidos,
 };
}
