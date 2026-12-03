// B7: gerenciador de Colação/Diplomas. As quatro etapas são derivadas do
// estado persistido; chamadas diretas obedecem às mesmas guardas da tela.
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {todas} from '../d1.mjs';
import {ehUuid} from '../uuid.mjs';
import {ensaioCol} from '../col-modo.mjs';
import {iniciarConferencia} from './col.mjs';
import {encaminharPedido} from '../dip-encaminhamento.mjs';
import {etapaSql,processoNaVersao,fichaSql,listaSql,filtroSql,linhaLista} from '../dip-consultas.mjs';
import {operacoesHistorico} from '../dip-historico.mjs';
import {operacoesDocumentos,reacoesDocumentos} from '../dip-documentos.mjs';
import {operacoesConfiguracao} from '../dip-configuracao.mjs';
import {invalidarLeituras} from './doc.mjs';
import {conferirDocumentos} from '../doc-escritas.mjs';
import {EQUIPE,parse,atualizarProcesso,validarIdVersao,BASE_DIP,dataISO} from '../dip-comum.mjs';

export const MODULO='dip';
const base=BASE_DIP;
const pedidoSql='(SELECT solicitacao_id FROM dip_processos WHERE id=$entidade)';
const extras=(d,campos)=>Object.keys(d).some(k=>!campos.includes(k));
const etapaAtual=(alvo)=>`EXISTS(SELECT 1 FROM dip_processos p WHERE p.id=$entidade AND ${etapaSql()}='${alvo}')`;
const HAB_CONCLUIDA="processo_id=$entidade AND ativa=1 AND situacao_declarada='CONCLUIDA'";
function dadosTrabalho(d){
 const permitidos=['rg_numero','telefone_celular','email_alternativo','por_procuracao','procurador_nome','procurador_documento','colacao_antecipada','permanecera_matriculado'];
 if(!d||typeof d!=='object'||Array.isArray(d)||extras(d,permitidos))return false;
 if(typeof d.rg_numero!=='string'||d.rg_numero.trim().length<1||d.rg_numero.length>30)return false;
 if(typeof d.telefone_celular!=='string'||d.telefone_celular.length>30||!/^\d{10,13}$/.test(d.telefone_celular.replace(/\D/g,'')))return false;
 if(typeof d.email_alternativo!=='string'||d.email_alternativo.length>254||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(d.email_alternativo))return false;
 if(['por_procuracao','colacao_antecipada','permanecera_matriculado'].some(k=>typeof d[k]!=='boolean'))return false;
 return !d.por_procuracao||(typeof d.procurador_nome==='string'&&d.procurador_nome.trim().length>=3&&d.procurador_nome.length<=500&&typeof d.procurador_documento==='string'&&d.procurador_documento.trim().length>=1&&d.procurador_documento.length<=30);
}
function gravarTrabalho(){return `UPDATE dip_processos SET rg_numero=trim(json_extract($trabalho,'$.rg_numero')),telefone_celular=trim(json_extract($trabalho,'$.telefone_celular')),email_alternativo=lower(trim(json_extract($trabalho,'$.email_alternativo'))),
 por_procuracao=json_extract($trabalho,'$.por_procuracao'),procurador_nome=CASE WHEN json_extract($trabalho,'$.por_procuracao')=1 THEN trim(json_extract($trabalho,'$.procurador_nome')) END,
 procurador_documento=CASE WHEN json_extract($trabalho,'$.por_procuracao')=1 THEN trim(json_extract($trabalho,'$.procurador_documento')) END,
 colacao_antecipada=json_extract($trabalho,'$.colacao_antecipada'),permanecera_matriculado=json_extract($trabalho,'$.permanecera_matriculado') WHERE id=$entidade AND ${MARCA}`;}
