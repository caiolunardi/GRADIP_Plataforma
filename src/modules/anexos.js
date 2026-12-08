// Anexos dos formulários (DOC-R05 a DOC-R11). O anexo só entra pelo campo
// do formulário; não há envio avulso. O arquivo nunca passa pelo Worker:
// 1. a página confere formato e tamanho e calcula o SHA-256 de cada arquivo
//    escolhido (prepararAnexo / lerCamposDeAnexo);
// 2. o envio do pedido leva esse resumo em `anexos`; o servidor grava o
//    pedido e cada anexo com o nome definitivo ("Rótulo do campo - Nome
//    completo - protocolo.ext");
// 3. com o pedido gravado, a página pede o bilhete de cada anexo
//    (DOC.ANEXO.LIBERAR) e manda o arquivo com o bilhete direto ao Web App
//    do adaptador, que grava na pasta do aluno no Drive (enviarAnexosDoPedido).
// O aluno vê o nome e a situação (DOC.DOCUMENTOS.CONSULTAR) e abre o anexo
// numa janela do portal (DOC.DOCUMENTO.ABRIR, sem acesso ao Drive);
// a equipe vê os anexos na ficha do pedido, com "Visualizar" (prévia do
// Drive dentro do app) e "Abrir no Drive" (renderAnexosDoPedido).
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';
import {createDialogController} from '../ui/dialog.js';

export const LIMITE_BYTES=10*1024*1024;
const ASSINATURAS=[['PDF',[0x25,0x50,0x44,0x46,0x2d]],['PNG',[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]],['JPEG',[0xff,0xd8,0xff]]];
export const ACEITOS='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
// O formato vale pelo conteúdo (os primeiros bytes), não pela extensão.
export function formatoDoConteudo(bytes){
 for(const [f,a] of ASSINATURAS)if(bytes.length>=a.length&&a.every((b,i)=>bytes[i]===b))return f;
 return null;
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(s);}

export const MENSAGENS={
 ARQUIVO_VAZIO:'O arquivo está vazio.',ARQUIVO_GRANDE_DEMAIS:'O arquivo passa de 10 MB.',FORMATO_NAO_ACEITO:'Envie PDF, JPG ou PNG.',
 ANEXO_OBRIGATORIO:'Anexe o documento pedido.',ARQUIVOS_DEMAIS:'Há arquivos demais neste campo.',
 PASTA_DO_ALUNO_A_ESCOLHER:'Sua pasta de documentos precisa ser conferida pelo Serviço de Graduação antes do primeiro envio. Procure o Serviço de Graduação.',
 PASTA_DO_ALUNO_INDISPONIVEL:'Sua pasta de documentos está indisponível. Procure o Serviço de Graduação.',PASTA_DO_ALUNO_AMBIGUA:'Sua pasta de documentos precisa ser conferida pelo Serviço de Graduação. Procure o Serviço de Graduação.',
 PASTA_DOS_ALUNOS_INDISPONIVEL:'O recebimento de documentos está indisponível no momento. Tente mais tarde.',NUMERO_USP_AUSENTE:'Seu cadastro está sem Nº USP. Procure o Serviço de Graduação.',
 BUSCA_DA_PASTA_INCOMPLETA:'Não foi possível confirmar sua pasta de documentos. Tente mais tarde. Se continuar, procure o Serviço de Graduação.',
 ENVIO_DESLIGADO:'O recebimento de documentos está fechado no momento.',ADAPTADOR_OCUPADO:'O recebimento está ocupado. Tente de novo em instantes.',TRANSFERENCIA_EM_CURSO:'O envio anterior ainda está sendo gravado. Confira em instantes.',
 CONTEUDO_DIVERGENTE:'O arquivo chegou diferente do que foi lido nesta página.',BILHETE_VENCIDO:'O prazo deste envio terminou.',
 PRAZO_DO_ANEXO_ENCERRADO:'O prazo para enviar este anexo terminou. Procure o Serviço de Graduação.',DOCUMENTO_NAO_AGUARDA:'Este anexo já foi recebido.',
 TRANSPORTE:'Não foi possível confirmar o envio do anexo.',
 LEITURA_INDISPONIVEL:'Não foi possível abrir o arquivo agora. Tente de novo em instantes.',DOCUMENTO_INDISPONIVEL:'Este arquivo ainda não chegou à sua pasta.',
};
const falha=(codigo,extra={})=>Object.assign(new Error(MENSAGENS[codigo]??'Não foi possível enviar o arquivo. Tente de novo mais tarde.'),{codigo,...extra});

