// Ligação entre a Central de notificações e os gerenciadores: a central
// aponta para "#/servidor/<gerenciador>?estado=PENDENTE&pedido=<id>" e o
// gerenciador abre a ficha desse pedido assim que a fila carrega. Depois de
// usado, o parâmetro sai do endereço para não reabrir a ficha a cada pintura.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const pedidoDaRota=(hash=globalThis.location?.hash??'')=>{const id=new URLSearchParams(String(hash).split('?')[1]??'').get('pedido');return UUID.test(id??'')?id:null;};
export function semPedidoNaRota(hash=globalThis.location?.hash??''){
 const [rota,consulta='']=String(hash).split('?'),q=new URLSearchParams(consulta);q.delete('pedido');
 return q.size?rota+'?'+q.toString():rota;
}
// Os gerenciadores tratam o clique em [data-trt="abrir"][data-id]; a central
// usa o mesmo caminho, com as mesmas permissões e conferências.
export const abrirPedido=(acao,id)=>acao({target:{closest:()=>({dataset:{trt:'abrir',id},disabled:false})}});
export function aposCarregarFila(carregamento,{acao,ativo,pronto}){
 const alvo=pedidoDaRota();if(!alvo)return void carregamento;
 return void carregamento.then(()=>{if(!ativo()||!pronto())return;globalThis.history?.replaceState(null,'',semPedidoNaRota());return abrirPedido(acao,alvo);});
}