const validarFiltro=d=>extras(d,['periodo','etapa','busca','pagina'])||(d.periodo!=null&&!/^\d{4}[12]$/.test(d.periodo))||(d.etapa!=null&&!['DADOS_PESSOAIS','HISTORICO_ESCOLAR','COLACAO_ENCERRAMENTO','DIPLOMA'].includes(d.etapa))||(d.busca!=null&&(typeof d.busca!=='string'||d.busca.length>100))||(d.pagina!=null&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000))?{motivo:'CAMPO_INVALIDO'}:null;
export const parametrosFiltro=d=>({periodo:d.periodo??null,etapa:d.etapa??null,busca:(d.busca??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),offset:(d.pagina??0)*50});

export const operacoes=[
 {...base,codigo:'DIP.PROCESSOS.LISTAR',natureza:'LEITURA',entidadeId:()=>null,validar:validarFiltro,
  montar:({dados,env})=>({params:parametrosFiltro(dados),escritas:[],leituras:[listaSql(env.PORTAL_REAL==='1')]}),resultado:parse},
 {...base,codigo:'DIP.PROCESSO.ABRIR',natureza:'LEITURA',validar:d=>extras(d,['id'])||!d.id?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({precondicao:[['processo_existe','PROCESSO_INEXISTENTE','EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade)']],escritas:[],leituras:[fichaSql(env.PORTAL_REAL==='1')]}),resultado:parse},
 {...base,codigo:'DIP.PROCESSO.ADICIONAR',validar:d=>extras(d,['id','numero_usp','periodo','habilitacoes'])||!ehUuid(d.id)||!/^\d{1,15}$/.test(d.numero_usp??'')||!/^\d{4}[12]$/.test(d.periodo??'')||!Array.isArray(d.habilitacoes)||!d.habilitacoes.length||d.habilitacoes.length>3||d.habilitacoes.some(x=>!['0000','0100','0200'].includes(x.codigo)||!Number.isInteger(x.ano)||x.ano<1950||x.ano>2200)||new Set(d.habilitacoes.map(x=>x.codigo)).size!==d.habilitacoes.length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{nusp:d.numero_usp,periodo:d.periodo,habs:JSON.stringify(d.habilitacoes)},precondicao:[
   ['pessoa_existe','PESSOA_NAO_CADASTRADA',"EXISTS(SELECT 1 FROM pes_pessoas WHERE numero_usp=$nusp AND incorporada_por_id IS NULL AND arquivada_em IS NULL)"],
   ['periodo','PERIODO_INEXISTENTE','EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=$periodo)'],
   ['sem_duplicata','PROCESSO_JA_EXISTE',"NOT EXISTS(SELECT 1 FROM dip_processos WHERE pessoa_id=(SELECT id FROM pes_pessoas WHERE numero_usp=$nusp) AND colacao_periodo_id=$periodo AND cancelado_em IS NULL)"],
   ['id_livre','PROCESSO_JA_EXISTE','NOT EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade)'],
  ],escritas:[`INSERT INTO dip_processos(id,pessoa_id,colacao_periodo_id,origem,criado_em,criado_por_pessoa_id,atualizado_em) SELECT $entidade,id,$periodo,'EQUIPE',${INSTANTE},${ATOR},${INSTANTE} FROM pes_pessoas WHERE numero_usp=$nusp AND ${MARCA}`,
   `INSERT INTO dip_habilitacoes(processo_id,habilitacao_id,situacao_declarada,ano_conclusao,atualizada_em) SELECT $entidade,h.id,'CONCLUIDA',json_extract(x.value,'$.ano'),${INSTANTE} FROM json_each($habs) x JOIN ins_habilitacoes h ON h.codigo_jupiter=json_extract(x.value,'$.codigo') JOIN ins_cursos c ON c.id=h.curso_id AND c.codigo_jupiter='47012' WHERE ${MARCA}`]}),
  resultado:async(db,id)=>(await todas(db,'SELECT id,versao FROM dip_processos WHERE id=$id',{id})).linhas[0]},
 {...base,codigo:'DIP.PROCESSO.SALVAR',validar:d=>validarIdVersao(d)??(extras(d,['id','versao','dados'])||!dadosTrabalho(d.dados)?{motivo:'CAMPO_INVALIDO',campo:'dados'}:null),
  montar:({dados:d})=>({params:{versao:d.versao,trabalho:JSON.stringify(d.dados)},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['etapa','ETAPA_NAO_PERMITE',etapaAtual('DADOS_PESSOAIS')]],escritas:[gravarTrabalho(),iniciarConferencia(pedidoSql),atualizarProcesso]})},
 {...base,codigo:'DIP.ETAPA.SALVAR',validar:d=>validarIdVersao(d)??(extras(d,['id','versao','etapa','acao','observacao','dados','documentos_conferidos'])||!['DADOS_PESSOAIS','HISTORICO_ESCOLAR','COLACAO_ENCERRAMENTO'].includes(d.etapa)||!['SALVAR','AVANCAR','RETORNAR'].includes(d.acao)||typeof d.observacao!=='string'||d.observacao.length>1000||(d.dados!==undefined&&!dadosTrabalho(d.dados))||(d.documentos_conferidos!==undefined&&(!Array.isArray(d.documentos_conferidos)||d.documentos_conferidos.length>30||d.documentos_conferidos.some(x=>!ehUuid(x))))?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d})=>{
   const ordem={DADOS_PESSOAIS:1,HISTORICO_ESCOLAR:2,COLACAO_ENCERRAMENTO:3,DIPLOMA:4};
   const pre=[['versao','VERSAO_SUPERADA',processoNaVersao]];
   const params={versao:d.versao,etapa:d.etapa,obs:d.observacao.trim()||null,documentos:JSON.stringify(d.documentos_conferidos??[]),trabalho:d.dados?JSON.stringify(d.dados):null};
   const escrita=[];
   if(d.acao==='RETORNAR'){
    pre.push(['etapa_anterior','RETORNO_NAO_PERMITIDO',`EXISTS(SELECT 1 FROM dip_processos p WHERE p.id=$entidade AND CASE ${etapaSql()} WHEN 'DADOS_PESSOAIS' THEN 1 WHEN 'HISTORICO_ESCOLAR' THEN 2 WHEN 'COLACAO_ENCERRAMENTO' THEN 3 ELSE 4 END>${ordem[d.etapa]})`]);
    escrita.push(`UPDATE dip_processo_etapas SET situacao='EM_ANDAMENTO',concluida_em=NULL,observacao=$obs,versao=versao+1,atualizada_por_pessoa_id=${ATOR} WHERE processo_id=$entidade AND etapa_codigo IN(SELECT codigo FROM dip_etapas WHERE ordem>=${ordem[d.etapa]}) AND ${MARCA}`);
   }else{
    pre.push(['etapa_atual','ETAPA_NAO_PERMITE',etapaAtual(d.etapa)]);
    if(d.etapa!=='DADOS_PESSOAIS'&&d.dados)pre.push(['dados_na_etapa','ETAPA_NAO_PERMITE','0']);
    if(d.etapa==='DADOS_PESSOAIS'){
     escrita.push(iniciarConferencia(pedidoSql));if(d.dados)escrita.push(gravarTrabalho());
     if(d.acao==='AVANCAR'){
      pre.push(['dados_completos','DADOS_PESSOAIS_INCOMPLETOS',d.dados?'1':"EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND rg_numero IS NOT NULL AND telefone_celular IS NOT NULL AND email_alternativo IS NOT NULL)"],
       ['anexos_recebidos','DOCUMENTOS_PENDENTES',"NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.processo_id=$entidade AND l.retirado_em IS NULL AND l.origem<>'GERADO' AND d.estado<>'NO_DRIVE')"],
       ['documentos_do_processo','DOCUMENTO_DE_OUTRO_PROCESSO',"NOT EXISTS(SELECT 1 FROM json_each($documentos) x WHERE NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id JOIN dip_processos p ON p.id=l.processo_id WHERE l.processo_id=$entidade AND l.documento_id=x.value AND l.retirado_em IS NULL AND d.estado='NO_DRIVE' AND d.pessoa_id=p.pessoa_id))"],
       ['rg_e_certidao','DOCUMENTOS_NAO_CONFERIDOS',"NOT EXISTS(SELECT value FROM json_each('[\"RG\",\"CERTIDAO\"]') tipo WHERE NOT EXISTS(SELECT 1 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.processo_id=$entidade AND l.retirado_em IS NULL AND d.tipo_codigo=tipo.value AND (d.conferido_em IS NOT NULL OR d.id IN(SELECT value FROM json_each($documentos)))))"]);
      escrita.push(conferirDocumentos());
     }
    }
    if(d.acao==='AVANCAR'&&d.etapa==='HISTORICO_ESCOLAR')pre.push(['requisitos_conferidos','REQUISITOS_PENDENTES',`EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA}) AND NOT EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND coalesce(cumpre_requisitos,'CONFERIR')<>'APTO')`]);
    if(d.acao==='AVANCAR'&&d.etapa==='COLACAO_ENCERRAMENTO')pre.push(['colacao_conferida','COLACAO_PENDENTE',`EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA}) AND NOT EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND colacao_realizada=0)`]);
    escrita.push(`INSERT INTO dip_processo_etapas(processo_id,etapa_codigo,situacao,observacao,iniciada_em,concluida_em,atualizada_por_pessoa_id)
     SELECT $entidade,$etapa,'${d.acao==='AVANCAR'?'OK':'EM_ANDAMENTO'}',$obs,${INSTANTE},${d.acao==='AVANCAR'?INSTANTE:'NULL'},${ATOR} WHERE ${MARCA}
     ON CONFLICT(processo_id,etapa_codigo) DO UPDATE SET situacao=excluded.situacao,observacao=excluded.observacao,concluida_em=excluded.concluida_em,atualizada_por_pessoa_id=excluded.atualizada_por_pessoa_id,versao=dip_processo_etapas.versao+1`);
   }
   return {params,precondicao:pre,detalheSucesso:"json_object('etapa',$etapa,'acao','"+d.acao+"')",escritas:[...escrita,atualizarProcesso]};
  }},
 {...base,codigo:'DIP.HABILITACAO.SALVAR',uuids:['id','habilitacao_id'],validar:d=>validarIdVersao(d)??(extras(d,['id','versao','habilitacao_id','campo','valor','motivo','data_expedicao'])||!d.habilitacao_id||!['cumpre_requisitos','colacao_realizada','diploma_emitido'].includes(d.campo)||typeof d.motivo!=='string'||d.motivo.trim().length<3||d.motivo.length>1000||(d.campo==='cumpre_requisitos'?!['APTO','NAO_APTO','CONFERIR'].includes(d.valor):typeof d.valor!=='boolean')||(d.data_expedicao!=null&&!dataISO(d.data_expedicao))?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d})=>({params:{versao:d.versao,hab:d.habilitacao_id,valor:typeof d.valor==='boolean'?Number(d.valor):d.valor,motivo:d.motivo.trim(),data:d.data_expedicao??null},
   precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao],['habilitacao_ativa','HABILITACAO_INDISPONIVEL',`EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND habilitacao_id=$hab)`],['etapa','ETAPA_NAO_PERMITE',etapaAtual({cumpre_requisitos:'HISTORICO_ESCOLAR',colacao_realizada:'COLACAO_ENCERRAMENTO',diploma_emitido:'DIPLOMA'}[d.campo])],
    ...(d.campo==='diploma_emitido'?[['colacao_realizada','COLACAO_PENDENTE',`EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND habilitacao_id=$hab AND colacao_realizada=1)`]]:[])],
   detalheSucesso:`json_object('campo','${d.campo}','habilitacao',$hab)`,escritas:[
    `UPDATE dip_habilitacoes SET ${d.campo}=$valor,atualizada_em=${INSTANTE},versao=versao+1 WHERE processo_id=$entidade AND habilitacao_id=$hab AND ${MARCA}`,
    `INSERT INTO dip_notas(processo_id,texto,autor_pessoa_id,registrada_em) SELECT $entidade,'Conferência manual — ${d.campo}: '||$motivo,${ATOR},${INSTANTE} WHERE ${MARCA}`,
    ...(d.campo==='diploma_emitido'?[`UPDATE dip_processos SET diploma_expedido=CASE WHEN NOT EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND diploma_emitido=0) THEN 1 ELSE 0 END,diploma_expedido_em=CASE WHEN NOT EXISTS(SELECT 1 FROM dip_habilitacoes WHERE ${HAB_CONCLUIDA} AND diploma_emitido=0) THEN $data END WHERE id=$entidade AND ${MARCA}`]:[]),atualizarProcesso]})},
 {...base,codigo:'DIP.PROCESSO.CANCELAR',validar:d=>validarIdVersao(d)??(extras(d,['id','versao','motivo'])||typeof d.motivo!=='string'||d.motivo.trim().length<3||d.motivo.length>300?{motivo:'CAMPO_INVALIDO'}:null),
  montar:({dados:d})=>({params:{versao:d.versao,motivo:d.motivo.trim()},precondicao:[['versao','VERSAO_SUPERADA',processoNaVersao]],escritas:[`UPDATE dip_processos SET cancelado_em=${INSTANTE},motivo_cancelamento=$motivo,versao=versao+1,atualizado_em=${INSTANTE} WHERE id=$entidade AND ${MARCA}`]})},
 {...base,codigo:'DIP.NOTA.ACRESCENTAR',validar:d=>!ehUuid(d.id)||extras(d,['id','texto'])||typeof d.texto!=='string'||!d.texto.trim()||d.texto.length>4000?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{texto:d.texto.trim()},precondicao:[['processo_existe','PROCESSO_INEXISTENTE','EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade)']],escritas:[`INSERT INTO dip_notas(processo_id,texto,autor_pessoa_id,registrada_em) SELECT $entidade,$texto,${ATOR},${INSTANTE} WHERE ${MARCA}`]})},
 {...base,codigo:'DIP.ENCAMINHAMENTO.EXECUTAR',entidade:'col_pedidos',validar:d=>!ehUuid(d.id)||extras(d,['id'])?{motivo:'CAMPO_INVALIDO'}:null,
  montar:()=>({precondicao:[['pedido_existe','PEDIDO_INEXISTENTE','EXISTS(SELECT 1 FROM col_pedidos WHERE solicitacao_id=$entidade)']],escritas:encaminharPedido()}),resultado:async(db,id)=>(await todas(db,'SELECT resultado,motivo_codigo,processo_id FROM dip_encaminhamentos WHERE solicitacao_id=$id ORDER BY id DESC LIMIT 1',{id})).linhas[0]??null},
 {...base,codigo:'DIP.RELATORIO.GERAR',natureza:'LEITURA',entidadeId:()=>null,validar:validarFiltro,
  montar:({dados})=>({params:parametrosFiltro(dados),precondicao:[['limite','RELATORIO_GRANDE_DEMAIS',`(SELECT count(*) FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${filtroSql})<=5000`]],escritas:[],leituras:[`SELECT json_object('processos',json((SELECT json_group_array(json(x)) FROM(SELECT ${linhaLista} x FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${filtroSql} ORDER BY s.nome_normalizado,p.id))),'emitido_em',${INSTANTE}) dados WHERE ${MARCA}`]}),resultado:parse},
 ...operacoesHistorico,...operacoesDocumentos,...operacoesConfiguracao,
];

export const reacoes=[
 ...['col.VERSAO_RECEBIDA','sol.IDENTIFICACAO_CONFIRMADA'].map(fato=>({fato,conflitos:[],instrucoes:encaminharPedido})),
 ...reacoesDocumentos,
];
