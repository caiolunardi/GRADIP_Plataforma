import {MARCA,INSTANTE} from './unidade.mjs';
import {nivelMenuSql,POSICAO_DOS_CHAMADOS} from './portal-politica.mjs';
import {ehUuid} from './uuid.mjs';
import {normalizarJanela,FORMULARIOS} from '../../shared/formularios-periodos.mjs';
import {estadoCalendarioColacao,filtroCalendarioColacao} from './col-calendario.mjs';

const anoValido=a=>Number.isInteger(a)&&a>=1900&&a<=2200;
const extra=(d,campos)=>Object.keys(d).some(k=>!campos.includes(k));
export function validarConfiguracao(d){
 if(extra(d,['codigo','versao','regime','ativo','ano','janelas'])||typeof d.codigo!=='string'||!/^[A-Z0-9_]{2,40}$/.test(d.codigo)||!Number.isInteger(d.versao)||d.versao<1||!['CONTINUO','SAZONAL'].includes(d.regime)||typeof d.ativo!=='boolean'||!anoValido(d.ano)||!Array.isArray(d.janelas)||d.janelas.length>2)return{motivo:'CAMPO_INVALIDO'};
 if(d.regime==='CONTINUO'&&d.janelas.length)return{motivo:'CAMPO_INVALIDO',campo:'janelas'};
 const ids=new Set(),periodos=new Set(),intervalos=[];
 for(const j of d.janelas){
  if(!j||typeof j!=='object'||Array.isArray(j)||extra(j,['id','periodo','versao','abertura','encerramento','remover'])||!ehUuid(j.id)||!new RegExp('^'+d.ano+'[12]$').test(j.periodo??'')||!Number.isInteger(j.versao)||j.versao<0||(j.remover!==undefined&&typeof j.remover!=='boolean')||ids.has(j.id)||periodos.has(j.periodo))return{motivo:'CAMPO_INVALIDO',campo:'janelas'};
  ids.add(j.id);periodos.add(j.periodo);
  if(j.remover){if(j.versao<1||j.abertura!==undefined||j.encerramento!==undefined)return{motivo:'CAMPO_INVALIDO',campo:'janelas'};continue;}
  try{const x=normalizarJanela(j);for(const p of intervalos)if(x.abre_em<=p.fecha_em&&p.abre_em<=x.fecha_em)return{motivo:'JANELAS_SOBREPOSTAS'};intervalos.push(x);}catch(e){return{motivo:e.message==='HORARIO_AMBIGUO'?'HORARIO_AMBIGUO':'PERIODO_INVALIDO',campo:'janelas'};}
 }
 return null;
}

