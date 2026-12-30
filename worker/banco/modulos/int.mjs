// Módulo int (Integrações). Toda tarefa no Google nasce no mesmo batch do
// fato (INT-R01), pelas instruções daqui, chamadas pelo módulo que pede.
// Pacote P3 (D-045, mandato 09): a reserva e a conclusão das tarefas pelo
// adaptador, com a reserva da I-4 (ADR-B006; INTEGRACOES_GOOGLE.md, seção 3):
//   - cada reserva tem um identificador novo (reserva_id), gravado na tarefa
//     e na tentativa; o fim da reserva é o instante da decisão, lido do
//     relógio do banco, mais int_tipos_tarefa.reserva_segundos;
//   - a conclusão só vale para a reserva ativa e ainda vigente no instante
//     da decisão (fim exclusivo); a resposta atrasada de uma reserva vencida
//     ou substituída é CONFLITO, e nada muda;
//   - reserva vencida volta à fila, menos no e-mail: o envio sem confirmação
//     vira ENVIO_INCERTO e só a equipe decide reenviar (INT-R05);
//   - o desfecho INCERTO devolvido pelo adaptador tem o mesmo efeito no
//     e-mail e é reprocessável nos tipos idempotentes;
//   - o efeito no módulo que pediu a tarefa vem no mesmo batch, pelas reações
//     ao fato int.TAREFA_CONCLUIDA (ARQUITETURA.md, seção 4, R5).
// A reconciliação diária registra divergências; não corrige nada sozinha.
import { MARCA, INSTANTE, RELOGIO_DO_BANCO } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import { ehUuid } from '../uuid.mjs';
import { reacoesDe } from '../catalogo.mjs';
import { pessoaDoEmailAtual } from '../pessoas-regras.mjs';
import { avisosSemAlcance, EMAIL_PARADO_HA_UM_DIA } from './ate/avisos.mjs';

export const MODULO = 'int';
// TRT-R09/S-01: contato declarado não autoriza um destinatário. O cadastro
// atual da mesma pessoa é conferido no próprio batch, sem limitar domínio.
export const copiaDaMensagem = () => [`INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id) SELECT $mensagem, $email_contato, 'CC', NULL WHERE lower($email_contato) <> (SELECT lower(email_login) FROM ace_identidades WHERE id = $conta)
  AND ${pessoaDoEmailAtual('lower($email_contato)')} = (SELECT pessoa_id FROM ace_identidades WHERE id = $conta) AND ${MARCA}`];
export const FATO_CONCLUSAO = 'int.TAREFA_CONCLUIDA';
export const GMAIL = 'GMAIL.MENSAGEM.ENVIAR';
export const LIMITE_RESERVA = 10;
const RESULTADOS = new Set(['SUCESSO', 'FALHA_REPROCESSAVEL', 'FALHA_DEFINITIVA', 'INCERTO']);
const CODIGO_ERRO = /^[A-Z0-9_]{1,60}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mais = (base, segundosSql) => `strftime('%Y-%m-%dT%H:%M:%fZ', ${base}, '+' || (${segundosSql}) || ' seconds')`;
// UUID gerado no SQL (forma da CL-3, versão 4), para linhas que uma consulta cria.
export const UUID_SQL = "(lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))), 2) || '-' || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(lower(hex(randomblob(2))), 2) || '-' || lower(hex(randomblob(6))))";

