// Conversa com o Portal dos Servidores. Só fundo.js faz estes pedidos: dentro da
// janela flutuante, o navegador trata o cookie do portal como de terceiros e não
// o envia (visto na janela privada). A sessão é a que a pessoa já abriu nele; o
// cookie é enviado pelo navegador e este código nunca o vê. O servidor só aceita
// da extensão as duas consultas abaixo (shared/bridge.mjs).
export const PORTAL='https://gradip-servidores-beta.gradip-usp.workers.dev';

const TEXTOS={
 CONTA_NAO_ADMITIDA:'Sua conta não tem acesso ao Portal dos Servidores.',
 ORIGEM_NAO_PERMITIDA:'O portal ainda não aceita esta extensão. Ele precisa ser atualizado.',
 SEM_REDE:'Não consegui falar com o portal. Confira a internet e tente de novo.',
};
export class ErroDoPortal extends Error{
 constructor(codigo){super(TEXTOS[codigo]??'O portal não respondeu como esperado. Tente de novo daqui a pouco.');this.codigo=codigo;
  // Sem sessão: a pessoa entra de novo. Os outros erros são mostrados.
  this.semSessao=codigo==='SESSAO_AUSENTE'||codigo==='SESSAO_INVALIDA';}
}
async function pedir(caminho,corpo){
 let r;
 try{r=await fetch(PORTAL+caminho,{method:'POST',credentials:'include',cache:'no-store',headers:{'content-type':'application/json','x-gradip-requisicao':'1'},body:JSON.stringify(corpo),signal:AbortSignal.timeout(20000)});}
 catch{throw new ErroDoPortal('SEM_REDE');}
 const j=await r.json().catch(()=>null);
 if(!r.ok||j?.resposta!=='SUCESSO')throw new ErroDoPortal(j?.erro??j?.motivo??'RESPOSTA_'+r.status);
 return j;
}
export const consultarConta=async()=>(await pedir('/api/sessao/consultar',{})).conta;
export const consultarRegras=async()=>(await pedir('/api/operacoes/RC.CONTAGEM.CONSULTAR',{execucao_id:crypto.randomUUID(),dados:{conferencia:true}})).resultado;

// Os mesmos dois pedidos, vistos da janela: quem os faz é fundo.js.
export async function peloFundo(pedido){
 const r=await chrome.runtime.sendMessage({tipo:'portal',pedido}).catch(()=>null);
 if(r&&'resultado' in r)return r.resultado;
 throw new ErroDoPortal(r?.codigo??'SEM_RESPOSTA');
}

// "Serviço de Graduação do IPUSP": sempre o setor do cadastro, nunca fixo.
export function setorDaConta(conta){
 const v=conta?.vinculos??[],com=v.filter(x=>x.setor_nome),escolhido=com.find(x=>x.tipo==='SERVIDOR')??com[0];
 if(!escolhido)return 'IPUSP';
 return /\bIPUSP\b|Instituto de Psicologia/i.test(escolhido.setor_nome)?escolhido.setor_nome:escolhido.setor_nome+' do IPUSP';
}
