// Ciclos, pausas, previsões e cobranças (Chamados, etapa 2; PRZ, seção 5).
// Cada abertura ou reabertura é um ciclo com prazo próprio, que nunca se
// apaga. Serve a qualquer origem: nesta etapa, só chamados; na 4, também os
// formulários. As funções devolvem as instruções do batch, na ordem.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {diaDe,somarDiasUteis,diasUteisEntre,voltarComSaldo,parametroDoSetor,prazoDoServico,setorDoServico,PREVISAO} from '../../ate-prazos.mjs';

const HOJE=diaDe(INSTANTE);
// o: 'CHA' em SQL; id: o pedido em SQL.
export const cicloAberto=(o,id)=>`ate_ciclos AS k WHERE k.origem=${o} AND k.origem_id=${id} AND k.encerrado_em IS NULL`;
const pausaAberta=(o,id)=>`ate_pausas AS p WHERE p.origem=${o} AND p.origem_id=${id} AND p.fim_em IS NULL`;
const seguinte=(tabela,k)=>`(SELECT coalesce(max(nx.numero),0)+1 FROM ${tabela} AS nx WHERE nx.origem=${k}.origem AND nx.origem_id=${k}.origem_id AND nx.ciclo=${k}.numero)`;

// Abertura ou reabertura: o prazo é o que o setor tem agora (PRZ-R05, R15).
export const abrirCiclo=(o,id,servico)=>[`INSERT INTO ate_ciclos(origem,origem_id,numero,servico_codigo,inicio_em,prazo_dias,prazo_original,prazo_em) SELECT x.origem,x.id,x.numero,x.servico,${INSTANTE},x.dias,x.data,x.data FROM (SELECT y.*,${somarDiasUteis(HOJE,'y.dias')} AS data FROM (SELECT ${o} AS origem,${id} AS id,coalesce((SELECT max(nc.numero) FROM ate_ciclos AS nc WHERE nc.origem=${o} AND nc.origem_id=${id}),0)+1 AS numero,${servico} AS servico,${prazoDoServico(servico,INSTANTE)} AS dias) AS y) AS x WHERE ${MARCA}`];

// A equipe perguntou: o relógio para, com o saldo do prazo e o da previsão.
const saldo=data=>`CASE WHEN ${data} IS NULL OR ${HOJE}>${data} THEN NULL ELSE ${diasUteisEntre(HOJE,data)} END`;
export const pausar=(o,id)=>[`INSERT INTO ate_pausas(origem,origem_id,ciclo,numero,inicio_em,saldo_dias,saldo_previsao) SELECT x.origem,x.origem_id,x.numero,x.proxima,${INSTANTE},${saldo('x.prazo')},${saldo('x.previsao')} FROM (SELECT k.origem AS origem,k.origem_id AS origem_id,k.numero AS numero,${seguinte('ate_pausas','k')} AS proxima,k.prazo_em AS prazo,${PREVISAO('k')} AS previsao FROM ${cicloAberto(o,id)}) AS x WHERE NOT EXISTS(SELECT 1 FROM ${pausaAberta(o,id)}) AND ${MARCA}`];
// Voltou a contar (PRZ-R07): prazo e previsão andam juntos. O que já tinha
// vencido fica como estava; previsão dada durante a pausa é uma data nova, e
// não se mexe nela.
export const retomar=(o,id)=>{
 const comPrazo=`(SELECT k.numero AS numero,k.prazo_em AS antes,${voltarComSaldo(HOJE,'p.saldo_dias')} AS depois FROM ate_pausas AS p JOIN ate_ciclos AS k ON k.origem=p.origem AND k.origem_id=p.origem_id AND k.numero=p.ciclo WHERE p.origem=${o} AND p.origem_id=${id} AND p.fim_em IS NULL AND k.encerrado_em IS NULL AND p.saldo_dias IS NOT NULL)`;
 return [
  `INSERT INTO ate_prazos_historico(origem,origem_id,ciclo,prazo_anterior,prazo_novo,motivo,registrado_em,execucao_id) SELECT ${o},${id},x.numero,x.antes,x.depois,'RETOMADA',${INSTANTE},$exec FROM ${comPrazo} AS x WHERE x.depois<>x.antes AND ${MARCA}`,
  `UPDATE ate_ciclos SET prazo_em=(SELECT x.depois FROM ${comPrazo} AS x) WHERE origem=${o} AND origem_id=${id} AND encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ${comPrazo} AS x WHERE x.depois<>x.antes) AND ${MARCA}`,
  `INSERT INTO ate_previsoes(origem,origem_id,ciclo,numero,data,motivo,registrada_em,execucao_id) SELECT x.origem,x.origem_id,x.numero,x.proxima,x.data,'RETOMADA',${INSTANTE},$exec FROM (SELECT k.origem AS origem,k.origem_id AS origem_id,k.numero AS numero,${seguinte('ate_previsoes','k')} AS proxima,${PREVISAO('k')} AS antes,${voltarComSaldo(HOJE,'p.saldo_previsao')} AS data FROM ate_pausas AS p JOIN ate_ciclos AS k ON k.origem=p.origem AND k.origem_id=p.origem_id AND k.numero=p.ciclo WHERE p.origem=${o} AND p.origem_id=${id} AND p.fim_em IS NULL AND k.encerrado_em IS NULL AND p.saldo_previsao IS NOT NULL AND ${PREVISAO('k','registrada_em')}<=p.inicio_em) AS x WHERE x.data<>x.antes AND ${MARCA}`,
  ...fecharPausa(o,id),
 ];
};
const fecharPausa=(o,id)=>[`UPDATE ate_pausas SET fim_em=${INSTANTE} WHERE origem=${o} AND origem_id=${id} AND fim_em IS NULL AND ${MARCA}`];

