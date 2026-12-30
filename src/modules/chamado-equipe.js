// A conversa de um chamado (Chamados, etapa 2): abre, responde, anota, espera,
// muda e conclui. O desenho é de src/ui/chamado-equipe.js. Vale na janela da
// Central, na página "Outros assuntos" e na janela separada.
//
// O rascunho é de um pedido e de uma aba, e só dele (AUD-02, REV-05): texto,
// respostas prontas usadas, resposta retida e envio por confirmar ficam juntos,
// na memória desta janela. Nada passa de um pedido, de uma aba ou de uma pessoa
// para outra.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {urlDeEnvio,criarJanelaDeArquivo,lerAnexoPorBilhete} from './anexos.js';
import {emJanelaSeparada,urlJanelaPorId,abrirJanelaSeparada,avisarOutrasJanelas,aoMensagemAtendimento} from '../ui/ficha-modal.js';
import {pedidoDaRota,semPedidoNaRota} from './gerenciador-rota.js';
import {podeAtenderPedido,verComo} from './filas-estado.js';
import {textoDaRecusa} from '../ui/chamado-textos.js';
import {renderConversa,ROTA_CHAMADOS} from '../ui/chamado-equipe.js';

const VAZIO=()=>({texto:'',prontas:[],retida:null,intencao:null,incerto:false});
const PERDEU=['PEDIDO_NAO_ENCONTRADO','FORA_DO_ESCOPO','PERFIL_SEM_OPERACAO'];
const FEITO={NADA:'Resposta enviada.',AGUARDAR:'Resposta enviada. O prazo fica parado até o solicitante responder.',CONCLUIR:'Resposta enviada. Pedido concluído.'};
export const MENSAGENS={
 VERSAO_SUPERADA:'O pedido mudou enquanto esta tela estava aberta. Nada foi gravado. Confira e tente de novo.',MENSAGEM_NOVA:'Chegou uma mensagem nova. Nada foi gravado. Leia e tente de novo.',
 CHAMADO_ENCERRADO:'Este pedido já foi concluído. Nada foi enviado.',CHAMADO_ABERTO:'Este pedido já está aberto.',
 FALTA_O_LINK:'Para concluir como orientado, mande antes uma mensagem com o link do formulário ou do serviço.',FALTA_EXPLICAR:'Para concluir como não atendido, explique antes o motivo numa mensagem ao solicitante.',
 PRINCIPAL_INVALIDO:'Escolha o pedido principal, da mesma pessoa.',DESFECHO_INEXISTENTE:'Escolha como o pedido termina.',DATA_NAO_SERVE:'Escolha um dia útil depois de hoje, em até um ano.',HA_PERGUNTA:'Há uma pergunta esperando o solicitante. Retome o pedido antes de aguardar outra área.',
 NAO_ESTA_EM_ESPERA:'Este pedido já voltou da espera.',ASSUNTO_IGUAL:'O pedido já está nesse assunto.',ASSUNTO_INDISPONIVEL:'Esse assunto não está mais ativo.',PESSOA_SEM_ACESSO:'Essa pessoa não atende esse assunto.',RESPOSTA_PRONTA_INEXISTENTE:'Uma das respostas prontas mudou de setor ou foi retirada. Confira o texto e envie de novo.',
 AVISO_NAO_FALHOU:'Este e-mail já saiu ou já está na fila.',REENVIO_NAO_CONFIRMADO:'Não deu para saber se o primeiro e-mail saiu. Confirme para enviar outro.',DOCUMENTO_INDISPONIVEL:'Este arquivo não está disponível agora.',
 CHAMADOS_DESLIGADOS:'“Outros assuntos” foi desligado. Recarregue a página.',FILAS_DESLIGADAS:'As filas por pessoa foram desligadas. Recarregue a página.',VER_COMO_SO_LEITURA:'Você está só olhando como outra pessoa. Saia dessa visão para fazer alterações.',
 SESSAO_AUSENTE:'Sua sessão terminou. Entre de novo; o que você escreveu continua aqui.',SESSAO_INVALIDA:'Sua sessão terminou. Entre de novo; o que você escreveu continua aqui.',
};
export const mensagemDaConversa=e=>e?.codigo==='TRANSPORTE'?'Não foi possível falar com o servidor. Tente de novo.':textoDaRecusa(e,MENSAGENS);
// "Respostas prontas" entra depois do que já foi escrito, sem apagar (REV-05).
export const juntarTexto=(antes,novo)=>antes.trim()?antes.replace(/\s+$/,'')+'\n\n'+novo:novo;