// Consulta, catálogo público e gravação usam a mesma lista de formulários
// integrados. Cada módulo conserva sua própria chave de liberação do ensaio.
const CONFIGURAVEIS=FORMULARIOS.filter(f=>f.configuravel);
const idDoModulo=`CASE ${CONFIGURAVEIS.filter(f=>f.servico).map(f=>`WHEN s.codigo='${f.servico}' THEN '${f.id}'`).concat(CONFIGURAVEIS.filter(f=>!f.servico).map(f=>`WHEN s.modulo_codigo='${f.modulo}' THEN '${f.id}'`)).join(' ')} END`;
export const MODULOS_CONFIGURAVEIS_SQL=`(${[...new Set(CONFIGURAVEIS.map(f=>f.modulo))].map(m=>`'${m}'`).join(',')})`;
export function consultaConfiguracao(real,ensaio=real,ensaios={}){
 const ensaioDoModulo=`CASE s.modulo_codigo ${CONFIGURAVEIS.map(f=>`WHEN '${f.modulo}' THEN ${(ensaios[f.modulo]??ensaio)?1:0}`).join(' ')} END`;
 return `SELECT json_object('agora',${INSTANTE},'ano',$ano,'editar',${real?nivelMenuSql('formularios')+'>=2':'1'},'ensaio',${ensaio?1:0},
 'formularios',json((SELECT json_group_array(json(formulario)) FROM (SELECT json_object('id',${idDoModulo},'ensaio',${ensaioDoModulo},'codigo',s.codigo,'nome',s.nome,'regime',s.regime,'ativo',s.ativo,'versao',s.versao,'estado',${estadoCalendarioColacao('s',INSTANTE)},
 'proxima_abertura',(SELECT min(jn.abre_em) FROM ins_janelas jn WHERE jn.servico_codigo=s.codigo AND ${filtroCalendarioColacao()} AND jn.abre_em>${INSTANTE}),'encerra_em',(SELECT jn.fecha_em FROM ins_janelas jn WHERE jn.servico_codigo=s.codigo AND ${filtroCalendarioColacao()} AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=fecha_em ORDER BY abre_em DESC LIMIT 1),
 'janelas',json((SELECT json_group_array(json_object('id',j.id,'periodo',j.periodo_letivo_id,'abre_em',j.abre_em,'fecha_em',j.fecha_em,'versao',j.versao,'pode_remover',j.abre_em>${INSTANTE} AND NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE janela_id=j.id)))
 FROM (SELECT * FROM ins_janelas WHERE servico_codigo=s.codigo AND substr(periodo_letivo_id,1,4)=CAST(CAST($ano AS INTEGER) AS TEXT) ORDER BY periodo_letivo_id) AS j)),
 'outras_janelas',json((SELECT json_group_array(json_object('id',j.id,'abre_em',j.abre_em,'fecha_em',j.fecha_em)) FROM ins_janelas AS j WHERE j.servico_codigo=s.codigo AND substr(j.periodo_letivo_id,1,4)<>CAST(CAST($ano AS INTEGER) AS TEXT))),
 'historico',json((SELECT json_group_array(json(evento)) FROM (SELECT json_object('ocorrido_em',e.ocorrido_em,'responsavel',p.nome,
 'regime',json_extract(e.detalhe_json,'$.regime'),'ativo',json_extract(e.detalhe_json,'$.ativo'),'ano',json_extract(e.detalhe_json,'$.ano')) AS evento
 FROM aud_eventos AS e LEFT JOIN pes_pessoas AS p ON p.id=e.ator_pessoa_id WHERE e.operacao_codigo='INS.SERVICO.SALVAR' AND e.entidade_tabela='ins_servicos' AND e.entidade_id=s.codigo AND e.resultado='SUCESSO' ORDER BY e.seq DESC LIMIT 10)))) AS formulario
 FROM ins_servicos AS s WHERE s.modulo_codigo IN ${MODULOS_CONFIGURAVEIS_SQL} ORDER BY s.modulo_codigo DESC,s.codigo)))) AS dados WHERE ${MARCA}`;
}
// Projeção pública explícita: nenhuma identidade, e-mail, contagem ou URL operacional.
export async function catalogoPublico(db,agora,{ensaio=true,ensaios={}}={}){
 const linhas=(await db.prepare(`SELECT s.codigo AS codigo,s.modulo_codigo AS modulo,s.regime,s.ativo,${POSICAO_DOS_CHAMADOS} AS chamados,${estadoCalendarioColacao('s','?1')} AS estado,
 (SELECT min(jn.abre_em) FROM ins_janelas jn WHERE jn.servico_codigo=s.codigo AND ${filtroCalendarioColacao()} AND jn.abre_em>?1) AS proxima_abertura,
 (SELECT jn.fecha_em FROM ins_janelas jn WHERE jn.servico_codigo=s.codigo AND ${filtroCalendarioColacao()} AND jn.abre_em>?1 ORDER BY jn.abre_em LIMIT 1) AS proximo_encerramento,
 (SELECT jn.fecha_em FROM ins_janelas jn WHERE jn.servico_codigo=s.codigo AND ${filtroCalendarioColacao()} AND jn.abre_em<=?1 AND ?1<=fecha_em ORDER BY abre_em DESC LIMIT 1) AS encerra_em
 FROM ins_servicos AS s WHERE s.modulo_codigo IN ${MODULOS_CONFIGURAVEIS_SQL} ORDER BY s.codigo`).bind(agora).all()).results??[];
 // “Outros assuntos” só aparece para quem ainda não entrou quando recebe pedidos.
 return{leitura:'OK',agora,outros_assuntos:linhas[0]?.chamados==='ABERTA',formularios:FORMULARIOS.map(f=>{
  if(!f.configuravel)return{id:f.id,nome:f.nome,estado:'EM_PREPARACAO',visivel:true};
  const r=linhas.find(x=>f.servico?x.codigo===f.servico:x.modulo===f.modulo),e=ensaios[f.modulo]??ensaio;
  return{id:f.id,nome:f.nome,estado:r?(r.estado==='ABERTO'&&e?'ENSAIO_RESTRITO':r.estado):'SEM_CONFIGURACAO',visivel:r?.ativo!==0,regime:r?.regime??null,proxima_abertura:r?.regime==='SAZONAL'?r.proxima_abertura:null,proximo_encerramento:r?.regime==='SAZONAL'?r.proximo_encerramento:null,encerra_em:r?.regime==='SAZONAL'?r.encerra_em:null,ensaio:e};
 })};
}
