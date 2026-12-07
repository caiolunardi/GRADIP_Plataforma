// Módulo sol (Solicitações, núcleo). O núcleo não tem tipo de pedido: cada
// módulo de domínio (EXC, TRP, COL...) declara o seu e usa os construtores
// daqui para receber o pedido e mudar o estado, no mesmo batch da operação
// dele. Neste pacote os construtores são exercidos por um tipo fictício,
// injetado só nos testes (tests/banco/apoio). Regras:
//   SOL-R02  sem cadastro confirmado, o pedido entra se o tipo aceita
//            identificação pendente; senão é recusado;
//   SOL-R03  a mesma chave de envio devolve o mesmo pedido (e o conteúdo
//            divergente é recusado, I-1), pela unidade de trabalho;
//   SOL-R04  o prazo é conferido uma vez, com o instante da decisão, e
//            recebido_em nunca é reescrito;
//   SOL-R05  o protocolo só volta ao aluno relido do banco (resultado);
//   SOL-R06  o motivo da pendência nunca sai na consulta do aluno nem no recibo;
//   SOL-R08  a rejeição mostra o motivo ao aluno e encerra o pedido;
//   SOL-R09  texto acima do limite é recusado, nunca cortado;
//   INS-R02, INS-R04, INS-R06  serviço aberto, pelo módulo do tipo;
//   INT-R04  reenvio do recibo no máximo a cada 2 minutos, ao e-mail da sessão.
import { MARCA, INSTANTE, ATOR } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import { servicoAberto, janelaVigente, servicoAbertoPorCodigo, janelaVigentePorCodigo } from './ins.mjs';
import { instrucoesDeMensagem } from './int.mjs';
import { instrucoesDeEmailPrincipal, emailDisponivel, pessoaDaIdentificacao, contatoDaIdentificacao } from './pes.mjs';
import {reacoesDe} from '../catalogo.mjs';
import {emailUsp,mestre} from '../pessoas-regras.mjs';
import {nivelMenuSql} from '../portal-politica.mjs';
import {emitirLeitura} from './doc/doc-leitura.mjs';
import {ensaioCol} from '../col-modo.mjs';

export const MODULO = 'sol';
// Identificação do envio conferida com o cadastro (nome, Nº USP e, quando
// pedido, o ano de ingresso do vínculo de aluno ativo). Só a divergência
// marcada pelo aluno deixa passar um valor diferente, e aí a identificação
// fica pendente para a equipe (auditoria de 02/12, S-12; decisão de 07/12).
const ingressoDoCadastroConfere = (pessoa) => `($ingresso IS NULL
  OR NOT EXISTS (SELECT 1 FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id = v.id WHERE v.pessoa_id = ${pessoa} AND v.tipo_codigo = 'ALUNO' AND v.encerrado_em IS NULL AND a.ingresso_ano IS NOT NULL)
  OR EXISTS (SELECT 1 FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id = v.id WHERE v.pessoa_id = ${pessoa} AND v.tipo_codigo = 'ALUNO' AND v.encerrado_em IS NULL AND a.ingresso_ano = $ingresso))`;
export const cadastroConferido = ({ ingresso = false } = {}) => ['cadastro_conferido', 'CADASTRO_DIVERGENTE', `($divergencia = 1 OR NOT EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND pessoa_id IS NOT NULL) OR EXISTS (SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND p.nome = $nome_informado AND (p.numero_usp IS NULL OR p.numero_usp = $numero_usp_informado)${ingresso ? ` AND ${ingressoDoCadastroConfere('p.id')}` : ''}))`];
export const ingressoDeclarado=()=>`UPDATE sol_solicitacoes SET ingresso_ano_informado=$ingresso WHERE id=$entidade AND identificacao_estado='PENDENTE' AND ${MARCA}`;
// Texto restrito associado à versão do conteúdo, inclusive após uma correção
// que limpa o campo: não ter linha naquela revisão significa texto vazio.
export const registrarTextoDaVersao=({campo,versao,texto})=>`INSERT INTO sol_textos_restritos(solicitacao_id,campo,revisao,texto,registrado_em) SELECT $entidade,${campo},${versao},${texto},${INSTANTE} WHERE ${texto}<>'' AND ${MARCA}`;
// COL-R04: correção acrescenta versão e texto; mantém o protocolo e a
// identificação já decidida. Dip recebe o fato depois destas escritas.
export function registrarCorrecao(){return [
 `UPDATE sol_solicitacoes SET nome_informado=CASE WHEN identificacao_estado='PENDENTE' THEN $nome_informado ELSE nome_informado END,
 numero_usp_informado=CASE WHEN identificacao_estado='PENDENTE' THEN $numero_usp_informado ELSE numero_usp_informado END,
 ingresso_ano_informado=CASE WHEN identificacao_estado='PENDENTE' THEN $ingresso ELSE ingresso_ano_informado END,versao=versao+1 WHERE id=$entidade AND ${MARCA}`,
 `INSERT INTO sol_textos_restritos(solicitacao_id,campo,revisao,texto,registrado_em) SELECT $entidade,'OBSERVACOES',coalesce((SELECT max(revisao) FROM sol_textos_restritos WHERE solicitacao_id=$entidade AND campo='OBSERVACOES'),0)+1,$observacoes,${INSTANTE} WHERE $observacoes<>'' AND ${MARCA}`,
 `INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular) SELECT id,tipo_codigo,'CORRIGIDA',${INSTANTE},versao,${ATOR},$exec,1 FROM sol_solicitacoes WHERE id=$entidade AND ${MARCA}`,
];}
// O domínio informa a situação do encaminhamento; sol mantém seu próprio
// estado e a linha do tempo no mesmo batch do fato.
export function registrarEncaminhamento(estadoSql,condicao='1',tipoEvento='ENCAMINHADA'){return [
 `INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_anterior_codigo,estado_novo_codigo,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular)
 SELECT id,tipo_codigo,'${tipoEvento}',${INSTANTE},estado_codigo,${estadoSql},versao+1,${ATOR},$exec,1 FROM sol_solicitacoes WHERE id=$entidade AND ${condicao} AND ${MARCA}`,
 `UPDATE sol_solicitacoes SET estado_codigo=${estadoSql},estado_alterado_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND ${condicao} AND ${MARCA}`,
];}
// Estado público do pedido acompanha cancelamento e expedição do processo.
// O seletor vem do domínio, nunca de SQL enviado pelo navegador.
export function andamentoColacao(pedido,estado){return [
 `INSERT INTO sol_eventos(solicitacao_id,tipo_codigo,tipo_evento_codigo,ocorrido_em,estado_anterior_codigo,estado_novo_codigo,versao_solicitacao,ator_pessoa_id,execucao_id,visivel_titular)
 SELECT id,'COL','ESTADO_ALTERADO',${INSTANTE},estado_codigo,${estado},versao+1,${ATOR},$exec,1 FROM sol_solicitacoes WHERE id=${pedido} AND estado_codigo<>${estado} AND ${MARCA}`,
 `UPDATE sol_solicitacoes SET estado_codigo=${estado},estado_alterado_em=${INSTANTE},encerrado_em=CASE WHEN ${estado} IN ('CONCLUIDO','CANCELADO') THEN ${INSTANTE} ELSE NULL END,versao=versao+1 WHERE id=${pedido} AND estado_codigo<>${estado} AND ${MARCA}`,
];}
export const LIMITE_TEXTO = 4000;
// Escrita compartilhada pelos domínios, sem estes escreverem tabelas sol.
export const declaracaoAceita = () => [`UPDATE sol_solicitacoes SET declaracao_versao = $declaracao, declaracao_aceita_em = ${INSTANTE} WHERE id = $entidade AND ${MARCA}`];
const PERIODO = /^[0-9]{4}[12]$/;

