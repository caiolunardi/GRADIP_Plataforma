import {mestreDaConta} from './portal-politica.mjs';
export const modoCol=(env={})=>env.PORTAL_REAL!=='1'?'P3':env.COL_LIBERADO==='1'?'LIBERADO':'ENSAIO';
export const ensaioCol=env=>modoCol(env)==='ENSAIO';
export const podeProtocolarCol=(env={})=>ensaioCol(env)?mestreDaConta:"EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='ALUNO')";
