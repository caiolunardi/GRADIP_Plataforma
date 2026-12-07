import {MARCA,INSTANTE,ATOR} from '../../unidade.mjs';
import {todas} from '../../d1.mjs';
import {ehUuid} from '../../uuid.mjs';
import {emitirLeitura} from '../doc/doc-leitura.mjs';
import {BASE_DIP,validarIdVersao,atualizarProcesso,parse} from './dip-comum.mjs';
import {etapaSql,processoNaVersao} from './dip-consultas.mjs';
import {validarAnexos,invalidarLeituras} from '../doc.mjs';
import {arquivoDaEquipe,documentoGerado,retomarArquivo} from '../doc/doc-escritas.mjs';
import {instrucoesDeTarefa,instrucoesDeMensagem,responderParaDaMensagem} from '../int.mjs';
import {emailUsp} from '../../pessoas-regras.mjs';
import {ensaioCol} from '../../col-modo.mjs';
import {CAMPOS_DOCUMENTOS_DIPLOMAS} from '../../../../shared/colacao.mjs';
import {camposDocumento} from '../../../../shared/diplomas-documentos.mjs';

const PESSOA='(SELECT pessoa_id FROM dip_processos WHERE id=$entidade)';
const PASTA=`(SELECT id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=${PESSOA})`;
const ativo="EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND cancelado_em IS NULL)";
const doProcesso=`EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.processo_id=$entidade AND l.documento_id=$doc AND l.retirado_em IS NULL AND d.pessoa_id=${PESSOA})`;
const etapa=(e)=>`EXISTS(SELECT 1 FROM dip_processos p WHERE p.id=$entidade AND ${etapaSql()}='${e}')`;
const limpo=s=>s.replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();
const ext={PDF:'pdf',JPEG:'jpg',PNG:'png'};
const etapaDoTipo=tipo=>`EXISTS(SELECT 1 FROM dip_processos p WHERE p.id=$entidade AND ${etapaSql()} IN ('DADOS_PESSOAIS'${tipo.startsWith('HISTORICO_')?",'HISTORICO_ESCOLAR'":''}))`;
const invalidarRequisitos=()=>`UPDATE dip_habilitacoes SET cumpre_requisitos='CONFERIR',analise_confirmada_id=NULL,versao=versao+1,atualizada_em=${INSTANTE} WHERE processo_id=$entidade AND ativa=1 AND ${MARCA}`;
const finalidade=d=>d==='COLACAO'?'COLACAO':'DIPLOMA';
export const operacoesDocumentos=[
 {...BASE_DIP,codigo:'DIP.DOCUMENTO.ABRIR',natureza:'LEITURA',uuids:['id','documento_id'],validar:d=>!d.id||!d.documento_id||Object.keys(d).some(k=>!['id','documento_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:async({dados:d})=>{const r=await emitirLeitura('$doc');return {...r,params:{...r.params,doc:d.documento_id},precondicao:[['processo_ativo','PROCESSO_INEXISTENTE',ativo],['documento_do_processo','DOCUMENTO_INDISPONIVEL',doProcesso+" AND EXISTS(SELECT 1 FROM doc_documentos WHERE id=$doc AND estado='NO_DRIVE')"]],
   leituras:[`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) dados FROM doc_documentos WHERE id=$doc AND ${MARCA}`]};},resultado:parse},
 {...BASE_DIP,codigo:'DIP.DOCUMENTO.RETOMAR',uuids:['id','documento_id'],validar:d=>validarIdVersao(d)??(!d.documento_id||Object.keys(d).some(k=>!['id','versao','documento_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null),
  montar:async({dados:d})=>{const r=await retomarArquivo('$doc');return {...r,params:{...r.params,doc:d.documento_id,versao:d.versao},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['documento_do_processo','DOCUMENTO_INDISPONIVEL',doProcesso],...r.precondicao]};}},
 {...BASE_DIP,codigo:'DIP.DOCUMENTO.ENVIAR',validar:d=>validarIdVersao(d)??(Object.keys(d).some(k=>!['id','versao','anexo','substitui_documento_id'].includes(k))||(d.substitui_documento_id!=null&&!ehUuid(d.substitui_documento_id))?{motivo:'CAMPO_INVALIDO'}:validarAnexos([d.anexo],CAMPOS_DOCUMENTOS_DIPLOMAS)),
  montar:async({dados:d,db})=>{
   const p=(await todas(db,'SELECT s.nome,p.colacao_periodo_id FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE p.id=$id',{id:d.id})).linhas[0];
   const nome=limpo(d.anexo.tipo_codigo+' - '+(p?.nome??'Documento')+' - '+(p?.colacao_periodo_id??'')+' - '+d.anexo.id.slice(0,8))+'.'+ext[d.anexo.formato];
   const r=await arquivoDaEquipe(d.anexo,{pessoa:PESSOA,pasta:PASTA,nome,substitui:d.substitui_documento_id??null});
   return {...r,params:{...r.params,versao:d.versao},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['etapa_do_documento','ETAPA_NAO_PERMITE',etapaDoTipo(d.anexo.tipo_codigo)],['pasta_pronta','PASTA_DO_ALUNO_INDISPONIVEL',`EXISTS(SELECT 1 FROM doc_pastas WHERE id=${PASTA} AND estado='NO_DRIVE')`],['substituicao_propria','DOCUMENTO_DE_OUTRO_PROCESSO',`($d_substitui IS NULL OR EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos x ON x.id=l.documento_id WHERE l.processo_id=$entidade AND l.documento_id=$d_substitui AND l.retirado_em IS NULL AND x.tipo_codigo=$d_tipo AND x.pessoa_id=${PESSOA}))`],...r.precondicao],
    escritas:[...r.escritas,...(d.anexo.tipo_codigo.startsWith('HISTORICO_')?[invalidarRequisitos()]:[]),`INSERT INTO dip_processo_documentos(processo_id,documento_id,origem,vinculado_em,vinculado_por_pessoa_id) SELECT $entidade,$doc,'EQUIPE',${INSTANTE},${ATOR} WHERE ${MARCA}`,
    `UPDATE dip_processo_documentos SET retirado_em=${INSTANTE} WHERE processo_id=$entidade AND documento_id=$d_substitui AND ${MARCA}`,atualizarProcesso],
    leituras:[`SELECT json_object('documento_id',$doc,'nome_arquivo',$d_nome) dados WHERE ${MARCA}`]};
  },resultado:parse},
 {...BASE_DIP,codigo:'DIP.DOCUMENTO.DESVINCULAR',uuids:['id','documento_id'],validar:d=>validarIdVersao(d)??(!d.documento_id||Object.keys(d).some(k=>!['id','versao','documento_id','motivo'].includes(k))||typeof d.motivo!=='string'||d.motivo.trim().length<3||d.motivo.length>1000?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d})=>({params:{versao:d.versao,doc:d.documento_id,motivo:d.motivo.trim()},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['documento_do_processo','DOCUMENTO_INDISPONIVEL',doProcesso],['etapa_do_documento','ETAPA_NAO_PERMITE',`EXISTS(SELECT 1 FROM dip_processos p JOIN doc_documentos d ON d.id=$doc WHERE p.id=$entidade AND (${etapaSql()}='DADOS_PESSOAIS' OR (${etapaSql()}='HISTORICO_ESCOLAR' AND d.tipo_codigo LIKE 'HISTORICO_%')))`]],escritas:[invalidarRequisitos().replace('WHERE processo_id=',"WHERE EXISTS(SELECT 1 FROM doc_documentos WHERE id=$doc AND tipo_codigo LIKE 'HISTORICO_%') AND processo_id="),`UPDATE dip_processo_documentos SET retirado_em=${INSTANTE} WHERE processo_id=$entidade AND documento_id=$doc AND ${MARCA}`,invalidarLeituras('$doc'),`INSERT INTO dip_notas(processo_id,texto,autor_pessoa_id,registrada_em) SELECT $entidade,'Documento desvinculado: '||$motivo,${ATOR},${INSTANTE} WHERE ${MARCA}`,atualizarProcesso]})},
 {...BASE_DIP,codigo:'DIP.DOCUMENTO.GERAR',uuids:['id','documento_id'],validar:d=>validarIdVersao(d)??(!d.documento_id||Object.keys(d).some(k=>!['id','versao','documento_id','tipo','regenerar','motivo'].includes(k))||!['CERTIFICADO_CONCLUSAO','OFICIO_COLACAO'].includes(d.tipo)||typeof d.regenerar!=='boolean'||(d.regenerar&&(typeof d.motivo!=='string'||d.motivo.trim().length<3||d.motivo.length>1000))?{motivo:'CAMPO_INVALIDO'}:null),
  montar:async({dados:d,db})=>{
   const p=(await todas(db,'SELECT p.*,s.nome,s.genero_gramatical,s.versao pessoa_versao FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE p.id=$id',{id:d.id})).linhas[0];
   const cfg=(await todas(db,'SELECT g.*,c.data_colacao,c.hora_colacao,c.local_colacao,c.instrucoes,c.versao cerimonia_versao FROM dip_configuracao g LEFT JOIN dip_cerimonias c ON c.periodo_id=(SELECT colacao_periodo_id FROM dip_processos WHERE id=$id) WHERE g.id=1',{id:d.id})).linhas[0];
   const sig=(await todas(db,"SELECT * FROM dip_signatarios WHERE cargo='SECRETARIO_GERAL' AND fim_em IS NULL")).linhas[0];
   const habs=(await todas(db,'SELECT h.*,i.codigo_jupiter FROM dip_habilitacoes h JOIN ins_habilitacoes i ON i.id=h.habilitacao_id WHERE h.processo_id=$id AND h.ativa=1',{id:d.id})).linhas;
   const oficio=d.tipo==='OFICIO_COLACAO';let campos={},erro=null;
   try{if(oficio&&!sig)throw new Error('SIGNATARIO_NAO_CONFIGURADO');campos=camposDocumento(p??{},habs,cfg.data_colacao,oficio?sig:null);}catch(e){erro=/^[A-Z_]+$/.test(e.message)?e.message:'DADOS_DO_DOCUMENTO_INCOMPLETOS';}
   const nome=limpo((oficio?'Ofício de Encaminhamento de Diploma':'Certificado de Conclusão de Curso')+' - '+(p?.nome??'')+' - '+(p?.colacao_periodo_id??''))+' - '+d.documento_id.slice(0,8)+'.pdf';
   const req=Object.keys(campos);
   return {params:{versao:d.versao,doc:d.documento_id,d_tipo:d.tipo,d_nome:nome,tarefa:crypto.randomUUID(),config_versao:cfg.versao,cerimonia_versao:cfg.cerimonia_versao??0,pessoa_versao:p?.pessoa_versao??-1,signatario:sig?.id??null,modelo:oficio?cfg.modelo_oficio:cfg.modelo_certificado,campos:JSON.stringify(campos),marcadores:JSON.stringify(req),motivo:d.motivo?.trim()??null},
    precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['pedido_real','DOCUMENTO_EM_ENSAIO',"EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND ensaio=0)"],['etapa','ETAPA_NAO_PERMITE',etapa(oficio?'DIPLOMA':'COLACAO_ENCERRAMENTO')],['campos_do_documento',erro??'DADOS_DO_DOCUMENTO_INCOMPLETOS',erro?'0':'1'],
     ['cerimonia_atual','CONFIGURACAO_ALTERADA',`EXISTS(SELECT 1 FROM dip_cerimonias WHERE periodo_id=(SELECT colacao_periodo_id FROM dip_processos WHERE id=$entidade) AND versao=$cerimonia_versao)`],
     ['configuracao_atual','CONFIGURACAO_ALTERADA','EXISTS(SELECT 1 FROM dip_configuracao WHERE id=1 AND versao=$config_versao)'],
     ['cadastro_atual','CADASTRO_ALTERADO',`EXISTS(SELECT 1 FROM pes_pessoas WHERE id=${PESSOA} AND versao=$pessoa_versao)`],
     ...(oficio?[['signatario_atual','SIGNATARIO_ALTERADO',"EXISTS(SELECT 1 FROM dip_signatarios WHERE id=$signatario AND fim_em IS NULL)"]]:[]),
     ['modelo_configurado','MODELO_NAO_CONFIGURADO','$modelo IS NOT NULL'],['pasta_pronta','PASTA_DO_ALUNO_INDISPONIVEL',`EXISTS(SELECT 1 FROM doc_pastas WHERE id=${PASTA} AND estado='NO_DRIVE')`],
     ['documento_novo','DOCUMENTO_EXISTENTE','NOT EXISTS(SELECT 1 FROM doc_documentos WHERE id=$doc)'],
     ['sem_geracao_em_curso','GERACAO_EM_CURSO',"NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos x ON x.id=l.documento_id WHERE l.processo_id=$entidade AND l.retirado_em IS NULL AND x.tipo_codigo=$d_tipo AND x.estado='AGUARDANDO_TRANSFERENCIA')"],
     ...(!d.regenerar?[['sem_geracao_anterior','DOCUMENTO_JA_GERADO',"NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos x ON x.id=l.documento_id WHERE l.processo_id=$entidade AND x.tipo_codigo=$d_tipo AND x.estado='NO_DRIVE')"]]:[])],
    detalheSucesso:"json_object('tipo',$d_tipo,'regeneracao',"+(d.regenerar?1:0)+")",escritas:[documentoGerado({pessoa:PESSOA,pasta:PASTA}),
     `INSERT INTO dip_processo_documentos(processo_id,documento_id,origem,vinculado_em,vinculado_por_pessoa_id) SELECT $entidade,$doc,'GERADO',${INSTANTE},${ATOR} WHERE ${MARCA}`,
     instrucoesDeTarefa({tipo:'DOCS.DOCUMENTO.GERAR',modulo:'dip',entidadeTabela:'doc_documentos',entidadeId:'$doc',chave:"'gerar-diploma-doc-'||$doc",payload:`json_object('modelo',$modelo,'pasta_id',${PASTA},'pasta_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE id=${PASTA}),'nome',$d_nome,'campos',json($campos),'marcadores_obrigatorios',json($marcadores),'formato_saida','PDF')`}),
     ...(d.regenerar?[`INSERT INTO dip_notas(processo_id,texto,autor_pessoa_id,registrada_em) SELECT $entidade,'Regeneração solicitada: '||$motivo,${ATOR},${INSTANTE} WHERE ${MARCA}`]:[]),atualizarProcesso],
   };
  }},
 {...BASE_DIP,codigo:'DIP.ALUNO.AVISAR',validar:d=>validarIdVersao(d)??(Object.keys(d).some(k=>!['id','versao','finalidade','reenviar'].includes(k))||!['COLACAO','DIPLOMA'].includes(d.finalidade)||typeof d.reenviar!=='boolean'?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d,env})=>{
   const config="(SELECT json_object('data',data_colacao,'hora',hora_colacao,'local',local_colacao,'instrucoes',instrucoes) FROM dip_cerimonias WHERE periodo_id=(SELECT colacao_periodo_id FROM dip_processos WHERE id=$entidade))";
   const nome=`(SELECT nome FROM pes_pessoas WHERE id=${PESSOA})`;
   const corpo=d.finalidade==='COLACAO'?`'Olá, '||${nome}||'.'||char(10)||char(10)||'Sua colação de grau está prevista para '||json_extract(${config},'$.data')||', às '||json_extract(${config},'$.hora')||', em '||json_extract(${config},'$.local')||'.'||char(10)||coalesce(json_extract(${config},'$.instrucoes'),'')||char(10)||char(10)||'Serviço de Graduação — Instituto de Psicologia da USP'`:
    `'Olá, '||${nome}||'.'||char(10)||char(10)||'Informamos que a emissão do seu diploma foi registrada pelo Serviço de Graduação. Consulte a equipe para as orientações de entrega.'||char(10)||char(10)||'Serviço de Graduação — Instituto de Psicologia da USP'`;
   return {params:{versao:d.versao,finalidade:d.finalidade,mensagem:crypto.randomUUID(),tarefa:crypto.randomUUID(),responder:env.RESPONDER_PARA_GRADUACAO??null},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['email_liberado','COL_ENSAIO_SEM_EMAIL',ensaioCol(env)?'0':"EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND ensaio=0)"],
    ['email_atual','EMAIL_INSTITUCIONAL_AUSENTE',`${emailUsp(PESSOA)} IS NOT NULL`],
    ['etapa','ETAPA_NAO_PERMITE',d.finalidade==='COLACAO'?etapa('COLACAO_ENCERRAMENTO'):"EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND diploma_expedido=1)"],
    ...(d.finalidade==='COLACAO'?[['cerimonia_configurada','CERIMONIA_NAO_CONFIGURADA',"EXISTS(SELECT 1 FROM dip_cerimonias WHERE periodo_id=(SELECT colacao_periodo_id FROM dip_processos WHERE id=$entidade) AND data_colacao IS NOT NULL AND hora_colacao IS NOT NULL AND local_colacao IS NOT NULL AND length(trim(local_colacao))>0)"]]:[]),
    ['sem_aviso_em_curso','AVISO_EM_CURSO',"NOT EXISTS(SELECT 1 FROM dip_comunicacoes c JOIN int_mensagens m ON m.id=c.mensagem_id JOIN int_tarefas t ON t.id=m.tarefa_id WHERE c.processo_id=$entidade AND c.finalidade=$finalidade AND t.estado IN ('PENDENTE','EM_EXECUCAO','FALHA_REPROCESSAVEL'))"],
    ...(!d.reenviar?[['primeiro_aviso','AVISO_JA_SOLICITADO','NOT EXISTS(SELECT 1 FROM dip_comunicacoes WHERE processo_id=$entidade AND finalidade=$finalidade)']]:[])],
    escritas:[...instrucoesDeMensagem({modulo:'dip',finalidade:'DIP.'+finalidade(d.finalidade),destinatario:`SELECT ${emailUsp(PESSOA)} endereco,${PESSOA} pessoa_id`,assunto:d.finalidade==='COLACAO'?"'Convocação para colação de grau — IPUSP'":"'Emissão de diploma — IPUSP'",corpo}),...responderParaDaMensagem(),
     `INSERT INTO dip_comunicacoes(processo_id,finalidade,mensagem_id,registrada_em,origem) SELECT $entidade,$finalidade,$mensagem,${INSTANTE},'EQUIPE' WHERE ${MARCA}`,atualizarProcesso]};
  }},
];

export const reacoesDocumentos=[{fato:'int.TAREFA_CONCLUIDA',conflitos:[],instrucoes:()=>[
 `UPDATE dip_processos SET certificado_gerado=CASE WHEN d.tipo_codigo='CERTIFICADO_CONCLUSAO' THEN 1 ELSE certificado_gerado END,oficio_gerado=CASE WHEN d.tipo_codigo='OFICIO_COLACAO' THEN 1 ELSE oficio_gerado END,versao=dip_processos.versao+1,atualizado_em=${INSTANTE}
  FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id JOIN int_tarefas t ON t.entidade_id=d.id AND t.entidade_tabela='doc_documentos'
  WHERE dip_processos.id=l.processo_id AND l.retirado_em IS NULL AND dip_processos.cancelado_em IS NULL AND t.id=$entidade AND t.tipo_codigo='DOCS.DOCUMENTO.GERAR' AND t.estado='CONCLUIDA' AND d.estado='NO_DRIVE' AND ${MARCA}`,
]}];
