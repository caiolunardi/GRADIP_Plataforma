// Anexos do aluno (DOC-R05 a DOC-R10). O arquivo nunca passa pelo Worker:
// a página confere formato e tamanho, calcula o SHA-256, pede ao portal o
// bilhete de uso único (DOC.BILHETE.EMITIR) e manda o arquivo com o bilhete
// direto ao Web App do adaptador do GRADIP, que grava na pasta do aluno no
// Drive e confirma ao portal. O aluno vê só o nome e a situação de cada
// documento (DOC.DOCUMENTOS.CONSULTAR), nunca o Drive.
import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {esc} from '../ui/escape.js';

export const LIMITE_BYTES=10*1024*1024;
const ASSINATURAS=[['PDF',[0x25,0x50,0x44,0x46,0x2d]],['PNG',[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]],['JPEG',[0xff,0xd8,0xff]]];
const EXTENSAO={PDF:'pdf',PNG:'png',JPEG:'jpg'};
export const ACEITOS='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
// O formato vale pelo conteúdo (os primeiros bytes), não pela extensão.
export function formatoDoConteudo(bytes){
 for(const [f,a] of ASSINATURAS)if(bytes.length>=a.length&&a.every((b,i)=>bytes[i]===b))return f;
 return null;
}
// Nome guardado no banco e no Drive: sem caminho nem caracteres de controle,
// até 120 caracteres, com a extensão do formato conferido.
export function nomeDoArquivo(nome,formato){
 const base=String(nome??'').split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g,'').replace(/\.[A-Za-z0-9]{1,5}$/,'').replace(/\s+/g,' ').trim().slice(0,110)||'documento';
 return base+'.'+EXTENSAO[formato];
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(s);}

export const MENSAGENS={
 ARQUIVO_VAZIO:'O arquivo está vazio.',ARQUIVO_GRANDE_DEMAIS:'O arquivo passa de 10 MB.',FORMATO_NAO_ACEITO:'Envie PDF, JPG ou PNG.',
 PASTA_DO_ALUNO_A_ESCOLHER:'Sua pasta de documentos precisa ser conferida pelo Serviço de Graduação antes do primeiro envio. Procure o Serviço de Graduação.',
 PASTA_DO_ALUNO_INDISPONIVEL:'Sua pasta de documentos está indisponível. Procure o Serviço de Graduação.',PASTA_DO_ALUNO_AMBIGUA:'Sua pasta de documentos precisa ser conferida pelo Serviço de Graduação. Procure o Serviço de Graduação.',
 PASTA_DOS_ALUNOS_INDISPONIVEL:'O recebimento de documentos está indisponível no momento. Tente mais tarde.',NUMERO_USP_AUSENTE:'Seu cadastro está sem Nº USP. Procure o Serviço de Graduação.',
 ENVIO_DESLIGADO:'O recebimento de documentos está fechado no momento.',ADAPTADOR_OCUPADO:'O recebimento está ocupado. Tente de novo em instantes.',TRANSFERENCIA_EM_CURSO:'O envio anterior ainda está sendo gravado. Confira a lista em instantes.',
 CONTEUDO_DIVERGENTE:'O arquivo chegou diferente do que foi lido nesta página. Envie de novo.',BILHETE_VENCIDO:'O prazo deste envio terminou. Envie de novo.',
 TRANSPORTE:'Não foi possível confirmar o envio. Confira a lista antes de enviar de novo.',
};
const falha=(codigo)=>Object.assign(new Error(MENSAGENS[codigo]??'Não foi possível enviar o arquivo. Tente de novo mais tarde.'),{codigo});

