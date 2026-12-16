// Abertura de Habilitações (B2): formulário do aluno e gerenciador da
// equipe, no molde do Trancamento total. Recebe o requerimento; nenhuma
// alteração automática no Júpiter. Sessão, autorização, idempotência,
// instante e auditoria são do núcleo.
//   HAB-R03  pedido pendente do mesmo programa exige confirmação, conferida
//            na mesma transação;
//   HAB-R05  a data de conclusão é o instante do registro da conclusão
//            (encerrado_em); reabrir a apaga e a nova vale; o histórico
//            guarda todas; o aviso não muda a data;
//   HAB-R08  pedido da aba "2021 - 2022" é só leitura;
//   HAB-R11  pendente é só o estado PENDENTE.
import {mestreDaConta} from '../portal-politica.mjs';
import {CONTAS_DA_PESSOA} from '../pessoas-regras.mjs';
import {modoHab,emEnsaioHab,podeSolicitarSql} from '../hab-modo.mjs';
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {recebimento,validarRecebimento,pedidoGravado,declaracaoAceita,mudancaDeEstado,notaAoTitular,notaInterna,cadastroConferido} from './sol.mjs';
import {servicoAberto} from './ins.mjs';
import {ehUuid} from '../uuid.mjs';
import {todas} from '../d1.mjs';
import {validarAviso,montarAvisoHab,avisosEquipeHab,validarIndeferimentoHab,mensagemDoIndeferimentoHab,mensagemDoAtendimentoHab,SOMENTE_LEITURA} from '../hab-aviso.mjs';
import {validarFilaHab,parametrosFilaHab,consultaFilaHab,historicoEquipeHab,consultaResumoHab,consultaRelatorioHab,listaProgramasDoPedido,PROGRAMAS_HAB} from '../hab-gerenciador.mjs';

export const MODULO='hab';
export const DECLARACAO='HAB-CIENCIA-20261201-v1';
export const LIMITE_OBSERVACOES=2000;
export const LIMITE_NOTA=2000;
const ALUNO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
// Pedidos da pessoa: por qualquer conta dela ou, no pedido importado da
// planilha (sem conta), pela pessoa identificada na importação.
export const DA_PESSOA=`(s.identidade_id IN ${CONTAS_DA_PESSOA} OR s.solicitante_pessoa_id=(SELECT pessoa_id FROM ace_identidades WHERE id=$conta))`;
const PENDENTES_DA_PESSOA=`SELECT pp.programa_codigo FROM sol_solicitacoes AS s JOIN hab_pedido_programas AS pp ON pp.solicitacao_id=s.id WHERE s.tipo_codigo='HAB' AND s.estado_codigo='PENDENTE' AND ${DA_PESSOA}`;
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const campos=new Set(['id','chave_envio','nome_informado','numero_usp_informado','ingresso_ano','realizou_trancamento','programas','observacoes','declarou','ciente_pendente','declaracao_versao','divergencia']);

export function validarEnvioHab(d){
 const extra=Object.keys(d).find(k=>!campos.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(!d.id)return {motivo:'CAMPO_INVALIDO',campo:'id'};
 if(typeof d.nome_informado!=='string'||!d.nome_informado.trim())return {motivo:'CAMPO_INVALIDO',campo:'nome_informado'};
 if(typeof d.numero_usp_informado!=='string'||!/^[0-9]{1,15}$/.test(d.numero_usp_informado))return {motivo:'CAMPO_INVALIDO',campo:'numero_usp_informado'};
 if(d.ingresso_ano!==null&&(!Number.isInteger(d.ingresso_ano)||d.ingresso_ano<2000||d.ingresso_ano>2200))return {motivo:'CAMPO_INVALIDO',campo:'ingresso_ano'};
 if(typeof d.realizou_trancamento!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'realizou_trancamento'};
 if(!Array.isArray(d.programas)||!d.programas.length||d.programas.length>PROGRAMAS_HAB.length||new Set(d.programas).size!==d.programas.length||d.programas.some(p=>typeof p!=='string'||!/^[A-Z_]{3,30}$/.test(p)))return {motivo:'CAMPO_INVALIDO',campo:'programas'};
 if(d.declarou!==true)return {motivo:'CONFIRMACAO_NECESSARIA',campo:'declarou'};
 if(d.ciente_pendente!==undefined&&typeof d.ciente_pendente!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'ciente_pendente'};
 if(d.declaracao_versao!==DECLARACAO)return {motivo:'DECLARACAO_DESATUALIZADA',campo:'declaracao_versao'};
 if(d.observacoes!==undefined&&typeof d.observacoes!=='string')return {motivo:'CAMPO_INVALIDO',campo:'observacoes'};
 if((d.observacoes?.length??0)>LIMITE_OBSERVACOES)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'observacoes'};
 return validarRecebimento({...d,textos:{}});
}

