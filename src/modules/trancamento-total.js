import {etiquetaVinculo} from '../ui/vinculo.js';
import {abrirPedido,aposCarregarFila} from './gerenciador-rota.js';
import { esc } from '../ui/escape.js';
import {extrasDaOperacao} from './filas-estado.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {renderGerenciadorTrt,renderFilaTrt,renderFichaTrt,renderAvisosTrt,renderGuiaTrt,ROTA_TRT} from '../ui/trt-gerenciador.js';
import {emJanelaSeparada,urlJanelaPedido,abrirJanelaSeparada,janelaSeparadaAberta,focarJanelaSeparada,avisarOutrasJanelas,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {validarPeriodoTrt} from '../../shared/trt-filtros.mjs';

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
  CONTA_BLOQUEADA:'Esta conta está bloqueada. Procure o Serviço de Graduação.', CONTA_NAO_ADMITIDA:'Esta conta não está habilitada para o serviço.', ALUNO_NAO_CADASTRADO:'Você não está cadastrado na base de dados de alunos do IPUSP com este e-mail. Favor contatar o Serviço de Graduação diretamente pelo e-mail gradip@usp.br.', DOMINIO_NAO_PERMITIDO:'Use uma conta institucional habilitada.',
  CONTA_DE_SETOR:'O pedido deve ser feito pela conta pessoal do aluno.', PERFIL_SEM_OPERACAO:'Sua conta não tem permissão para esta ação.', VINCULO_NAO_CONFIRMADO:'O vínculo desta conta precisa ser confirmado pela equipe.',
  PORTAL_DIVERGENTE:'A sessão pertence ao outro portal. Saia daquela sessão e entre nesta área.',
  MODULO_NAO_HABILITADO:'O formulário ainda não foi habilitado neste ambiente.', OPERACAO_DESCONHECIDA:'O formulário ainda não foi disponibilizado neste ambiente.',
  SERVICO_FECHADO:'O recebimento de pedidos está fechado no momento.', PEDIDO_PENDENTE:'Você já tem um pedido pendente. Confirme abaixo se deseja registrar outro.',
  CADASTRO_DIVERGENTE:'Os dados diferem do cadastro. Atualize a página ou marque que precisa corrigir sua identificação.', DECLARACAO_DESATUALIZADA:'As orientações foram atualizadas. Confira o formulário novamente antes de enviar.',
  IDENTIFICACAO_PENDENTE:'A identificação precisa ser conferida antes de concluir este pedido.', VERSAO_SUPERADA:'Este registro foi alterado por outra pessoa. Atualize os dados antes de salvar.',
  NUMERO_USP_EM_USO:'Este número USP já está cadastrado.', EMAIL_DE_OUTRA_PESSOA:'Este e-mail pertence a outro cadastro.', PASTA_DE_OUTRA_PESSOA:'Esta pasta já está vinculada a outra pessoa.', EMAIL_INSTITUCIONAL_INVALIDO:'Informe um e-mail institucional @usp.br válido.', EMAIL_INVALIDO:'Confira o e-mail alternativo.', EMAIL_REPETIDO:'Os e-mails devem ser diferentes.', CARGO_SETOR_OBRIGATORIO:'Informe o cargo e o setor de cada vínculo de equipe.', INGRESSO_INVALIDO:'Confira o ano de ingresso.', SETOR_INEXISTENTE:'Selecione um setor cadastrado.', MESTRE_PROTEGIDO:'O acesso da administração mestre é protegido.', VINCULO_DE_EQUIPE_OBRIGATORIO:'Esta ação exige vínculo ativo de servidor ou docente.', ESCOPO_INVALIDO:'Confira o setor permitido para este perfil.', PASTA_ID_INVALIDO:'Informe apenas o ID válido da pasta no Drive.',
  ESTADO_NAO_PERMITE:'O pedido já está em outra situação. Atualize os dados.',
  PERIODO_INVALIDO:'Confira o período de recebimento. A data final deve ser igual ou posterior à inicial.',
  AVISO_JA_ENVIADO:'Este aviso já foi enviado. Clique de novo no botão para confirmar um novo envio.', AVISO_RECENTE:'Um aviso deste pedido saiu há menos de 2 minutos. Aguarde antes de enviar outro.',
  PROGRAMA_INDISPONIVEL:'Um dos programas escolhidos não está disponível. Atualize a página.', ANO_INGRESSO_INVALIDO:'Confira o ano de ingresso.', CONFIRMACAO_NECESSARIA:'Confirme a declaração de ciência.',
  PEDIDO_SOMENTE_LEITURA:'Pedidos do histórico 2021–2022 são só para consulta.',
  DISCIPLINA_SEM_NOME:'Uma das disciplinas não está no catálogo. Digite o nome dela.', DISCIPLINA_REPETIDA:'A mesma disciplina aparece mais de uma vez no pedido.', QUANTIDADE_DE_DISCIPLINAS:'Informe de 1 a 6 disciplinas.', LIMITE_DE_DISCIPLINAS:'Informe de 1 a 15 disciplinas.', CODIGO_INVALIDO:'Confira o código da disciplina: de 3 a 12 letras ou números, sem espaços.', DISCIPLINA_INVALIDA:'Informe o código ou o nome da disciplina, com até 80 caracteres, sem fórmula.', TURMA_INVALIDA:'Informe a turma de cada disciplina (até 20 caracteres).', DISCIPLINA_JA_SOLICITADA:'Essa disciplina já está em análise ou já foi incluída.', DISCIPLINA_NAO_MATRICULADA:'Só é possível pedir a exclusão de uma disciplina com inclusão deferida e sem exclusão deferida posterior.', ITENS_INDISPONIVEIS:'Alguma disciplina já foi decidida ou não pertence a este pedido. Atualize a lista.', MOTIVO_OBRIGATORIO:'Informe o motivo quando a disciplina não for incluída ou excluída.', TERMO_CURTO:'Digite ao menos 2 caracteres para buscar.', IDENTIFICACAO_INCOMPLETA:'Informe o nome e o número USP. A conta autenticada continua sendo a titular do pedido.',
  HABILITACAO_INDISPONIVEL:'Uma das habilitações escolhidas não está disponível. Atualize a página.', ITEM_JA_DECIDIDO:'Esta disciplina já foi decidida. Atualize o pedido.', ITEM_PENDENTE:'Esta disciplina ainda não foi decidida.', ITEM_INEXISTENTE:'A disciplina não foi encontrada no pedido. Atualize o pedido.', PEDIDO_INEXISTENTE:'O pedido não foi encontrado. Atualize a fila.',
  PEDIDO_NAO_ENCONTRADO:'Este pedido não foi encontrado na sua fila. Ele pode ter passado para outra pessoa.', EXIGE_CHEFIA:'Só a chefia do setor pode fazer isto.',
  VER_COMO_SO_LEITURA:'Você está só olhando como outra pessoa. Saia dessa visão para fazer alterações.', VER_COMO_SO_MESTRE:'Só a administração do portal pode ver como outra pessoa.', FILAS_DESLIGADAS:'As filas por pessoa estão desligadas no momento. Recarregue a página.',
  AVISO_EM_ENSAIO:'Pedidos de ensaio não enviam e-mail.', SEM_EMAIL:'O pedido não tem e-mail para o aviso.', PEDIDO_NAO_CONCLUIDO:'Registre a conclusão antes de enviar o aviso de atendimento.', TEXTO_LONGO_DEMAIS:'A mensagem passa de 2.000 caracteres.',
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
    operacao:(codigo,dados={},execucao_id=novoId())=>pedir('/api/operacoes/'+codigo,{execucao_id,dados,...extrasDaOperacao(codigo)}),
    conta:()=>pedir('/api/sessao/consultar',{}),
    entrar:async credencial=>{const r=await pedir('/api/sessao',{credencial});globalThis.dispatchEvent?.(new Event('gradip-sessao-iniciada'));return r;}, sair:async(todas=false)=>{let r;try{r=await pedir(todas?'/api/sessao?todas=1':'/api/sessao',undefined,'DELETE');}catch(e){if(!['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo))throw e;r={resposta:'SUCESSO'};}globalThis.dispatchEvent?.(new Event('gradip-sessao-encerrada'));return r;},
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
  if(modo==='equipe')return renderGerenciadorTrt(s);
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
        <details class="trt-corrections" ${corrigindo?'open':''}><summary>Corrigir identificação ou contato deste pedido</summary><p>Use esta opção se algum dado estiver incorreto ou se preferir outro e-mail para contato.</p><div class="field-grid">${field('nome_informado','Nome completo',d.nome_informado,{max:500,readOnly:Boolean(c.nome&&!d.divergencia),error:e.nome_informado})}${field('numero_usp_informado','Número USP',d.numero_usp_informado,{max:15,readOnly:Boolean(c.numero_usp&&!d.divergencia),error:e.numero_usp_informado})}${c.ensaio?'':field('ingresso_ano','Ano de ingresso',d.ingresso_ano,{max:4,readOnly:Boolean(c.ingresso_ano&&!d.divergencia),error:e.ingresso_ano})}${field('email_contato','E-mail para contato',d.email_contato,{type:'email',error:e.email_contato,hint:'O e-mail vai para o endereço do seu login. A cópia só é enviada se o contato informado já estiver no seu cadastro.'})}</div>${c.nome?`<label class="trt-check"><input name="divergencia" type="checkbox" ${d.divergencia?'checked':''}> Preciso corrigir meu nome, número USP ou ano de ingresso neste pedido.</label><p>Essas informações serão conferidas pela equipe e não alteram seu cadastro automaticamente.</p>`:''}</details>
      </section>
      <section class="panel"><div class="trt-section-heading"><h2>Motivo do trancamento</h2><span class="trt-optional">Opcional</span></div><p class="trt-section-hint">Se desejar, explique o motivo do pedido ou acrescente informações para a análise da equipe.</p><label class="field" for="trt-justificativa"><span>Justificativa do pedido de trancamento</span><textarea name="justificativa" id="trt-justificativa" maxlength="4000" rows="3" placeholder="Escreva aqui, se desejar…" aria-describedby="trt-justificativa-hint trt-counter">${esc(d.justificativa??'')}</textarea></label><p id="trt-justificativa-hint" class="trt-section-hint">A justificativa é opcional neste formulário. Quando aplicável, a equipe poderá solicitar complementação. Evite dados sensíveis que não sejam necessários; o texto fica restrito à equipe e não é incluído no e-mail de recibo.</p><p id="trt-counter" class="trt-counter" data-trt-counter>${(d.justificativa??'').length} de 4.000 caracteres</p></section>
      <section class="panel trt-confirmation"><h2>Confirme seu pedido de trancamento</h2><label class="trt-check"><input type="checkbox" name="confirmou" ${d.confirmou?'checked':''} aria-describedby="trt-error-confirmou"> Li as orientações e solicito o trancamento total de matrícula a partir do semestre vigente.</label><p id="trt-error-confirmou" class="trt-field-error">${esc(e.confirmou??'')}</p>${c.pendente?`<div class="notice notice-warning"><p>Já existe um pedido de trancamento total pendente nesta conta.</p><label class="trt-check"><input type="checkbox" name="ciente_pendente" ${d.ciente_pendente?'checked':''}> Estou ciente e desejo enviar outro pedido.</label></div>`:''}<div class="trt-submit"><p>Após o envio, você receberá um comprovante na tela e poderá acompanhar o pedido neste portal.</p><button class="btn btn-primary" type="submit">${s.busy?'Enviando pedido…':'Enviar pedido de trancamento total'}</button></div></section>
    </fieldset></form>
    ${s.incerto?`<section class="notice notice-warning"><p>A resposta do envio não foi confirmada. O pedido pode ter sido recebido. A tentativa abaixo usa a mesma referência para evitar duplicação.</p>${btn('Confirmar o mesmo envio','repetir',s.busy?'disabled':'')}</section>`:''}
    <section class="panel trt-meus"><div class="trt-linha-titulo"><h2>Meus pedidos de trancamento total</h2><div class="trt-actions">${btn('Atualizar meus pedidos','carregar',locked?'disabled':'')} <a class="btn btn-secondary" href="#/aluno/meus-pedidos">Acompanhar todos os meus pedidos</a></div></div>${own?`<ul class="trt-history">${own}</ul>`:'<p>Você ainda não tem pedidos de trancamento registrados.</p>'}<p class="trt-section-hint">São mostrados até 20 pedidos recentes desta conta.</p></section>`;
}

export function criarControleTrt({config=trtConfig,onDirty=()=>{}}={}) {
  const api=config.api?criarClienteTrt(config.api):null;
  let host,modo,abort,geracao=0,consultaFila=0,consultaFicha=0,esperaBusca,focoFila=null;
  const estadoInicial=()=>({carregando:true,draft:{},filtro:'PENDENTE',pagina:0,termo:'',recebido_de:'',recebido_ate:''});
  let s=estadoInicial();
  function cancelarBusca(){clearTimeout(esperaBusca);esperaBusca=null;consultaFila++;s.buscando=false;}
  globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;consultaFicha++;cancelarBusca();focoFila=null;s={...estadoInicial(),carregando:false};onDirty(false);paint();});
  // Decisão de identificação no quadro desta página: a fila e a ficha mostram o novo estado.
  globalThis.addEventListener?.('gradip-identificacao-decidida',()=>{if(modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;void listarEquipe();if(s.ficha)void abrirPedido(acao,s.ficha.id);});
  // Janela separada (revisão de UX de 16/12/2026): a principal atualiza a
  // fila quando a separada registra um atendimento; a separada abre o pedido
  // escolhido na fila da principal.
  aoMensagemAtendimento(m=>{if(m?.servico!=='TRT'||modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;
    if(m.tipo==='atualizado'&&!emJanelaSeparada())void listarEquipe();
    if(m.tipo==='abrir'&&emJanelaSeparada()&&m.id)void abrirPedido(acao,m.id);});
  function paint(){if(host?.isConnected){const foco=captureFocus(host);host.innerHTML=renderTrt(s,modo);restoreFocus(host,foco);if(!s.context&&!s.carregando&&!s.autenticada)void loginButton();}}
  function atualizarFila(){const el=host?.querySelector('[data-trt-resultados]');if(el){const foco=captureFocus(el);if(foco)focoFila=foco;const recuperar=Boolean(foco)||document.activeElement===document.body;el.setAttribute('aria-busy',String(Boolean(s.buscando)));el.innerHTML=renderFilaTrt(s);const guia=host.querySelector('[data-trt-guia]');if(guia)guia.innerHTML=renderGuiaTrt(s);if(!s.buscando&&recuperar&&focoFila){if(!restoreFocus(el,focoFila))host.querySelector('#trt-termo')?.focus({preventScroll:true});focoFila=null;}}const aviso=host?.querySelector('[data-trt-queue-message]');if(aviso)aviso.innerHTML=s.ficha||s.abrindo?'':renderAvisosTrt(s);}
  function atualizarFicha(){const el=host?.querySelector('[data-trt-ficha]');if(el)el.innerHTML=renderFichaTrt(s);}
  const acessoNegado=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO','ACESSO_NAO_LIBERADO','FORA_DO_ESCOPO'].includes(e.codigo);
  function retirarDados(e){s.context=null;s.ficha=null;s.abrindo=null;s.busy=false;consultaFicha++;s.erro=e.message;s.ok='';s.autenticada=!['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo);paint();}
  async function listarEquipe(){const chamada=++consultaFila,stamp=geracao;
    const campo=validarPeriodoTrt(s.recebido_de,s.recebido_ate);
    if(campo){s.buscando=false;s.erroBusca=msg.PERIODO_INVALIDO;atualizarFila();return;}
    try{const {resultado:c}=await api.operacao('TRT.PEDIDOS.LISTAR',{estado:s.filtro,pagina:s.pagina,termo:s.termo,recebido_de:s.recebido_de,recebido_ate:s.recebido_ate});
      if(chamada!==consultaFila||stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(s.pagina>0&&s.pagina*50>=c.total){s.pagina=Math.max(0,Math.ceil(c.total/50)-1);return listarEquipe();}
      s.context=c;s.autenticada=true;s.erroBusca='';
    }catch(e){if(chamada!==consultaFila||stamp!==geracao)return;s.erroBusca=e.message;if(acessoNegado(e))retirarDados(e);}
    finally{if(chamada===consultaFila&&stamp===geracao){s.buscando=false;s.carregando=false;if(host?.querySelector('[data-trt-resultados]')&&s.context)atualizarFila();else paint();}}
  }
  function buscar(agora=false){cancelarBusca();consultaFicha++;s.ficha=null;s.abrindo=null;s.pagina=0;s.erro='';s.ok='';s.erroBusca='';s.buscando=true;atualizarFila();atualizarFicha();
    if(agora)void listarEquipe();else esperaBusca=setTimeout(()=>{esperaBusca=null;void listarEquipe();},300);
  }
  async function loginButton(){const target=host?.querySelector('[data-trt-google]'),stamp=geracao;if(!target)return;
    await montarLoginGoogle(target,config.googleClient,async credential=>{try{await api.entrar(credential);if(stamp!==geracao)return;s.autenticada=true;await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);
  }
  async function carregar(){if(modo==='equipe'){cancelarBusca();s.erro='';s.erroBusca='';s.buscando=true;if(s.context)atualizarFila();else{s.carregando=true;paint();}await listarEquipe();return;}
    const stamp=geracao;s.carregando=true;s.erro='';paint();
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
  const avisar=()=>{globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'TRT'});};
  async function reabrirFicha(id,stamp,fichaAtual){const r=await api.operacao('TRT.PEDIDO.ABRIR',{id});if(stamp!==geracao||fichaAtual!==consultaFicha)return;s.ficha=r.resultado;}
  async function acao(event){const b=event.target.closest('[data-trt]');if(!b||b.disabled||s.busy)return;const a=b.dataset.trt;
    if(a==='carregar'){await carregar();return;}if(a==='repetir'){await enviar(true);return;}
    if(a==='pedidos'){globalThis.location.hash='#/aluno/meus-pedidos';return;}
    if(a==='imprimir'){globalThis.print();return;}
    if(a==='sair'){if(s.busy)return;try{await api.sair();s={...estadoInicial(),carregando:false};onDirty(false);globalThis.google?.accounts?.id?.disableAutoSelect();paint();}catch(e){s.erro='Não foi possível confirmar a saída. Tente sair novamente.';paint();}return;}
    if(a==='limpar'){s.termo='';s.recebido_de='';s.recebido_ate='';buscar(true);paint();return;}
    if(a==='aba'){s.abaFicha=b.dataset.fichaAba;atualizarFicha();host.querySelector(`[data-ficha-aba="${s.abaFicha}"]`)?.focus();return;}
    if(a==='janela'&&s.ficha){const id=s.ficha.id;if(abrirJanelaSeparada(urlJanelaPedido(ROTA_TRT,s.filtro,id))){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${id}"]`)?.focus();}else{s.erro='O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.';paint();}return;}
    if(a==='voltar'&&emJanelaSeparada()){globalThis.close?.();return;}
    // Com a janela separada aberta, os pedidos escolhidos na fila abrem lá.
    if(a==='abrir'&&!emJanelaSeparada()&&janelaSeparadaAberta()&&!b.closest?.('[data-ficha-modal]')&&b.dataset.id){avisarOutrasJanelas({tipo:'abrir',servico:'TRT',id:b.dataset.id});focarJanelaSeparada();return;}
    if(a==='voltar'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${s.ultimoPedido}"]`)?.focus();if(!host.contains(document.activeElement))host.querySelector('#trt-termo')?.focus();return;}
    if(a==='relatorio'){if(s.gerandoRelatorio)return;const stamp=geracao;s.gerandoRelatorio=true;s.erro='';s.ok='';paint();
      try{const r=await api.operacao('TRT.RELATORIO.GERAR',{});if(stamp!==geracao)return;s.relatorio=r.resultado?.relatorio??null;if(!s.relatorio)s.erro='O serviço não devolveu os relatórios.';}
      catch(e){if(stamp===geracao){s.erro=e.message;if(acessoNegado(e))retirarDados(e);}}finally{if(stamp===geracao){s.gerandoRelatorio=false;paint();host.querySelector('[data-trt-error], #trt-relatorio-titulo')?.focus?.();}}return;}
    if(a==='anterior'||a==='proxima'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();s.pagina=Math.max(0,s.pagina+(a==='anterior'?-1:1));await carregar();return;}
    const stamp=geracao;
    const fichaAtual=++consultaFicha;
    try{if(a==='abrir'){if(s.ficha?.id!==b.dataset.id){s.abaFicha=null;s.reenvio=null;s.avisoTexto='';s.motivoIndeferimento='';s.decisao=null;s.avisarAluno=true;s.confirmarReabrir=false;}s.ultimoPedido=b.dataset.id;s.abrindo=b.dataset.id;s.erro='';s.ok='';atualizarFicha();await reabrirFicha(b.dataset.id,stamp,fichaAtual);}
      if(a==='avisar'&&s.ficha&&!s.busy){const f=s.ficha,modelo=b.dataset.modelo==='LIVRE'?'LIVRE':'ATENDIDO',texto=(s.avisoTexto??'').trim();
        if(modelo==='LIVRE'&&texto.length<10){s.erro='Escreva a mensagem ao aluno, com pelo menos 10 caracteres.';return;}
        s.busy=true;s.erro='';s.ok='';paint();
        try{await api.operacao('TRT.ALUNO.AVISAR',{id:f.id,versao:f.versao,modelo,...(modelo==='LIVRE'?{texto}:{}),...(s.reenvio===modelo?{reenviar:true}:{})});s.reenvio=null;if(modelo==='LIVRE')s.avisoTexto='';s.ok='Aviso colocado na fila de envio.';avisar();}
        catch(e){if(e.codigo!=='AVISO_JA_ENVIADO')throw e;s.reenvio=modelo;s.erro=e.message;}
        if(stamp!==geracao)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      // Fechamento numa operação (revisão de UX de 16/12/2026): Deferir conclui
      // e Indeferir registra o motivo; o e-mail vai só se "Avisar o aluno"
      // estiver marcado, no mesmo batch da decisão.
      if(a==='salvar'&&s.ficha&&!s.busy){const f=s.ficha,decisao=s.decisao,motivo=(s.motivoIndeferimento??'').trim(),avisarAluno=s.avisarAluno!==false&&!f.ensaio;
        if(!['DEFERIR','INDEFERIR'].includes(decisao)){s.erro='Escolha Deferir ou Indeferir antes de salvar.';return;}
        if(decisao==='INDEFERIR'&&motivo.length<10){s.erro='Escreva o motivo do indeferimento, com pelo menos 10 caracteres.';return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';paint();
        await api.operacao(decisao==='DEFERIR'?'TRT.PEDIDO.CONCLUIR':'TRT.PEDIDO.INDEFERIR',{id:f.id,versao:f.versao,...(decisao==='INDEFERIR'?{motivo}:{}),avisar:avisarAluno});
        if(stamp!==geracao)return;
        s.decisao=null;s.motivoIndeferimento='';s.avisarAluno=true;avisar();
        s.ok=(decisao==='DEFERIR'?'Pedido deferido.':'Pedido indeferido.')+(f.ensaio?'':avisarAluno?' O e-mail ao aluno está na fila de envio.':' O aluno não foi avisado por e-mail.');
        await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      if(a==='mudar'&&s.ficha&&!s.busy&&s.ficha.estado!=='PENDENTE'){const f=s.ficha;
        if(!s.confirmarReabrir){s.confirmarReabrir=true;s.ok='Reabra só para corrigir um engano. Clique de novo para reabrir; a próxima conclusão passa a valer como data de conclusão.';return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';s.confirmarReabrir=false;paint();
        await api.operacao('TRT.PEDIDO.REABRIR',{id:f.id,versao:f.versao});if(stamp!==geracao)return;
        s.ok='Pedido reaberto.';avisar();await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
    }catch(e){if(stamp===geracao&&fichaAtual===consultaFicha){s.erro=e.message;if(acessoNegado(e))retirarDados(e);}}finally{if(stamp===geracao&&fichaAtual===consultaFicha){s.busy=false;s.abrindo=null;paint();host.querySelector('[data-trt-error], [data-trt-detail]')?.focus();}}
  }
  return {
    operacaoPendente:()=>Boolean(s.busy||s.incerto),
    montar(element,novoModo='aluno',filtroInicial=null){
      if(element===host&&modo===novoModo)return;
      const mudouModo=modo&&modo!==novoModo;
      abort?.abort();geracao++;consultaFicha++;cancelarBusca();focoFila=null;host=element;modo=novoModo;
      if(mudouModo){s=estadoInicial();onDirty(false);}
      if(!host){s=estadoInicial();return;}
      if(modo==='equipe'){s.filtro=['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(filtroInicial)?filtroInicial:'PENDENTE';s.pagina=0;s.ficha=null;}
      abort=new AbortController();const options={signal:abort.signal};
      host.addEventListener('click',event=>{void acao(event);},options);
      host.addEventListener('submit',event=>{if(event.target.id==='trt-busca'){event.preventDefault();if(!s.busy)buscar(true);return;}if(event.target.id==='trt-form'){event.preventDefault();void enviar();}},options);
      host.addEventListener('input',event=>{const t=event.target;if(modo==='equipe'){if(t.name==='aviso_texto'){s.avisoTexto=t.value;return;}if(t.name==='indeferir_motivo'){s.motivoIndeferimento=t.value;return;}if(t.name==='termo'&&!s.busy){s.termo=t.value;if(!event.isComposing)buscar();else cancelarBusca();}return;}if(!t.name)return;s.draft[t.name]=t.type==='checkbox'?t.checked:t.value;onDirty(true);
        if(t.name==='justificativa')host.querySelector('[data-trt-counter]').textContent=t.value.length+' de 4.000 caracteres';},options);
      host.addEventListener('compositionend',event=>{if(modo==='equipe'&&event.target.name==='termo'&&!s.busy){s.termo=event.target.value;buscar();}},options);
      host.addEventListener('change',event=>{const t=event.target;if(modo==='equipe'){if(s.busy)return;if(t.matches('[data-trt-filter]')){s.filtro=t.value;globalThis.history?.replaceState(null,'',ROTA_TRT+'?estado='+s.filtro);buscar(true);}
          else if(t.name==='decisao'||t.name==='avisar_aluno'){if(t.name==='decisao')s.decisao=t.value;else s.avisarAluno=t.checked;s.erro='';atualizarFicha();
            host.querySelector(t.name==='decisao'?`[name="decisao"][value="${s.decisao}"]`:'[name="avisar_aluno"]')?.focus();}
          else if(['recebido_de','recebido_ate'].includes(t.name)){s[t.name]=t.value;buscar(true);}return;}
        if(t.name==='divergencia')for(const [name,chave] of [['nome_informado','nome'],['numero_usp_informado','numero_usp'],['ingresso_ano','ingresso_ano']]){const el=host.querySelector(`[name="${name}"]`);if(el)el.readOnly=!t.checked&&Boolean(s.context[chave]);}
      },options);
      if(modo==='equipe'){const el=host;aposCarregarFila(carregar(),{acao,ativo:()=>host===el&&el.isConnected,pronto:()=>Boolean(s.context)});}else void carregar();
    },
  };
}