// Confere um arquivo escolhido num campo (tipo = doc_tipos do campo) e
// devolve o resumo que vai no envio do pedido, com os bytes guardados para
// a transferência. Nada sai da página aqui.
export async function prepararAnexo(arquivo,tipo,{novoId=()=>crypto.randomUUID()}={}){
 if(!arquivo?.size)throw falha('ARQUIVO_VAZIO');
 if(arquivo.size>LIMITE_BYTES)throw falha('ARQUIVO_GRANDE_DEMAIS');
 const bytes=new Uint8Array(await arquivo.arrayBuffer()),formato=formatoDoConteudo(bytes);
 if(!formato)throw falha('FORMATO_NAO_ACEITO');
 const sha256=hex(await crypto.subtle.digest('SHA-256',bytes));
 return {anexo:{id:novoId(),tipo_codigo:tipo,formato,tamanho_bytes:bytes.length,sha256},bytes,nome:String(arquivo.name??'')};
}

// Campo de anexo de um formulário. O rótulo é o nome do tipo de documento
// (o mesmo que vai no nome do arquivo no Drive).
export function campoAnexo({tipo,rotulo,obrigatorio=false,maximo=1,ajuda='',desabilitado=false}){
 const id='anexo-'+String(tipo).toLowerCase().replace(/[^a-z0-9]+/g,'-');
 return `<label class="field anexo-campo" for="${esc(id)}"><span>${esc(rotulo)}${obrigatorio?'':' <span class="trt-optional">Opcional</span>'}</span>
<input type="file" id="${esc(id)}" name="${esc(id)}" data-anexo-tipo="${esc(tipo)}" data-anexo-maximo="${Number(maximo)||1}" accept="${ACEITOS}" ${maximo>1?'multiple':''} ${obrigatorio?'required':''} ${desabilitado?'disabled':''} aria-describedby="${esc(id)}-ajuda">
<small id="${esc(id)}-ajuda" class="anexo-ajuda">${ajuda?esc(ajuda)+' ':''}PDF, JPG ou PNG, até 10 MB${maximo>1?`, até ${Number(maximo)} arquivos`:''}.</small></label>`;
}

// Lê os campos de anexo do formulário e prepara cada arquivo. Um erro diz
// o campo (o tipo) para a página levar o foco até ele.
export async function lerCamposDeAnexo(form,{novoId}={}){
 const preparados=[];
 for(const input of form.querySelectorAll('input[type=file][data-anexo-tipo]')){
  const tipo=input.dataset.anexoTipo,arquivos=[...(input.files??[])];
  if(input.required&&!arquivos.length)throw falha('ANEXO_OBRIGATORIO',{tipo});
  if(arquivos.length>(Number(input.dataset.anexoMaximo)||1))throw falha('ARQUIVOS_DEMAIS',{tipo});
  for(const a of arquivos){try{preparados.push(await prepararAnexo(a,tipo,{novoId}));}catch(e){e.tipo=tipo;throw e;}}
 }
 return preparados;
}
export const resumoDosAnexos=preparados=>preparados.map(p=>p.anexo);

