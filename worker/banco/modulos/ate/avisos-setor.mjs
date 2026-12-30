// O que cada setor escolheu sobre avisos (Chamados, etapa 2; seções 7.2 e
// 12.2): o que quem pediu fica sabendo de uma transferência e o resumo diário
// da chefia. Uma linha por mudança; vale a última. Sem linha, os valores de
// partida: "Vê no pedido" e resumo desligado.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {chamados1bLigada,daDecisao} from './alcance.mjs';

export const PADRAO={transferencia:'VE_NO_PEDIDO',resumo:0};
export const operacoes=[];
const emVigorEm=(u,t,campo)=>`(SELECT vs.${campo} FROM ate_avisos_setor AS vs WHERE vs.unidade_id=${u} AND vs.definido_em<=${t} ORDER BY vs.versao DESC LIMIT 1)`;
// Vale o que o setor tinha escolhido no momento da transferência.
export const MODO_DA_TRANSFERENCIA=(u,t=INSTANTE)=>`coalesce(${emVigorEm(u,t,'transferencia_codigo')},'${PADRAO.transferencia}')`;
export const TRANSFERENCIA_VISIVEL=(u,t=INSTANTE)=>`${MODO_DA_TRANSFERENCIA(u,t)}<>'NAO_INFORMA'`;
export const RESUMO_LIGADO=(u,t=INSTANTE)=>`coalesce(${emVigorEm(u,t,'resumo_diario')},${PADRAO.resumo})=1`;
export const avisosDoSetor=u=>`json_object('versao',coalesce((SELECT max(vs.versao) FROM ate_avisos_setor AS vs WHERE vs.unidade_id=${u}),0),'transferencia',${MODO_DA_TRANSFERENCIA(u)},'resumo_diario',CASE WHEN ${RESUMO_LIGADO(u)} THEN 1 ELSE 0 END,'modos',json((SELECT json_group_array(json(x.o)) FROM (SELECT json_object('codigo',am.codigo,'nome',am.nome) AS o FROM ate_avisos_modos AS am ORDER BY am.ordem) AS x)))`;
