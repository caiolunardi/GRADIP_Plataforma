// Abertura de Habilitações no portal (B2): formulário do aluno e controle do
// gerenciador. Mesmo cliente, login e ciclo do trancamento total
// (trancamento-total.js); os textos do formulário são os da v1.0/v2.0 do
// formulário anterior.
import {abrirPedido,aposCarregarFila} from './gerenciador-rota.js';
import {esc} from '../ui/escape.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {renderGerenciadorHab,renderFilaHab,renderFichaHab,renderGuiaHab,PROGRAMAS_HAB,ROTA_HAB} from '../ui/hab-gerenciador.js';
import {renderAvisosTrt} from '../ui/trt-gerenciador.js';
import {emJanelaSeparada,urlJanelaPedido,abrirJanelaSeparada,janelaSeparadaAberta,focarJanelaSeparada,avisarOutrasJanelas,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {validarPeriodoTrt} from '../../shared/trt-filtros.mjs';

// Versão do texto da declaração exibida neste build (HAB.PEDIDO.ENVIAR confere).
export const DECLARACAO_HAB_EXIBIDA='HAB-CIENCIA-20261224-v2';
export const habHost=()=>'<section data-hab-host aria-label="Abertura de habilitação"><p role="status">Carregando o serviço…</p></section>';
const GRADE='https://uspdigital.usp.br/jupiterweb/listarGradeCurricular?codcg=47&codcur=47012&tipo=N&codhab=';
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const btn=(label,action,extra='')=>`<button type="button" class="btn btn-secondary" data-hab="${action}" ${extra}>${label}</button>`;
const nomePrograma=c=>Object.fromEntries((c?.programas?.length?c.programas.map(p=>[p.codigo,p.nome]):PROGRAMAS_HAB));
const listaProgramas=(codigos,c)=>(codigos??[]).map(x=>nomePrograma(c)[x]??x).join(' e ');

export function validarHab(d,ano=new Date().getFullYear(),ensaio=false){
  const e={};
  if(!d.nome_informado?.trim()||d.nome_informado.length>500)e.nome_informado='Informe seu nome completo (até 500 caracteres).';
  if(!/^[0-9]{1,15}$/.test(d.numero_usp_informado??''))e.numero_usp_informado='Informe seu número USP, apenas com dígitos.';
  if(!(ensaio&&d.ingresso_ano===null)&&(!Number.isInteger(d.ingresso_ano)||d.ingresso_ano<2000||d.ingresso_ano>ano))e.ingresso_ano=`Informe o ano de ingresso entre 2000 e ${ano}.`;
  if(typeof d.realizou_trancamento!=='boolean')e.realizou_trancamento='Responda se já realizou trancamento total de matrícula.';
  if(!Array.isArray(d.programas)||!d.programas.length)e.programas='Escolha pelo menos um programa.';
  if((d.observacoes?.length??0)>2000)e.observacoes='Use até 2.000 caracteres nas observações.';
  if(d.declarou!==true)e.declarou='Confirme a declaração de ciência.';
  return e;
}
// Programas marcados que já têm pedido pendente desta pessoa (HAB-R03).
export const programasPendentes=(d,c)=>(d.programas??[]).filter(p=>(c?.pendentes??[]).includes(p));

function campo(name,label,value,{type='text',max=200,readOnly=false,hint='',error=''}={}){
  return `<label class="field" for="hab-${name}"><span>${label} *</span><input id="hab-${name}" name="${name}" type="${type}" value="${esc(value??'')}" maxlength="${max}" required ${readOnly?'readonly':''} ${['numero_usp_informado','ingresso_ano'].includes(name)?'inputmode="numeric"':''} aria-invalid="${Boolean(error)}" aria-describedby="hab-hint-${name} hab-error-${name}"><small id="hab-hint-${name}">${hint}</small><small class="trt-field-error" id="hab-error-${name}">${esc(error)}</small></label>`;
}
const erroDe=(e,k)=>`<p id="hab-error-${k}" class="trt-field-error">${esc(e[k]??'')}</p>`;

export function renderHab(s,modo='aluno'){
  if(s.carregando)return '<p role="status">Carregando o serviço…</p>';
  const warning=s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-trt-error>${esc(s.erro)}</div>`:'';
  if(!s.context)return `${warning}<section class="panel"><h2>${s.autenticada?'Acesso ao serviço':modo==='aluno'?'Entre para pedir a abertura de habilitação':'Acesso da equipe'}</h2>${s.autenticada?'<p>Você está conectado. Use o menu da conta no cabeçalho para consultar sua identificação ou sair.</p>':'<p>Use sua conta Google habilitada no GRADIP.</p><div data-hab-google></div>'}${btn('Tentar carregar novamente','carregar')}</section>`;
  if(modo==='equipe')return renderGerenciadorHab(s);
  const c=s.context;
  if(s.recibo){const r=s.recibo;return `${warning}<section class="panel" data-trt-receipt tabindex="-1"><h2>Pedido de abertura de habilitação recebido</h2><p>Seu pedido foi registrado e aguarda o Serviço de Graduação.</p><dl><dt>${r.protocolo?'Protocolo':'Identificador do pedido'}</dt><dd class="trt-reference">${esc(r.protocolo??r.id)}</dd><dt>Recebido em</dt><dd>${esc(data(r.recebido_em))}</dd><dt>Programa(s)</dt><dd>${esc(listaProgramas(s.programasEnviados,c))}</dd><dt>Situação</dt><dd>Pendente de atendimento</dd></dl>${c.ensaio?'<p>Ensaio registrado; nenhum e-mail será enviado e nenhuma habilitação será aberta.</p>':'<p>O Serviço de Graduação atenderá o seu pedido no prazo de até 10 dias úteis e enviará uma mensagem de confirmação para o seu e-mail USP.</p>'}<div class="trt-actions">${btn('Imprimir comprovante','imprimir')}${btn('Ver meus pedidos','pedidos')}</div></section>`;}
  const d=s.draft,e=s.erros??{},locked=Boolean(s.incerto||s.busy);
  const obrigatorios=['nome_informado','numero_usp_informado','ingresso_ano'];
  const corrigindo=Boolean(d.divergencia||obrigatorios.some(k=>!d[k]||e[k]));
  const marcados=new Set(d.programas??[]),pend=programasPendentes(d,c);
  const own=(c.pedidos??[]).map(p=>`<li><div><strong>${p.protocolo?'Protocolo '+esc(p.protocolo):'Pedido '+esc(p.id.slice(0,8))}</strong><span>${esc(data(p.recebido_em))} · ${esc(listaProgramas((p.programas??'').split(',').filter(Boolean),c)||'Programa não informado')}</span></div><span class="trt-history-status">${esc(p.situacao)}</span></li>`).join('');
  const resumo=[['Aluno',d.nome_informado||'Identificação a completar'],['Número USP',d.numero_usp_informado||'A informar'],['E-mail USP',c.email??''],['Ingresso',d.ingresso_ano||'A informar']];
  const radio=(v,r)=>`<label class="trt-check"><input type="radio" name="realizou_trancamento" value="${v}" ${d.realizou_trancamento===(v==='sim')?'checked':''}> ${r}</label>`;
  return `${warning}${c.ensaio?'<p class="notice notice-info" role="status">Ensaio de apresentação com sua identificação real. Não é um pedido acadêmico e não envia e-mail.</p>':''}
    ${!c.aberto?'<div class="notice notice-warning" role="status">O recebimento de novos pedidos está fechado no momento. Você pode consultar seus pedidos abaixo.</div>':''}
    <form id="hab-form" novalidate aria-busy="${Boolean(s.busy)}"><fieldset class="trt-fieldset" ${locked||!c.aberto?'disabled':''}><legend class="trt-form-title">Pedido de abertura de habilitação</legend>
      <section class="panel trt-request"><p class="trt-kicker">1. SOBRE A SOLICITAÇÃO</p><h2>Bacharelado e Licenciatura em Psicologia</h2>
        <p>Formulário exclusivo para alunos do IPUSP que desejam solicitar a abertura dos programas do Bacharelado em Psicologia e da Licenciatura em Psicologia.</p>
        <p>A abertura da Licenciatura em Psicologia pode ser solicitada a partir do 2º semestre do curso, e a do Bacharelado, a partir do 7º semestre.</p>
        <p><strong>Importante:</strong> verifique a grade curricular e as informações específicas para cada habilitação: <a href="${GRADE}100" target="_blank" rel="noopener noreferrer">grade do Bacharelado em Psicologia</a> e <a href="${GRADE}200" target="_blank" rel="noopener noreferrer">grade da Licenciatura em Psicologia</a> (Júpiter).</p>
        <p class="trt-guidance">Todas as disciplinas do Bacharelado em Psicologia fazem parte da estrutura curricular da Formação de Psicólogo.</p>
        <p class="trt-guidance">Prazo máximo para a conclusão, conforme o Júpiter: 15 semestres para a Formação de Psicólogo, 15 semestres para a Licenciatura em Psicologia e 12 semestres para o Bacharelado em Psicologia. Os prazos são contados a partir do ingresso na formação principal (Psicólogo). Portanto, após a conclusão da Formação de Psicólogo, não existe um prazo adicional para cursar o Bacharelado e/ou a Licenciatura.</p>
        <p class="trt-guidance">A abertura poderá ser solicitada antes das interações de matrícula, de modo que as disciplinas específicas estejam disponíveis para matrícula durante as interações. O pedido de abertura deverá ocorrer antes da conclusão do curso e encerramento do(s) programa(s) da Formação de Psicólogo e/ou Bacharelado. A Licenciatura em Psicologia (habilitação complementar) só poderá ser concluída juntamente com ou após a conclusão da Formação de Psicólogo e/ou Bacharelado em Psicologia.</p>
        <p class="trt-guidance">O Serviço de Graduação atenderá o seu pedido no prazo de até 10 dias úteis e enviará mensagem de confirmação para o seu e-mail USP.</p>
        <p class="trt-guidance">Caso tenha alguma dúvida sobre o Bacharelado e/ou a Licenciatura em Psicologia, entre em contato com o Serviço de Graduação antes de solicitar a abertura do(s) programa(s).</p></section>
      <section class="panel trt-confirmation"><h2>2. Declaração de ciência</h2><label class="trt-check"><input type="checkbox" name="declarou" ${d.declarou?'checked':''} aria-describedby="hab-error-declarou"> Declaro ter lido as informações da página inicial do formulário, e estar ciente das normas e prazos para fazer a solicitação e atendimento do pedido.</label>${erroDe(e,'declarou')}</section>
      <section class="panel trt-applicant"><h2>3. Identificação</h2><p class="trt-section-hint">Dados carregados do seu cadastro.</p><dl class="trt-applicant-summary">${resumo.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <details class="trt-corrections" ${corrigindo?'open':''}><summary>Meus dados vieram errados ou em branco</summary><div class="field-grid">${campo('nome_informado','Nome completo',d.nome_informado,{max:500,readOnly:Boolean(c.nome&&!d.divergencia),error:e.nome_informado})}${campo('numero_usp_informado','Número USP',d.numero_usp_informado,{max:15,readOnly:Boolean(c.numero_usp&&!d.divergencia),error:e.numero_usp_informado})}${campo('ingresso_ano','Ano de ingresso',d.ingresso_ano,{max:4,readOnly:Boolean(c.ingresso_ano&&!d.divergencia),error:e.ingresso_ano,hint:c.ingresso_ano?'Vem do seu cadastro.':'Confira e corrija se necessário.'})}</div>${c.nome?'<label class="trt-check"><input name="divergencia" type="checkbox" '+(d.divergencia?'checked':'')+'> Preciso corrigir meu nome, número USP ou ano de ingresso neste pedido.</label><p>Essas informações serão conferidas pela equipe e não alteram seu cadastro automaticamente.</p>':''}</details>
        <fieldset class="hab-escolha"><legend>Realizou trancamento total de matrícula em algum semestre? *</legend>${radio('nao','Não')}${radio('sim','Sim')}${erroDe(e,'realizou_trancamento')}</fieldset></section>
      <section class="panel"><h2>4. Pedido de abertura de habilitação</h2><fieldset class="hab-escolha"><legend>Deseja solicitar a abertura de qual programa? *</legend><p class="trt-section-hint">Você pode marcar os dois.</p>${(c.programas??[]).map(p=>`<label class="trt-check"><input type="checkbox" name="programa" value="${esc(p.codigo)}" ${marcados.has(p.codigo)?'checked':''}> ${esc(p.nome)}</label>`).join('')}${erroDe(e,'programas')}</fieldset></section>
      <section class="panel"><div class="trt-section-heading"><h2>5. Considerações finais</h2><span class="trt-optional">Opcional</span></div><label class="field" for="hab-observacoes"><span>Observações</span><textarea name="observacoes" id="hab-observacoes" maxlength="2000" rows="4" placeholder="Comentários, sugestões, elogios ou críticas." aria-describedby="hab-counter">${esc(d.observacoes??'')}</textarea></label><p id="hab-counter" class="trt-counter" data-hab-counter>${(d.observacoes??'').length} de 2.000 caracteres</p><p class="trt-section-hint">O texto fica restrito à equipe e não vai no e-mail de confirmação.</p></section>
      <section class="panel trt-confirmation">${pend.length?`<div class="notice notice-warning" data-hab-pendente><p><strong>Você já tem um pedido pendente para ${pend.length===1?'este programa':'estes programas'}: ${esc(listaProgramas(pend,c))}.</strong> Seu pedido anterior ainda não foi atendido. Enviar outro não agiliza o atendimento.</p><label class="trt-check"><input type="checkbox" name="ciente_pendente" ${d.ciente_pendente?'checked':''}> Sei que já tenho um pedido pendente e quero enviar um novo mesmo assim.</label>${erroDe(e,'ciente_pendente')}</div>`:''}<div class="trt-submit"><p>Após o envio, você recebe um comprovante na tela e pode acompanhar o pedido em Meus pedidos.</p><button class="btn btn-primary" type="submit">${s.busy?'Enviando pedido…':'Enviar pedido'}</button></div></section>
    </fieldset></form>
    ${s.incerto?`<section class="notice notice-warning"><p>A resposta do envio não foi confirmada. O pedido pode ter sido recebido. A tentativa abaixo usa a mesma referência para evitar duplicação.</p>${btn('Confirmar o mesmo envio','repetir',s.busy?'disabled':'')}</section>`:''}
    <section class="panel trt-meus"><div class="trt-linha-titulo"><h2>Meus pedidos de abertura de habilitação</h2><div class="trt-actions">${btn('Atualizar meus pedidos','carregar',locked?'disabled':'')} <a class="btn btn-secondary" href="#/aluno/meus-pedidos">Acompanhar todos os meus pedidos</a></div></div>${own?`<ul class="trt-history">${own}</ul>`:'<p>Você ainda não tem pedidos de abertura de habilitação registrados.</p>'}</section>`;
}

export function criarControleHab({config=trtConfig,onDirty=()=>{}}={}){
  const api=config.api?criarClienteTrt(config.api):null;
  let host,modo,abort,geracao=0,consultaFila=0,consultaFicha=0,esperaBusca;
  const estadoInicial=()=>({carregando:true,draft:{},filtro:'PENDENTE',programa:'',pagina:0,termo:'',recebido_de:'',recebido_ate:''});
  let s=estadoInicial();
  function cancelarBusca(){clearTimeout(esperaBusca);esperaBusca=null;consultaFila++;s.buscando=false;}
  globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;consultaFicha++;cancelarBusca();s={...estadoInicial(),carregando:false};onDirty(false);paint();});
  // Decisão de identificação no quadro desta página: a fila e a ficha mostram o novo estado.
  globalThis.addEventListener?.('gradip-identificacao-decidida',()=>{if(modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;void listarEquipe();if(s.ficha)void abrirPedido(acao,s.ficha.id);});
  // Janela separada (revisão de UX de 16/12/2026): a principal atualiza a
  // fila quando a separada registra um atendimento; a separada abre o pedido
  // escolhido na fila da principal.
  aoMensagemAtendimento(m=>{if(m?.servico!=='HAB'||modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;
    if(m.tipo==='atualizado'&&!emJanelaSeparada())void listarEquipe();
    if(m.tipo==='abrir'&&emJanelaSeparada()&&m.id)void abrirPedido(acao,m.id);});
  function paint(){if(host?.isConnected){const foco=captureFocus(host);host.innerHTML=renderHab(s,modo);restoreFocus(host,foco);if(!s.context&&!s.carregando&&!s.autenticada)void loginButton();}}
  function atualizarFila(){const el=host?.querySelector('[data-trt-resultados]');if(el){el.setAttribute('aria-busy',String(Boolean(s.buscando)));el.innerHTML=renderFilaHab(s);const guia=host.querySelector('[data-trt-guia]');if(guia)guia.innerHTML=renderGuiaHab(s);}const aviso=host?.querySelector('[data-trt-queue-message]');if(aviso)aviso.innerHTML=s.ficha||s.abrindo?'':renderAvisosTrt(s);}
  function atualizarFicha(){const el=host?.querySelector('[data-trt-ficha]');if(el)el.innerHTML=renderFichaHab(s);}
  const acessoNegado=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO','ACESSO_NAO_LIBERADO','FORA_DO_ESCOPO'].includes(e.codigo);
  function retirarDados(e){s.context=null;s.ficha=null;s.abrindo=null;s.busy=false;consultaFicha++;s.erro=e.message;s.ok='';s.autenticada=!['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo);paint();}
  async function listarEquipe(){const chamada=++consultaFila,stamp=geracao;
    if(validarPeriodoTrt(s.recebido_de,s.recebido_ate)){s.buscando=false;s.erroBusca='Confira o período de recebimento. A data final deve ser igual ou posterior à inicial.';atualizarFila();return;}
    try{const {resultado:c}=await api.operacao('HAB.PEDIDOS.LISTAR',{estado:s.filtro,pagina:s.pagina,termo:s.termo,recebido_de:s.recebido_de,recebido_ate:s.recebido_ate,programa:s.programa});
      if(chamada!==consultaFila||stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(s.pagina>0&&s.pagina*50>=c.total){s.pagina=Math.max(0,Math.ceil(c.total/50)-1);return listarEquipe();}
      s.context=c;s.autenticada=true;s.erroBusca='';
    }catch(e){if(chamada!==consultaFila||stamp!==geracao)return;s.erroBusca=e.message;if(acessoNegado(e))retirarDados(e);}
    finally{if(chamada===consultaFila&&stamp===geracao){s.buscando=false;s.carregando=false;if(host?.querySelector('[data-trt-resultados]')&&s.context)atualizarFila();else paint();}}
  }
  function buscar(agora=false){cancelarBusca();consultaFicha++;s.ficha=null;s.abrindo=null;s.pagina=0;s.erro='';s.ok='';s.erroBusca='';s.buscando=true;atualizarFila();atualizarFicha();
    if(agora)void listarEquipe();else esperaBusca=setTimeout(()=>{esperaBusca=null;void listarEquipe();},300);
  }
  async function loginButton(){const target=host?.querySelector('[data-hab-google]'),stamp=geracao;if(!target)return;
    await montarLoginGoogle(target,config.googleClient,async credential=>{try{await api.entrar(credential);if(stamp!==geracao)return;s.autenticada=true;await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);
  }
  async function carregar(){if(modo==='equipe'){cancelarBusca();s.erro='';s.erroBusca='';s.buscando=true;if(s.context)atualizarFila();else{s.carregando=true;paint();}await listarEquipe();return;}
    const stamp=geracao;s.carregando=true;s.erro='';paint();
    try{const {resultado:c}=await api.operacao('HAB.FORMULARIO.CONSULTAR',{});if(stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(c.declaracao_versao!==DECLARACAO_HAB_EXIBIDA){c.aberto=0;s.erro='As orientações foram atualizadas. Recarregue esta página para lê-las antes de enviar.';}
      if(s.donoRascunho&&s.donoRascunho!==c.email){s.draft={};s.intencao=null;s.incerto=false;s.recibo=null;onDirty(false);}
      s.donoRascunho=c.email;
      s.draft={nome_informado:c.nome??'',numero_usp_informado:c.numero_usp??'',ingresso_ano:c.ingresso_ano??'',programas:[],...s.draft};
      s.context=c;s.autenticada=true;
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo)){s.context=null;s.autenticada=false;}else if(['MODULO_NAO_HABILITADO','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO'].includes(e.codigo))s.autenticada=true;else if(e.codigo==='CONTA_NAO_ADMITIDA'){try{await api.conta();s.autenticada=true;}catch{s.autenticada=false;}}}
    finally{if(stamp===geracao){s.carregando=false;paint();}}
  }
  async function enviar(repetir=false){if(s.busy||(!repetir&&s.incerto))return;
    if(!repetir){const d=s.draft,ano=String(d.ingresso_ano??'').trim();
      const dados={nome_informado:d.nome_informado??'',numero_usp_informado:d.numero_usp_informado??'',ingresso_ano:ano===''&&s.context.ensaio?null:Number(ano),realizou_trancamento:d.realizou_trancamento,programas:(s.context.programas??[]).map(p=>p.codigo).filter(p=>(d.programas??[]).includes(p)),observacoes:d.observacoes??'',declarou:d.declarou===true,declaracao_versao:DECLARACAO_HAB_EXIBIDA,...(d.divergencia?{divergencia:true}:{}),...(d.ciente_pendente?{ciente_pendente:true}:{})};
      s.erros=validarHab(dados,s.context.ano_atual,Boolean(s.context.ensaio));
      if(programasPendentes(dados,s.context).length&&!dados.ciente_pendente)s.erros.ciente_pendente='Confirme que deseja enviar um novo pedido para o mesmo programa.';
      if(Object.keys(s.erros).length){s.erro=Object.values(s.erros).join(' ');paint();host.querySelector('[data-trt-error]')?.focus();return;}
      s.intencao=api.intencao(dados);
    }
    const stamp=geracao;s.busy=true;s.erro='';paint();
    try{const i=s.intencao;const {resultado:r}=await api.operacao('HAB.PEDIDO.ENVIAR',i.dados,i.execucao_id);
      if(stamp!==geracao)return;if(!r||r.id!==i.dados.id)throw Object.assign(new Error('A confirmação recebida precisa ser conferida. Tente confirmar o mesmo envio.'),{codigo:'TRANSPORTE'});
      s.recibo=r;s.programasEnviados=i.dados.programas;s.incerto=false;s.draft={};s.intencao=null;onDirty(false);
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;s.incerto=e.codigo==='TRANSPORTE';
      if(e.codigo==='PEDIDO_PENDENTE'){s.context.pendentes=[...new Set([...(s.context.pendentes??[]),...s.intencao.dados.programas])];s.intencao=null;}
      else if(!s.incerto)s.intencao=null;
      if(['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo)){s.context=null;s.autenticada=false;}
    }finally{if(stamp===geracao){s.busy=false;paint();host.querySelector('[data-trt-receipt], [data-trt-error]')?.focus();}}
  }
  const avisar=()=>{globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'HAB'});};
  async function reabrirFicha(id,stamp,fichaAtual){const r=await api.operacao('HAB.PEDIDO.ABRIR',{id});if(stamp!==geracao||fichaAtual!==consultaFicha)return;s.ficha=r.resultado;}
  async function acao(event){const b=event.target.closest('[data-hab],[data-trt]');if(!b||b.disabled||s.busy)return;const a=b.dataset.hab??b.dataset.trt;
    if(a==='carregar'){await carregar();return;}if(a==='repetir'){await enviar(true);return;}
    if(a==='pedidos'){globalThis.location.hash='#/aluno/meus-pedidos';return;}
    if(a==='imprimir'){globalThis.print();return;}
    if(a==='limpar'){s.termo='';s.recebido_de='';s.recebido_ate='';s.programa='';buscar(true);paint();return;}
    if(a==='aba'){s.abaFicha=b.dataset.fichaAba;atualizarFicha();host.querySelector(`[data-ficha-aba="${s.abaFicha}"]`)?.focus();return;}
    if(a==='janela'&&s.ficha){const id=s.ficha.id;if(abrirJanelaSeparada(urlJanelaPedido(ROTA_HAB,s.filtro,id))){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${id}"]`)?.focus();}else{s.erro='O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.';paint();}return;}
    if(a==='voltar'&&emJanelaSeparada()){globalThis.close?.();return;}
    // Com a janela separada aberta, os pedidos escolhidos na fila abrem lá.
    if(a==='abrir'&&!emJanelaSeparada()&&janelaSeparadaAberta()&&!b.closest?.('[data-ficha-modal]')&&b.dataset.id){avisarOutrasJanelas({tipo:'abrir',servico:'HAB',id:b.dataset.id});focarJanelaSeparada();return;}
    if(a==='voltar'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${s.ultimoPedido}"]`)?.focus();if(!host.contains(document.activeElement))host.querySelector('#trt-termo')?.focus();return;}
    if(a==='relatorio'){if(s.gerandoRelatorio)return;const stamp=geracao;s.gerandoRelatorio=true;s.erro='';s.ok='';paint();
      try{const r=await api.operacao('HAB.RELATORIO.GERAR',{});if(stamp!==geracao)return;s.relatorio=r.resultado?.relatorio??null;if(!s.relatorio)s.erro='O serviço não devolveu os relatórios.';}
      catch(e){if(stamp===geracao){s.erro=e.message;if(acessoNegado(e))retirarDados(e);}}finally{if(stamp===geracao){s.gerandoRelatorio=false;paint();}}return;}
    if(a==='anterior'||a==='proxima'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();s.pagina=Math.max(0,s.pagina+(a==='anterior'?-1:1));await carregar();return;}
    const stamp=geracao,fichaAtual=++consultaFicha;
    try{
      if(a==='abrir'){if(s.ficha?.id!==b.dataset.id){s.abaFicha=null;s.reenvio=null;s.avisoTexto='';s.notaTexto='';s.motivoIndeferimento='';s.decisao=null;s.avisarAluno=true;s.confirmarReabrir=false;}s.ultimoPedido=b.dataset.id;s.abrindo=b.dataset.id;s.erro='';s.ok='';atualizarFicha();await reabrirFicha(b.dataset.id,stamp,fichaAtual);}
      if(a==='nota'&&s.ficha){const f=s.ficha,texto=(s.notaTexto??'').trim();if(!texto){s.erro='Escreva a nota antes de acrescentar.';return;}
        s.busy=true;s.erro='';s.ok='';paint();await api.operacao('HAB.NOTA.ACRESCENTAR',{id:f.id,texto});if(stamp!==geracao)return;s.notaTexto='';s.ok='Nota acrescentada.';await reabrirFicha(f.id,stamp,fichaAtual);}
      if(a==='avisar'&&s.ficha){const f=s.ficha,modelo=b.dataset.modelo==='LIVRE'?'LIVRE':'ATENDIDO',texto=(s.avisoTexto??'').trim();
        if(modelo==='LIVRE'&&texto.length<10){s.erro='Escreva a mensagem ao aluno, com pelo menos 10 caracteres.';return;}
        s.busy=true;s.erro='';s.ok='';paint();
        try{await api.operacao('HAB.ALUNO.AVISAR',{id:f.id,versao:f.versao,modelo,...(modelo==='LIVRE'?{texto}:{}),...(s.reenvio===modelo?{reenviar:true}:{})});s.reenvio=null;if(modelo==='LIVRE')s.avisoTexto='';s.ok='Aviso colocado na fila de envio.';avisar();}
        catch(e){if(e.codigo!=='AVISO_JA_ENVIADO')throw e;s.reenvio=modelo;s.erro=e.message;}
        if(stamp!==geracao)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      // Fechamento numa operação (revisão de UX de 16/12/2026): Deferir conclui
      // e Indeferir registra o motivo; o e-mail vai só se "Avisar o aluno"
      // estiver marcado, no mesmo batch da decisão.
      if(a==='salvar'&&s.ficha){const f=s.ficha,decisao=s.decisao,motivo=(s.motivoIndeferimento??'').trim(),avisarAluno=s.avisarAluno!==false&&!f.ensaio;
        if(!['DEFERIR','INDEFERIR'].includes(decisao)){s.erro='Escolha Deferir ou Indeferir antes de salvar.';return;}
        if(decisao==='INDEFERIR'&&motivo.length<10){s.erro='Escreva o motivo do indeferimento, com pelo menos 10 caracteres.';return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';paint();
        await api.operacao(decisao==='DEFERIR'?'HAB.PEDIDO.CONCLUIR':'HAB.PEDIDO.INDEFERIR',{id:f.id,versao:f.versao,...(decisao==='INDEFERIR'?{motivo}:{}),avisar:avisarAluno});
        if(stamp!==geracao)return;
        s.decisao=null;s.motivoIndeferimento='';s.avisarAluno=true;avisar();
        s.ok=(decisao==='DEFERIR'?'Pedido deferido.':'Pedido indeferido.')+(f.ensaio?'':avisarAluno?' O e-mail ao aluno está na fila de envio.':' O aluno não foi avisado por e-mail.');
        await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      if(a==='mudar'&&s.ficha){const f=s.ficha;
        if(f.estado!=='PENDENTE'&&!s.confirmarReabrir){s.confirmarReabrir=true;s.ok='Reabra só para corrigir um engano. Clique de novo para reabrir; a próxima conclusão passa a valer como data de conclusão.';return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';s.confirmarReabrir=false;paint();
        await api.operacao('HAB.PEDIDO.'+(f.estado==='PENDENTE'?'CONCLUIR':'REABRIR'),{id:f.id,versao:f.versao});if(stamp!==geracao)return;
        s.ok=f.estado==='PENDENTE'?'Conclusão registrada. Agora avise o aluno.':'Pedido reaberto.';avisar();await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
    }catch(e){if(stamp===geracao&&fichaAtual===consultaFicha){s.erro=e.message;if(acessoNegado(e))retirarDados(e);}}
    finally{if(stamp===geracao&&fichaAtual===consultaFicha){s.busy=false;s.abrindo=null;paint();host.querySelector('[data-trt-error], [data-trt-detail]')?.focus();}}
  }
  return {
    operacaoPendente:()=>Boolean(s.busy||s.incerto),
    montar(element,novoModo='aluno',filtroInicial=null){
      if(element===host&&modo===novoModo)return;
      const mudouModo=modo&&modo!==novoModo;
      abort?.abort();geracao++;consultaFicha++;cancelarBusca();host=element;modo=novoModo;
      if(mudouModo){s=estadoInicial();onDirty(false);}
      if(!host){s=estadoInicial();return;}
      if(modo==='equipe'){s.filtro=['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(filtroInicial)?filtroInicial:'PENDENTE';s.pagina=0;s.ficha=null;}
      abort=new AbortController();const options={signal:abort.signal};
      host.addEventListener('click',event=>{void acao(event);},options);
      host.addEventListener('submit',event=>{if(event.target.id==='trt-busca'){event.preventDefault();if(!s.busy)buscar(true);return;}if(event.target.id==='hab-form'){event.preventDefault();void enviar();}},options);
      host.addEventListener('input',event=>{const t=event.target;
        if(modo==='equipe'){if(t.name==='aviso_texto'){s.avisoTexto=t.value;return;}if(t.name==='nota_texto'){s.notaTexto=t.value;return;}if(t.name==='indeferir_motivo'){s.motivoIndeferimento=t.value;return;}if(t.name==='termo'&&!s.busy){s.termo=t.value;if(!event.isComposing)buscar();else cancelarBusca();}return;}
        if(!t.name)return;
        if(t.name==='programa'){const atual=new Set(s.draft.programas??[]);t.checked?atual.add(t.value):atual.delete(t.value);s.draft.programas=[...atual];onDirty(true);paint();return;}
        if(t.name==='realizou_trancamento'){s.draft.realizou_trancamento=t.value==='sim';onDirty(true);return;}
        s.draft[t.name]=t.type==='checkbox'?t.checked:t.value;onDirty(true);
        if(t.name==='observacoes')host.querySelector('[data-hab-counter]').textContent=t.value.length+' de 2.000 caracteres';},options);
      host.addEventListener('compositionend',event=>{if(modo==='equipe'&&event.target.name==='termo'&&!s.busy){s.termo=event.target.value;buscar();}},options);
      host.addEventListener('change',event=>{const t=event.target;if(modo==='equipe'){if(s.busy)return;
          if(t.matches('[data-trt-filter]')){s.filtro=t.value;globalThis.history?.replaceState(null,'',ROTA_HAB+'?estado='+s.filtro);buscar(true);}
          else if(t.name==='programa'){s.programa=t.value;buscar(true);}
          else if(t.name==='decisao'||t.name==='avisar_aluno'){if(t.name==='decisao')s.decisao=t.value;else s.avisarAluno=t.checked;s.erro='';atualizarFicha();
            host.querySelector(t.name==='decisao'?`[name="decisao"][value="${s.decisao}"]`:'[name="avisar_aluno"]')?.focus();}
          else if(['recebido_de','recebido_ate'].includes(t.name)){s[t.name]=t.value;buscar(true);}return;}
        if(t.name==='divergencia')for(const [name,chave] of [['nome_informado','nome'],['numero_usp_informado','numero_usp'],['ingresso_ano','ingresso_ano']]){const el=host.querySelector(`[name="${name}"]`);if(el)el.readOnly=!t.checked&&Boolean(s.context[chave]);}
      },options);
      if(modo==='equipe'){const el=host;aposCarregarFila(carregar(),{acao,ativo:()=>host===el&&el.isConnected,pronto:()=>Boolean(s.context)});}else void carregar();
    },
  };
}