// Transfere um anexo de um pedido já gravado: pede o bilhete e manda o
// arquivo ao Web App em text/plain, sem cookie. Uma falha de transporte
// repete o mesmo bilhete (o adaptador não duplica: acha o arquivo pelo id).
export async function transferirAnexo({api,preparado,envioUrl,fetchImpl=globalThis.fetch,esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
 if(!envioUrl)throw falha('ENVIO_DESLIGADO');
 const documento_id=preparado.anexo.id;
 const r=await api.operacao('DOC.ANEXO.LIBERAR',{documento_id});
 const bilhete=r.devolvido?.bilhete;if(!bilhete)throw falha('RESPOSTA_INVALIDA');
 return transferirComBilhete({preparado,bilhete,envioUrl,fetchImpl,esperar});
}
export async function transferirComBilhete({preparado,bilhete,envioUrl,fetchImpl=globalThis.fetch,esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
 if(!envioUrl)throw falha('ENVIO_DESLIGADO');
 if(typeof bilhete!=='string')throw falha('RESPOSTA_INVALIDA');
 const documento_id=preparado.anexo.id;
 const corpo=JSON.stringify({bilhete,conteudo_base64:base64(preparado.bytes)});
 for(let tentativa=0;;tentativa++){
  let j=null;
  try{const resp=await fetchImpl(envioUrl,{method:'POST',credentials:'omit',redirect:'follow',headers:{'content-type':'text/plain;charset=utf-8'},body:corpo});j=await resp.json();}catch{j=null;}
  if(j?.ok)return {documento_id};
  const codigo=j?j.erro:'TRANSPORTE';
  if(tentativa<2&&['TRANSPORTE','ADAPTADOR_OCUPADO','FALHA_TEMPORARIA'].includes(codigo)){await esperar(3000*(tentativa+1));continue;}
  throw falha(codigo??'RESPOSTA_INVALIDA');
 }
}

// Todos os anexos do pedido, um por vez. Devolve a situação de cada um; o
// pedido já está gravado, então uma falha não desfaz nada: a página mostra
// o que não chegou e a equipe vê o anexo como "Não chegou".
export async function enviarAnexosDoPedido({api,preparados,envioUrl,fetchImpl,esperar,aoAvancar=()=>{}}){
 const resultado=[];
 for(const [i,p] of preparados.entries()){
  aoAvancar({atual:i+1,total:preparados.length,nome:p.nome});
  try{await transferirAnexo({api,preparado:p,envioUrl,fetchImpl,esperar});resultado.push({documento_id:p.anexo.id,tipo:p.anexo.tipo_codigo,nome:p.nome,ok:true});}
  catch(e){resultado.push({documento_id:p.anexo.id,tipo:p.anexo.tipo_codigo,nome:p.nome,ok:false,codigo:e.codigo,mensagem:e.message});}
 }
 return resultado;
}

// Endereço do Web App do adaptador, quando o recebimento está aberto.
export async function urlDeEnvio({config=trtConfig,fetchImpl=globalThis.fetch}={}){
 try{const r=await fetchImpl(new URL('/__demo/contexto',new URL(config.api,globalThis.location?.origin)).href,{credentials:'omit'});const c=await r.json();return c.anexos==='ATIVO'&&typeof c.envio_url==='string'?c.envio_url:null;}catch{return null;}
}

const SITUACAO={NO_DRIVE:'Recebido',AGUARDANDO_TRANSFERENCIA:'Enviando',FALHA_TRANSFERENCIA:'Não chegou',INDISPONIVEL:'Indisponível'};
const SITUACAO_ALUNO={...SITUACAO,FALHA_TRANSFERENCIA:'Não chegou, procure o Serviço de Graduação',INDISPONIVEL:'Indisponível, procure o Serviço de Graduação'};
const PASTA={A_ESCOLHER:MENSAGENS.PASTA_DO_ALUNO_A_ESCOLHER,INDISPONIVEL:MENSAGENS.PASTA_DO_ALUNO_INDISPONIVEL,SEM_NUMERO_USP:MENSAGENS.NUMERO_USP_AUSENTE};
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const tamanho=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
// Troca pelo aluno (08/12/2026): o antigo fica, marcado; o novo diz que é troca.
const marcaTroca=(d,quem=' pelo aluno')=>d.substituido?` <span class="anexos-situacao anexos-substituido">Substituído${quem}</span>`:d.troca?' <span class="anexos-situacao anexos-troca">Enviado no lugar do anterior</span>':'';
const situacao=(estado,mapa)=>`<span class="anexos-situacao anexos-${esc(String(estado).toLowerCase())}">${esc(mapa[estado]??estado)}</span>`;
export const documentosHost=()=>'<section data-documentos-host aria-label="Meus documentos"></section>';

// Meus documentos (DOC-R08): só leitura. O envio é pelo campo do formulário.
export function renderDocumentos(s){
 if(!s.dados)return s.erro?`<section class="panel"><h2>Meus documentos</h2><div class="notice notice-warning" role="alert">${esc(s.erro)}</div></section>`:'';
 const {pasta}=s.dados,doPedido=Boolean(s.pedidoId),documentos=doPedido?s.dados.documentos.filter(d=>d.solicitacao_id===s.pedidoId):s.dados.documentos;
 if(doPedido&&!documentos.length)return '';
 const reenviar=d=>d.pode_reenviar?`<form class="anexos-reenviar" data-anexo-reenviar="${esc(d.id)}"><label class="field"><span>O arquivo não chegou. Escolha de novo o mesmo arquivo</span><input type="file" name="arquivo" accept=".pdf,.jpg,.jpeg,.png" required ${s.enviando?'disabled':''}></label><button class="btn btn-secondary" type="submit" ${s.enviando?'disabled':''}>${s.enviando===d.id?'Enviando…':'Enviar de novo'}</button></form>`:'';
 const ver=d=>d.estado==='NO_DRIVE'&&d.solicitacao_id?`<div class="anexos-acoes"><button type="button" class="btn btn-outline" data-anexo-abrir="${esc(d.id)}" ${s.abrindo?'disabled':''}>${s.abrindo===d.id?'Abrindo…':'Visualizar'}<span class="visually-hidden"> ${esc(d.nome_arquivo)}</span></button></div>`:'';
 const trocar=d=>d.pode_trocar?`<details class="anexos-trocar"><summary>Trocar arquivo</summary><form data-anexo-trocar="${esc(d.id)}"><p>O pedido ainda não foi analisado, então você pode mandar outro arquivo no lugar deste. O anterior fica guardado, marcado como substituído.</p><label class="field"><span>Novo arquivo</span><input type="file" name="arquivo" accept=".pdf,.jpg,.jpeg,.png" required ${s.enviando?'disabled':''}></label><button class="btn btn-secondary" type="submit" ${s.enviando?'disabled':''}>${s.enviando===d.id?'Enviando…':'Enviar no lugar'}</button></form></details>`:'';
 const lista=documentos.length?`<ul class="anexos-lista">${documentos.map(d=>`<li><strong>${esc(d.nome_arquivo)}</strong> ${situacao(d.estado,SITUACAO_ALUNO)}${marcaTroca(d,'')}<small>${esc(d.tipo)} · ${esc(tamanho(d.tamanho_bytes??0))} · ${esc(data(d.recebido_em))}${d.protocolo?' · pedido '+esc(d.protocolo):''}</small>${ver(d)}${reenviar(d)}${trocar(d)}</li>`).join('')}</ul>`:'<p>Você ainda não enviou documentos pelos formulários.</p>';
 const aviso=PASTA[pasta]?`<p class="notice notice-warning">${esc(PASTA[pasta])}</p>`:'';
 const msg=s.msg?`<p class="notice ${s.msgErro?'notice-warning':'notice-info'}" role="${s.msgErro?'alert':'status'}">${esc(s.msg)}</p>`:'';
 if(doPedido)return `<section class="panel anexos"><h2>Anexos deste pedido</h2>${msg}<p>Os documentos que você anexou a este pedido, guardados na sua pasta no Serviço de Graduação.</p>${aviso}${lista}</section>`;
 return `<section class="panel anexos"><h2>Meus documentos</h2>${msg}<p>Os documentos que você anexou aos pedidos ficam guardados na sua pasta no Serviço de Graduação. Aqui você vê o nome e a situação de cada um. Para enviar um documento, use o campo de anexo do formulário do pedido.</p>${aviso}${lista}</section>`;
}

export function criarControleDocumentos({config=trtConfig,fetchImpl=globalThis.fetch}={}){
 const api=criarClienteTrt(config.api,{fetchImpl});
 // pedido = o pedido aberto em Meus pedidos (evento gradip-pedido-aberto); fica
 // fora de s porque montar() recomeça s e Meus pedidos é montado antes.
 let host,geracao=0,s={},pedido=null;
 const paint=()=>{if(host?.isConnected)host.innerHTML=renderDocumentos({...s,pedidoId:pedido});};
 async function carregar(){
  const stamp=++geracao;
  try{const r=await api.operacao('DOC.DOCUMENTOS.CONSULTAR',{});if(stamp!==geracao)return;s.dados=r.resultado;s.erro='';}
  catch(e){if(stamp!==geracao)return;s.dados=null;s.erro=['SESSAO_AUSENTE','SESSAO_INVALIDA','CONTA_NAO_ADMITIDA','OPERACAO_FORA_DO_PILOTO'].includes(e.codigo)?'':e.message;}
  paint();
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;s={};pedido=null;paint();});
 globalThis.addEventListener?.('gradip-pedido-aberto',e=>{const id=e.detail?.id??null;if(id!==pedido){pedido=id;s.msg='';paint();}});
 globalThis.addEventListener?.('gradip-sessao-iniciada',()=>{if(host?.isConnected)void carregar();});
 // Reenvio do mesmo arquivo (o SHA-256 declarado no pedido precisa bater).
 async function reenviar(form){
  const d=s.dados?.documentos?.find(x=>x.id===form.dataset.anexoReenviar);if(!d||s.enviando)return;
  s.enviando=d.id;s.msg='';s.msgErro=false;paint();
  try{const p=await prepararAnexo(form.querySelector('input[type=file]')?.files?.[0],d.tipo_codigo,{novoId:()=>d.id});
   if(d.sha256&&p.anexo.sha256!==d.sha256)throw falha('ARQUIVO_DIFERENTE');
   await transferirAnexo({api,preparado:p,envioUrl:await urlDeEnvio({config,fetchImpl}),fetchImpl});s.msg='Arquivo enviado. A situação muda para Recebido quando ele chegar à sua pasta.';}
  catch(e){s.msgErro=true;s.msg=e.codigo==='ARQUIVO_DIFERENTE'?'Esse não é o mesmo arquivo do pedido. Escolha o arquivo que você anexou.':e.message||'Não foi possível enviar agora. Tente de novo.';}
  finally{s.enviando=null;await carregar();}
 }
 // Troca do anexo enquanto o pedido não foi analisado (08/12/2026): registra
 // o novo no lugar do antigo e manda o arquivo pelo caminho de sempre.
 async function trocar(form){
  const d=s.dados?.documentos?.find(x=>x.id===form.dataset.anexoTrocar);if(!d||s.enviando)return;
  s.enviando=d.id;s.msg='';s.msgErro=false;paint();
  try{const p=await prepararAnexo(form.querySelector('input[type=file]')?.files?.[0],d.tipo_codigo);
   const {id,formato,tamanho_bytes,sha256}=p.anexo;await api.operacao('DOC.ANEXO.TROCAR',{documento_id:d.id,novo:{id,formato,tamanho_bytes,sha256}});
   try{await transferirAnexo({api,preparado:p,envioUrl:await urlDeEnvio({config,fetchImpl}),fetchImpl});s.msg='Arquivo trocado. O novo aparece como Recebido quando chegar à sua pasta.';}
   catch(e){s.msgErro=true;s.msg='A troca foi registrada, mas o arquivo novo não chegou. Use "Enviar de novo" com o mesmo arquivo.';}}
  catch(e){s.msgErro=true;s.msg=e.codigo==='TROCA_INDISPONIVEL'?'Este anexo não pode mais ser trocado: o pedido já está em análise.':e.message||'Não foi possível trocar agora. Tente de novo.';}
  finally{s.enviando=null;await carregar();}
 }
 // Abre o anexo numa janela, sem link nem acesso ao Drive (08/12/2026).
 let janela=null;
 async function abrir(documento_id){
  const d=s.dados?.documentos?.find(x=>x.id===documento_id);if(!d||s.abrindo)return;
  s.abrindo=d.id;s.msg='';s.msgErro=false;paint();
  try{const {bytes}=await lerAnexoProprio({api,documento_id:d.id,envioUrl:await urlDeEnvio({config,fetchImpl}),fetchImpl});
   janela??=criarJanelaDeArquivo();await janela.abrir({nome:d.nome_arquivo,conteudo:bytes,nota:'Arquivo guardado na sua pasta no Serviço de Graduação, conferido pelo código de integridade.'});}
  catch(e){s.msgErro=true;s.msg=e.codigo==='CONTEUDO_DIVERGENTE'?'O arquivo guardado não confere com o que foi enviado. Procure o Serviço de Graduação.':e.message||MENSAGENS.LEITURA_INDISPONIVEL;}
  finally{s.abrindo=null;paint();}
 }
 return {montar(el){if(host===el)return;host=el;s={};if(!host)return;host.addEventListener('submit',e=>{const f=e.target.closest?.('[data-anexo-reenviar]');const g=e.target.closest?.('[data-anexo-trocar]');if(!f&&!g)return;e.preventDefault();void (f?reenviar(f):trocar(g));});host.addEventListener('click',e=>{const b=e.target.closest?.('[data-anexo-abrir]');if(!b||b.disabled)return;e.preventDefault();void abrir(b.dataset.anexoAbrir);});void carregar();}};
}

// ---- Equipe: anexos na ficha do pedido (DOC-R11) ----
// O arquivo nunca passa pelo Worker (DOC-R05): "Visualizar" abre a prévia
// do próprio Drive dentro do app, e "Abrir no Drive" abre o arquivo lá. Os
// dois dependem da permissão da conta Google da pessoa na pasta do aluno.
const DRIVE_ID=/^[A-Za-z0-9_-]{10,200}$/;
export const linkDoDrive=id=>DRIVE_ID.test(id??'')?`https://drive.google.com/file/d/${id}/view`:null;
export const previaDoDrive=id=>DRIVE_ID.test(id??'')?`https://drive.google.com/file/d/${id}/preview`:null;
export function renderAnexosDoPedido(anexos){
 if(!Array.isArray(anexos)||!anexos.length)return '';
 const item=a=>{const link=linkDoDrive(a.drive_arquivo_id);
  const acoes=link?`<div class="anexos-acoes"><button type="button" class="btn btn-outline" data-anexo-visualizar data-id="${esc(a.id)}" data-drive-id="${esc(a.drive_arquivo_id)}" data-nome="${esc(a.nome_arquivo)}">Visualizar<span class="visually-hidden"> ${esc(a.nome_arquivo)}</span></button><a class="btn btn-secondary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir no Drive<span class="visually-hidden"> ${esc(a.nome_arquivo)} (abre em nova aba)</span></a></div>`:'';
  return `<li${a.substituido?' class="anexos-antigo"':''}><span class="anexos-campo">${esc(a.campo)}</span><strong>${esc(a.nome_arquivo)}</strong> ${situacao(a.estado,SITUACAO)}${marcaTroca(a)}<small>${esc(a.formato??'')}${a.tamanho_bytes?' · '+esc(tamanho(a.tamanho_bytes)):''}${a.recebido_em?' · '+esc(data(a.recebido_em)):''}</small>${acoes}</li>`;};
 return `<section class="anexos anexos-do-pedido" aria-labelledby="anexos-do-pedido-titulo"><h3 id="anexos-do-pedido-titulo">Anexos</h3><ul class="anexos-lista">${anexos.map(item).join('')}</ul></section>`;
}
export function renderVisualizador({nome,driveId}){
 const previa=previaDoDrive(driveId),link=linkDoDrive(driveId);
 if(!previa)return '';
 return `<div class="modal-backdrop anexo-visualizador-fundo" data-anexo-fundo><section class="modal-dialog anexo-visualizador" role="dialog" aria-modal="true" aria-labelledby="anexo-visualizador-titulo">
<header><h2 id="anexo-visualizador-titulo" title="${esc(nome)}">${esc(nome)}</h2><div class="anexo-visualizador-acoes"><a class="btn btn-secondary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir no Drive<span class="visually-hidden"> (abre em nova aba)</span></a><button type="button" class="icon-btn" data-anexo-fechar data-dialog-initial aria-label="Fechar visualização">×</button></div></header>
<div class="anexo-visualizador-corpo"><iframe title="Conteúdo de ${esc(nome)}" src="${esc(previa)}" allow="fullscreen" referrerpolicy="no-referrer"></iframe></div>
<p class="anexo-visualizador-nota">A prévia vem do Google Drive e só abre para quem tem acesso à pasta do aluno.</p></section></div>`;
}
// Liga "Visualizar" num host (a ficha do gerenciador): abre a janela com
// foco no fechar, Tab preso, Esc ou clique fora fecham e o foco volta ao
// botão que abriu.
export function ligarVisualizador(host,{root=globalThis.document?.getElementById('app')??globalThis.document?.body,doc=globalThis.document,signal}={}){
 let dialogo=null;
 const fechar=()=>dialogo?.close();
 dialogo=createDialogController(root,doc,fechar);
 host.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-anexo-visualizar]');
  if(!b||!host.contains(b))return;
  e.preventDefault();
  const markup=renderVisualizador({nome:b.dataset.nome??'Anexo',driveId:b.dataset.driveId});
  if(!markup||!dialogo.open(markup))return;
  const fundo=root.querySelector('[data-anexo-fundo]');
  fundo?.addEventListener('click',ev=>{if(ev.target===fundo||ev.target.closest('[data-anexo-fechar]'))fechar();});
 },signal?{signal}:undefined);
 return {fechar,aberto:()=>dialogo.isOpen()};
}

