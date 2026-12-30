// Menus que só existem com a chave do serviço ligada (Chamados, etapa 2). Quem
// diz é o servidor, nas permissões da conta: desligado, o menu some também da
// ficha de Pessoas, sem apagar a permissão que já estava gravada.
import {MENUS_COM_CHAVE,menuDesligado} from '../../shared/portal-acessos.mjs';
let ligados=new Set();
export const lerMenusDaConta=permissoes=>{ligados=new Set([...MENUS_COM_CHAVE].filter(id=>!menuDesligado(permissoes,id)));};
export const menuOferecido=id=>!MENUS_COM_CHAVE.has(id)||ligados.has(id);
