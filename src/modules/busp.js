import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {pedidoDaRota,semPedidoNaRota} from './gerenciador-rota.js';
import {nuspCopiavel} from '../ui/copiar.js';
import {esc} from '../ui/escape.js';
import {CASOS,LISTAS_GRADUACAO,protocoloCurto} from '../../shared/busp.mjs';
import {ENCAIXES_CONTABILIDADE,funcionalidadesDe} from '../../shared/portal-acessos.mjs';
import {prepararAnexo,resumoDosAnexos,enviarAnexosDoPedido,transferirComBilhete,urlDeEnvio,renderAnexosDoPedido,ligarVisualizadorPorBilhete} from './anexos.js';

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

export function renderAreaContabilidade(permissoes){
 const funcs=funcionalidadesDe(permissoes??{}).filter(f=>f.secao==='contabilidade');
 const itens=funcs.length?funcs:[{id:'painel-financeiro',nome:'Painel do BUSP (Contabilidade)'}];
 return `<section class="panel" aria-label="Área da Contabilidade"><header class="panel-head"><div><h2>Área da Contabilidade</h2><p>Serviço Técnico de Apoio Financeiro. As pessoas entram com a conta Google do portal. O administrador do GRADIP concede cada funcionalidade.</p></div></header><div class="module-grid">${itens.map(f=>`<a class="module-tile" href="#/servidor/${esc(f.id)}"><strong>${esc(f.nome)}</strong><small>Funcionalidade liberada para esta conta</small><span class="go">Abrir →</span></a>`).join('')}</div><h3>Próximas funcionalidades desta área</h3><ul>${ENCAIXES_CONTABILIDADE.map(e=>`<li>${esc(e.nome)} — ainda não disponível</li>`).join('')}</ul></section>`;
}