// ---- Janela com o conteúdo do arquivo (08/12/2026) ----
// Mostra bytes que já estão na página (o arquivo escolhido, ou o anexo que o
// aluno mandou, trazido do Drive pelo adaptador e conferido pelo SHA-256).
// O tipo do blob vem do conteúdo (PDF, PNG ou JPEG), nunca do nome; a URL
// blob: é revogada ao fechar. Como os comprovantes do Licita.
const TIPO_DO_FORMATO={PDF:'application/pdf',PNG:'image/png',JPEG:'image/jpeg'};
export function renderVisualizadorLocal({nome,url,formato,nota,driveId}){
 const drive=linkDoDrive(driveId),abrirDrive=drive?`<a class="btn btn-secondary" href="${esc(drive)}" target="_blank" rel="noopener noreferrer">Abrir no Drive<span class="visually-hidden"> (abre em nova aba)</span></a>`:'';
 const corpo=formato==='PDF'?`<iframe title="Conteúdo de ${esc(nome)}" src="${esc(url)}"></iframe>`:`<img src="${esc(url)}" alt="Prévia de ${esc(nome)}">`;
 return `<div class="modal-backdrop anexo-visualizador-fundo" data-anexo-fundo><section class="modal-dialog anexo-visualizador" role="dialog" aria-modal="true" aria-labelledby="anexo-visualizador-titulo">
<header><h2 id="anexo-visualizador-titulo" title="${esc(nome)}">${esc(nome)}</h2><div class="anexo-visualizador-acoes">${abrirDrive}<a class="btn btn-secondary" href="${esc(url)}" download="${esc(nome)}">Baixar<span class="visually-hidden"> ${esc(nome)}</span></a><button type="button" class="icon-btn" data-anexo-fechar data-dialog-initial aria-label="Fechar visualização">×</button></div></header>
<div class="anexo-visualizador-corpo anexo-previa-local-corpo">${corpo}</div>
<p class="anexo-visualizador-nota">${esc(nota)}</p></section></div>`;
}
export function criarJanelaDeArquivo({root=globalThis.document?.getElementById('app')??globalThis.document?.body,doc=globalThis.document}={}){
 let url=null;
 const dialogo=createDialogController(root,doc,()=>fechar());
 function fechar(){dialogo.close();if(url){URL.revokeObjectURL(url);url=null;}}
 function abrir({nome,conteudo,nota,driveId}){
  return (async()=>{
   const bytes=conteudo instanceof Uint8Array?conteudo:new Uint8Array(await conteudo.slice(0,16).arrayBuffer());
   const formato=formatoDoConteudo(bytes);if(!formato)throw falha('FORMATO_NAO_ACEITO');
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(new Blob([conteudo],{type:TIPO_DO_FORMATO[formato]}));
   if(!dialogo.open(renderVisualizadorLocal({nome,url,formato,nota,driveId})))return false;
   const fundo=root.querySelector('[data-anexo-fundo]');
   fundo?.addEventListener('click',ev=>{if(ev.target===fundo||ev.target.closest('[data-anexo-fechar]'))fechar();});
   return true;
  })();
 }
 return {abrir,fechar,aberta:()=>dialogo.isOpen()};
}

