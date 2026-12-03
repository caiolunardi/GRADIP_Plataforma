import {MARCA,INSTANTE} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
export const EQUIPE="EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')";
export const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
export const atualizarProcesso=`UPDATE dip_processos SET versao=versao+1,atualizado_em=${INSTANTE} WHERE id=$entidade AND ${MARCA}`;
export const validarIdVersao=d=>!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1?{motivo:'CAMPO_INVALIDO'}:null;
export const BASE_DIP={natureza:'ALTERACAO',exige:'PERFIL',entidade:'dip_processos',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id};
export {dataISO} from '../../../../shared/datas.mjs';
