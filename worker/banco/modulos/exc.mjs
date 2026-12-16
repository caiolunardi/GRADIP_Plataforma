// Exclusão de disciplinas (B4): formulário do aluno e gerenciador da equipe,
// no molde da Abertura de Habilitações. Recebe o requerimento; nenhuma
// alteração automática no Júpiter. Sessão, autorização, idempotência,
// instante e auditoria são do núcleo.
//   EXC-R02  de 1 a 6 disciplinas por pedido;
//   EXC-R03  disciplina repetida no mesmo pedido é recusada;
//   EXC-R04  o código é resolvido pelo catálogo (código anterior vira o
//            atual); fora do catálogo, vale o nome digitado;
//   EXC-R05  pendente enquanto alguma disciplina falta; a última decisão
//            conclui o pedido no mesmo batch;
//   EXC-R09  turma é texto de até 20 caracteres;
//   EXC-R12  cada disciplina é excluída ou indeferida (motivo ao aluno);
//   EXC-R13  reabrir uma disciplina corrige engano e devolve o pedido a
//            pendente;
//   EXC-R14  o aviso é ação separada, com o resultado de cada disciplina.
import {mestreDaConta} from '../portal-politica.mjs';
import {CONTAS_DA_PESSOA} from '../pessoas-regras.mjs';
import {modoExc,emEnsaioExc,podeSolicitarSql} from '../exc-modo.mjs';
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {recebimento,validarRecebimento,pedidoGravado,declaracaoAceita,notaInterna,eventoInterno,mudancaCondicional,cadastroConferido} from './sol.mjs';
import {alteracao} from './aud.mjs';
import {servicoAberto} from './ins.mjs';
import {ehUuid} from '../uuid.mjs';
import {todas} from '../d1.mjs';
import {emLote,validarDecisoesEmLote,montarDecisoesEmLote} from '../decisao-itens.mjs';
import {mensagemDoResultadoExc,validarAviso,montarAvisoExc,avisosEquipeExc} from '../exc-aviso.mjs';
import {validarFilaExc,parametrosFilaExc,consultaFilaExc,historicoEquipeExc,consultaResumoExc,consultaRelatorioExc,disciplinasDoPedido} from '../exc-gerenciador.mjs';
import {CODIGO,normalizarCodigo} from '../../../shared/disciplinas.mjs';

export const MODULO='exc';
export const DECLARACAO='EXC-CIENCIA-20261201-v1';
export const LIMITE_OBSERVACOES=2000;
export const LIMITE_NOTA=2000;
export const LIMITE_DISCIPLINAS=6;
export const CURSO_PSICOLOGIA='47012';
const ALUNO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
// Pedidos da pessoa: por qualquer conta dela ou, no pedido importado da
// planilha (sem conta), pela pessoa identificada na importação.
export const DA_PESSOA=`(s.identidade_id IN ${CONTAS_DA_PESSOA} OR s.solicitante_pessoa_id=(SELECT pessoa_id FROM ace_identidades WHERE id=$conta))`;
// Disciplina do catálogo para um código: atual não substituída, a mais
// recente com o código, ou a única que o tem entre os anteriores (EXC-R04).
export const disciplinaDoCodigo=c=>`coalesce((SELECT id FROM ec_disciplinas WHERE codigo=${c} AND situacao<>'SUBSTITUIDA'),
 (SELECT id FROM ec_disciplinas WHERE codigo=${c} ORDER BY atualizada_em DESC LIMIT 1),
 (SELECT min(disciplina_id) FROM ec_codigos_anteriores WHERE codigo=${c} HAVING count(DISTINCT disciplina_id)=1))`;
const ENVIADAS=`SELECT j.key AS k, json_extract(j.value,'$.codigo') AS codigo, json_extract(j.value,'$.nome') AS nome, json_extract(j.value,'$.turma') AS turma, d.id AS disciplina_id, d.codigo AS codigo_catalogo, d.nome AS nome_catalogo
 FROM json_each($disciplinas) AS j LEFT JOIN ec_disciplinas AS d ON d.id=${disciplinaDoCodigo("json_extract(j.value,'$.codigo')")}`;