// ---- Prévia do arquivo escolhido, antes de enviar ----
// A prévia vem da própria máquina do aluno; nada sai da página.
const aceitaPrevia=i=>i?.type==='file'&&/pdf|jpe?g|png|image\//i.test(i.accept??'')&&!/csv/i.test(i.accept??'');
export function renderPreviaLocal(arquivos){
 if(!arquivos?.length)return '';
 return `<ul class="anexo-previa-local-lista">${arquivos.map((a,i)=>`<li><span>${esc(a.name)}</span> <button type="button" class="btn btn-outline" data-anexo-previa-local="${i}">Ver arquivo<span class="visually-hidden"> ${esc(a.name)}</span></button></li>`).join('')}</ul>`;
}
export function ligarPreviaLocal(raiz=globalThis.document,{root,doc=globalThis.document}={}){
 if(!raiz?.addEventListener)return null;
 const janela=criarJanelaDeArquivo({root:root??raiz,doc});
 // O quadro fica fora do <label>, para não entrar no nome acessível do campo.
 const quadros=new WeakMap(),campos=new WeakMap();
 const quadro=input=>{let q=quadros.get(input);if(!q?.isConnected){const ancora=input.closest('label')??input;q=doc.createElement('div');q.className='anexo-previa-local';q.dataset.anexoPreviaQuadro='';ancora.after(q);quadros.set(input,q);campos.set(q,input);}return q;};
 raiz.addEventListener('change',e=>{const i=e.target;if(!aceitaPrevia(i))return;quadro(i).innerHTML=renderPreviaLocal([...(i.files??[])]);});
 raiz.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-anexo-previa-local]');if(!b)return;e.preventDefault();
  const q=b.closest('[data-anexo-previa-quadro]'),arquivo=campos.get(q)?.files?.[Number(b.dataset.anexoPreviaLocal)];if(!arquivo)return;
  q.querySelector('[data-anexo-previa-erro]')?.remove();
  try{await janela.abrir({nome:arquivo.name,conteudo:arquivo,nota:'Prévia do arquivo do seu computador. Se não for o documento certo, escolha outro antes de enviar.'});}
  catch(err){q.insertAdjacentHTML('beforeend',`<p class="notice notice-warning" role="alert" data-anexo-previa-erro>${esc(err.message)}</p>`);}
 });
 return janela;
}