const HISTORICO_PROPRIO=`SELECT s.id, s.protocolo, e.rotulo_publico AS situacao, s.estado_codigo AS estado, s.recebido_em, (SELECT group_concat(pp.programa_codigo) FROM hab_pedido_programas AS pp WHERE pp.solicitacao_id=s.id) AS programas FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.tipo_codigo = 'HAB' AND ${DA_PESSOA} ORDER BY s.recebido_em DESC, s.id DESC LIMIT 20`;
const idValido=d=>ehUuid(d.id)&&Number.isInteger(d.versao)&&d.versao>0?null:{motivo:'CAMPO_INVALIDO',campo:'versao'};
const emEnsaioDoPedido=async(db,id)=>(await todas(db,'SELECT ensaio FROM hab_pedidos WHERE solicitacao_id = $id',{id})).linhas[0]?.ensaio===1;
const IDENTIFICACAO=['identificacao_confirmada','IDENTIFICACAO_PENDENTE',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND identificacao_estado='CONFIRMADA')"];
const PEDIDO_HAB=['pedido_hab','PEDIDO_INEXISTENTE','EXISTS (SELECT 1 FROM hab_pedidos WHERE solicitacao_id=$entidade)'];

export const operacoes=[
 {
  codigo:'HAB.FORMULARIO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'hab_pedidos',
  titular:ALUNO,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>{const modo=modoHab(env);return {params:{declaracao:DECLARACAO},precondicao:modo==='P3'?[]:[['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]],escritas:[],
   leituras:[`SELECT json_object('declaracao_versao', $declaracao, 'aberto', ${servicoAberto("'hab'")}, 'ano_atual', CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER),
    'ensaio',${emEnsaioHab(env)?1:0},'email', i.email_login, 'nome', p.nome, 'numero_usp', p.numero_usp,
    'ingresso_ano', (SELECT a.ingresso_ano FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL),
    'programas', json((SELECT json_group_array(json_object('codigo',codigo,'nome',nome)) FROM (SELECT codigo,nome FROM hab_programas WHERE ativo=1 ORDER BY ordem))),
    'pendentes', json((SELECT json_group_array(programa_codigo) FROM (SELECT DISTINCT programa_codigo FROM (${PENDENTES_DA_PESSOA})))),
    'pedidos', json((SELECT json_group_array(json_object('id', id, 'protocolo', protocolo, 'situacao', situacao, 'estado', estado, 'recebido_em', recebido_em, 'programas', programas)) FROM (${HISTORICO_PROPRIO})))) AS dados
    FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND ${MARCA}`]};},
  resultado:parse,
 },
 {
  codigo:'HAB.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',envio:true,
  titular:ALUNO,uuids:['id'],entidadeId:d=>d.id,validar:validarEnvioHab,
  montar:({dados,env})=>{
   const ensaio=emEnsaioHab(env),modo=modoHab(env);
   const textos=dados.observacoes?.trim()?{OBSERVACOES:dados.observacoes}:{};
   const r=recebimento({tipo:'HAB',modulo:'hab',estadoPendente:'PENDENTE',emitirRecibo:!ensaio,dados:{...dados,textos}});
   Object.assign(r.params,{ensaio:ensaio?1:0,ingresso:ensaio?(dados.ingresso_ano??null):dados.ingresso_ano,trancamento:dados.realizou_trancamento?1:0,
    ciente_pendente:dados.ciente_pendente?1:0,declaracao:DECLARACAO,programas:JSON.stringify(dados.programas)});
   r.precondicao.push(
    ['programas_oferecidos','PROGRAMA_INDISPONIVEL',"NOT EXISTS (SELECT 1 FROM json_each($programas) AS j WHERE NOT EXISTS (SELECT 1 FROM hab_programas WHERE codigo=j.value AND ativo=1))"],
    ['ano_ingresso_valido','ANO_INGRESSO_INVALIDO',`(($ensaio=1 AND ${mestreDaConta} AND ($ingresso IS NULL OR $ingresso <= CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER))) OR ($ensaio=0 AND $ingresso IS NOT NULL AND $ingresso <= CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER)))`],
    ['pendencia_confirmada','PEDIDO_PENDENTE',`($ciente_pendente = 1 OR NOT EXISTS (SELECT 1 FROM (${PENDENTES_DA_PESSOA}) AS x WHERE x.programa_codigo IN (SELECT value FROM json_each($programas))))`],
    cadastroConferido({ ingresso: true }),
   );
   if(modo!=='P3')r.precondicao.push(['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo)]);
   r.escritas.push(
    `INSERT INTO hab_pedidos (solicitacao_id, tipo_codigo, ingresso_ano_informado, realizou_trancamento_total, declarou_ciencia, ciente_pedido_pendente, origem_planilha, ensaio) SELECT $entidade, 'HAB', $ingresso, $trancamento, 1, $ciente_pendente, NULL, $ensaio WHERE ${MARCA}`,
    `INSERT INTO hab_pedido_programas (solicitacao_id, programa_codigo) SELECT $entidade, value FROM json_each($programas) WHERE ${MARCA}`,
    ...declaracaoAceita(),
   );
   return r;
  },
  resultado:pedidoGravado,
 },
 {
  codigo:'HAB.PEDIDOS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'hab_pedidos',escopo:EQUIPE,
  validar:validarFilaHab,
  montar:({dados,env})=>dados.resumo===true?{escritas:[],leituras:[consultaResumoHab(emEnsaioHab(env))]}:({params:parametrosFilaHab(dados),escritas:[],
   detalheSucesso:"json_object('pagina',$offset/50,'limite',50,'busca',$termo<>'','inicio',$inicio,'fim_exclusivo',$fim,'programa',$programa)",leituras:[consultaFilaHab(env.PORTAL_REAL==='1')]}),
  resultado:parse,
 },
 {
  codigo:'HAB.RELATORIO.GERAR',natureza:'LEITURA',exige:'PERFIL',entidade:'hab_pedidos',escopo:EQUIPE,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[consultaRelatorioHab(emEnsaioHab(env))]}),
  resultado:parse,
 },
 {
  codigo:'HAB.PEDIDO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>k!=='id')||!d.id?{motivo:'CAMPO_INVALIDO',campo:'id'}:null,
  montar:()=>({precondicao:[PEDIDO_HAB],escritas:[],
   leituras:[`SELECT json_object('id',s.id,'protocolo',s.protocolo,'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'ingresso_ano',h.ingresso_ano_informado,'realizou_trancamento',h.realizou_trancamento_total,
    'programas',${listaProgramasDoPedido('s.id')},'recebido_em',s.recebido_em,'estado',s.estado_codigo,'versao',s.versao,'identificacao',s.identificacao_estado,'declaracao_versao',s.declaracao_versao,'origem',s.origem,'origem_planilha',h.origem_planilha,
    'somente_leitura',CASE WHEN h.origem_planilha='HISTORICO_2021_2022' THEN 1 ELSE 0 END,'ensaio',h.ensaio,'ciente_pendente',h.ciente_pedido_pendente,
    'concluido_em',CASE WHEN s.estado_codigo='CONCLUIDO' THEN s.encerrado_em END,'indeferido_em',CASE WHEN s.estado_codigo='INDEFERIDO' THEN s.encerrado_em END,
    'motivo_indeferimento',CASE WHEN s.estado_codigo='INDEFERIDO' THEN (SELECT texto FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=1 ORDER BY id DESC LIMIT 1) END,
    'notas',json((SELECT json_group_array(json_object('texto',n.texto,'autor',a.nome,'registrada_em',n.registrada_em)) FROM (SELECT * FROM sol_notas WHERE solicitacao_id=s.id AND visivel_titular=0 ORDER BY id) AS n LEFT JOIN pes_pessoas AS a ON a.id=n.autor_pessoa_id)),
    ${historicoEquipeHab},${avisosEquipeHab},'observacoes',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='OBSERVACOES' ORDER BY revisao DESC LIMIT 1)) AS dados
    FROM hab_pedidos AS h JOIN sol_solicitacoes AS s ON s.id=h.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`]}),
  resultado:parse,
 },
 {
  // Nota interna (no legado, a coluna J): só acrescentada, com autor; o
  // aluno não vê. Não muda a versão nem a situação do pedido.
  codigo:'HAB.NOTA.ACRESCENTAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>{if(Object.keys(d).some(k=>!['id','texto'].includes(k))||!ehUuid(d.id))return {motivo:'CAMPO_INVALIDO'};
   if(typeof d.texto!=='string'||!d.texto.trim())return {motivo:'CAMPO_INVALIDO',campo:'texto'};
   return d.texto.length>LIMITE_NOTA?{motivo:'TEXTO_LONGO_DEMAIS',campo:'texto'}:null;},
  montar:({dados})=>({params:{nota:dados.texto.trim()},
   precondicao:[PEDIDO_HAB,SOMENTE_LEITURA,['autor_identificado','CONTA_DE_SETOR',`${ATOR} IS NOT NULL`]],
   escritas:notaInterna()}),
  resultado:async(db,id)=>({notas:(await todas(db,'SELECT count(*) AS n FROM sol_notas WHERE solicitacao_id = $id AND visivel_titular = 0',{id})).linhas[0].n}),
 },
 {
  codigo:'HAB.ALUNO.AVISAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:validarAviso,montar:montarAvisoHab,
  resultado:async(db,id)=>({avisos:(await todas(db,"SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade IN ('AVISO','AVISO_CONCLUSAO')",{id})).linhas[0].n}),
 },
 {
  codigo:'HAB.PEDIDO.INDEFERIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:validarIndeferimentoHab,
  montar:async({dados,env,db})=>{
   const r=mudancaDeEstado({tipo:'HAB',de:['PENDENTE'],para:'INDEFERIDO'});r.params.versao=dados.versao;r.params.nota=dados.motivo.trim();r.escritas.push(...notaAoTitular());
   r.precondicao.push(IDENTIFICACAO,SOMENTE_LEITURA);
   // Sem e-mail no ensaio ou quando a equipe desmarca "Avisar o aluno"; o
   // motivo continua visível ao aluno em Meus pedidos.
   if(dados.avisar===false||await emEnsaioDoPedido(db,dados.id))return r;
   const m=mensagemDoIndeferimentoHab({dados,env});
   return {params:{...r.params,...m.params},precondicao:[...r.precondicao,...m.precondicao],escritas:[...r.escritas,...m.escritas]};
  },
  resultado:pedidoGravado,
 },
 {
  // Conclusão com aviso opcional no mesmo batch (revisão de UX de 16/12/2026);
  // sem "avisar", conclui sem e-mail, como antes. O aviso não muda a data de
  // conclusão (HAB-R05): encerrado_em é o instante da mudança de estado.
  codigo:'HAB.PEDIDO.CONCLUIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>!['id','versao','avisar'].includes(k))||(d.avisar!==undefined&&typeof d.avisar!=='boolean')?{motivo:'CAMPO_INVALIDO'}:idValido(d),
  montar:async({dados,env,db})=>{
   const r=mudancaDeEstado({tipo:'HAB',de:['PENDENTE'],para:'CONCLUIDO'});r.params.versao=dados.versao;r.precondicao.push(IDENTIFICACAO,SOMENTE_LEITURA);
   if(dados.avisar!==true||await emEnsaioDoPedido(db,dados.id))return r;
   const m=mensagemDoAtendimentoHab({env});
   return {params:{...r.params,...m.params},precondicao:[...r.precondicao,...m.precondicao],escritas:[...r.escritas,...m.escritas]};
  },
  resultado:pedidoGravado,
 },
 ...[['REABRIR',['CONCLUIDO','INDEFERIDO'],'PENDENTE']].map(([acao,de,para])=>({
  codigo:`HAB.PEDIDO.${acao}`,natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>!['id','versao'].includes(k))?{motivo:'CAMPO_INVALIDO'}:idValido(d),
  montar:({dados})=>{const r=mudancaDeEstado({tipo:'HAB',de,para});r.params.versao=dados.versao;r.precondicao.push(IDENTIFICACAO,SOMENTE_LEITURA);return r;},
  resultado:pedidoGravado,
 })),
];