// Envia um arquivo. Devolve {documento_id} quando o adaptador confirmou a
// gravação no Drive. Uma falha de transporte repete o mesmo bilhete (o
// adaptador não duplica: acha o arquivo pelo id do documento).
export async function enviarAnexo({api,arquivo,envioUrl,tipo='DOCUMENTO_ALUNO',fetchImpl=globalThis.fetch,novoId=()=>crypto.randomUUID(),esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
 if(!envioUrl)throw falha('ENVIO_DESLIGADO');
 if(!arquivo?.size)throw falha('ARQUIVO_VAZIO');
 if(arquivo.size>LIMITE_BYTES)throw falha('ARQUIVO_GRANDE_DEMAIS');
 const bytes=new Uint8Array(await arquivo.arrayBuffer()),formato=formatoDoConteudo(bytes);
 if(!formato)throw falha('FORMATO_NAO_ACEITO');
 const sha256=hex(await crypto.subtle.digest('SHA-256',bytes)),id=novoId();
 const r=await api.operacao('DOC.BILHETE.EMITIR',{id,bilhete_id:novoId(),tipo_codigo:tipo,nome_arquivo:nomeDoArquivo(arquivo.name,formato),formato,tamanho_bytes:bytes.length,sha256});
 const bilhete=r.devolvido?.bilhete;if(!bilhete)throw falha('RESPOSTA_INVALIDA');
 const corpo=JSON.stringify({bilhete,conteudo_base64:base64(bytes)});
 for(let tentativa=0;;tentativa++){
  let j=null;
  try{const resp=await fetchImpl(envioUrl,{method:'POST',credentials:'omit',redirect:'follow',headers:{'content-type':'text/plain;charset=utf-8'},body:corpo});j=await resp.json();}catch{j=null;}
  if(j?.ok)return {documento_id:id};
  const codigo=j?j.erro:'TRANSPORTE';
  if(tentativa<2&&['TRANSPORTE','ADAPTADOR_OCUPADO','FALHA_TEMPORARIA'].includes(codigo)){await esperar(3000*(tentativa+1));continue;}
  throw falha(codigo??'RESPOSTA_INVALIDA');
 }
}

const SITUACAO={NO_DRIVE:'Recebido',AGUARDANDO_TRANSFERENCIA:'Enviando',FALHA_TRANSFERENCIA:'Não chegou, envie de novo',INDISPONIVEL:'Indisponível, procure o Serviço de Graduação'};
const PASTA={A_ESCOLHER:MENSAGENS.PASTA_DO_ALUNO_A_ESCOLHER,INDISPONIVEL:MENSAGENS.PASTA_DO_ALUNO_INDISPONIVEL,SEM_NUMERO_USP:MENSAGENS.NUMERO_USP_AUSENTE};
const data=v=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'';
const tamanho=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
export const documentosHost=()=>'<section data-documentos-host aria-label="Meus documentos"></section>';

export function renderDocumentos(s){
 if(!s.dados)return s.erro?`<section class="panel"><h2>Meus documentos</h2><div class="notice notice-warning" role="alert">${esc(s.erro)}</div></section>`:'';
 const {pasta,documentos}=s.dados;
 const lista=documentos.length?`<ul class="anexos-lista">${documentos.map(d=>`<li><strong>${esc(d.nome_arquivo)}</strong> <span class="anexos-situacao anexos-${esc(d.estado.toLowerCase())}">${esc(SITUACAO[d.estado]??d.estado)}</span><small>${esc(d.tipo)} · ${esc(tamanho(d.tamanho_bytes??0))} · ${esc(data(d.recebido_em))}${d.protocolo?' · pedido '+esc(d.protocolo):''}</small></li>`).join('')}</ul>`:'<p>Você ainda não enviou documentos pelo portal.</p>';
 const aviso=PASTA[pasta]?`<p class="notice notice-warning">${esc(PASTA[pasta])}</p>`:'';
 const podeEnviar=s.envioUrl&&['PRONTA','SERA_CRIADA'].includes(pasta);
 const envio=podeEnviar?`<form class="anexos-envio" data-anexos-form><label class="field"><span>Enviar um documento (PDF, JPG ou PNG, até 10 MB)</span><input type="file" name="arquivo" accept="${ACEITOS}" required ${s.enviando?'disabled':''}></label><div class="pes-actions"><button type="submit" class="btn btn-primary" ${s.enviando?'disabled':''}>${s.enviando?'Enviando…':'Enviar'}</button></div></form>`:'';
 const status=s.mensagem?`<p class="notice ${s.mensagemErro?'notice-warning':'notice-info'}" role="${s.mensagemErro?'alert':'status'}" tabindex="-1" data-anexos-msg>${esc(s.mensagem)}</p>`:'';
 return `<section class="panel anexos"><h2>Meus documentos</h2><p>Os documentos ficam guardados na sua pasta no Serviço de Graduação. Aqui você vê o nome e a situação de cada um.</p>${aviso}${status}${envio}${lista}</section>`;
}

export function criarControleDocumentos({config=trtConfig,fetchImpl=globalThis.fetch}={}){
 const api=criarClienteTrt(config.api,{fetchImpl});
 let host,abort,geracao=0,s={};
 const paint=()=>{if(host?.isConnected)host.innerHTML=renderDocumentos(s);};
 async function contexto(){try{const r=await fetchImpl(new URL('/__demo/contexto',new URL(config.api,globalThis.location?.origin)).href,{credentials:'omit'});const c=await r.json();return c.anexos==='ATIVO'&&typeof c.envio_url==='string'?c.envio_url:null;}catch{return null;}}
 async function carregar(){
  const stamp=++geracao;
  try{const [r,url]=await Promise.all([api.operacao('DOC.DOCUMENTOS.CONSULTAR',{}),contexto()]);if(stamp!==geracao)return;s.dados=r.resultado;s.envioUrl=url;s.erro='';}
  catch(e){if(stamp!==geracao)return;s.dados=null;s.erro=['SESSAO_AUSENTE','SESSAO_INVALIDA','CONTA_NAO_ADMITIDA','OPERACAO_FORA_DO_PILOTO'].includes(e.codigo)?'':e.message;}
  paint();
 }
 async function enviar(form){
  const arquivo=form.querySelector('input[type=file]')?.files?.[0];if(!arquivo||s.enviando)return;
  s.enviando=true;s.mensagem='';paint();
  try{await enviarAnexo({api,arquivo,envioUrl:s.envioUrl,fetchImpl});s.mensagem='Documento recebido.';s.mensagemErro=false;}
  catch(e){s.mensagem=e.message;s.mensagemErro=true;}
  s.enviando=false;await carregar();host?.querySelector('[data-anexos-msg]')?.focus();
 }
 globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{geracao++;s={};paint();});
 globalThis.addEventListener?.('gradip-sessao-iniciada',()=>{if(host?.isConnected)void carregar();});
 return {montar(el){
  if(host===el)return;abort?.abort();host=el;s={};if(!host)return;
  abort=new AbortController();
  host.addEventListener('submit',e=>{const f=e.target.closest('[data-anexos-form]');if(!f)return;e.preventDefault();void enviar(f);},{signal:abort.signal});
  void carregar();
 }};
}
