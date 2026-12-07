import {INSTANTE} from './unidade.mjs';
// Motor único: usado pela gravação de pedidos e pelas duas projeções do calendário.
// servicoAberto/janelaVigente continuam pelo módulo quando ele tem um serviço só.
// O estado de cada linha e a matrícula dos intercambistas usam o código do serviço,
// para inclusão e exclusão não herdarem a janela uma da outra.
const janelaAberta=(codigoSql,t,filtroJanela)=>`EXISTS(SELECT 1 FROM ins_janelas AS jn WHERE jn.servico_codigo=${codigoSql} AND (${filtroJanela}) AND jn.abre_em<=${t} AND ${t}<=jn.fecha_em)`;
export const servicoAberto = (modulo,t=INSTANTE,filtroJanela='1') => `EXISTS(SELECT 1 FROM ins_servicos AS sv WHERE sv.modulo_codigo=${modulo} AND sv.ativo=1
 AND (sv.regime='CONTINUO' OR ${janelaAberta('sv.codigo',t,filtroJanela)}))`;
export const servicoAbertoPorCodigo = (codigo,t=INSTANTE,filtroJanela='1') => `EXISTS(SELECT 1 FROM ins_servicos AS sv WHERE sv.codigo=${codigo} AND sv.ativo=1
 AND (sv.regime='CONTINUO' OR ${janelaAberta('sv.codigo',t,filtroJanela)}))`;
export const janelaVigente = (modulo,t=INSTANTE,filtroJanela='1') => `(SELECT jn.id FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo
 WHERE sv.modulo_codigo=${modulo} AND sv.ativo=1 AND sv.regime='SAZONAL' AND (${filtroJanela}) AND jn.abre_em<=${t} AND ${t}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
export const janelaVigentePorCodigo = (codigo,t=INSTANTE,filtroJanela='1') => `(SELECT jn.id FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo
 WHERE sv.codigo=${codigo} AND sv.ativo=1 AND sv.regime='SAZONAL' AND (${filtroJanela}) AND jn.abre_em<=${t} AND ${t}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
export const estadoServico=(s,t,filtroJanela='1')=>`CASE WHEN ${s}.ativo=0 THEN 'DESATIVADO' WHEN ${s}.ativo=1 AND (${s}.regime='CONTINUO' OR ${janelaAberta(s+'.codigo',t,filtroJanela)}) THEN 'ABERTO'
 WHEN EXISTS(SELECT 1 FROM ins_janelas jn WHERE jn.servico_codigo=${s}.codigo AND (${filtroJanela}) AND jn.abre_em>${t}) THEN 'PROGRAMADO'
 WHEN EXISTS(SELECT 1 FROM ins_janelas jn WHERE jn.servico_codigo=${s}.codigo AND (${filtroJanela})) THEN 'ENCERRADO' ELSE 'SEM_PERIODO' END`;