const EMAIL_DA_SESSAO = '(SELECT email_login FROM ace_identidades WHERE id = $conta)';
const PROTOCOLO = '(SELECT protocolo FROM sol_solicitacoes WHERE id = $entidade)';
// O recibo diz só que o pedido foi recebido e o protocolo; nunca a situação da identificação (SOL-R06).
// Texto aprovado pelo responsável em 30/11/2026 (B1).
const corpoDoRecibo = `'Recebemos o seu pedido de ' || (SELECT t.nome FROM sol_tipos AS t JOIN sol_solicitacoes AS s ON s.tipo_codigo = t.codigo WHERE s.id = $entidade) || '.' || coalesce(' Protocolo: ' || ${PROTOCOLO} || '.', '')
  || char(10) || 'Você receberá um aviso assim que seu pedido for processado.'
  || char(10) || char(10) || 'Esta mensagem é automática, por favor não responda.'
  || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação' || char(10) || 'Instituto de Psicologia da USP'`;
const recibo = (modulo) => [
  ...instrucoesDeMensagem({ modulo, finalidade: 'SOL.RECIBO', destinatario: 'SELECT email_login AS endereco, pessoa_id FROM ace_identidades WHERE id = $conta',
    assunto: `'Pedido recebido' || coalesce(' — ' || ${PROTOCOLO}, '')`, corpo: corpoDoRecibo }),
  `INSERT INTO sol_notificacoes (solicitacao_id, mensagem_id, finalidade, criada_em) SELECT $entidade, $mensagem, 'RECIBO', ${INSTANTE} WHERE ${MARCA}`,
];

