// Trancamento parcial de matrícula (B5): formulário do aluno e gerenciador
// da equipe, no molde da Exclusão de disciplinas. Recebe o requerimento;
// nenhuma alteração automática no Júpiter. Sessão, autorização,
// idempotência, instante e auditoria são do núcleo.
//   TRP-R01  de 1 a 6 disciplinas distintas, em ordem de preferência;
//   TRP-R02  créditos-aula matriculados de 1 a 99; "ficará com menos de 12"
//            e "concluirá o curso" são respostas do aluno, sem deferimento
//            automático;
//   TRP-R03  mais de um pedido por aluno até o fim do prazo;
//   TRP-R04  justificativa opcional até 4.000 caracteres, restrita;
//   TRP-R06  cada disciplina é trancada ou indeferida (motivo ao aluno); a
//            última decisão conclui o pedido no mesmo batch;
//   TRP-R08  reabrir uma disciplina corrige engano e devolve o pedido a
//            pendente;
//   TRP-R09  o aviso é ação separada, com o resultado de cada disciplina.
// O código é resolvido pelo catálogo (código anterior vira o atual); fora
// do catálogo, vale o nome digitado, como na Exclusão.
import {CONTAS_DA_PESSOA} from '../pessoas-regras.mjs';
import {modoTrp,emEnsaioTrp,podeSolicitarSql} from '../trp-modo.mjs';
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {recebimento,validarRecebimento,pedidoGravado,declaracaoAceita,notaInterna,eventoInterno,mudancaCondicional} from './sol.mjs';
import {alteracao} from './aud.mjs';
import {servicoAberto} from './ins.mjs';
import {ehUuid} from '../uuid.mjs';
import {todas} from '../d1.mjs';
import {emLote,validarDecisoesEmLote,montarDecisoesEmLote} from '../decisao-itens.mjs';
import {mensagemDoResultadoTrp,validarAviso,montarAvisoTrp,avisosEquipeTrp} from '../trp-aviso.mjs';
import {validarFilaTrp,parametrosFilaTrp,consultaFilaTrp,historicoEquipeTrp,consultaResumoTrp,consultaRelatorioTrp,disciplinasDoPedido} from '../trp-gerenciador.mjs';
import {CODIGO,normalizarCodigo} from '../../../shared/disciplinas.mjs';

export const MODULO='trp';
export const DECLARACAO='TRP-CIENCIA-20261201-v1';
export const LIMITE_JUSTIFICATIVA=4000;
export const LIMITE_NOTA=2000;
export const LIMITE_DISCIPLINAS=6;
const ALUNO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
// Pedidos da pessoa: por qualquer conta dela ou, no pedido importado da
// planilha (sem conta), pela pessoa identificada na importação.
export const DA_PESSOA=`(s.identidade_id IN ${CONTAS_DA_PESSOA} OR s.solicitante_pessoa_id=(SELECT pessoa_id FROM ace_identidades WHERE id=$conta))`;
// Disciplina do catálogo para um código: atual não substituída, a mais
// recente com o código, ou a única que o tem entre os anteriores (TRP-R04).
export const disciplinaDoCodigo=c=>`coalesce((SELECT id FROM ec_disciplinas WHERE codigo=${c} AND situacao<>'SUBSTITUIDA'),
 (SELECT id FROM ec_disciplinas WHERE codigo=${c} ORDER BY atualizada_em DESC LIMIT 1),
 (SELECT min(disciplina_id) FROM ec_codigos_anteriores WHERE codigo=${c} HAVING count(DISTINCT disciplina_id)=1))`;
const ENVIADAS=`SELECT j.key AS k, json_extract(j.value,'$.codigo') AS codigo, json_extract(j.value,'$.nome') AS nome, d.id AS disciplina_id, d.codigo AS codigo_catalogo, d.nome AS nome_catalogo
 FROM json_each($disciplinas) AS j LEFT JOIN ec_disciplinas AS d ON d.id=${disciplinaDoCodigo("json_extract(j.value,'$.codigo')")}`;
const PENDENTES_DA_PESSOA=`SELECT i.codigo_no_envio FROM sol_solicitacoes AS s JOIN trp_itens AS i ON i.solicitacao_id=s.id WHERE s.tipo_codigo='TRP' AND i.situacao='PENDENTE' AND ${DA_PESSOA}`;
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const campos=new Set(['id','chave_envio','nome_informado','numero_usp_informado','creditos','abaixo_minimo','concluira_curso','disciplinas','justificativa','declarou','declaracao_versao','divergencia']);

