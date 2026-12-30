// "Outros assuntos" e "O meu pedido" (Chamados, etapa 2): busca, envia e guarda
// o que a pessoa escreveu. O desenho é de src/ui/pedido-chamado.js.
// O rascunho fica só na memória desta aba, separado por pedido: sobrevive à
// sessão vencida e à troca de tela, e some ao sair da conta.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {montarLoginGoogle} from '../ui/google-login.js';
import {captureFocus,restoreFocus} from '../ui/focus.js';
import {prepararAnexo,resumoDosAnexos,enviarAnexosDoPedido,urlDeEnvio,lerAnexoProprio,criarJanelaDeArquivo,MENSAGENS} from './anexos.js';
import {textoDaRecusa,SEM_SESSAO,SEM_ACESSO,LIMITE_DE_ARQUIVOS,dia} from '../ui/chamado-textos.js';
import {renderEntrar,renderEscolha,renderComFormulario,renderEscrever,renderRecibo,renderPedido,renderNaoEncontrado,renderFechado,renderFalha,campoAberto} from '../ui/pedido-chamado.js';

const OUTRO='CHA.OUTRO';
const VAZIO=()=>({texto:'',resumo:'',arquivos:[],intencao:null,incerto:false,erros:{}});
export const chaveDaTela=sub=>!sub?'':sub.tela==='pedido'?'pedido:'+sub.id:sub.sobre?`sobre:${sub.sobre.origem}.${sub.sobre.id}`:'outros';
export function validarNovo({resumo,texto},{comResumo=true}={}){
 const e={};
 if(comResumo&&(resumo??'').trim().length<3)e.resumo='Escreva um resumo em uma linha.';
 if(!(texto??'').trim())e.texto='Escreva a mensagem.';
 return e;
}
// O resumo do pedido ligado a outro sai do anterior: a pessoa escreve só o texto.
export const resumoSobre=s=>('Sobre: '+s.titulo).slice(0,120).trim();