// Validação dos textos livres de um envio (SOL-R09). limites: { CAMPO: n }.
// Notificação de um pedido ligada à mensagem $mensagem da fila (aviso da
// equipe); a reação à conclusão da tarefa registra AVISO_ENVIADO/FALHOU.
// Nota da equipe visível ao titular (motivo do indeferimento, TRT-R10), no
// mesmo batch da decisão; conta de setor sem pessoa não grava a nota.
export const notaAoTitular = () => [`INSERT INTO sol_notas (solicitacao_id, texto, autor_pessoa_id, visivel_titular, registrada_em) SELECT $entidade, $nota, ${ATOR}, 1, ${INSTANTE} WHERE ${ATOR} IS NOT NULL AND ${MARCA}`];
// Nota interna da equipe (B2, HAB.NOTA.ACRESCENTAR): só acrescentada, com
// autor; o titular não vê. Não muda a versão nem a situação do pedido.
export const notaInterna = () => [
  `INSERT INTO sol_notas (solicitacao_id, texto, autor_pessoa_id, visivel_titular, registrada_em) SELECT $entidade, $nota, ${ATOR}, 0, ${INSTANTE} WHERE ${MARCA}`,
  `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
    SELECT id, tipo_codigo, 'NOTA_ACRESCENTADA', ${INSTANTE}, versao, ${ATOR}, $exec, 0 FROM sol_solicitacoes WHERE id = $entidade AND ${MARCA}`,
];
export const notificacaoDoPedido = (mensagem = '$mensagem', finalidade = '$finalidade', condicao = '1') => [`INSERT INTO sol_notificacoes (solicitacao_id, mensagem_id, finalidade, criada_em) SELECT $entidade, ${mensagem}, ${finalidade}, ${INSTANTE} WHERE ${MARCA} AND ${condicao}`];
export const avancarVersaoDoPedido = () => [`UPDATE sol_solicitacoes SET versao = versao + 1, estado_alterado_em = ${INSTANTE} WHERE id = $entidade AND ${MARCA}`];
export function validarTextos(textos = {}, limites = {}) {
  if (textos === null || typeof textos !== 'object' || Array.isArray(textos)) return { motivo: 'CAMPO_INVALIDO', campo: 'textos' };
  for (const [campo, texto] of Object.entries(textos)) {
    if (!/^[A-Z0-9_]{3,40}$/.test(campo) || typeof texto !== 'string' || texto.length === 0) return { motivo: 'CAMPO_INVALIDO', campo: `textos.${campo}` };
    if (texto.length > (limites[campo] ?? LIMITE_TEXTO)) return { motivo: 'TEXTO_LONGO_DEMAIS', campo: `textos.${campo}` };
  }
  return null;
}
export function validarRecebimento(d, limites) {
  if (typeof d.chave_envio !== 'string' || d.chave_envio.length < 8 || d.chave_envio.length > 64) return { motivo: 'CAMPO_INVALIDO', campo: 'chave_envio' };
  if (d.periodo !== undefined && d.periodo !== null && !(typeof d.periodo === 'string' && PERIODO.test(d.periodo))) return { motivo: 'CAMPO_INVALIDO', campo: 'periodo' };
  if (d.nome_informado !== undefined && d.nome_informado !== null && !(typeof d.nome_informado === 'string' && d.nome_informado.trim() && d.nome_informado.length <= 500)) return { motivo: 'CAMPO_INVALIDO', campo: 'nome_informado' };
  if (d.numero_usp_informado !== undefined && d.numero_usp_informado !== null && !(typeof d.numero_usp_informado === 'string' && /^[0-9]{1,15}$/.test(d.numero_usp_informado))) return { motivo: 'CAMPO_INVALIDO', campo: 'numero_usp_informado' };
  if (d.divergencia !== undefined && d.divergencia !== null && typeof d.divergencia !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'divergencia' };
  return validarTextos(d.textos, limites);
}

