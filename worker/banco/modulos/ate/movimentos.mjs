// Movimentações de pedidos (Chamados, etapa 1B; ATE-R02 a ATE-R06, D-62).
// Todo pedido muda de mãos ou de setor por aqui: primeiro a linha em
// ate_movimentos, lida do estado anterior, e depois ate_itens a partir dela,
// no mesmo batch. O número do evento (aud_eventos.seq) vai na linha e dá a
// ordem entre mover e concluir, mesmo com horários iguais (ressalva 06).
// Nada daqui muda situação, prazo, datas ou versão do pedido (ATE-R05).
import {INSTANTE,MARCA,ATOR,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {VIRADA_EM_VIGOR,daDecisao,podeAtender,cargoNoServico} from './alcance.mjs';

// Os pedidos de uma gravação chegam num parâmetro só, em JSON, mesmo quando é
// um: [{origem,id,servico,versao}] (DIS-R06, limite de parâmetros do D1).
export const PEDIDOS="(SELECT json_extract(j.value,'$.origem') AS origem,json_extract(j.value,'$.id') AS origem_id,json_extract(j.value,'$.servico') AS servico_codigo,json_extract(j.value,'$.versao') AS versao FROM json_each($itens) AS j)";
const ITEM_DE=x=>`LEFT JOIN ate_itens AS i ON i.origem=${x}.origem AND i.origem_id=${x}.origem_id AND i.servico_codigo=${x}.servico_codigo`;
// Condições sobre todos os pedidos da gravação: basta um falhar para nada mudar.
export const todosOsPedidos=(condicao,{fila=false}={})=>`NOT EXISTS(SELECT 1 FROM ${PEDIDOS} AS x ${ITEM_DE('x')} JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo${fila?' LEFT JOIN ate_vw_fila AS f ON f.origem=x.origem AND f.origem_id=x.origem_id AND f.servico_codigo=x.servico_codigo':''} WHERE NOT (${condicao}))`;
export const FILAS_LIGADAS=['filas_ligadas','FILAS_DESLIGADAS',VIRADA_EM_VIGOR];
export const VERSOES_LIDAS=['versao','VERSAO_SUPERADA',todosOsPedidos('coalesce(i.versao,0)=x.versao')];
// Quem recebe pode atender no setor do serviço (ATE-R03).
export const recebeSql=(p,t=INSTANTE)=>podeAtender(p,'v.unidade_id','sv.menu_id',cargoNoServico(p,'v.unidade_id','sv.menu_id',t));

// O que aconteceu, pelo estado anterior e pela autoridade que permitiu.
const AUTORIDADE=daDecisao('autoridade','x.servico_codigo');
export const tipoPeloAto=para=>`CASE WHEN i.versao IS NULL AND ${para} IS NOT NULL THEN 'ANTERIOR_ATRIBUIDO' WHEN ${para} IS NULL THEN 'DEVOLUCAO' WHEN ${para}=${ATOR} AND ${AUTORIDADE} IN ('CHEFIA','MESTRE') THEN 'FICOU_COM_CHEFIA' WHEN i.responsavel_pessoa_id IS NULL THEN 'ATRIBUICAO' WHEN ${AUTORIDADE} IN ('RESPONSAVEL','EQUIPE') THEN 'TRANSFERENCIA' ELSE 'REDISTRIBUICAO' END`;
// de: relação com origem, origem_id e servico_codigo. O cargo e a autoridade
// saem da decisão da execução, a mesma do evento.
export const registrarMovimento=({de=PEDIDOS,tipo,para,setor='v.unidade_id',recado='NULL',lote='NULL',consulta='NULL',desfaz='NULL',autor=ATOR,cargo=daDecisao('cargo','x.servico_codigo'),autoridade=AUTORIDADE,condicao=''})=>`INSERT INTO ate_movimentos(origem,origem_id,servico_codigo,versao,tipo_codigo,de_pessoa_id,para_pessoa_id,unidade_origem_id,unidade_destino_id,autor_pessoa_id,cargo,autoridade,recado,lote_id,consulta_id,desfaz_id,ocorrido_em,execucao_id,evento_seq) SELECT x.origem,x.origem_id,x.servico_codigo,coalesce(i.versao,0)+1,${tipo},i.responsavel_pessoa_id,${para},i.unidade_id,${setor},${autor},${cargo},${autoridade},${recado},${lote},${consulta},${desfaz},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${de} AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo ${ITEM_DE('x')} WHERE ${MARCA}${condicao?` AND ${condicao}`:''}`;
// Aplica em ate_itens o que esta execução registrou. "Está com a pessoa desde"
// só recomeça quando muda o responsável ou o setor.
export const APLICAR_MOVIMENTOS=[
 `INSERT INTO ate_itens(origem,origem_id,servico_codigo,unidade_id,responsavel_pessoa_id,desde_em,versao) SELECT m.origem,m.origem_id,m.servico_codigo,m.unidade_destino_id,m.para_pessoa_id,m.ocorrido_em,m.versao FROM ate_movimentos AS m WHERE m.execucao_id=$exec AND ${MARCA} ORDER BY m.id
  ON CONFLICT(origem,origem_id,servico_codigo) DO UPDATE SET desde_em=CASE WHEN ate_itens.responsavel_pessoa_id IS excluded.responsavel_pessoa_id AND ate_itens.unidade_id=excluded.unidade_id THEN ate_itens.desde_em ELSE excluded.desde_em END,unidade_id=excluded.unidade_id,responsavel_pessoa_id=excluded.responsavel_pessoa_id,versao=excluded.versao`,
 alteracao({tabela:'ate_itens',registro:"m.origem||'|'||m.origem_id||'|'||m.servico_codigo",campo:'responsavel_pessoa_id',anterior:'m.de_pessoa_id',novo:'m.para_pessoa_id',de:'ate_movimentos AS m',condicao:'m.execucao_id=$exec AND m.de_pessoa_id IS NOT m.para_pessoa_id'}),
];
export const mover=opcoes=>[registrarMovimento(opcoes),...APLICAR_MOVIMENTOS];
