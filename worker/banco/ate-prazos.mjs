// Prazo em dias úteis, contado no banco (Chamados, etapa 2; PRZ-R01 a R09).
// Só SQL: quem grava é modulos/ate/ciclos.mjs. O dia é o do calendário de
// Brasília; sábado, domingo e dia sem expediente cadastrado não contam, e a
// contagem começa no dia seguinte.
import {emVigor} from './ate-regras.mjs';

export const diaDe=t=>`date(${t},'-3 hours')`;
export const ehDiaUtil=d=>`(strftime('%w',${d}) NOT IN ('0','6') AND NOT EXISTS(SELECT 1 FROM ins_dias_sem_expediente AS ne WHERE ne.dia=${d} AND ne.retirado_em IS NULL))`;
// O n-ésimo dia útil depois de um dia. Zero é o próprio dia; n nulo, nulo.
export const somarDiasUteis=(dia,n)=>`(WITH RECURSIVE du(dia,n) AS (SELECT ${dia},0 UNION ALL SELECT date(du.dia,'+1 day'),du.n+${ehDiaUtil("date(du.dia,'+1 day')")} FROM du WHERE du.n<${n}) SELECT max(du.dia) FROM du WHERE du.n=${n})`;
// Quantos dias úteis há depois de um dia, até outro, inclusive.
export const diasUteisEntre=(de,ate)=>`(WITH RECURSIVE dd(dia) AS (SELECT date(${de},'+1 day') UNION ALL SELECT date(dd.dia,'+1 day') FROM dd WHERE dd.dia<${ate}) SELECT count(*) FROM dd WHERE dd.dia<=${ate} AND ${ehDiaUtil('dd.dia')})`;
// Volta da pausa com o saldo guardado: conta do dia seguinte. Sem saldo a
// contar, vence no dia da volta, ou no próximo dia útil se não houver
// expediente (PRZ-R07).
export const voltarComSaldo=(dia,saldo)=>`CASE WHEN ${saldo}=0 AND ${ehDiaUtil(dia)} THEN ${dia} ELSE ${somarDiasUteis(dia,`max(${saldo},1)`)} END`;

// ---- Configuração em vigor ----
export const parametroDoSetor=(codigo,setor,t)=>`coalesce((SELECT pp.valor FROM ate_parametros AS pp WHERE pp.unidade_id=${setor} AND pp.parametro_codigo='${codigo}' AND ${emVigor('pp',t)}),(SELECT pt.padrao FROM ate_parametros_tipos AS pt WHERE pt.codigo='${codigo}'))`;
// Dias úteis prometidos a um pedido novo do serviço. NULL: segue o calendário
// da cerimônia, sem data (só colação e diplomas).
export const prazoDoServico=(servico,t)=>`(SELECT CASE coalesce(zp.modo,CASE zs.segue_calendario WHEN 1 THEN 'CALENDARIO' ELSE 'SETOR' END) WHEN 'PROPRIO' THEN zp.dias_uteis WHEN 'SETOR' THEN ${parametroDoSetor('PRAZO_SETOR','zv.unidade_id',t)} END FROM ate_servicos AS zs LEFT JOIN ate_vw_servico_setor AS zv ON zv.servico_codigo=zs.codigo LEFT JOIN ate_prazos AS zp ON zp.unidade_id=zv.unidade_id AND zp.servico_codigo=zs.codigo AND ${emVigor('zp',t)} WHERE zs.codigo=${servico})`;
export const setorDoServico=servico=>`(SELECT zv.unidade_id FROM ate_vw_servico_setor AS zv WHERE zv.servico_codigo=${servico})`;

// ---- Leitura de um ciclo (k, linha de ate_ciclos) ----
export const PREVISAO=(k,campo='data')=>`(SELECT pv.${campo} FROM ate_previsoes AS pv WHERE pv.origem=${k}.origem AND pv.origem_id=${k}.origem_id AND pv.ciclo=${k}.numero ORDER BY pv.numero DESC LIMIT 1)`;
export const PARADO=k=>`EXISTS(SELECT 1 FROM ate_pausas AS pa WHERE pa.origem=${k}.origem AND pa.origem_id=${k}.origem_id AND pa.fim_em IS NULL)`;
// Atraso interno: sempre pela data prometida, mesmo com nova previsão (PRZ-R14).
export const ATRASADO=(k,t)=>`(${k}.encerrado_em IS NULL AND ${k}.prazo_em IS NOT NULL AND ${diaDe(t)}>${k}.prazo_em AND NOT ${PARADO(k)})`;
// Para quem pediu, vale a última data informada.
export const VENCE=k=>`coalesce(${PREVISAO(k)},${k}.prazo_em)`;
export const PROXIMA_COBRANCA=k=>`(SELECT max(cb.proxima_em) FROM ate_cobrancas AS cb WHERE cb.origem=${k}.origem AND cb.origem_id=${k}.origem_id AND cb.ciclo=${k}.numero)`;
// Cobrar só depois do vencimento, com o relógio andando, e respeitado o
// intervalo desde a última (PRZ-R13).
export const PODE_COBRAR=(k,t)=>`(${k}.encerrado_em IS NULL AND ${k}.prazo_em IS NOT NULL AND NOT ${PARADO(k)} AND ${diaDe(t)}>${VENCE(k)} AND coalesce(${PROXIMA_COBRANCA(k)}<=${diaDe(t)},1))`;
