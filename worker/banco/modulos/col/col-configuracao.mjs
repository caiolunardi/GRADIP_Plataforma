import {MARCA,INSTANTE} from '../../unidade.mjs';
import {nivelMenuSql} from '../../portal-politica.mjs';
import {validarConfiguracao} from '../../ins-formularios.mjs';
import {montarConfiguracaoServico} from '../ins.mjs';
import {alteracao} from '../aud.mjs';
import {periodoColacao} from '../../../../shared/colacao-recebimento.mjs';

const EQUIPE="EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')";
const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const podeEditarRecebimento=env=>env.PORTAL_REAL==='1'?`(${nivelMenuSql('formularios')}>=2 AND ${nivelMenuSql('diplomas')}>=2)`:'1';
export const consultaRecebimentoColacao=env=>`SELECT json_object(
 'periodo',c.periodo_letivo_id,'versao',c.versao,'editar',${env.PORTAL_REAL==='1'?nivelMenuSql('diplomas')+'>=2':'1'},'editar_recebimento',${podeEditarRecebimento(env)},
 'periodos',json((SELECT json_group_array(id) FROM (SELECT id FROM ins_periodos_letivos ORDER BY id DESC))),
 'recebimento',json((SELECT json_object('codigo',s.codigo,'versao',s.versao,'ativo',s.ativo,'regime',s.regime,
 'janelas',json((SELECT json_group_array(json_object('id',id,'periodo',periodo_letivo_id,'abre_em',abre_em,'fecha_em',fecha_em,'versao',versao)) FROM (SELECT * FROM ins_janelas WHERE servico_codigo=s.codigo ORDER BY periodo_letivo_id DESC)))) FROM ins_servicos s WHERE s.codigo='COL' AND s.modulo_codigo='col')),
 'historico',json((SELECT json_group_array(json(x)) FROM (SELECT json_object('ocorrido_em',e.ocorrido_em,'responsavel',p.nome,'periodo',json_extract(e.detalhe_json,'$.periodo'),'ativo',json_extract(e.detalhe_json,'$.ativo'),'abre_em',json_extract(e.detalhe_json,'$.abre_em'),'fecha_em',json_extract(e.detalhe_json,'$.fecha_em')) x FROM aud_eventos e LEFT JOIN pes_pessoas p ON p.id=e.ator_pessoa_id WHERE e.operacao_codigo='COL.CONFIGURACAO.SALVAR' AND e.entidade_tabela='col_configuracao' AND e.entidade_id='1' AND e.resultado='SUCESSO' ORDER BY e.seq DESC LIMIT 10)))) dados
 FROM col_configuracao c WHERE c.id=1 AND ${MARCA}`;

function calendario(d){return {codigo:'COL',versao:d.recebimento.versao,regime:'SAZONAL',ativo:d.recebimento.ativo,ano:Number(d.periodo.slice(0,4)),janelas:[{...d.recebimento.janela,periodo:d.periodo}]};}
function validar(d){
 if(Object.keys(d).some(k=>!['periodo','versao','recebimento'].includes(k))||periodoColacao(d.periodo)!==d.periodo||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO'};
 if(d.recebimento===undefined)return null;
 const r=d.recebimento;
 if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['versao','ativo','janela'].includes(k))||!r.janela||typeof r.janela!=='object'||Array.isArray(r.janela)||Object.keys(r.janela).some(k=>!['id','versao','abertura','encerramento'].includes(k)))return {motivo:'CAMPO_INVALIDO',campo:'recebimento'};
 return validarConfiguracao(calendario(d));
}

export const operacoesConfiguracaoColacao=[
 {codigo:'COL.CONFIGURACAO.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'col_configuracao',escopo:EQUIPE,validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[consultaRecebimentoColacao(env)]}),resultado:parse},
 {codigo:'COL.CONFIGURACAO.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'col_configuracao',escopo:EQUIPE,entidadeId:()=> '1',validar,
  montar:ctx=>{
   const {dados:d,env}=ctx;
   const base=d.recebimento?montarConfiguracaoServico({...ctx,dados:calendario(d)},{servicoSql:'$servico_col'}):{params:{},precondicao:[],escritas:[]};
   Object.assign(base.params,{periodo:d.periodo,col_versao:d.versao,servico_col:'COL'});
   base.precondicao.push(['referencia_atual','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM col_configuracao WHERE id=1 AND versao=$col_versao)']);
   if(d.recebimento)base.precondicao.push(['recebimento_autorizado','ACESSO_NAO_LIBERADO',podeEditarRecebimento(env)]);
   else base.precondicao.push(['periodo_existe','PERIODO_INEXISTENTE','EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=$periodo)']);
   base.escritas.push(alteracao({tabela:'col_configuracao',registro:"'1'",campo:'periodo_letivo_id',anterior:'periodo_letivo_id',novo:'$periodo',de:'col_configuracao',condicao:'id=1'}),`UPDATE col_configuracao SET periodo_letivo_id=$periodo,versao=versao+1 WHERE id=1 AND ${MARCA}`);
   base.detalheSucesso=d.recebimento?"json_object('periodo',$periodo,'ativo',$ativo,'abre_em',$j0_abre,'fecha_em',$j0_fecha)":"json_object('periodo',$periodo)";
   base.leituras=[consultaRecebimentoColacao(env)];return base;
  },resultado:parse},
];
