// Modo da Abertura de Habilitações na instância, no mesmo molde do TT
// (trt-modo.mjs), com chave de liberação própria:
//   P3        homologação/testes sem a base real: qualquer aluno do portal.
//   ENSAIO    base real, ainda não liberada: só a identidade mestre original
//             envia; sem recibo nem aviso por e-mail.
//   LIBERADO  base real com HAB_LIBERADO=1 (decisão do responsável): aluno
//             com vínculo ALUNO ativo envia; recibo e aviso entram na fila
//             do adaptador. A identidade mestre continua podendo enviar.
export {podeSolicitarSql} from './trt-modo.mjs';

export function modoHab(env={}){
 if(env.PORTAL_REAL!=='1')return 'P3';
 return env.HAB_LIBERADO==='1'?'LIBERADO':'ENSAIO';
}
export const emEnsaioHab=env=>modoHab(env)==='ENSAIO';
