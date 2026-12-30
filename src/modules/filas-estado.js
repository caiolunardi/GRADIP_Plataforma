// Chamados, etapa 1B: o que as telas precisam saber sobre as filas por pessoa.
// ligada: a chave do Worker e a virada valem agora. chefia: quem entrou chefia
// ou substitui a chefia de algum setor (ou é o mestre). Só orienta a tela;
// quem autoriza é o servidor, em cada operação.
// chave: o Worker tem a segunda chave, mesmo com a virada desligada (só então
// a administração vê a aba "Filas por pessoa", em Cargos).
const NADA={ligada:false,chefia:false,mestre:false,semPessoa:false};
let estado={...NADA},vendo=null,chave=false;
export const filas=()=>estado;
export const verComo=()=>vendo;
export const chaveDasFilas=()=>chave;
export const definirChaveDasFilas=ligada=>{chave=Boolean(ligada);};
const avisar=nome=>globalThis.dispatchEvent?.(new Event(nome));
// Quem só atende não vê botão de relatório nem de configuração do serviço: o
// servidor já os recusa. As marcas ficam na raiz e o CSS esconde
// ([data-so-chefia] em filas.css).
function marcar(){
 const raiz=globalThis.document?.documentElement;if(!raiz)return;
 raiz.toggleAttribute('data-filas-atende',estado.ligada&&(vendo?!vendo.cargo:!estado.chefia));
 raiz.toggleAttribute('data-ver-como',Boolean(vendo));
}
export function definirFilas(novo){estado=novo?{...NADA,...novo}:{...NADA};if(!estado.ligada||!estado.mestre)vendo=null;marcar();}
// "Ver como": o mestre vê as filas como outra pessoa, sem poder alterar nada.
export function definirVerComo(pessoa){
 const novo=pessoa&&estado.ligada&&estado.mestre?{id:pessoa.id,nome:pessoa.nome,setor:pessoa.setor??'',cargo:pessoa.cargo??null}:null;
 if((novo?.id??null)===(vendo?.id??null))return;
 vendo=novo;marcar();avisar('gradip-ver-como');
}
// Leituras que não são de pedido e seguem com a conta de quem entrou. O resto
// leva a pessoa escolhida; se não for leitura de pedido, o servidor recusa.
const DA_CONTA=new Set(['PES.PORTAL.CONSULTAR','ATE.CARGOS.MEUS','ATE.VER_COMO.CONSULTAR']);
export const extrasDaOperacao=codigo=>vendo&&!DA_CONTA.has(codigo)?{ver_como:vendo.id}:{};
globalThis.addEventListener?.('gradip-sessao-encerrada',()=>{const antes=vendo;estado={...NADA};vendo=null;marcar();if(antes)avisar('gradip-ver-como');});

// Dá para mexer neste pedido? Só consulta e "ver como" são de leitura.
export const podeAtenderPedido=f=>!vendo&&f?.editar!==0&&f?.atendimento?.autoridade!=='CONSULTA';