export function validarEnvioTrp(d){
 const extra=Object.keys(d).find(k=>!campos.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(!d.id)return {motivo:'CAMPO_INVALIDO',campo:'id'};
 if(typeof d.nome_informado!=='string'||!d.nome_informado.trim())return {motivo:'CAMPO_INVALIDO',campo:'nome_informado'};
 if(typeof d.numero_usp_informado!=='string'||!/^[0-9]{1,15}$/.test(d.numero_usp_informado))return {motivo:'CAMPO_INVALIDO',campo:'numero_usp_informado'};
 if(!Number.isInteger(d.creditos)||d.creditos<1||d.creditos>99)return {motivo:'CAMPO_INVALIDO',campo:'creditos'};
 if(typeof d.abaixo_minimo!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'abaixo_minimo'};
 if(typeof d.concluira_curso!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'concluira_curso'};
 if(!Array.isArray(d.disciplinas)||!d.disciplinas.length||d.disciplinas.length>LIMITE_DISCIPLINAS)return {motivo:'QUANTIDADE_DE_DISCIPLINAS',campo:'disciplinas'};
 for(const x of d.disciplinas){
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['codigo','nome'].includes(k)))return {motivo:'CAMPO_INVALIDO',campo:'disciplinas'};
  if(typeof x.codigo!=='string'||x.codigo!==normalizarCodigo(x.codigo)||!CODIGO.test(x.codigo))return {motivo:'CODIGO_INVALIDO',campo:'disciplinas'};
  if(x.nome!==undefined&&(typeof x.nome!=='string'||!x.nome.trim()||x.nome.length>300||/[\u0000-\u001f\u007f]/.test(x.nome)))return {motivo:'CAMPO_INVALIDO',campo:'disciplinas'};
 }
 if(new Set(d.disciplinas.map(x=>x.codigo)).size!==d.disciplinas.length)return {motivo:'DISCIPLINA_REPETIDA',campo:'disciplinas'};
 if(d.declarou!==true)return {motivo:'CONFIRMACAO_NECESSARIA',campo:'declarou'};
 if(d.declaracao_versao!==DECLARACAO)return {motivo:'DECLARACAO_DESATUALIZADA',campo:'declaracao_versao'};
 if(d.justificativa!==undefined&&typeof d.justificativa!=='string')return {motivo:'CAMPO_INVALIDO',campo:'justificativa'};
 if((d.justificativa?.length??0)>LIMITE_JUSTIFICATIVA)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'justificativa'};
 return validarRecebimento({...d,textos:{}});
}

