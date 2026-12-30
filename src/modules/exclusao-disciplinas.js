// Exclusão de disciplinas no portal (B4): formulário do aluno e controle do
// gerenciador. Mesmo cliente, login e ciclo da Abertura de Habilitações
// (abertura-habilitacoes.js). As disciplinas são informadas pelo código e
// conferidas no catálogo (EC.CATALOGO.CONSULTAR); fora do catálogo, o aluno
// digita o nome (EXC-R04). A equipe decide cada disciplina (EXC-R12).
import {abrirPedido,aposCarregarFila} from './gerenciador-rota.js';
import {esc} from '../ui/escape.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {renderGerenciadorExc,renderFilaExc,renderFichaExc,renderGuiaExc,ROTA_EXC,DECISAO_EXC} from '../ui/exc-gerenciador.js';
import {renderAvisosTrt} from '../ui/trt-gerenciador.js';
import {decisoesParaSalvar,mensagemDoSalvar} from '../ui/decisao-disciplinas.js';
import {emJanelaSeparada,urlJanelaPedido,abrirJanelaSeparada,janelaSeparadaAberta,focarJanelaSeparada,avisarOutrasJanelas,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {validarPeriodoTrt} from '../../shared/trt-filtros.mjs';
import {CODIGO,normalizarCodigo} from '../../shared/disciplinas.mjs';

// Versão do texto da declaração exibida neste build (EXC.PEDIDO.ENVIAR confere).
export const DECLARACAO_EXC_EXIBIDA='EXC-CIENCIA-20261224-v2';
export const LIMITE_DISCIPLINAS=6;
export const excHost=()=>'<section data-exc-host aria-label="Exclusão de disciplinas"><p role="status">Carregando o serviço…</p></section>';
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const btn=(label,action,extra='')=>`<button type="button" class="btn btn-secondary" data-exc="${action}" ${extra}>${label}</button>`;
const linhaVazia=()=>({codigo:'',turma:'',nome:''});

// Disciplinas preenchidas, com o código normalizado; linhas em branco saem.
export const disciplinasDoRascunho=d=>(d.disciplinas??[]).map(x=>({codigo:normalizarCodigo(x.codigo),turma:String(x.turma??'').trim(),nome:String(x.nome??'').trim()})).filter(x=>x.codigo||x.turma||x.nome);
export function validarExc(d,ano=new Date().getFullYear(),ensaio=false,catalogo={}){
  const e={};
  if(!d.nome_informado?.trim()||d.nome_informado.length>500)e.nome_informado='Informe seu nome completo (até 500 caracteres).';
  if(!/^[0-9]{1,15}$/.test(d.numero_usp_informado??''))e.numero_usp_informado='Informe seu número USP, apenas com dígitos.';
  if(!(ensaio&&d.ingresso_ano===null)&&(!Number.isInteger(d.ingresso_ano)||d.ingresso_ano<1950||d.ingresso_ano>ano))e.ingresso_ano=`Informe o ano de ingresso entre 1950 e ${ano}.`;
  if(!Array.isArray(d.habilitacoes)||!d.habilitacoes.length)e.habilitacoes='Escolha seu curso ou habilitação.';
  if(typeof d.concluira_curso!=='boolean')e.concluira_curso='Responda se concluirá o curso neste semestre.';
  const l=d.disciplinas??[];
  if(!l.length||l.length>LIMITE_DISCIPLINAS)e.disciplinas=`Informe de 1 a ${LIMITE_DISCIPLINAS} disciplinas.`;
  else if(l.some(x=>!CODIGO.test(x.codigo)))e.disciplinas='Confira os códigos: de 3 a 12 letras ou números, sem espaços.';
  else if(l.some(x=>!x.turma||x.turma.length>20))e.disciplinas='Informe a turma de cada disciplina (até 20 caracteres).';
  else if(new Set(l.map(x=>catalogo[x.codigo]?.codigo??x.codigo)).size!==l.length)e.disciplinas='A mesma disciplina aparece mais de uma vez.';
  else if(l.some(x=>catalogo[x.codigo]?.encontrada===0&&!x.nome))e.disciplinas='Digite o nome das disciplinas que não estão no catálogo.';
  if((d.observacoes?.length??0)>2000)e.observacoes='Use até 2.000 caracteres nas observações.';
  if(d.declarou!==true)e.declarou='Confirme a declaração de ciência.';
  return e;
}
// Códigos do rascunho que já estão em pedido pendente desta pessoa (EXC-R06).
export const disciplinasPendentes=(l,c,catalogo={})=>l.map(x=>catalogo[x.codigo]?.codigo??x.codigo).filter(x=>(c?.pendentes??[]).includes(x));

function campo(name,label,value,{type='text',max=200,readOnly=false,hint='',error=''}={}){
  return `<label class="field" for="exc-${name}"><span>${label} *</span><input id="exc-${name}" name="${name}" type="${type}" value="${esc(value??'')}" maxlength="${max}" required ${readOnly?'readonly':''} ${['numero_usp_informado','ingresso_ano'].includes(name)?'inputmode="numeric"':''} aria-invalid="${Boolean(error)}" aria-describedby="exc-hint-${name} exc-error-${name}"><small id="exc-hint-${name}">${hint}</small><small class="trt-field-error" id="exc-error-${name}">${esc(error)}</small></label>`;
}
const erroDe=(e,k)=>`<p id="exc-error-${k}" class="trt-field-error">${esc(e[k]??'')}</p>`;
function linhaDisciplina(x,i,s){
  const cod=normalizarCodigo(x.codigo),cat=s.catalogo?.[cod];
  const achada=cat?.encontrada===1,fora=cat?.encontrada===0;
  const info=!cod?'':!cat?'<small data-exc-catalogo>Conferindo no catálogo…</small>':achada?`<small data-exc-catalogo>${esc(cat.codigo)} — ${esc(cat.nome)}${cat.pelo_codigo_anterior?' (código atual)':''}</small>`:'<small data-exc-catalogo class="trt-field-error">Não encontrada no catálogo. Confira o código ou digite o nome.</small>';
  return `<fieldset class="exc-linha"><legend>Disciplina ${i+1}</legend><div class="field-grid"><label class="field"><span>Código *</span><input name="codigo" data-linha="${i}" value="${esc(x.codigo)}" maxlength="12" autocomplete="off" placeholder="Ex.: PSA0111"></label><label class="field"><span>Turma *</span><input name="turma" data-linha="${i}" value="${esc(x.turma)}" maxlength="20" placeholder="Ex.: 01"></label>${fora||x.nome?`<label class="field"><span>Nome da disciplina${fora?' *':''}</span><input name="nome" data-linha="${i}" value="${esc(x.nome)}" maxlength="300"></label>`:''}</div>${info}${(s.draft.disciplinas?.length??0)>1?btn('Remover esta disciplina','remover',`data-linha="${i}"`):''}</fieldset>`;
}

export function renderExc(s,modo='aluno'){
  if(s.carregando)return '<p role="status">Carregando o serviço…</p>';
  const warning=s.erro?`<div class="notice notice-warning" role="alert" tabindex="-1" data-trt-error>${esc(s.erro)}</div>`:'';
  if(!s.context)return `${warning}<section class="panel"><h2>${s.autenticada?'Acesso ao serviço':modo==='aluno'?'Entre para pedir a exclusão de disciplinas':'Acesso da equipe'}</h2>${s.autenticada?'<p>Você está conectado. Use o menu da conta no cabeçalho para consultar sua identificação ou sair.</p>':'<p>Use sua conta Google habilitada no GRADIP.</p><div data-exc-google></div>'}${btn('Tentar carregar novamente','carregar')}</section>`;
  if(modo==='equipe')return renderGerenciadorExc(s);
  const c=s.context;
  if(s.recibo){const r=s.recibo;return `${warning}<section class="panel" data-trt-receipt tabindex="-1"><h2>Pedido de exclusão de disciplinas recebido</h2><p>Seu pedido foi registrado e aguarda o Serviço de Graduação.</p><dl><dt>${r.protocolo?'Protocolo':'Identificador do pedido'}</dt><dd class="trt-reference">${esc(r.protocolo??r.id)}</dd><dt>Recebido em</dt><dd>${esc(data(r.recebido_em))}</dd><dt>Disciplina(s)</dt><dd>${esc((s.disciplinasEnviadas??[]).join(', '))}</dd><dt>Situação</dt><dd>Pendente de atendimento</dd></dl>${c.ensaio?'<p>Ensaio registrado; nenhum e-mail será enviado e nenhum ato acadêmico é produzido.</p>':'<p>Você receberá agora um e-mail de recibo e, depois, outro com o resultado de cada disciplina.</p>'}<div class="trt-actions">${btn('Acompanhar meus pedidos','pedidos')}${btn('Imprimir comprovante','imprimir')}</div></section>`;}
  const d=s.draft,e=s.erros??{},locked=Boolean(s.incerto||s.busy);
  const obrigatorios=['nome_informado','numero_usp_informado','ingresso_ano'];
  const corrigindo=Boolean(d.divergencia||obrigatorios.some(k=>!d[k]||e[k]));
  const marcadas=new Set(d.habilitacoes??[]);
  const pend=disciplinasPendentes(disciplinasDoRascunho(d),c,s.catalogo);
  const own=(c.pedidos??[]).map(p=>`<li><div><strong>${p.protocolo?'Protocolo '+esc(p.protocolo):'Pedido '+esc(p.id.slice(0,8))}</strong><span>${esc(data(p.recebido_em))} · ${esc(p.disciplinas||'Disciplinas não informadas')}</span></div><span class="trt-history-status">${esc(p.situacao)}</span></li>`).join('');
  const resumo=[['Aluno',d.nome_informado||'Identificação a completar'],['Número USP',d.numero_usp_informado||'A informar'],['E-mail USP',c.email??''],['Ingresso',d.ingresso_ano||'A informar']];
  const radio=(v,r)=>`<label class="trt-check"><input type="radio" name="concluira_curso" value="${v}" ${d.concluira_curso===(v==='sim')?'checked':''}> ${r}</label>`;
  const linhas=d.disciplinas?.length?d.disciplinas:[linhaVazia()];
  const prazo=c.encerra_em?`<div class="notice notice-warning" role="note"><strong>Atenção:</strong> os pedidos de exclusão são recebidos até ${esc(data(c.encerra_em))} (horário de Brasília), quando termina o período complementar de exclusão do IPUSP.</div>`:'';
  return `${warning}${c.ensaio?'<p class="notice notice-info" role="status">Ensaio de apresentação com sua identificação real. Não é um pedido acadêmico e não envia e-mail.</p>':''}
    ${!c.aberto?`<div class="notice notice-warning" role="status">O recebimento de pedidos de exclusão está fechado no momento.${c.proxima_abertura?` Próxima abertura: ${esc(data(c.proxima_abertura))}.`:''} Você pode consultar seus pedidos abaixo.</div>`:prazo}
    <form id="exc-form" novalidate aria-busy="${Boolean(s.busy)}"><fieldset class="trt-fieldset" ${locked||!c.aberto?'disabled':''}><legend class="trt-form-title">Pedido de exclusão de disciplinas</legend>
      <section class="panel trt-request"><p class="trt-kicker">1. SOBRE A SOLICITAÇÃO</p><h2>Exclusão de disciplinas</h2>
        <p>Formulário exclusivo para alunos do IPUSP que desejam excluir disciplinas em que estão matriculados neste semestre.</p>
        <p>Ele abre no período complementar de exclusão do IPUSP, depois que termina o período de retificação de matrícula no Júpiter. Este formulário não faz retificação nem inclui disciplinas.</p>
        <p>Informe o código e a turma de cada disciplina, como aparecem no Júpiter. Você pode pedir até ${LIMITE_DISCIPLINAS} disciplinas no mesmo pedido.</p>
        <p class="trt-guidance">O Serviço de Graduação analisa cada disciplina e envia ao seu e-mail USP o resultado de cada uma. Confira depois a sua matrícula no Júpiter.</p></section>
      <section class="panel trt-applicant"><h2>2. Identificação</h2><p class="trt-section-hint">Dados carregados do seu cadastro.</p><dl class="trt-applicant-summary">${resumo.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <details class="trt-corrections" ${corrigindo?'open':''}><summary>Meus dados vieram errados ou em branco</summary><div class="field-grid">${campo('nome_informado','Nome completo',d.nome_informado,{max:500,readOnly:Boolean(c.nome&&!d.divergencia),error:e.nome_informado})}${campo('numero_usp_informado','Número USP',d.numero_usp_informado,{max:15,readOnly:Boolean(c.numero_usp&&!d.divergencia),error:e.numero_usp_informado})}${campo('ingresso_ano','Ano de ingresso',d.ingresso_ano,{max:4,readOnly:Boolean(c.ingresso_ano&&!d.divergencia),error:e.ingresso_ano,hint:c.ingresso_ano?'Vem do seu cadastro.':'Confira e corrija se necessário.'})}</div>${c.nome?`<label class="trt-check"><input type="checkbox" name="divergencia" ${d.divergencia?'checked':''}> Meu nome, número USP ou ano de ingresso está diferente do cadastro</label>`:''}</details></section>
      <section class="panel"><h2>3. Curso</h2><fieldset class="hab-escolha"><legend>Curso e habilitação *</legend>${(c.habilitacoes??[]).map(h=>`<label class="trt-check"><input type="checkbox" name="habilitacao" value="${esc(h.codigo)}" ${marcadas.has(h.codigo)?'checked':''}> ${esc(h.nome)}</label>`).join('')}${erroDe(e,'habilitacoes')}</fieldset>
        <fieldset class="hab-escolha"><legend>Concluirá o curso neste semestre? *</legend>${radio('nao','Não')}${radio('sim','Sim')}${erroDe(e,'concluira_curso')}</fieldset></section>
      <section class="panel trt-confirmation"><h2>4. Declaração de ciência</h2><label class="trt-check"><input type="checkbox" name="declarou" ${d.declarou?'checked':''} aria-describedby="exc-error-declarou"> Declaro estar ciente de que, por este formulário, a exclusão só pode ser pedida no período complementar de exclusão do IPUSP e de que cada disciplina será analisada pelo Serviço de Graduação.</label>${erroDe(e,'declarou')}</section>
      <section class="panel"><h2>5. Disciplinas para exclusão</h2><p class="trt-section-hint">Digite o código; o nome aparece pelo catálogo. Turma como no Júpiter (pode ser só "01").</p><div data-exc-disciplinas>${linhas.map((x,i)=>linhaDisciplina(x,i,s)).join('')}</div>${erroDe(e,'disciplinas')}${linhas.length<LIMITE_DISCIPLINAS?btn('Acrescentar disciplina','acrescentar'):''}
        ${pend.length?`<div class="notice notice-warning" data-exc-pendente><p>Você já tem pedido pendente para ${pend.length===1?'esta disciplina':'estas disciplinas'}: ${esc(pend.join(', '))}. O pedido anterior ainda está em análise; enviar outro não agiliza o atendimento.</p></div>`:''}</section>
      <section class="panel"><div class="trt-section-heading"><h2>6. Observações</h2><span class="trt-optional">Opcional</span></div><label class="field" for="exc-observacoes"><span>Observações</span><textarea name="observacoes" id="exc-observacoes" maxlength="2000" rows="4" aria-describedby="exc-counter">${esc(d.observacoes??'')}</textarea></label><p id="exc-counter" class="trt-counter" data-exc-counter>${(d.observacoes??'').length} de 2.000 caracteres</p><p class="trt-section-hint">O texto fica restrito à equipe e não vai no e-mail ao aluno.</p></section>
      <section class="panel trt-confirmation"><div class="trt-submit"><p class="trt-section-hint">Confira as disciplinas antes de enviar.</p><button type="submit" class="btn btn-primary" ${locked||!c.aberto?'disabled':''}>${s.busy?'Enviando…':'Enviar pedido de exclusão'}</button></div></section>
    </fieldset></form>
    ${s.incerto?`<section class="notice notice-warning"><p>A resposta do envio não foi confirmada. O pedido pode ter sido recebido. A tentativa abaixo usa a mesma referência para evitar duplicação.</p>${btn('Confirmar o mesmo envio','repetir',s.busy?'disabled':'')}</section>`:''}
    <section class="panel trt-meus"><div class="trt-linha-titulo"><h2>Meus pedidos de exclusão de disciplinas</h2><div class="trt-actions">${btn('Atualizar meus pedidos','carregar',locked?'disabled':'')} <a class="btn btn-secondary" href="#/aluno/meus-pedidos">Acompanhar todos os meus pedidos</a></div></div>${own?`<ul class="trt-history">${own}</ul>`:'<p>Você ainda não tem pedidos de exclusão registrados.</p>'}</section>`;
}

export function criarControleExc({config=trtConfig,onDirty=()=>{}}={}){
  const api=config.api?criarClienteTrt(config.api):null;
  let host,modo,abort,geracao=0,consultaFila=0,consultaFicha=0,esperaBusca,esperaCatalogo,consultaCatalogo=0;
  const estadoInicial=()=>({carregando:true,draft:{disciplinas:[linhaVazia()]},catalogo:{},motivos:{},decisoes:{},avisarAluno:true,filtro:'PENDENTE',pagina:0,termo:'',recebido_de:'',recebido_ate:''});
  let s=estadoInicial();
  function cancelarBusca(){clearTimeout(esperaBusca);esperaBusca=null;consultaFila++;s.buscando=false;}
  globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;consultaFicha++;cancelarBusca();s={...estadoInicial(),carregando:false};onDirty(false);paint();});
  // Decisão de identificação no quadro desta página: a fila e a ficha mostram o novo estado.
  globalThis.addEventListener?.('gradip-identificacao-decidida',()=>{if(modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;void listarEquipe();if(s.ficha)void abrirPedido(acao,s.ficha.id);});
  // Janela separada (revisão de UX de 16/12/2026): a principal atualiza a
  // fila quando a separada registra um atendimento; a separada abre o pedido
  // escolhido na fila da principal.
  aoMensagemAtendimento(m=>{if(m?.servico!=='EXC'||modo!=='equipe'||!host?.isConnected||!s.context||s.busy)return;
    if(m.tipo==='atualizado'&&!emJanelaSeparada())void listarEquipe();
    if(m.tipo==='abrir'&&emJanelaSeparada()&&m.id)void abrirPedido(acao,m.id);});
  function paint(){if(host?.isConnected){const foco=captureFocus(host);host.innerHTML=renderExc(s,modo);restoreFocus(host,foco);if(!s.context&&!s.carregando&&!s.autenticada)void loginButton();}}
  function atualizarFila(){const el=host?.querySelector('[data-trt-resultados]');if(el){el.setAttribute('aria-busy',String(Boolean(s.buscando)));el.innerHTML=renderFilaExc(s);const guia=host.querySelector('[data-trt-guia]');if(guia)guia.innerHTML=renderGuiaExc(s);}const aviso=host?.querySelector('[data-trt-queue-message]');if(aviso)aviso.innerHTML=s.ficha||s.abrindo?'':renderAvisosTrt(s);}
  function atualizarFicha(){const el=host?.querySelector('[data-trt-ficha]');if(el)el.innerHTML=renderFichaExc(s);}
  const acessoNegado=e=>['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE','CONTA_NAO_ADMITIDA','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO','ACESSO_NAO_LIBERADO','FORA_DO_ESCOPO'].includes(e.codigo);
  function retirarDados(e){s.context=null;s.ficha=null;s.abrindo=null;s.busy=false;consultaFicha++;s.erro=e.message;s.ok='';s.autenticada=!['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo);paint();}
  async function listarEquipe(){const chamada=++consultaFila,stamp=geracao;
    if(validarPeriodoTrt(s.recebido_de,s.recebido_ate)){s.buscando=false;s.erroBusca='Confira o período de recebimento. A data final deve ser igual ou posterior à inicial.';atualizarFila();return;}
    try{const {resultado:c}=await api.operacao('EXC.PEDIDOS.LISTAR',{estado:s.filtro,pagina:s.pagina,termo:s.termo,recebido_de:s.recebido_de,recebido_ate:s.recebido_ate});
      if(chamada!==consultaFila||stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(s.pagina>0&&s.pagina*50>=c.total){s.pagina=Math.max(0,Math.ceil(c.total/50)-1);return listarEquipe();}
      s.context=c;s.autenticada=true;s.erroBusca='';
    }catch(e){if(chamada!==consultaFila||stamp!==geracao)return;s.erroBusca=e.message;if(acessoNegado(e))retirarDados(e);}
    finally{if(chamada===consultaFila&&stamp===geracao){s.buscando=false;s.carregando=false;if(host?.querySelector('[data-trt-resultados]')&&s.context)atualizarFila();else paint();}}
  }
  function buscar(agora=false){cancelarBusca();consultaFicha++;s.ficha=null;s.abrindo=null;s.pagina=0;s.erro='';s.ok='';s.erroBusca='';s.buscando=true;atualizarFila();atualizarFicha();
    if(agora)void listarEquipe();else esperaBusca=setTimeout(()=>{esperaBusca=null;void listarEquipe();},300);
  }
  async function loginButton(){const target=host?.querySelector('[data-exc-google]'),stamp=geracao;if(!target)return;
    await montarLoginGoogle(target,config.googleClient,async credential=>{try{await api.entrar(credential);if(stamp!==geracao)return;s.autenticada=true;await carregar();}catch(e){if(stamp===geracao){s.erro=e.message;paint();}}},()=>stamp===geracao);
  }
  // Confere no catálogo os códigos digitados que ainda não foram conferidos.
  async function conferirCatalogo(){const stamp=geracao,n=++consultaCatalogo;
    const codigos=[...new Set(disciplinasDoRascunho(s.draft).map(x=>x.codigo).filter(c=>CODIGO.test(c)&&!s.catalogo[c]))];
    if(!codigos.length){paint();return;}
    try{const {resultado:r}=await api.operacao('EC.CATALOGO.CONSULTAR',{codigos});if(stamp!==geracao||n!==consultaCatalogo)return;
      for(const x of r?.disciplinas??[])s.catalogo[x.codigo_informado]=x;}
    catch{for(const c of codigos)s.catalogo[c]={codigo_informado:c,encontrada:0};}
    finally{if(stamp===geracao&&n===consultaCatalogo)paint();}
  }
  async function carregar(){if(modo==='equipe'){cancelarBusca();s.erro='';s.erroBusca='';s.buscando=true;if(s.context)atualizarFila();else{s.carregando=true;paint();}await listarEquipe();return;}
    const stamp=geracao;s.carregando=true;s.erro='';paint();
    try{const {resultado:c}=await api.operacao('EXC.FORMULARIO.CONSULTAR',{});if(stamp!==geracao)return;if(!c)throw new Error('O serviço não devolveu os dados esperados.');
      if(c.declaracao_versao!==DECLARACAO_EXC_EXIBIDA){c.aberto=0;s.erro='As orientações foram atualizadas. Recarregue esta página para lê-las antes de enviar.';}
      if(s.donoRascunho&&s.donoRascunho!==c.email){s.draft={disciplinas:[linhaVazia()]};s.intencao=null;s.incerto=false;s.recibo=null;onDirty(false);}
      s.donoRascunho=c.email;
      s.draft={nome_informado:c.nome??'',numero_usp_informado:c.numero_usp??'',ingresso_ano:c.ingresso_ano??'',habilitacoes:[],disciplinas:[linhaVazia()],...s.draft};
      s.context=c;s.autenticada=true;
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;if(['SESSAO_AUSENTE','SESSAO_INVALIDA','PORTAL_DIVERGENTE'].includes(e.codigo)){s.context=null;s.autenticada=false;}else if(['MODULO_NAO_HABILITADO','PERFIL_SEM_OPERACAO','VINCULO_NAO_CONFIRMADO'].includes(e.codigo))s.autenticada=true;else if(e.codigo==='CONTA_NAO_ADMITIDA'){try{await api.conta();s.autenticada=true;}catch{s.autenticada=false;}}}
    finally{if(stamp===geracao){s.carregando=false;paint();}}
  }
  async function enviar(repetir=false){if(s.busy||(!repetir&&s.incerto))return;
    if(!repetir){const d=s.draft,ano=String(d.ingresso_ano??'').trim(),lista=disciplinasDoRascunho(d);
      const dados={nome_informado:d.nome_informado??'',numero_usp_informado:d.numero_usp_informado??'',ingresso_ano:ano===''&&s.context.ensaio?null:Number(ano),habilitacoes:(s.context.habilitacoes??[]).map(h=>h.codigo).filter(h=>(d.habilitacoes??[]).includes(h)),concluira_curso:d.concluira_curso,
        disciplinas:lista.map(x=>({codigo:x.codigo,turma:x.turma,...(s.catalogo[x.codigo]?.encontrada===1||!x.nome?{}:{nome:x.nome})})),observacoes:d.observacoes??'',declarou:d.declarou===true,declaracao_versao:DECLARACAO_EXC_EXIBIDA,...(d.divergencia?{divergencia:true}:{})};
      s.erros=validarExc(dados,s.context.ano_atual,Boolean(s.context.ensaio),s.catalogo);
      if(Object.keys(s.erros).length){s.erro=Object.values(s.erros).join(' ');paint();host.querySelector('[data-trt-error]')?.focus();return;}
      s.intencao=api.intencao(dados);
    }
    const stamp=geracao;s.busy=true;s.erro='';paint();
    try{const i=s.intencao;const {resultado:r}=await api.operacao('EXC.PEDIDO.ENVIAR',i.dados,i.execucao_id);
      if(stamp!==geracao)return;if(!r||r.id!==i.dados.id)throw Object.assign(new Error('A confirmação recebida precisa ser conferida. Tente confirmar o mesmo envio.'),{codigo:'TRANSPORTE'});
      s.recibo=r;s.disciplinasEnviadas=i.dados.disciplinas.map(x=>s.catalogo[x.codigo]?.codigo??x.codigo);s.incerto=false;s.draft={disciplinas:[linhaVazia()]};s.intencao=null;onDirty(false);
    }catch(e){if(stamp!==geracao)return;s.erro=e.message;s.incerto=e.codigo==='TRANSPORTE';if(!s.incerto)s.intencao=null;
      if(['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo)){s.context=null;s.autenticada=false;}
    }finally{if(stamp===geracao){s.busy=false;paint();host.querySelector('[data-trt-receipt], [data-trt-error]')?.focus();}}
  }
  const avisar=()=>{globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'EXC'});};
  async function reabrirFicha(id,stamp,fichaAtual){const r=await api.operacao('EXC.PEDIDO.ABRIR',{id});if(stamp!==geracao||fichaAtual!==consultaFicha)return;s.ficha=r.resultado;}
  async function acaoAluno(a,b){
    if(a==='acrescentar'){const l=s.draft.disciplinas??[];if(l.length<LIMITE_DISCIPLINAS){s.draft.disciplinas=[...l,linhaVazia()];onDirty(true);paint();host.querySelectorAll('[name="codigo"]')[l.length]?.focus();}return;}
    if(a==='remover'){const i=Number(b.dataset.linha);s.draft.disciplinas=(s.draft.disciplinas??[]).filter((_,k)=>k!==i);if(!s.draft.disciplinas.length)s.draft.disciplinas=[linhaVazia()];onDirty(true);paint();return;}
  }
  async function acao(event){const b=event.target.closest('[data-exc],[data-trt]');if(!b||b.disabled||s.busy)return;const a=b.dataset.exc??b.dataset.trt;
    if(a==='carregar'){await carregar();return;}if(a==='repetir'){await enviar(true);return;}
    if(a==='pedidos'){globalThis.location.hash='#/aluno/meus-pedidos';return;}
    if(a==='imprimir'){globalThis.print();return;}
    if(['acrescentar','remover'].includes(a)){await acaoAluno(a,b);return;}
    if(a==='limpar'){s.termo='';s.recebido_de='';s.recebido_ate='';buscar(true);paint();return;}
    if(a==='aba'){s.abaFicha=b.dataset.fichaAba;atualizarFicha();host.querySelector(`[data-ficha-aba="${s.abaFicha}"]`)?.focus();return;}
    if(a==='janela'&&s.ficha){const id=s.ficha.id;if(abrirJanelaSeparada(urlJanelaPedido(ROTA_EXC,s.filtro,id))){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${id}"]`)?.focus();}else{s.erro='O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.';paint();}return;}
    if(a==='voltar'&&emJanelaSeparada()){globalThis.close?.();return;}
    // Com a janela separada aberta, os pedidos escolhidos na fila abrem lá.
    if(a==='abrir'&&!emJanelaSeparada()&&janelaSeparadaAberta()&&!b.closest?.('[data-ficha-modal]')&&b.dataset.id){avisarOutrasJanelas({tipo:'abrir',servico:'EXC',id:b.dataset.id});focarJanelaSeparada();return;}
    if(a==='desmarcar'&&s.ficha){const o=Number(b.dataset.ordem);delete s.decisoes[o];s.erro='';atualizarFicha();host.querySelector(`[name="decisao_${o}"]`)?.focus();return;}
    if(a==='voltar'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();host.querySelector(`[data-trt="abrir"][data-id="${s.ultimoPedido}"]`)?.focus();if(!host.contains(document.activeElement))host.querySelector('#trt-termo')?.focus();return;}
    if(a==='relatorio'){if(s.gerandoRelatorio)return;const stamp=geracao;s.gerandoRelatorio=true;s.erro='';s.ok='';paint();
      try{const r=await api.operacao('EXC.RELATORIO.GERAR',{});if(stamp!==geracao)return;s.relatorio=r.resultado?.relatorio??null;if(!s.relatorio)s.erro='O serviço não devolveu os relatórios.';}
      catch(e){if(stamp===geracao){s.erro=e.message;if(acessoNegado(e))retirarDados(e);}}finally{if(stamp===geracao){s.gerandoRelatorio=false;paint();}}return;}
    if(a==='anterior'||a==='proxima'){consultaFicha++;s.ficha=null;s.abrindo=null;atualizarFicha();s.pagina=Math.max(0,s.pagina+(a==='anterior'?-1:1));await carregar();return;}
    const stamp=geracao,fichaAtual=++consultaFicha,ordem=Number(b.dataset.ordem);
    try{
      if(a==='abrir'){if(s.ficha?.id!==b.dataset.id){s.reenvio=null;s.avisoTexto='';s.notaTexto='';s.motivos={};s.decisoes={};s.avisarAluno=true;s.abaFicha=null;s.confirmarReabrir=null;}s.ultimoPedido=b.dataset.id;s.abrindo=b.dataset.id;s.erro='';s.ok='';atualizarFicha();await reabrirFicha(b.dataset.id,stamp,fichaAtual);}
      if(a==='nota'&&s.ficha){const f=s.ficha,texto=(s.notaTexto??'').trim();if(!texto){s.erro='Escreva a nota antes de acrescentar.';return;}
        s.busy=true;s.erro='';s.ok='';paint();await api.operacao('EXC.NOTA.ACRESCENTAR',{id:f.id,texto});if(stamp!==geracao)return;s.notaTexto='';s.ok='Nota acrescentada.';await reabrirFicha(f.id,stamp,fichaAtual);}
      if(a==='avisar'&&s.ficha){const f=s.ficha,modelo=b.dataset.modelo==='LIVRE'?'LIVRE':'ATENDIDO',texto=(s.avisoTexto??'').trim();
        if(modelo==='LIVRE'&&texto.length<10){s.erro='Escreva a mensagem ao aluno, com pelo menos 10 caracteres.';return;}
        s.busy=true;s.erro='';s.ok='';paint();
        try{await api.operacao('EXC.ALUNO.AVISAR',{id:f.id,versao:f.versao,modelo,...(modelo==='LIVRE'?{texto}:{}),...(s.reenvio===modelo?{reenviar:true}:{})});s.reenvio=null;if(modelo==='LIVRE')s.avisoTexto='';s.ok='Aviso colocado na fila de envio.';avisar();}
        catch(e){if(e.codigo!=='AVISO_JA_ENVIADO')throw e;s.reenvio=modelo;s.erro=e.message;}
        if(stamp!==geracao)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      // Um Salvar decide as disciplinas marcadas (revisão de UX de 16/12/2026);
      // com todas decididas, o aviso com o resultado vai no mesmo batch se
      // "Avisar o aluno por e-mail" estiver marcado.
      if(a==='salvar'&&s.ficha){const f=s.ficha,lote=decisoesParaSalvar(s,f);
        if(lote.erro){s.erro=lote.erro;return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';s.confirmarReabrir=null;paint();
        await api.operacao('EXC.ITEM.DECIDIR',{id:f.id,versao:f.versao,decisoes:lote.decisoes,avisar:lote.avisar});if(stamp!==geracao)return;
        s.decisoes={};s.motivos={};s.avisarAluno=true;avisar();s.ok=mensagemDoSalvar(lote,f.ensaio);
        await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
      if(a==='reabrir'&&s.ficha){const f=s.ficha;
        if(s.confirmarReabrir!==ordem){s.confirmarReabrir=ordem;s.ok='Reabra só para corrigir um engano. Clique de novo para devolver a disciplina a pendente; o pedido também volta a pendente.';return;}
        cancelarBusca();s.busy=true;s.erro='';s.ok='';s.confirmarReabrir=null;paint();
        await api.operacao('EXC.ITEM.REABRIR',{id:f.id,versao:f.versao,ordem});if(stamp!==geracao)return;
        s.ok='Disciplina reaberta.';avisar();await carregar();if(stamp!==geracao||!s.context)return;await reabrirFicha(f.id,stamp,fichaAtual);}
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
      if(modo==='equipe'){s.filtro=filtroInicial==='CONCLUIDO'?'CONCLUIDO':'PENDENTE';s.pagina=0;s.ficha=null;}
      abort=new AbortController();const options={signal:abort.signal};
      host.addEventListener('click',event=>{void acao(event);},options);
      host.addEventListener('submit',event=>{if(event.target.id==='trt-busca'){event.preventDefault();if(!s.busy)buscar(true);return;}if(event.target.id==='exc-form'){event.preventDefault();void enviar();}},options);
      host.addEventListener('input',event=>{const t=event.target;
        if(modo==='equipe'){if(t.name==='aviso_texto'){s.avisoTexto=t.value;return;}if(t.name==='nota_texto'){s.notaTexto=t.value;return;}if(t.name==='motivo'){s.motivos[Number(t.dataset.ordem)]=t.value;return;}if(t.name==='termo'&&!s.busy){s.termo=t.value;if(!event.isComposing)buscar();else cancelarBusca();}return;}
        if(!t.name)return;
        if(['codigo','turma','nome'].includes(t.name)&&t.dataset.linha!==undefined){const i=Number(t.dataset.linha),l=s.draft.disciplinas??[];if(l[i]){l[i][t.name]=t.value;onDirty(true);
          if(t.name==='codigo'){clearTimeout(esperaCatalogo);esperaCatalogo=setTimeout(()=>void conferirCatalogo(),500);}}return;}
        if(t.name==='habilitacao'){const atual=new Set(s.draft.habilitacoes??[]);t.checked?atual.add(t.value):atual.delete(t.value);s.draft.habilitacoes=[...atual];onDirty(true);return;}
        if(t.name==='concluira_curso'){s.draft.concluira_curso=t.value==='sim';onDirty(true);return;}
        s.draft[t.name]=t.type==='checkbox'?t.checked:t.value;onDirty(true);
        if(t.name==='observacoes')host.querySelector('[data-exc-counter]').textContent=t.value.length+' de 2.000 caracteres';},options);
      host.addEventListener('focusout',event=>{if(modo!=='equipe'&&event.target.name==='codigo'){clearTimeout(esperaCatalogo);void conferirCatalogo();}},options);
      host.addEventListener('compositionend',event=>{if(modo==='equipe'&&event.target.name==='termo'&&!s.busy){s.termo=event.target.value;buscar();}},options);
      host.addEventListener('change',event=>{const t=event.target;if(modo==='equipe'){if(s.busy)return;
          if(t.matches('[data-trt-filter]')){s.filtro=t.value;globalThis.history?.replaceState(null,'',ROTA_EXC+'?estado='+s.filtro);buscar(true);}
          else if(/^decisao_\d+$/.test(t.name)||t.name==='avisar_aluno'){if(t.name==='avisar_aluno')s.avisarAluno=t.checked;else s.decisoes[Number(t.dataset.ordem)]=t.value;s.erro='';atualizarFicha();
            host.querySelector(t.name==='avisar_aluno'?'[name="avisar_aluno"]':`[name="${t.name}"][value="${t.value}"]`)?.focus();}
          else if(['recebido_de','recebido_ate'].includes(t.name)){s[t.name]=t.value;buscar(true);}return;}
        if(t.name==='divergencia')for(const [name,chave] of [['nome_informado','nome'],['numero_usp_informado','numero_usp'],['ingresso_ano','ingresso_ano']]){const el=host.querySelector(`[name="${name}"]`);if(el)el.readOnly=!t.checked&&Boolean(s.context[chave]);}
      },options);
      if(modo==='equipe'){const el=host;aposCarregarFila(carregar(),{acao,ativo:()=>host===el&&el.isConnected,pronto:()=>Boolean(s.context)});}else void carregar();
    },
  };
}
export {DECISAO_EXC};
