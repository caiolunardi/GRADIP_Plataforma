// Funções injetadas na aba do Júpiter. Cada uma é copiada sozinha para a
// página: não podem usar nada de fora do próprio corpo. Só leem: não clicam,
// não preenchem e não alteram nada.
export const JUPITER='https://uspdigital.usp.br/jupiterweb/';
export const TELA_DO_HISTORICO=JUPITER+'historicoEscolar?codmnu=4756';

// A extensão não entra na tela de login do Júpiter.
export function podeLer(endereco){
 try{const u=new URL(endereco);return u.origin==='https://uspdigital.usp.br'&&u.pathname.startsWith('/jupiterweb/')&&!/\/webLogin/i.test(u.pathname);}catch{return false;}
}

export const ehLogin=endereco=>/^https:\/\/uspdigital\.usp\.br\/jupiterweb\/webLogin/i.test(endereco??'');

// Diz só se há um quadro de histórico na tela, sem pedir o PDF.
export function haHistorico(){
 return [...document.querySelectorAll('iframe,frame,embed,object')].some(e=>{
  const r=e.getBoundingClientRect();if(r.width<50||r.height<50)return false;
  let v=e.getAttribute('src')||e.getAttribute('data')||'';try{const a=e.contentWindow?.location?.href;if(a&&!a.startsWith('about:'))v=a;}catch{/* visualizador */}
  return /historicoescolarlistar/i.test(v);
 });
}

// Procura o PDF nos quadros da página e devolve os bytes em base64. O endereço
// tem nome e número USP: não sai daqui, nem em mensagem de erro.
export async function buscarPdf(){
 const LIMITE=10*1024*1024,enderecos=[],motivos=[];
 const incluir=valor=>{
  if(!valor||/^(about:|javascript:)/i.test(valor))return;
  let u;try{u=new URL(valor,document.baseURI);}catch{return;}
  // Só o próprio Júpiter, ou um PDF que já está na memória desta página.
  const local=u.protocol==='blob:'||u.protocol==='data:';
  if(!local&&(u.origin!==location.origin||!u.pathname.startsWith('/jupiterweb/')||/\/webLogin/i.test(u.pathname)))return;
  if(!enderecos.includes(u.href))enderecos.push(u.href);
 };
 for(const e of document.querySelectorAll('iframe,frame,embed,object')){
  // Quadro escondido costuma ser o resultado de uma consulta anterior.
  const r=e.getBoundingClientRect();if(r.width<50||r.height<50)continue;
  // O endereço atual do quadro pode diferir do atributo src.
  try{incluir(e.contentWindow?.location?.href);}catch{/* visualizador do navegador */}
  incluir(e.getAttribute('src')||e.getAttribute('data'));
 }
 if(document.contentType==='application/pdf')incluir(location.href);
 // O quadro do histórico primeiro; os outros só se ele não servir.
 enderecos.sort((a,b)=>/historicoescolarlistar/i.test(b)-/historicoescolarlistar/i.test(a));
 for(const endereco of enderecos){
  const controle=new AbortController(),prazo=setTimeout(()=>controle.abort(),30000);
  try{
   const r=await fetch(endereco,{credentials:'same-origin',signal:controle.signal});
   if(!r.ok){motivos.push('recusado');continue;}
   const b=new Uint8Array(await r.arrayBuffer());
   if(b.length>LIMITE){motivos.push('grande');continue;}
   if(String.fromCharCode(...b.subarray(0,5))!=='%PDF-'){
    motivos.push(/webLogin\.jsp|sess[aã]o expirou/i.test(r.url+new TextDecoder('windows-1252').decode(b.subarray(0,20000)))?'sem_sessao':'outra_coisa');continue;
   }
   let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));
   return {pdf:btoa(s)};
  }catch{motivos.push(controle.signal.aborted?'demorou':'falhou');}
  finally{clearTimeout(prazo);}
 }
 return {motivos};
}
