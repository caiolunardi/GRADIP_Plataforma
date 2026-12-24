import {MARCA,INSTANTE} from '../../unidade.mjs';
import {nivelMenuSql} from '../../portal-politica.mjs';
import {seloPsiSql} from '../../selo-psi.mjs';

export const etapaSql=(p='p')=>`CASE WHEN NOT EXISTS(SELECT 1 FROM dip_processo_etapas WHERE processo_id=${p}.id AND etapa_codigo='DADOS_PESSOAIS' AND situacao='OK') THEN 'DADOS_PESSOAIS'
 WHEN NOT EXISTS(SELECT 1 FROM dip_processo_etapas WHERE processo_id=${p}.id AND etapa_codigo='HISTORICO_ESCOLAR' AND situacao='OK') THEN 'HISTORICO_ESCOLAR'
 WHEN NOT EXISTS(SELECT 1 FROM dip_processo_etapas WHERE processo_id=${p}.id AND etapa_codigo='COLACAO_ENCERRAMENTO' AND situacao='OK') THEN 'COLACAO_ENCERRAMENTO' ELSE 'DIPLOMA' END`;
export const editavel=real=>real?nivelMenuSql('diplomas')+'>=2':"EXISTS(SELECT 1 FROM ace_atribuicoes WHERE id=$atribuicao AND perfil_codigo='ADMINISTRADOR')";
export const processoNaVersao="EXISTS(SELECT 1 FROM dip_processos WHERE id=$entidade AND versao=$versao AND cancelado_em IS NULL)";
export const habilitacoesJson=p=>`json((SELECT json_group_array(json_object('id',h.habilitacao_id,'codigo',i.codigo_jupiter,'nome',i.nome,'situacao',h.situacao_declarada,'ano',h.ano_conclusao,'cumpre_requisitos',h.cumpre_requisitos,'colacao_realizada',h.colacao_realizada,'diploma_emitido',h.diploma_emitido,'versao',h.versao))
 FROM dip_habilitacoes h JOIN ins_habilitacoes i ON i.id=h.habilitacao_id WHERE h.processo_id=${p} AND h.ativa=1))`;
const estadoTarefa="CASE t.estado WHEN 'CONCLUIDA' THEN 'ENVIADO' WHEN 'FALHA_DEFINITIVA' THEN 'FALHA' ELSE t.estado END";
export const comunicacoesJson=p=>`json((SELECT json_group_array(json_object('id',c.id,'finalidade',c.finalidade,'registrada_em',c.registrada_em,'estado',${estadoTarefa},'motivo',t.erro_codigo))
 FROM dip_comunicacoes c LEFT JOIN int_mensagens m ON m.id=c.mensagem_id LEFT JOIN int_tarefas t ON t.id=m.tarefa_id WHERE c.processo_id=${p}))`;
export const documentosJson=p=>`json((SELECT json_group_array(json_object('id',d.id,'tipo_codigo',d.tipo_codigo,'campo',t.nome,'nome_arquivo',d.nome_arquivo,'formato',d.formato,'estado',d.estado,'sha256',d.sha256,'versao',d.versao,'conferido',d.conferido_em IS NOT NULL,'tamanho_bytes',d.tamanho_bytes,'drive_arquivo_id',d.drive_arquivo_id,'origem',l.origem,
 'transferencia',(SELECT x.estado FROM int_tarefas x WHERE x.entidade_tabela='doc_documentos' AND x.entidade_id=d.id ORDER BY x.criada_em DESC LIMIT 1)))
 FROM dip_processo_documentos l JOIN doc_documentos d ON d.id=l.documento_id JOIN doc_tipos t ON t.codigo=d.tipo_codigo WHERE l.processo_id=${p} AND l.retirado_em IS NULL))`;
export function fichaSql(real){return `SELECT json_object('processo',json((SELECT json_object('ensaio',p.ensaio,'id',p.id,'pessoa_id',p.pessoa_id,'nome',s.nome,'numero_usp',s.numero_usp,'selo_psi',${seloPsiSql('p.pessoa_id')},'genero',s.genero_gramatical,'periodo',p.colacao_periodo_id,'solicitacao_id',p.solicitacao_id,'rg_numero',p.rg_numero,'telefone_celular',p.telefone_celular,'email_alternativo',p.email_alternativo,'por_procuracao',p.por_procuracao,'procurador_nome',p.procurador_nome,'procurador_documento',p.procurador_documento,'colacao_antecipada',p.colacao_antecipada,'permanecera_matriculado',p.permanecera_matriculado,'certificado_gerado',p.certificado_gerado,'oficio_gerado',p.oficio_gerado,'diploma_expedido',p.diploma_expedido,'diploma_expedido_em',p.diploma_expedido_em,'cancelado_em',p.cancelado_em,'motivo_cancelamento',p.motivo_cancelamento,'etapa',${etapaSql()},'versao',p.versao,'atualizado_em',p.atualizado_em,
 'habilitacoes',${habilitacoesJson('p.id')},'documentos',${documentosJson('p.id')},'comunicacoes',${comunicacoesJson('p.id')},
 'etapas',json((SELECT json_group_array(json_object('codigo',etapa_codigo,'situacao',situacao,'observacao',observacao,'concluida_em',concluida_em)) FROM dip_processo_etapas WHERE processo_id=p.id)),
 'notas',json((SELECT json_group_array(json_object('texto',n.texto,'responsavel',a.nome,'registrada_em',n.registrada_em)) FROM dip_notas n LEFT JOIN pes_pessoas a ON a.id=n.autor_pessoa_id WHERE n.processo_id=p.id)),
 'analises',json((SELECT json_group_array(json_object('id',a.id,'habilitacao_id',a.habilitacao_id,'analisado_em',a.analisado_em,'versao_processo',a.versao_processo,'confirmado',a.confirmado,'confirmado_em',a.confirmado_em,'observacao',a.observacao,'resultado',json(a.resultado_json),'documento_id',a.documento_id,'motor_versao',a.motor_versao,'pdfjs_versao',a.pdfjs_versao,'regras',json(a.regras_json))) FROM dip_analises_historico a WHERE a.processo_id=p.id)),
 'historico',json((SELECT json_group_array(json_object('ocorrido_em',e.ocorrido_em,'operacao',e.operacao_codigo,'responsavel',a.nome)) FROM (SELECT * FROM aud_eventos WHERE entidade_tabela='dip_processos' AND entidade_id=p.id AND resultado='SUCESSO' ORDER BY seq DESC LIMIT 100) e LEFT JOIN pes_pessoas a ON a.id=e.ator_pessoa_id)))
 FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE p.id=$entidade)),'editar',${editavel(real)},'agora',${INSTANTE}) dados WHERE ${MARCA}`;}
