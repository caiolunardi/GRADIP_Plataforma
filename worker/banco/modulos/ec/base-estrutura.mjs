import {todas} from '../../d1.mjs';
import {DISC,INFO,TIPO_LEGADO,tipoBanco} from '../../../../shared/estrutura/contrato.mjs';
import {validarPacote_,planejarImportacao_,montarPrevia_} from '../../../../shared/estrutura/legado-importacao.mjs';
import {sha256Hex} from '../../impressao.mjs';
const linhas=async(db,sql)=>(await todas(db,sql)).linhas;
export async function retratoEstrutura(db){
 // Leituras otimistas: nunca planejar uma mistura de duas revisões.
 for(let tentativa=0;tentativa<3;tentativa++){
  const estado=(await linhas(db,'SELECT * FROM ec_estado WHERE id=1'))[0];
  const nomes=['ec_disciplinas','ec_curriculos','ec_ofertas','ec_requisitos','ec_ajustes_disciplina','ec_ajustes_oferta','ec_codigos_anteriores','ins_cursos','ins_habilitacoes','ins_unidades'];
  const valores=await Promise.all(nomes.map(t=>linhas(db,'SELECT * FROM '+t+' ORDER BY 1,2')));
  const atual=(await linhas(db,'SELECT revisao,config_versao FROM ec_estado WHERE id=1'))[0];
  if(estado.revisao===atual.revisao&&estado.config_versao===atual.config_versao)return {estado,...Object.fromEntries(nomes.map((n,i)=>[n,valores[i]]))};
 }
 throw Object.assign(new Error('A base mudou durante a leitura. Atualize e confira novamente.'),{codigo:'BASE_EM_ALTERACAO'});
}
export function baseDoLegado(r){
 const base={versao:r.estado.revisao,impressao:{sistema:String(r.estado.revisao)},disciplinas:{},curriculos:{},vinculos:[],requisitos:[]};
 const porId=new Map(r.ec_disciplinas.map(d=>[d.id,d])),cursos=new Map(r.ins_cursos.map(c=>[c.id,c])),habs=new Map(r.ins_habilitacoes.map(h=>[h.id,h]));
 for(const d of r.ec_disciplinas){
  if(!d.dados_jupiter||['IP_PARA_OUTRAS','EXTERNA'].includes(d.universo)||d.situacao==='SUBSTITUIDA')continue;
  base.disciplinas[d.codigo]={codigo:d.codigo,...Object.fromEntries(Object.entries(DISC).map(([k,col])=>[k,d[col]])),situacao:d.na_estrutura_atual?'Na estrutura atual':'Fora da estrutura atual'};
 }
 for(const c of r.ec_curriculos){
  const b={curriculo:c.codigo,curso:(cursos.get(c.curso_id)?.codigo_jupiter??c.codigo.slice(0,5))+' - '+(cursos.get(c.curso_id)?.nome??''),habilitacaoCodigo:String(Number(c.codigo.slice(5,9))),habilitacao:habs.get(c.habilitacao_id)?.nome_curto??'',vigente:c.vigente?'Sim':'Não',infoPdfEm:c.info_pdf_em,...Object.fromEntries(Object.entries(INFO).map(([k,col])=>[k,c[col]]))};
  base.curriculos[c.codigo]=b;
 }
 for(const o of r.ec_ofertas){const d=porId.get(o.disciplina_id);if(d&&base.disciplinas[d.codigo]&&d.situacao!=='SUBSTITUIDA'&&base.curriculos[o.curriculo_codigo]?.vigente==='Sim')base.vinculos.push({curriculo:o.curriculo_codigo,codigo:d.codigo,tipo:TIPO_LEGADO[o.tipo],periodoIdeal:o.periodo_ideal});}
 for(const o of r.ec_requisitos){const d=porId.get(o.disciplina_id);if(d&&base.disciplinas[d.codigo]&&d.situacao!=='SUBSTITUIDA'&&base.curriculos[o.curriculo_codigo]?.vigente==='Sim')base.requisitos.push({curriculo:o.curriculo_codigo,codigo:d.codigo,requisito:o.requisito_codigo,grupo:o.grupo,tipoRequisito:o.tipo_requisito,versaoRequisito:o.versao_requisito,nomeRequisito:null});}
 return base;
}
export async function planejarEstrutura(pacote,r,agora=new Date()){
 const p=validarPacote_(pacote),plano=planejarImportacao_(p,baseDoLegado(r),agora);
 plano.assinatura=await sha256Hex(new TextEncoder().encode(plano.assinatura));
 const habs=new Set(r.ins_habilitacoes.map(h=>(r.ins_cursos.find(c=>c.id===h.curso_id)?.codigo_jupiter??'')+h.codigo_jupiter));
 if(p.curriculos.some(c=>!habs.has(c.codigo.slice(0,9))))plano.bloqueios.push('Curso ou habilitação ainda não cadastrado no portal.');
 const anteriores=new Map(r.ec_codigos_anteriores.map(a=>[a.codigo,a.disciplina_id]));
 for(const d of p.disciplinas)if(anteriores.has(d.codigo))plano.bloqueios.push('O código '+d.codigo+' já é anterior de outra identidade. Confira a troca de código no catálogo antes de importar.');
 return {p,plano,previa:montarPrevia_(plano,p)};
}
export function registrosDoPlano(plano,r,novoId){
 const porCodigo=new Map(r.ec_disciplinas.filter(d=>d.situacao!=='SUBSTITUIDA').map(d=>[d.codigo,d]));
 const disciplinas=Object.entries(plano.final.disciplinas).map(([codigo,d])=>({id:porCodigo.get(codigo)?.id??'disc_'+novoId(),codigo,...Object.fromEntries(Object.entries(DISC).map(([k,col])=>[col,d[k]??null])),na_estrutura_atual:d.situacao==='Na estrutura atual'?1:0,departamento:d.departamento,prefixo:codigo.slice(0,3)}));
 const ids=new Map(disciplinas.map(d=>[d.codigo,d.id]));
 const curriculos=Object.entries(plano.final.curriculos).map(([codigo,c])=>{
  const anterior=r.ec_curriculos.find(x=>x.codigo===codigo),sucessor=plano.curriculos.find(x=>x.substitui===codigo)?.codigo??anterior?.substituido_por_codigo??null;
  return {codigo,curso_id:r.ins_cursos.find(x=>x.codigo_jupiter===codigo.slice(0,5))?.id,habilitacao_id:r.ins_habilitacoes.find(x=>x.codigo_jupiter===codigo.slice(5,9)&&r.ins_cursos.find(k=>k.id===x.curso_id)?.codigo_jupiter===codigo.slice(0,5))?.id,vigente:/^sim/i.test(c.vigente)?1:0,substituido_por_codigo:sucessor,substituido_em:sucessor?(anterior?.substituido_em??plano.agora.toISOString().slice(0,10)):null,info_pdf_em:c.infoPdfEm?new Date(c.infoPdfEm).toISOString():null,...Object.fromEntries(Object.entries(INFO).filter(([k])=>k!=='aac').map(([k,col])=>[col,c[k]??null]))};
 });
 const ofertas=plano.final.vinculos.map(o=>({curriculo_codigo:o.curriculo,disciplina_id:ids.get(o.codigo),tipo:tipoBanco(o.tipo),periodo_ideal:o.periodoIdeal}));
 const quantidades=new Map(),grupos=new Map();for(const o of plano.final.requisitos){const k=o.curriculo+'|'+o.codigo,g=k+'|'+o.grupo;quantidades.set(k,(quantidades.get(k)??0)+1);grupos.set(g,(grupos.get(g)??0)+1);}
 const requisitos=plano.final.requisitos.map(o=>({curriculo_codigo:o.curriculo,disciplina_id:ids.get(o.codigo),requisito_codigo:o.requisito,grupo:o.grupo,relacao:quantidades.get(o.curriculo+'|'+o.codigo)===1?'UNICO':o.grupo==null?'NAO_INFORMADO':grupos.get(o.curriculo+'|'+o.codigo+'|'+o.grupo)>1?'OU':'E',tipo_requisito:o.tipoRequisito,versao_requisito:o.versaoRequisito,requisito_disciplina_id:ids.get(o.requisito)??porCodigo.get(o.requisito)?.id??null}));
 return {disciplinas,curriculos,ofertas,requisitos};
}
