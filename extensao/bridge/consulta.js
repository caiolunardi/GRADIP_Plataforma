// Busca pelo número USP: as habilitações abertas do aluno e o histórico de cada
// uma. As funções injetadas são copiadas sozinhas para a aba do Júpiter e não
// podem usar nada de fora do próprio corpo.
//
// EXT-06, só leitura: os dois únicos comandos enviados ao Júpiter estão
// escritos por extenso em consultarPrograma. A tela de onde vêm também tem
// botões que gravam; nada dela é clicado, e nenhum outro nome de comando entra.

export async function consultarPrograma(codpes,codpgm,letra){
 // P = programas do aluno; H = habilitações de um programa.
 if(!/^\d{1,9}$/.test(codpes)||!/^\d{1,4}$/.test(codpgm)||!['P','H'].includes(letra))return {motivo:'pedido_invalido'};
 const controle=new AbortController(),prazo=setTimeout(()=>controle.abort(),30000);
 const semSessao=t=>/webLogin\.jsp\?url|sess[aã]o expirou/i.test(t);
 const TELA='/jupiterweb/dadosPrograma?codmnu=4611';
 const ficha=n=>{const c='1234567890abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ*$';let s='';for(let r=Math.floor(n);r>0;r=Math.floor(r/64))s+=c[r%64];return s;};
 const pedir=async(comando,linhas,sessao)=>{
  const corpo=['callCount=1',...linhas,'instanceId=0','page='+encodeURIComponent(TELA),'scriptSessionId='+sessao,''].join('\n');
  const r=await fetch('/jupiterweb/dwr/call/plaincall/'+comando+'.dwr',{method:'POST',credentials:'same-origin',headers:{'content-type':'text/plain'},body:corpo,signal:controle.signal});
  return {ok:r.ok,texto:new TextDecoder('windows-1252').decode(await r.arrayBuffer())};
 };
 try{
  // Passa pela tela de consulta, como a pessoa faria: é ela que diz se há login.
  if(letra==='P'){
   const t=await fetch(TELA,{credentials:'same-origin',signal:controle.signal}),html=new TextDecoder('windows-1252').decode(await t.arrayBuffer());
   if(/\/webLogin/i.test(t.url)||semSessao(html))return {motivo:'sem_sessao'};
   if(!t.ok)return {motivo:'recusado'};
  }
  // Identificador da conversa, criado do mesmo jeito que a tela do Júpiter cria.
  const lerSessao=()=>document.cookie.match(/(?:^|; )DWRSESSIONID=([^;]+)/)?.[1];
  if(!lerSessao()){
   const r=await pedir('__System.generateId',['c0-scriptName=__System','c0-methodName=generateId','c0-id=0','batchId=0'],'');
   if(semSessao(r.texto))return {motivo:'sem_sessao'};
   const id=r.texto.match(/handleCallback\(\s*"0"\s*,\s*"0"\s*,\s*"([\w*$!.~-]+)"\s*\)/)?.[1];
   if(!id)return {motivo:'outra_coisa'};
   document.cookie='DWRSESSIONID='+id+'; path=/jupiterweb';
  }
  const pagina=ficha(Date.now())+'-'+ficha(Math.random()*1e16);
  const r=await pedir('DadosProgramaControleDWR.dadosPrograma',['nextReverseAjaxIndex=0','c0-scriptName=DadosProgramaControleDWR','c0-methodName=dadosPrograma','c0-id=0','c0-param0=string:'+codpes,'c0-param1=string:'+codpgm,'c0-param2=string:'+letra,'batchId=1'],lerSessao()+'/'+pagina);
  if(semSessao(r.texto))return {motivo:'sem_sessao'};
  return r.ok?{resposta:r.texto}:{motivo:'recusado'};
 }catch{return {motivo:controle.signal.aborted?'demorou':'falhou'};}
 finally{clearTimeout(prazo);}
}

// Pede o PDF pelo endereço que a tela de histórico monta. O endereço tem nome e
// número USP: não sai daqui, nem em mensagem de erro.
export async function buscarHistorico(consulta){
 const controle=new AbortController(),prazo=setTimeout(()=>controle.abort(),60000);
 try{
  const r=await fetch('/jupiterweb/historicoescolarListarGrupo?'+consulta,{credentials:'same-origin',signal:controle.signal});
  if(!r.ok)return {motivo:'recusado'};
  const b=new Uint8Array(await r.arrayBuffer());
  if(b.length>10*1024*1024)return {motivo:'grande'};
  if(String.fromCharCode(...b.subarray(0,5))!=='%PDF-')return {motivo:/webLogin\.jsp|sess[aã]o expirou/i.test(r.url+new TextDecoder('windows-1252').decode(b.subarray(0,20000)))?'sem_sessao':'outra_coisa'};
  let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));
  return {pdf:btoa(s)};
 }catch{return {motivo:controle.signal.aborted?'demorou':'falhou'};}
 finally{clearTimeout(prazo);}
}

/* Daqui para baixo, funções puras, que rodam na extensão. */