export function criarControleChamadoAluno({config=trtConfig,fetchImpl=globalThis.fetch,onDirty=()=>{}}={}){
 const api=criarClienteTrt(config.api,{fetchImpl});
 let host=null,sub=null,abort,geracao=0,janela=null,tela={};
 const rascunhos=new Map();
 const rascunho=()=>{const k=chaveDaTela(sub);if(!rascunhos.has(k))rascunhos.set(k,VAZIO());return rascunhos.get(k);};
 const escrito=r=>Boolean(r.texto.trim()||r.resumo.trim()||r.arquivos.length);
 const estado=()=>({...tela,...rascunho(),escrito:escrito(rascunho())});
 const sujo=()=>onDirty(escrito(rascunho()));

 function desenhar(){
  const s=estado();
  if(s.carregando)return '<section class="panel"><p role="status">Carregando…</p></section>';
  if(s.entrar)return renderEntrar(s);
  if(s.naoEncontrado)return renderNaoEncontrado();
  if(sub.tela==='pedido')return s.pedido?renderPedido(s):renderFalha(s);
  if(s.recibo)return renderRecibo(s);
  if(!s.formulario)return renderFalha(s);
  if(s.formulario.posicao!=='ABERTA'||!s.formulario.cadastro)return renderFechado({semCadastro:s.formulario.posicao==='ABERTA'});
  if(sub.sobre)return s.sobre?renderEscrever(s):renderFalha(s);
  const a=s.formulario.assuntos.find(x=>x.codigo===s.assunto);
  return !a?renderEscolha(s):a.formularios.length&&!s.outraDuvida?renderComFormulario(s,a):renderEscrever(s,a);
 }
 function pintar({foco=''}={}){
  if(!host?.isConnected)return;
  const antes=foco?null:captureFocus(host);host.innerHTML=desenhar();host.setAttribute('aria-busy',String(Boolean(tela.enviando||tela.carregando)));
  if(tela.entrar){const g=geracao;void montarLoginGoogle(host.querySelector('[data-cha-google]'),config.googleClient,async c=>{try{await api.entrar(c);if(g===geracao)await carregar();}catch(e){if(g===geracao){tela.erro=e.message;pintar();}}},()=>g===geracao&&Boolean(tela.entrar));return;}
  const alvo=foco&&host.querySelector(foco);if(alvo)alvo.focus();else if(antes)restoreFocus(host,antes);
 }
 // Uma sessão vencida pede para entrar e mantém tudo o que foi escrito.
 function falhou(e,{foco='[data-cha-erro]'}={}){
  tela.enviando=false;tela.progresso='';
  if(SEM_ACESSO.includes(e.codigo)){tela.entrar=true;tela.erro=SEM_SESSAO.includes(e.codigo)?'':e.message;pintar();return;}
  tela.erro=textoDaRecusa(e);pintar({foco});
 }
 async function carregar({foco='[data-cha-foco]',calado=false}={}){
  const g=geracao;if(!calado){tela={...tela,carregando:true,entrar:false,erro:''};pintar();}
  try{
   const envio=tela.envio===undefined?urlDeEnvio({config,fetchImpl}):tela.envio;
   if(sub.tela==='pedido'){const r=await api.operacao('CHA.PEDIDO.CONSULTAR',{id:sub.id});if(g!==geracao)return;tela.pedido=r.resultado;tela.naoEncontrado=!r.resultado;}
   else{
    const f=await api.operacao('CHA.FORMULARIO.CONSULTAR',{});if(g!==geracao)return;tela.formulario=f.resultado;
    if(sub.sobre&&!tela.sobre){tela.sobre=await anterior(sub.sobre);if(g!==geracao)return;tela.naoEncontrado=!tela.sobre;}
   }
   tela.envio=await envio;if(g!==geracao)return;tela.carregando=false;pintar({foco});
  }catch(e){if(g!==geracao)return;tela.carregando=false;if(e.codigo==='FORA_DO_ESCOPO'){tela.naoEncontrado=true;pintar({foco});}else falhou(e);}
 }
 // O pedido de que a pergunta fala: um formulário já decidido ou um chamado encerrado.
 async function anterior({origem,id}){
  if(origem==='CHA'){const p=(await api.operacao('CHA.PEDIDO.CONSULTAR',{id})).resultado;return p&&{origem,id,titulo:p.resumo,situacao:`${p.situacao_publica} em ${dia(p.encerrado_em)}`,assunto:p.assunto_codigo??null};}
  const p=(await api.operacao('TRT.FORMULARIO.CONSULTAR',{acompanhamento:true,pagina:0,estado:'ENCERRADA',pedido_id:id})).resultado?.detalhe;
  return p&&{origem,id,titulo:`${p.tipo}, recebido em ${dia(p.recebido_em)}`,situacao:p.situacao};
 }
 // ---- Enviar: a mesma intenção até ter certeza da resposta ----
 // Sem resposta, o texto trava e a pessoa confirma o mesmo envio: o servidor
 // reconhece a repetição e não cria outro pedido nem outra mensagem.
 async function mandar(codigo,dados,{depois}){
  const r=rascunho(),g=geracao;if(tela.enviando)return;
  r.intencao??={codigo,execucao_id:crypto.randomUUID(),dados};
  tela.enviando=true;tela.erro='';tela.avisoFeito='';r.incerto=false;pintar();
  let resposta;
  try{resposta=await api.operacao(r.intencao.codigo,r.intencao.dados,r.intencao.execucao_id);}
  catch(e){
   if(e.codigo==='TRANSPORTE')r.incerto=true;else r.intencao=null;
   if(g!==geracao)return;
   if(r.incerto){tela.enviando=false;pintar({foco:'[data-cha-erro]'});return;}
   if(['MENSAGEM_NOVA','VERSAO_SUPERADA','CHAMADO_ENCERRADO','PERGUNTA_JA_RESPONDIDA','HA_PERGUNTA','REABERTURA_ENCERRADA','COBRANCA_INDISPONIVEL'].includes(e.codigo)&&sub.tela==='pedido'){tela.enviando=false;await carregar({calado:true});if(g===geracao){tela.erro=textoDaRecusa(e);pintar({foco:'[data-cha-erro]'});}return;}
   if(e.codigo==='ASSUNTO_INDISPONIVEL'){tela.assunto=null;tela.enviando=false;await carregar({calado:true});if(g===geracao){tela.erro=textoDaRecusa(e);pintar({foco:'[data-cha-erro]'});}return;}
   falhou(e);return;
  }
  // Gravado: o rascunho acabou, mesmo que a pessoa já tenha mudado de tela.
  const preparados=r.arquivos;Object.assign(r,VAZIO());
  if(g!==geracao){void enviarAnexosDoPedido({api,preparados,envioUrl:tela.envio,fetchImpl});return;}
  sujo();tela.enviando=Boolean(preparados.length);await depois(resposta.resultado,preparados,g);
 }
 async function subir(preparados,g){
  if(!preparados.length)return;
  const r=await enviarAnexosDoPedido({api,preparados,envioUrl:tela.envio,fetchImpl,aoAvancar:({atual,total,nome})=>{if(g===geracao){tela.progresso=`Enviando ${atual} de ${total}: ${nome}`;pintar();}}});
  if(g!==geracao)return;
  tela.enviando=false;tela.progresso='';tela.naoSubiram=r.flatMap((x,i)=>x.ok?[]:[{...x,preparado:preparados[i]}]);
 }
 async function enviarNovo(){
  const r=rascunho();
  if(!r.intencao){
   r.erros=validarNovo(r,{comResumo:!sub.sobre});if(Object.keys(r.erros).length){pintar({foco:'[aria-invalid="true"]'});return;}
   if(!conferirArquivos(r))return;
  }
  const assunto=sub.sobre?(tela.formulario.assuntos.find(a=>a.codigo===tela.sobre.assunto)?.codigo??OUTRO):tela.assunto;
  const resumo=sub.sobre?resumoSobre(tela.sobre):r.resumo.trim(),n=r.arquivos.length;
  await mandar('CHA.PEDIDO.ENVIAR',{...api.intencao({}).dados,assunto,resumo,mensagem:r.texto.trim(),anexos:resumoDosAnexos(r.arquivos),relacionado:sub.sobre?{origem:sub.sobre.origem,id:sub.sobre.id}:null},{depois:async(x,preparados,g)=>{
   tela.recibo={...x,resumo,arquivos:n};pintar({foco:'[data-cha-foco]'});await subir(preparados,g);if(g===geracao)pintar();}});
 }
 async function escrever(tipo){
  const r=rascunho();
  if(!r.intencao){r.erros=validarNovo(r,{comResumo:false});if(r.erros.texto){pintar({foco:'#cha-texto'});return;}if(!conferirArquivos(r))return;}
  const base={id:sub.id,texto:r.texto.trim(),anexos:resumoDosAnexos(r.arquivos)};
  const [codigo,dados,feito]=tipo==='complementar'?['CHA.PEDIDO.COMPLEMENTAR',base,'Informação acrescentada. A data da resposta não mudou.']:tipo==='reabrir'?['CHA.PEDIDO.RESPONDER',{...base,espera:'REABERTURA'},'O pedido voltou a abrir, com o mesmo protocolo.']:['CHA.PEDIDO.RESPONDER',{...base,espera:'PERGUNTA'},'Resposta enviada. O prazo voltou a contar.'];
  await mandar(codigo,dados,{depois:async(_x,preparados,g)=>{tela.campo=null;await carregar({calado:true,foco:''});if(g!==geracao)return;tela.avisoFeito=feito;pintar();await subir(preparados,g);if(g===geracao){if(preparados.length)await carregar({calado:true,foco:''});tela.enviando=false;pintar();}}});
 }
 const direto=(codigo,feito)=>mandar(codigo,{id:sub.id,vista:tela.pedido.vista},{depois:async(_x,_p,g)=>{tela.cancelando=false;tela.enviando=false;await carregar({calado:true});if(g===geracao){tela.avisoFeito=feito;pintar();}}});
 async function avaliar(){
  const g=geracao,v=tela.pedido.avaliacao,r=rascunho();
  if(!tela.nota){r.erros={nota:'Escolha de uma a cinco estrelas.'};pintar();return;}
  tela.intencaoDaNota??=api.intencao({}).dados.id;tela.enviando=true;tela.erro='';r.erros={};pintar();
  try{await api.operacao('ATE.AVALIACAO.ENVIAR',{id:tela.intencaoDaNota,origem:'CHA',pedido:sub.id,ciclo:v.ciclo,nota:tela.nota,comentario:tela.comentario?.trim()||null,pergunta:v.pergunta.versao});if(g!==geracao)return;tela.enviando=false;await carregar({calado:true,foco:'.cha-avaliacao'});}
  catch(e){if(g!==geracao)return;falhou(e.codigo==='TRANSPORTE'?Object.assign(new Error('Não deu para confirmar a avaliação. Tente de novo; ela não será repetida.'),{codigo:'CONFIRMAR'}):e);}
 }
 // ---- Arquivos ----
 function conferirArquivos(r){if(r.arquivos.length<=LIMITE_DE_ARQUIVOS)return true;tela.erroArquivo=`Escolha até ${LIMITE_DE_ARQUIVOS} arquivos por envio.`;pintar();return false;}
 async function escolher(input){
  const r=rascunho(),g=geracao,novos=[...(input.files??[])];if(!novos.length)return;
  tela.lendo=true;tela.erroArquivo='';pintar();const erros=[];
  for(const f of novos){
   if(r.arquivos.length>=LIMITE_DE_ARQUIVOS){erros.push(`Só cabem ${LIMITE_DE_ARQUIVOS} arquivos por envio.`);break;}
   try{const p=await prepararAnexo(f,'DOCUMENTO_ALUNO');if(!r.arquivos.some(x=>x.anexo.sha256===p.anexo.sha256))r.arquivos.push(p);}catch(e){erros.push(`${f.name}: ${e.message}`);}
  }
  if(g!==geracao)return;tela.lendo=false;tela.erroArquivo=erros.join(' ');sujo();pintar({foco:'[data-cha-arquivo]:not(:disabled)'});
 }
 async function tentarDeNovo(){const g=geracao,l=tela.naoSubiram.map(x=>x.preparado);if(tela.enviando)return;tela.enviando=true;pintar();await subir(l,g);if(g!==geracao)return;if(sub.tela==='pedido')await carregar({calado:true,foco:''});pintar();}
 // Depois de recarregar a página, o arquivo não está mais na memória: a pessoa
 // escolhe o mesmo, e a tela confere que é ele.
 async function reenviar(id,arquivo){
  const g=geracao,d=tela.pedido.mensagens.flatMap(m=>m.arquivos??[]).find(x=>x.id===id);if(!d||!arquivo||tela.enviando)return;
  tela.enviando=true;tela.reenviando=id;tela.erro='';pintar();
  try{const p=await prepararAnexo(arquivo,'DOCUMENTO_ALUNO',{novoId:()=>id});if(p.anexo.sha256!==d.sha256)throw new Error('Esse não é o mesmo arquivo. Escolha o que você tinha anexado, ou acrescente outro ao pedido.');
   const [x]=await enviarAnexosDoPedido({api,preparados:[p],envioUrl:tela.envio,fetchImpl});if(!x.ok)throw Object.assign(new Error(x.mensagem),{codigo:x.codigo});if(g!==geracao)return;await carregar({calado:true,foco:''});}
  catch(e){if(g===geracao){tela.reenviando=null;falhou(e);return;}}
  if(g===geracao){tela.enviando=false;tela.reenviando=null;pintar();}
 }
 async function abrir(id){
  const g=geracao,d=tela.pedido.mensagens.flatMap(m=>m.arquivos??[]).find(x=>x.id===id);if(!d||tela.abrindo)return;tela.abrindo=id;tela.erro='';pintar();
  try{const {bytes}=await lerAnexoProprio({api,documento_id:id,envioUrl:tela.envio,fetchImpl});if(g!==geracao)return;janela??=criarJanelaDeArquivo();tela.abrindo=null;pintar();await janela.abrir({nome:d.nome,conteudo:bytes,nota:'Arquivo guardado no seu pedido, conferido pelo código de integridade.'});}
  catch(e){if(g!==geracao)return;tela.abrindo=null;falhou(Object.assign(e,{message:e.message||MENSAGENS.LEITURA_INDISPONIVEL}));}
 }
 async function verEscolhido(i){const p=rascunho().arquivos[i];if(!p)return;janela??=criarJanelaDeArquivo();try{await janela.abrir({nome:p.nome,conteudo:p.bytes,nota:'Prévia do arquivo do seu computador. Se não for o documento certo, retire e escolha outro antes de enviar.'});}catch(e){tela.erroArquivo=e.message;pintar();}}

 function clique(e){
  const b=e.target.closest?.('[data-cha]');if(!b||b.disabled||!host.contains(b))return;const a=b.dataset.cha,r=rascunho();
  if(a==='assunto'){tela.assunto=b.dataset.codigo;tela.outraDuvida=false;tela.erro='';pintar({foco:'[data-cha-foco]'});}
  else if(a==='outra-duvida'){tela.outraDuvida=true;pintar({foco:'#cha-resumo'});}
  else if(a==='limpar-busca'){tela.busca='';pintar({foco:'#cha-busca'});}
  else if(a==='recarregar')void carregar();
  else if(a==='retirar'){r.arquivos.splice(Number(b.dataset.i),1);tela.erroArquivo='';sujo();pintar({foco:'[data-cha-arquivo]:not(:disabled)'});}
  else if(a==='ver-escolhido')void verEscolhido(Number(b.dataset.i));
  else if(a==='abrir-campo'){tela.campo=b.dataset.campo;tela.avisoFeito='';pintar({foco:'#cha-texto'});}
  else if(a==='fechar-campo'){tela.campo=null;pintar({foco:'[data-cha="abrir-campo"]'});}
  else if(a==='cobrar')void direto('CHA.PEDIDO.COBRAR','Cobrança enviada. O pedido foi para o alto da fila.');
  else if(a==='pedir-cancelamento'){tela.cancelando=true;pintar({foco:'[data-cha-cancelar]'});}
  else if(a==='nao-cancelar'){tela.cancelando=false;pintar({foco:'[data-cha="pedir-cancelamento"]'});}
  else if(a==='cancelar')void direto('CHA.PEDIDO.CANCELAR','');
  else if(a==='tentar-arquivos')void tentarDeNovo();
  else if(a==='abrir-arquivo')void abrir(b.dataset.id);
  else if(a==='depois'){tela.depois=true;pintar({foco:'[data-cha-foco]'});}
 }
 function digitou(e){
  const t=e.target,r=rascunho();
  if(t.id==='cha-busca'){tela.busca=t.value;pintar();return;}
  if(t.name==='comentario'){tela.comentario=t.value;return;}
  if(t.name!=='texto'&&t.name!=='resumo')return;
  r[t.name]=t.value;if(r.erros[t.name])r.erros={...r.erros,[t.name]:''};sujo();
 }
 function mudou(e){
  const t=e.target;
  if(t.matches('[data-cha-arquivo]'))void escolher(t);
  else if(t.matches('[data-cha-reenviar]'))void reenviar(t.dataset.chaReenviar,t.files?.[0]);
  else if(t.name==='nota'){tela.nota=Number(t.value);tela.intencaoDaNota=null;pintar();}
 }
 function enviar(e){const f=e.target.closest?.('[data-cha-form]');if(!f)return;e.preventDefault();const t=f.dataset.chaForm;if(t==='novo')void enviarNovo();else if(t==='avaliar')void avaliar();else if(campoAberto(tela.pedido,tela.campo)===t||rascunho().intencao)void escrever(t);}
 function encerrar(){geracao++;rascunhos.clear();onDirty(false);tela={entrar:true};pintar();}
 globalThis.addEventListener?.('gradip-sessao-encerrada',encerrar);
 return {
  // sub muda sem trocar de página: cada endereço tem a própria tela e o próprio rascunho.
  montar(el,novo){
   if(host===el&&chaveDaTela(sub)===chaveDaTela(novo)&&el)return;
   geracao++;if(host!==el){abort?.abort();host=el;}
   sub=novo;tela={};if(!host||!sub)return;
   if(sub.assunto)tela.assunto=sub.assunto;
   if(!abort||abort.signal.aborted){abort=new AbortController();const o={signal:abort.signal};host.addEventListener('click',clique,o);host.addEventListener('input',digitou,o);host.addEventListener('change',mudou,o);host.addEventListener('submit',enviar,o);}
   sujo();void carregar();
  },
  operacaoPendente:()=>Boolean(host?.isConnected&&tela.enviando),
  // O rascunho não vai para o navegador guardar: ao fechar a aba, ela avisa.
  temRascunho:()=>[...rascunhos.values()].some(escrito),
  estado,
 };
}
