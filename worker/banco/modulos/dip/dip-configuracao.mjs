import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {BASE_DIP,parse,dataISO} from './dip-comum.mjs';
import {editavel} from './dip-consultas.mjs';
const drive=v=>v===null||(typeof v==='string'&&/^[A-Za-z0-9_-]{10,200}$/.test(v));
const textos={local_colacao:500,instrucoes:2000};
export const operacoesConfiguracao=[
 {...BASE_DIP,codigo:'DIP.CONFIGURACAO.CONSULTAR',natureza:'LEITURA',entidade:'dip_configuracao',entidadeId:()=>null,validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[`SELECT json_object('configuracao',json((SELECT json_object('versao',versao,'modelo_certificado',modelo_certificado,'modelo_oficio',modelo_oficio,'data_colacao',data_colacao,'hora_colacao',hora_colacao,'local_colacao',local_colacao,'instrucoes',instrucoes) FROM dip_configuracao WHERE id=1)),
   'signatario',json((SELECT json_object('id',id,'nome',nome,'genero',genero_gramatical,'inicio_em',inicio_em) FROM dip_signatarios WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL)),
   'editar',${editavel(env.PORTAL_REAL==='1')}) dados WHERE ${MARCA}`]}),resultado:parse},
 {...BASE_DIP,codigo:'DIP.CONFIGURACAO.SALVAR',entidade:'dip_configuracao',entidadeId:()=> '1',validar:d=>{
  if(Object.keys(d).some(k=>!['versao','modelo_certificado','modelo_oficio','data_colacao','hora_colacao','local_colacao','instrucoes'].includes(k))||!Number.isInteger(d.versao)||d.versao<1||!drive(d.modelo_certificado)||!drive(d.modelo_oficio)||(d.data_colacao!==null&&!dataISO(d.data_colacao))||(d.hora_colacao!==null&&(typeof d.hora_colacao!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora_colacao))))return {motivo:'CAMPO_INVALIDO'};
  for(const [k,max] of Object.entries(textos))if(d[k]!==null&&(typeof d[k]!=='string'||d[k].length>max))return {motivo:'CAMPO_INVALIDO',campo:k};return null;
 },montar:({dados:d})=>({params:{versao:d.versao,certificado:d.modelo_certificado,oficio:d.modelo_oficio,data:d.data_colacao,hora:d.hora_colacao,local:d.local_colacao,instrucoes:d.instrucoes},precondicao:[['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM dip_configuracao WHERE id=1 AND versao=$versao)']],
   detalheSucesso:"json_object('modelos_configurados',($certificado IS NOT NULL)+($oficio IS NOT NULL),'cerimonia_configurada',$data IS NOT NULL)",
   escritas:[`UPDATE dip_configuracao SET modelo_certificado=$certificado,modelo_oficio=$oficio,data_colacao=$data,hora_colacao=$hora,local_colacao=$local,instrucoes=$instrucoes,versao=versao+1 WHERE id=1 AND ${MARCA}`]})},
 {...BASE_DIP,codigo:'DIP.SIGNATARIO.SALVAR',entidade:'dip_signatarios',validar:d=>!ehUuid(d.id)||Object.keys(d).some(k=>!['id','nome','genero','anterior_id'].includes(k))||typeof d.nome!=='string'||d.nome.trim().length<3||d.nome.length>300||!['M','F'].includes(d.genero)||(d.anterior_id!==null&&!ehUuid(d.anterior_id))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{nome:d.nome.trim(),genero:d.genero,anterior:d.anterior_id},precondicao:[['signatario_atual','VERSAO_SUPERADA',"(SELECT id FROM dip_signatarios WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL) IS $anterior"],['id_livre','SIGNATARIO_EXISTENTE','NOT EXISTS(SELECT 1 FROM dip_signatarios WHERE id=$entidade)']],
   escritas:[`UPDATE dip_signatarios SET fim_em=${INSTANTE} WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL AND ${MARCA}`,`INSERT INTO dip_signatarios(id,cargo,nome,genero_gramatical,inicio_em,registrado_por_pessoa_id) SELECT $entidade,'SECRETARIO_GERAL',$nome,$genero,${INSTANTE},${ATOR} WHERE ${MARCA}`]})},
];