// Mensagem pronta e a tarefa de envio, presas à marca. destinatario é SQL
// que devolve (endereco, pessoa_id) numa linha; assunto e corpo são
// SQL (por padrão, os parâmetros $assunto e $corpo). Recibos saem sem
// "responder para" (INT-R02).
export function instrucoesDeMensagem({ modulo, finalidade, destinatario, entidadeTabela = 'int_mensagens', assunto = '$assunto', corpo = '$corpo', tarefa = '$tarefa', mensagem = '$mensagem', responder = 'NULL', condicao = '1' }) {
  return [
    `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, disponivel_em, criada_em)
      SELECT ${tarefa}, 'GMAIL.MENSAGEM.ENVIAR', '${modulo}', '${entidadeTabela}', ${mensagem}, 'mensagem-' || ${mensagem}, 'PENDENTE', ${INSTANTE}, ${INSTANTE} WHERE ${MARCA} AND ${condicao}`,
    `INSERT INTO int_mensagens (id, modulo_codigo, finalidade, estado, assunto, corpo_texto, responder_para, tarefa_id, criada_em)
      SELECT ${mensagem}, '${modulo}', '${finalidade}', 'PRONTA', ${assunto}, ${corpo}, ${responder}, ${tarefa}, ${INSTANTE} WHERE ${MARCA} AND ${condicao}`,
    `INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id)
      SELECT ${mensagem}, d.endereco, 'PARA', d.pessoa_id FROM (${destinatario}) AS d WHERE ${MARCA} AND ${condicao}`,
  ];
}
// Uma mensagem por linha de uma consulta (Chamados, etapa 2). de: SELECT com
// chave, endereco, pessoa_id, assunto, corpo e html, e mais o que o módulo usar
// em ligar. A chave é a intenção: a mesma nunca cria outra mensagem. ligar é a
// última instrução: a que registra a mensagem no módulo, com l (a linha) e
// t.entidade_id (a mensagem).
export function mensagensDe({ modulo, finalidade, de, disponivel = INSTANTE, ligar = null }) {
  const CRIADA = `(${de}) AS l JOIN int_tarefas AS t ON t.chave_deduplicacao = l.chave AND t.criada_em = ${INSTANTE} AND t.modulo_codigo = '${modulo}'`;
  return [
    `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, disponivel_em, criada_em)
      SELECT ${UUID_SQL}, 'GMAIL.MENSAGEM.ENVIAR', '${modulo}', 'int_mensagens', ${UUID_SQL}, l.chave, 'PENDENTE', ${disponivel}, ${INSTANTE} FROM (${de}) AS l
      WHERE ${MARCA} AND l.endereco IS NOT NULL AND NOT EXISTS (SELECT 1 FROM int_tarefas AS j WHERE j.chave_deduplicacao = l.chave)`,
    `INSERT INTO int_mensagens (id, modulo_codigo, finalidade, estado, assunto, corpo_texto, corpo_html, tarefa_id, criada_em)
      SELECT t.entidade_id, '${modulo}', '${finalidade}', 'PRONTA', l.assunto, l.corpo, l.html, t.id, ${INSTANTE} FROM ${CRIADA} WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM int_mensagens AS j WHERE j.id = t.entidade_id)`,
    `INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id)
      SELECT t.entidade_id, l.endereco, 'PARA', l.pessoa_id FROM ${CRIADA} WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM int_mensagem_destinatarios AS j WHERE j.mensagem_id = t.entidade_id)`,
    ...(ligar ? [ligar(CRIADA)] : []),
  ];
}
// Aviso da equipe (não é recibo): "responder para" opcional ($responder,
// NULL deixa sem) e cópia a um segundo endereço, dado por SQL que devolve
// uma coluna endereco (ou nenhuma linha).
export const responderParaDaMensagem = () => [`UPDATE int_mensagens SET responder_para = $responder WHERE id = $mensagem AND $responder IS NOT NULL AND ${MARCA}`];
export const copiaDaMensagemPor = (enderecoSql) => [`INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id) SELECT $mensagem, c.endereco, 'CC', NULL FROM (${enderecoSql}) AS c WHERE ${MARCA}`];
// O que falhou volta para a fila por decisão de uma pessoa. Envio incerto pode
// ter saído: só com confirmação ($confirmar). tarefa: SQL da tarefa, conferida
// na guarda de quem chama; tarefa concluída nunca volta.
export const REENVIO_CONFIRMADO = (tarefa) => ['reenvio_confirmado', 'REENVIO_NAO_CONFIRMADO', `($confirmar = 1 OR NOT EXISTS (SELECT 1 FROM int_tarefas WHERE id = ${tarefa} AND erro_codigo = 'ENVIO_INCERTO'))`];
export const porDeNovoNaFila = (tarefa) => [
  alteracao({ tabela: 'int_tarefas', registro: 'id', campo: 'estado', anterior: 'estado', novo: "'PENDENTE'", de: 'int_tarefas', condicao: `id = ${tarefa}` }),
  `UPDATE int_mensagens SET estado = 'PRONTA', versao = versao + 1 WHERE tarefa_id = ${tarefa} AND estado IN ('ENVIO_INCERTO', 'FALHOU') AND ${MARCA}`,
  `UPDATE int_tarefas SET estado = 'PENDENTE', disponivel_em = ${INSTANTE}, concluida_em = NULL, tentativas = 0,
        payload_json = CASE WHEN erro_codigo = 'ENVIO_INCERTO' THEN json_set(coalesce(payload_json, '{}'), '$.reenvio_autorizado', json('true')) ELSE ${semReenvio} END,
        erro_codigo = NULL, erro_mensagem = NULL, versao = versao + 1
      WHERE id = ${tarefa} AND ${MARCA}`,
];
// Cancelamento motivado pelo domínio antes de o adaptador reservar a tarefa.
// Tarefa em execução precisa ser concluída antes (guarda no domínio).
export function cancelarTarefas(tarefas,codigo='PROCESSO_CANCELADO'){return [
 `UPDATE int_mensagens SET estado='CANCELADA' WHERE tarefa_id IN(${tarefas}) AND estado IN ('RASCUNHO','PRONTA') AND ${MARCA}`,
 `UPDATE int_tarefas SET estado='CANCELADA',concluida_em=${INSTANTE},erro_codigo='${codigo}',erro_mensagem='Cancelamento motivado pela equipe.' WHERE id IN(${tarefas}) AND estado IN ('PENDENTE','FALHA_REPROCESSAVEL') AND ${MARCA}`,
];}
// Tarefa de outro tipo, presa à marca. A chave de deduplicação é a intenção
// (INTEGRACOES_GOOGLE.md, seção 4): repetir o fato não cria outra tarefa.
export function instrucoesDeTarefa({ id = '$tarefa', tipo, modulo, entidadeTabela, entidadeId = '$entidade', chave, payload = 'NULL', condicao = '', de = '' }) {
  return `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, payload_json, disponivel_em, criada_em)
      SELECT ${id}, '${tipo}', '${modulo}', '${entidadeTabela}', ${entidadeId}, ${chave}, 'PENDENTE', ${payload}, ${INSTANTE}, ${INSTANTE}${de?' FROM '+de:''}
      WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM int_tarefas WHERE chave_deduplicacao = ${chave})${condicao ? ` AND ${condicao}` : ''}`;
}

// Tarefa que a reserva pode tomar no instante t: na fila e disponível, ou em
// execução com a reserva vencida (fim exclusivo: no instante exato do fim já
// venceu).
const reservavel = (t) => `((estado IN ('PENDENTE', 'FALHA_REPROCESSAVEL') AND disponivel_em <= ${t}) OR (estado = 'EM_EXECUCAO' AND reservada_ate <= ${t}))`;
const TIPO_DO_CLIENTE = "tipo_codigo IN (SELECT ct.tipo_codigo FROM int_cliente_tipos AS ct JOIN int_tipos_tarefa AS tt ON tt.codigo = ct.tipo_codigo AND tt.ativo = 1 WHERE ct.cliente_codigo = $cliente)";
const MAXIMO = '(SELECT max_tentativas FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo)';
const VENCIDA = (i) => `id = $t${i} AND versao = $v${i} AND estado = 'EM_EXECUCAO' AND reservada_ate <= ${INSTANTE}`;

// AVI-R07. O mesmo SELECT decide a autorização e a idade. Um único parâmetro
// JSON para o lote. Só devolvemos pares da entrada, nunca conteúdo da mensagem.
export async function conferirMarcas(db, cliente, conta, pedido) {
  const { marcas, execucao_id } = pedido;
  const invalido = { erro: 'MARCAS_INVALIDAS' };
  if (Object.keys(pedido).length !== 3 || !ehUuid(execucao_id) || !Array.isArray(marcas) || !marcas.length || marcas.length > 500) return invalido;
  const vistos = new Set();
  for (const m of marcas) {
    if (!m || Object.keys(m).length !== 2 || typeof m.chave !== 'string' || !m.chave.startsWith('gradip_msg_') ||
        !ehUuid(m.chave.slice(11)) || vistos.has(m.chave) || typeof m.valor !== 'string' || !/^ENVIADA:[A-Za-z0-9_-]{1,200}$/.test(m.valor)) return invalido;
    vistos.add(m.chave);
  }
  const { linhas } = await todas(db, `
    SELECT i.key AS posicao, t.id IS NOT NULL AS confirmada FROM int_clientes c
    JOIN int_cliente_tipos ct ON ct.cliente_codigo = c.codigo
    JOIN int_tipos_tarefa tt ON tt.codigo = ct.tipo_codigo AND tt.ativo = 1
    JOIN json_each($lote) i
    LEFT JOIN int_mensagens m ON m.id = substr(json_extract(i.value, '$.chave'), 12)
      AND m.estado = 'ENVIADA' AND 'ENVIADA:' || m.gmail_mensagem_id = json_extract(i.value, '$.valor')
      AND strftime('%Y-%m-%dT%H:%M:%fZ', m.enviada_em, '+0 days') = m.enviada_em
      AND m.enviada_em < strftime('%Y-%m-%dT%H:%M:%fZ', ${RELOGIO_DO_BANCO}, '-35 days')
    LEFT JOIN int_tarefas t ON t.id = m.tarefa_id AND t.tipo_codigo = tt.codigo
      AND t.entidade_id = m.id AND t.estado = 'CONCLUIDA'
    WHERE c.codigo = $cliente AND c.ativo = 1 AND c.conta_execucao = $conta AND tt.codigo = '${GMAIL}'`,
    { cliente, conta, lote: JSON.stringify(marcas) });
  if (!linhas.length) return { erro: 'CLIENTE_NAO_AUTORIZADO' };
  return { confirmadas: linhas.filter(r => r.confirmada === 1).map(r => marcas[r.posicao]) };
}