// ---- O aluno abre o anexo que mandou ----
// Bilhete de leitura (DOC.DOCUMENTO.ABRIR) levado ao Web App do adaptador,
// que lê o arquivo no Drive e devolve o conteúdo; a página confere tamanho,
// formato e SHA-256 antes de mostrar. A sessão do aluno nunca chega ao Drive.
export const lerAnexoProprio=({api,documento_id,envioUrl,fetchImpl})=>lerAnexoPorBilhete({api,operacao:'DOC.DOCUMENTO.ABRIR',dados:{documento_id},documento_id,envioUrl,fetchImpl});
// O mesmo caminho serve à equipe (operação do gerenciador, com o pedido).
export async function lerAnexoPorBilhete({api,operacao,dados,documento_id,envioUrl,fetchImpl=globalThis.fetch}){
 if(!envioUrl)throw falha('ENVIO_DESLIGADO');
 const r=await api.operacao(operacao,dados),d=r.resultado;
 if(!r.devolvido?.leitura||!d)throw falha('LEITURA_INDISPONIVEL');
 let j=null;
 try{const resp=await fetchImpl(envioUrl,{method:'POST',credentials:'omit',redirect:'follow',headers:{'content-type':'text/plain;charset=utf-8'},body:JSON.stringify({leitura:r.devolvido.leitura})});j=await resp.json();}catch{throw falha('TRANSPORTE');}
 if(!j?.ok||j.documento_id!==documento_id)throw falha(j?.erro??'LEITURA_INDISPONIVEL');
 if(typeof j.conteudo_base64!=='string'||j.conteudo_base64.length>Math.ceil(LIMITE_BYTES/3)*4)throw falha('ARQUIVO_GRANDE_DEMAIS');
 let bytes;try{bytes=Uint8Array.from(atob(j.conteudo_base64),c=>c.charCodeAt(0));}catch{throw falha('CONTEUDO_DIVERGENTE');}
 if(!bytes.length||bytes.length!==d.tamanho_bytes||formatoDoConteudo(bytes)!==d.formato||hex(await crypto.subtle.digest('SHA-256',bytes))!==d.sha256)throw falha('CONTEUDO_DIVERGENTE');
 return {bytes,documento:d};
}

