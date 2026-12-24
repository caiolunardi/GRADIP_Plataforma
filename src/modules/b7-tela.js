// Ciclo de uma tela B7: usa a sessão e o cliente dos demais formulários.
// Uma resposta de gravação incerta conserva a mesma execução para a retomada.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {esc} from '../ui/escape.js';
export const botao=(texto,acao,extra='')=>`<button type="button" class="btn btn-secondary" data-b7="${acao}" ${extra}>${esc(texto)}</button>`;
export const campo=(nome,rotulo,valor='',tipo='text',extra='')=>`<label class="field"><span>${esc(rotulo)}</span><input name="${esc(nome)}" type="${tipo}" value="${esc(valor??'')}" ${extra}></label>`;
export const check=(nome,rotulo,valor)=>`<label class="trt-check"><input type="checkbox" name="${esc(nome)}" ${valor?'checked':''}> ${esc(rotulo)}</label>`;
export const opcoes=(itens,valor)=>itens.map(([v,t])=>`<option value="${esc(v)}" ${String(valor??'')===String(v)?'selected':''}>${esc(t)}</option>`).join('');
const mensagens={
 PREVIA_DESATUALIZADA:'Os dados mudaram desde a consulta. Atualize a tela e gere uma nova prévia antes de confirmar.',VERSAO_SUPERADA:'Este registro mudou em outra sessão. Atualize a ficha antes de salvar.',IMPORTACAO_BLOQUEADA:'A importação tem bloqueios. Confira a prévia e corrija o arquivo indicado.',REVISAO_PENDENTE:'Confirme a conferência dos valores do PDF original.',REVISAO_INCOMPLETA:'Abra todas as páginas da revisão com esta conta antes de confirmar. Se a revisão venceu, percorra as páginas novamente.',OFERTA_A_REVISAR:'A oferta contém vínculos a revisar. Conserve a oferta ou confirme explicitamente o descarte antes de alterá-la.',OFERTA_INVALIDA:'Confira a oferta: use os currículos ativos, sem repetir habilitação, e períodos de 1 a 20.',CODIGO_EM_USO:'Esse código já pertence a uma disciplina ou consta como código anterior. Confira a identidade antes de usá-lo.',DISCIPLINA_SUBSTITUIDA:'A disciplina foi substituída e permanece apenas para consulta.',PERIODO_NAO_CONFIGURADO:'Configure o ano e o semestre da preparação da grade.',CREDITOS_FORA_DA_FAIXA:'Crédito novo ou alterado deve ser um inteiro de 0 a 99. Um valor já gravado acima de 99 pode permanecer.',CORPO_GRANDE_DEMAIS:'O conjunto de dados excede o limite da operação. Divida o relatório por habilitação e importe um arquivo de cada vez.',

 PASTA_EM_TRANSFERENCIA:'O adaptador está transferindo anexos desta pessoa. Aguarde a conclusão antes de mudar a pasta.',
 PASTA_DO_ALUNO_INDISPONIVEL:'Confira a pasta da pessoa no Gerenciador de Pessoas. Se houver transferência pendente, aguarde a conclusão pelo adaptador e atualize a ficha.',
 COL_ENSAIO_RESTRITO:'O recebimento está em ensaio restrito à administração.',COLACAO_ALTERADA:'A colação de referência mudou. Atualize o formulário.',CONFERENCIA_INICIADA:'A equipe já iniciou a conferência. Solicite os ajustes ao Serviço de Graduação.',SEM_ALTERACOES:'Nenhuma alteração foi identificada.',PEDIDO_ATIVO_EXISTENTE:'Você já tem um pedido nesta colação. Atualize o formulário para consultá-lo.',
 ETAPA_NAO_PERMITE:'A ficha está em outra etapa. Atualize os dados.',DOCUMENTOS_PENDENTES:'Há anexos que ainda não chegaram. Confira os documentos antes de avançar.',DOCUMENTOS_NAO_CONFERIDOS:'Confira o RG e a certidão antes de avançar.',REQUISITOS_PENDENTES:'Confira os requisitos de todas as habilitações concluídas.',COLACAO_PENDENTE:'Registre a colação de todas as habilitações concluídas.',
 REGRAS_MUDARAM_DURANTE_ANALISE:'As regras mudaram durante a análise. Leia o histórico novamente.',ANALISE_DESATUALIZADA:'A ficha, o documento ou as regras mudaram. Faça nova análise antes de confirmar.',HISTORICO_INDISPONIVEL:'Selecione um histórico PDF recebido nesta ficha.',
 MODELO_NAO_CONFIGURADO:'Configure o modelo do documento em Configurações.',GENERO_NAO_INFORMADO:'Informe a concordância dos documentos na ficha da pessoa.',SIGNATARIO_NAO_CONFIGURADO:'Cadastre o signatário nas configurações.',DATA_COLACAO_NAO_CONFIGURADA:'Configure a data da colação.',DOCUMENTO_JA_GERADO:'Este documento já foi gerado. Para emitir outra versão, informe o motivo da regeneração.',GERACAO_EM_CURSO:'A geração anterior ainda está na fila.',AVISO_EM_ENSAIO:'O ensaio não envia e-mail.',AVISO_JA_ENVIADO:'O aviso já foi solicitado. Marque o reenvio conscientemente para solicitar outro.',
 COLACAO_JA_EXISTE:'Esta colação já existe. Escolha-a na lista.',
 DOCUMENTO_EM_ENSAIO:'Processos de ensaio não geram documentos oficiais.',TAREFA_EM_EXECUCAO:'O adaptador está concluindo uma tarefa desta ficha. Atualize em instantes antes de cancelar ou retornar.',DIPLOMA_JA_EXPEDIDO:'A expedição já foi registrada. Para reabrir a conferência, revise primeiro esse registro com motivo na etapa Diploma.',COL_ENSAIO_SEM_EMAIL:'O ensaio não envia e-mail.',AVISO_JA_SOLICITADO:'O aviso já foi solicitado. Marque o reenvio conscientemente para enviar outro.',LEITURA_INDISPONIVEL:'A leitura expirou ou o acesso mudou. Abra o documento novamente.',ACESSO_RESTRITO_A_COLACAO:'Esta conta tem acesso apenas ao pedido de colação enquanto aguarda identificação.',
};
export const mensagemB7=e=>mensagens[e.codigo]??e.message??'Não foi possível concluir a operação.';
export function criarTelaB7({exibirLogin=true,config=trtConfig,onDirty=()=>{},inicial=()=>({}),render,carregar,acao,submit,input,limpar=()=>{}}){
 const api=criarClienteTrt(config.api);let host,abort,geracao=0,dirty=false,acaoEmCurso=false,s=inicial();
 const contexto=()=>{const stamp=geracao,estado=s,el=host;return {...ctx,s:estado,host:el,atual:()=>stamp===geracao&&el?.isConnected,pintar:()=>{if(stamp===geracao)pintar();},marcar:v=>{if(stamp===geracao)ctx.marcar(v);},consultar:async(op,d={})=>{const r=await api.operacao(op,d);if(stamp!==geracao)throw Object.assign(new Error('Consulta substituída.'),{codigo:'CONSULTA_SUBSTITUIDA'});return r.resultado;},gravar:async(op,d,apos)=>{if(stamp===geracao)await ctx.gravar(op,d,apos);}};};
 const ctx={api,get s(){return s;},get host(){return host;},atual:()=>host?.isConnected,
  marcar(v=true){dirty=v;onDirty(v);},pintar,carregar:recarregar,
  async consultar(op,d={}){return (await api.operacao(op,d)).resultado;},
  async gravar(op,d,apos){if(s.busy||s.intencao)return;const i={op,d,exec:crypto.randomUUID(),apos};s.intencao=i;await gravarIntencao();},
 };
 function pintar(){if(!host?.isConnected)return;const f=captureFocus(host),rolagem=host.querySelector('.ficha-modal-corpo')?.scrollTop??0;host.innerHTML=`${s.erro?`<p class="notice notice-warning" role="alert" tabindex="-1" data-b7-error>${esc(s.erro)}</p>`:''}${s.ok?`<p class="notice notice-info" role="status">${esc(s.ok)}</p>`:''}${s.intencao&&!s.busy?`<section class="notice notice-warning"><p>A confirmação da gravação não chegou. Confirme a mesma operação antes de continuar.</p>${botao('Confirmar mesma operação','repetir')}</section>`:''}${s.carregando?'<p role="status">Carregando…</p>':s.semSessao?`<section class="panel"><h2>Entre com sua conta Google</h2>${exibirLogin?'<div data-b7-google></div>':'<p>Use o acesso do Gerenciador de Pessoas para consultar esta fila.</p>'} </section>`:render(s)}`;restoreFocus(host,f);avisosNaJanela(rolagem);
  if(s.semSessao&&exibirLogin){const stamp=geracao;void montarLoginGoogle(host.querySelector('[data-b7-google]'),config.googleClient,async cred=>{try{await api.entrar(cred);if(stamp===geracao)await recarregar();}catch(e){if(stamp===geracao){s.erro=mensagemB7(e);pintar();}}},()=>stamp===geracao&&host?.isConnected);}
 }
 // Com uma janela aberta, os avisos aparecem dentro dela (atrás ninguém os vê)
 // e a rolagem se mantém quando a mesma tela é redesenhada.
 function avisosNaJanela(rolagem){const corpo=host.querySelector('.ficha-modal-corpo');if(!corpo)return;corpo.scrollTop=rolagem;const avisos=[...host.children].filter(x=>x.classList.contains('notice'));if(avisos.length){corpo.prepend(...avisos);corpo.scrollTop=0;}}
 function focarJanela(){const caixa=host?.querySelector('.ficha-modal-caixa');if(caixa){if(!caixa.contains(document.activeElement))caixa.focus();}else if(s.focoVolta){const id=s.focoVolta;s.focoVolta=null;[...host.querySelectorAll('.ger-cartao')].find(x=>x.dataset.id===id)?.focus();}}
 async function recarregar(){if(!host||s.busy||s.intencao)return;const stamp=geracao;s.carregando=true;s.erro='';pintar();try{await carregar(contexto());if(stamp!==geracao)return;s.semSessao=false;ctx.marcar(false);}catch(e){if(stamp!==geracao)return;s.erro=mensagemB7(e);s.semSessao=['SESSAO_AUSENTE','SESSAO_INVALIDA'].includes(e.codigo);}finally{if(stamp===geracao){s.carregando=false;pintar();}}}
 async function gravarIntencao(){const i=s.intencao;if(!i||s.busy)return;const stamp=geracao,el=host;s.busy=true;s.erro='';pintar();el?.setAttribute('inert','');el?.setAttribute('aria-busy','true');try{const r=await api.operacao(i.op,i.d,i.exec);if(stamp!==geracao)return;s.intencao=null;ctx.marcar(false);s.ok='Alteração registrada.';globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));if(i.apos)await i.apos(r,contexto());}catch(e){if(stamp!==geracao)return;if(e.codigo!=='TRANSPORTE')s.intencao=null;s.erro=mensagemB7(e);}finally{if(stamp===geracao){s.busy=false;pintar();if(!acaoEmCurso){el?.removeAttribute('inert');el?.removeAttribute('aria-busy');}host?.querySelector('[data-b7-error]')?.focus();}}}
 async function evento(fn,event){if(!fn||s.busy||s.intencao||acaoEmCurso)return;
  if(s.lote?.some(x=>x.incerto)&&event.dataset?.b7!=='repetir-lote')return;
  if(dirty&&['fechar','colacao','colacoes','etapa','novo','nova-colacao','lista','ficha','config','anterior','proxima','carregar','atualizar','pedidos-col','pedido-col','col-anterior','col-proxima','atualizar-pedido','entrada-anterior','entrada-proxima'].includes(event.dataset?.b7)&&!globalThis.confirm('Há alterações não salvas. Deseja descartá-las?'))return;
  const stamp=geracao,el=host,foco=captureFocus(host);acaoEmCurso=true;
  try{
   // O manipulador captura os dados do formulário antes de suspender. Durante
   // a espera, a interface precisa refletir o bloqueio já aplicado aos eventos;
   // assim um segundo clique não some enquanto a consulta anterior termina.
   const pendente=fn(contexto(),event);el?.setAttribute('inert','');el?.setAttribute('aria-busy','true');await pendente;
  }catch(e){if(stamp===geracao){s.erro=mensagemB7(e);pintar();}}
  finally{if(stamp===geracao){acaoEmCurso=false;el?.removeAttribute('inert');el?.removeAttribute('aria-busy');restoreFocus(el,foco);focarJanela();host?.querySelector('[data-b7-error]')?.focus();}}
 }

 const reset=()=>{host?.removeAttribute('inert');host?.removeAttribute('aria-busy');geracao++;limpar(s);s=inicial();dirty=false;acaoEmCurso=false;onDirty(false);pintar();};
 globalThis.addEventListener?.('gradip-sessao-encerrada',reset);
 globalThis.addEventListener?.('gradip-sessao-iniciada',()=>{reset();if(host)void recarregar();});
 return {api,operacaoPendente:()=>Boolean(s.busy||s.intencao||acaoEmCurso||s.lote?.some(x=>x.incerto)),montar(el){if(host===el)return;abort?.abort();reset();host=el;if(!host)return;abort=new AbortController();const o={signal:abort.signal};host.addEventListener('click',e=>{const b=e.target.closest('[data-b7]');if(!b||!host.contains(b))return;e.preventDefault();if(b.dataset.b7==='repetir'){void gravarIntencao();return;}void evento(acao,b);},o);host.addEventListener('submit',e=>{e.preventDefault();void evento(submit,e.target);},o);for(const name of ['input','change'])host.addEventListener(name,e=>{if(!s.busy&&!s.intencao)input?.(ctx,e.target,e.type);},o);void recarregar();},estado:()=>s};
}
