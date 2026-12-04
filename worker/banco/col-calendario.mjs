import {INSTANTE} from './unidade.mjs';
import {servicoAberto,janelaVigente,estadoServico} from './janelas-servicos.mjs';

export const REFERENCIA_COLACAO='(SELECT periodo_letivo_id FROM col_configuracao WHERE id=1)';
const janelaDaReferencia=`jn.periodo_letivo_id=${REFERENCIA_COLACAO}`;
export const recebimentoColacaoAberto=()=>`(${REFERENCIA_COLACAO} IS NOT NULL AND ${servicoAberto("'col'",INSTANTE,janelaDaReferencia)})`;
export const janelaDaColacao=()=>janelaVigente("'col'",INSTANTE,janelaDaReferencia);
// Projeções do catálogo podem ler a referência de COL. O motor genérico
// continua independente desse domínio e conserva o comportamento dos demais.
export const filtroCalendarioColacao=(s='s')=>`(${s}.modulo_codigo<>'col' OR ${janelaDaReferencia})`;
export const estadoCalendarioColacao=(s,t)=>`CASE WHEN ${s}.ativo=1 AND ${s}.modulo_codigo='col' AND ${REFERENCIA_COLACAO} IS NULL THEN 'SEM_PERIODO' ELSE ${estadoServico(s,t,filtroCalendarioColacao(s))} END`;
