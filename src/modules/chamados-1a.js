import {criarClienteTrt,trtConfig} from './trancamento-total.js';
import {definirFilas,definirChaveDasFilas} from './filas-estado.js';

// Chamados, etapa 1A: diz ao portal se a chave está ligada e quais das duas
// telas esta conta tem. Só orienta o menu; quem autoriza é o servidor, a cada
// operação. Com a chave desligada nada é consultado além do contexto público.
// Etapa 1B: com a segunda chave, pergunta também se as filas por pessoa valem
// (a virada gravada no banco) e avisa as telas (filas-estado.js).
export function telasDoCargo(meus){
 if(!meus)return [];
 if(meus.mestre)return ['cargos','servicos-destinos'];
 return (meus.cargos??[]).length?['servicos-destinos']:[];
}
export function criarChamados1a({config=trtConfig,aoMudar=()=>{},aoMudarFilas=()=>{},fetchImpl=(...a)=>globalThis.fetch(...a),cliente}={}){
 const api=cliente??criarClienteTrt(config.api);
 // estado: NAO_VERIFICADO, DESLIGADA, LIGADA ou ERRO (não foi possível saber).
 let estado='NAO_VERIFICADO',meus=null,quem=null,vez=0,pedido=null,segunda=false;
 const publicar=()=>aoMudar({estado,meus,telas:estado==='LIGADA'?telasDoCargo(meus):[]});
 const chave=()=>pedido??=(async()=>{const r=await fetchImpl(new URL('/__demo/contexto',new URL(config.api,globalThis.location?.origin)).href,{credentials:'omit'});if(!r.ok)throw new Error('CONTEXTO');const c=await r.json();segunda=c.chamados_1b==='LIGADA';definirChaveDasFilas(segunda);return c.chamados_1a==='OBSERVACAO';})().catch(e=>{pedido=null;throw e;});
 // As filas: desligadas pela chave ou pela virada, ligadas para quem atende e
 // sem conteúdo para a conta de setor, que não recebe pedido (ESC-R07).
 const SEM_FILAS=['FILAS_DESLIGADAS','FUNCAO_DESLIGADA','OPERACAO_FORA_DO_PILOTO','OPERACAO_DESCONHECIDA','TRANSPORTE'];
 async function lerFilas(pessoa){
  if(!segunda)return null;
  try{await api.operacao('ATE.NOVIDADE.CONSULTAR',{});return {semPessoa:!pessoa};}catch(e){return SEM_FILAS.includes(e.codigo)?null:{semPessoa:!pessoa};}
 }
 return {
  // Uma consulta por pessoa que entra; de novo só quando os cargos mudam.
  async verificar(acesso,{denovo=false}={}){
   const pessoa=acesso?.confirmada?acesso.pessoa_id??null:null;
   if(!acesso?.confirmada){if(quem===null&&!meus)return;vez++;quem=null;meus=null;if(estado==='LIGADA'||estado==='ERRO')estado='NAO_VERIFICADO';definirFilas(null);aoMudarFilas();publicar();return;}
   if(!denovo&&(estado==='DESLIGADA'||(estado==='LIGADA'&&quem===(pessoa??'setor'))))return;
   const minha=++vez;
   try{
    const ligada=await chave();if(minha!==vez)return;
    // A conta de um setor não tem pessoa, então não tem cargo.
    const r=ligada&&pessoa?(await api.operacao('ATE.CARGOS.MEUS')).resultado:null;if(minha!==vez)return;
    const f=await lerFilas(pessoa);if(minha!==vez)return;
    if(segunda){definirFilas(f&&{ligada:true,...f,mestre:Boolean(r?.mestre),chefia:Boolean(r?.mestre||r?.cargos?.some(c=>c.exerce))});aoMudarFilas();}
    estado=ligada?'LIGADA':'DESLIGADA';quem=pessoa??'setor';meus=r;
   }catch{if(minha!==vez)return;estado='ERRO';meus=null;}
   publicar();
  },
 };
}
