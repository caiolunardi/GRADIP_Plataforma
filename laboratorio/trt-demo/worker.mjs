// Hospedagem EXCLUSIVA da demonstração com duas pessoas fictícias.
// Não importar este verificador nem este entrypoint no produto institucional.
import { criarApi } from '../../worker/banco/api.mjs';

export const MARCA = 'GRADIP-CONGREGACAO-20261130-ISOLADO';
export const ENCERRA_EM = '2026-12-02T03:00:00.000Z';
export const PESSOAS = Object.freeze({
  ALUNO: { sujeito:'demonstracao-aluna-20261130', email:'aluna@exemplo.invalid', nome:'Marina — aluna fictícia' },
  EQUIPE: { sujeito:'demonstracao-equipe-20261130', email:'equipe@exemplo.invalid', nome:'Equipe — demonstração' },
});
const OPERACOES = new Set(['TRT.FORMULARIO.CONSULTAR','TRT.PEDIDO.ENVIAR','TRT.PEDIDOS.LISTAR','TRT.PEDIDO.ABRIR','TRT.PEDIDO.CONCLUIR','TRT.PEDIDO.REABRIR']);
const texto = (s,status=200,extra={}) => new Response(s,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store',...extra}});
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');

export function criarDemonstracao({ agora=()=>new Date().toISOString() }={}) {
  return { async fetch(request,env) {
    if(env.AMBIENTE!==MARCA || !PESSOAS[env.DEMO_PORTAL] || !env.BANCO || typeof env.DEMO_SENHA!=='string' || env.DEMO_SENHA.length<24 || typeof env.IMPRESSAO_CHAVE!=='string' || env.IMPRESSAO_CHAVE.length<32)
      return texto('Demonstração indisponível: configuração incompleta.',503);
    if(agora()>=ENCERRA_EM)return texto('Esta demonstração foi encerrada.',410);
    let credencial='';try{const a=request.headers.get('authorization')??'';if(a.startsWith('Basic '))credencial=atob(a.slice(6));}catch{}
    if(await digest(credencial)!==await digest('apresentacao:'+env.DEMO_SENHA))return texto('Acesso reservado à apresentação.',401,{'www-authenticate':'Basic realm="GRADIP demonstracao", charset="UTF-8"'});
    let marca;try{marca=await env.BANCO.prepare('SELECT marca FROM demo_congregacao WHERE id=1').first();}catch{}
    if(marca?.marca!==MARCA)return texto('Banco da demonstração não confirmado.',503);
    const url=new URL(request.url),origem=request.headers.get('origin');
    if(origem && origem!==url.origin)return texto('Origem não permitida.',403);
    const portal=env.DEMO_PORTAL;
    if(url.pathname==='/__demo/contexto')return Response.json({portal,nome:PESSOAS[portal].nome,encerramento:ENCERRA_EM},{headers:{'cache-control':'no-store'}});
    if(url.pathname.startsWith('/api/')){
      const op=url.pathname.startsWith('/api/operacoes/')?url.pathname.slice('/api/operacoes/'.length):null;
      if(!(url.pathname==='/api/sessao'&&['POST','DELETE'].includes(request.method)) && !(request.method==='POST'&&OPERACOES.has(op)))return texto('Operação fora da demonstração.',404);
      if(request.method==='POST' && Number(request.headers.get('content-length')??0)>65536)return texto('Corpo muito grande.',413);
      // Acesso explicitamente simulado. Sessões, permissões, pedidos, estados
      // e trilha usam o núcleo real; não é prova de autenticação Google.
      const verificador={verificar:async token=>token==='DEMONSTRACAO_'+portal?{ok:true,...PESSOAS[portal],dominio:'exemplo.invalid'}:{ok:false,motivo:'TOKEN_MALFORMADO'}};
      const config={...env,MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol,trt',GOOGLE_CLIENTES:'cliente-demonstracao.invalid',DOMINIOS_PERMITIDOS:'exemplo.invalid',CONTAS_GMAIL:'RECUSADAS',ORIGENS:url.origin+'='+portal,SESSAO_EQUIPE_MINUTOS:'480',SESSAO_ALUNO_MINUTOS:'720',SESSAO_ULTIMO_USO_MINUTOS:'5'};
      return criarApi({env:config,verificador,agora}).fetch(request);
    }
    if(!['GET','HEAD'].includes(request.method))return texto('Método não permitido.',405);
    return env.ASSETS.fetch(request);
  }};
}
export default criarDemonstracao();