// Candidatas, com a hora do Worker (checagem prévia); o batch confere tudo
// de novo no instante da decisão.
export async function candidatas(db, cliente, agora, limite = LIMITE_RESERVA) {
  return (await todas(db, `SELECT id, versao, tipo_codigo FROM int_tarefas WHERE ${reservavel('$agora')} AND ${TIPO_DO_CLIENTE} ORDER BY disponivel_em, id LIMIT $limite`, { agora, cliente, limite })).linhas;
}

// O que o adaptador recebe de cada tarefa reservada: parâmetros, sem segredo.
export async function reservadas(db, reservas) {
  if (!reservas.length) return [];
  const marcas = reservas.map((_, i) => `$r${i}`).join(', ');
  const valores = Object.fromEntries(reservas.map((r, i) => [`r${i}`, r]));
  const tarefas = (await todas(db, `SELECT id, tipo_codigo, reserva_id, reservada_ate, tentativas, payload_json FROM int_tarefas WHERE reserva_id IN (${marcas}) ORDER BY disponivel_em, id`, valores)).linhas;
  for (const t of tarefas) {
    t.payload = t.payload_json ? JSON.parse(t.payload_json) : {}; delete t.payload_json;
    if (t.tipo_codigo === GMAIL) {
      const m = (await todas(db, 'SELECT id, assunto, corpo_texto, corpo_html, responder_para, estado FROM int_mensagens WHERE tarefa_id = $id', { id: t.id })).linhas[0] ?? null;
      // S-01: também protege a fila já existente e contatos removidos após
      // enfileirar. Não muda o histórico nem a política dos outros módulos.
      if (m) m.destinatarios = (await todas(db, `SELECT d.endereco, d.papel FROM int_mensagem_destinatarios AS d WHERE d.mensagem_id = $id
        AND (d.papel <> 'CC' OR NOT EXISTS (SELECT 1 FROM int_mensagens WHERE id = d.mensagem_id AND modulo_codigo = 'trt')
          OR EXISTS (SELECT 1 FROM sol_notificacoes AS n JOIN sol_solicitacoes AS s ON s.id = n.solicitacao_id
            WHERE n.mensagem_id = d.mensagem_id AND s.tipo_codigo = 'TRT' AND s.solicitante_pessoa_id = ${pessoaDoEmailAtual('lower(d.endereco)')}))
        ORDER BY d.papel, d.endereco`, { id: m.id })).linhas;
      t.mensagem = m;
    }
  }
  return tarefas;
}