// Conclusão ou cancelamento. O prazo de reabertura é o do setor neste momento
// (configuração, 12.2: vale para quem é concluído depois da mudança).
export const encerrarCiclo=(o,id,servico,desfecho)=>[...fecharPausa(o,id),
 `UPDATE ate_ciclos SET encerrado_em=${INSTANTE},desfecho_codigo=${desfecho},reabrir_ate=date(${HOJE},'+'||${parametroDoSetor('REABERTURA',setorDoServico(servico),INSTANTE)}||' days') WHERE origem=${o} AND origem_id=${id} AND encerrado_em IS NULL AND ${MARCA}`];
export const primeiraResposta=(o,id)=>[`UPDATE ate_ciclos SET primeira_resposta_em=${INSTANTE} WHERE origem=${o} AND origem_id=${id} AND encerrado_em IS NULL AND primeira_resposta_em IS NULL AND ${MARCA}`];
// Nova previsão (PRZ-R14): acrescenta, nunca apaga a data prometida.
export const informarPrevisao=(o,id,data,frase)=>[`INSERT INTO ate_previsoes(origem,origem_id,ciclo,numero,data,frase,motivo,autor_pessoa_id,registrada_em,execucao_id) SELECT k.origem,k.origem_id,k.numero,${seguinte('ate_previsoes','k')},${data},${frase},'INFORMADA',${ATOR},${INSTANTE},$exec FROM ${cicloAberto(o,id)} AND ${MARCA}`];
export const cobrar=(o,id,servico)=>[`INSERT INTO ate_cobrancas(origem,origem_id,ciclo,numero,proxima_em,registrada_em,execucao_id) SELECT k.origem,k.origem_id,k.numero,${seguinte('ate_cobrancas','k')},${somarDiasUteis(HOJE,parametroDoSetor('COBRANCA',setorDoServico(servico),INSTANTE))},${INSTANTE},$exec FROM ${cicloAberto(o,id)} AND ${MARCA}`];

// ---- Calendário (PRZ-R04) ----
// Dias entraram ou saíram do calendário: recalcula só os ciclos abertos, com o
// relógio andando, em que um deles cai entre o começo da contagem e o prazo. Quem
// já estava vencido na última pausa continua com a data que tinha. A previsão
// informada pela equipe não muda.
const ULTIMA=campo=>`(SELECT ${campo} FROM ate_pausas AS ul WHERE ul.origem=k.origem AND ul.origem_id=k.origem_id AND ul.ciclo=k.numero ORDER BY ul.numero DESC LIMIT 1)`;
const AFETADOS=dias=>`(SELECT y.*,CASE WHEN y.pausas=0 THEN ${somarDiasUteis('y.base','y.saldo')} ELSE ${voltarComSaldo('y.base','y.saldo')} END AS depois FROM (SELECT k.origem AS origem,k.origem_id AS origem_id,k.numero AS numero,k.prazo_em AS antes,(SELECT count(*) FROM ate_pausas AS qp WHERE qp.origem=k.origem AND qp.origem_id=k.origem_id AND qp.ciclo=k.numero) AS pausas,coalesce(${diaDe(ULTIMA('ul.fim_em'))},${diaDe('k.inicio_em')}) AS base,CASE WHEN ${ULTIMA('ul.numero')} IS NULL THEN k.prazo_dias ELSE ${ULTIMA('ul.saldo_dias')} END AS saldo FROM ate_ciclos AS k WHERE k.encerrado_em IS NULL AND k.prazo_em IS NOT NULL AND NOT EXISTS(SELECT 1 FROM ate_pausas AS pq WHERE pq.origem=k.origem AND pq.origem_id=k.origem_id AND pq.fim_em IS NULL)) AS y WHERE y.saldo IS NOT NULL AND EXISTS(SELECT 1 FROM ${dias} AS di WHERE di.dia>y.base AND di.dia<=y.antes))`;
// dias: relação em SQL com a coluna dia.
export const recalcularPrazos=dias=>[
 `INSERT INTO ate_prazos_historico(origem,origem_id,ciclo,prazo_anterior,prazo_novo,motivo,registrado_em,execucao_id) SELECT x.origem,x.origem_id,x.numero,x.antes,x.depois,'DIA_SEM_EXPEDIENTE',${INSTANTE},$exec FROM ${AFETADOS(dias)} AS x WHERE x.depois IS NOT NULL AND x.depois<>x.antes AND ${MARCA}`,
 `UPDATE ate_ciclos SET prazo_em=(SELECT h.prazo_novo FROM ate_prazos_historico AS h WHERE h.execucao_id=$exec AND h.origem=ate_ciclos.origem AND h.origem_id=ate_ciclos.origem_id AND h.ciclo=ate_ciclos.numero) WHERE encerrado_em IS NULL AND EXISTS(SELECT 1 FROM ate_prazos_historico AS h WHERE h.execucao_id=$exec AND h.origem=ate_ciclos.origem AND h.origem_id=ate_ciclos.origem_id AND h.ciclo=ate_ciclos.numero) AND ${MARCA}`,
];
