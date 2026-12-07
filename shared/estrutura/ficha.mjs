import {ID_DISCIPLINA} from '../disciplinas.mjs';
import {CODIGO} from './contrato.mjs';
export const NUMEROS=['creditos_aula','creditos_trabalho','ch_total','ce_estagio','cp_praticas','ext_extensao','atpa','versao_jupiter'];
export const AJUSTAVEIS=['nome','departamento',...NUMEROS,'semestre_oferecimento'];
export const LOCAIS=['observacao_grade','observacao_interna','curso_atendido','unidade_atendida_texto','ativacao_jupiter','desativacao_jupiter','modalidade'];
export const CAMPOS=[...AJUSTAVEIS,...LOCAIS];
const texto=(x,max,min=0)=>typeof x==='string'&&x.trim().length>=min&&x.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x);
export function validarEdicao(d,opcoes={}){
 if(Object.keys(d).some(k=>!['id','versao','campos','oferta','restaurar','descartar_revisao','novo_codigo','adicionar_grade'].includes(k)))return {motivo:'CAMPO_INVALIDO'};
 if(!ID_DISCIPLINA.test(d.id??'')||!Number.isInteger(d.versao)||d.versao<0||!d.campos||typeof d.campos!=='object'||Array.isArray(d.campos))return {motivo:'CAMPO_INVALIDO'};
 for(const [k,v] of Object.entries(d.campos)){
  if(!CAMPOS.includes(k))return {motivo:'CAMPO_INVALIDO',campo:k};
  if(v===null)continue;
  if(['ativacao_jupiter','desativacao_jupiter'].includes(k)){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)return {motivo:'CAMPO_INVALIDO',campo:k};continue;}
  if(k==='creditos_aula'||k==='creditos_trabalho'){if(!Number.isInteger(v)||v<0)return {motivo:'CAMPO_INVALIDO',campo:k};if(v>99&&v!==opcoes.gravados?.[k])return {motivo:'CREDITOS_FORA_DA_FAIXA',campo:k};continue;}
  if(NUMEROS.includes(k)?!Number.isInteger(v)||v<0||v>9999:k==='semestre_oferecimento'?!['PRIMEIRO','SEGUNDO','AMBOS'].includes(v):k==='modalidade'?!['TEORICA','PRATICA'].includes(v):!texto(v,k==='nome'?300:k==='departamento'?60:k==='unidade_atendida_texto'?120:k==='curso_atendido'?160:2000,k==='nome'||k==='departamento'?2:0))return {motivo:'CAMPO_INVALIDO',campo:k};
 }
 if(d.versao===0&&(!CODIGO.test(d.novo_codigo??'')||!texto(d.campos.nome,300,2)))return {motivo:'CODIGO_OU_NOME_INVALIDO'};
 for(const k of ['restaurar','descartar_revisao','adicionar_grade'])if(d[k]!==undefined&&typeof d[k]!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:k};
 if(d.oferta!==undefined&&(!Array.isArray(d.oferta)||d.oferta.length>30||d.oferta.some(o=>!o||Object.keys(o).some(k=>!['curriculo_codigo','tipo','periodo_ideal'].includes(k))||!/^\d{12}$/.test(o.curriculo_codigo??'')||!['OBRIGATORIA','ELETIVA','LIVRE'].includes(o.tipo)||o.periodo_ideal!==null&&(!Number.isInteger(o.periodo_ideal)||o.periodo_ideal<1||o.periodo_ideal>20))||new Set(d.oferta.map(o=>o.curriculo_codigo)).size!==d.oferta.length))return {motivo:'OFERTA_INVALIDA'};
 return null;
}
