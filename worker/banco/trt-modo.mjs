// Modo do Trancamento Total na instância.
//   P3        homologação/testes sem a base real: qualquer aluno do portal.
//   ENSAIO    base real, ainda não liberada: só a identidade mestre original
//             envia; sem recibo nem aviso por e-mail.
//   LIBERADO  base real com TRT_LIBERADO=1 (decisão do responsável, B1):
//             aluno com vínculo ALUNO ativo envia; recibo e aviso entram na
//             fila do adaptador. A identidade mestre continua podendo enviar
//             para conferência.
import {mestreDaConta} from './portal-politica.mjs';

export function modoTrt(env={}){
 if(env.PORTAL_REAL!=='1')return 'P3';
 return env.TRT_LIBERADO==='1'?'LIBERADO':'ENSAIO';
}
export const emEnsaio=env=>modoTrt(env)==='ENSAIO';
export const ALUNO_ATIVO="EXISTS(SELECT 1 FROM ace_identidades AS i JOIN pes_vinculos AS v ON v.pessoa_id=i.pessoa_id WHERE i.id=$conta AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL)";
// Quem pode enviar no modo, como SQL avaliado no batch.
export function podeSolicitarSql(modo){
 if(modo==='ENSAIO')return mestreDaConta;
 if(modo==='LIBERADO')return `(${ALUNO_ATIVO} OR ${mestreDaConta})`;
 return '1';
}