// A resposta do Júpiter é um trecho de JavaScript. Ele é lido como dado, nunca
// executado: aceita só listas, objetos, textos, números, datas e nulos.
export function lerResposta(texto){
 const inicio=/handleCallback\(\s*"[^"]*"\s*,\s*"0"\s*,/.exec(texto);
 if(!inicio)throw new Error('O Júpiter não conseguiu fazer esta consulta.');
 let i=inicio.index+inicio[0].length;
 const erro=()=>new Error('O Júpiter respondeu num formato que a extensão não conhece.');
 const casa=re=>{re.lastIndex=i;const m=re.exec(texto);if(m)i=re.lastIndex;return m;};
 const pular=()=>casa(/\s*/y),fim=c=>{pular();if(texto[i]!==c)return false;i++;return true;};
 function cadeia(){
  const aspas=texto[i++];let s='';
  for(;;){
   const c=texto[i++];if(c===undefined)throw erro();if(c===aspas)return s;
   if(c!=='\\'){s+=c;continue;}
   const e=texto[i++];
   if(e==='u'||e==='x'){const n=e==='u'?4:2,h=texto.slice(i,i+n);if(!/^[\da-f]+$/i.test(h)||h.length!==n)throw erro();s+=String.fromCharCode(parseInt(h,16));i+=n;}
   else s+={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'}[e]??e;
  }
 }
 function valor(nivel=0){
  if(nivel>20)throw erro();pular();const c=texto[i];
  if(c==='"'||c==="'")return cadeia();
  if(c==='['){i++;const l=[];if(fim(']'))return l;do l.push(valor(nivel+1));while(fim(','));if(!fim(']'))throw erro();return l;}
  if(c==='{'){
   i++;const o=Object.create(null);if(fim('}'))return o;
   do{pular();const k=texto[i]==='"'||texto[i]==="'"?cadeia():casa(/[\w$]+/y)?.[0];if(k===undefined||!fim(':'))throw erro();o[k]=valor(nivel+1);}while(fim(','));
   if(!fim('}'))throw erro();return o;
  }
  const m=casa(/new Date\((-?\d+)\)|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true\b|false\b|null\b/y);if(!m)throw erro();
  return m[1]!==undefined?new Date(Number(m[1])):JSON.parse(m[0]);
 }
 const v=valor();if(!fim(')'))throw erro();return v;
}

const txt=v=>v===null||v===undefined?'':String(v).trim();
const NOMES={'0':'Psicólogo','100':'Bacharelado','200':'Licenciatura'};
const SITUACOES={A:'ativo',R:'reativado',E:'encerrado',T:'trancado',S:'suspenso',P:'pendente'};
// Programas do Instituto de Psicologia, do mais novo para o mais antigo.
export function programasDoIP(lista){
 if(!Array.isArray(lista))throw new Error('O Júpiter respondeu num formato que a extensão não conhece.');
 return lista.filter(p=>txt(p.nomabvclg).toUpperCase()==='IP'||txt(p.codclg)==='47')
  .map(p=>({numero:txt(p.codpgm),situacao:SITUACOES[txt(p.stapgm)]??txt(p.stapgm).toLowerCase()})).filter(p=>/^\d{1,4}$/.test(p.numero)).sort((a,b)=>b.numero-a.numero);
}
// Aberta é a habilitação sem data de fim.
export function habilitacoesAbertas(lista,programa){
 if(!Array.isArray(lista))throw new Error('O Júpiter respondeu num formato que a extensão não conhece.');
 return lista.filter(h=>!txt(h.dtafim)&&/^47\d{3}$/.test(txt(h.codcur))&&/^\d{1,4}$/.test(txt(h.codhab))).map(h=>{
  const curso=txt(h.codcur),codigo=String(Number(h.codhab)),inicio=h.inicio instanceof Date?h.inicio.toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}):txt(h.inicio);
  return {chave:`${programa.numero}-${curso}-${codigo}`,programa:programa.numero,situacaoPrograma:programa.situacao,curso,codigo,nome:NOMES[codigo]??(txt(h.nomhab)||`Habilitação ${codigo}`),nomeCurso:txt(h.nomcur)||'Psicologia',nomeOficial:txt(h.nomhab),inicio};
 }).sort((a,b)=>b.codigo-a.codigo);
}

// O Júpiter usa ISO-8859-1 também no endereço.
const codificar=v=>[...String(v)].map(c=>/[\w.*-]/.test(c)&&c<'\x7f'?c:c===' '?'+':c.charCodeAt(0)<256?'%'+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,'0'):'%3F').join('');
// Mesmos campos e mesma ordem do endereço que a tela do Júpiter gera.
export function enderecoDoHistorico(aluno,h){
 return [['cmd','cmd'],['codpes',''],['nompes',''],['codpgmclg',''],['opcauto','S'],['Gcodpes_1',aluno.nusp],['Gcodpgm_1',h.programa],['Gnompes_1',aluno.nome],['Gpgm_1',' '+h.nomeCurso],['Gnomcur_1',`${h.curso}/${h.codigo} ${h.nomeOficial}`.trim()],['Gcodcur_1',`${h.curso}/${h.codigo}/Ativo`],['Gcodclg_1','47'],['previewhefinal','S']].map(([k,v])=>k+'='+codificar(v)).join('&');
}
// O PDF só serve se for do aluno e da habilitação pedidos.
export function ehOPedido(historico,aluno,h){
 const d=historico?.documento,n=v=>/^\d+$/.test(txt(v))?Number(v):null;
 return !!d&&n(d.nusp)!==null&&n(d.nusp)===Number(aluno.nusp)&&n(d.cursoCodigoDocumento)===Number(h.curso)&&n(d.habilitacaoCodigoDocumento)===Number(h.codigo);
}