// Recebimento de um pedido do tipo `tipo`, do módulo `modulo`, com o id em
// $entidade e a chave em $chave. estadoPendente: estado do tipo para o
// pedido com identificação pendente (o confirmado vai ao estado inicial).
// Devolve params, precondicao e escritas para a unidade de trabalho; o
// módulo de domínio acrescenta as dele (subtipo, documentos).
export function recebimento({ tipo, modulo, estadoPendente, estadoConfirmado=null, dados, emitirRecibo=true, servico=null }) {
  if(estadoConfirmado&&!/^[A-Z0-9_]{2,40}$/.test(estadoConfirmado))throw new Error('ESTADO_INVALIDO');
  if (servico !== null && !/^[A-Z0-9_]{2,40}$/.test(servico)) throw new Error('SERVICO_INVALIDO');
  const aberto = servico ? servicoAbertoPorCodigo(`'${servico}'`) : servicoAberto(`'${modulo}'`);
  const janela = servico ? janelaVigentePorCodigo(`'${servico}'`) : janelaVigente(`'${modulo}'`);
  const textos = Object.entries(dados.textos ?? {});
  const params = { tipo_pedido: tipo, chave: dados.chave_envio, periodo: dados.periodo ?? null, nome_informado: dados.nome_informado ?? null,
    numero_usp_informado: dados.numero_usp_informado ?? null, divergencia: dados.divergencia ? 1 : 0, estado_pendente: estadoPendente ?? null,
    tarefa: crypto.randomUUID(), mensagem: crypto.randomUUID(), ...(estadoConfirmado?{estado_confirmado:estadoConfirmado}:{}) };
  textos.forEach(([campo, texto], i) => { params[`campo${i}`] = campo; params[`texto${i}`] = texto; });
  const confirmada = `(${ATOR} IS NOT NULL AND $divergencia = 0)`;
  const estadoConfirmadoSql = estadoConfirmado ? '$estado_confirmado' : `(SELECT codigo FROM sol_estados WHERE tipo_codigo = $tipo_pedido AND inicial = 1)`;
  const estado = `CASE WHEN ${confirmada} THEN ${estadoConfirmadoSql} ELSE $estado_pendente END`;
  const precondicao = [
    ['tipo_ativo', 'TIPO_INATIVO', `EXISTS (SELECT 1 FROM sol_tipos WHERE codigo = $tipo_pedido AND ativo = 1 AND modulo_codigo = '${modulo}')`],
    ['servico_aberto', 'SERVICO_FECHADO', aberto],
    ['pedido_novo', 'PEDIDO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade)'],
    ['identificacao_aceita', 'CADASTRO_NECESSARIO', `(${confirmada} OR EXISTS (SELECT 1 FROM sol_tipos WHERE codigo = $tipo_pedido AND aceita_identificacao_pendente = 1))`],
    ['identificacao_completa', 'IDENTIFICACAO_INCOMPLETA', `(${ATOR} IS NOT NULL OR $nome_informado IS NOT NULL)`],
    ['estado_do_tipo', 'ESTADO_INICIAL_AUSENTE', `EXISTS (SELECT 1 FROM sol_estados WHERE tipo_codigo = $tipo_pedido AND codigo = ${estado} AND ativo = 1)`],
    ['periodo_do_protocolo', 'PERIODO_INEXISTENTE', `(NOT EXISTS (SELECT 1 FROM sol_tipos WHERE codigo = $tipo_pedido AND prefixo_protocolo IS NOT NULL) OR EXISTS (SELECT 1 FROM ins_periodos_letivos WHERE id = $periodo))`],
    ...textos.map((_, i) => [`campo_de_texto_${i}`, 'CAMPO_DE_TEXTO_INATIVO', `EXISTS (SELECT 1 FROM sol_campos_texto WHERE codigo = $campo${i} AND ativo = 1)`]),
  ];
  const comPrefixo = 'EXISTS (SELECT 1 FROM sol_tipos WHERE codigo = $tipo_pedido AND prefixo_protocolo IS NOT NULL)';
  const escritas = [
    `INSERT INTO sol_sequencias_protocolo (tipo_codigo, periodo_chave, ultimo_numero) SELECT $tipo_pedido, $periodo, 0 WHERE ${MARCA} AND ${comPrefixo} ON CONFLICT (tipo_codigo, periodo_chave) DO NOTHING`,
    `UPDATE sol_sequencias_protocolo SET ultimo_numero = ultimo_numero + 1 WHERE tipo_codigo = $tipo_pedido AND periodo_chave = $periodo AND ${MARCA} AND ${comPrefixo}`,
    `INSERT INTO sol_solicitacoes (id, tipo_codigo, protocolo, chave_envio, envio_impressao, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, identificacao_motivo_codigo,
        pessoa_provavel_id, nome_informado, numero_usp_informado, periodo_letivo_id, janela_id, recebido_em, estado_codigo, estado_alterado_em)
      SELECT $entidade, $tipo_pedido,
        (SELECT t.prefixo_protocolo || '-' || s.periodo_chave || '-' || substr('00000' || s.ultimo_numero, -5) FROM sol_sequencias_protocolo AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo WHERE s.tipo_codigo = $tipo_pedido AND s.periodo_chave = $periodo AND t.prefixo_protocolo IS NOT NULL),
        $chave, (SELECT impressao FROM sis_execucoes_em_curso WHERE execucao_id = $exec), 'PORTAL', $conta, ${EMAIL_DA_SESSAO},
        CASE WHEN ${confirmada} THEN ${ATOR} END,
        CASE WHEN ${confirmada} THEN 'CONFIRMADA' ELSE 'PENDENTE' END,
        CASE WHEN ${confirmada} THEN NULL WHEN ${ATOR} IS NULL THEN 'SEM_CADASTRO' ELSE 'DIVERGENCIA_APONTADA' END,
        CASE WHEN ${ATOR} IS NOT NULL AND $divergencia = 1 THEN ${ATOR} END,
        CASE WHEN ${confirmada} THEN NULL ELSE $nome_informado END, $numero_usp_informado,
        (SELECT id FROM ins_periodos_letivos WHERE id = $periodo), ${janela}, ${INSTANTE}, ${estado}, ${INSTANTE}
      WHERE ${MARCA}`,
    alteracao({ tabela: 'sol_solicitacoes', registro: '$entidade', campo: 'estado_codigo', operacao: 'INCLUSAO', novo: estado }),
    ...textos.map((_, i) => `INSERT INTO sol_textos_restritos (solicitacao_id, campo, revisao, texto, registrado_em) SELECT $entidade, $campo${i}, 1, $texto${i}, ${INSTANTE} WHERE ${MARCA}`),
    `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT $entidade, $tipo_pedido, 'RECEBIDA', ${INSTANTE}, ${estado}, 1, ${ATOR}, $exec, 1 WHERE ${MARCA}`,
    ...(emitirRecibo?recibo(modulo):[]),
  ];
  return { params, precondicao, escritas };
}

