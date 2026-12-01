// Modo do Trancamento parcial na instância (B5), no mesmo molde do TT, da
// Abertura de Habilitações e da Exclusão, com chave de liberação própria:
//   P3        homologação/testes sem a base real: qualquer aluno do portal.
//   ENSAIO    base real, ainda não liberada: só a identidade mestre original
//             envia; sem recibo nem aviso por e-mail.
//   LIBERADO  base real com TRP_LIBERADO=1 (decisão do responsável): aluno
//             com vínculo ALUNO ativo envia dentro da janela; recibo e aviso
//             entram na fila do adaptador.
export {podeSolicitarSql} from './trt-modo.mjs';

export function modoTrp(env={}){
 if(env.PORTAL_REAL!=='1')return 'P3';
 return env.TRP_LIBERADO==='1'?'LIBERADO':'ENSAIO';
}
export const emEnsaioTrp=env=>modoTrp(env)==='ENSAIO';
