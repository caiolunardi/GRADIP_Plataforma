// Busca instantânea do Gerenciador de Pessoas (pedido do responsável em
// 07/12/2026). O navegador carrega uma vez o índice da lista
// (PES.PESSOAS.LISTAR com indice:true: as mesmas colunas e o mesmo escopo da
// lista paginada) e filtra enquanto se digita, sem ir ao banco a cada tecla.
// O índice fica só na memória da página: não vai para localStorage e some ao
// sair da conta. A conferência de cadastros e a busca por e-mail continuam no
// banco (o índice não traz o e-mail alternativo).
export const POR_PAGINA=50;
// Mesma normalização do banco (normalizarNome em worker/banco/modulos/pes.mjs).
export const normalizarBusca=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

// O índice só substitui o banco quando veio completo e a busca não depende de
// dados que ele não tem.
export const indiceAtende=(indice,{termo='',conferencia=false}={})=>Boolean(indice?.completo&&Array.isArray(indice.pessoas)&&!conferencia&&!String(termo).includes('@'));

function noIngresso(p,ano,semestre){
 if(ano===null||ano===undefined)return true;
 const [a,s]=String(p.ingresso??'').split('/');
 return Number(a)===ano&&(semestre===null||semestre===undefined||Number(s)===semestre);
}

// Mesmos critérios de DA_LISTA: nome normalizado contém o termo, ou número
// USP igual, ou e-mail USP igual; vínculo ativo do tipo; ingresso do aluno.
export function filtrarIndice(indice,{termo='',tipo='',ingresso_ano=null,ingresso_semestre=null,pagina=0}={}){
 const bruto=String(termo??'').trim().toLowerCase(),nome=normalizarBusca(termo);
 const achados=(indice?.pessoas??[]).filter(p=>(!bruto||(p.nome_normalizado??normalizarBusca(p.nome)).includes(nome)||p.numero_usp===bruto||(p.email_usp??'').toLowerCase()===bruto)
  &&(!tipo||(p.vinculos??[]).includes(tipo))&&noIngresso(p,ingresso_ano,ingresso_semestre));
 const ultima=Math.max(0,Math.ceil(achados.length/POR_PAGINA)-1),pag=Math.min(Math.max(0,pagina),ultima);
 return {total:achados.length,pagina:pag,pessoas:achados.slice(pag*POR_PAGINA,(pag+1)*POR_PAGINA)};
}

export const horaIndice=iso=>{const t=Date.parse(iso??'');return Number.isFinite(t)?new Date(t).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}):'';};
