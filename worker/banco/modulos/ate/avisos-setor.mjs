// O que cada setor escolheu sobre avisos (Chamados, etapa 2; seções 7.2 e
// 12.2): o que quem pediu fica sabendo de uma transferência e o resumo diário
// da chefia. Uma linha por mudança; vale a última. Sem linha, os valores de
// partida: "Vê no pedido" e resumo desligado.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {papelNoSetor,setorAtivo} from '../../ate-regras.mjs';
import {CHAMADOS_LIGADOS,chamados1bLigada} from './alcance.mjs';
import {exige,invalido,primeiro,parse} from './pecas.mjs';
import {ehUuid} from '../../uuid.mjs';

export const PADRAO={transferencia:'VE_NO_PEDIDO',resumo:0};
export const operacoes=[];
const emVigorEm=(u,t,campo)=>`(SELECT vs.${campo} FROM ate_avisos_setor AS vs WHERE vs.unidade_id=${u} AND vs.definido_em<=${t} ORDER BY vs.versao DESC LIMIT 1)`;
// Vale o que o setor tinha escolhido no momento da transferência.
export const MODO_DA_TRANSFERENCIA=(u,t=INSTANTE)=>`coalesce(${emVigorEm(u,t,'transferencia_codigo')},'${PADRAO.transferencia}')`;
export const TRANSFERENCIA_VISIVEL=(u,t=INSTANTE)=>`${MODO_DA_TRANSFERENCIA(u,t)}<>'NAO_INFORMA'`;
export const RESUMO_LIGADO=(u,t=INSTANTE)=>`coalesce(${emVigorEm(u,t,'resumo_diario')},${PADRAO.resumo})=1`;
export const avisosDoSetor=u=>`json_object('versao',coalesce((SELECT max(vs.versao) FROM ate_avisos_setor AS vs WHERE vs.unidade_id=${u}),0),'transferencia',${MODO_DA_TRANSFERENCIA(u)},'resumo_diario',CASE WHEN ${RESUMO_LIGADO(u)} THEN 1 ELSE 0 END,'modos',json((SELECT json_group_array(json(x.o)) FROM (SELECT json_object('codigo',am.codigo,'nome',am.nome) AS o FROM ate_avisos_modos AS am ORDER BY am.ordem) AS x)))`;

const VERSAO_ATUAL='coalesce((SELECT max(vs.versao) FROM ate_avisos_setor AS vs WHERE vs.unidade_id=$setor),0)';
operacoes.push({codigo:'ATE.AVISO.GRAVAR',natureza:'ALTERACAO',exige:'PERFIL',autoridade:'CHEFIA',ligada:chamados1bLigada,entidade:'ate_avisos_setor',uuids:['unidade_id'],entidadeId:d=>d.unidade_id,
 validar:d=>{const sobra=Object.keys(d).find(k=>!['unidade_id','versao','transferencia','resumo_diario'].includes(k));return sobra?invalido(sobra):primeiro(exige(ehUuid(d.unidade_id),'unidade_id'),exige(Number.isInteger(d.versao)&&d.versao>=0,'versao'),exige(typeof d.transferencia==='string'&&/^[A-Z_]{3,30}$/.test(d.transferencia),'transferencia'),exige(typeof d.resumo_diario==='boolean','resumo_diario'));},
 montar:({dados:d})=>({params:{setor:d.unidade_id,versao:d.versao,modo:d.transferencia,resumo:d.resumo_diario?1:0},detalheSucesso:`json_object('papel',${papelNoSetor(INSTANTE)},'transferencia',$modo,'resumo',$resumo)`,
  precondicao:[['setor','SETOR_INEXISTENTE',setorAtivo('$setor')],['chamados_ligados','CHAMADOS_DESLIGADOS',CHAMADOS_LIGADOS],['modo','CAMPO_INVALIDO','EXISTS(SELECT 1 FROM ate_avisos_modos WHERE codigo=$modo)'],['versao','VERSAO_SUPERADA',`${VERSAO_ATUAL}=$versao`],['muda','SEM_MUDANCA',`(${MODO_DA_TRANSFERENCIA('$setor')}<>$modo OR (CASE WHEN ${RESUMO_LIGADO('$setor')} THEN 1 ELSE 0 END)<>$resumo)`]],
  escritas:[`INSERT INTO ate_avisos_setor(unidade_id,versao,transferencia_codigo,resumo_diario,definido_por_pessoa_id,papel,definido_em,execucao_id) SELECT $setor,$versao+1,$modo,$resumo,${ATOR},${papelNoSetor(INSTANTE)},${INSTANTE},$exec WHERE ${MARCA}`],
  leituras:[`SELECT json_object('unidade_id',$setor,'versao',$versao+1) AS dados WHERE ${MARCA}`]}),
 resultado:(db,id,l,{repetida,p}={})=>repetida?{unidade_id:p.setor,versao:p.versao+1}:parse(db,id,l)});