const baseSql=`p.cancelado_em IS NULL AND ($periodo IS NULL OR p.colacao_periodo_id=$periodo)
 AND ($busca='' OR instr(s.nome_normalizado,$busca)>0 OR instr(coalesce(s.numero_usp,''),$busca)>0)`;
export const filtroSql=`${baseSql} AND ($etapa IS NULL OR ${etapaSql()}=$etapa) AND ($antecipada=0 OR p.colacao_antecipada=1)`;
export const linhaLista=`json_object('ensaio',p.ensaio,'id',p.id,'nome',s.nome,'numero_usp',s.numero_usp,'periodo',p.colacao_periodo_id,'etapa',${etapaSql()},'versao',p.versao,'antecipada',p.colacao_antecipada,'selo_psi',${seloPsiSql('p.pessoa_id')},'habilitacoes',${habilitacoesJson('p.id')},'diploma_expedido',p.diploma_expedido)`;
// As colações com que a equipe trabalha: as que têm pedido, processo ou
// cerimônia, mais a de referência do recebimento. Um semestre usado só por
// outro módulo (grade, janelas) não aparece como colação.
const colacoesSql=`json((SELECT json_group_array(json_object('periodo',l.id,'referencia',l.id=(SELECT periodo_letivo_id FROM col_configuracao WHERE id=1),
  'data_colacao',(SELECT data_colacao FROM dip_cerimonias WHERE periodo_id=l.id),
  'andamento',(SELECT count(*) FROM dip_processos WHERE colacao_periodo_id=l.id AND cancelado_em IS NULL AND diploma_expedido=0),
  'expedidos',(SELECT count(*) FROM dip_processos WHERE colacao_periodo_id=l.id AND cancelado_em IS NULL AND diploma_expedido=1),
  'pedidos',(SELECT count(*) FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE c.colacao_periodo_id=l.id AND s.estado_codigo IN('RECEBIDO','AGUARDANDO_IDENTIFICACAO','BLOQUEADO') AND NOT EXISTS(SELECT 1 FROM dip_processos WHERE solicitacao_id=s.id AND cancelado_em IS NULL))))
 FROM (SELECT id FROM ins_periodos_letivos l0 WHERE id=(SELECT periodo_letivo_id FROM col_configuracao WHERE id=1) OR EXISTS(SELECT 1 FROM dip_cerimonias WHERE periodo_id=l0.id)
  OR EXISTS(SELECT 1 FROM dip_processos WHERE colacao_periodo_id=l0.id AND cancelado_em IS NULL) OR EXISTS(SELECT 1 FROM col_pedidos WHERE colacao_periodo_id=l0.id) ORDER BY id DESC) l))`;
export function listaSql(real){return `SELECT json_object('processos',json((SELECT json_group_array(json(x)) FROM (SELECT ${linhaLista} x FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${filtroSql} ORDER BY s.nome_normalizado,p.id LIMIT 50 OFFSET $offset))),
 'total',(SELECT count(*) FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${filtroSql}),
 'etapas',json((SELECT json_group_object(etapa,total) FROM (SELECT ${etapaSql()} etapa,count(*) total FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${baseSql} AND ($antecipada=0 OR p.colacao_antecipada=1) GROUP BY 1))),
 'antecipadas',(SELECT count(*) FROM dip_processos p JOIN pes_pessoas s ON s.id=p.pessoa_id WHERE ${baseSql} AND ($etapa IS NULL OR ${etapaSql()}=$etapa) AND p.colacao_antecipada=1),
 'colacoes',${colacoesSql},
 'periodos',json((SELECT json_group_array(id) FROM (SELECT id FROM ins_periodos_letivos ORDER BY id DESC))),'editar',${editavel(real)},'pagina',$offset/50) dados WHERE ${MARCA}`;}