export function renderBusp(s){
 const aviso=s.erro?`<p class="notice notice-warning" role="alert">${esc(msg[s.erro]??s.erro)}</p>`:'';
 const ok=s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:'';
 if(s.modo==='area')return aviso+renderAreaContabilidade(s.acesso);
 if(!s.context&&s.modo==='aluno')return `${aviso}<section class="panel"><h2>2ª via do BUSP</h2><p>Entre com sua conta para consultar o período e registrar um pedido.</p>${btn('Tentar novamente','atualizar')}</section>`;
 if(s.modo==='aluno')return aviso+ok+renderAluno(s);
 if(s.modo==='financeiro')return aviso+ok+renderFinanceiro(s);
 return aviso+ok+renderGraduacao(s);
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
function renderGraduacao(s){
 const c=s.context??{pedidos:[]};
 const abas=LISTAS_GRADUACAO.map(([k,n])=>`<button type="button" class="btn ${s.lista===k?'btn-primary':'btn-secondary'}" data-busp="lista" data-lista="${k}">${n}</button>`).join(' ');
 const linhas=(c.pedidos??[]).map(p=>`<li class="pedido-card"><div><strong>${esc(p.protocolo)}</strong> ${esc(p.nome??'')} <small>${nuspCopiavel(p.numero_usp)} · ${esc(CASOS[p.caso]??p.caso)} · ${esc(data(p.recebido_em))}</small></div>${btn('Abrir','abrir',`data-id="${esc(p.id)}"`)}</li>`).join('');
 const f=s.ficha;
 const ficha=f?`<section class="panel"><h3>Pedido ${esc(f.protocolo)}</h3><p>${esc(f.nome)} · USP ${nuspCopiavel(f.numero_usp)} · ${esc(f.email??'')}</p><p>${f.cpf?`CPF ${esc(f.cpf)} · `:''}${esc(f.situacao)}</p>${f.observacoes?`<p>${esc(f.observacoes)}</p>`:''}${f.motivo_cancelamento?`<p>Motivo do cancelamento: ${esc(f.motivo_cancelamento)}</p>`:''}${f.aviso_financeiro===0?'<p class="notice notice-warning">O aviso à Contabilidade não foi enviado. Confira o e-mail em configuração.</p>':''}${renderAnexosDoPedido(f.anexos)}${f.estado==='PENDENTE_ANALISE'||f.estado==='PENDENTE_EMISSAO'?`<form data-busp-emitir><label class="trt-check"><input type="checkbox" name="avisar" checked> Avisar o aluno por e-mail</label>${btn('Marcar como emitido','emitir')}</form>`:''}${['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO','PENDENTE_EMISSAO'].includes(f.estado)?`<form data-busp-cancelar><label class="field"><span>Motivo do cancelamento</span><input name="motivo" maxlength="1000" required></label>${btn('Cancelar solicitação','cancelar')}</form>`:''}${f.estado==='EMITIDO'?`<form data-busp-avisar>${f.aviso_retirada_em?'<label class="trt-check"><input type="checkbox" name="reenviar"> Confirmo o reenvio</label>':''}${btn(f.aviso_retirada_em?'Reenviar aviso':'Avisar aluno','avisar')}</form>`:''}${btn('Voltar','fechar')}</section>`:'';
 return `<section class="panel"><header class="panel-head"><div><h2>Gerenciador da 2ª via do BUSP</h2><p>A emissão no Júpiter é feita fora da plataforma. Aqui só se registra.</p></div>${btn('Atualizar','atualizar')}${btn('Configuração','config')}</header><div class="pes-actions">${abas}</div><label class="field"><span>Buscar protocolo, nome ou número USP</span><input data-busp-busca value="${esc(s.termo??'')}" maxlength="100"></label><ul>${linhas||'<li>Nenhum pedido nesta lista.</li>'}</ul></section>${ficha}${s.config?renderConfig(s):''}`;
}
function renderConfig(s){
 const c=s.config;
 return `<form id="busp-config" class="panel"><h3>Textos do pedido</h3><p>Uma fonte só. A taxa vale para perda ou extravio. Roubo ou furto com boletim que menciona o BUSP é isento. A dica da catraca fica vazia até a Graduação definir o texto.</p><div class="field-grid">${campo('email_financeiro','E-mail do Serviço Técnico de Apoio Financeiro',c.email_financeiro,'email')}${campo('taxa','Taxa de perda ou extravio',c.taxa)}${campo('local','Balcão',c.local)}${campo('horario','Horário',c.horario)}${campo('prazo','Prazo',c.prazo)}${campo('dica','Dica da catraca',c.dica)}</div><button class="btn btn-primary" type="submit">Salvar configuração</button></form>`;
}
function renderFinanceiro(s){
 const c=s.context??{pedidos:[]};
 const abas=[['pendentes','Pendentes'],['processados','Já processados']].map(([k,n])=>`<button type="button" class="btn ${s.aba===k?'btn-primary':'btn-secondary'}" data-busp="aba" data-aba="${k}">${n}</button>`).join(' ');
 const linhas=(c.pedidos??[]).map(p=>`<li class="pedido-card"><div><strong>${esc(p.protocolo)}</strong> ${esc(p.nome??'')} <small>USP ${nuspCopiavel(p.numero_usp)} · ${esc(data(p.recebido_em))}</small>${p.cancelado_pelo_aluno?' <span class="state state-warning">cancelado pelo aluno</span>':''}</div>${btn('Abrir','abrir',`data-id="${esc(p.id)}"`)}</li>`).join('');
 const f=s.ficha;
 const ficha=f?`<form id="busp-financeiro" class="panel"><h3>Pedido ${esc(f.protocolo)}</h3><p>${esc(f.nome)} · USP ${nuspCopiavel(f.numero_usp)} · ${esc(f.email??'')}</p><p>CPF ${esc(f.cpf??'')}</p>${f.observacoes?`<p>${esc(f.observacoes)}</p>`:''}<p>O Serviço Técnico de Apoio Financeiro envia o Pix por fora do sistema. Depois do pagamento, anexe o recibo e o recolhimento. Os arquivos ficam na pasta do aluno. O portal não devolve valor.</p>${f.cancelado_pelo_aluno?'<p class="notice notice-warning">Cancelado pelo aluno. Se o pagamento foi identificado, confirmar reativa o pedido. Não há devolução pelo portal.</p>':''}${f.estado==='AGUARDANDO_FINANCEIRO'||f.cancelado_pelo_aluno?`<label class="field"><span>Recibo</span><input name="recibo" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><label class="field"><span>Recolhimento</span><input name="recolhimento" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><button class="btn btn-primary" type="submit" ${s.busy?'disabled':''}>${f.cancelado_pelo_aluno?'Confirmar e reativar':'Confirmar recolhimento'}</button>`:'<p>Recolhimento já confirmado.</p>'}${btn('Voltar','fechar')}</form>`:'';
 return `<section class="panel"><header class="panel-head"><div><h2>Painel do BUSP (Contabilidade)</h2><p>Somente perda ou extravio. A conta Google precisa da permissão concedida pelo administrador.</p></div>${btn('Atualizar','atualizar')}</header><div class="pes-actions">${abas}</div><ul>${linhas||'<li>Nenhum pedido nesta lista.</li>'}</ul></section>${ficha}`;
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
  }catch(e){if(stamp===geracao)s.erro=e.codigo??e.message;}
  finally{if(stamp===geracao){s.busy=false;paint();}}
 }
 async function abrir(id){
  s.busy=true;paint();
  try{s.ficha=(await api.operacao(modo==='financeiro'?'BUSP.FINANCEIRO.ABRIR':'BUSP.PEDIDO.ABRIR',{id})).resultado;s.ok='';}
  catch(e){s.erro=e.codigo??e.message;}
  finally{s.busy=false;paint();}
 }
 return {montar(el,qual){if(host===el&&modo===qual)return;abort?.abort();geracao++;host=el;modo=qual??el?.dataset.buspModo??'aluno';s={modo,busy:false,caso:null,lista:'PENDENTE_ANALISE',aba:'pendentes',termo:''};if(!host)return;abort=new AbortController();const o={signal:abort.signal};if(modo!=='aluno')ligarVisualizadorPorBilhete(host,{api,signal:abort.signal,operacao:()=>modo==='financeiro'?'BUSP.FINANCEIRO.DOCUMENTO_ABRIR':'BUSP.DOCUMENTO.ABRIR',pedido:()=>s.ficha?.id,aoErrar:m=>{s.erro=m;paint();}});
  host.addEventListener('click',e=>{const b=e.target.closest('[data-busp]');if(!b||s.busy)return;const a=b.dataset.busp;if(a==='caso'){s.caso=b.dataset.caso;s.ok='';paint();}else if(a==='lista'){s.lista=b.dataset.lista;s.ficha=null;void carregar();}else if(a==='aba'){s.aba=b.dataset.aba;s.ficha=null;void carregar();}else if(a==='abrir')void abrir(b.dataset.id);else if(a==='fechar'){s.ficha=null;paint();}else if(a==='atualizar')void carregar();else if(a==='config'){s.busy=true;api.operacao('BUSP.CONFIGURACAO.CONSULTAR',{}).then(r=>{s.config=r.resultado;s.busy=false;paint();}).catch(err=>{s.erro=err.codigo??err.message;s.busy=false;paint();});}else if(a==='desistir'){const form=b.closest('form');
   // Cancelar não tem volta pelo portal: pede confirmação (08/12/2026, um clique sem querer cancelou um pedido).
   if(globalThis.confirm&&!globalThis.confirm('Cancelar este pedido da 2ª via do BUSP? Depois de cancelado, para pedir de novo será preciso enviar um novo pedido.'))return;
   s.busy=true;api.operacao('BUSP.ALUNO.CANCELAR',{id:b.dataset.id,versao:Number(b.dataset.versao),declaracao:Boolean(form?.declaracao?.checked)}).then(()=>{s.ok='Pedido cancelado.';s.busy=false;return carregar();}).catch(err=>{s.erro=err.codigo??err.message;s.busy=false;paint();});}else if(a==='emitir'||a==='cancelar'||a==='avisar'){const form=b.closest('form');const f=s.ficha;const dados={id:f.id,versao:f.versao};if(a==='emitir')dados.avisar=form?.avisar?.checked??true;if(a==='cancelar')dados.motivo=form?.motivo?.value??'';if(a==='avisar')dados.reenviar=Boolean(form?.reenviar?.checked)||!f.aviso_retirada_em;s.busy=true;api.operacao(a==='emitir'?'BUSP.PEDIDO.EMITIR':a==='cancelar'?'BUSP.PEDIDO.CANCELAR':'BUSP.PEDIDO.AVISAR',dados).then(()=>{s.ok='Registro gravado.';s.ficha=null;s.busy=false;return carregar();}).catch(err=>{s.erro=err.codigo??err.message;s.busy=false;paint();});}},o);
  host.addEventListener('input',e=>{if(e.target.dataset.buspBusca!=null||e.target.matches('[data-busp-busca]')){s.termo=e.target.value;}},o);
  host.addEventListener('change',e=>{if(e.target.matches('[data-busp-busca]'))void carregar();},o);
  host.addEventListener('submit',e=>{e.preventDefault();void enviar(e.target);},o);
  // Link da Central de notificações (?pedido=<id>): abre a ficha depois da fila.
  const alvo=modo==='graduacao'?pedidoDaRota():null,stamp=geracao;
  if(modo!=='area')void carregar().then(()=>{if(alvo&&stamp===geracao&&host?.isConnected){globalThis.history?.replaceState(null,'',semPedidoNaRota());return abrir(alvo);}});else paint();
 },operacaoPendente:()=>Boolean(s.busy)};
 async function enviar(form){
  if(form.id==='busp-config'){const f=new FormData(form);s.busy=true;paint();try{s.config=(await api.operacao('BUSP.CONFIGURACAO.SALVAR',{versao:s.config.versao,email_financeiro:String(f.get('email_financeiro')??''),taxa:String(f.get('taxa')??''),local:String(f.get('local')??''),horario:String(f.get('horario')??''),prazo:String(f.get('prazo')??''),dica:String(f.get('dica')??'')})).resultado;s.ok='Configuração salva.';}catch(e){s.erro=e.codigo??e.message;}finally{s.busy=false;paint();}return;}
  if(form.id==='busp-financeiro'){const f=new FormData(form);s.busy=true;paint();try{const recibo=await prepararAnexo(f.get('recibo'),'BUSP_RECIBO');const recolhimento=await prepararAnexo(f.get('recolhimento'),'BUSP_RECOLHIMENTO');const r=await api.operacao('BUSP.FINANCEIRO.CONFIRMAR',{id:s.ficha.id,versao:s.ficha.versao,recibo:resumoDosAnexos([recibo])[0],recolhimento:resumoDosAnexos([recolhimento])[0]});const url=await urlDeEnvio();if(url&&r.devolvido?.bilhetes){await transferirComBilhete({preparado:recibo,bilhete:r.devolvido.bilhetes.recibo,envioUrl:url});await transferirComBilhete({preparado:recolhimento,bilhete:r.devolvido.bilhetes.recolhimento,envioUrl:url});}s.ok='Recolhimento confirmado.';s.ficha=null;await carregar();}catch(e){s.erro=e.codigo??e.message;s.busy=false;paint();}return;}
  if(form.id!=='busp-form')return;
  const f=new FormData(form);s.busy=true;s.erro='';paint();
  try{const dados={id:crypto.randomUUID(),chave_envio:crypto.randomUUID(),nome_informado:s.context.nome,numero_usp_informado:s.context.numero_usp,caso:s.caso,...(s.caso==='PERDA_EXTRAVIO'?{cpf:String(f.get('cpf')??'')}:{}),observacoes:String(f.get('observacoes')??'')};let preparados=[];if(s.caso==='ROUBO_FURTO'){preparados=[await prepararAnexo(f.get('boletim'),'BUSP_BO')];dados.anexos=resumoDosAnexos(preparados);}const r=await api.operacao('BUSP.PEDIDO.ENVIAR',dados);let falhou=false;if(preparados.length)falhou=(await enviarAnexosDoPedido({api,preparados,envioUrl:await urlDeEnvio()})).some(x=>!x.ok);s.ok=(falhou?'O boletim não chegou à sua pasta. Procure o Serviço de Graduação. ':'')+`Pedido registrado. Protocolo: ${r.resultado?.protocolo_curto??''}`;s.caso=null;onDirty?.(false);await carregar();}
  catch(e){s.erro=e.codigo??e.message;s.busy=false;paint();}
 }
}
