import {podeAtenderPedido} from './filas-estado.js';
import {faixaAtendimento} from '../ui/encaminhar.js';
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {pedidoDaRota,semPedidoNaRota} from './gerenciador-rota.js';
import {nuspCopiavel} from '../ui/copiar.js';
import {esc} from '../ui/escape.js';
import {CASOS,ESTADOS,LISTAS_GRADUACAO,protocoloCurto} from '../../shared/busp.mjs';
import {renderFichaModal,renderDadosFicha,emJanelaSeparada,urlJanelaPorId,abrirJanelaSeparada,janelaSeparadaAberta,focarJanelaSeparada,avisarOutrasJanelas,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {renderCartoesPedidos} from '../ui/gerenciador-compacto.js';
import {prepararAnexo,resumoDosAnexos,enviarAnexosDoPedido,transferirComBilhete,urlDeEnvio,renderAnexosDoPedido,ligarVisualizadorPorBilhete,MENSAGENS} from './anexos.js';

export const buspHost=(modo='aluno')=>`<section data-busp-host data-busp-modo="${modo}" aria-label="2ª via do BUSP"><p role="status">Carregando a 2ª via do BUSP…</p></section>`;
const btn=(t,a,extra='')=>`<button type="button" class="btn btn-secondary" data-busp="${a}" ${extra}>${t}</button>`;
const campo=(nome,rotulo,valor,tipo='text',extra='')=>`<label class="field"><span>${rotulo}</span><input name="${nome}" type="${tipo}" value="${esc(valor??'')}" ${extra}></label>`;
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const msg={
 ATENDIMENTO_PRESENCIAL:'Cartão com defeito não é solicitado por este formulário. Dirija-se ao balcão do Serviço de Graduação.',
 CPF_INVALIDO:'Confira o CPF. Ele precisa ter 11 dígitos válidos.',
 CADASTRO_DIVERGENTE:'O nome e o número USP precisam ser os do seu cadastro. Procure o Serviço de Graduação se houver divergência.',
 NUMERO_USP_AUSENTE:'Seu cadastro está sem número USP. Procure o Serviço de Graduação.',
 PEDIDO_EM_ABERTO:'Você já tem um pedido de 2ª via em andamento.',
 SERVICO_FECHADO:'O formulário de 2ª via do BUSP não está disponível no momento.',
 ANEXO_OBRIGATORIO:'Anexe o boletim de ocorrência antes de enviar.',
 ESTADO_NAO_PERMITE:'Esse pedido não está mais nesta etapa. Atualize a lista.',
 REENVIO_NECESSARIO:'Esse aluno já foi avisado. Confirme o reenvio.',
 PERFIL_SEM_OPERACAO:'Sua conta não tem esta permissão.',
 ACESSO_NAO_LIBERADO:'Sua conta não tem esta permissão.',
};

// O código do Worker nunca aparece na tela: texto do BUSP, dos anexos ou o do cliente.
export const erroDe=e=>msg[e.codigo]??(e.codigo==='TRANSPORTE'?null:MENSAGENS[e.codigo])??e.message;

export function renderBusp(s){
 const aviso=s.erro?`<p class="notice notice-warning" role="alert">${esc(msg[s.erro]??s.erro)}</p>`:'';
 const ok=s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:'';
 if(!s.context&&s.modo==='aluno')return `${aviso}<section class="panel"><h2>2ª via do BUSP</h2><p>Entre com sua conta para consultar o período e registrar um pedido.</p>${btn('Tentar novamente','atualizar')}</section>`;
 if(s.modo==='aluno')return aviso+ok+renderAluno(s);
 // Servidores: as mensagens ficam acima da fila ou dentro da janela do pedido.
 if(s.modo==='financeiro')return renderFinanceiro(s);
 return renderGraduacao(s);
}

function textos(c,caso){
 const taxa=caso==='ROUBO_FURTO'?'<p><strong>Taxa:</strong> isenta quando o boletim menciona o BUSP.</p>':caso==='DEFEITO'?'<p><strong>Taxa:</strong> sem custo.</p>':`<p><strong>Taxa de perda ou extravio:</strong> ${esc(c.taxa||'Ainda não informada pelo Serviço de Graduação.')}</p>`;
 const linha=(rotulo,valor)=>valor?`<p><strong>${rotulo}:</strong> ${esc(valor)}</p>`:'';
 return taxa+linha('Balcão',c.local)+linha('Horário',c.horario)+linha('Prazo médio',c.prazo)+linha('Catraca',c.dica);
}
function renderAluno(s){
 const c=s.context,fechado=c.aberto?'' :'<p class="notice notice-warning">O formulário de 2ª via do BUSP não está disponível no momento.</p>';
 const casos=Object.entries(CASOS).map(([k,n])=>`<button type="button" class="btn ${s.caso===k?'btn-primary':'btn-secondary'}" data-busp="caso" data-caso="${k}" ${c.aberto||k==='DEFEITO'?'':'disabled'}>${esc(n)}</button>`).join(' ');
 const defeito=s.caso==='DEFEITO'?`<section class="panel"><h3>Cartão com defeito</h3><p>Este caso não gera pedido. A equipe recolhe o cartão no balcão e emite a 2ª via no Júpiter, sem custo. Quando a empresa do cartão despacha o cartão novo, o sistema dela avisa que ele chegou. O Serviço de Graduação não manda esse aviso.</p>${textos(c,'DEFEITO')}</section>`:'';
 const form=s.caso&&s.caso!=='DEFEITO'&&c.aberto?`<form id="busp-form" class="panel"><h3>${esc(CASOS[s.caso])}</h3><div class="field-grid">${campo('nome','Nome',c.nome,'text','readonly')}${campo('numero_usp','Número USP',c.numero_usp,'text','readonly inputmode="numeric"')}${campo('email','E-mail',c.email,'email','readonly')}${s.caso==='PERDA_EXTRAVIO'?campo('cpf','CPF',s.cpf,'text','required inputmode="numeric" maxlength="14"'):''}</div>${s.caso==='ROUBO_FURTO'?'<label class="field"><span>Boletim de ocorrência (PDF, JPG ou PNG)</span><input name="boletim" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><div class="notice notice-info">'+textos(c,'ROUBO_FURTO')+'</div>':'<div class="notice notice-info"><p>O Serviço Técnico de Apoio Financeiro envia o Pix depois deste pedido. Não anexe comprovante.</p>'+textos(c,'PERDA_EXTRAVIO')+'</div>'}<label class="field"><span>Observações</span><textarea name="observacoes" maxlength="1000" rows="3"></textarea></label><button class="btn btn-primary" type="submit" ${s.busy?'disabled':''}>Enviar pedido</button></form>`:'';
 const lista=(c.pedidos??[]).map(p=>{
  const perda=p.caso==='PERDA_EXTRAVIO'&&p.estado==='AGUARDANDO_FINANCEIRO';
  const roubo=p.caso==='ROUBO_FURTO'&&p.estado==='PENDENTE_ANALISE';
  const cancelar=perda||roubo?`<form data-busp-desistir>${perda?'<p class="notice notice-warning">Se você já pagou, o portal não faz devolução. Procure o Serviço Técnico de Apoio Financeiro.</p><label class="trt-check"><input type="checkbox" name="declaracao"> Declaro que não realizei o pagamento (Pix)</label>':''}${btn('Cancelar pedido','desistir',`data-id="${esc(p.id)}" data-versao="${esc(String(p.versao))}"`)}</form>`:'';
  return `<li><strong>${esc(protocoloCurto(p.id))}</strong> ${esc(p.situacao)} <small>${esc(data(p.recebido_em))}</small>${cancelar}</li>`;
 }).join('');
 return `<section class="panel"><header class="panel-head"><div><h2>2ª via do BUSP</h2><p>Escolha o caso. Defeito é no balcão. Roubo ou furto pede o boletim. Perda ou extravio segue para o Serviço Técnico de Apoio Financeiro.</p></div>${btn('Atualizar','atualizar')}</header>${fechado}<div class="pes-actions">${casos}</div></section>${defeito}${form}<section class="panel"><h3>Seus pedidos</h3>${lista?`<ul>${lista}</ul>`:'<p>Nenhum pedido desta conta.</p>'}</section>`;
}
// Gerenciador e Painel BUSP no padrão compacto (revisão de UX de 16/12/2026):
// fila em cartões, filtros com o rótulo ao lado, pedido na janela sobreposta
// com os dados em "rótulo: valor" e um bloco Atendimento com uma decisão e um
// botão. Regras, operações e textos do Worker são os mesmos.
const SELO_ESTADO={PENDENTE_ANALISE:'pendente',PENDENTE_EMISSAO:'pendente',AGUARDANDO_FINANCEIRO:'atencao',EMITIDO:'concluido',CANCELADO:'indeferido'};
function seloBusp(p){
 const rotulo=p.estado==='EMITIDO'&&!p.aviso_retirada_em?'Emitido, sem aviso':(ESTADOS[p.estado]??p.situacao??p.estado);
 return `<span class="ficha-selo ficha-selo-${SELO_ESTADO[p.estado]??'pendente'}">${esc(rotulo)}</span>`;
}
// Emissão vale para roubo ou furto em análise e para perda ou extravio
// depois do recolhimento (mesma conferência do BUSP.PEDIDO.EMITIR).
const podeEmitir=f=>(f.caso==='ROUBO_FURTO'&&f.estado==='PENDENTE_ANALISE')||(f.caso==='PERDA_EXTRAVIO'&&f.estado==='PENDENTE_EMISSAO');
const podeCancelar=f=>['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO','PENDENTE_EMISSAO'].includes(f.estado);
const mensagens=s=>`${s.erro?`<p class="notice notice-warning" role="alert" data-busp-erro tabindex="-1">${esc(msg[s.erro]??s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}`;
const filtros=(rotulo,id,nome,opcoes,valor,busca='')=>`<form data-busp-filtros><fieldset class="trt-queue-filters"><legend class="visually-hidden">Filtrar</legend><label class="field" for="${id}"><span>${esc(rotulo)}</span><select id="${id}" name="${nome}" data-busp-filtro>${opcoes.map(([k,n])=>`<option value="${esc(k)}" ${valor===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label>${busca}</fieldset></form>`;

function renderGraduacao(s){
 const c=s.context??{pedidos:[]};
 const busca=`<label class="field trt-queue-search" for="busp-termo"><span>Buscar</span><input id="busp-termo" type="search" data-busp-busca value="${esc(s.termo??'')}" maxlength="100" placeholder="Protocolo, nome ou nº USP"></label>`;
 const cartoes=renderCartoesPedidos((c.pedidos??[]).map(p=>({id:p.id,nome:p.nome,linha:`Protocolo ${p.protocolo} · Nº USP ${p.numero_usp??'não informado'} · ${CASOS[p.caso]??p.caso} · pedido em ${data(p.recebido_em)}`,email:p.email,psi:p.selo_psi,selo:seloBusp(p)})),{aria:'Pedidos da 2ª via do BUSP',busy:s.busy});
 const lista=`<section class="panel trt-fila-compacta"><div class="trt-linha-titulo"><h2>2ª via do BUSP</h2><div class="trt-actions">${btn('Atualizar','atualizar',s.busy?'disabled':'')}${btn('Configuração','config','data-so-chefia'+(s.busy?' disabled':''))}</div></div><p class="trt-section-hint">A emissão no Júpiter é feita fora da plataforma. Aqui só se registra.</p>${filtros('Lista','busp-lista','lista',LISTAS_GRADUACAO,s.lista,busca)}<div data-busp-resultados>${cartoes||'<p>Nenhum pedido nesta lista.</p>'}</div></section>`;
 const aberto=s.ficha||s.config;
 return `${aberto?'':mensagens(s)}${lista}${s.ficha?renderFichaGraduacao(s):s.config?renderConfig(s):''}`;
}

function renderFichaGraduacao(s){
 const f=s.ficha,travado=Boolean(s.busy)||!podeAtenderPedido(f),emitir=podeEmitir(f),cancelar=podeCancelar(f),d=s.decisao;
 const dados=renderDadosFicha([
  ['Protocolo',esc(f.protocolo)],
  ['Caso',esc(CASOS[f.caso]??f.caso??'')],
  ['E-mail',esc(f.email??'Não informado')],
  ['Recebido em',esc(data(f.recebido_em))],
  f.cpf?['CPF',esc(f.cpf)]:null,
  f.emitido_em?['Emitido em',esc(data(f.emitido_em))]:null,
  f.aviso_retirada_em?['Aviso de retirada',esc(data(f.aviso_retirada_em))+(f.aviso_reenvios?` · reenviado ${esc(f.aviso_reenvios)}×`:'')]:null,
  f.observacoes?['Observações do aluno',esc(f.observacoes),{largo:true}]:null,
  f.motivo_cancelamento?['Motivo do cancelamento',esc(f.motivo_cancelamento),{largo:true}]:null,
 ]);
 const opcao=(v,rotulo,dica)=>`<label class="ger-decisao"><input type="radio" name="busp_decisao" value="${v}" ${d===v?'checked':''} ${travado?'disabled':''}><span><strong>${esc(rotulo)}</strong><small>${esc(dica)}</small></span></label>`;
 let atendimento='',principal='';
 if(emitir||cancelar){
  const motivo=d==='CANCELAR'?`<label class="field" for="busp-motivo"><span>Motivo do cancelamento</span><textarea id="busp-motivo" name="busp_motivo" maxlength="1000" rows="2" ${travado?'disabled':''}>${esc(s.motivo??'')}</textarea></label>`:'';
  const avisa=s.avisarAluno!==false;
  const dica=d==='CANCELAR'?(avisa?'O aluno recebe um e-mail com o motivo escrito acima.':'Desmarcado: o aluno não recebe e-mail do cancelamento.'):avisa?'O aluno recebe o e-mail de que a 2ª via foi emitida.':'Desmarcado: o aluno não recebe e-mail da emissão.';
  const avisar=emitir||d==='CANCELAR'?`<label class="ger-avisar"><input type="checkbox" name="avisar_aluno" ${avisa?'checked':''} ${travado?'disabled':''}><span><strong>Avisar o aluno por e-mail</strong><small>${esc(dica)}</small></span></label>`:'';
  const espera=!emitir&&f.estado==='AGUARDANDO_FINANCEIRO'?'<p class="trt-section-hint">Aguarda o recolhimento no Painel BUSP. Depois dele, o pedido volta para a emissão.</p>':'';
  atendimento=`<section class="ger-atendimento" aria-labelledby="busp-atendimento-titulo"><h3 id="busp-atendimento-titulo" class="ger-atendimento-titulo">Atendimento</h3>${espera}<fieldset class="ger-decisoes" ${travado?'disabled':''}><legend class="visually-hidden">Decisão sobre o pedido</legend>${emitir?opcao('EMITIR','Emitido no Júpiter','Registra que a 2ª via foi emitida.'):''}${opcao('CANCELAR','Cancelar solicitação','Encerra o pedido sem emissão.')}</fieldset>${motivo}${avisar}</section>`;
  principal=`<button type="button" class="btn btn-primary" data-busp="salvar" ${travado||!d?'disabled':''}>Salvar</button>`;
 }else if(f.estado==='EMITIDO'){
  const ja=Boolean(f.aviso_retirada_em);
  atendimento=`<section class="ger-atendimento" aria-labelledby="busp-atendimento-titulo"><h3 id="busp-atendimento-titulo" class="ger-atendimento-titulo">Aviso de retirada</h3><p class="trt-section-hint">${ja?'O aluno já foi avisado de que o cartão está disponível na Unidade.':'Quando o cartão chegar à Unidade, avise o aluno de que ele já pode retirá-lo.'}</p>${ja?`<label class="trt-check"><input type="checkbox" name="reenviar" ${s.reenviar?'checked':''} ${travado?'disabled':''}> Confirmo o reenvio</label>`:''}</section>`;
  principal=`<button type="button" class="btn btn-primary" data-busp="avisar" ${travado||(ja&&!s.reenviar)?'disabled':''}>${ja?'Reenviar aviso':'Avisar o aluno'}</button>`;
 }
 const corpo=`${mensagens(s)}${faixaAtendimento(f)}${f.aviso_financeiro===0?'<p class="notice notice-warning">O aviso à Contabilidade não foi enviado. Confira o e-mail em Configuração.</p>':''}${dados}${renderAnexosDoPedido(f.anexos)}${atendimento}`;
 const rodape=`<div class="trt-actions"><button type="button" class="btn btn-secondary" data-busp="fechar">Fechar</button>${principal}</div>`;
 return renderFichaModal({id:'busp-ficha',kicker:'2ª via do BUSP',titulo:f.nome?`Pedido de ${f.nome}`:'Pedido sem nome informado',subtitulo:`${f.numero_usp?nuspCopiavel(f.numero_usp):''} ${seloBusp(f)}`,corpo,rodape,busy:s.busy});
}

function renderConfig(s){
 const c=s.config;
 const corpo=`${mensagens(s)}<form id="busp-config"><p class="trt-section-hint">Uma fonte só. A taxa vale para perda ou extravio. Roubo ou furto com boletim que menciona o BUSP é isento. A dica da catraca fica vazia até a Graduação definir o texto.</p><div class="field-grid">${campo('email_financeiro','E-mail do Serviço Técnico de Apoio Financeiro',c.email_financeiro,'email')}${campo('taxa','Taxa de perda ou extravio',c.taxa)}${campo('local','Balcão',c.local)}${campo('horario','Horário',c.horario)}${campo('prazo','Prazo',c.prazo)}${campo('dica','Dica da catraca',c.dica)}</div></form>`;
 const rodape=`<div class="trt-actions"><button type="button" class="btn btn-secondary" data-busp="fechar">Fechar</button><button class="btn btn-primary" type="submit" form="busp-config" ${s.busy?'disabled':''}>Salvar configuração</button></div>`;
 return renderFichaModal({id:'busp-config',kicker:'2ª via do BUSP',titulo:'Textos do pedido',corpo,rodape,busy:s.busy,janela:false});
}

const ABAS_FINANCEIRO=[['pendentes','Pendentes'],['processados','Já processados']];
function renderFinanceiro(s){
 const c=s.context??{pedidos:[]};
 const selo=p=>p.cancelado_pelo_aluno?'<span class="ficha-selo ficha-selo-atencao">Cancelado pelo aluno</span>':s.aba==='processados'?'<span class="ficha-selo ficha-selo-concluido">Processado</span>':'<span class="ficha-selo ficha-selo-pendente">Aguardando recolhimento</span>';
 const cartoes=renderCartoesPedidos((c.pedidos??[]).map(p=>({id:p.id,nome:p.nome,linha:`Protocolo ${p.protocolo} · Nº USP ${p.numero_usp??'não informado'} · pedido em ${data(p.recebido_em)}`,selo:selo(p)})),{aria:'Pedidos de perda ou extravio',busy:s.busy});
 const lista=`<section class="panel trt-fila-compacta"><div class="trt-linha-titulo"><h2>Painel BUSP</h2>${btn('Atualizar','atualizar',s.busy?'disabled':'')}</div><p class="trt-section-hint">Somente perda ou extravio. A conta Google precisa da permissão concedida pelo administrador.</p>${filtros('Situação','busp-aba','aba',ABAS_FINANCEIRO,s.aba)}<div data-busp-resultados>${cartoes||'<p>Nenhum pedido nesta lista.</p>'}</div></section>`;
 return `${s.ficha?'':mensagens(s)}${lista}${s.ficha?renderFichaFinanceiro(s):''}`;
}

function renderFichaFinanceiro(s){
 const f=s.ficha,pendente=(f.estado==='AGUARDANDO_FINANCEIRO'||f.cancelado_pelo_aluno)&&podeAtenderPedido(f);
 const dados=renderDadosFicha([
  ['Protocolo',esc(f.protocolo)],
  ['E-mail',esc(f.email??'Não informado')],
  ['CPF',esc(f.cpf??'')],
  ['Recebido em',esc(data(f.recebido_em))],
  f.confirmado_em?['Recolhimento confirmado em',esc(data(f.confirmado_em))]:null,
  f.observacoes?['Observações do aluno',esc(f.observacoes),{largo:true}]:null,
 ]);
 const arquivos=pendente?`<form id="busp-financeiro"><section class="ger-atendimento" aria-labelledby="busp-fin-titulo"><h3 id="busp-fin-titulo" class="ger-atendimento-titulo">Recolhimento</h3><p class="trt-section-hint">O Serviço Técnico de Apoio Financeiro envia o Pix por fora do sistema. Depois do pagamento, anexe o recibo e o recolhimento. Os arquivos ficam na pasta do aluno. O portal não devolve valor.</p><label class="field"><span>Recibo</span><input name="recibo" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><label class="field"><span>Recolhimento</span><input name="recolhimento" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label></section></form>`:'<p class="trt-section-hint">Recolhimento já confirmado.</p>';
 const corpo=`${mensagens(s)}${faixaAtendimento(f)}${f.cancelado_pelo_aluno?'<p class="notice notice-warning">Cancelado pelo aluno. Se o pagamento foi identificado, confirmar reativa o pedido. Não há devolução pelo portal.</p>':''}${dados}${arquivos}`;
 const rodape=`<div class="trt-actions"><button type="button" class="btn btn-secondary" data-busp="fechar">Fechar</button>${pendente?`<button class="btn btn-primary" type="submit" form="busp-financeiro" ${s.busy?'disabled':''}>${f.cancelado_pelo_aluno?'Confirmar e reativar':'Confirmar recolhimento'}</button>`:''}</div>`;
 return renderFichaModal({id:'busp-fin-ficha',kicker:'Painel BUSP · perda ou extravio',titulo:f.nome?`Pedido de ${f.nome}`:'Pedido sem nome informado',subtitulo:f.numero_usp?nuspCopiavel(f.numero_usp):'',corpo,rodape,busy:s.busy,janela:false});
}

export function criarControleBusp({onDirty}={}){
 const api=criarClienteTrt(trtConfig.api);let host,abort,geracao=0,modo='aluno';
 let s={modo,busy:false,caso:null,lista:'PENDENTE_ANALISE',aba:'pendentes',termo:''};
 function paint(){if(host?.isConnected)host.innerHTML=renderBusp(s);}
 async function carregar(){
  const stamp=++geracao;s.busy=true;s.erro='';paint();
  try{
   if(modo==='aluno')s.context=(await api.operacao('BUSP.FORMULARIO.CONSULTAR',{})).resultado;
   else if(modo==='financeiro')s.context=(await api.operacao('BUSP.FINANCEIRO.LISTAR',{aba:s.aba})).resultado;
   else if(modo==='graduacao')s.context=(await api.operacao('BUSP.PEDIDOS.LISTAR',{lista:s.lista,termo:s.termo??''})).resultado;
   if(stamp!==geracao)return;
  }catch(e){if(stamp===geracao)s.erro=erroDe(e);}
  finally{if(stamp===geracao){s.busy=false;paint();}}
 }
 async function abrir(id){
  s.busy=true;s.erro='';s.ok='';s.config=null;Object.assign(s,{decisao:null,motivo:'',avisarAluno:true,reenviar:false});paint();
  try{s.ficha=(await api.operacao(modo==='financeiro'?'BUSP.FINANCEIRO.ABRIR':'BUSP.PEDIDO.ABRIR',{id})).resultado;}
  catch(e){s.erro=erroDe(e);}
  finally{s.busy=false;paint();host?.querySelector('[data-trt-detail]')?.focus();}
 }
 // Janela separada (16/12/2026), só no gerenciador da Graduação.
 aoMensagemAtendimento(m=>{if(m?.servico!=='BUSP'||modo!=='graduacao'||!host?.isConnected||s.busy)return;
  if(m.tipo==='atualizado'&&!emJanelaSeparada())void carregar();
  if(m.tipo==='abrir'&&emJanelaSeparada()&&m.id)void abrir(m.id);});
 // Fechar a janela devolve o foco ao cartão do pedido.
 function fechar(){
  const id=s.ficha?.id;s.ficha=null;s.config=null;s.erro='';Object.assign(s,{decisao:null,motivo:'',reenviar:false});paint();
  if(id)host?.querySelector(`.ger-cartao[data-id="${globalThis.CSS?.escape?CSS.escape(id):id}"]`)?.focus();
 }
 // Grava e reabre o pedido com o resultado, como nos demais gerenciadores.
 async function gravar(op,dados,texto){
  const stamp=geracao,id=dados.id;s.busy=true;s.erro='';s.ok='';paint();
  try{
   await api.operacao(op,dados);if(stamp!==geracao)return;
   Object.assign(s,{decisao:null,motivo:'',avisarAluno:true,reenviar:false});
   globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'BUSP'});
   s.context=(await api.operacao('BUSP.PEDIDOS.LISTAR',{lista:s.lista,termo:s.termo??''})).resultado;
   if(stamp!==geracao)return;
   s.ficha=(await api.operacao('BUSP.PEDIDO.ABRIR',{id})).resultado;s.ok=texto;
  }catch(e){if(stamp===geracao)s.erro=erroDe(e);}
  finally{if(stamp===geracao){s.busy=false;paint();host?.querySelector('[data-busp-erro],[data-trt-detail]')?.focus();}}
 }
 // Salvar: emissão (com "Avisar o aluno por e-mail", que já existia) ou
 // cancelamento com motivo. As operações são as mesmas de antes.
 async function salvar(){
  const f=s.ficha;if(!f||s.busy||!s.decisao)return;
  const cancelar=s.decisao==='CANCELAR',motivo=(s.motivo??'').trim();
  if(cancelar&&!motivo){s.erro='Escreva o motivo do cancelamento.';paint();host?.querySelector('#busp-motivo')?.focus();return;}
  const avisar=s.avisarAluno!==false;
  await gravar(cancelar?'BUSP.PEDIDO.CANCELAR':'BUSP.PEDIDO.EMITIR',cancelar?{id:f.id,versao:f.versao,motivo,avisar}:{id:f.id,versao:f.versao,avisar},cancelar?(avisar?'Solicitação cancelada e aviso colocado na fila de envio.':'Solicitação cancelada sem aviso ao aluno.'):avisar?'Emissão registrada e aviso colocado na fila de envio.':'Emissão registrada sem aviso ao aluno.');
 }
 async function avisarRetirada(){
  const f=s.ficha;if(!f||s.busy)return;
  await gravar('BUSP.PEDIDO.AVISAR',{id:f.id,versao:f.versao,reenviar:Boolean(s.reenviar)||!f.aviso_retirada_em},'Aviso de retirada colocado na fila de envio.');
 }
 return {montar(el,qual){if(host===el&&modo===qual)return;abort?.abort();geracao++;host=el;modo=qual??el?.dataset.buspModo??'aluno';s={modo,busy:false,caso:null,lista:'PENDENTE_ANALISE',aba:'pendentes',termo:''};if(!host)return;abort=new AbortController();const o={signal:abort.signal};if(modo!=='aluno')ligarVisualizadorPorBilhete(host,{api,signal:abort.signal,operacao:()=>modo==='financeiro'?'BUSP.FINANCEIRO.DOCUMENTO_ABRIR':'BUSP.DOCUMENTO.ABRIR',pedido:()=>s.ficha?.id,aoErrar:m=>{s.erro=m;paint();}});
  host.addEventListener('click',e=>{const b=e.target.closest('[data-busp],[data-trt]');if(!b||!host.contains(b)||s.busy||b.disabled)return;const a=b.dataset.busp??(b.dataset.trt==='voltar'?'fechar':b.dataset.trt);
   if(a==='caso'){s.caso=b.dataset.caso;s.ok='';paint();}
   else if(a==='abrir'&&modo==='graduacao'&&!emJanelaSeparada()&&janelaSeparadaAberta()&&!b.closest('[data-ficha-modal]')&&b.dataset.id){avisarOutrasJanelas({tipo:'abrir',servico:'BUSP',id:b.dataset.id});focarJanelaSeparada();}
   else if(a==='abrir')void abrir(b.dataset.id);
   else if(a==='janela'&&s.ficha){const id=s.ficha.id;if(abrirJanelaSeparada(urlJanelaPorId('#/servidor/gerenciador-busp',id)))fechar();else{s.erro='O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.';paint();}}
   else if(a==='fechar'&&emJanelaSeparada())globalThis.close?.();
   else if(a==='fechar')fechar();
   else if(a==='atualizar')void carregar();
   else if(a==='config'){s.busy=true;s.ficha=null;s.erro='';s.ok='';paint();api.operacao('BUSP.CONFIGURACAO.CONSULTAR',{}).then(r=>{s.config=r.resultado;s.busy=false;paint();host?.querySelector('[data-trt-detail]')?.focus();}).catch(err=>{s.erro=erroDe(err);s.busy=false;paint();});}
   else if(a==='salvar')void salvar();
   else if(a==='avisar')void avisarRetirada();
   else if(a==='desistir'){const form=b.closest('form');
   // Cancelar não tem volta pelo portal: pede confirmação (08/12/2026, um clique sem querer cancelou um pedido).
   if(globalThis.confirm&&!globalThis.confirm('Cancelar este pedido da 2ª via do BUSP? Depois de cancelado, para pedir de novo será preciso enviar um novo pedido.'))return;
   s.busy=true;api.operacao('BUSP.ALUNO.CANCELAR',{id:b.dataset.id,versao:Number(b.dataset.versao),declaracao:Boolean(form?.declaracao?.checked)}).then(()=>{s.ok='Pedido cancelado.';s.busy=false;return carregar();}).catch(err=>{s.erro=erroDe(err);s.busy=false;paint();});}
  },o);
  host.addEventListener('input',e=>{const t=e.target;if(t.matches('[data-busp-busca]'))s.termo=t.value;else if(t.name==='busp_motivo')s.motivo=t.value;},o);
  host.addEventListener('change',e=>{const t=e.target;
   if(t.matches('[data-busp-busca]')){s.termo=t.value;s.ficha=null;void carregar();}
   else if(t.matches('[data-busp-filtro]')){if(t.name==='lista')s.lista=t.value;else s.aba=t.value;s.ficha=null;void carregar().then(()=>host?.querySelector(`#${t.id}`)?.focus());}
   else if(t.name==='busp_decisao'){s.decisao=t.value;s.erro='';paint();host.querySelector(t.value==='CANCELAR'?'#busp-motivo':'input[name="busp_decisao"]:checked')?.focus();}
   else if(t.name==='avisar_aluno'){s.avisarAluno=t.checked;paint();host.querySelector('input[name="avisar_aluno"]')?.focus();}
   else if(t.name==='reenviar'){s.reenviar=t.checked;paint();host.querySelector('input[name="reenviar"]')?.focus();}
  },o);
  host.addEventListener('submit',e=>{e.preventDefault();if(e.target.matches('[data-busp-filtros]')){void carregar();return;}void enviar(e.target);},o);
  // Link da Central de notificações (?pedido=<id>): abre a ficha depois da fila.
  // carregar() avança a geração; o que vale é continuar no mesmo espaço.
  const alvo=modo!=='aluno'?pedidoDaRota():null,montado=host,sinal=abort.signal;
  void carregar().then(()=>{if(alvo&&host===montado&&!sinal.aborted&&host?.isConnected){globalThis.history?.replaceState(null,'',semPedidoNaRota());return abrir(alvo);}});
 },operacaoPendente:()=>Boolean(s.busy)};
 async function enviar(form){
  if(form.id==='busp-config'){const f=new FormData(form);s.busy=true;paint();try{s.config=(await api.operacao('BUSP.CONFIGURACAO.SALVAR',{versao:s.config.versao,email_financeiro:String(f.get('email_financeiro')??''),taxa:String(f.get('taxa')??''),local:String(f.get('local')??''),horario:String(f.get('horario')??''),prazo:String(f.get('prazo')??''),dica:String(f.get('dica')??'')})).resultado;s.ok='Configuração salva.';}catch(e){s.erro=erroDe(e);}finally{s.busy=false;paint();}return;}
  if(form.id==='busp-financeiro'){const f=new FormData(form);s.busy=true;paint();try{const recibo=await prepararAnexo(f.get('recibo'),'BUSP_RECIBO');const recolhimento=await prepararAnexo(f.get('recolhimento'),'BUSP_RECOLHIMENTO');const r=await api.operacao('BUSP.FINANCEIRO.CONFIRMAR',{id:s.ficha.id,versao:s.ficha.versao,recibo:resumoDosAnexos([recibo])[0],recolhimento:resumoDosAnexos([recolhimento])[0]});const url=await urlDeEnvio();if(url&&r.devolvido?.bilhetes){await transferirComBilhete({preparado:recibo,bilhete:r.devolvido.bilhetes.recibo,envioUrl:url});await transferirComBilhete({preparado:recolhimento,bilhete:r.devolvido.bilhetes.recolhimento,envioUrl:url});}s.ok='Recolhimento confirmado.';s.ficha=null;await carregar();}catch(e){s.erro=erroDe(e);s.busy=false;paint();}return;}
  if(form.id!=='busp-form')return;
  const f=new FormData(form);s.busy=true;s.erro='';paint();
  try{const dados={id:crypto.randomUUID(),chave_envio:crypto.randomUUID(),nome_informado:s.context.nome,numero_usp_informado:s.context.numero_usp,caso:s.caso,...(s.caso==='PERDA_EXTRAVIO'?{cpf:String(f.get('cpf')??'')}:{}),observacoes:String(f.get('observacoes')??'')};let preparados=[];if(s.caso==='ROUBO_FURTO'){preparados=[await prepararAnexo(f.get('boletim'),'BUSP_BO')];dados.anexos=resumoDosAnexos(preparados);}const r=await api.operacao('BUSP.PEDIDO.ENVIAR',dados);let falhou=false;if(preparados.length)falhou=(await enviarAnexosDoPedido({api,preparados,envioUrl:await urlDeEnvio()})).some(x=>!x.ok);s.ok=(falhou?'O boletim não chegou à sua pasta. Procure o Serviço de Graduação. ':'')+`Pedido registrado. Protocolo: ${r.resultado?.protocolo_curto??''}`;s.caso=null;onDirty?.(false);await carregar();}
  catch(e){s.erro=erroDe(e);s.busy=false;paint();}
 }
}