// Mudança de estado de um pedido pela equipe, com a versão lida (princípio P8).
export function mudancaDeEstado({ tipo, de, para, tipoEvento = 'ESTADO_ALTERADO' }) {
  const lista = de.map((e) => `'${e}'`).join(', ');
  return {
    params: { tipo_pedido: tipo, estado_novo: para },
    precondicao: [
      ['pedido_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade AND tipo_codigo = $tipo_pedido AND versao = $versao)'],
      ['estado_de_origem', 'ESTADO_NAO_PERMITE', `EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade AND estado_codigo IN (${lista}))`],
    ],
    escritas: [
      alteracao({ tabela: 'sol_solicitacoes', registro: '$entidade', campo: 'estado_codigo', anterior: 'estado_codigo', novo: '$estado_novo', de: 'sol_solicitacoes', condicao: 'id = $entidade' }),
      `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT id, tipo_codigo, '${tipoEvento}', ${INSTANTE}, estado_codigo, $estado_novo, versao + 1, ${ATOR}, $exec, 1 FROM sol_solicitacoes WHERE id = $entidade AND ${MARCA}`,
      `UPDATE sol_solicitacoes SET estado_codigo = $estado_novo, estado_alterado_em = ${INSTANTE},
        encerrado_em = CASE WHEN (SELECT classe FROM sol_estados WHERE tipo_codigo = $tipo_pedido AND codigo = $estado_novo) = 'ENCERRADA' THEN ${INSTANTE} ELSE NULL END,
        versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
    ],
  };
}

const PENDENTE_NA_VERSAO = 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade AND versao = $versao AND identificacao_estado = \'PENDENTE\')';
const EMAIL_DO_PEDIDO = '(SELECT email_envio FROM sol_solicitacoes WHERE id = $entidade)';
const PRINCIPAL_DA_PESSOA = '(SELECT endereco FROM pes_emails WHERE pessoa_id = $pessoa AND principal = 1)';

export const operacoes = [
 {codigo:'SOL.IDENTIFICACAO.ANEXO_ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',uuids:['id','documento_id'],entidadeId:d=>d.id,
  escopo:"EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')",
  validar:d=>!d.id||!d.documento_id||Object.keys(d).some(k=>!['id','documento_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:async({dados:d})=>{const r=await emitirLeitura('$doc','SOL.IDENTIFICACAO.ANEXO_ABRIR');return {...r,params:{...r.params,doc:d.documento_id},precondicao:[['anexo_pendente','DOCUMENTO_INDISPONIVEL',"EXISTS(SELECT 1 FROM col_documentos c JOIN col_pedidos p ON p.solicitacao_id=c.solicitacao_id JOIN sol_solicitacoes s ON s.id=p.solicitacao_id JOIN doc_documentos d ON d.id=c.documento_id WHERE c.solicitacao_id=$entidade AND c.versao=p.versao_conteudo_atual AND s.identificacao_estado='PENDENTE' AND d.id=$doc AND d.estado='NO_DRIVE')"]],leituras:[`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) dados FROM doc_documentos WHERE id=$doc AND ${MARCA}`]};},resultado:(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null},
  {
    codigo:'SOL.IDENTIFICACAO.FILA_CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',entidadeId:d=>d.id??null,
    escopo:"EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND (portal='EQUIPE' OR portal IS NULL))",
    // tipo: cada gerenciador mostra só a conferência dos pedidos do próprio serviço.
    validar:d=>Object.keys(d).some(k=>!['pagina','id','tipo'].includes(k))||(d.pagina!==undefined&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000))||(d.id!==undefined&&!/^[0-9a-f-]{36}$/.test(d.id))||(d.tipo!==undefined&&(typeof d.tipo!=='string'||!/^[A-Z]{2,6}$/.test(d.tipo)))?{motivo:'CAMPO_INVALIDO'}:null,
    montar:({dados:d})=>({params:{offset:(d.pagina??0)*50,pedido:d.id??null,tipo:d.tipo??null},escritas:[],leituras:[`SELECT json_object('total',(SELECT count(*) FROM sol_solicitacoes WHERE identificacao_estado='PENDENTE' AND ($pedido IS NULL OR id=$pedido) AND ($tipo IS NULL OR tipo_codigo=$tipo)),
     'pendentes',json((SELECT json_group_array(json(x)) FROM (SELECT json_object('id',s.id,'protocolo',s.protocolo,'tipo',t.nome,'recebido_em',s.recebido_em,'versao',s.versao,'nome_informado',s.nome_informado,'numero_usp_informado',s.numero_usp_informado,'ingresso_ano_informado',s.ingresso_ano_informado,'email_envio',s.email_envio,'motivo',s.identificacao_motivo_codigo,'divergencia_apontada',coalesce((SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='DIVERGENCIA_APONTADA' AND revisao=(SELECT versao_conteudo_atual FROM col_pedidos WHERE solicitacao_id=s.id)),''),
     'anexos',json((SELECT json_group_array(json_object('id',d.id,'nome',t.nome,'nome_arquivo',d.nome_arquivo,'estado',d.estado)) FROM col_documentos cd JOIN col_pedidos cp ON cp.solicitacao_id=cd.solicitacao_id JOIN doc_documentos d ON d.id=cd.documento_id JOIN doc_tipos t ON t.codigo=d.tipo_codigo WHERE cd.solicitacao_id=s.id AND cd.versao=cp.versao_conteudo_atual)),
     'candidato',json((SELECT json_object('id',p.id,'nome',p.nome,'numero_usp',p.numero_usp) FROM pes_pessoas p WHERE p.numero_usp=s.numero_usp_informado AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL))) x
     FROM sol_solicitacoes s JOIN sol_tipos t ON t.codigo=s.tipo_codigo WHERE s.identificacao_estado='PENDENTE' AND ($pedido IS NULL OR s.id=$pedido) AND ($tipo IS NULL OR s.tipo_codigo=$tipo) ORDER BY s.recebido_em,s.id LIMIT 50 OFFSET $offset))),
     'pagina',$offset/50) dados WHERE ${MARCA}`]}),resultado:(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null,
  },
  {
    codigo: 'SOL.RECIBO.REENVIAR', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'sol_solicitacoes',
    uuids: ['solicitacao_id'], entidadeId: (d) => d.solicitacao_id,
    titular: 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $entidade AND identidade_id = $conta)',
    validar: (d) => (d.solicitacao_id ? null : { motivo: 'CAMPO_INVALIDO', campo: 'solicitacao_id' }),
    montar: () => ({
      params: { tarefa: crypto.randomUUID(), mensagem: crypto.randomUUID() },
      precondicao: [['sem_recibo_nos_ultimos_2_minutos', 'RECIBO_RECENTE', `NOT EXISTS (SELECT 1 FROM sol_notificacoes WHERE solicitacao_id = $entidade AND finalidade = 'RECIBO' AND criada_em > strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '-2 minutes'))`]],
      escritas: recibo('sol'),
    }),
    resultado: async (db, id) => ({ recibos: (await todas(db, "SELECT count(*) AS n FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade = 'RECIBO'", { id })).linhas[0].n }),
  },
  {
    // PES-R08: o cadastro (e-mail principal) muda pelas instruções de pes.
    codigo: 'SOL.IDENTIFICACAO.DECIDIR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'sol_solicitacoes',
    escopo:"EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND (portal='EQUIPE' OR portal IS NULL))",
    uuids: ['id', 'solicitacao_id', 'pessoa_id'], entidadeId: (d) => d.solicitacao_id,
    validar(d) {
      if (!d.id || !d.solicitacao_id) return { motivo: 'CAMPO_INVALIDO', campo: d.id ? 'solicitacao_id' : 'id' };
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (d.motivo!==undefined&&(typeof d.motivo!=='string'||d.motivo.trim().length<3||d.motivo.length>300))return {motivo:'CAMPO_INVALIDO',campo:'motivo'};
      if (d.decisao === 'VINCULADA' || d.decisao==='PESSOA_CRIADA') {
        if (!d.pessoa_id) return { motivo: 'CAMPO_INVALIDO', campo: 'pessoa_id' };
        if (d.trocar_email !== undefined && typeof d.trocar_email !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'trocar_email' };
        if(d.decisao==='PESSOA_CRIADA'){
          const c=d.cadastro;
          if(!c||typeof c.nome!=='string'||c.nome.trim().length<3||c.nome.length>500||!/^\d{1,15}$/.test(c.numero_usp??'')||!Number.isInteger(c.ingresso_ano)||c.ingresso_ano<1950||c.ingresso_ano>2200||![null,1,2].includes(c.ingresso_semestre))return {motivo:'CAMPO_INVALIDO',campo:'cadastro'};
        }
      } else if (d.decisao === 'REJEITADA') {
        if (typeof d.motivo !== 'string' || d.motivo.trim().length < 3 || d.motivo.length > 300) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      } else return { motivo: 'DECISAO_FORA_DO_P2', campo: 'decisao' };
      return null;
    },
    montar: async ({ dados, extras, db, env }) => {
      const pedido=(await todas(db,'SELECT s.tipo_codigo,c.ensaio FROM sol_solicitacoes s LEFT JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE s.id=$id',{id:dados.solicitacao_id})).linhas[0];
      const tipo=pedido?.tipo_codigo;
      const avisarRejeicao=tipo==='COL'&&dados.decisao==='REJEITADA'&&!pedido.ensaio&&!ensaioCol(env);
      const base = { decisao_id: dados.id, versao: dados.versao, motivo_texto:dados.motivo?.trim()??null };
      const decisao = (pessoa, emails, motivo) => `INSERT INTO sol_decisoes_identificacao (id, solicitacao_id, decisao, pessoa_id, email_anterior, email_novo, motivo, versao_solicitacao, origem, decidida_em, decidida_por_pessoa_id)
      SELECT $decisao_id, $entidade, '${dados.decisao}', ${pessoa}, ${emails}, ${motivo}, $versao, 'EQUIPE', ${INSTANTE}, ${ATOR} WHERE ${MARCA}`;
      const evento = (estado) => `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT id, tipo_codigo, 'IDENTIFICACAO_DECIDIDA', ${INSTANTE}, estado_codigo, ${estado}, versao + 1, ${ATOR}, $exec, 1 FROM sol_solicitacoes WHERE id = $entidade AND ${MARCA}`;
      if (dados.decisao === 'VINCULADA' || dados.decisao==='PESSOA_CRIADA') {
        const criar=dados.decisao==='PESSOA_CRIADA';
        const trocar = dados.trocar_email === true||criar;
        const inicial = '(SELECT e.codigo FROM sol_estados AS e JOIN sol_solicitacoes AS s ON s.tipo_codigo = e.tipo_codigo WHERE s.id = $entidade AND e.inicial = 1)';
        return {
          fatosPublicados:tipo==='COL'?['sol.IDENTIFICACAO_CONFIRMADA']:[],
          params: { ...base, pessoa: dados.pessoa_id, tipo_email: 'INSTITUCIONAL',...(criar?{cad_nome:dados.cadastro.nome.trim(),cad_nome_normalizado:dados.cadastro.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),cad_nusp:dados.cadastro.numero_usp,cad_ano:dados.cadastro.ingresso_ano,cad_semestre:dados.cadastro.ingresso_semestre,cad_vinculo:crypto.randomUUID()}:{} )},
          precondicao: [
            ['pendente_na_versao', 'VERSAO_SUPERADA', PENDENTE_NA_VERSAO],
            ...(criar?[['pessoa_nova','PESSOA_EXISTENTE','NOT EXISTS(SELECT 1 FROM pes_pessoas WHERE id=$pessoa)'],['numero_usp_livre','NUMERO_USP_EM_USO','NOT EXISTS(SELECT 1 FROM pes_pessoas WHERE numero_usp=$cad_nusp)'],['ingresso_valido','ANO_INGRESSO_INVALIDO',`$cad_ano<=CAST(strftime('%Y',${INSTANTE},'-3 hours') AS INTEGER)+1`]]:[['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $pessoa AND incorporada_por_id IS NULL AND arquivada_em IS NULL)']]),
            ...(tipo==='COL'?[['motivo','MOTIVO_OBRIGATORIO','$motivo_texto IS NOT NULL']]:[]),
            ...(trocar&&tipo==='COL'?[['mestre_preservado','MESTRE_PROTEGIDO',`(NOT ${mestre('$pessoa')} OR ${EMAIL_DO_PEDIDO}=(${emailUsp('$pessoa')}))`]]:[]),
            ...(trocar ? [['email_livre_para_a_pessoa', 'EMAIL_DE_OUTRA_PESSOA', emailDisponivel('$pessoa', EMAIL_DO_PEDIDO)]] : []),
          ],
          escritas: [
            ...(criar?pessoaDaIdentificacao():[]),
            decisao('$pessoa', trocar&&!criar ? `${PRINCIPAL_DA_PESSOA}, ${EMAIL_DO_PEDIDO}` : 'NULL, NULL', '$motivo_texto'),
            ...(trocar ? instrucoesDeEmailPrincipal({ pessoa: '$pessoa', endereco: EMAIL_DO_PEDIDO, tipo: '$tipo_email', origem: "'DECISAO_IDENTIFICACAO'" }) : []),
            ...(trocar&&tipo==='COL'?contatoDaIdentificacao('$pessoa',EMAIL_DO_PEDIDO):[]),
            evento(inicial),
            alteracao({ tabela: 'sol_solicitacoes', registro: '$entidade', campo: 'identificacao_estado', anterior: "'PENDENTE'", novo: "'CONFIRMADA'" }),
            `UPDATE sol_solicitacoes SET solicitante_pessoa_id = $pessoa, identificacao_estado = 'CONFIRMADA', identificacao_motivo_codigo = NULL, pessoa_provavel_id = NULL,
        nome_informado = NULL, estado_codigo = ${inicial}, estado_alterado_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
            ...reacoesDe('sol.IDENTIFICACAO_CONFIRMADA',extras).flatMap(r=>r.instrucoes()),
          ],
        };
      }
      const rejeitado = '(SELECT e.codigo FROM sol_estados AS e JOIN sol_solicitacoes AS s ON s.tipo_codigo = e.tipo_codigo WHERE s.id = $entidade AND e.identificacao_rejeitada = 1)';
      return {
        params: { ...base, motivo_texto: dados.motivo,...(avisarRejeicao?{mensagem:crypto.randomUUID(),tarefa:crypto.randomUUID()}:{} ) },
        precondicao: [
          ['pendente_na_versao', 'VERSAO_SUPERADA', PENDENTE_NA_VERSAO],
          ['tipo_tem_estado_de_rejeicao', 'TIPO_SEM_ESTADO_DE_REJEICAO', `${rejeitado} IS NOT NULL`],
        ],
        // SOL-R08: toda pendência que o recebimento admite (sem cadastro, com
        // o nome informado; divergência, com a pessoa provável) pode ser
        // rejeitada. A pessoa provável sai do pedido, que deixa de estar
        // pendente (CHECK do DDL), e o vínculo anterior fica em aud_alteracoes,
        // que a consulta do aluno não lê.
        escritas: [
          decisao('NULL', 'NULL, NULL', '$motivo_texto'),
          evento(rejeitado),
          alteracao({ tabela: 'sol_solicitacoes', registro: '$entidade', campo: 'identificacao_estado', anterior: "'PENDENTE'", novo: "'REJEITADA'" }),
          alteracao({ tabela: 'sol_solicitacoes', registro: 'id', campo: 'pessoa_provavel_id', anterior: 'pessoa_provavel_id', novo: 'NULL', de: 'sol_solicitacoes', condicao: 'id = $entidade AND pessoa_provavel_id IS NOT NULL' }),
          `UPDATE sol_solicitacoes SET identificacao_estado = 'REJEITADA', identificacao_motivo_codigo = NULL, pessoa_provavel_id = NULL,
        estado_codigo = ${rejeitado}, estado_alterado_em = ${INSTANTE}, encerrado_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
          ...(avisarRejeicao?[...instrucoesDeMensagem({modulo:'sol',finalidade:'SOL.IDENTIFICACAO_REJEITADA',destinatario:'SELECT email_envio endereco,NULL pessoa_id FROM sol_solicitacoes WHERE id=$entidade',assunto:"'Conferência de identificação — pedido de colação'",corpo:`'A identificação do pedido '||(SELECT protocolo FROM sol_solicitacoes WHERE id=$entidade)||' não foi confirmada pela equipe.'||char(10)||$motivo_texto||char(10)||'Isso encerra este protocolo de identificação. Consulte o Serviço de Graduação sobre o novo envio e o prazo.'`}),`INSERT INTO sol_notificacoes(solicitacao_id,mensagem_id,finalidade,criada_em) SELECT $entidade,$mensagem,'AVISO',${INSTANTE} WHERE ${MARCA}`]:[]),
        ],
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, identificacao_estado, solicitante_pessoa_id, estado_codigo, versao FROM sol_solicitacoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// SOL.PROPRIAS.CONSULTAR (leitura, Meus pedidos): só o que o aluno pode ver.
// Sem IDs internos, sem o motivo da pendência (SOL-R06); na rejeição, o
// motivo escrito pela equipe (SOL-R08).
export async function propriosDaConta(db, conta) {
  return (await todas(db, `SELECT s.protocolo, t.nome AS tipo, e.rotulo_publico AS situacao, s.recebido_em,
      CASE WHEN s.identificacao_estado = 'REJEITADA' THEN (SELECT d.motivo FROM sol_decisoes_identificacao AS d WHERE d.solicitacao_id = s.id AND d.decisao = 'REJEITADA' ORDER BY d.decidida_em DESC LIMIT 1) END AS motivo_da_rejeicao
    FROM sol_solicitacoes AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo
    WHERE s.identidade_id = $conta ORDER BY s.recebido_em`, { conta })).linhas;
}
// Relê o pedido gravado (SOL-R05): o protocolo vem daqui, nunca do Worker.
export async function pedidoGravado(db, id) {
  return (await todas(db, 'SELECT id, tipo_codigo, protocolo, identificacao_estado, estado_codigo, recebido_em, janela_id, versao FROM sol_solicitacoes WHERE id = $id', { id })).linhas[0] ?? null;
}

// DP-26: os pedidos de estado atual passam ao cadastro que fica; as
// decisões de identificação e a linha do tempo são histórico e ficam.
// Reação à conclusão do envio de uma mensagem do pedido (fato
// int.TAREFA_CONCLUIDA, pacote P3): a linha do tempo recebe RECIBO_ENVIADO
// ou AVISO_ENVIADO só quando o Gmail confirmou; a falha definitiva, inclusive
// o envio incerto, vira RECIBO_FALHOU ou AVISO_FALHOU, e o pedido continua
// válido (INT-R03).
const EVENTO_DO_ENVIO = "CASE WHEN n.finalidade = 'RECIBO' THEN CASE WHEN t.estado = 'CONCLUIDA' THEN 'RECIBO_ENVIADO' ELSE 'RECIBO_FALHOU' END ELSE CASE WHEN t.estado = 'CONCLUIDA' THEN 'AVISO_ENVIADO' ELSE 'AVISO_FALHOU' END END";
export const reacoes = [
  {
    fato: 'int.TAREFA_CONCLUIDA',
    conflitos: [],
    instrucoes: () => [
      `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT s.id, s.tipo_codigo, ${EVENTO_DO_ENVIO}, ${INSTANTE}, s.versao, NULL, $exec, (SELECT visivel_titular_padrao FROM sol_tipos_evento WHERE codigo = ${EVENTO_DO_ENVIO})
      FROM int_tarefas AS t JOIN int_mensagens AS m ON m.tarefa_id = t.id JOIN sol_notificacoes AS n ON n.mensagem_id = m.id JOIN sol_solicitacoes AS s ON s.id = n.solicitacao_id
      WHERE t.id = $entidade AND t.tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' AND t.estado IN ('CONCLUIDA', 'FALHA_DEFINITIVA') AND ${MARCA}`,
    ],
  },
  {
    fato: 'pes.PESSOA_INCORPORADA',
    conflitos: [],
    instrucoes: () => [
      alteracao({ tabela: 'sol_solicitacoes', registro: 'id', campo: 'solicitante_pessoa_id', anterior: 'solicitante_pessoa_id', novo: '$fica', de: 'sol_solicitacoes', condicao: 'solicitante_pessoa_id = $entidade' }),
      `UPDATE sol_solicitacoes SET solicitante_pessoa_id = $fica, versao = versao + 1 WHERE solicitante_pessoa_id = $entidade AND ${MARCA}`,
      alteracao({ tabela: 'sol_solicitacoes', registro: 'id', campo: 'pessoa_provavel_id', anterior: 'pessoa_provavel_id', novo: '$fica', de: 'sol_solicitacoes', condicao: 'pessoa_provavel_id = $entidade' }),
      `UPDATE sol_solicitacoes SET pessoa_provavel_id = $fica, versao = versao + 1 WHERE pessoa_provavel_id = $entidade AND ${MARCA}`,
    ],
  },
];