export function criarControleConversa({config=trtConfig,fetchImpl=globalThis.fetch,api=config.api?criarClienteTrt(config.api,{fetchImpl}):null,onDirty=()=>{},aoFechar=()=>{},aoConcluir=()=>{},aoMudar=()=>{}}={}){
 let host=null,abort=null,geracao=0,janela=null,envio,s={aba:'resp'},dono=null;
 const rascunhos=new Map();
 const chave=(id,aba)=>`${id}|${aba}`;
 const rascunho=(aba=s.aba)=>{const k=chave(s.id,aba);if(!rascunhos.has(k))rascunhos.set(k,VAZIO());return rascunhos.get(k);};
 const escrito=r=>Boolean(r.texto.trim());
 const temRascunho=()=>[...rascunhos.values()].some(escrito);
 const sujo=()=>onDirty(temRascunho());
 const op=async(codigo,dados,execucao)=>(await api.operacao(codigo,dados,execucao)).resultado;
 const avisar=()=>{globalThis.dispatchEvent?.(new Event('gradip-atendimento-alterado'));avisarOutrasJanelas({tipo:'atualizado',servico:'CHA'});aoMudar();};
 const pode=()=>Boolean(s.chamado)&&!verComo()&&s.chamado.editar!==0&&podeAtenderPedido(s.chamado);

 function desenhar(){return renderConversa({...s,rascunho:rascunho(),pode:pode()});}
 function pintar({foco='',fio=null}={}){
  if(!host?.isConnected)return;
  if(!s.id){host.innerHTML='';return;}
  const antes=foco?null:captureFocus(host),corpo=host.querySelector('.ficha-modal-corpo')?.scrollTop??0,doFio=host.querySelector('[data-conv-fio]')?.scrollTop??0;
  host.innerHTML=desenhar();
  const novoCorpo=host.querySelector('.ficha-modal-corpo'),novoFio=host.querySelector('[data-conv-fio]');if(novoCorpo)novoCorpo.scrollTop=corpo;
  if(novoFio){if(fio==='fim'){const nova=novoFio.querySelector('[data-cha-nova]');novoFio.scrollTop=nova?Math.max(0,nova.offsetTop-novoFio.offsetTop-12):novoFio.scrollHeight;}else novoFio.scrollTop=doFio;}
  const alvo=foco&&host.querySelector(foco);if(alvo)alvo.focus({preventScroll:foco==='.ficha-modal-caixa'});else if(antes)restoreFocus(host,antes);
 }

 // ---- Ler ----
 async function ler({calado=false,foco='',fio=null}={}){
  const g=geracao,id=s.id;if(!calado){s.erro='';pintar({foco:'.ficha-modal-caixa'});}
  try{const c=await op('CHA.CHAMADO.CONSULTAR',{id});if(g!==geracao)return false;s.chamado=c;s.titulo=c.resumo;s.semPedido=false;pintar({foco:foco||(calado?'':'.ficha-modal-caixa'),fio});return true;}
  catch(e){if(g!==geracao)return false;
   if(PERDEU.includes(e.codigo)){if(calado){await perdeu();return false;}s.semPedido=true;s.erro='Pedido não encontrado. Ele pode ter passado para outra pessoa.';}
   else s.erro=mensagemDaConversa(e);
   if(!calado)s.chamado=null;pintar({foco:'[data-conv-erro]'});return false;}
 }
 // Quem estava com o pedido o perdeu no meio: nada se grava, e o texto fica.
 async function perdeu(){
  const g=geracao,texto=rascunho('resp').texto.trim()||rascunho('nota').texto.trim();let passou=null;
  try{passou=(await op('CHA.CHAMADO.DESTINO',{id:s.id})).passou;}catch{/* sem resposta, fica a frase geral */}
  if(g!==geracao)return;s.perdeu={nome:passou?.nome??'',outro_setor:Boolean(passou?.outro_setor),texto};s.ocupado='';avisar();pintar({foco:'[data-conv-erro]'});
 }
 async function depoisDaRecusa(e){
  if(PERDEU.includes(e.codigo))return perdeu();
  const g=geracao;
  if(['MENSAGEM_NOVA','VERSAO_SUPERADA','CHAMADO_ENCERRADO','NAO_ESTA_EM_ESPERA','CHAMADO_ABERTO','HA_PERGUNTA'].includes(e.codigo)){await ler({calado:true,fio:e.codigo==='MENSAGEM_NOVA'?'fim':null});if(g!==geracao||s.perdeu)return;}
  return e;
 }

 // ---- Gravar o que foi escrito: a mesma intenção até ter certeza ----
 async function mandar(r,ocupado){
  const g=geracao,intencao=r.intencao;s.ocupado=ocupado;s.erro='';s.ok='';s.erroTexto='';pintar();
  try{await api.operacao(intencao.codigo,intencao.dados,intencao.execucao_id);}
  catch(e){
   if(e.codigo==='TRANSPORTE')r.incerto=true;else{r.intencao=null;r.incerto=false;}
   if(g!==geracao)return;s.ocupado='';
   if(r.incerto){pintar({foco:'[data-conv-erro]'});return;}
   if(e.codigo==='MENSAGEM_NOVA'){r.retida=intencao.dados.depois;await ler({calado:true,fio:'fim'});if(g===geracao&&!s.perdeu)pintar({foco:'[data-conv-retida]'});return;}
   if(!await depoisDaRecusa(e)||g!==geracao)return;s.erro=mensagemDaConversa(e);pintar({foco:'[data-conv-erro]'});return;
  }
  // Gravado: o rascunho acabou, mesmo que a pessoa já esteja em outro pedido.
  const {codigo,dados}=intencao;Object.assign(r,VAZIO());sujo();avisar();if(g!==geracao)return;s.ocupado='';
  if(codigo==='CHA.CHAMADO.RESPONDER'&&dados.depois==='CONCLUIR'){concluiu(FEITO.CONCLUIR);return;}
  if(!await ler({calado:true,fio:'fim',foco:'#cha-equipe-texto'})||g!==geracao)return;
  s.ok=codigo==='CHA.CHAMADO.ANOTAR'?'Nota guardada. Só a equipe vê.':FEITO[dados.depois];pintar();
 }
 function enviar(depois,{ciente=false}={}){
  const r=rascunho('resp'),c=s.chamado;if(s.ocupado||!c)return;
  if(!r.texto.trim()){s.erroTexto='Escreva a resposta.';pintar({foco:'#cha-equipe-texto'});return;}
  if(r.retida&&!ciente)return;
  // "Mesmo assim" vale só para as mensagens que já estão na tela.
  const prontas=r.prontas.filter(id=>(c.prontas??[]).some(p=>p.id===id));
  r.intencao={codigo:'CHA.CHAMADO.RESPONDER',execucao_id:crypto.randomUUID(),dados:{id:s.id,versao:c.versao,vista:c.vista,texto:r.texto.trim(),prontas,depois}};
  void mandar(r,depois);
 }
 function anotar(){
  const r=rascunho('nota');if(s.ocupado)return;if(!r.texto.trim()){s.erroTexto='Escreva a nota.';pintar({foco:'#cha-equipe-texto'});return;}
  r.intencao={codigo:'CHA.CHAMADO.ANOTAR',execucao_id:crypto.randomUUID(),dados:{id:s.id,texto:r.texto.trim()}};void mandar(r,'NOTA');
 }
 function concluiu(texto){
  const id=s.id;if(emJanelaSeparada()||!aoConcluir(id,texto)){void ler({calado:true}).then(ok=>{if(ok){s.ok=texto;pintar({foco:'.ficha-modal-caixa'});}});return;}
  fechar({calado:true});
 }

 // ---- As outras ações ----
 // Uma gravação sem texto livre: repete a mesma execução se faltou resposta.
 async function gravar(codigo,dados,{feito='',onde=s,depois=null}={}){
  if(s.ocupado)return;const g=geracao;onde.intencao??={codigo,dados,execucao_id:crypto.randomUUID()};
  s.ocupado='OUTRA';s.ok='';s.erro='';if(s.painel)s.painel.erro='';pintar();
  try{await api.operacao(onde.intencao.codigo,onde.intencao.dados,onde.intencao.execucao_id);}
  catch(e){
   if(g!==geracao)return;s.ocupado='';if(e.codigo!=='TRANSPORTE')onde.intencao=null;if(s.painel)s.painel.incerto=e.codigo==='TRANSPORTE';
   if(e.codigo!=='TRANSPORTE'&&!await depoisDaRecusa(e))return;if(g!==geracao)return;
   const texto=e.codigo==='TRANSPORTE'?'Não deu para confirmar se gravou. Tente de novo: nada se repete.':mensagemDaConversa(e);
   if(s.painel&&s.chamado?.situacao!=='ENCERRADO')s.painel.erro=texto;else{s.painel=null;s.erro=texto;}pintar({foco:'[data-conv-erro]'});return;
  }
  onde.intencao=null;avisar();if(g!==geracao)return;s.ocupado='';s.painel=null;s.area=null;
  if(depois){depois();return;}
  if(await ler({calado:true})&&g===geracao){s.ok=feito;pintar({foco:s.chamado.situacao==='ENCERRADO'?'.ficha-modal-caixa':'#cha-equipe-texto'});}
 }
 const ate=()=>({id:s.id,versao:s.chamado.versao});
 function abrirPainel(tipo){
  s.painel={tipo,dados:tipo==='area'?{lembrete:s.chamado.lembrete_padrao}:tipo==='desfecho'?{desfecho:s.chamado.desfechos[0]?.codigo}:{},erro:''};s.pessoasDoAssunto=null;s.ok='';s.erro='';
  pintar({foco:'[data-conv-form] :is(input,select,textarea)'});
 }
 function enviarPainel(){
  const {tipo,dados:d}=s.painel,falta=(texto,foco)=>{s.painel.erro=texto;pintar({foco:'[data-conv-erro]'});return foco;};
  if(s.painel.intencao){void gravar('', {}, {onde:s.painel,depois:tipo==='desfecho'?()=>concluiu('Pedido concluído.'):null});return;}
  if(tipo==='previsao'){if(!d.data)return falta('Escolha a data nova.');if((d.frase??'').trim().length<3)return falta('Escreva o que dizer ao solicitante.');void gravar('CHA.CHAMADO.PREVISAO',{...ate(),data:d.data,frase:d.frase.trim()},{onde:s.painel,feito:'Data nova gravada. O solicitante foi avisado.'});}
  else if(tipo==='area')void gravar('CHA.CHAMADO.AGUARDAR_AREA',{...ate(),area:d.area?.trim()||null,lembrete:d.lembrete||null},{onde:s.painel,feito:'O pedido foi para “Em espera”.'});
  else if(tipo==='assunto'){if(!d.assunto)return falta('Escolha o assunto novo.');void gravar('CHA.CHAMADO.MUDAR_ASSUNTO',{...ate(),assunto:d.assunto,...(d.pessoa_id?{pessoa_id:d.pessoa_id}:{})},{onde:s.painel,feito:'Assunto alterado.'});}
  else if(tipo==='desfecho'){if(!d.desfecho)return falta('Escolha como o pedido termina.');if(d.desfecho==='DUPLICADO'&&!d.principal_id)return falta('Escolha o pedido principal.');
   void gravar('CHA.CHAMADO.ENCERRAR',{...ate(),vista:s.chamado.vista,desfecho:d.desfecho,...(d.desfecho==='DUPLICADO'?{principal_id:d.principal_id}:{})},{onde:s.painel,depois:()=>concluiu('Pedido concluído.')});}
 }
 async function listarPessoas(assunto){
  const g=geracao,p=s.painel;s.pessoasDoAssunto=null;if(!assunto){pintar();return;}pintar();
  try{const r=await op('ATE.DESTINO.LISTAR',{servicos:[assunto]});if(g===geracao&&s.painel===p&&p.dados.assunto===assunto){s.pessoasDoAssunto=r.pessoas;pintar();}}catch{/* de outro setor: vai para quem cuida do assunto */}
 }
 async function abrirArquivo(id){
  const g=geracao,d=s.chamado?.mensagens.flatMap(m=>m.arquivos??[]).find(x=>x.id===id);if(!d||s.abrindo)return;s.abrindo=id;s.erro='';pintar();
  try{envio??=await urlDeEnvio({config,fetchImpl});const {bytes}=await lerAnexoPorBilhete({api,operacao:'CHA.ANEXO.ABRIR',dados:{id:s.id,documento_id:id},documento_id:id,envioUrl:envio,fetchImpl});if(g!==geracao)return;janela??=criarJanelaDeArquivo();s.abrindo='';pintar();await janela.abrir({nome:d.nome,conteudo:bytes,nota:'Arquivo do pedido, conferido pelo código de integridade.'});}
  catch(e){if(g!==geracao)return;s.abrindo='';if(!await depoisDaRecusa(e)||g!==geracao)return;s.erro=mensagemDaConversa(e);pintar({foco:'[data-conv-erro]'});}
 }

 // ---- Abrir e fechar ----
 function abrir(id,{titulo=''}={}){geracao++;s={id,titulo,aba:'resp'};if(host)void ler({fio:'fim'});}
 function fechar({calado=false}={}){
  if(s.ocupado&&!calado)return;const id=s.id;geracao++;s={aba:'resp'};if(host)host.innerHTML='';if(!calado&&id)aoFechar(id);
 }
 const separar=()=>{const id=s.id;if(abrirJanelaSeparada(urlJanelaPorId(ROTA_CHAMADOS,id)))fechar();else{s.erro='O navegador bloqueou a janela separada. Permita janelas deste portal e tente de novo.';pintar({foco:'[data-conv-erro]'});}};
 function clique(e){
  const b=e.target.closest?.('[data-conv],[data-trt]');if(!b||b.disabled||!host.contains(b))return;
  if(b.dataset.trt){e.stopPropagation();if(b.dataset.trt==='voltar'){if(emJanelaSeparada())globalThis.close?.();else fechar();}else if(b.dataset.trt==='janela')separar();return;}
  const a=b.dataset.conv,r=rascunho();
  if(a==='aba'){if(s.aba!==b.dataset.aba){s.aba=b.dataset.aba;s.erroTexto='';pintar({foco:`#cha-aba-${s.aba}`});}}
  else if(a==='enviar')enviar(b.dataset.depois);
  else if(a==='mesmo-assim'){const depois=r.retida;enviar(depois,{ciente:true});}
  else if(a==='descartar'){Object.assign(r,VAZIO());sujo();s.ok='Rascunho descartado.';pintar({foco:'#cha-equipe-texto'});}
  else if(a==='confirmar'){if(r.intencao)void mandar(r,r.intencao.dados.depois??'NOTA');}
  else if(a==='anotar')anotar();
  else if(a==='nota-depois'){s.notaDepois=true;s.aba='nota';pintar({foco:'#cha-equipe-texto'});}
  else if(a==='painel')abrirPainel(b.dataset.painel);
  else if(a==='fechar-painel'){s.painel=null;pintar({foco:'#cha-equipe-texto'});}
  else if(a==='retomar')void gravar('CHA.CHAMADO.RETOMAR',ate(),{feito:'O pedido voltou para “Para fazer”.'});
  else if(a==='reabrir')void gravar('CHA.CHAMADO.REABRIR',ate(),{feito:'Pedido reaberto, com prazo novo.'});
  else if(a==='reenviar')reenviar(b.dataset.id,b.dataset.confirmar==='1');
  else if(a==='arquivo')void abrirArquivo(b.dataset.id);
  else if(a==='recarregar')void ler();
  else if(a==='fechar')fechar({});
  else if(a==='copiar')void copiar();
 }
 function reenviar(mensagem_id,confirmar){
  const m=s.chamado.emails.find(x=>x.id===mensagem_id);if(!m)return;if(m.estado==='ENVIO_INCERTO'&&!confirmar){s.reenvio=mensagem_id;pintar({foco:'[data-confirmar="1"]'});return;}
  s.reenvio=null;void gravar('ATE.NOTIFICACAO.REENVIAR',{origem:'CHA',id:s.id,servico:s.chamado.assunto.codigo,mensagem_id,...(confirmar?{confirmar:true}:{})},{feito:'O e-mail voltou para a fila de envio.'});
 }
 async function copiar(){try{await globalThis.navigator.clipboard.writeText(s.perdeu.texto);s.perdeu.copiado=true;}catch{host.querySelector('#conv-perdido')?.select();}rascunho('resp').texto='';rascunho('nota').texto='';sujo();if(s.perdeu.copiado)pintar();}
 function digitou(e){
  const t=e.target;if(t.id==='cha-equipe-texto'){const r=rascunho();r.texto=t.value;if(s.erroTexto){s.erroTexto='';const el=host.querySelector('#cha-equipe-erro');if(el)el.textContent='';t.setAttribute('aria-invalid','false');}sujo();return;}
  const f=t.closest?.('[data-conv-form]');if(!f)return;if(f.dataset.convForm==='espera'){s.area??={area:s.chamado.area??'',lembrete:s.chamado.lembrete??''};s.area[t.name]=t.value;}else if(s.painel&&t.type!=='radio')s.painel.dados[t.name]=t.value;
 }
 function mudou(e){
  const t=e.target;
  if(t.matches('[data-conv-pronta]')){const p=s.chamado.prontas.find(x=>x.id===t.value);if(!p)return;const r=rascunho('resp');r.texto=juntarTexto(r.texto,p.texto);if(!r.prontas.includes(p.id))r.prontas.push(p.id);sujo();pintar({foco:'#cha-equipe-texto'});const el=host.querySelector('#cha-equipe-texto');el?.setSelectionRange(el.value.length,el.value.length);return;}
  if(!s.painel||!t.closest('[data-conv-form]'))return;
  if(t.name==='desfecho'){s.painel.dados.desfecho=t.value;s.painel.erro='';pintar();}
  else if(t.name==='assunto'){s.painel.dados={assunto:t.value};void listarPessoas(t.value);}
 }
 function submeter(e){
  const f=e.target.closest?.('[data-conv-form]');if(!f)return;e.preventDefault();
  if(f.dataset.convForm!=='espera'){enviarPainel();return;}
  const d=s.area??{area:s.chamado.area??'',lembrete:s.chamado.lembrete??''};void gravar('CHA.CHAMADO.AGUARDAR_AREA',{...ate(),area:d.area.trim()||null,lembrete:d.lembrete||null},{feito:'Área e lembrete salvos.'});
 }
 // Ctrl + Enter faz só o que a aba aberta faz; a resposta retida pede o clique.
 function tecla(e){
  if(e.key!=='Enter'||!(e.ctrlKey||e.metaKey)||e.target.id!=='cha-equipe-texto')return;e.preventDefault();const r=rascunho();if(s.ocupado||r.incerto||r.retida)return;if(s.aba==='nota')anotar();else enviar('NADA');
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;rascunhos.clear();onDirty(false);s={aba:'resp'};if(host)host.innerHTML='';});
 // Transferido ou devolvido por esta pessoa, ou por outra da chefia, pela faixa.
 globalThis.addEventListener?.('gradip-pedido-movido',e=>{if(host&&s.id&&e.detail?.itens?.some(i=>i.id===s.id)&&!s.ocupado)fechar();});
 aoMensagemAtendimento(m=>{if(m?.servico==='CHA'&&m.tipo==='abrir'&&emJanelaSeparada()&&host&&m.id)abrir(m.id);});
 return {
  abrir,fechar,aberta:()=>Boolean(s.id),temRascunho,operacaoPendente:()=>Boolean(host?.isConnected&&s.ocupado),
  // Outra conta entrou nesta janela: nada do que a anterior escreveu aparece.
  definirConta(id){if(id&&dono&&id!==dono){rascunhos.clear();sujo();}if(id)dono=id;},
  // A Central manda o pedido no endereço, como nos outros gerenciadores.
  montar(el,{doEndereco=false}={}){
   if(el===host)return;abort?.abort();geracao++;s={aba:'resp'};host=el;if(!host)return;
   abort=new AbortController();const o={signal:abort.signal};host.innerHTML='';
   host.addEventListener('click',clique,o);host.addEventListener('input',digitou,o);host.addEventListener('change',mudou,o);host.addEventListener('submit',submeter,o);host.addEventListener('keydown',tecla,o);
   host.addEventListener('toggle',e=>{if(e.target.matches?.('[data-conv-historico]'))s.historicoAberto=e.target.open;},{...o,capture:true});
   const id=doEndereco?pedidoDaRota():null;if(id){if(!emJanelaSeparada())globalThis.history?.replaceState(null,'',semPedidoNaRota());abrir(id);}
  },
 };
}