const HISTORICO_PROPRIO=`SELECT s.id, s.protocolo, e.rotulo_publico AS situacao, s.estado_codigo AS estado, s.recebido_em, (SELECT group_concat(codigo_no_envio,', ') FROM (SELECT codigo_no_envio FROM trp_itens WHERE solicitacao_id=s.id ORDER BY ordem)) AS disciplinas FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.tipo_codigo = 'TRP' AND ${DA_PESSOA} ORDER BY s.recebido_em DESC, s.id DESC LIMIT 20`;
const IDENTIFICACAO=['identificacao_confirmada','IDENTIFICACAO_PENDENTE',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND identificacao_estado='CONFIRMADA')"];
const PEDIDO_TRP=['pedido_exc','PEDIDO_INEXISTENTE','EXISTS (SELECT 1 FROM trp_pedidos WHERE solicitacao_id=$entidade)'];
const NA_VERSAO=['pedido_na_versao','VERSAO_SUPERADA',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND tipo_codigo='TRP' AND versao=$versao)"];
const ITEM="solicitacao_id=$entidade AND ordem=$ordem";
const SEM_PENDENTE="NOT EXISTS (SELECT 1 FROM trp_itens WHERE solicitacao_id=$entidade AND situacao='PENDENTE')";
const ABRE_EM=`(SELECT jn.abre_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='trp' AND sv.ativo=1 AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
const ENCERRA_EM=`(SELECT jn.fecha_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='trp' AND sv.ativo=1 AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
const PROXIMA=`(SELECT min(jn.abre_em) FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='trp' AND sv.ativo=1 AND jn.abre_em>${INSTANTE})`;
// Evento interno da disciplina (sem dado pessoal: código e decisão), com o
// pedido no estado em que fica; o titular vê só a conclusão e a reabertura.
const eventoDoItem=detalhe=>eventoInterno(`(SELECT codigo_no_envio FROM trp_itens WHERE ${ITEM})||${detalhe}`);

export function validarDecisao(d){
 if(Object.keys(d).some(k=>!['id','versao','ordem','decisao','motivo'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(!Number.isInteger(d.ordem)||d.ordem<1||d.ordem>LIMITE_DISCIPLINAS)return {motivo:'CAMPO_INVALIDO',campo:'ordem'};
 if(!['TRANCADA','INDEFERIDA'].includes(d.decisao))return {motivo:'CAMPO_INVALIDO',campo:'decisao'};
 if(d.decisao==='INDEFERIDA'){if(typeof d.motivo!=='string'||d.motivo.trim().length<10)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};if(d.motivo.trim().length>2000)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'motivo'};}
 else if(d.motivo!==undefined)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};
 return null;
}

// Decisão de uma disciplina (forma original da operação).
const decidirUma=({dados})=>({params:{versao:dados.versao,ordem:dados.ordem,decisao:dados.decisao,motivo:dados.decisao==='INDEFERIDA'?dados.motivo.trim():null},
   precondicao:[PEDIDO_TRP,NA_VERSAO,['item_existe','ITEM_INEXISTENTE',`EXISTS (SELECT 1 FROM trp_itens WHERE ${ITEM})`],
    ['item_pendente','ITEM_JA_DECIDIDO',`EXISTS (SELECT 1 FROM trp_itens WHERE ${ITEM} AND situacao='PENDENTE')`],IDENTIFICACAO],
   escritas:[
    alteracao({tabela:'trp_itens',registro:"$entidade||'|'||$ordem",campo:'situacao',anterior:'situacao',novo:'$decisao',de:'trp_itens',condicao:ITEM}),
    alteracao({tabela:'trp_itens',registro:"$entidade||'|'||$ordem",campo:'motivo',anterior:'motivo',novo:'$motivo',de:'trp_itens',condicao:`${ITEM} AND $motivo IS NOT NULL`}),
    `UPDATE trp_itens SET situacao=$decisao, decidida_em=${INSTANTE}, decidida_por_pessoa_id=${ATOR}, motivo=$motivo, versao=versao+1 WHERE ${ITEM} AND ${MARCA}`,
    eventoDoItem("CASE $decisao WHEN 'TRANCADA' THEN ' trancada' ELSE ' indeferida' END"),
    ...mudancaCondicional({de:'PENDENTE',para:'CONCLUIDO',condicao:SEM_PENDENTE}),
   ],detalheSucesso:"json_object('ordem',$ordem,'decisao',$decisao)"});

export const operacoes=[
 {
  codigo:'TRP.FORMULARIO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'trp_pedidos',
  titular:ALUNO,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>{const modo=modoTrp(env);return {params:{declaracao:DECLARACAO},precondicao:modo==='P3'?[]:[['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]],escritas:[],
   leituras:[`SELECT json_object('declaracao_versao', $declaracao, 'aberto', ${servicoAberto("'trp'")}, 'abre_em', ${ABRE_EM}, 'encerra_em', ${ENCERRA_EM}, 'proxima_abertura', ${PROXIMA}, 'ano_atual', CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER),
    'ensaio',${emEnsaioTrp(env)?1:0},'limite_disciplinas',${LIMITE_DISCIPLINAS},'email', i.email_login, 'nome', p.nome, 'numero_usp', p.numero_usp,
    'pendentes', json((SELECT json_group_array(codigo_no_envio) FROM (SELECT DISTINCT codigo_no_envio FROM (${PENDENTES_DA_PESSOA})))),
    'pedidos', json((SELECT json_group_array(json_object('id', id, 'protocolo', protocolo, 'situacao', situacao, 'estado', estado, 'recebido_em', recebido_em, 'disciplinas', disciplinas)) FROM (${HISTORICO_PROPRIO})))) AS dados
    FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND ${MARCA}`]};},
  resultado:parse,
 },
 {
  codigo:'TRP.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',envio:true,
  titular:ALUNO,uuids:['id'],entidadeId:d=>d.id,validar:validarEnvioTrp,
  montar:({dados,env})=>{
   const ensaio=emEnsaioTrp(env),modo=modoTrp(env);
   const textos=dados.justificativa?.trim()?{JUSTIFICATIVA:dados.justificativa}:{};
   const r=recebimento({tipo:'TRP',modulo:'trp',estadoPendente:'PENDENTE',emitirRecibo:!ensaio,dados:{...dados,textos}});
   Object.assign(r.params,{ensaio:ensaio?1:0,creditos:dados.creditos,abaixo:dados.abaixo_minimo?1:0,concluira:dados.concluira_curso?1:0,declaracao:DECLARACAO,
    disciplinas:JSON.stringify(dados.disciplinas.map(x=>({codigo:x.codigo,nome:x.nome?.trim()??null})))});
   r.precondicao.push(
    ['nome_fora_do_catalogo','DISCIPLINA_SEM_NOME',`NOT EXISTS (SELECT 1 FROM (${ENVIADAS}) WHERE disciplina_id IS NULL AND nullif(trim(nome),'') IS NULL)`],
    ['disciplinas_distintas','DISCIPLINA_REPETIDA',`(SELECT count(DISTINCT coalesce(codigo_catalogo,codigo)) FROM (${ENVIADAS}))=json_array_length($disciplinas)`],
    ['cadastro_conferido','CADASTRO_DIVERGENTE',`($divergencia = 1 OR NOT EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND pessoa_id IS NOT NULL) OR EXISTS (SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND p.nome = $nome_informado AND (p.numero_usp IS NULL OR p.numero_usp = $numero_usp_informado)))`],
   );
   if(modo!=='P3')r.precondicao.push(['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]);
   r.escritas.push(
    `INSERT INTO trp_pedidos (solicitacao_id, tipo_codigo, creditos_matriculados, ficara_abaixo_minimo_creditos, concluira_curso_no_semestre, declarou_ciencia, origem_planilha, ensaio) SELECT $entidade, 'TRP', $creditos, $abaixo, $concluira, 1, 0, $ensaio WHERE ${MARCA}`,
    `INSERT INTO trp_itens (solicitacao_id, ordem, disciplina_id, codigo_no_envio, nome_no_envio, situacao) SELECT $entidade, k + 1, disciplina_id, coalesce(codigo_catalogo, codigo), coalesce(nome_catalogo, trim(nome)), 'PENDENTE' FROM (${ENVIADAS}) WHERE ${MARCA}`,
    ...declaracaoAceita(),
   );
   return r;
  },
  resultado:pedidoGravado,
 },
 {
  codigo:'TRP.PEDIDOS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'trp_pedidos',escopo:EQUIPE,
  validar:validarFilaTrp,
  montar:({dados,env})=>dados.resumo===true?{escritas:[],leituras:[consultaResumoTrp(emEnsaioTrp(env))]}:({params:parametrosFilaTrp(dados),escritas:[],
   detalheSucesso:"json_object('pagina',$offset/50,'limite',50,'busca',$termo<>'','inicio',$inicio,'fim_exclusivo',$fim)",leituras:[consultaFilaTrp(env.PORTAL_REAL==='1')]}),
  resultado:parse,
 },
 {
  codigo:'TRP.RELATORIO.GERAR',natureza:'LEITURA',exige:'PERFIL',entidade:'trp_pedidos',escopo:EQUIPE,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[consultaRelatorioTrp(emEnsaioTrp(env))]}),
  resultado:parse,
 },
 {
  codigo:'TRP.PEDIDO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>k!=='id')||!d.id?{motivo:'CAMPO_INVALIDO',campo:'id'}:null,
  montar:()=>({precondicao:[PEDIDO_TRP],escritas:[],
   leituras:[`SELECT json_object('id',s.id,'protocolo',s.protocolo,'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'creditos',x.creditos_matriculados,'abaixo_minimo',x.ficara_abaixo_minimo_creditos,'concluira_curso',x.concluira_curso_no_semestre,
    'disciplinas',${disciplinasDoPedido('s.id')},'recebido_em',s.recebido_em,'estado',s.estado_codigo,'versao',s.versao,'identificacao',s.identificacao_estado,'declaracao_versao',s.declaracao_versao,'origem',s.origem,'origem_planilha',x.origem_planilha,'ensaio',x.ensaio,
    'concluido_em',CASE WHEN s.estado_codigo='CONCLUIDO' THEN s.encerrado_em END,
    'notas',json((SELECT json_group_array(json_object('texto',n.texto,'autor',a.nome,'registrada_em',n.registrada_em)) FROM (SELECT * FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=0 ORDER BY id) AS n LEFT JOIN pes_pessoas AS a ON a.id=n.autor_pessoa_id)),
    ${historicoEquipeTrp},${avisosEquipeTrp},'justificativa',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='JUSTIFICATIVA' ORDER BY revisao DESC LIMIT 1)) AS dados
    FROM trp_pedidos AS x JOIN sol_solicitacoes AS s ON s.id=x.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`]}),
  resultado:parse,
 },
 {
  codigo:'TRP.NOTA.ACRESCENTAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>{if(Object.keys(d).some(k=>!['id','texto'].includes(k))||!ehUuid(d.id))return {motivo:'CAMPO_INVALIDO'};
   if(typeof d.texto!=='string'||!d.texto.trim())return {motivo:'CAMPO_INVALIDO',campo:'texto'};
   return d.texto.length>LIMITE_NOTA?{motivo:'TEXTO_LONGO_DEMAIS',campo:'texto'}:null;},
  montar:({dados})=>({params:{nota:dados.texto.trim()},
   precondicao:[PEDIDO_TRP,['autor_identificado','CONTA_DE_SETOR',`${ATOR} IS NOT NULL`]],
   escritas:notaInterna()}),
  resultado:async(db,id)=>({notas:(await todas(db,'SELECT count(*) AS n FROM sol_notas WHERE solicitacao_id = $id AND visivel_titular = 0',{id})).linhas[0].n}),
 },
 {
  codigo:'TRP.ALUNO.AVISAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:validarAviso,montar:montarAvisoTrp,
  resultado:async(db,id)=>({avisos:(await todas(db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade IN ('AVISO','AVISO_CONCLUSAO')",{id})).linhas[0].n}),
 },
 {
  // Decide uma disciplina; se não sobrou pendente, conclui o pedido no
  // mesmo batch (TRP-R06). A versão é a do pedido, que sobe a cada decisão.
  codigo:'TRP.ITEM.DECIDIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  // Duas formas: uma disciplina ({ordem, decisao, motivo}) ou várias de uma
  // vez ({decisoes, avisar}), com o aviso do resultado no mesmo batch
  // (revisão de UX de 16/12/2026).
  validar:d=>emLote(d)?validarDecisoesEmLote(d,{decisoes:['TRANCADA','INDEFERIDA'],limite:LIMITE_DISCIPLINAS}):validarDecisao(d),
  montar:async c=>emLote(c.dados)?montarDecisoesEmLote(c,{tabela:'trp_itens',pedidos:'trp_pedidos',rotulos:{TRANCADA:' trancada',INDEFERIDA:' indeferida'},base:[PEDIDO_TRP,NA_VERSAO,IDENTIFICACAO],mensagem:mensagemDoResultadoTrp}):decidirUma(c),
  resultado:pedidoGravado,
 },
 {
  // Corrige engano: a disciplina volta a pendente e o pedido concluído
  // volta a pendente no mesmo batch (TRP-R08). A decisão anterior fica na
  // auditoria e na linha do tempo.
  codigo:'TRP.ITEM.REABRIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>!['id','versao','ordem'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||!Number.isInteger(d.ordem)||d.ordem<1||d.ordem>LIMITE_DISCIPLINAS?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados})=>({params:{versao:dados.versao,ordem:dados.ordem},
   precondicao:[PEDIDO_TRP,NA_VERSAO,['item_existe','ITEM_INEXISTENTE',`EXISTS (SELECT 1 FROM trp_itens WHERE ${ITEM})`],
    ['item_decidido','ITEM_PENDENTE',`EXISTS (SELECT 1 FROM trp_itens WHERE ${ITEM} AND situacao<>'PENDENTE')`],IDENTIFICACAO],
   escritas:[
    alteracao({tabela:'trp_itens',registro:"$entidade||'|'||$ordem",campo:'situacao',anterior:'situacao',novo:"'PENDENTE'",de:'trp_itens',condicao:ITEM}),
    alteracao({tabela:'trp_itens',registro:"$entidade||'|'||$ordem",campo:'motivo',anterior:'motivo',novo:'NULL',de:'trp_itens',condicao:`${ITEM} AND motivo IS NOT NULL`}),
    eventoDoItem("' reaberta para correção'"),
    `UPDATE trp_itens SET situacao='PENDENTE', decidida_em=NULL, decidida_por_pessoa_id=NULL, motivo=NULL, versao=versao+1 WHERE ${ITEM} AND ${MARCA}`,
    ...mudancaCondicional({de:'CONCLUIDO',para:'PENDENTE'}),
   ],detalheSucesso:"json_object('ordem',$ordem)"}),
  resultado:pedidoGravado,
 },
];
