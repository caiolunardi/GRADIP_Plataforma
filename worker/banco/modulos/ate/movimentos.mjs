// Movimentações de pedidos (Chamados, etapa 1B; ATE-R02 a ATE-R06, D-62).
// Todo pedido muda de mãos ou de setor por aqui: primeiro a linha em
// ate_movimentos, lida do estado anterior, e depois ate_itens a partir dela,
// no mesmo batch. O número do evento (aud_eventos.seq) vai na linha e dá a
// ordem entre mover e concluir, mesmo com horários iguais (ressalva 06).
// Nada daqui muda situação, prazo, datas ou versão do pedido (ATE-R05).
import {INSTANTE,MARCA,ATOR,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {cancelarTarefas} from '../int.mjs';
import {responsavelPrevistoSql} from '../../ate-regras.mjs';
import {VIRADA_EM_VIGOR,daDecisao,podeAtender,cargoNoServico} from './alcance.mjs';
import {AVISOS_DE_QUEM_PERDEU} from './avisos.mjs';

// Os pedidos de uma gravação chegam num parâmetro só, em JSON, mesmo quando é
// um: [{origem,id,servico,versao}] (DIS-R06, limite de parâmetros do D1). Nos
// pedidos anteriores vão também a versão do próprio pedido e a consulta.
export const PEDIDOS="(SELECT json_extract(j.value,'$.origem') AS origem,json_extract(j.value,'$.id') AS origem_id,json_extract(j.value,'$.servico') AS servico_codigo,json_extract(j.value,'$.versao') AS versao,json_extract(j.value,'$.versao_pedido') AS versao_pedido,json_extract(j.value,'$.consulta') AS consulta FROM json_each($itens) AS j)";
const ITEM_DE=x=>`LEFT JOIN ate_itens AS i ON i.origem=${x}.origem AND i.origem_id=${x}.origem_id AND i.servico_codigo=${x}.servico_codigo`;
// Condições sobre todos os pedidos da gravação: basta um falhar para nada mudar.
export const todosOsPedidos=condicao=>`NOT EXISTS(SELECT 1 FROM ${PEDIDOS} AS x ${ITEM_DE('x')} JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo WHERE NOT (${condicao}))`;
// O mesmo, olhando o próprio pedido na fila do serviço informado: conta quantos
// passam, e um que não existe ali não passa. A lista vai na frente da junção
// para o banco procurar só os pedidos dela.
export const todosNaFila=condicao=>`(SELECT count(*) FROM (SELECT 1 FROM ${PEDIDOS} AS x CROSS JOIN ate_vw_fila AS f ON f.origem=x.origem AND f.origem_id=x.origem_id AND f.servico_codigo=x.servico_codigo WHERE ${condicao}))=json_array_length($itens)`;
export const FILAS_LIGADAS=['filas_ligadas','FILAS_DESLIGADAS',VIRADA_EM_VIGOR];
export const VERSOES_LIDAS=['versao','VERSAO_SUPERADA',todosOsPedidos('coalesce(i.versao,0)=x.versao')];
// Todos os pedidos existem no serviço informado: sem isso, um número inventado
// pareceria só "concluído".
export const PEDIDOS_EXISTEM=['existe','PEDIDO_NAO_ENCONTRADO',todosNaFila('1')];
// Quem recebe pode atender no setor do serviço (ATE-R03).
export const recebeSql=(p,t=INSTANTE)=>podeAtender(p,'v.unidade_id','sv.menu_id',cargoNoServico(p,'v.unidade_id','sv.menu_id',t),'sv.codigo');

// Conferido por serviço, e não por pedido: num lote de cem, a resposta é a mesma.
export const recebeEmTodos=p=>['pessoa_atende','PESSOA_SEM_ACESSO',`NOT EXISTS(SELECT 1 FROM (SELECT DISTINCT servico_codigo FROM ${PEDIDOS}) AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo WHERE NOT ${recebeSql(p)})`];

// O que aconteceu, pelo estado anterior e pela autoridade que permitiu.
const AUTORIDADE=daDecisao('autoridade','x.servico_codigo');
// Pedido que não entrou pelas filas: estava aberto na virada, ou chegou com as
// filas desligadas (HIS-R01). A primeira movimentação diz de onde ele veio.
export const anteriorSql=(o,id,s)=>`NOT EXISTS(SELECT 1 FROM ate_movimentos AS mp WHERE mp.origem=${o} AND mp.origem_id=${id} AND mp.servico_codigo=${s} AND mp.versao=1 AND mp.tipo_codigo IN ('ENTRADA','CRIACAO','REGISTRO'))`;
const ANTERIOR=anteriorSql('x.origem','x.origem_id','x.servico_codigo');
export const tipoPeloAto=para=>`CASE WHEN i.responsavel_pessoa_id IS NULL AND ${para} IS NOT NULL AND ${ANTERIOR} THEN 'ANTERIOR_ATRIBUIDO' WHEN ${para} IS NULL THEN 'DEVOLUCAO' WHEN ${para}=${ATOR} AND ${AUTORIDADE} IN ('CHEFIA','MESTRE') THEN 'FICOU_COM_CHEFIA' WHEN i.responsavel_pessoa_id IS NULL THEN 'ATRIBUICAO' WHEN ${AUTORIDADE} IN ('RESPONSAVEL','EQUIPE') THEN 'TRANSFERENCIA' ELSE 'REDISTRIBUICAO' END`;
// de: relação com origem, origem_id e servico_codigo. O cargo e a autoridade
// saem da decisão da execução, a mesma do evento.
export const registrarMovimento=({de=PEDIDOS,tipo,para,setor='v.unidade_id',recado='NULL',lote='NULL',consulta='NULL',desfaz='NULL',autor=ATOR,cargo=daDecisao('cargo','x.servico_codigo'),autoridade=AUTORIDADE,condicao=''})=>`INSERT INTO ate_movimentos(origem,origem_id,servico_codigo,versao,tipo_codigo,de_pessoa_id,para_pessoa_id,unidade_origem_id,unidade_destino_id,autor_pessoa_id,cargo,autoridade,recado,lote_id,consulta_id,desfaz_id,ocorrido_em,execucao_id,evento_seq) SELECT x.origem,x.origem_id,x.servico_codigo,coalesce(i.versao,0)+1,${tipo},i.responsavel_pessoa_id,${para},i.unidade_id,${setor},${autor},${cargo},${autoridade},${recado},${lote},${consulta},${desfaz},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${de} AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo ${ITEM_DE('x')} WHERE ${MARCA}${condicao?` AND ${condicao}`:''}`;
// Aplica em ate_itens o que esta execução registrou. "Está com a pessoa desde"
// só recomeça quando muda o responsável ou o setor.
export const APLICAR_MOVIMENTOS=[
 `INSERT INTO ate_itens(origem,origem_id,servico_codigo,unidade_id,responsavel_pessoa_id,desde_em,versao) SELECT m.origem,m.origem_id,m.servico_codigo,m.unidade_destino_id,m.para_pessoa_id,m.ocorrido_em,m.versao FROM ate_movimentos AS m WHERE m.execucao_id=$exec AND ${MARCA} ORDER BY m.id
  ON CONFLICT(origem,origem_id,servico_codigo) DO UPDATE SET desde_em=CASE WHEN ate_itens.responsavel_pessoa_id IS excluded.responsavel_pessoa_id AND ate_itens.unidade_id=excluded.unidade_id THEN ate_itens.desde_em ELSE excluded.desde_em END,unidade_id=excluded.unidade_id,responsavel_pessoa_id=excluded.responsavel_pessoa_id,versao=excluded.versao`,
 alteracao({tabela:'ate_itens',registro:"m.origem||'|'||m.origem_id||'|'||m.servico_codigo",campo:'responsavel_pessoa_id',anterior:'m.de_pessoa_id',novo:'m.para_pessoa_id',de:'ate_movimentos AS m',condicao:'m.execucao_id=$exec AND m.de_pessoa_id IS NOT m.para_pessoa_id'}),
];
// Pedido novo ou cadastro unido a outro: não há aviso anterior a cancelar.
export const moverSemAviso=opcoes=>[registrarMovimento(opcoes),...APLICAR_MOVIMENTOS];
// O aviso à equipe que ainda não saiu para quem perdeu o pedido é cancelado na
// mesma gravação (AVI-R11).
export const mover=opcoes=>[...moverSemAviso(opcoes),...cancelarTarefas(AVISOS_DE_QUEM_PERDEU,'PEDIDO_MUDOU_DE_MAOS')];

// ---- Pedido novo (DIS-R01, R02, R09; D-62) ----
// Cada serviço em que o pedido aparece ganha a linha de entrada, com o setor
// daquele instante, mesmo quando a chefia distribui. Vale em qualquer Worker,
// inclusive o do aluno, porque depende só da virada gravada no banco. Serviço
// sem setor não impede o envio: o pedido fica sem registro, em "Sem
// responsável". A autoria é do sistema: quem enviou não escolheu ninguém.
const NOVOS={
 SOL:"(SELECT f.origem AS origem,f.origem_id AS origem_id,f.servico_codigo AS servico_codigo FROM ate_vw_fila AS f WHERE f.origem='SOL' AND f.origem_id=$entidade)",
 CHA:"(SELECT 'CHA' AS origem,c.id AS origem_id,c.assunto_codigo AS servico_codigo FROM cha_chamados AS c WHERE c.id=$entidade)",
 DIP:`(SELECT 'DIP' AS origem,p.id AS origem_id,'DIP' AS servico_codigo FROM dip_processos AS p WHERE (p.id=$entidade OR p.solicitacao_id=$entidade) AND p.criado_em=${INSTANTE})`,
};
const PREVISTO=responsavelPrevistoSql({servico:'x.servico_codigo',menu:'sv.menu_id',setor:'v.unidade_id',t:INSTANTE});
const SO_NOVO=`i.versao IS NULL AND v.unidade_id IS NOT NULL AND ${VIRADA_EM_VIGOR}`;
export function entradaNasFilas(origem){
 const de=NOVOS[origem];if(!de)throw new Error('origem fora da lista: '+origem);
 return moverSemAviso({de,tipo:"'ENTRADA'",para:PREVISTO,autor:'NULL',cargo:'NULL',autoridade:"'SISTEMA'",condicao:SO_NOVO});
}
// Processo de diploma criado à mão fica com quem o cadastrou (DPL-R02, N-04).
// Quem não pode atender no setor, como o mestre de outro setor, só cadastra: o
// processo segue o destino. O chamado que a equipe registra segue a mesma
// regra (DIS-R07).
export const criacaoNaFila=(origem='DIP',tipo='CRIACAO')=>moverSemAviso({de:NOVOS[origem],tipo:`CASE WHEN ${recebeSql(ATOR)} THEN '${tipo}' ELSE 'ENTRADA' END`,para:`CASE WHEN ${recebeSql(ATOR)} THEN ${ATOR} ELSE ${PREVISTO} END`,
 autor:`CASE WHEN ${recebeSql(ATOR)} THEN ${ATOR} END`,cargo:`CASE WHEN ${recebeSql(ATOR)} THEN ${cargoNoServico(ATOR,'v.unidade_id','sv.menu_id',INSTANTE)} END`,
 autoridade:`CASE WHEN NOT ${recebeSql(ATOR)} THEN 'SISTEMA' WHEN ${cargoNoServico(ATOR,'v.unidade_id','sv.menu_id',INSTANTE)} IS NOT NULL THEN 'CHEFIA' ELSE 'RESPONSAVEL' END`,condicao:SO_NOVO});

// ---- Chefia ou equipe que atende um pedido sem responsável (ATE-R11) ----
// Fica com ele, na mesma gravação do atendimento. O mestre atende sem ficar.
export const itemDoChamado="(SELECT 'CHA' AS origem,$entidade AS origem_id,(SELECT assunto_codigo FROM cha_chamados WHERE id=$entidade) AS servico_codigo)";
export const atendimentoNaFila=objetos=>mover({de:objetos,tipo:"'ATENDIMENTO'",para:ATOR,condicao:`i.responsavel_pessoa_id IS NULL AND v.unidade_id IS NOT NULL AND ${AUTORIDADE} IN ('CHEFIA','EQUIPE') AND ${VIRADA_EM_VIGOR}`});

// ---- Mudar o assunto de um chamado (CHA-R06, DIS-R08) ----
// Cada assunto é um serviço: o item passa ao do assunto novo, com o setor e o
// responsável de onde veio. Fica com quem está, se a pessoa também atende o
// assunto novo no mesmo setor; se é de outro setor, entra por lá, como pedido
// novo. $pessoa, quando a chefia ou o responsável já escolhem quem recebe. Vai
// antes de cha_chamados mudar: a autoridade é a do assunto em que o pedido estava.
const DE_ONDE="ate_itens AS o WHERE o.origem='CHA' AND o.origem_id=$entidade AND o.servico_codigo=(SELECT assunto_codigo FROM cha_chamados WHERE id=$entidade)";
const DO_VELHO=campo=>`(SELECT o.${campo} FROM ${DE_ONDE})`;
export const recebeNoAssunto=p=>`EXISTS(SELECT 1 FROM ate_servicos AS sv JOIN ate_vw_servico_setor AS v ON v.servico_codigo=sv.codigo WHERE sv.codigo=$assunto AND ${recebeSql(p)})`;
export const mudarDeAssunto=()=>[
 `INSERT INTO ate_movimentos(origem,origem_id,servico_codigo,versao,tipo_codigo,de_pessoa_id,para_pessoa_id,unidade_origem_id,unidade_destino_id,autor_pessoa_id,cargo,autoridade,ocorrido_em,execucao_id,evento_seq) SELECT x.origem,x.origem_id,x.servico_codigo,coalesce(i.versao,0)+1,'MUDANCA_DE_ASSUNTO',${DO_VELHO('responsavel_pessoa_id')},CASE WHEN $pessoa IS NOT NULL THEN $pessoa WHEN v.unidade_id=${DO_VELHO('unidade_id')} AND ${DO_VELHO('responsavel_pessoa_id')} IS NOT NULL AND ${recebeSql(DO_VELHO('responsavel_pessoa_id'))} THEN ${DO_VELHO('responsavel_pessoa_id')} ELSE ${PREVISTO} END,coalesce(${DO_VELHO('unidade_id')},i.unidade_id),v.unidade_id,${ATOR},${daDecisao('cargo','(SELECT assunto_codigo FROM cha_chamados WHERE id=$entidade)')},${daDecisao('autoridade','(SELECT assunto_codigo FROM cha_chamados WHERE id=$entidade)')},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM (SELECT 'CHA' AS origem,$entidade AS origem_id,$assunto AS servico_codigo) AS x JOIN ate_vw_servico_setor AS v ON v.servico_codigo=x.servico_codigo JOIN ate_servicos AS sv ON sv.codigo=x.servico_codigo ${ITEM_DE('x')} WHERE ${MARCA}`,
 ...APLICAR_MOVIMENTOS,
 ...cancelarTarefas(`SELECT t.id FROM ate_avisos AS av JOIN int_mensagens AS g ON g.id=av.mensagem_id JOIN int_tarefas AS t ON t.id=g.tarefa_id WHERE av.origem='CHA' AND av.origem_id=$entidade AND t.estado IN ('PENDENTE','FALHA_REPROCESSAVEL')`,'PEDIDO_MUDOU_DE_MAOS'),
];

// ---- O que muda a fila sem ninguém mexer nos pedidos ----
const ABERTOS_DE=(onde,extra='')=>`(SELECT ia.origem AS origem,ia.origem_id AS origem_id,ia.servico_codigo AS servico_codigo FROM ate_itens AS ia JOIN ate_vw_fila AS f ON f.origem=ia.origem AND f.origem_id=ia.origem_id AND f.servico_codigo=ia.servico_codigo${extra} WHERE f.situacao<>'CONCLUIDO' AND ${onde})`;
// O serviço mudou de setor (ATE.SERVICO.SETOR): os abertos vão junto. Fica com
// quem está se a pessoa também atende no setor novo (K-08); senão, vai para
// "Sem responsável" dele, porque só recebe quem trabalha no setor (ATE-R03). O
// registro guarda o setor de onde saíram.
export const mudarDeSetor=()=>mover({de:ABERTOS_DE('ia.servico_codigo=$servico AND ia.unidade_id<>$setor'),tipo:"'MUDANCA_DE_SETOR'",para:`CASE WHEN i.responsavel_pessoa_id IS NOT NULL AND ${recebeSql('i.responsavel_pessoa_id')} THEN i.responsavel_pessoa_id END`,cargo:'NULL',autoridade:"'MESTRE'"});
// A fila de quem vai se afastar (DIS-R05): só os abertos daquele setor, e só
// quando a chefia pede.
export const filaDe=(pessoa,setor)=>ABERTOS_DE(`ia.responsavel_pessoa_id=${pessoa} AND ia.unidade_id=${setor}`);
// Responsável que perdeu o acesso (ATE-R09). O alcance já não o reconhece desde
// a operação seguinte; isto registra a volta a "Sem responsável".
const semAcesso=t=>`(SELECT pa.pessoa,pa.servico FROM (SELECT DISTINCT responsavel_pessoa_id AS pessoa,servico_codigo AS servico FROM ate_itens WHERE responsavel_pessoa_id IS NOT NULL) AS pa JOIN ate_vw_servico_setor AS v ON v.servico_codigo=pa.servico JOIN ate_servicos AS sv ON sv.codigo=pa.servico WHERE NOT ${recebeSql('pa.pessoa',t)})`;
const LIMITE_DA_ROTINA=500;
export const perdasDeAcesso=(t=INSTANTE)=>`(SELECT pe.* FROM ${ABERTOS_DE('1',` JOIN ${semAcesso(t)} AS sa ON sa.pessoa=ia.responsavel_pessoa_id AND sa.servico=ia.servico_codigo`)} AS pe LIMIT ${LIMITE_DA_ROTINA})`;