// Limite do retorno (GRA-2-A1). Todo tipo segue com RETORNO_MAX, o CHECK de
// int_tarefas.resultado_json. A única exceção é o sucesso da conferência da
// reconciliação, que devolve uma diferença por item da página (até 100 por
// dia): com 41 ou mais, o retorno passa de 4000 e a página nunca concluía.
// A exceção tem duas camadas:
//   - aqui, antes do batch, só a forma: chaves exatas, códigos e tabelas
//     conhecidos, sem item repetido e no máximo RETORNO_MAX_CONFERENCIA;
//   - no batch (pré-condição retorno_no_limite_do_tipo), a decisão: o tipo
//     real da tarefa no D1 é a conferência, a reserva é a ativa e vigente do
//     cliente, conferidos é o tamanho da página gravada e cada diferença é um
//     item dessa página. A aparência do JSON sozinha não abre a exceção.
// O retorno grande não vai para resultado_json: a tarefa guarda um resumo
// (contagens) e cada diferença vira int_divergencias no mesmo batch.
const RETORNO_MAX = 4000;
const RETORNO_MAX_CONFERENCIA = 20000; // o mesmo limite de payload_json, de onde vêm os itens
const CONFERENCIA = 'DRIVE.CONFERENCIA.EXECUTAR';
const CODIGOS_DIFERENCA = new Map([
  ['doc_documentos', ['ARQUIVO_AUSENTE', 'ARQUIVO_NA_LIXEIRA', 'ARQUIVO_FORA_DO_LUGAR']],
  ['doc_pastas', ['PASTA_AUSENTE', 'PASTA_NA_LIXEIRA', 'PASTA_FORA_DO_LUGAR']],
]);
const listaSql = (xs) => xs.map((x) => `'${x}'`).join(', ');
const TODOS_OS_CODIGOS = listaSql([...CODIGOS_DIFERENCA.values()].flat());
function formaDaConferencia(r) {
  if (Object.keys(r).sort().join(',') !== 'conferidos,diferencas') return false;
  if (!Number.isInteger(r.conferidos) || r.conferidos < 1 || !Array.isArray(r.diferencas) || r.diferencas.length < 1 || r.diferencas.length > r.conferidos) return false;
  const vistos = new Set();
  for (const x of r.diferencas) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== 3) return false;
    if (!CODIGOS_DIFERENCA.get(x.tabela)?.includes(x.codigo) || typeof x.id !== 'string' || x.id.length < 1 || x.id.length > 64) return false;
    const chave = `${x.tabela}/${x.id}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
  }
  return true;
}
function retornoValido(r) {
  if (typeof r !== 'object' || Array.isArray(r)) return false;
  const n = JSON.stringify(r).length;
  return n <= RETORNO_MAX || (n <= RETORNO_MAX_CONFERENCIA && formaDaConferencia(r));
}
// Pré-condição do batch: retorno até RETORNO_MAX, ou a conferência presa à
// tarefa gravada (tipo, reserva, cliente e página do payload).
const diferencaNaPagina = `EXISTS (SELECT 1 FROM json_each(t.payload_json, '$.itens') AS i WHERE json_extract(i.value, '$.tabela') = json_extract(d.value, '$.tabela') AND json_extract(i.value, '$.id') = json_extract(d.value, '$.id'))`;
const codigoDaTabela = [...CODIGOS_DIFERENCA].map(([tabela, codigos]) => `(json_extract(d.value, '$.tabela') = '${tabela}' AND json_extract(d.value, '$.codigo') IN (${listaSql(codigos)}))`).join(' OR ');
const RETORNO_NO_LIMITE_DO_TIPO = `($retorno IS NULL OR length($retorno) <= ${RETORNO_MAX} OR EXISTS (SELECT 1 FROM int_tarefas AS t
        WHERE t.id = $entidade AND t.tipo_codigo = '${CONFERENCIA}' AND t.modulo_codigo = 'int' AND t.entidade_tabela = 'int_tarefas'
          AND t.estado = 'EM_EXECUCAO' AND t.reserva_id = $reserva AND t.reservada_por = $cliente AND ${INSTANTE} < t.reservada_ate
          AND EXISTS (SELECT 1 FROM int_cliente_tipos WHERE cliente_codigo = $cliente AND tipo_codigo = t.tipo_codigo)
          AND $resultado = 'SUCESSO' AND length($retorno) <= ${RETORNO_MAX_CONFERENCIA}
          AND json_type($retorno, '$.conferidos') = 'integer' AND json_extract($retorno, '$.conferidos') = json_array_length(t.payload_json, '$.itens')
          AND json_array_length($retorno, '$.diferencas') BETWEEN 1 AND json_array_length(t.payload_json, '$.itens')
          AND (SELECT count(DISTINCT json_extract(d.value, '$.tabela') || '/' || json_extract(d.value, '$.id')) FROM json_each($retorno, '$.diferencas') AS d) = json_array_length($retorno, '$.diferencas')
          AND NOT EXISTS (SELECT 1 FROM json_each($retorno, '$.diferencas') AS d WHERE NOT (${codigoDaTabela}) OR NOT ${diferencaNaPagina})))`;
// O que fica em resultado_json: o retorno inteiro até RETORNO_MAX; acima, só
// na conferência (a pré-condição garante), o resumo. Outro tipo acima do
// limite gravaria o retorno inteiro e o CHECK da coluna desfaria o batch.
const RESULTADO_GRAVADO = `CASE WHEN $retorno IS NOT NULL AND length($retorno) > ${RETORNO_MAX} AND tipo_codigo = '${CONFERENCIA}'
          THEN json_object('conferidos', json_extract($retorno, '$.conferidos'), 'diferencas_total', json_array_length($retorno, '$.diferencas'), 'diferencas_em', 'int_divergencias', 'resumido', 1)
          ELSE $retorno END`;

// I-2 (auditoria de 07/12): o id do Drive devolvido pelo adaptador entra no
// banco e volta em payloads e links; tem a mesma forma que doc.mjs e o
// adaptador já exigem, conferida aqui também (defesa em profundidade).
const ID_DRIVE = /^[A-Za-z0-9_-]{10,200}$/;
const IDS_DRIVE_DO_RETORNO = ['drive_pasta_id', 'drive_arquivo_id'];
function validarConclusao(d) {
  if (!RESULTADOS.has(d.resultado)) return { motivo: 'CAMPO_INVALIDO', campo: 'resultado' };
  if (d.retorno !== undefined && d.retorno !== null && !retornoValido(d.retorno)) return { motivo: 'CAMPO_INVALIDO', campo: 'retorno' };
  for (const campo of IDS_DRIVE_DO_RETORNO) {
    if (d.retorno?.[campo] !== undefined && !(typeof d.retorno[campo] === 'string' && ID_DRIVE.test(d.retorno[campo]))) return { motivo: 'CAMPO_INVALIDO', campo: `retorno.${campo}` };
  }
  if (d.erro !== undefined && d.erro !== null) {
    if (typeof d.erro !== 'object' || !CODIGO_ERRO.test(d.erro.codigo ?? '')) return { motivo: 'CAMPO_INVALIDO', campo: 'erro.codigo' };
    if (d.erro.mensagem !== undefined && !(typeof d.erro.mensagem === 'string' && d.erro.mensagem.length <= 500)) return { motivo: 'CAMPO_INVALIDO', campo: 'erro.mensagem' };
  }
  if (d.resultado !== 'SUCESSO' && !d.erro) return { motivo: 'CAMPO_INVALIDO', campo: 'erro' };
  return null;
}
// O retorno de sucesso de cada tipo traz o que a reação grava.
const RETORNO_EXIGIDO = { 'DRIVE.PASTA.CRIAR': ['drive_pasta_id'], 'DRIVE.ARQUIVO.ENVIAR': ['drive_arquivo_id', 'sha256'], 'DRIVE.ARQUIVO.MOVER': ['drive_pasta_id'], 'DOCS.DOCUMENTO.GERAR': ['drive_arquivo_id'], 'GMAIL.MENSAGEM.ENVIAR': [], 'AUD.ANCORA.EXPORTAR': ['evento_seq', 'hash'], 'DRIVE.CONFERENCIA.EXECUTAR': ['diferencas'] };
const retornoCompleto = `($resultado <> 'SUCESSO' OR CASE (SELECT tipo_codigo FROM int_tarefas WHERE id = $entidade) ${Object.entries(RETORNO_EXIGIDO).filter(([, c]) => c.length).map(([tipo, campos]) => `WHEN '${tipo}' THEN ${campos.map((c) => `json_type($retorno, '$.${c}') IS NOT NULL`).join(' AND ')}`).join(' ')} ELSE 1 END)`;

// INT-R05. A confirmação humana vale para uma tentativa, inclusive se a
// reserva vencer sem callback. Não deixar o sinal armado para um retry.
const semReenvio = `CASE WHEN tipo_codigo = '${GMAIL}' AND json_type(payload_json, '$.reenvio_autorizado') IS NOT NULL
  THEN json_remove(payload_json, '$.reenvio_autorizado') ELSE payload_json END`;

export const operacoes = [
  {
    // Reserva de até LIMITE_RESERVA tarefas num batch. Cada candidata tem as
    // próprias condições: a que outro ciclo reservou antes (versão mudou) não
    // muda e não volta ao adaptador (disputa de reservas).
    codigo: 'INT.TAREFA.RESERVAR', natureza: 'INTEGRACAO', exige: 'SISTEMA', chamador: 'adaptador', entidade: null,
    validar(d) {
      if (!Array.isArray(d.candidatas) || d.candidatas.length < 1 || d.candidatas.length > LIMITE_RESERVA) return { motivo: 'CAMPO_INVALIDO', campo: 'candidatas' };
      if (!Array.isArray(d.reservas) || d.reservas.length !== d.candidatas.length || !d.reservas.every(ehUuid) || new Set(d.reservas).size !== d.reservas.length) return { motivo: 'CAMPO_INVALIDO', campo: 'reservas' };
      if (!d.candidatas.every((c) => ehUuid(c?.id) && Number.isInteger(c.versao))) return { motivo: 'CAMPO_INVALIDO', campo: 'candidatas' };
      return null;
    },
    montar: ({ dados }) => {
      const params = {}; const antesDoEvento = [];
      dados.candidatas.forEach((c, i) => {
        Object.assign(params, { [`t${i}`]: c.id, [`v${i}`]: c.versao, [`r${i}`]: dados.reservas[i] });
        antesDoEvento.push(
          // A tentativa da reserva vencida termina como RESERVA_VENCIDA.
          `UPDATE int_tentativas SET terminada_em = ${INSTANTE}, resultado = 'RESERVA_VENCIDA', erro_codigo = 'RESERVA_VENCIDA'
      WHERE tarefa_id = $t${i} AND resultado IS NULL AND EXISTS (SELECT 1 FROM int_tarefas WHERE ${VENCIDA(i)}) AND ${MARCA}`,
          // E-mail com a reserva vencida: envio sem confirmação, nunca reenviado sozinho (INT-R05).
          `UPDATE int_mensagens SET estado = 'ENVIO_INCERTO', versao = versao + 1
      WHERE tarefa_id = $t${i} AND estado = 'PRONTA' AND EXISTS (SELECT 1 FROM int_tarefas WHERE ${VENCIDA(i)} AND tipo_codigo = '${GMAIL}') AND ${MARCA}`,
          `UPDATE int_tarefas SET estado = 'FALHA_DEFINITIVA', erro_codigo = CASE WHEN tipo_codigo = '${GMAIL}' THEN 'ENVIO_INCERTO' ELSE 'TENTATIVAS_ESGOTADAS' END, erro_mensagem = NULL,
        concluida_em = ${INSTANTE}, payload_json = ${semReenvio}, reservada_por = NULL, reservada_ate = NULL, reserva_id = NULL, versao = versao + 1
      WHERE ${VENCIDA(i)} AND (tipo_codigo = '${GMAIL}' OR tentativas >= ${MAXIMO}) AND ${MARCA}`,
          // A reserva, com o identificador novo e o prazo pelo relógio do banco.
          // tentativas conta desde o último reprocessamento (limite do tipo);
          // o número da tentativa em int_tentativas segue o histórico inteiro.
          `UPDATE int_tarefas SET estado = 'EM_EXECUCAO', reservada_por = $cliente, reserva_id = $r${i},
        reservada_ate = ${mais(INSTANTE, '(SELECT reserva_segundos FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo)')},
        tentativas = tentativas + 1, versao = versao + 1
      WHERE id = $t${i} AND versao = $v${i} AND ${reservavel(INSTANTE)} AND tentativas < ${MAXIMO} AND ${TIPO_DO_CLIENTE} AND ${MARCA}`,
          `INSERT INTO int_tentativas (tarefa_id, numero, cliente_codigo, iniciada_em, reserva_id)
      SELECT id, (SELECT coalesce(max(numero), 0) + 1 FROM int_tentativas WHERE tarefa_id = $t${i}), $cliente, ${INSTANTE}, reserva_id FROM int_tarefas WHERE id = $t${i} AND reserva_id = $r${i} AND ${MARCA}`,
        );
      });
      const lista = dados.candidatas.map((_, i) => `$r${i}`).join(', ');
      // Aviso à equipe para quem já não alcança o pedido: cancelado antes da
      // reserva, para não virar falha nem envio incerto (AVI-R11).
      antesDoEvento.unshift(...cancelarTarefas(avisosSemAlcance(dados.candidatas.map((_, i) => `$t${i}`).join(', ')), 'PESSOA_SEM_ALCANCE'));
      return { params, antesDoEvento, escritas: [], detalheSucesso: `json_object('candidatas', ${dados.candidatas.length}, 'reservadas', (SELECT count(*) FROM int_tarefas WHERE reserva_id IN (${lista})))` };
    },
  },
  {
    codigo: 'INT.TAREFA.CONCLUIR', natureza: 'INTEGRACAO', exige: 'SISTEMA', chamador: 'adaptador', entidade: 'int_tarefas',
    uuids: ['tarefa_id', 'reserva_id'], entidadeId: (d) => d.tarefa_id,
    // O tipo da tarefa precisa estar entre os do cliente (menor privilégio).
    autorizacao: [['cliente_com_o_tipo', 'TIPO_NAO_PERMITIDO_AO_CLIENTE', () => 'NOT EXISTS (SELECT 1 FROM int_tarefas WHERE id = $entidade AND tipo_codigo NOT IN (SELECT tipo_codigo FROM int_cliente_tipos WHERE cliente_codigo = $cliente))']],
    validar: validarConclusao,
    montar: async ({ dados, db, extras }) => {
      const tarefa = (await todas(db, 'SELECT tipo_codigo FROM int_tarefas WHERE id = $id', { id: dados.tarefa_id })).linhas[0];
      const gmail = tarefa?.tipo_codigo === GMAIL;
      // Efeito do resultado: o desfecho incerto de um e-mail não volta à fila.
      const efeito = dados.resultado === 'SUCESSO' ? 'CONCLUIDA' : dados.resultado === 'INCERTO' ? (gmail ? 'INCERTO' : 'FALHA_REPROCESSAVEL') : dados.resultado;
      const definitiva = `($efeito IN ('FALHA_DEFINITIVA', 'INCERTO') OR ($efeito = 'FALHA_REPROCESSAVEL' AND tentativas >= ${MAXIMO}))`;
      const reacoes = reacoesDe(FATO_CONCLUSAO, extras);
      return {
        params: { reserva: dados.reserva_id, resultado: dados.resultado, efeito, retorno: dados.retorno ? JSON.stringify(dados.retorno) : null, erro_codigo: dados.erro?.codigo ?? null, erro_mensagem: dados.erro?.mensagem ?? null },
        precondicao: [
          ['reserva_ativa', 'RESERVA_DIVERGENTE', "EXISTS (SELECT 1 FROM int_tarefas WHERE id = $entidade AND estado = 'EM_EXECUCAO' AND reserva_id = $reserva AND reservada_por = $cliente)"],
          ['reserva_vigente', 'RESERVA_VENCIDA', `EXISTS (SELECT 1 FROM int_tarefas WHERE id = $entidade AND reserva_id = $reserva AND ${INSTANTE} < reservada_ate)`],
          ['retorno_completo', 'RETORNO_INCOMPLETO', retornoCompleto],
          ['pdf_com_resumo','RETORNO_PDF_INCOMPLETO',`($efeito<>'CONCLUIDA' OR NOT EXISTS(SELECT 1 FROM int_tarefas WHERE id=$entidade AND tipo_codigo='DOCS.DOCUMENTO.GERAR' AND json_extract(payload_json,'$.formato_saida')='PDF') OR
           (json_type($retorno,'$.sha256')='text' AND length(json_extract($retorno,'$.sha256'))=64 AND json_extract($retorno,'$.sha256') NOT GLOB '*[^0-9a-f]*' AND json_type($retorno,'$.tamanho_bytes')='integer' AND json_extract($retorno,'$.tamanho_bytes') BETWEEN 1 AND 10485760))`],
          ['retorno_no_limite_do_tipo', 'RETORNO_ACIMA_DO_LIMITE', RETORNO_NO_LIMITE_DO_TIPO],
        ],
        detalheSucesso: "json_object('resultado', $resultado, 'efeito', $efeito)",
        escritas: [
          `UPDATE int_tentativas SET terminada_em = ${INSTANTE}, resultado = CASE $efeito WHEN 'CONCLUIDA' THEN 'SUCESSO' WHEN 'FALHA_REPROCESSAVEL' THEN 'FALHA_REPROCESSAVEL' ELSE 'FALHA_DEFINITIVA' END,
        erro_codigo = CASE WHEN $efeito = 'CONCLUIDA' THEN NULL WHEN $resultado = 'INCERTO' THEN '${gmail ? 'ENVIO_INCERTO' : 'DESFECHO_INCERTO'}' ELSE $erro_codigo END, erro_mensagem = $erro_mensagem
      WHERE reserva_id = $reserva AND resultado IS NULL AND ${MARCA}`,
          // Estado da mensagem antes da tarefa, que ainda tem as tentativas da reserva.
          ...(gmail ? [`UPDATE int_mensagens SET estado = CASE WHEN $efeito = 'CONCLUIDA' THEN 'ENVIADA' WHEN $efeito = 'INCERTO' THEN 'ENVIO_INCERTO'
          WHEN (SELECT ${definitiva} FROM int_tarefas WHERE id = $entidade) THEN 'FALHOU' ELSE 'PRONTA' END,
        enviada_em = CASE WHEN $efeito = 'CONCLUIDA' THEN ${INSTANTE} END, gmail_mensagem_id = CASE WHEN $efeito = 'CONCLUIDA' THEN json_extract($retorno, '$.gmail_mensagem_id') ELSE gmail_mensagem_id END, versao = versao + 1
      WHERE tarefa_id = $entidade AND estado IN ('PRONTA', 'ENVIO_INCERTO') AND ${MARCA}`] : []),
          alteracao({ tabela: 'int_tarefas', registro: '$entidade', campo: 'estado', anterior: 'estado', novo: `CASE WHEN $efeito = 'CONCLUIDA' THEN 'CONCLUIDA' WHEN ${definitiva} THEN 'FALHA_DEFINITIVA' ELSE 'FALHA_REPROCESSAVEL' END`, de: 'int_tarefas', condicao: 'id = $entidade' }),
          `UPDATE int_tarefas SET
        estado = CASE WHEN $efeito = 'CONCLUIDA' THEN 'CONCLUIDA' WHEN ${definitiva} THEN 'FALHA_DEFINITIVA' ELSE 'FALHA_REPROCESSAVEL' END,
        concluida_em = CASE WHEN $efeito = 'CONCLUIDA' OR ${definitiva} THEN ${INSTANTE} END,
        disponivel_em = CASE WHEN $efeito = 'CONCLUIDA' OR ${definitiva} THEN disponivel_em ELSE ${mais(INSTANTE, '60 * (1 << min(tentativas - 1, 6))')} END,
        resultado_json = CASE WHEN $efeito = 'CONCLUIDA' THEN ${RESULTADO_GRAVADO} ELSE resultado_json END,
        erro_codigo = CASE WHEN $efeito = 'CONCLUIDA' THEN NULL WHEN $resultado = 'INCERTO' THEN '${gmail ? 'ENVIO_INCERTO' : 'DESFECHO_INCERTO'}' ELSE $erro_codigo END,
        erro_mensagem = CASE WHEN $efeito = 'CONCLUIDA' THEN NULL ELSE $erro_mensagem END,
        payload_json = ${semReenvio}, reservada_por = NULL, reservada_ate = NULL, reserva_id = NULL, versao = versao + 1
      WHERE id = $entidade AND reserva_id = $reserva AND ${MARCA}`,
          // Conferência da reconciliação: cada diferença devolvida vira
          // divergência, sem repetir a que já está aberta (seção 8) nem a
          // repetida dentro do mesmo retorno (DISTINCT: o INSERT não enxerga
          // as linhas que ele mesmo grava). Lê o retorno inteiro, também
          // quando resultado_json guarda só o resumo (GRA-2-A1).
          `INSERT INTO int_divergencias (id, codigo, modulo_codigo, entidade_tabela, entidade_id, descricao, detectada_em, estado)
      SELECT ${UUID_SQL}, d.codigo, 'doc', d.tabela, d.id,
             'Conferência do Drive: ' || d.codigo || ' (página ' || $entidade || ').', ${INSTANTE}, 'ABERTA'
      FROM int_tarefas AS t, (SELECT DISTINCT json_extract(value, '$.codigo') AS codigo, json_extract(value, '$.tabela') AS tabela, json_extract(value, '$.id') AS id
          FROM json_each(json_extract($retorno, '$.diferencas'))) AS d
      WHERE t.id = $entidade AND t.tipo_codigo = '${CONFERENCIA}' AND t.estado = 'CONCLUIDA'
        AND d.codigo IN (${TODOS_OS_CODIGOS})
        AND d.tabela IN ('doc_documentos', 'doc_pastas')
        AND NOT EXISTS (SELECT 1 FROM int_divergencias AS x WHERE x.estado = 'ABERTA' AND x.codigo = d.codigo AND x.entidade_tabela = d.tabela AND x.entidade_id = d.id)
        AND ${MARCA}`,
          ...reacoes.flatMap((r) => r.instrucoes()),
        ],
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, tipo_codigo, estado, tentativas, erro_codigo, disponivel_em, versao FROM int_tarefas WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    // A equipe devolve à fila uma tarefa em falha. No e-mail com envio
    // incerto, só com a confirmação explícita do reenvio (INT-R05), que vai
    // no payload para o adaptador saber que pode enviar de novo.
    codigo: 'INT.TAREFA.REPROCESSAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'int_tarefas', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (d.confirmar_reenvio !== undefined && typeof d.confirmar_reenvio !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'confirmar_reenvio' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, confirmar: dados.confirmar_reenvio ? 1 : 0 },
      precondicao: [
        ['tarefa_em_falha_na_versao', 'VERSAO_SUPERADA', "EXISTS (SELECT 1 FROM int_tarefas WHERE id = $entidade AND versao = $versao AND estado IN ('FALHA_DEFINITIVA', 'FALHA_REPROCESSAVEL'))"],
        REENVIO_CONFIRMADO('$entidade'),
      ],
      escritas: porDeNovoNaFila('$entidade'),
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, estado, tentativas, payload_json, versao FROM int_tarefas WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    // A conta de execução do adaptador no ambiente: o valor real nunca vai
    // para o Git (ADR-B009). Sem ela, reserva e conclusão são recusadas.
    codigo: 'INT.CLIENTE.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'int_clientes', entidadeId: (d) => d.codigo,
    conteudo: (d) => ({ ...d, conta_execucao: typeof d.conta_execucao === 'string' ? d.conta_execucao.trim().toLowerCase() : d.conta_execucao }),
    validar(d) {
      if (typeof d.codigo !== 'string' || !/^[A-Z0-9_]{3,40}$/.test(d.codigo)) return { motivo: 'CAMPO_INVALIDO', campo: 'codigo' };
      const e = typeof d.conta_execucao === 'string' ? d.conta_execucao.trim().toLowerCase() : null;
      if (!e || e.length < 6 || e.length > 254 || !EMAIL.test(e)) return { motivo: 'EMAIL_INVALIDO', campo: 'conta_execucao' };
      if (typeof d.ativo !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'ativo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { conta_nova: dados.conta_execucao.trim().toLowerCase(), ativo: dados.ativo ? 1 : 0 },
      precondicao: [['cliente_existe', 'CLIENTE_INEXISTENTE', 'EXISTS (SELECT 1 FROM int_clientes WHERE codigo = $entidade)']],
      escritas: [
        alteracao({ tabela: 'int_clientes', registro: '$entidade', campo: 'conta_execucao', anterior: 'conta_execucao', novo: '$conta_nova', de: 'int_clientes', condicao: 'codigo = $entidade AND conta_execucao IS NOT $conta_nova' }),
        alteracao({ tabela: 'int_clientes', registro: '$entidade', campo: 'ativo', anterior: 'ativo', novo: '$ativo', de: 'int_clientes', condicao: 'codigo = $entidade AND ativo <> $ativo' }),
        `UPDATE int_clientes SET conta_execucao = $conta_nova, ativo = $ativo WHERE codigo = $entidade AND ${MARCA}`,
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT codigo, ativo, conta_execucao IS NOT NULL AS configurado FROM int_clientes WHERE codigo = $id', { id })).linhas[0] ?? null,
  },
  {
    // Reconciliação diária (seção 8): uma página de conferência do Drive e as
    // divergências que o banco sozinho mostra. Nada é corrigido.
    codigo: 'INT.RECONCILIACAO.EXECUTAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: null,
    montar: ({ dados }) => {
      const divergencia = (codigo, tabela, id, descricao, de, condicao) => `INSERT INTO int_divergencias (id, codigo, modulo_codigo, entidade_tabela, entidade_id, descricao, detectada_em, estado)
      SELECT ${UUID_SQL}, '${codigo}', x.modulo, '${tabela}', x.ref, '${descricao}', ${INSTANTE}, 'ABERTA' FROM (${de}) AS x
      WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM int_divergencias AS d WHERE d.estado = 'ABERTA' AND d.codigo = '${codigo}' AND d.entidade_tabela = '${tabela}' AND d.entidade_id = x.ref)${condicao ? ` AND ${condicao}` : ''}`;
      const umDia = `strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '-1 day')`;
      const dezMinutos = `strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '-10 minutes')`;
      // Rodízio persistido (P3-B-03): o universo (documentos e pastas
      // NO_DRIVE) tem uma ordem estável, (quando, tabela, id); cada página
      // começa depois do último item da página anterior concluída, guardado em
      // payload.cobertura da última tarefa de conferência. A página que
      // alcança o fim da ordem fecha o ciclo (cobertura.fim = 1), e a do dia
      // seguinte recomeça do início, com o ciclo seguinte. O que entra
      // durante o ciclo com data posterior ao ponteiro ainda é coberto nele;
      // com data anterior, no ciclo seguinte. Cada dia confere no máximo
      // $itens itens.
      const universo = `SELECT 'doc_documentos' AS tabela, d.id, d.drive_arquivo_id AS drive_id, p.drive_pasta_id AS pasta_drive_id, coalesce(d.transferido_em, d.recebido_em, '') AS quando FROM doc_documentos AS d LEFT JOIN doc_pastas AS p ON p.id = d.pasta_id WHERE d.estado = 'NO_DRIVE'
          UNION ALL SELECT 'doc_pastas', p.id, p.drive_pasta_id, s.drive_pasta_id, coalesce(p.criada_em, '') FROM doc_pastas AS p LEFT JOIN doc_pastas AS s ON s.id = p.pasta_superior_id WHERE p.estado = 'NO_DRIVE' AND p.finalidade <> 'RAIZ'`;
      // A página só avança quando a anterior foi concluída (CONCLUIDA); se
      // ela ainda não rodou ou falhou, a do dia repete o mesmo trecho
      // (cobertura.desde), sem pular itens.
      const anterior = "SELECT payload_json AS p, estado AS e FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' AND modulo_codigo = 'int' AND entidade_tabela = 'int_tarefas' ORDER BY criada_em DESC, id DESC LIMIT 1";
      const cob = (k) => `json_extract(a.p, '$.cobertura.${k}')`;
      const fimAnterior = `coalesce(${cob('fim')}, 1)`;
      const pagina = `(WITH u AS (${universo}),
        c AS (SELECT CASE WHEN a.p IS NULL THEN 1 WHEN a.e = 'CONCLUIDA' THEN ${fimAnterior} ELSE ${cob('desde')} IS NULL END AS novo,
          CASE WHEN a.p IS NULL THEN 1 WHEN a.e = 'CONCLUIDA' AND ${fimAnterior} = 1 THEN coalesce(${cob('ciclo')}, 0) + 1 ELSE coalesce(${cob('ciclo')}, 1) END AS ciclo,
          CASE WHEN a.p IS NOT NULL AND a.e <> 'CONCLUIDA' THEN 1 ELSE 0 END AS repetida,
          CASE WHEN a.e = 'CONCLUIDA' THEN ${cob('ate.quando')} ELSE ${cob('desde.quando')} END AS q,
          CASE WHEN a.e = 'CONCLUIDA' THEN ${cob('ate.tabela')} ELSE ${cob('desde.tabela')} END AS t,
          CASE WHEN a.e = 'CONCLUIDA' THEN ${cob('ate.id')} ELSE ${cob('desde.id')} END AS i
          FROM (SELECT 1) LEFT JOIN (${anterior}) AS a ON 1 = 1),
        s AS (SELECT u.* FROM u, c WHERE c.novo = 1 OR (u.quando, u.tabela, u.id) > (c.q, c.t, c.i) ORDER BY u.quando, u.tabela, u.id LIMIT $itens),
        ult AS (SELECT quando, tabela, id FROM s ORDER BY quando DESC, tabela DESC, id DESC LIMIT 1)
        SELECT json_object(
          'itens', (SELECT json_group_array(json_object('tabela', o.tabela, 'id', o.id, 'drive_id', o.drive_id, 'pasta_drive_id', o.pasta_drive_id)) FROM (SELECT * FROM s ORDER BY quando, tabela, id) AS o),
          'cobertura', json_object('ciclo', c.ciclo, 'inicio_do_ciclo', c.novo, 'repetida', c.repetida,
            'desde', CASE WHEN c.novo = 1 THEN NULL ELSE json_object('quando', c.q, 'tabela', c.t, 'id', c.i) END,
            'ate', CASE WHEN ult.id IS NULL THEN NULL ELSE json_object('quando', ult.quando, 'tabela', ult.tabela, 'id', ult.id) END,
            'fim', CASE WHEN ult.id IS NULL OR NOT EXISTS (SELECT 1 FROM u WHERE (u.quando, u.tabela, u.id) > (ult.quando, ult.tabela, ult.id)) THEN 1 ELSE 0 END,
            'universo', (SELECT count(*) FROM u)))
        FROM c LEFT JOIN ult ON 1 = 1)`;
      return {
        params: { itens: dados.itens ?? 100, tarefa: dados.tarefa },
        antesDoEvento: [
          instrucoesDeTarefa({ tipo: 'DRIVE.CONFERENCIA.EXECUTAR', modulo: 'int', entidadeTabela: 'int_tarefas', entidadeId: '$tarefa', chave: `'conferencia-' || substr(${INSTANTE}, 1, 10)`, payload: pagina,
            condicao: "(EXISTS (SELECT 1 FROM doc_documentos WHERE estado = 'NO_DRIVE') OR EXISTS (SELECT 1 FROM doc_pastas WHERE estado = 'NO_DRIVE' AND finalidade <> 'RAIZ'))" }),
          divergencia('ENVIO_INCERTO', 'int_mensagens', 'x.ref', 'Mensagem com envio incerto há mais de um dia; só a equipe decide reenviar (INT-R05).',
            `SELECT m.id AS ref, m.modulo_codigo AS modulo FROM int_mensagens AS m JOIN int_tarefas AS t ON t.id = m.tarefa_id WHERE m.estado = 'ENVIO_INCERTO' AND t.concluida_em IS NOT NULL AND t.concluida_em < ${umDia}`),
          divergencia('TAREFA_EM_FALHA_DEFINITIVA', 'int_tarefas', 'x.ref', 'Tarefa em falha definitiva, sem reprocessamento automático.',
            "SELECT id AS ref, modulo_codigo AS modulo FROM int_tarefas WHERE estado = 'FALHA_DEFINITIVA' AND coalesce(erro_codigo, '') <> 'ENVIO_INCERTO'"),
          divergencia('RESERVA_PARADA', 'int_tarefas', 'x.ref', 'Tarefa reservada com a reserva vencida há mais de um dia (adaptador parado).',
            `SELECT id AS ref, modulo_codigo AS modulo FROM int_tarefas WHERE estado = 'EM_EXECUCAO' AND reservada_ate < ${umDia}`),
          divergencia('EMAIL_PARADO', 'int_tarefas', 'x.ref', 'E-mail na fila há mais de um dia sem ser buscado pelo adaptador (AUD-A01-02).', EMAIL_PARADO_HA_UM_DIA),
          divergencia('TRANSFERENCIA_NAO_CONCLUIDA', 'doc_documentos', 'x.ref', 'Envio direto com bilhete apresentado e vencido sem conclusão; o arquivo pode estar no Drive com a propriedade gradipDocumento (P3-B-02).',
            "SELECT d.id AS ref, 'doc' AS modulo FROM doc_documentos AS d JOIN doc_bilhetes AS b ON b.documento_id = d.id WHERE d.estado = 'FALHA_TRANSFERENCIA' AND b.usado_em IS NOT NULL AND b.concluido_em IS NULL"),
          divergencia('MARCA_SOBRANDO', 'sis_execucoes_em_curso', 'x.ref', 'Marca da unidade de trabalho que sobrou de um batch interrompido (portão G-D1-01).',
            `SELECT execucao_id AS ref, 'sis' AS modulo FROM sis_execucoes_em_curso WHERE execucao_id <> $exec AND iniciada_em < ${dezMinutos}`),
          divergencia('REFERENCIA_QUEBRADA', 'int_tarefas', 'x.ref', 'Tarefa que aponta registro inexistente na tabela de origem (MODELO_LOGICO.md, seção 2.9).',
            `SELECT t.id AS ref, t.modulo_codigo AS modulo FROM int_tarefas AS t WHERE (t.entidade_tabela = 'doc_documentos' AND NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id = t.entidade_id))
              OR (t.entidade_tabela = 'doc_pastas' AND NOT EXISTS (SELECT 1 FROM doc_pastas WHERE id = t.entidade_id))
              OR (t.entidade_tabela = 'int_mensagens' AND NOT EXISTS (SELECT 1 FROM int_mensagens WHERE id = t.entidade_id))`),
        ],
        escritas: [],
        detalheSucesso: `json_object('divergencias_novas', (SELECT count(*) FROM int_divergencias WHERE detectada_em = ${INSTANTE}), 'conferencia', (SELECT count(*) FROM int_tarefas WHERE id = $tarefa))`,
      };
    },
    validar: (d) => (ehUuid(d.tarefa) ? null : { motivo: 'UUID_INVALIDO', campo: 'tarefa' }),
  },
];

export async function tarefa(db, id) { return (await todas(db, 'SELECT * FROM int_tarefas WHERE id = $id', { id })).linhas[0] ?? null; }