const PENDENTES_DA_PESSOA=`SELECT i.codigo_no_envio FROM sol_solicitacoes AS s JOIN exc_itens AS i ON i.solicitacao_id=s.id WHERE s.tipo_codigo='EXC' AND i.situacao='PENDENTE' AND ${DA_PESSOA}`;
const HABILITACOES=`SELECT h.id,h.codigo_jupiter AS codigo,h.nome FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id WHERE c.codigo_jupiter='${CURSO_PSICOLOGIA}'`;
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const campos=new Set(['id','chave_envio','nome_informado','numero_usp_informado','ingresso_ano','habilitacoes','concluira_curso','disciplinas','observacoes','declarou','declaracao_versao','divergencia']);

export function validarEnvioExc(d){
 const extra=Object.keys(d).find(k=>!campos.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(!d.id)return {motivo:'CAMPO_INVALIDO',campo:'id'};
 if(typeof d.nome_informado!=='string'||!d.nome_informado.trim())return {motivo:'CAMPO_INVALIDO',campo:'nome_informado'};
 if(typeof d.numero_usp_informado!=='string'||!/^[0-9]{1,15}$/.test(d.numero_usp_informado))return {motivo:'CAMPO_INVALIDO',campo:'numero_usp_informado'};
 if(d.ingresso_ano!==null&&(!Number.isInteger(d.ingresso_ano)||d.ingresso_ano<1950||d.ingresso_ano>2200))return {motivo:'CAMPO_INVALIDO',campo:'ingresso_ano'};
 if(!Array.isArray(d.habilitacoes)||!d.habilitacoes.length||d.habilitacoes.length>5||new Set(d.habilitacoes).size!==d.habilitacoes.length||d.habilitacoes.some(h=>typeof h!=='string'||!/^[0-9]{4}$/.test(h)))return {motivo:'CAMPO_INVALIDO',campo:'habilitacoes'};
 if(typeof d.concluira_curso!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'concluira_curso'};
 if(!Array.isArray(d.disciplinas)||!d.disciplinas.length||d.disciplinas.length>LIMITE_DISCIPLINAS)return {motivo:'QUANTIDADE_DE_DISCIPLINAS',campo:'disciplinas'};
 for(const x of d.disciplinas){
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['codigo','turma','nome'].includes(k)))return {motivo:'CAMPO_INVALIDO',campo:'disciplinas'};
  if(typeof x.codigo!=='string'||x.codigo!==normalizarCodigo(x.codigo)||!CODIGO.test(x.codigo))return {motivo:'CODIGO_INVALIDO',campo:'disciplinas'};
  if(typeof x.turma!=='string'||!x.turma.trim()||x.turma.length>20||/[\u0000-\u001f\u007f]/.test(x.turma))return {motivo:'TURMA_INVALIDA',campo:'disciplinas'};
  if(x.nome!==undefined&&(typeof x.nome!=='string'||!x.nome.trim()||x.nome.length>300||/[\u0000-\u001f\u007f]/.test(x.nome)))return {motivo:'CAMPO_INVALIDO',campo:'disciplinas'};
 }
 if(new Set(d.disciplinas.map(x=>x.codigo)).size!==d.disciplinas.length)return {motivo:'DISCIPLINA_REPETIDA',campo:'disciplinas'};
 if(d.declarou!==true)return {motivo:'CONFIRMACAO_NECESSARIA',campo:'declarou'};
 if(d.declaracao_versao!==DECLARACAO)return {motivo:'DECLARACAO_DESATUALIZADA',campo:'declaracao_versao'};
 if(d.observacoes!==undefined&&typeof d.observacoes!=='string')return {motivo:'CAMPO_INVALIDO',campo:'observacoes'};
 if((d.observacoes?.length??0)>LIMITE_OBSERVACOES)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'observacoes'};
 return validarRecebimento({...d,textos:{}});
}

