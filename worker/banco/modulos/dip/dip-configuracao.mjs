import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {BASE_DIP,parse,dataISO} from './dip-comum.mjs';
import {instrucoesPeriodo} from '../ins.mjs';
import {editavel} from './dip-consultas.mjs';
const drive=v=>v===null||(typeof v==='string'&&/^[A-Za-z0-9_-]{10,200}$/.test(v));
const textos={local_colacao:500,instrucoes:2000};
export const operacoesConfiguracao=[
 {...BASE_DIP,codigo:'DIP.CONFIGURACAO.CONSULTAR',natureza:'LEITURA',entidade:'dip_configuracao',entidadeId:()=>null,
  validar:d=>Object.keys(d).some(k=>k!=='periodo')||(d.periodo!==undefined&&!/^\d{4}[12]$/.test(d.periodo))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env,dados:d})=>({params:{periodo:d.periodo??null},escritas:[],leituras:[`SELECT json_object('configuracao',json((SELECT json_object('versao',g.versao,'modelo_certificado',g.modelo_certificado,'modelo_oficio',g.modelo_oficio,
   'periodo',coalesce($periodo,(SELECT periodo_letivo_id FROM col_configuracao WHERE id=1)),'cerimonia_versao',coalesce(c.versao,0),'data_colacao',c.data_colacao,'hora_colacao',c.hora_colacao,'local_colacao',c.local_colacao,'instrucoes',c.instrucoes)
   FROM dip_configuracao g LEFT JOIN dip_cerimonias c ON c.periodo_id=coalesce($periodo,(SELECT periodo_letivo_id FROM col_configuracao WHERE id=1)) WHERE g.id=1)),
   'periodos',json((SELECT json_group_array(id) FROM (SELECT id FROM ins_periodos_letivos ORDER BY id DESC))),
   'signatario',json((SELECT json_object('id',id,'nome',nome,'genero',genero_gramatical,'inicio_em',inicio_em) FROM dip_signatarios WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL)),
   'editar',${editavel(env.PORTAL_REAL==='1')}) dados WHERE ${MARCA}`]}),resultado:parse},
 {...BASE_DIP,codigo:'DIP.CONFIGURACAO.SALVAR',entidade:'dip_configuracao',entidadeId:()=> '1',validar:d=>{
  if(Object.keys(d).some(k=>!['versao','periodo','cerimonia_versao','modelo_certificado','modelo_oficio','data_colacao','hora_colacao','local_colacao','instrucoes','nova'].includes(k))||(d.nova!==undefined&&(d.nova!==true||d.cerimonia_versao!==0||Math.abs(Number(String(d.periodo).slice(0,4))-new Date().getUTCFullYear())>10))||!/^\d{4}[12]$/.test(d.periodo??'')||!Number.isInteger(d.cerimonia_versao)||d.cerimonia_versao<0||!Number.isInteger(d.versao)||d.versao<1||!drive(d.modelo_certificado)||!drive(d.modelo_oficio)||(d.data_colacao!==null&&!dataISO(d.data_colacao))||(d.hora_colacao!==null&&(typeof d.hora_colacao!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora_colacao))))return {motivo:'CAMPO_INVALIDO'};
  for(const [k,max] of Object.entries(textos))if(d[k]!==null&&(typeof d[k]!=='string'||d[k].length>max))return {motivo:'CAMPO_INVALIDO',campo:k};return null;
 },montar:({dados:d})=>({params:{versao:d.versao,periodo:d.periodo,cerver:d.cerimonia_versao,certificado:d.modelo_certificado,oficio:d.modelo_oficio,data:d.data_colacao,hora:d.hora_colacao,local:d.local_colacao,instrucoes:d.instrucoes,...(d.nova?{ano:Number(d.periodo.slice(0,4)),semestre:Number(d.periodo.slice(4))}:{})},precondicao:[
  ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM dip_configuracao WHERE id=1 AND versao=$versao)'],
  // "Adicionar nova colação" cria o semestre junto; nos demais casos ele precisa existir.
  ...(d.nova?[['colacao_nova','COLACAO_JA_EXISTE','NOT EXISTS(SELECT 1 FROM dip_cerimonias WHERE periodo_id=$periodo)']]:[['periodo_existe','PERIODO_INEXISTENTE','EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=$periodo)']]),
  ['cerimonia_atual','VERSAO_SUPERADA','coalesce((SELECT versao FROM dip_cerimonias WHERE periodo_id=$periodo),0)=$cerver']],
  detalheSucesso:"json_object('periodo',$periodo,'modelos_configurados',($certificado IS NOT NULL)+($oficio IS NOT NULL),'cerimonia_configurada',$data IS NOT NULL)",
  escritas:[...(d.nova?instrucoesPeriodo():[]),`UPDATE dip_configuracao SET modelo_certificado=$certificado,modelo_oficio=$oficio,versao=versao+1 WHERE id=1 AND ${MARCA}`,
   `INSERT INTO dip_cerimonias(periodo_id,data_colacao,hora_colacao,local_colacao,instrucoes) SELECT $periodo,$data,$hora,$local,$instrucoes WHERE ${MARCA}
   ON CONFLICT(periodo_id) DO UPDATE SET data_colacao=excluded.data_colacao,hora_colacao=excluded.hora_colacao,local_colacao=excluded.local_colacao,instrucoes=excluded.instrucoes,versao=dip_cerimonias.versao+1`]})},
 {...BASE_DIP,codigo:'DIP.SIGNATARIO.SALVAR',entidade:'dip_signatarios',validar:d=>!ehUuid(d.id)||Object.keys(d).some(k=>!['id','nome','genero','anterior_id'].includes(k))||typeof d.nome!=='string'||d.nome.trim().length<3||d.nome.length>300||!['M','F'].includes(d.genero)||(d.anterior_id!==null&&!ehUuid(d.anterior_id))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{nome:d.nome.trim(),genero:d.genero,anterior:d.anterior_id},precondicao:[['signatario_atual','VERSAO_SUPERADA',"(SELECT id FROM dip_signatarios WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL) IS $anterior"],['id_livre','SIGNATARIO_EXISTENTE','NOT EXISTS(SELECT 1 FROM dip_signatarios WHERE id=$entidade)']],
   escritas:[`UPDATE dip_signatarios SET fim_em=${INSTANTE} WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL AND ${MARCA}`,`INSERT INTO dip_signatarios(id,cargo,nome,genero_gramatical,inicio_em,registrado_por_pessoa_id) SELECT $entidade,'SECRETARIO_GERAL',$nome,$genero,${INSTANTE},${ATOR} WHERE ${MARCA}`]})},
];
