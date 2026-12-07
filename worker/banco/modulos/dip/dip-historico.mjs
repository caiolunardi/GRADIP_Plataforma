import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {todas} from '../../d1.mjs';
import {ehUuid} from '../../uuid.mjs';
import {conjuntoJson} from '../rc.mjs';
import {BASE_DIP,validarIdVersao,atualizarProcesso,parse} from './dip-comum.mjs';
import {etapaSql,processoNaVersao} from './dip-consultas.mjs';
import {analisarComConjuntos,chaveHabilitacao,validarExtracao,normalizarExtracao,ENGINE_VERSION,PARSER_VERSION} from '../../../../shared/historico/regras.mjs';

export const PDFJS_VERSION='6.5.438';
export const SNAPSHOT=`(SELECT json_group_array(json(x)) FROM (SELECT json_set(${conjuntoJson('c.id')},'$.curso_codigo',u.codigo_jupiter,'$.habilitacao_codigo',h.codigo_jupiter) x
 FROM rc_conjuntos c JOIN ins_habilitacoes h ON h.id=c.habilitacao_id JOIN ins_cursos u ON u.id=h.curso_id WHERE c.estado='ATIVO' ORDER BY c.id))`;
const pessoaDaAnalise="EXISTS(SELECT 1 FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE p.id=$entidade AND s.id=a.pessoa_id AND s.versao=a.pessoa_versao)";
export const analisesVigentes=`NOT EXISTS(SELECT 1 FROM dip_habilitacoes h JOIN dip_analises_historico a ON a.id=h.analise_confirmada_id WHERE h.processo_id=$entidade AND h.ativa=1 AND (a.confirmado<>1 OR a.regras_json<>${SNAPSHOT} OR NOT ${pessoaDaAnalise} OR (a.documento_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.processo_id=$entidade AND l.documento_id=a.documento_id AND l.retirado_em IS NULL AND d.estado='NO_DRIVE' AND d.sha256=a.sha256))))`;
const histAtual=`EXISTS(SELECT 1 FROM dip_processos p WHERE p.id=$entidade AND ${etapaSql()}='HISTORICO_ESCOLAR')`;
export const operacoesHistorico=[
 {...BASE_DIP,codigo:'DIP.HISTORICO.ANALISAR',uuids:['id','documento_id'],validar:d=>validarIdVersao(d)??(Object.keys(d).some(k=>!['id','versao','documento_id','documento_versao','extracao','habilitacoes'].includes(k))||(d.documento_id!==null&&!ehUuid(d.documento_id))||(d.documento_id!==null&&(!Number.isInteger(d.documento_versao)||d.documento_versao<1))||!validarExtracao(d.extracao)||!Array.isArray(d.habilitacoes)||!d.habilitacoes.length||d.habilitacoes.length>3||d.habilitacoes.some(x=>!ehUuid(x))||new Set(d.habilitacoes).size!==d.habilitacoes.length||(d.documento_id===null&&!d.extracao.erro)?{motivo:'CAMPO_INVALIDO'}:null),
  montar:async({dados:d,db})=>{
   const r=(await todas(db,`SELECT ${SNAPSHOT} AS captura,
    (SELECT pessoa_id FROM dip_processos WHERE id=$id) pessoa_id,(SELECT s.versao FROM pes_pessoas s JOIN dip_processos p ON p.pessoa_id=s.id WHERE p.id=$id) pessoa_versao,
    (SELECT numero_usp FROM pes_pessoas s JOIN dip_processos p ON p.pessoa_id=s.id WHERE p.id=$id) nusp,
    (SELECT tipo_codigo FROM doc_documentos WHERE id=$doc) tipo`,{id:d.id,doc:d.documento_id})).linhas[0];
   const conjuntos=JSON.parse(r.captura),extracao=normalizarExtracao(d.extracao);
   const habs=(await todas(db,`SELECT h.habilitacao_id,i.codigo_jupiter FROM dip_habilitacoes h JOIN ins_habilitacoes i ON i.id=h.habilitacao_id WHERE h.processo_id=$id AND h.ativa=1 AND h.situacao_declarada='CONCLUIDA'`,{id:d.id})).linhas;
   const resultados=[];
   for(const hab of habs.filter(h=>d.habilitacoes.includes(h.habilitacao_id))){
    const chave=chaveHabilitacao(hab.codigo_jupiter);if(!chave)continue;
    const combo=chave==='bach'&&r.tipo==='HISTORICO_PSI'&&/^0+$/.test(String(extracao.documento?.habilitacaoCodigoDocumento??''))&&habs.some(h=>h.codigo_jupiter==='0000'&&d.habilitacoes.includes(h.habilitacao_id));
    resultados.push({habilitacao_id:hab.habilitacao_id,resultado:analisarComConjuntos({chaveHabilitacao:chave,nuspRegistro:r.nusp,dadosExtraidos:extracao,documentoDeOutraHabilitacao:combo},conjuntos)});
   }
   return {params:{pessoa:r.pessoa_id??null,pessoa_versao:r.pessoa_versao??0,versao:d.versao,doc:d.documento_id,docversao:d.documento_versao??null,regras:r.captura,extracao:JSON.stringify(extracao),resultados:JSON.stringify(resultados),habs:JSON.stringify(d.habilitacoes),engine:ENGINE_VERSION,parser:PARSER_VERSION,pdfjs:PDFJS_VERSION},
    precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['cadastro_atual','CADASTRO_ALTERADO','EXISTS(SELECT 1 FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE p.id=$entidade AND s.id=$pessoa AND s.versao=$pessoa_versao)'],['etapa','ETAPA_NAO_PERMITE',histAtual],
     ['habilitacoes_do_processo','HABILITACAO_INDISPONIVEL',`json_array_length($resultados)=json_array_length($habs) AND NOT EXISTS(SELECT value FROM json_each($habs) x WHERE NOT EXISTS(SELECT 1 FROM dip_habilitacoes WHERE processo_id=$entidade AND habilitacao_id=x.value AND ativa=1 AND situacao_declarada='CONCLUIDA'))`],
     ['documento_do_processo','HISTORICO_INDISPONIVEL',`($doc IS NULL OR EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id JOIN dip_processos p ON p.id=l.processo_id WHERE l.processo_id=$entidade AND l.documento_id=$doc AND l.retirado_em IS NULL AND d.pessoa_id=p.pessoa_id AND d.versao=$docversao AND d.estado='NO_DRIVE' AND d.formato='PDF' AND d.tipo_codigo IN ('HISTORICO_PSI','HISTORICO_BACH','HISTORICO_LIC')))`],
     ['conjuntos_estaveis','REGRAS_MUDARAM_DURANTE_ANALISE',`${SNAPSHOT}=$regras`]],
    detalheSucesso:"json_object('habilitacoes',json_array_length($resultados),'motor',$engine)",escritas:[
     `INSERT INTO dip_analises_historico(execucao_analise_id,sessao_analise_id,processo_id,pessoa_id,pessoa_versao,versao_processo,habilitacao_id,conjunto_id,conjunto_revisao,leitor_versao,motor_versao,pdfjs_versao,regras_json,resultado_json,documento_id,sha256,reconciliacao,resultado,motivos_json,dados_extraidos_json,analisado_em)
      SELECT $exec,$exec,$entidade,$pessoa,$pessoa_versao,$versao,json_extract(x.value,'$.habilitacao_id'),json_extract(x.value,'$.resultado.rulesetId'),json_extract(x.value,'$.resultado.rulesetRevisao'),$parser,$engine,$pdfjs,$regras,json_extract(x.value,'$.resultado'),$doc,(SELECT sha256 FROM doc_documentos WHERE id=$doc),json_extract(x.value,'$.resultado.statusReconciliacao'),json_extract(x.value,'$.resultado.resultado'),json_extract(x.value,'$.resultado.motivos'),$extracao,${INSTANTE}
      FROM json_each($resultados) x WHERE ${MARCA}`],
    leituras:[`SELECT json_object('analises',json((SELECT json_group_array(json_object('id',id,'habilitacao_id',habilitacao_id,'resultado',json(resultado_json))) FROM dip_analises_historico WHERE sessao_analise_id=$exec))) dados WHERE ${MARCA}`]};
  },resultado:parse},
 {...BASE_DIP,codigo:'DIP.HISTORICO.CONFIRMAR',validar:d=>validarIdVersao(d)??(Object.keys(d).some(k=>!['id','versao','analises','observacao'].includes(k))||!Array.isArray(d.analises)||!d.analises.length||d.analises.length>3||d.analises.some(x=>!Number.isInteger(x)||x<1)||new Set(d.analises).size!==d.analises.length||typeof d.observacao!=='string'||d.observacao.length>2000?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d})=>({params:{versao:d.versao,analises:JSON.stringify(d.analises),obs:d.observacao.trim()||null},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['etapa','ETAPA_NAO_PERMITE',histAtual],
   ['uma_por_habilitacao','ANALISES_REPETIDAS',`(SELECT count(DISTINCT habilitacao_id) FROM dip_analises_historico WHERE id IN(SELECT value FROM json_each($analises)))=json_array_length($analises)`],
   ['analise_atual','ANALISE_DESATUALIZADA',`NOT EXISTS(SELECT value FROM json_each($analises) x WHERE NOT EXISTS(SELECT 1 FROM dip_analises_historico a WHERE a.id=x.value AND a.processo_id=$entidade AND a.versao_processo=$versao AND a.confirmado=0 AND ${pessoaDaAnalise} AND a.regras_json=${SNAPSHOT}
    AND (a.conjunto_id IS NULL OR EXISTS(SELECT 1 FROM rc_conjuntos c WHERE c.id=a.conjunto_id AND c.estado='ATIVO' AND c.revisao=a.conjunto_revisao))
    AND (a.documento_id IS NULL OR EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.processo_id=$entidade AND l.documento_id=a.documento_id AND l.retirado_em IS NULL AND d.sha256=a.sha256 AND d.estado='NO_DRIVE'))))`]],
   escritas:[`UPDATE dip_analises_historico SET confirmado=1,confirmado_em=${INSTANTE},confirmado_por_pessoa_id=${ATOR},observacao=$obs WHERE id IN(SELECT value FROM json_each($analises)) AND ${MARCA}`,
    `UPDATE dip_habilitacoes SET cumpre_requisitos=a.resultado,analise_confirmada_id=a.id,atualizada_em=${INSTANTE},versao=dip_habilitacoes.versao+1 FROM dip_analises_historico a WHERE dip_habilitacoes.processo_id=$entidade AND a.processo_id=$entidade AND dip_habilitacoes.habilitacao_id=a.habilitacao_id AND a.id IN(SELECT value FROM json_each($analises)) AND ${MARCA}`,atualizarProcesso]})},
];