// Equipe: "Visualizar" na ficha do pedido traz o arquivo pelo bilhete de
// leitura e mostra na janela, sem depender do login do Google dentro do
// portal (o navegador barra o cookie do Drive num iframe). "Abrir no Drive"
// continua na janela, para quem quiser o arquivo lá.
export function ligarVisualizadorPorBilhete(host,{api,operacao,pedido,config=trtConfig,fetchImpl=globalThis.fetch,signal,aoErrar=()=>{}}){
 const janela=criarJanelaDeArquivo();let ocupado=false;
 host.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-anexo-visualizar]');if(!b||!host.contains(b))return;e.preventDefault();if(ocupado)return;
  ocupado=true;const rotulo=b.firstChild?.textContent;b.disabled=true;if(b.firstChild)b.firstChild.textContent='Abrindo…';
  try{const {bytes}=await lerAnexoPorBilhete({api,operacao:operacao(),dados:{id:pedido(),documento_id:b.dataset.id},documento_id:b.dataset.id,envioUrl:await urlDeEnvio({config,fetchImpl}),fetchImpl});
   await janela.abrir({nome:b.dataset.nome??'Anexo',conteudo:bytes,driveId:b.dataset.driveId,nota:'Arquivo lido na pasta do aluno no Drive e conferido pelo código de integridade.'});}
  catch(err){aoErrar(err.codigo==='CONTEUDO_DIVERGENTE'?'O arquivo no Drive não confere com o que foi enviado. Abra no Drive para conferir.':err.message||MENSAGENS.LEITURA_INDISPONIVEL);}
  finally{ocupado=false;if(b.isConnected){b.disabled=false;if(b.firstChild)b.firstChild.textContent=rotulo;}}
 },signal?{signal}:undefined);
 return janela;
}
