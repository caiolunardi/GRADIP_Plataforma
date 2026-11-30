import {INSTANTE} from './unidade.mjs';
// Motor único: usado pela gravação de pedidos e pelas duas projeções do calendário.
export const servicoAberto = (modulo,t=INSTANTE) => `EXISTS(SELECT 1 FROM ins_servicos AS sv WHERE sv.modulo_codigo=${modulo} AND sv.ativo=1
 AND (sv.regime='CONTINUO' OR EXISTS(SELECT 1 FROM ins_janelas AS jn WHERE jn.servico_codigo=sv.codigo AND jn.abre_em<=${t} AND ${t}<=jn.fecha_em)))`;
export const janelaVigente = (modulo,t=INSTANTE) => `(SELECT jn.id FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo
 WHERE sv.modulo_codigo=${modulo} AND sv.ativo=1 AND sv.regime='SAZONAL' AND jn.abre_em<=${t} AND ${t}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
export const estadoServico=(s,t)=>`CASE WHEN ${s}.ativo=0 THEN 'DESATIVADO' WHEN ${servicoAberto(s+'.modulo_codigo',t)} THEN 'ABERTO'
 WHEN EXISTS(SELECT 1 FROM ins_janelas WHERE servico_codigo=${s}.codigo AND abre_em>${t}) THEN 'PROGRAMADO'
 WHEN EXISTS(SELECT 1 FROM ins_janelas WHERE servico_codigo=${s}.codigo) THEN 'ENCERRADO' ELSE 'SEM_PERIODO' END`;