// Pedido com partes decididas uma a uma (EXC, B4): o módulo diz a condição e
// o sol grava o evento e o estado, mantendo a escrita em sol_* neste módulo.
// Evento interno de uma parte (visível só à equipe); o estado não muda.
export const eventoInterno = (detalhe) => `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, detalhe, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
 SELECT id, tipo_codigo, 'ESTADO_ALTERADO', ${INSTANTE}, estado_codigo, estado_codigo, ${detalhe}, versao + 1, ${ATOR}, $exec, 0 FROM sol_solicitacoes WHERE id = $entidade AND ${MARCA}`;
// Troca de estado só quando a condição vale; a versão sobe sempre.
export function mudancaCondicional({ de, para, condicao = '1' }) {
  return [
    alteracao({ tabela: 'sol_solicitacoes', registro: '$entidade', campo: 'estado_codigo', anterior: 'estado_codigo', novo: `'${para}'`, de: 'sol_solicitacoes', condicao: `id = $entidade AND estado_codigo = '${de}' AND ${condicao}` }),
    `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
 SELECT id, tipo_codigo, 'ESTADO_ALTERADO', ${INSTANTE}, estado_codigo, '${para}', versao + 1, ${ATOR}, $exec, 1 FROM sol_solicitacoes WHERE id = $entidade AND estado_codigo = '${de}' AND ${condicao} AND ${MARCA}`,
    `UPDATE sol_solicitacoes SET estado_alterado_em = CASE WHEN estado_codigo = '${de}' AND ${condicao} THEN ${INSTANTE} ELSE estado_alterado_em END,
      encerrado_em = CASE WHEN estado_codigo = '${de}' AND ${condicao} THEN CASE WHEN (SELECT classe FROM sol_estados WHERE tipo_codigo = sol_solicitacoes.tipo_codigo AND codigo = '${para}') = 'ENCERRADA' THEN ${INSTANTE} ELSE NULL END ELSE encerrado_em END,
      estado_codigo = CASE WHEN estado_codigo = '${de}' AND ${condicao} THEN '${para}' ELSE estado_codigo END,
      versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
  ];
}
