import {etiquetaVinculo} from '../ui/vinculo.js';
import { esc } from '../ui/escape.js';
import {montarLoginGoogle} from '../ui/google-login.js';

// Opt-in por build: os demais módulos continuam sendo prévias visuais.
export const trtConfig = {
  api: import.meta.env?.VITE_BANCO_URL ?? '',
  googleClient: import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? '',
};
export const trtAtivo = () => Boolean(trtConfig.api);
// Versão do texto efetivamente exibido neste build, não da resposta remota.
export const DECLARACAO_EXIBIDA = 'TRT-3761-8752-20261128-v1';
export const trtHost = () => '<section data-trt-host aria-label="Trancamento total"><p role="status">Carregando o serviço…</p></section>';
const NORMA = 'https://leginf.usp.br/resolucoes/resolucao-cog-no-3761-de-17-de-dezembro-de1990-copy/';
const data = value => value ? new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}) : '';
const btn = (label,action,extra='') => `<button type="button" class="btn btn-secondary" data-trt="${action}" ${extra}>${label}</button>`;
const msg = {
  SESSAO_AUSENTE:'Entre com sua conta para continuar.', SESSAO_INVALIDA:'Sua sessão terminou. Entre novamente para continuar.', TOKEN_EXPIRADO:'A autenticação expirou. Entre novamente.',
  CONTA_BLOQUEADA:'Esta conta está bloqueada. Procure o Serviço de Graduação.', CONTA_NAO_ADMITIDA:'Esta conta não está habilitada para o serviço.', DOMINIO_NAO_PERMITIDO:'Use uma conta institucional habilitada.',
  CONTA_DE_SETOR:'O pedido deve ser feito pela conta pessoal do aluno.', PERFIL_SEM_OPERACAO:'Sua conta não tem permissão para esta ação.', VINCULO_NAO_CONFIRMADO:'O vínculo desta conta precisa ser confirmado pela equipe.',
  PORTAL_DIVERGENTE:'A sessão pertence ao outro portal. Saia daquela sessão e entre nesta área.',
  MODULO_NAO_HABILITADO:'O formulário ainda não foi habilitado neste ambiente.', OPERACAO_DESCONHECIDA:'O formulário ainda não foi disponibilizado neste ambiente.',
  SERVICO_FECHADO:'O recebimento de pedidos está fechado no momento.', PEDIDO_PENDENTE:'Você já tem um pedido pendente. Confirme abaixo se deseja registrar outro.',
  CADASTRO_DIVERGENTE:'Os dados diferem do cadastro. Atualize a página ou marque que precisa corrigir sua identificação.', DECLARACAO_DESATUALIZADA:'As orientações foram atualizadas. Confira o formulário novamente antes de enviar.',
  IDENTIFICACAO_PENDENTE:'A identificação precisa ser conferida antes de concluir este pedido.', VERSAO_SUPERADA:'Este registro foi alterado por outra pessoa. Atualize os dados antes de salvar.',
  NUMERO_USP_EM_USO:'Este número USP já está cadastrado.', EMAIL_DE_OUTRA_PESSOA:'Este e-mail pertence a outro cadastro.', PASTA_DE_OUTRA_PESSOA:'Esta pasta já está vinculada a outra pessoa.', EMAIL_INSTITUCIONAL_INVALIDO:'Informe um e-mail institucional @usp.br válido.', EMAIL_INVALIDO:'Confira o e-mail alternativo.', EMAIL_REPETIDO:'Os e-mails devem ser diferentes.', CARGO_SETOR_OBRIGATORIO:'Informe o cargo e o setor de cada vínculo de equipe.', INGRESSO_INVALIDO:'Confira o ano de ingresso.', SETOR_INEXISTENTE:'Selecione um setor cadastrado.', MESTRE_PROTEGIDO:'O acesso da administração mestre é protegido.', VINCULO_DE_EQUIPE_OBRIGATORIO:'Esta ação exige vínculo ativo de servidor ou docente.', ESCOPO_INVALIDO:'Confira o setor permitido para este perfil.', PASTA_ID_INVALIDO:'Informe apenas o ID válido da pasta no Drive.',
  ESTADO_NAO_PERMITE:'O pedido já está em outra situação. Atualize os dados.',
};
export function validarTrt(d,ano=new Date().getFullYear(),ensaio=false) {
  const e={};
  if (!d.nome_informado?.trim() || d.nome_informado.length>500)e.nome_informado='Informe seu nome completo (até 500 caracteres).';
  if (!/^[0-9]{1,15}$/.test(d.numero_usp_informado??''))e.numero_usp_informado='Informe seu número USP, apenas com dígitos.';
  if (!ensaio&&(!Number.isInteger(d.ingresso_ano)||d.ingresso_ano<2000||d.ingresso_ano>ano))e.ingresso_ano=`Informe o ano de ingresso entre 2000 e ${ano}.`;
  if (typeof d.email_contato!=='string'||d.email_contato.length>200||d.email_contato.length<6||!/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/.test(d.email_contato))e.email_contato='Informe um e-mail de contato válido (até 200 caracteres).';
  if ((d.justificativa?.length??0)>4000)e.justificativa='Use até 4.000 caracteres na justificativa.';
  if (!d.confirmou)e.confirmou='Confirme a leitura das orientações e a solicitação.';
  return e;
}
export function criarClienteTrt(base,{fetchImpl=globalThis.fetch,novoId=()=>crypto.randomUUID()}={}) {
  const u=new URL(base,globalThis.location?.origin);
  if (u.username||u.password||u.search||u.hash||u.pathname!=='/'||(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))))throw new Error('ENDERECO_INVALIDO');
  async function pedir(path,body,method='POST') {
    let r;
    try { r=await fetchImpl(u.origin+path,{method,credentials:'include',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},...(body===undefined?{}:{body:JSON.stringify(body)})}); }
    catch { const e=new Error('Não foi possível confirmar a resposta. Confira sua conexão.');e.codigo='TRANSPORTE';throw e; }
    if(r.status>=500||r.status===408){const e=new Error('Não foi possível confirmar a resposta. Tente confirmar o mesmo envio.');e.codigo='TRANSPORTE';throw e;}
    let j;try{j=await r.json();}catch{const e=new Error('O serviço devolveu uma resposta inesperada.');e.codigo='TRANSPORTE';throw e;}
    if(!r.ok||j.erro||(j.resposta==='REPETICAO'&&j.registrado!=='SUCESSO')||(j.resposta&&!['SUCESSO','REPETICAO'].includes(j.resposta))){const code=j.motivo??j.erro??'RESPOSTA_INVALIDA';const e=new Error(msg[code]??'Não foi possível concluir. Confira os campos ou tente novamente mais tarde.');e.codigo=code;throw e;}
    return j;
  }
  return {
    operacao:(codigo,dados={},execucao_id=novoId())=>pedir('/api/operacoes/'+codigo,{execucao_id,dados}),
    conta:()=>pedir('/api/sessao/consultar',{}),
    entrar:async credencial=>{const r=await pedir('/api/sessao',{credencial});globalThis.dispatchEvent?.(new Event('gradip-sessao-iniciada'));return r;}, sair:async()=>{let r;try{r=await pedir('/api/sessao',undefined,'DELETE');}catch(e){if(!['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo))throw e;r={resposta:'SUCESSO'};}globalThis.dispatchEvent?.(new Event('gradip-sessao-encerrada'));return r;},
    intencao:dados=>({execucao_id:novoId(),dados:{...dados,id:novoId(),chave_envio:novoId()}}),
  };
}

function field(name,label,value,{type='text',max=200,required=true,readOnly=false,hint='',error=''}={}) {
  return `<label class="field" for="trt-${name}"><span>${label}${required?' *':''}</span><input id="trt-${name}" name="${name}" type="${type}" value="${esc(value??'')}" maxlength="${max}" ${required?'required':''} ${readOnly?'readonly':''} ${name==='numero_usp_informado'||name==='ingresso_ano'?'inputmode="numeric"':''} aria-invalid="${Boolean(error)}" aria-describedby="trt-hint-${name} trt-error-${name}"><small id="trt-hint-${name}">${hint}</small><small class="trt-field-error" id="trt-error-${name}">${esc(error)}</small></label>`;
}
export function renderTrt(s,modo='aluno') {
  if(s.carregando)return '<p role="status">Carregando o serviço…</p>';
  const warning=s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-trt-error>${esc(s.erro)}</div>`:'';
  if(!s.context)return `${warning}<section class="panel"><h2>${s.autenticada?'Acesso ao serviço':modo==='aluno'?'Entre para solicitar o trancamento total':'Acesso da equipe'}</h2>${s.autenticada?'<p>Você está conectado. Use o menu da conta no cabeçalho para consultar sua identificação ou sair.</p>':'<p>Use sua conta Google habilitada no GRADIP.</p><div data-trt-google></div><p data-trt-login-status role="status"></p>'}${s.configuracaoIncompleta?'<p>O acesso ainda não foi configurado para este ambiente.</p>':''}${btn('Tentar carregar novamente','carregar')}</section>`;
  const c=s.context,logout='';
  if(modo==='equipe'){
    const f=s.ficha;
    const rows=(c.pedidos??[]).map(p=>`<tr><td><code title="${esc(p.id)}">${esc(p.id.slice(0,8))}</code></td><td>${esc(p.nome)}</td><td>${esc(p.numero_usp??'')}</td><td>${esc(data(p.recebido_em))}</td><td>${esc(p.identificacao)}</td><td>${btn('Abrir pedido','abrir',`data-id="${esc(p.id)}"`)}</td></tr>`).join('');
    return `${warning}<section class="panel"><h2>Pedidos de trancamento total</h2><label class="field"><span>Situação</span><select data-trt-filter><option value="PENDENTE" ${s.filtro==='PENDENTE'?'selected':''}>Pendentes</option><option value="CONCLUIDO" ${s.filtro==='CONCLUIDO'?'selected':''}>Concluídos</option></select></label><p role="status">${esc(c.total)} pedido(s); página ${(s.pagina??0)+1}.</p><div class="table-scroll"><table><caption>Pedidos da equipe</caption><thead><tr><th>Referência</th><th>Nome</th><th>Número USP</th><th>Recebido em</th><th>Identificação</th><th>Ação</th></tr></thead><tbody>${rows}</tbody></table></div>${!rows?'<p>Nenhum pedido nesta situação.</p>':''}${btn('Anterior','anterior',s.pagina?'':'disabled')}${btn('Próxima','proxima',((s.pagina+1)*50<c.total)?'':'disabled')}</section>${f?`<section class="panel" tabindex="-1" data-trt-detail><h2>Pedido de ${esc(f.nome)}</h2><dl><dt>Referência</dt><dd>${esc(f.id)}</dd><dt>Situação</dt><dd>${esc(f.estado)}</dd><dt>Identificação</dt><dd>${esc(f.identificacao)}</dd><dt>Número USP</dt><dd>${esc(f.numero_usp)}</dd><dt>Contato</dt><dd>${esc(f.email_contato)}</dd><dt>Ingresso</dt><dd>${esc(f.ingresso_ano)}</dd><dt>Recebido em</dt><dd>${esc(data(f.recebido_em))}</dd><dt>Justificativa (acesso restrito)</dt><dd class="trt-justificativa">${esc(f.justificativa??'Não informada.')}</dd></dl><p>Concluir registra o atendimento no GRADIP. A efetivação acadêmica segue o procedimento da equipe.</p>${btn('Atualizar pedido','abrir',`data-id="${esc(f.id)}"`)}${c.editar===0?'':btn(f.estado==='PENDENTE'?'Registrar conclusão':'Reabrir pedido','mudar',s.busy||f.identificacao!=='CONFIRMADA'?'disabled':'')}</section>`:''}`;
  }
  if(s.recibo){const r=s.recibo;return `${warning}<section class="panel" data-trt-receipt tabindex="-1"><h2>Pedido de trancamento total recebido</h2><p>Seu pedido foi registrado e aguarda análise do Serviço de Graduação.</p><dl><dt>${r.protocolo?'Protocolo':'Identificador do pedido'}</dt><dd class="trt-reference">${esc(r.protocolo??r.id)}</dd><dt>Recebido em</dt><dd>${esc(data(r.recebido_em))}</dd><dt>Situação</dt><dd>Pendente de atendimento</dd></dl>${c.ensaio?'<p>Ensaio registrado; nenhum e-mail será enviado e nenhum ato acadêmico será executado.</p>':'<p>A confirmação por e-mail será processada separadamente. Este registro não depende da entrega da mensagem.</p>'}<p>O envio do requerimento não efetiva automaticamente o trancamento da matrícula.</p><div class="trt-actions">${btn('Imprimir comprovante','imprimir')}${btn('Ver meus pedidos','pedidos')}${logout}</div></section>`;}
  const d=s.draft,e=s.erros??{},locked=Boolean(s.incerto||s.busy);
  const dadosObrigatorios=['nome_informado','numero_usp_informado',...(c.ensaio?[]:['ingresso_ano']),'email_contato'];
  const corrigindo=Boolean(d.divergencia||dadosObrigatorios.some(k=>!d[k]||e[k]));
  const resumo=[[c.ensaio?'Solicitante':'Aluno',d.nome_informado||'Identificação a completar'],['Número USP',d.numero_usp_informado||'A informar'],['Ingresso',c.ensaio?'Não se aplica ao ensaio':d.ingresso_ano||'A informar'],['E-mail de contato',d.email_contato||c.email]];
  const own=(c.pedidos??[]).map(p=>`<li><div><strong>${p.protocolo?'Protocolo '+esc(p.protocolo):'Pedido '+esc(p.id.slice(0,8))}</strong><span>${esc(data(p.recebido_em))}</span></div><span class="trt-history-status">${esc(p.situacao)}</span></li>`).join('');
  return `${warning}${c.ensaio?'<p class="notice notice-info" role="status">Ensaio de apresentação com sua identificação real. Não é um pedido acadêmico e não envia e-mail.</p>':''}
    ${!c.aberto?'<div class="notice notice-warning" role="status">O recebimento de novos pedidos está fechado no momento. Você pode consultar seus pedidos abaixo.</div>':''}
    <form id="trt-form" novalidate aria-busy="${Boolean(s.busy)}"><fieldset class="trt-fieldset" ${locked||!c.aberto?'disabled':''}><legend class="trt-form-title">Solicitação de trancamento total de matrícula</legend>
      <section class="panel trt-request"><p class="trt-kicker">O QUE VOCÊ ESTÁ SOLICITANDO</p><h2>Trancamento total de matrícula</h2><p>Este requerimento será encaminhado ao Serviço de Graduação para análise.</p><dl class="trt-scope"><div><dt>Abrangência do pedido</dt><dd>Todas as disciplinas em que você está matriculado</dd></div><div><dt>A partir de</dt><dd>Semestre vigente</dd></div></dl><p class="trt-guidance">O trancamento total interrompe as atividades em todas as disciplinas em que você está matriculado. O requerimento pode ser apresentado durante o ano e será analisado pela equipe competente.</p><p class="trt-guidance">Consulte os limites de afastamento, créditos e frequência na <a href="${NORMA}" target="_blank" rel="noopener noreferrer">Resolução CoG 3761/1990 consolidada, incluindo a alteração de 2025</a>.</p></section>
      <section class="panel trt-applicant"><h2>Quem está solicitando</h2><p class="trt-section-hint">Dados carregados do seu cadastro para identificar este pedido.</p><dl class="trt-applicant-summary">${resumo.map(([label,value])=>`<div><dt>${label==='Aluno'?etiquetaVinculo('ALUNO'):esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
        <details class="trt-corrections" ${corrigindo?'open':''}><summary>Corrigir identificação ou contato deste pedido</summary><p>Use esta opção se algum dado estiver incorreto ou se preferir outro e-mail para contato.</p><div class="field-grid">${field('nome_informado','Nome completo',d.nome_informado,{max:500,readOnly:Boolean(c.nome&&!d.divergencia),error:e.nome_informado})}${field('numero_usp_informado','Número USP',d.numero_usp_informado,{max:15,readOnly:Boolean(c.numero_usp&&!d.divergencia),error:e.numero_usp_informado})}${c.ensaio?'':field('ingresso_ano','Ano de ingresso',d.ingresso_ano,{max:4,error:e.ingresso_ano})}${field('email_contato','E-mail para contato',d.email_contato,{type:'email',error:e.email_contato,hint:'Endereço para contato sobre este pedido de trancamento.'})}</div>${c.nome?`<label class="trt-check"><input name="divergencia" type="checkbox" ${d.divergencia?'checked':''}> Preciso corrigir meu nome ou número USP neste pedido.</label><p>Essas informações serão conferidas pela equipe e não alteram seu cadastro automaticamente.</p>`:''}</details>
      </section>
      <section class="panel"><div class="trt-section-heading"><h2>Motivo do trancamento</h2><span class="trt-optional">Opcional</span></div><p class="trt-section-hint">Se desejar, explique o motivo do pedido ou acrescente informações para a análise da equipe.</p><label class="field" for="trt-justificativa"><span>Justificativa do pedido de trancamento</span><textarea name="justificativa" id="trt-justificativa" maxlength="4000" rows="4" placeholder="Escreva aqui, se desejar…" aria-describedby="trt-justificativa-hint trt-counter">${esc(d.justificativa??'')}</textarea></label><p id="trt-justificativa-hint" class="trt-section-hint">A justificativa é opcional neste formulário. Quando aplicável, a equipe poderá solicitar complementação. Evite dados sensíveis que não sejam necessários; o texto fica restrito à equipe e não é incluído no e-mail de recibo.</p><p id="trt-counter" class="trt-counter" data-trt-counter>${(d.justificativa??'').length} de 4.000 caracteres</p></section>
      <section class="panel trt-confirmation"><h2>Confirme seu pedido de trancamento</h2><label class="trt-check"><input type="checkbox" name="confirmou" ${d.confirmou?'checked':''} aria-describedby="trt-error-confirmou"> Li as orientações e solicito o trancamento total de matrícula a partir do semestre vigente.</label><p id="trt-error-confirmou" class="trt-field-error">${esc(e.confirmou??'')}</p>${c.pendente?`<div class="notice notice-warning"><p>Já existe um pedido de trancamento total pendente nesta conta.</p><label class="trt-check"><input type="checkbox" name="ciente_pendente" ${d.ciente_pendente?'checked':''}> Estou ciente e desejo enviar outro pedido.</label></div>`:''}<div class="trt-submit"><p>Após o envio, você receberá um comprovante na tela e poderá acompanhar o pedido neste portal.</p><button class="btn btn-primary" type="submit">${s.busy?'Enviando pedido…':'Enviar pedido de trancamento total'}</button></div></section>
    </fieldset></form>
    ${s.incerto?`<section class="notice notice-warning"><p>A resposta do envio não foi confirmada. O pedido pode ter sido recebido. A tentativa abaixo usa a mesma referência para evitar duplicação.</p>${btn('Confirmar o mesmo envio','repetir',s.busy?'disabled':'')}</section>`:''}
    <section class="panel"><h2>Meus pedidos de trancamento total</h2>${own?`<ul class="trt-history">${own}</ul>`:'<p>Você ainda não tem pedidos de trancamento registrados.</p>'}<p class="trt-section-hint">São mostrados até 20 pedidos recentes desta conta.</p>${btn('Atualizar meus pedidos','carregar',locked?'disabled':'')} <a class="btn btn-secondary" href="#/aluno/meus-pedidos">Acompanhar todos os meus pedidos</a></section>`;
}

export function criarControleTrt({config=trtConfig,onDirty=()=>{}}={}) {
  const api=config.api?criarClienteTrt(config.api):null;
  let host,modo,abort,geracao=0;
  let s={carregando:true,draft:{},filtro:'PENDENTE',pagina:0};
  globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;s={carregando:false,draft:{},filtro:'PENDENTE',pagina:0};onDirty(false);paint();});
  function paint(){if(host?.isConnected){host.innerHTML=renderTrt(s,modo);if(!s.context&&!s.carregando&&!s.autenticada)void loginButton();}}
  async function loginButton(){const target=host?.querySelector('[data-trt-google]'),stamp=geracao;if(!target)return;
    await montarLoginGoogle(target,config.googleClient,async credential=>{try{await api.entrar(credential);if(stamp!==geracao)return;s.autenticada=true;await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);
  }
  async function carregar(){const stamp=geracao;s.carregando=true;s.erro='';paint();
    try{const {resultado:c}=await api.operacao(modo==='aluno'?'TRT.FORMULARIO.CONSULTAR':'TRT.PEDIDOS.LISTAR',modo==='aluno'?{}:{estado:s.filtro,pagina:s.pagina});if(stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(modo==='aluno'){
        if(c.declaracao_versao!==DECLARACAO_EXIBIDA){c.aberto=0;s.erro='As orientações foram atualizadas. Recarregue esta página para lê-las antes de enviar.';}
        if(s.donoRascunho&&s.donoRascunho!==c.email){s.draft={};s.intencao=null;s.incerto=false;s.recibo=null;onDirty(false);}
        s.donoRascunho=c.email;
        s.draft={nome_informado:c.nome??'',numero_usp_informado:c.numero_usp??'',email_contato:c.email??'',ingresso_ano:c.ingresso_ano??'',...s.draft};
      }
      s.context=c;s.autenticada=true;
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo)){s.context=null;s.autenticada=false;}else if(['MODULO_NAO_HABILITADO','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO'].includes(e.codigo))s.autenticada=true;else if(e.codigo==='CONTA_NAO_ADMITIDA'){try{await api.conta();s.autenticada=true;}catch{s.autenticada=false;}}}
    finally{if(stamp===geracao){s.carregando=false;paint();}}
  }
  async function enviar(repetir=false){if(s.busy||(!repetir&&s.incerto))return;
    if(!repetir){const dados={...s.draft,ingresso_ano:s.context.ensaio?null:Number(s.draft.ingresso_ano),declaracao_versao:DECLARACAO_EXIBIDA};s.erros=validarTrt(dados,s.context.ano_atual,Boolean(s.context.ensaio));
      if(s.context.pendente&&!dados.ciente_pendente)s.erros.ciente_pendente='Confirme que deseja registrar outro pedido pendente.';
      if(Object.keys(s.erros).length){s.erro=Object.values(s.erros).join(' ');paint();host.querySelector('[data-trt-error]')?.focus();return;}
      s.intencao=api.intencao(dados);
    }
    const stamp=geracao;s.busy=true;s.erro='';paint();
    try{const i=s.intencao;const {resultado:r}=await api.operacao('TRT.PEDIDO.ENVIAR',i.dados,i.execucao_id);
      if(stamp!==geracao)return;if(!r||r.id!==i.dados.id)throw Object.assign(new Error('A confirmação recebida precisa ser conferida. Tente confirmar o mesmo envio.'),{codigo:'TRANSPORTE'});
      s.recibo=r;s.incerto=false;s.draft={};s.intencao=null;onDirty(false);
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;s.incerto=e.codigo==='TRANSPORTE';if(e.codigo==='PEDIDO_PENDENTE')s.context.pendente=true;
      if(['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo)){s.context=null;s.autenticada=false;}
    }finally{if(stamp===geracao){s.busy=false;paint();host.querySelector('[data-trt-receipt], [data-trt-error]')?.focus();}}
  }
  async function acao(event){const b=event.target.closest('[data-trt]');if(!b||b.disabled||s.busy)return;const a=b.dataset.trt;
    if(a==='carregar'){await carregar();return;}if(a==='repetir'){await enviar(true);return;}
    if(a==='pedidos'){globalThis.location.hash='#/aluno/meus-pedidos';return;}
    if(a==='imprimir'){globalThis.print();return;}
    if(a==='sair'){if(s.busy)return;try{await api.sair();s={carregando:false,draft:{},filtro:'PENDENTE',pagina:0};onDirty(false);globalThis.google?.accounts?.id?.disableAutoSelect();paint();}catch(e){s.erro='Não foi possível confirmar a saída. Tente sair novamente.';paint();}return;}
    if(a==='anterior'||a==='proxima'){s.pagina+=a==='anterior'?-1:1;await carregar();return;}
    const stamp=geracao;
    try{if(a==='abrir'){const r=await api.operacao('TRT.PEDIDO.ABRIR',{id:b.dataset.id});if(stamp!==geracao)return;s.ficha=r.resultado;}
      if(a==='mudar'&&s.ficha&&!s.busy){s.busy=true;paint();const f=s.ficha;await api.operacao('TRT.PEDIDO.'+(f.estado==='PENDENTE'?'CONCLUIR':'REABRIR'),{id:f.id,versao:f.versao});if(stamp!==geracao)return;s.ficha=null;await carregar();}
    }catch(e){if(stamp===geracao)s.erro=e.message;}finally{if(stamp===geracao){s.busy=false;paint();host.querySelector('[data-trt-detail], [data-trt-error]')?.focus();}}
  }
  return {
    operacaoPendente:()=>Boolean(s.busy||s.incerto),
    montar(element,novoModo='aluno',filtroInicial=null){
      if(element===host&&modo===novoModo)return;
      const mudouModo=modo&&modo!==novoModo;
      abort?.abort();geracao++;host=element;modo=novoModo;
      if(mudouModo){s={carregando:true,draft:{},filtro:'PENDENTE',pagina:0};onDirty(false);}
      if(!host){s={carregando:true,draft:{},filtro:'PENDENTE',pagina:0};return;}
      if(modo==='equipe'){s.filtro=['PENDENTE','CONCLUIDO'].includes(filtroInicial)?filtroInicial:'PENDENTE';s.pagina=0;s.ficha=null;}
      abort=new AbortController();const options={signal:abort.signal};
      host.addEventListener('click',event=>{void acao(event);},options);
      host.addEventListener('submit',event=>{if(event.target.id==='trt-form'){event.preventDefault();void enviar();}},options);
      host.addEventListener('input',event=>{const t=event.target;if(!t.name)return;s.draft[t.name]=t.type==='checkbox'?t.checked:t.value;onDirty(true);
        if(t.name==='justificativa')host.querySelector('[data-trt-counter]').textContent=t.value.length+' de 4.000 caracteres';},options);
      host.addEventListener('change',event=>{const t=event.target;if(t.matches('[data-trt-filter]')){s.filtro=t.value;s.pagina=0;s.ficha=null;globalThis.history?.replaceState(null,'','#/servidor/gerenciador-trancamento?estado='+s.filtro);void carregar();return;}
        if(t.name==='divergencia')for(const name of ['nome_informado','numero_usp_informado']){const el=host.querySelector(`[name="${name}"]`);el.readOnly=!t.checked&&Boolean(s.context[name==='nome_informado'?'nome':'numero_usp']);}
      },options);
      void carregar();
    },
  };
}
