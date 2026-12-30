import {criarClienteTrt,trtConfig} from './trancamento-total.js';

// Chamados, etapa 1A: diz ao portal se a chave está ligada e quais das duas
// telas esta conta tem. Só orienta o menu; quem autoriza é o servidor, a cada
// operação. Com a chave desligada nada é consultado além do contexto público.
export function telasDoCargo(meus){
 if(!meus)return [];
 if(meus.mestre)return ['cargos','servicos-destinos'];
 return (meus.cargos??[]).length?['servicos-destinos']:[];
}
export function criarChamados1a({config=trtConfig,aoMudar=()=>{},fetchImpl=(...a)=>globalThis.fetch(...a),cliente}={}){
 const api=cliente??criarClienteTrt(config.api);
 // estado: NAO_VERIFICADO, DESLIGADA, LIGADA ou ERRO (não foi possível saber).
 let estado='NAO_VERIFICADO',meus=null,quem=null,vez=0,pedido=null;
 const publicar=()=>aoMudar({estado,meus,telas:estado==='LIGADA'?telasDoCargo(meus):[]});
 const chave=()=>pedido??=(async()=>{const r=await fetchImpl(new URL('/__demo/contexto',new URL(config.api,globalThis.location?.origin)).href,{credentials:'omit'});if(!r.ok)throw new Error('CONTEXTO');return (await r.json()).chamados_1a==='OBSERVACAO';})().catch(e=>{pedido=null;throw e;});
 return {
  // Uma consulta por pessoa que entra; de novo só quando os cargos mudam.
  async verificar(acesso,{denovo=false}={}){
   const pessoa=acesso?.confirmada?acesso.pessoa_id??null:null;
   if(!acesso?.confirmada){if(quem===null&&!meus)return;vez++;quem=null;meus=null;if(estado==='LIGADA'||estado==='ERRO')estado='NAO_VERIFICADO';publicar();return;}
   if(!denovo&&(estado==='DESLIGADA'||(estado==='LIGADA'&&quem===(pessoa??'setor'))))return;
   const minha=++vez;
   try{
    const ligada=await chave();if(minha!==vez)return;
    // A conta de um setor não tem pessoa, então não tem cargo.
    const r=ligada&&pessoa?(await api.operacao('ATE.CARGOS.MEUS')).resultado:null;if(minha!==vez)return;
    estado=ligada?'LIGADA':'DESLIGADA';quem=pessoa??'setor';meus=r;
   }catch{if(minha!==vez)return;estado='ERRO';meus=null;}
   publicar();
  },
 };
}