const HISTORICO_PROPRIO=`SELECT s.id, s.protocolo, e.rotulo_publico AS situacao, s.estado_codigo AS estado, s.recebido_em, (SELECT group_concat(codigo_no_envio,', ') FROM (SELECT codigo_no_envio FROM exc_itens WHERE solicitacao_id=s.id ORDER BY ordem)) AS disciplinas FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.tipo_codigo = 'EXC' AND ${DA_PESSOA} ORDER BY s.recebido_em DESC, s.id DESC LIMIT 20`;
const IDENTIFICACAO=['identificacao_confirmada','IDENTIFICACAO_PENDENTE',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND identificacao_estado='CONFIRMADA')"];
const PEDIDO_EXC=['pedido_exc','PEDIDO_INEXISTENTE','EXISTS (SELECT 1 FROM exc_pedidos WHERE solicitacao_id=$entidade)'];
const NA_VERSAO=['pedido_na_versao','VERSAO_SUPERADA',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND tipo_codigo='EXC' AND versao=$versao)"];
const ITEM="solicitacao_id=$entidade AND ordem=$ordem";
const SEM_PENDENTE="NOT EXISTS (SELECT 1 FROM exc_itens WHERE solicitacao_id=$entidade AND situacao='PENDENTE')";
const ENCERRA_EM=`(SELECT jn.fecha_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='exc' AND sv.ativo=1 AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
const PROXIMA=`(SELECT min(jn.abre_em) FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='exc' AND sv.ativo=1 AND jn.abre_em>${INSTANTE})`;
// Evento interno da disciplina (sem dado pessoal: código e decisão), com o
// pedido no estado em que fica; o titular vê só a conclusão e a reabertura.
const eventoDoItem=detalhe=>eventoInterno(`(SELECT codigo_no_envio FROM exc_itens WHERE ${ITEM})||${detalhe}`);

export function validarDecisao(d){
 if(Object.keys(d).some(k=>!['id','versao','ordem','decisao','motivo'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(!Number.isInteger(d.ordem)||d.ordem<1||d.ordem>LIMITE_DISCIPLINAS)return {motivo:'CAMPO_INVALIDO',campo:'ordem'};
 if(!['EXCLUIDA','INDEFERIDA'].includes(d.decisao))return {motivo:'CAMPO_INVALIDO',campo:'decisao'};
 if(d.decisao==='INDEFERIDA'){if(typeof d.motivo!=='string'||d.motivo.trim().length<10)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};if(d.motivo.trim().length>2000)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'motivo'};}
 else if(d.motivo!==undefined)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};
 return null;
}

// Decisão de uma disciplina (forma original da operação).
const decidirUma=({dados})=>({params:{versao:dados.versao,ordem:dados.ordem,decisao:dados.decisao,motivo:dados.decisao==='INDEFERIDA'?dados.motivo.trim():null},
   precondicao:[PEDIDO_EXC,NA_VERSAO,['item_existe','ITEM_INEXISTENTE',`EXISTS (SELECT 1 FROM exc_itens WHERE ${ITEM})`],
    ['item_pendente','ITEM_JA_DECIDIDO',`EXISTS (SELECT 1 FROM exc_itens WHERE ${ITEM} AND situacao='PENDENTE')`],IDENTIFICACAO],
   escritas:[
    alteracao({tabela:'exc_itens',registro:"$entidade||'|'||$ordem",campo:'situacao',anterior:'situacao',novo:'$decisao',de:'exc_itens',condicao:ITEM}),
    alteracao({tabela:'exc_itens',registro:"$entidade||'|'||$ordem",campo:'motivo',anterior:'motivo',novo:'$motivo',de:'exc_itens',condicao:`${ITEM} AND $motivo IS NOT NULL`}),
    `UPDATE exc_itens SET situacao=$decisao, decidida_em=${INSTANTE}, decidida_por_pessoa_id=${ATOR}, motivo=$motivo, versao=versao+1 WHERE ${ITEM} AND ${MARCA}`,
    eventoDoItem("CASE $decisao WHEN 'EXCLUIDA' THEN ' excluída' ELSE ' indeferida' END"),
    ...mudancaCondicional({de:'PENDENTE',para:'CONCLUIDO',condicao:SEM_PENDENTE}),
   ],detalheSucesso:"json_object('ordem',$ordem,'decisao',$decisao)"});

export const operacoes=[
 {
  codigo:'EXC.FORMULARIO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'exc_pedidos',
  titular:ALUNO,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>{const modo=modoExc(env);return {params:{declaracao:DECLARACAO},precondicao:modo==='P3'?[]:[['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]],escritas:[],
   leituras:[`SELECT json_object('declaracao_versao', $declaracao, 'aberto', ${servicoAberto("'exc'")}, 'encerra_em', ${ENCERRA_EM}, 'proxima_abertura', ${PROXIMA}, 'ano_atual', CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER),
    'ensaio',${emEnsaioExc(env)?1:0},'limite_disciplinas',${LIMITE_DISCIPLINAS},'email', i.email_login, 'nome', p.nome, 'numero_usp', p.numero_usp,
    'ingresso_ano', (SELECT a.ingresso_ano FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL),
    'habilitacoes', json((SELECT json_group_array(json_object('codigo',codigo,'nome',nome)) FROM (SELECT h.codigo_jupiter AS codigo,h.nome FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id WHERE c.codigo_jupiter='${CURSO_PSICOLOGIA}' ORDER BY h.ordem_principal IS NULL, h.ordem_principal, h.codigo_jupiter))),
    'pendentes', json((SELECT json_group_array(codigo_no_envio) FROM (SELECT DISTINCT codigo_no_envio FROM (${PENDENTES_DA_PESSOA})))),
    'pedidos', json((SELECT json_group_array(json_object('id', id, 'protocolo', protocolo, 'situacao', situacao, 'estado', estado, 'recebido_em', recebido_em, 'disciplinas', disciplinas)) FROM (${HISTORICO_PROPRIO})))) AS dados
    FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND ${MARCA}`]};},
  resultado:parse,
 },
 {
  codigo:'EXC.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',envio:true,
  titular:ALUNO,uuids:['id'],entidadeId:d=>d.id,validar:validarEnvioExc,
  montar:({dados,env})=>{
   const ensaio=emEnsaioExc(env),modo=modoExc(env);
   const textos=dados.observacoes?.trim()?{OBSERVACOES:dados.observacoes}:{};
   const r=recebimento({tipo:'EXC',modulo:'exc',estadoPendente:'PENDENTE',emitirRecibo:!ensaio,dados:{...dados,textos}});
   Object.assign(r.params,{ensaio:ensaio?1:0,ingresso:dados.ingresso_ano??null,concluira:dados.concluira_curso?1:0,declaracao:DECLARACAO,
    habilitacoes:JSON.stringify(dados.habilitacoes),disciplinas:JSON.stringify(dados.disciplinas.map(x=>({codigo:x.codigo,turma:x.turma.trim(),nome:x.nome?.trim()??null})))});
   r.precondicao.push(
    ['habilitacoes_oferecidas','HABILITACAO_INDISPONIVEL',`NOT EXISTS (SELECT 1 FROM json_each($habilitacoes) AS j WHERE NOT EXISTS (SELECT 1 FROM (${HABILITACOES}) AS h WHERE h.codigo=j.value))`],
    ['ano_ingresso_valido','ANO_INGRESSO_INVALIDO',`(($ensaio=1 AND ${mestreDaConta} AND ($ingresso IS NULL OR $ingresso <= CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER))) OR ($ingresso IS NOT NULL AND $ingresso <= CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER)))`],
    ['nome_fora_do_catalogo','DISCIPLINA_SEM_NOME',`NOT EXISTS (SELECT 1 FROM (${ENVIADAS}) WHERE disciplina_id IS NULL AND nullif(trim(nome),'') IS NULL)`],
    ['disciplinas_distintas','DISCIPLINA_REPETIDA',`(SELECT count(DISTINCT coalesce(codigo_catalogo,codigo)) FROM (${ENVIADAS}))=json_array_length($disciplinas)`],
    cadastroConferido({ ingresso: true }),
   );
   if(modo!=='P3')r.precondicao.push(['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]);
   r.escritas.push(
    `INSERT INTO exc_pedidos (solicitacao_id, tipo_codigo, ingresso_ano_informado, concluira_curso_no_semestre, declarou_ciencia, origem_planilha, ensaio) SELECT $entidade, 'EXC', $ingresso, $concluira, 1, 0, $ensaio WHERE ${MARCA}`,
    `INSERT INTO exc_pedido_habilitacoes (solicitacao_id, habilitacao_id) SELECT $entidade, h.id FROM json_each($habilitacoes) AS j JOIN (${HABILITACOES}) AS h ON h.codigo=j.value WHERE ${MARCA}`,
    `INSERT INTO exc_itens (solicitacao_id, ordem, disciplina_id, codigo_no_envio, nome_no_envio, turma, situacao) SELECT $entidade, k + 1, disciplina_id, coalesce(codigo_catalogo, codigo), coalesce(nome_catalogo, trim(nome)), turma, 'PENDENTE' FROM (${ENVIADAS}) WHERE ${MARCA}`,
    ...declaracaoAceita(),
   );
   return r;
  },
  resultado:pedidoGravado,
 },
 {
  codigo:'EXC.PEDIDOS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'exc_pedidos',escopo:EQUIPE,
  validar:validarFilaExc,
  montar:({dados,env})=>dados.resumo===true?{escritas:[],leituras:[consultaResumoExc(emEnsaioExc(env))]}:({params:parametrosFilaExc(dados),escritas:[],
   detalheSucesso:"json_object('pagina',$offset/50,'limite',50,'busca',$termo<>'','inicio',$inicio,'fim_exclusivo',$fim)",leituras:[consultaFilaExc(env.PORTAL_REAL==='1')]}),
  resultado:parse,
 },
 {
  codigo:'EXC.RELATORIO.GERAR',natureza:'LEITURA',exige:'PERFIL',entidade:'exc_pedidos',escopo:EQUIPE,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[consultaRelatorioExc(emEnsaioExc(env))]}),
  resultado:parse,
 },
 {
  codigo:'EXC.PEDIDO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>k!=='id')||!d.id?{motivo:'CAMPO_INVALIDO',campo:'id'}:null,
  montar:()=>({precondicao:[PEDIDO_EXC],escritas:[],
   leituras:[`SELECT json_object('id',s.id,'protocolo',s.protocolo,'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'ingresso_ano',x.ingresso_ano_informado,'concluira_curso',x.concluira_curso_no_semestre,
    'habilitacoes',json((SELECT json_group_array(h.nome) FROM exc_pedido_habilitacoes AS ph JOIN ins_habilitacoes AS h ON h.id=ph.habilitacao_id WHERE ph.solicitacao_id=s.id)),
    'disciplinas',${disciplinasDoPedido('s.id')},'recebido_em',s.recebido_em,'estado',s.estado_codigo,'versao',s.versao,'identificacao',s.identificacao_estado,'declaracao_versao',s.declaracao_versao,'origem',s.origem,'origem_planilha',x.origem_planilha,'ensaio',x.ensaio,
    'concluido_em',CASE WHEN s.estado_codigo='CONCLUIDO' THEN s.encerrado_em END,
    'notas',json((SELECT json_group_array(json_object('texto',n.texto,'autor',a.nome,'registrada_em',n.registrada_em)) FROM (SELECT * FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=0 ORDER BY id) AS n LEFT JOIN pes_pessoas AS a ON a.id=n.autor_pessoa_id)),
    ${historicoEquipeExc},${avisosEquipeExc},'observacoes',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='OBSERVACOES' ORDER BY revisao DESC LIMIT 1)) AS dados
    FROM exc_pedidos AS x JOIN sol_solicitacoes AS s ON s.id=x.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`]}),
  resultado:parse,
 },
 {
  codigo:'EXC.NOTA.ACRESCENTAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>{if(Object.keys(d).some(k=>!['id','texto'].includes(k))||!ehUuid(d.id))return {motivo:'CAMPO_INVALIDO'};
   if(typeof d.texto!=='string'||!d.texto.trim())return {motivo:'CAMPO_INVALIDO',campo:'texto'};
   return d.texto.length>LIMITE_NOTA?{motivo:'TEXTO_LONGO_DEMAIS',campo:'texto'}:null;},
  montar:({dados})=>({params:{nota:dados.texto.trim()},
   precondicao:[PEDIDO_EXC,['autor_identificado','CONTA_DE_SETOR',`${ATOR} IS NOT NULL`]],
   escritas:notaInterna()}),
  resultado:async(db,id)=>({notas:(await todas(db,'SELECT count(*) AS n FROM sol_notas WHERE solicitacao_id = $id AND visivel_titular = 0',{id})).linhas[0].n}),
 },
 {
  codigo:'EXC.ALUNO.AVISAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:validarAviso,montar:montarAvisoExc,
  resultado:async(db,id)=>({avisos:(await todas(db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade IN ('AVISO','AVISO_CONCLUSAO')",{id})).linhas[0].n}),
 },
 {
  // Decide uma disciplina; se não sobrou pendente, conclui o pedido no
  // mesmo batch (EXC-R05). A versão é a do pedido, que sobe a cada decisão.
  codigo:'EXC.ITEM.DECIDIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  // Duas formas: uma disciplina ({ordem, decisao, motivo}) ou várias de uma
  // vez ({decisoes, avisar}), com o aviso do resultado no mesmo batch
  // (revisão de UX de 16/12/2026).
  validar:d=>emLote(d)?validarDecisoesEmLote(d,{decisoes:['EXCLUIDA','INDEFERIDA'],limite:LIMITE_DISCIPLINAS}):validarDecisao(d),
  montar:async c=>emLote(c.dados)?montarDecisoesEmLote(c,{tabela:'exc_itens',pedidos:'exc_pedidos',rotulos:{EXCLUIDA:' excluída',INDEFERIDA:' indeferida'},base:[PEDIDO_EXC,NA_VERSAO,IDENTIFICACAO],mensagem:mensagemDoResultadoExc}):decidirUma(c),
  resultado:pedidoGravado,
 },
 {
  // Corrige engano: a disciplina volta a pendente e o pedido concluído
  // volta a pendente no mesmo batch (EXC-R13). A decisão anterior fica na
  // auditoria e na linha do tempo.
  codigo:'EXC.ITEM.REABRIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>!['id','versao','ordem'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||!Number.isInteger(d.ordem)||d.ordem<1||d.ordem>LIMITE_DISCIPLINAS?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados})=>({params:{versao:dados.versao,ordem:dados.ordem},
   precondicao:[PEDIDO_EXC,NA_VERSAO,['item_existe','ITEM_INEXISTENTE',`EXISTS (SELECT 1 FROM exc_itens WHERE ${ITEM})`],
    ['item_decidido','ITEM_PENDENTE',`EXISTS (SELECT 1 FROM exc_itens WHERE ${ITEM} AND situacao<>'PENDENTE')`],IDENTIFICACAO],
   escritas:[
    alteracao({tabela:'exc_itens',registro:"$entidade||'|'||$ordem",campo:'situacao',anterior:'situacao',novo:"'PENDENTE'",de:'exc_itens',condicao:ITEM}),
    alteracao({tabela:'exc_itens',registro:"$entidade||'|'||$ordem",campo:'motivo',anterior:'motivo',novo:'NULL',de:'exc_itens',condicao:`${ITEM} AND motivo IS NOT NULL`}),
    eventoDoItem("' reaberta para correção'"),
    `UPDATE exc_itens SET situacao='PENDENTE', decidida_em=NULL, decidida_por_pessoa_id=NULL, motivo=NULL, versao=versao+1 WHERE ${ITEM} AND ${MARCA}`,
    ...mudancaCondicional({de:'CONCLUIDO',para:'PENDENTE'}),
   ],detalheSucesso:"json_object('ordem',$ordem)"}),
  resultado:pedidoGravado,
 },
];
