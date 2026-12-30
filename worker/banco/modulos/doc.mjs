// Módulo doc (Documentos). Recebimento de arquivo do titular (DOC-R01): o
// formato é conferido pelos primeiros bytes, nunca pelo nome ou pelo tipo
// declarado; cada arquivo tem até 10 MB e o limite do tipo; até 5 por envio;
// o SHA-256 é calculado no Worker. O arquivo fica registrado em
// AGUARDANDO_TRANSFERENCIA; onde ele espera a transferência depende da
// DP-08 (pacote P4), e a referência gravada aqui é só a do conteúdo.
// DOC-R04: nenhuma operação deste módulo apaga pasta ou documento, e
// nenhuma instrução do Worker tem DELETE em doc_* (teste de arquitetura).
// Reação à incorporação de cadastro (DP-26): pastas e documentos passam ao
// cadastro que fica; duas pastas de pessoa recusam a incorporação inteira.
import { MARCA, INSTANTE, ATOR } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import { sha256Hex } from '../impressao.mjs';
import { ehUuid } from '../uuid.mjs';
import {podeAlterarColacao,anexoDoAlunoColacaoSql,historicoDaEquipeSql} from '../col-titularidade.mjs';
import {operacaoLeitura,emitirLeitura,ANEXO_PROPRIO,ANEXO_DO_PEDIDO_PENDENTE} from './doc/doc-leitura.mjs';
import {operacaoAusencia} from './doc/doc-leitura.mjs';
import {instrucoesDeTarefa,UUID_SQL,cancelarTarefas} from './int.mjs';
import {CHAMADO_DO_DOCUMENTO,PASTA_DO_CHAMADO,NOME_DA_PASTA as PASTA_DE_CHAMADO,DO_SOLICITANTE,ENVIADO_POR_ELE,guardarPasta} from './cha/arquivos.mjs';

export const MODULO = 'doc';
// Após a identificação, só os anexos já concluídos recebem titularidade.
// Um upload em curso conserva o destino provisório até a sua conclusão.
export function documentosParaPessoa(pedido,pessoa){
 const alvo=`SELECT documento_id FROM doc_solicitacao_documentos WHERE solicitacao_id=${pedido}`;
 const pasta=`(SELECT id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=${pessoa})`;
 const referencia=`(SELECT drive_pasta_id FROM doc_pastas_importadas WHERE pessoa_id=${pessoa})`;
 return [
  `UPDATE doc_documentos SET pessoa_id=${pessoa},versao=versao+1 WHERE id IN (${alvo}) AND pessoa_id IS NULL AND estado='NO_DRIVE' AND ${pessoa} IS NOT NULL AND ${MARCA}`,
  `INSERT INTO doc_pastas(id,finalidade,pessoa_id,pasta_superior_id,nome,drive_pasta_id,estado,criada_em)
   SELECT ${UUID_SQL},'PESSOA',p.id,(SELECT id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS'),substr(p.nome,1,180)||' '||p.numero_usp,
    CASE WHEN (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id=p.id)=1 THEN ${referencia} END,
    CASE WHEN (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id=p.id)=1 THEN 'NO_DRIVE' ELSE 'AGUARDANDO_CRIACAO' END,${INSTANTE}
   FROM pes_pessoas p WHERE p.id=${pessoa} AND p.numero_usp IS NOT NULL AND EXISTS(SELECT 1 FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS' AND estado='NO_DRIVE')
   AND NOT EXISTS(SELECT 1 FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=p.id) AND (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id=p.id)<=1
   AND EXISTS(SELECT 1 FROM doc_documentos WHERE id IN (${alvo}) AND pessoa_id=p.id AND estado='NO_DRIVE') AND ${MARCA}`,
  instrucoesDeTarefa({id:UUID_SQL,tipo:'DRIVE.ARQUIVO.MOVER',modulo:'doc',entidadeTabela:'doc_documentos',entidadeId:'d.id',chave:"'mover-documento-'||d.id||'-'||pasta.id||'-v'||pasta.versao",
   de:`doc_documentos d JOIN doc_pastas pasta ON pasta.id=${pasta} JOIN pes_pessoas p ON p.id=pasta.pessoa_id`,
   condicao:`d.id IN (${alvo}) AND d.pessoa_id=${pessoa} AND d.estado='NO_DRIVE' AND d.pasta_id IS NOT pasta.id AND pasta.estado IN ('NO_DRIVE','AGUARDANDO_CRIACAO')`,
   payload:`json_object('drive_arquivo_id',d.drive_arquivo_id,'pasta_id',pasta.id,'pasta_versao',pasta.versao,'destino',CASE WHEN pasta.estado='NO_DRIVE' THEN json_object('pasta_drive_id',pasta.drive_pasta_id) ELSE json_object('pasta_superior_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS' AND estado='NO_DRIVE'),'pessoa_id',p.id,'numero_usp',p.numero_usp,'pasta_nome',pasta.nome) END)`}),
 ];
}
export const invalidarLeituras=(doc)=>`UPDATE doc_documentos SET versao=versao+1 WHERE id=${doc} AND ${MARCA}`;
export const LIMITE_BYTES = 10 * 1024 * 1024;
export const LIMITE_ARQUIVOS = 5;

const DRIVE_ID = /^[A-Za-z0-9_-]{10,200}$/;
// S-14: nome de arquivo enviado pelo cliente não leva caminho nem caractere
// de controle (barra, barra invertida, \0 a \x1f, \x7f) e não é "." nem "..".
// eslint-disable-next-line no-control-regex
const nomeDeArquivoValido = (n) => typeof n === 'string' && n.length >= 1 && n.length <= 255 && !/[\/\\\u0000-\u001f\u007f]/.test(n) && n.trim() !== '.' && n.trim() !== '..';
const ASSINATURAS = [
  ['PDF', [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ['PNG', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['JPEG', [0xff, 0xd8, 0xff]],
];
export function formatoPeloConteudo(bytes) {
  for (const [codigo, ass] of ASSINATURAS) if (bytes.length >= ass.length && ass.every((b, i) => bytes[i] === b)) return codigo;
  return null;
}
const deBase64 = (s) => { try { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch { return null; } };

// A análise de cada envio é feita uma vez e guardada para a impressão e o batch.
const analises = new WeakMap();
async function analisar(d) {
  if (analises.has(d)) return analises.get(d);
  let r;
  if (!Array.isArray(d.arquivos) || d.arquivos.length === 0) r = { erro: { motivo: 'CAMPO_INVALIDO', campo: 'arquivos' } };
  else if (d.arquivos.length > LIMITE_ARQUIVOS) r = { erro: { motivo: 'ARQUIVOS_DEMAIS', campo: 'arquivos' } };
  else {
    const itens = [];
    for (const [i, a] of d.arquivos.entries()) {
      if (!ehUuid(a?.id)) { r = { erro: { motivo: 'UUID_INVALIDO', campo: `arquivos[${i}].id` } }; break; }
      if (typeof a.tipo_codigo !== 'string' || !/^[A-Z0-9_]{2,40}$/.test(a.tipo_codigo)) { r = { erro: { motivo: 'CAMPO_INVALIDO', campo: `arquivos[${i}].tipo_codigo` } }; break; }
      if (!nomeDeArquivoValido(a.nome_arquivo)) { r = { erro: { motivo: 'CAMPO_INVALIDO', campo: `arquivos[${i}].nome_arquivo` } }; break; }
      const bytes = typeof a.conteudo_base64 === 'string' ? deBase64(a.conteudo_base64) : null;
      if (!bytes || bytes.length === 0) { r = { erro: { motivo: 'CAMPO_INVALIDO', campo: `arquivos[${i}].conteudo_base64` } }; break; }
      if (bytes.length > LIMITE_BYTES) { r = { erro: { motivo: 'ARQUIVO_GRANDE_DEMAIS', campo: `arquivos[${i}]` } }; break; }
      const formato = formatoPeloConteudo(bytes);
      if (!formato) { r = { erro: { motivo: 'FORMATO_NAO_ACEITO', campo: `arquivos[${i}]` } }; break; }
      itens.push({ id: a.id, tipo: a.tipo_codigo, nome: a.nome_arquivo, formato, tamanho: bytes.length, sha256: await sha256Hex(bytes) });
    }
    if (!r && new Set(itens.map((x) => x.id)).size !== itens.length) r = { erro: { motivo: 'CAMPO_INVALIDO', campo: 'arquivos' } };
    r ??= { itens };
  }
  analises.set(d, r);
  return r;
}

export const operacoes = [
  {
    codigo: 'DOC.ARQUIVO.RECEBER', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos',
    entidadeId: (d) => (Array.isArray(d.arquivos) && ehUuid(d.arquivos[0]?.id) ? d.arquivos[0].id : null),
    async validar(d) { return (await analisar(d)).erro ?? null; },
    // A impressão leva o resumo de cada arquivo, não o conteúdo inteiro.
    async conteudo(d) { return { arquivos: (await analisar(d)).itens.map(({ id, tipo, nome, formato, tamanho, sha256 }) => ({ id, tipo, nome, formato, tamanho, sha256 })) }; },
    async montar({ dados }) {
      const { itens } = await analisar(dados);
      const params = {}; const precondicao = []; const escritas = [];
      itens.forEach((x, i) => {
        Object.assign(params, { [`doc${i}`]: x.id, [`tipo${i}`]: x.tipo, [`nome${i}`]: x.nome, [`formato${i}`]: x.formato, [`tamanho${i}`]: x.tamanho, [`sha${i}`]: x.sha256, [`ref${i}`]: `conteudo:sha256:${x.sha256}` });
        precondicao.push(
          [`documento_novo_${i}`, 'DOCUMENTO_EXISTENTE', `NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id = $doc${i})`],
          [`tipo_aceita_formato_${i}`, 'FORMATO_NAO_ACEITO_PELO_TIPO', `EXISTS (SELECT 1 FROM doc_tipos AS t JOIN doc_tipo_formatos AS tf ON tf.tipo_codigo = t.codigo JOIN doc_formatos AS f ON f.codigo = tf.formato_codigo AND f.ativo = 1 AND f.nativo_google = 0 WHERE t.codigo = $tipo${i} AND t.ativo = 1 AND tf.formato_codigo = $formato${i})`],
          [`tamanho_do_tipo_${i}`, 'ARQUIVO_GRANDE_DEMAIS', `EXISTS (SELECT 1 FROM doc_tipos WHERE codigo = $tipo${i} AND (tamanho_maximo_bytes IS NULL OR $tamanho${i} <= tamanho_maximo_bytes))`],
        );
        escritas.push(
          `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em)
      SELECT $doc${i}, $tipo${i}, ${ATOR}, 'ENVIO_TITULAR', $nome${i}, $formato${i}, $tamanho${i}, $sha${i}, 'AGUARDANDO_TRANSFERENCIA', $ref${i}, ${INSTANTE} WHERE ${MARCA}`,
          alteracao({ tabela: 'doc_documentos', registro: `$doc${i}`, campo: 'sha256', operacao: 'INCLUSAO', novo: `$sha${i}` }),
        );
      });
      return { params, precondicao, escritas };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, formato, tamanho_bytes, sha256, estado FROM doc_documentos WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// ---- Ensaio da opção (c) da DP-08 (pacote P3): bilhete de uso único ----
// A página registra o documento (o que ela declarou: formato, tamanho e
// SHA-256) e recebe o bilhete; manda o arquivo com o bilhete direto ao
// adaptador, que o apresenta (DOC.BILHETE.USAR), confere o conteúdo, grava no
// Drive e devolve o ID e o SHA-256 que calculou (DOC.BILHETE.CONCLUIR). O
// Worker nunca recebe o arquivo; o bilhete só vai à página, uma vez.
const FORMATOS = new Set(['PDF', 'PNG', 'JPEG']);
const HASH = /^[0-9a-f]{64}$/;
const BILHETE_MINUTOS_PADRAO = 10;
const TRANSFERENCIA_SEGUNDOS_PADRAO = 120;
export const LIMITE_TENTATIVAS_BILHETE = 5;
const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const novoBilhete = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
export const resumoDoBilhete = async (b) => sha256Hex(new TextEncoder().encode(b));
const ADAPTADOR_ENVIA = ['cliente_envia_arquivo', 'TIPO_NAO_PERMITIDO_AO_CLIENTE', () => "EXISTS (SELECT 1 FROM int_cliente_tipos WHERE cliente_codigo = $cliente AND tipo_codigo = 'DRIVE.ARQUIVO.ENVIAR')"];
export async function bilhetePeloResumo(db, h) { return (await todas(db, 'SELECT id, documento_id FROM doc_bilhetes WHERE token_hash = $h', { h })).linhas[0] ?? null; }

// DOC-R10: com a pasta dos alunos configurada (RAIZ_ALUNOS), o envio só é
// aceito se o arquivo tiver para onde ir: a pasta do aluno já registrada e
// no Drive, ou nenhuma registrada (o adaptador acha pelo Nº USP ou cria).
// Mais de uma pasta candidata no cadastro importado espera a equipe
// escolher na ficha. Sem a pasta dos alunos, vale o ensaio do P3 (a pasta
// de teste do adaptador).
const RAIZ_ALUNOS = "EXISTS (SELECT 1 FROM doc_pastas WHERE finalidade = 'RAIZ_ALUNOS')";
const PASTA_DO_ATOR = `SELECT 1 FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = ${ATOR}`;
// Destino que o adaptador recebe no uso do bilhete (DOC-R10), só com a
// pasta dos alunos configurada: a pasta do aluno, se já registrada; senão a
// pasta dos alunos, o Nº USP (para achar uma pasta do legado) e o nome da
// pasta nova. O aluno nunca vê nada disso.
const NOME_DA_PASTA = (p) => `substr(trim(${p}.nome), 1, 180) || coalesce(' ' || ${p}.numero_usp, '')`;
const PEDIDO_DO_DOCUMENTO="(SELECT solicitacao_id FROM doc_solicitacao_documentos WHERE documento_id=d.id)";
const PASTA_PROVISORIA="(SELECT pasta_id FROM doc_pastas_solicitacoes WHERE solicitacao_id="+PEDIDO_DO_DOCUMENTO+")";
// O chamado tem pasta própria, fora das pastas dos alunos, mesmo quando quem
// pede tem cadastro (Chamados, etapa 2; 8.3). O adaptador recebe o mesmo
// contrato do pedido sem cadastro confirmado: a pasta pronta, ou o nome dela.
const DESTINO_DO_CHAMADO = `(SELECT CASE WHEN ${PASTA_DO_CHAMADO('d.id')} IS NOT NULL
   THEN json_object('pasta_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE id=${PASTA_DO_CHAMADO('d.id')} AND estado='NO_DRIVE'))
   ELSE json_object('pasta_superior_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS' AND estado='NO_DRIVE'),'pedido_id',c.id,'pasta_nome',${PASTA_DE_CHAMADO('c')}) END FROM cha_chamados AS c WHERE c.id=${CHAMADO_DO_DOCUMENTO('d.id')})`;
const DESTINO = `CASE WHEN NOT ${RAIZ_ALUNOS} THEN NULL
 WHEN ${CHAMADO_DO_DOCUMENTO('d.id')} IS NOT NULL THEN ${DESTINO_DO_CHAMADO}
 WHEN d.pessoa_id IS NULL THEN (SELECT CASE WHEN ${PASTA_PROVISORIA} IS NOT NULL
   THEN json_object('pasta_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE id=${PASTA_PROVISORIA} AND estado='NO_DRIVE'))
   ELSE json_object('pasta_superior_drive_id',(SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS' AND estado='NO_DRIVE'),'pedido_id',s.id,'pasta_nome',s.protocolo||' · '||substr(s.id,1,8)) END FROM sol_solicitacoes s WHERE s.id=${PEDIDO_DO_DOCUMENTO})
 ELSE (SELECT CASE
          WHEN EXISTS (SELECT 1 FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = d.pessoa_id)
            THEN json_object('pasta_drive_id', (SELECT drive_pasta_id FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = d.pessoa_id AND estado = 'NO_DRIVE'))
          ELSE json_object('pasta_superior_drive_id', (SELECT drive_pasta_id FROM doc_pastas WHERE finalidade = 'RAIZ_ALUNOS' AND estado = 'NO_DRIVE'),
            'numero_usp', p.numero_usp, 'pasta_nome', ${NOME_DA_PASTA('p')}, 'pessoa_id', p.id) END
        FROM pes_pessoas AS p WHERE p.id = d.pessoa_id) END`;
const PASTA_PRONTA = ['pasta_dos_alunos_pronta', 'PASTA_DOS_ALUNOS_INDISPONIVEL', `(NOT ${RAIZ_ALUNOS} OR EXISTS (SELECT 1 FROM doc_pastas WHERE finalidade = 'RAIZ_ALUNOS' AND estado = 'NO_DRIVE'))`];
function precondicoesDaPasta() {
  return [
    PASTA_PRONTA,
    ['pasta_do_aluno_disponivel', 'PASTA_DO_ALUNO_INDISPONIVEL', `(NOT ${RAIZ_ALUNOS} OR NOT EXISTS (${PASTA_DO_ATOR} AND estado <> 'NO_DRIVE'))`],
    ['pasta_do_aluno_definida', 'PASTA_DO_ALUNO_A_ESCOLHER', `(NOT ${RAIZ_ALUNOS} OR EXISTS (${PASTA_DO_ATOR}) OR (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id = ${ATOR}) <= 1)`],
    ['aluno_com_numero_usp', 'NUMERO_USP_AUSENTE', `(NOT ${RAIZ_ALUNOS} OR EXISTS (${PASTA_DO_ATOR}) OR EXISTS (SELECT 1 FROM pes_pessoas WHERE id = ${ATOR} AND numero_usp IS NOT NULL))`],
  ];
}

operacoes.push(
  {
    codigo: 'DOC.BILHETE.EMITIR', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos', uuids: ['id', 'bilhete_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.tipo_codigo !== 'string' || !/^[A-Z0-9_]{2,40}$/.test(d.tipo_codigo)) return { motivo: 'CAMPO_INVALIDO', campo: 'tipo_codigo' };
      if (!nomeDeArquivoValido(d.nome_arquivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'nome_arquivo' };
      if (!FORMATOS.has(d.formato)) return { motivo: 'FORMATO_NAO_ACEITO', campo: 'formato' };
      if (!Number.isInteger(d.tamanho_bytes) || d.tamanho_bytes < 1 || d.tamanho_bytes > LIMITE_BYTES) return { motivo: 'ARQUIVO_GRANDE_DEMAIS', campo: 'tamanho_bytes' };
      if (typeof d.sha256 !== 'string' || !HASH.test(d.sha256)) return { motivo: 'CAMPO_INVALIDO', campo: 'sha256' };
      return null;
    },
    montar: async ({ dados, env }) => {
      const bilhete = novoBilhete();
      const minutos = Number(env?.BILHETE_MINUTOS ?? BILHETE_MINUTOS_PADRAO);
      return {
        params: { bilhete: dados.bilhete_id, tipo: dados.tipo_codigo, nome: dados.nome_arquivo, formato: dados.formato, tamanho: dados.tamanho_bytes, sha: dados.sha256, token_hash: await resumoDoBilhete(bilhete), minutos },
        precondicao: [
          ['documento_novo', 'DOCUMENTO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade)'],
          ['tipo_aceita_formato', 'FORMATO_NAO_ACEITO_PELO_TIPO', 'EXISTS (SELECT 1 FROM doc_tipos AS t JOIN doc_tipo_formatos AS tf ON tf.tipo_codigo = t.codigo JOIN doc_formatos AS f ON f.codigo = tf.formato_codigo AND f.ativo = 1 AND f.nativo_google = 0 WHERE t.codigo = $tipo AND t.ativo = 1 AND tf.formato_codigo = $formato)'],
          ['tamanho_do_tipo', 'ARQUIVO_GRANDE_DEMAIS', 'EXISTS (SELECT 1 FROM doc_tipos WHERE codigo = $tipo AND (tamanho_maximo_bytes IS NULL OR $tamanho <= tamanho_maximo_bytes))'],
          ...precondicoesDaPasta(),
        ],
        escritas: [
          `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em)
      SELECT $entidade, $tipo, ${ATOR}, 'ENVIO_TITULAR', $nome, $formato, $tamanho, $sha, 'AGUARDANDO_TRANSFERENCIA', 'bilhete:' || $bilhete, ${INSTANTE} WHERE ${MARCA}`,
          alteracao({ tabela: 'doc_documentos', registro: '$entidade', campo: 'sha256', operacao: 'INCLUSAO', novo: '$sha' }),
          `INSERT INTO doc_bilhetes (id, documento_id, token_hash, emitido_em, expira_em) SELECT $bilhete, $entidade, $token_hash, ${INSTANTE}, strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+' || $minutos || ' minutes') WHERE ${MARCA}`,
        ],
        devolver: { bilhete },
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT d.id, d.estado, b.id AS bilhete_id, b.expira_em FROM doc_documentos AS d JOIN doc_bilhetes AS b ON b.documento_id = d.id WHERE d.id = $id', { id })).linhas[0] ?? null,
  },
  {
    // Apresentação do bilhete (P3-B-02, migration 0045). Dentro do prazo
    // (fim exclusivo, no instante da decisão) e do limite de tentativas, abre
    // uma transferência curta e exclusiva para o mesmo documento; a segunda
    // apresentação enquanto ela vale é recusada (TRANSFERENCIA_EM_CURSO).
    // Depois da conclusão, só confirma o que ficou. O bilhete não entra na
    // impressão nem no evento: só o resumo.
    codigo: 'DOC.BILHETE.USAR', natureza: 'INTEGRACAO', exige: 'SISTEMA', chamador: 'adaptador', entidade: 'doc_bilhetes', entidadeId: (d) => d.bilhete_id ?? null,
    autorizacao: [ADAPTADOR_ENVIA],
    conteudo: (d) => ({ token_hash: d.token_hash }),
    validar: (d) => (typeof d.token_hash === 'string' && HASH.test(d.token_hash) ? (ehUuid(d.transferencia) ? null : { motivo: 'UUID_INVALIDO', campo: 'transferencia' }) : { motivo: 'CAMPO_INVALIDO', campo: 'bilhete' }),
    montar: ({ dados, env }) => {
      const segundos = Number(env?.BILHETE_TRANSFERENCIA_SEGUNDOS ?? TRANSFERENCIA_SEGUNDOS_PADRAO);
      const B = 'doc_bilhetes WHERE token_hash = $token_hash';
      return {
        params: { token_hash: dados.token_hash, transf: dados.transferencia, segundos: Number.isInteger(segundos) && segundos >= 30 && segundos <= 600 ? segundos : TRANSFERENCIA_SEGUNDOS_PADRAO, limite: LIMITE_TENTATIVAS_BILHETE },
        precondicao: [
          ['bilhete_existe', 'BILHETE_INEXISTENTE', `EXISTS (SELECT 1 FROM ${B} AND id IS $entidade)`],
          ['bilhete_vigente', 'BILHETE_VENCIDO', `EXISTS (SELECT 1 FROM ${B} AND ${INSTANTE} < expira_em)`],
          ['documento_aguardando', 'DOCUMENTO_NAO_AGUARDA', "EXISTS (SELECT 1 FROM doc_bilhetes AS b JOIN doc_documentos AS d ON d.id = b.documento_id WHERE b.token_hash = $token_hash AND (b.concluido_em IS NOT NULL OR d.estado = 'AGUARDANDO_TRANSFERENCIA'))"],
          ['sem_transferencia_em_curso', 'TRANSFERENCIA_EM_CURSO', `NOT EXISTS (SELECT 1 FROM ${B} AND concluido_em IS NULL AND transferencia_ate IS NOT NULL AND ${INSTANTE} < transferencia_ate)`],
          ['dentro_do_limite', 'BILHETE_TENTATIVAS_ESGOTADAS', `EXISTS (SELECT 1 FROM ${B} AND (concluido_em IS NOT NULL OR tentativas < $limite))`],
        ],
        detalheSucesso: `(SELECT json_object('tentativa', tentativas + CASE WHEN concluido_em IS NULL THEN 1 ELSE 0 END, 'concluido', concluido_em IS NOT NULL) FROM ${B})`,
        escritas: [`UPDATE doc_bilhetes SET usado_em = coalesce(usado_em, ${INSTANTE}), tentativas = tentativas + 1, transferencia_id = $transf,
        transferencia_ate = min(strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+' || $segundos || ' seconds'), expira_em)
      WHERE token_hash = $token_hash AND concluido_em IS NULL AND ${MARCA}`],
        leituras: [`SELECT json_object('documento_id', d.id, 'tipo_codigo', d.tipo_codigo, 'nome_arquivo', d.nome_arquivo, 'formato', d.formato, 'tamanho_bytes', d.tamanho_bytes, 'sha256', d.sha256,
          'transferencia_id', CASE WHEN b.concluido_em IS NULL THEN b.transferencia_id END, 'transferencia_ate', CASE WHEN b.concluido_em IS NULL THEN b.transferencia_ate END,
          'concluido', b.concluido_em IS NOT NULL, 'estado', d.estado) AS documento,
          ${DESTINO} AS destino
      FROM doc_bilhetes AS b JOIN doc_documentos AS d ON d.id = b.documento_id WHERE b.token_hash = $token_hash AND ${MARCA}`],
      };
    },
    resultado: async (db, id, leituras) => {
      if (!leituras?.[0]?.documento) return null;
      const doc = JSON.parse(leituras[0].documento);
      return leituras[0].destino ? { ...doc, destino: JSON.parse(leituras[0].destino) } : doc;
    },
  },
  {
    // Conclusão pela transferência ativa. Uma resposta atrasada de
    // transferência vencida ou substituída é recusada; a repetição com a
    // mesma transferência e o mesmo resultado, depois de concluída, só
    // confirma (nada é gravado de novo além do evento).
    codigo: 'DOC.BILHETE.CONCLUIR', natureza: 'INTEGRACAO', exige: 'SISTEMA', chamador: 'adaptador', entidade: 'doc_documentos', uuids: ['documento_id', 'transferencia_id'], entidadeId: (d) => d.documento_id,
    autorizacao: [ADAPTADOR_ENVIA],
    validar(d) {
      if (typeof d.sha256 !== 'string' || !HASH.test(d.sha256)) return { motivo: 'CAMPO_INVALIDO', campo: 'sha256' };
      // S-09: o id do arquivo tem a mesma forma que o da pasta.
      if (d.drive_arquivo_id !== null && !(typeof d.drive_arquivo_id === 'string' && DRIVE_ID.test(d.drive_arquivo_id))) return { motivo: 'CAMPO_INVALIDO', campo: 'drive_arquivo_id' };
      // DOC-R10: a pasta do aluno onde o arquivo ficou (achada ou criada).
      if (d.drive_pasta_id != null && !(typeof d.drive_pasta_id === 'string' && DRIVE_ID.test(d.drive_pasta_id))) return { motivo: 'CAMPO_INVALIDO', campo: 'drive_pasta_id' };
      if (d.pasta_nova != null && (!ehUuid(d.pasta_nova) || d.drive_pasta_id == null)) return { motivo: 'CAMPO_INVALIDO', campo: 'pasta_nova' };
      return null;
    },
    montar: ({ dados }) => {
      const confere = '(sha256 = $sha AND $drive IS NOT NULL)';
      const aberta = "EXISTS (SELECT 1 FROM doc_bilhetes WHERE documento_id = $entidade AND transferencia_id = $transf AND concluido_em IS NULL)";
      const pedidoDoDocumento="(SELECT solicitacao_id FROM doc_solicitacao_documentos WHERE documento_id=$entidade)";
      const doChamado=`${CHAMADO_DO_DOCUMENTO('$entidade')} IS NOT NULL`;
      const pastaDoTitular = `(CASE WHEN ${doChamado} THEN ${PASTA_DO_CHAMADO('$entidade')} WHEN (SELECT pessoa_id FROM doc_documentos WHERE id=$entidade) IS NULL THEN (SELECT pasta_id FROM doc_pastas_solicitacoes WHERE solicitacao_id=${pedidoDoDocumento}) ELSE (SELECT id FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = (SELECT pessoa_id FROM doc_documentos WHERE id = $entidade)) END)`;
      // Pasta nova do aluno: só na conclusão que vale (arquivo conferido),
      // sem pasta já registrada e com a pasta dos alunos configurada.
      const criaPasta = `$pdrive IS NOT NULL AND $pnova IS NOT NULL AND ${RAIZ_ALUNOS} AND ${aberta} AND ${pastaDoTitular} IS NULL
        AND EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA' AND pessoa_id IS NOT NULL AND ${confere})`;
      const criaProvisoria=`$pdrive IS NOT NULL AND $pnova IS NOT NULL AND ${RAIZ_ALUNOS} AND ${aberta} AND ${pastaDoTitular} IS NULL AND ${pedidoDoDocumento} IS NOT NULL AND EXISTS(SELECT 1 FROM doc_documentos WHERE id=$entidade AND pessoa_id IS NULL AND estado='AGUARDANDO_TRANSFERENCIA' AND ${confere})`;
      const criaDoChamado=criaProvisoria.replace(`${pedidoDoDocumento} IS NOT NULL`,doChamado);
      return {
        params: { sha: dados.sha256, drive: dados.drive_arquivo_id, transf: dados.transferencia_id, pdrive: dados.drive_pasta_id ?? null, pnova: dados.pasta_nova ?? null },
        precondicao: [
          ['pasta_do_titular', 'PASTA_DIVERGENTE', `(NOT ${aberta} OR $pdrive IS NULL OR ${pastaDoTitular} IS NULL OR EXISTS (SELECT 1 FROM doc_pastas WHERE id = ${pastaDoTitular} AND drive_pasta_id = $pdrive))`],
          ['pasta_de_outra_pessoa', 'PASTA_DE_OUTRA_PESSOA', `(NOT ${aberta} OR $pdrive IS NULL OR NOT EXISTS (SELECT 1 FROM doc_pastas WHERE drive_pasta_id = $pdrive AND id IS NOT ${pastaDoTitular}))`],
          ['pasta_nova_informada', 'PASTA_NOVA_AUSENTE', `(NOT ${aberta} OR $pdrive IS NULL OR $pnova IS NOT NULL OR ${pastaDoTitular} IS NOT NULL OR NOT ${RAIZ_ALUNOS})`],
          ['transferencia_do_documento', 'TRANSFERENCIA_DIVERGENTE', 'EXISTS (SELECT 1 FROM doc_bilhetes WHERE documento_id = $entidade AND transferencia_id = $transf)'],
          ['transferencia_vigente', 'TRANSFERENCIA_VENCIDA', `EXISTS (SELECT 1 FROM doc_bilhetes WHERE documento_id = $entidade AND transferencia_id = $transf AND (concluido_em IS NOT NULL OR ${INSTANTE} < transferencia_ate))`],
          ['documento_aguardando', 'DOCUMENTO_NAO_AGUARDA', `(NOT ${aberta} OR EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA'))`],
          ['conclusao_compativel', 'CONCLUSAO_DIVERGENTE', `(${aberta} OR EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade AND ((estado = 'NO_DRIVE' AND ${confere} AND drive_arquivo_id = $drive) OR (estado = 'FALHA_TRANSFERENCIA' AND NOT ${confere}))))`],
        ],
        detalheSucesso: `json_object('sha256_confere', (SELECT sha256 = $sha FROM doc_documentos WHERE id = $entidade), 'repeticao', NOT ${aberta})`,
        escritas: [
          alteracao({ tabela: 'doc_pastas', registro: '$pnova', campo: 'drive_pasta_id', operacao: 'INCLUSAO', novo: '$pdrive', condicao: criaPasta }),
          `INSERT INTO doc_pastas (id, finalidade, pessoa_id, pasta_superior_id, nome, drive_pasta_id, estado, criada_em)
      SELECT $pnova, 'PESSOA', p.id, (SELECT id FROM doc_pastas WHERE finalidade = 'RAIZ_ALUNOS'), ${NOME_DA_PASTA('p')}, $pdrive, 'NO_DRIVE', ${INSTANTE}
      FROM pes_pessoas AS p WHERE p.id = (SELECT pessoa_id FROM doc_documentos WHERE id = $entidade) AND ${criaPasta} AND ${MARCA}`,
          `INSERT INTO doc_pastas(id,finalidade,pasta_superior_id,nome,drive_pasta_id,estado,criada_em)
           SELECT $pnova,'PROVISORIA_PEDIDO',(SELECT id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS'),s.protocolo||' · '||substr(s.id,1,8),$pdrive,'NO_DRIVE',${INSTANTE} FROM sol_solicitacoes s WHERE s.id=${pedidoDoDocumento} AND ${criaProvisoria} AND ${MARCA}`,
          `INSERT INTO doc_pastas_solicitacoes(solicitacao_id,pasta_id) SELECT ${pedidoDoDocumento},$pnova WHERE ${criaProvisoria} AND ${MARCA}`,
          `INSERT INTO doc_pastas(id,finalidade,pasta_superior_id,nome,drive_pasta_id,estado,criada_em)
           SELECT $pnova,'CHAMADO',(SELECT id FROM doc_pastas WHERE finalidade='RAIZ_ALUNOS'),${PASTA_DE_CHAMADO('c')},$pdrive,'NO_DRIVE',${INSTANTE} FROM cha_chamados AS c WHERE c.id=${CHAMADO_DO_DOCUMENTO('$entidade')} AND ${criaDoChamado} AND ${MARCA}`,
          guardarPasta({pasta:'$pnova',doc:'$entidade',condicao:criaDoChamado}),
          alteracao({ tabela: 'doc_documentos', registro: '$entidade', campo: 'pasta_id', anterior: 'pasta_id', novo: pastaDoTitular, de: 'doc_documentos', condicao: `id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA' AND ${aberta} AND ${confere} AND $pdrive IS NOT NULL AND pasta_id IS NOT ${pastaDoTitular}` }),
          alteracao({ tabela: 'doc_documentos', registro: '$entidade', campo: 'estado', anterior: 'estado', novo: `CASE WHEN ${confere} THEN 'NO_DRIVE' ELSE 'FALHA_TRANSFERENCIA' END`, de: 'doc_documentos', condicao: `id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA' AND ${aberta}` }),
          `UPDATE doc_documentos SET estado = CASE WHEN ${confere} THEN 'NO_DRIVE' ELSE 'FALHA_TRANSFERENCIA' END,
        pasta_id = CASE WHEN ${confere} AND $pdrive IS NOT NULL THEN coalesce(${pastaDoTitular}, pasta_id) ELSE pasta_id END,
        drive_arquivo_id = CASE WHEN ${confere} THEN $drive END, transferido_em = CASE WHEN ${confere} THEN ${INSTANTE} END,
        armazenamento_temporario_ref = CASE WHEN ${confere} THEN NULL ELSE armazenamento_temporario_ref END, versao = versao + 1
      WHERE id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA' AND ${aberta} AND ${MARCA}`,
          `UPDATE doc_bilhetes SET concluido_em = ${INSTANTE} WHERE documento_id = $entidade AND transferencia_id = $transf AND concluido_em IS NULL AND ${MARCA}`,
          ...documentosParaPessoa(pedidoDoDocumento,`(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=${pedidoDoDocumento} AND identificacao_estado='CONFIRMADA')`),
        ],
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, estado, drive_arquivo_id IS NOT NULL AS no_drive, versao FROM doc_documentos WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    // Destino das transferências que não podem mais ser retomadas (P3-B-02):
    // bilhete vencido sem conclusão. O documento fica FALHA_TRANSFERENCIA,
    // com a trilha; nada é apagado. Se o bilhete chegou a ser apresentado,
    // o arquivo pode estar no Drive com a propriedade gradipDocumento: a
    // reconciliação lista o caso para a equipe (TRANSFERENCIA_NAO_CONCLUIDA).
    // O titular envia de novo com outro bilhete e outro documento.
    codigo: 'DOC.BILHETES.ENCERRAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: null,
    montar: () => {
      // Anexo de pedido (DOC-R11) que nunca pediu bilhete: encerra no fim do prazo do anexo.
      const vencidos = `SELECT b.documento_id FROM doc_bilhetes AS b WHERE b.concluido_em IS NULL AND b.expira_em <= ${INSTANTE}
        UNION SELECT l.documento_id FROM (SELECT documento_id FROM doc_solicitacao_documentos UNION ALL SELECT documento_id FROM cha_mensagem_documentos) AS l JOIN doc_documentos AS d ON d.id = l.documento_id
        WHERE NOT EXISTS (SELECT 1 FROM doc_bilhetes WHERE documento_id = d.id) AND strftime('%Y-%m-%dT%H:%M:%fZ', d.recebido_em, '+${PRAZO_DO_ANEXO_HORAS} hours') <= ${INSTANTE}`;
      return {
        params: {},
        detalheSucesso: `json_object('encerrados', (SELECT count(*) FROM doc_documentos WHERE estado = 'AGUARDANDO_TRANSFERENCIA' AND id IN (${vencidos})))`,
        escritas: [
          alteracao({ tabela: 'doc_documentos', registro: 'id', campo: 'estado', anterior: 'estado', novo: "'FALHA_TRANSFERENCIA'", de: 'doc_documentos', condicao: `estado = 'AGUARDANDO_TRANSFERENCIA' AND id IN (${vencidos})` }),
          `UPDATE doc_documentos SET estado = 'FALHA_TRANSFERENCIA', versao = versao + 1 WHERE estado = 'AGUARDANDO_TRANSFERENCIA' AND id IN (${vencidos}) AND ${MARCA}`,
        ],
      };
    },
  },
);

// ---- Anexos dos formulários (DOC-R11, rodada 163) ----
// O anexo só entra pelo campo do formulário: cada campo é um tipo de
// documento (doc_tipos; o nome do tipo é o rótulo do campo). O envio do
// pedido registra, no mesmo batch, cada documento declarado pela página
// (tipo, formato, tamanho e SHA-256), o nome que ele terá no Drive e a
// ligação ao pedido (doc_solicitacao_documentos). O nome é dado aqui, uma
// vez, e não muda depois (DOC-R04): "Rótulo do campo - Nome completo -
// protocolo.ext", sem os caracteres que o Drive e o Windows recusam. Depois
// de o pedido gravado, a página pede o bilhete de cada anexo
// (DOC.ANEXO.LIBERAR) e manda o arquivo direto ao adaptador.
export const PRAZO_DO_ANEXO_HORAS = 24;
const EXTENSAO = { PDF: 'pdf', PNG: 'png', JPEG: 'jpg' };
const CAMPOS_DO_ANEXO = ['id', 'tipo_codigo', 'formato', 'tamanho_bytes', 'sha256'];
const LIMPAR = (x) => `trim(replace(replace(${['/', '\\', ':', '*', '?', '"', '<', '>', '|'].reduce((s, c) => `replace(${s}, '${c}', ' ')`, `replace(replace(replace(${x}, char(10), ' '), char(13), ' '), char(9), ' ')`)}, '  ', ' '), '  ', ' '))`;
// Nome do arquivo no Drive; $entidade é o pedido, já inserido no batch.
const NOME_DO_ANEXO = (i) => `substr(${LIMPAR('t.nome')}, 1, 80) || ' - ' || substr(coalesce(nullif(${LIMPAR(`(SELECT nome FROM pes_pessoas WHERE id = ${ATOR})`)}, ''), nullif(${LIMPAR('s.nome_informado')}, ''), 'Sem nome'), 1, 120)
      || ' - ' || coalesce(s.protocolo, substr(s.id, 1, 8)) || $anexo_sufixo${i} || '.' || $anexo_ext${i}`;

// campos: { TIPO_CODIGO: { obrigatorio, maximo } }, declarados pelo
// formulário. Devolve o erro de validação ou null.
export function validarAnexos(anexos, campos) {
  if (anexos === undefined) anexos = [];
  if (!Array.isArray(anexos)) return { motivo: 'CAMPO_INVALIDO', campo: 'anexos' };
  const total = Object.values(campos).reduce((n, c) => n + (c.maximo ?? 1), 0);
  if (anexos.length > Math.min(total, 20)) return { motivo: 'ARQUIVOS_DEMAIS', campo: 'anexos' };
  const ids = new Set(); const porTipo = {};
  for (const [i, a] of anexos.entries()) {
    if (!a || typeof a !== 'object' || Array.isArray(a) || Object.keys(a).some((k) => !CAMPOS_DO_ANEXO.includes(k))) return { motivo: 'CAMPO_INVALIDO', campo: `anexos[${i}]` };
    if (!ehUuid(a.id) || ids.has(a.id)) return { motivo: 'UUID_INVALIDO', campo: `anexos[${i}].id` };
    ids.add(a.id);
    if (!Object.hasOwn(campos, a.tipo_codigo)) return { motivo: 'CAMPO_INVALIDO', campo: `anexos[${i}].tipo_codigo` };
    if (!FORMATOS.has(a.formato)) return { motivo: 'FORMATO_NAO_ACEITO', campo: `anexos[${i}].formato` };
    if (!Number.isInteger(a.tamanho_bytes) || a.tamanho_bytes < 1 || a.tamanho_bytes > LIMITE_BYTES) return { motivo: 'ARQUIVO_GRANDE_DEMAIS', campo: `anexos[${i}].tamanho_bytes` };
    if (typeof a.sha256 !== 'string' || !HASH.test(a.sha256)) return { motivo: 'CAMPO_INVALIDO', campo: `anexos[${i}].sha256` };
    porTipo[a.tipo_codigo] = (porTipo[a.tipo_codigo] ?? 0) + 1;
    if (porTipo[a.tipo_codigo] > (campos[a.tipo_codigo].maximo ?? 1)) return { motivo: 'ARQUIVOS_DEMAIS', campo: `anexos.${a.tipo_codigo}` };
  }
  for (const [tipo, c] of Object.entries(campos)) if (c.obrigatorio && !porTipo[tipo]) return { motivo: 'ANEXO_OBRIGATORIO', campo: `anexos.${tipo}` };
  return null;
}

// Acrescenta ao recebimento do pedido (sol.recebimento) os anexos já
// validados: precondições do tipo e da pasta do aluno (DOC-R10), o
// documento com o nome definitivo e a ligação ao pedido. Sem anexos, nada.
// Anexo gravado pela equipe na pasta do aluno (DOC-R09). O SQL fica neste
// módulo; o domínio só escolhe o rótulo e os parâmetros já validados.
export function anexoDaEquipe({prefixo,rotulo,ordem}){
 const ext=`$${prefixo}_ext`,id=`$${prefixo}`;
 return [
  `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em) SELECT ${id}, $${prefixo}_tipo, s.solicitante_pessoa_id, 'ENVIO_EQUIPE', '${rotulo} - ' || substr(coalesce(p.nome,'aluno'),1,80) || ' - ' || substr(s.id,1,8) || '.' || ${ext}, $${prefixo}_formato, $${prefixo}_tamanho, $${prefixo}_sha, 'AGUARDANDO_TRANSFERENCIA', 'bilhete:' || $${prefixo}_bilhete, ${INSTANTE} FROM sol_solicitacoes AS s LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`,
  `INSERT INTO doc_bilhetes (id, documento_id, token_hash, emitido_em, expira_em) SELECT $${prefixo}_bilhete, ${id}, $${prefixo}_hash, ${INSTANTE}, strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+10 minutes') WHERE ${MARCA}`,
  `INSERT INTO doc_solicitacao_documentos (solicitacao_id, documento_id, ordem, ligado_em) SELECT $entidade, ${id}, ${ordem}, ${INSTANTE} WHERE ${MARCA}`,
 ];
}
const ANEXO_ACEITO = (i) => [
  [`anexo_novo_${i}`, 'DOCUMENTO_EXISTENTE', `NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id = $anexo${i})`],
  [`anexo_formato_${i}`, 'FORMATO_NAO_ACEITO_PELO_TIPO', `EXISTS (SELECT 1 FROM doc_tipos AS t JOIN doc_tipo_formatos AS tf ON tf.tipo_codigo = t.codigo JOIN doc_formatos AS f ON f.codigo = tf.formato_codigo AND f.ativo = 1 AND f.nativo_google = 0 WHERE t.codigo = $anexo_tipo${i} AND t.ativo = 1 AND tf.formato_codigo = $anexo_formato${i})`],
  [`anexo_tamanho_${i}`, 'ARQUIVO_GRANDE_DEMAIS', `EXISTS (SELECT 1 FROM doc_tipos WHERE codigo = $anexo_tipo${i} AND (tamanho_maximo_bytes IS NULL OR $anexo_tamanho${i} <= tamanho_maximo_bytes))`],
];
export function anexosNoEnvio(r, anexos = [], {pessoaSql=ATOR,exigirPasta=true}={}) {
  if (!anexos.length) return r;
  const vistos = {};
  const ordem = anexos.map((a) => { vistos[a.tipo_codigo] = (vistos[a.tipo_codigo] ?? 0) + 1; return vistos[a.tipo_codigo]; });
  const repetidos = new Set(Object.keys(vistos).filter((t) => vistos[t] > 1));
  anexos.forEach((a, i) => {
    Object.assign(r.params, { [`anexo${i}`]: a.id, [`anexo_tipo${i}`]: a.tipo_codigo, [`anexo_formato${i}`]: a.formato, [`anexo_tamanho${i}`]: a.tamanho_bytes, [`anexo_sha${i}`]: a.sha256,
      [`anexo_ext${i}`]: EXTENSAO[a.formato], [`anexo_sufixo${i}`]: repetidos.has(a.tipo_codigo) ? ` (${ordem[i]})` : '' });
    r.precondicao.push(...ANEXO_ACEITO(i));
    r.escritas.push(
      `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em)
      SELECT $anexo${i}, t.codigo, ${pessoaSql}, 'ENVIO_TITULAR', ${NOME_DO_ANEXO(i)}, $anexo_formato${i}, $anexo_tamanho${i}, $anexo_sha${i}, 'AGUARDANDO_TRANSFERENCIA', 'pedido:' || $entidade, ${INSTANTE}
      FROM doc_tipos AS t JOIN sol_solicitacoes AS s ON s.id = $entidade WHERE t.codigo = $anexo_tipo${i} AND ${MARCA}`,
      alteracao({ tabela: 'doc_documentos', registro: `$anexo${i}`, campo: 'sha256', operacao: 'INCLUSAO', novo: `$anexo_sha${i}` }),
      `INSERT INTO doc_solicitacao_documentos (solicitacao_id, documento_id, ordem, ligado_em) SELECT $entidade, $anexo${i}, ${i + 1}, ${INSTANTE} WHERE ${MARCA}`,
    );
  });
  if(exigirPasta)r.precondicao.push(...precondicoesDaPasta());
  return r;
}

// Arquivos de uma mensagem de chamado (Chamados, etapa 2; CMP-R08): o mesmo
// registro e o mesmo envio do anexo de formulário, sem pessoa no documento.
// Quem o alcança é quem alcança o chamado, e a ligação à mensagem é de cha. A
// mensagem ($mensagem) já entrou no batch: o número dela faz parte do nome.
export function anexosDoChamado(anexos) {
  const params = {}, precondicao = [], escritas = [];
  anexos.forEach((a, i) => {
    Object.assign(params, { [`anexo${i}`]: a.id, [`anexo_tipo${i}`]: a.tipo_codigo, [`anexo_formato${i}`]: a.formato, [`anexo_tamanho${i}`]: a.tamanho_bytes, [`anexo_sha${i}`]: a.sha256, [`anexo_nome${i}`]: `Arquivo ${i + 1} - `, [`anexo_ext${i}`]: EXTENSAO[a.formato] });
    precondicao.push(...ANEXO_ACEITO(i));
    escritas.push(
      `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em)
      SELECT $anexo${i}, $anexo_tipo${i}, NULL, 'ENVIO_TITULAR', $anexo_nome${i} || substr(coalesce(nullif(${LIMPAR('coalesce((SELECT nome FROM pes_pessoas WHERE id = c.solicitante_pessoa_id), c.nome_informado)')}, ''), 'Sem nome'), 1, 120) || ' - ' || c.protocolo || ' - mensagem ' || m.numero || '.' || $anexo_ext${i}, $anexo_formato${i}, $anexo_tamanho${i}, $anexo_sha${i}, 'AGUARDANDO_TRANSFERENCIA', 'pedido:' || $entidade, ${INSTANTE}
      FROM cha_mensagens AS m JOIN cha_chamados AS c ON c.id = m.chamado_id WHERE m.id = $mensagem AND ${MARCA}`,
      alteracao({ tabela: 'doc_documentos', registro: `$anexo${i}`, campo: 'sha256', operacao: 'INCLUSAO', novo: `$anexo_sha${i}` }),
    );
  });
  precondicao.push(PASTA_PRONTA);
  return { params, precondicao, escritas };
}

// Troca do anexo pelo aluno (decisão de 08/12/2026): enquanto o pedido está
// no estado inicial (ninguém da equipe mexeu), o aluno manda outro arquivo
// no lugar de um anexo. O antigo não é apagado (DOC-R04): continua no Drive
// e no banco, marcado pelo substituto (substitui_documento_id); o novo vem
// com "(troca N)" no nome e segue o envio de sempre (DOC.ANEXO.LIBERAR).
// A Colação tem a correção por versão e fica de fora.
const PEDIDO_DO_ANEXO = (doc) => `(SELECT l.solicitacao_id FROM doc_solicitacao_documentos l WHERE l.documento_id = ${doc})`;
export const ANEXO_TROCAVEL = (d) => `(${d}.origem = 'ENVIO_TITULAR' AND ${d}.estado IN ('NO_DRIVE', 'FALHA_TRANSFERENCIA', 'AGUARDANDO_TRANSFERENCIA')
  AND NOT EXISTS (SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id = ${d}.id)
  AND EXISTS (SELECT 1 FROM sol_solicitacoes sp JOIN sol_estados ep ON ep.tipo_codigo = sp.tipo_codigo AND ep.codigo = sp.estado_codigo
    WHERE sp.id = ${PEDIDO_DO_ANEXO(`${d}.id`)} AND sp.tipo_codigo <> 'COL' AND ep.inicial = 1 AND ep.classe = 'ABERTA' AND sp.identificacao_estado <> 'REJEITADA'))`;
const CAMPOS_DA_TROCA = ['id', 'formato', 'tamanho_bytes', 'sha256'];
operacoes.push({
  codigo: 'DOC.ANEXO.TROCAR', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos', uuids: ['documento_id', 'novo.id'], entidadeId: (d) => d.documento_id,
  titular: `EXISTS(SELECT 1 FROM doc_documentos d WHERE d.id=$entidade AND ${ATOR} IS NOT NULL AND d.pessoa_id=${ATOR} AND EXISTS(SELECT 1 FROM doc_solicitacao_documentos l WHERE l.documento_id=d.id))`,
  validar: (d) => {
    if (Object.keys(d).some((k) => !['documento_id', 'novo'].includes(k)) || !ehUuid(d.documento_id)) return { motivo: 'CAMPO_INVALIDO' };
    const n = d.novo;
    if (!n || typeof n !== 'object' || Array.isArray(n) || Object.keys(n).some((k) => !CAMPOS_DA_TROCA.includes(k))) return { motivo: 'CAMPO_INVALIDO', campo: 'novo' };
    if (!ehUuid(n.id) || n.id === d.documento_id) return { motivo: 'UUID_INVALIDO', campo: 'novo.id' };
    if (!FORMATOS.has(n.formato)) return { motivo: 'FORMATO_NAO_ACEITO', campo: 'novo.formato' };
    if (!Number.isInteger(n.tamanho_bytes) || n.tamanho_bytes < 1 || n.tamanho_bytes > LIMITE_BYTES) return { motivo: 'ARQUIVO_GRANDE_DEMAIS', campo: 'novo.tamanho_bytes' };
    if (typeof n.sha256 !== 'string' || !HASH.test(n.sha256)) return { motivo: 'CAMPO_INVALIDO', campo: 'novo.sha256' };
    return null;
  },
  montar: ({ dados: d }) => {
    const n = d.novo;
    const sufixo = `' (troca ' || (1 + (SELECT count(*) FROM doc_solicitacao_documentos l2 JOIN doc_documentos d2 ON d2.id = l2.documento_id WHERE l2.solicitacao_id = s.id AND d2.tipo_codigo = o.tipo_codigo AND d2.substitui_documento_id IS NOT NULL)) || ')'`;
    const nome = NOME_DO_ANEXO('T').replace('$anexo_sufixoT', sufixo).replace('$anexo_extT', '$novo_ext');
    return {
      params: { novo: n.id, novo_formato: n.formato, novo_tamanho: n.tamanho_bytes, novo_sha: n.sha256, novo_ext: EXTENSAO[n.formato] },
      precondicao: [
        ['anexo_trocavel', 'TROCA_INDISPONIVEL', `EXISTS (SELECT 1 FROM doc_documentos o WHERE o.id = $entidade AND ${ANEXO_TROCAVEL('o')})`],
        ['anexo_novo', 'DOCUMENTO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id = $novo)'],
        ['anexo_formato', 'FORMATO_NAO_ACEITO_PELO_TIPO', `EXISTS (SELECT 1 FROM doc_documentos o JOIN doc_tipos t ON t.codigo = o.tipo_codigo AND t.ativo = 1 JOIN doc_tipo_formatos tf ON tf.tipo_codigo = t.codigo JOIN doc_formatos f ON f.codigo = tf.formato_codigo AND f.ativo = 1 AND f.nativo_google = 0 WHERE o.id = $entidade AND tf.formato_codigo = $novo_formato)`],
        ['anexo_tamanho', 'ARQUIVO_GRANDE_DEMAIS', `EXISTS (SELECT 1 FROM doc_documentos o JOIN doc_tipos t ON t.codigo = o.tipo_codigo WHERE o.id = $entidade AND (t.tamanho_maximo_bytes IS NULL OR $novo_tamanho <= t.tamanho_maximo_bytes))`],
        ...precondicoesDaPasta(),
      ],
      escritas: [
        `INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, substitui_documento_id, recebido_em)
        SELECT $novo, o.tipo_codigo, o.pessoa_id, 'ENVIO_TITULAR', ${nome}, $novo_formato, $novo_tamanho, $novo_sha, 'AGUARDANDO_TRANSFERENCIA', 'pedido:' || s.id, o.id, ${INSTANTE}
        FROM doc_documentos o JOIN doc_tipos t ON t.codigo = o.tipo_codigo JOIN doc_solicitacao_documentos l ON l.documento_id = o.id JOIN sol_solicitacoes s ON s.id = l.solicitacao_id
        WHERE o.id = $entidade AND ${MARCA}`,
        alteracao({ tabela: 'doc_documentos', registro: '$novo', campo: 'substitui_documento_id', operacao: 'INCLUSAO', novo: '$entidade' }),
        `INSERT INTO doc_solicitacao_documentos (solicitacao_id, documento_id, ordem, ligado_em) SELECT l.solicitacao_id, $novo, l.ordem, ${INSTANTE} FROM doc_solicitacao_documentos l WHERE l.documento_id = $entidade AND ${MARCA}`,
      ],
      leituras: [`SELECT json_object('documento_id', id, 'nome_arquivo', nome_arquivo, 'tipo_codigo', tipo_codigo, 'substitui_documento_id', substitui_documento_id) dados FROM doc_documentos WHERE id = $novo AND ${MARCA}`],
    };
  },
  resultado: (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].dados) : null),
});

// Anexos de um pedido para a ficha da equipe (DOC-R11): rótulo do campo,
// nome, situação e o ID do arquivo no Drive, para visualizar e abrir lá
// (o arquivo nunca passa pelo Worker, DOC-R05). Fragmento de json_object.
export const anexosDoPedido = (solicitacao) => `'anexos', json((SELECT json_group_array(json(x)) FROM (
    SELECT json_object('id', d.id, 'campo', t.nome, 'nome_arquivo', d.nome_arquivo, 'formato', d.formato, 'tamanho_bytes', d.tamanho_bytes,
      'estado', d.estado, 'recebido_em', d.recebido_em, 'drive_arquivo_id', CASE WHEN d.estado = 'NO_DRIVE' THEN d.drive_arquivo_id END,
      'substituido', EXISTS (SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id = d.id), 'troca', d.substitui_documento_id IS NOT NULL) AS x
    FROM doc_solicitacao_documentos AS l JOIN doc_documentos AS d ON d.id = l.documento_id JOIN doc_tipos AS t ON t.codigo = d.tipo_codigo
    WHERE l.solicitacao_id = ${solicitacao} ORDER BY l.ordem)))`;
// Anexos de um pedido para o titular (DOC-R08): sem o ID do Drive.
export const anexosDoTitular = (solicitacao) => `'anexos', json((SELECT json_group_array(json(x)) FROM (
    SELECT json_object('id', d.id, 'campo', t.nome, 'nome_arquivo', d.nome_arquivo, 'estado', d.estado, 'substituido', EXISTS (SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id = d.id)) AS x
    FROM doc_solicitacao_documentos AS l JOIN doc_documentos AS d ON d.id = l.documento_id JOIN doc_tipos AS t ON t.codigo = d.tipo_codigo
    WHERE l.solicitacao_id = ${solicitacao} ORDER BY l.ordem)))`;

operacoes.push({
  // Bilhete do anexo de um pedido já gravado (DOC-R11). Vale para o
  // titular, enquanto o documento aguarda e dentro do prazo do anexo; uma
  // nova chamada troca o bilhete (o anterior deixa de valer), salvo durante
  // uma transferência em curso. O documento, o nome e o SHA-256 não mudam.
  codigo: 'DOC.ANEXO.LIBERAR', natureza: 'ALTERACAO', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos', uuids: ['documento_id'], entidadeId: (d) => d.documento_id,
  titular: `(${ENVIADO_POR_ELE('$entidade')} OR EXISTS(SELECT 1 FROM doc_documentos d WHERE d.id=$entidade AND NOT (${historicoDaEquipeSql()}) AND (
    (d.pessoa_id=${ATOR} AND NOT EXISTS(SELECT 1 FROM doc_solicitacao_documentos l JOIN sol_solicitacoes s ON s.id=l.solicitacao_id WHERE l.documento_id=d.id AND s.tipo_codigo='COL'))
    OR EXISTS(SELECT 1 FROM doc_solicitacao_documentos l JOIN sol_solicitacoes s ON s.id=l.solicitacao_id WHERE l.documento_id=d.id AND (
      (s.tipo_codigo='COL' AND ${anexoDoAlunoColacaoSql()} AND ${podeAlterarColacao('s.id')} AND s.estado_codigo NOT IN ('CANCELADO','CONCLUIDO') AND (d.pessoa_id IS NULL OR d.pessoa_id=${ATOR}))
      OR (s.tipo_codigo<>'COL' AND (d.pessoa_id=${ATOR} OR (s.identidade_id=$conta AND s.identificacao_estado<>'REJEITADA' AND (d.pessoa_id IS NULL OR d.pessoa_id=s.solicitante_pessoa_id)))))))))`,
  validar: (d) => (Object.keys(d).some((k) => k !== 'documento_id') ? { motivo: 'CAMPO_INVALIDO', campo: Object.keys(d).find((k) => k !== 'documento_id') } : null),
  montar: async ({ env }) => {
    const bilhete = novoBilhete();
    const minutos = Number(env?.BILHETE_MINUTOS ?? BILHETE_MINUTOS_PADRAO);
    const expira = `strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+' || $minutos || ' minutes')`;
    const B = 'doc_bilhetes WHERE documento_id = $entidade';
    return {
      params: { bilhete_id: crypto.randomUUID(), token_hash: await resumoDoBilhete(bilhete), minutos, prazo: PRAZO_DO_ANEXO_HORAS, limite: LIMITE_TENTATIVAS_BILHETE },
      precondicao: [
        ['anexo_de_pedido', 'DOCUMENTO_INEXISTENTE', '(EXISTS (SELECT 1 FROM doc_solicitacao_documentos WHERE documento_id = $entidade) OR EXISTS (SELECT 1 FROM cha_mensagem_documentos WHERE documento_id = $entidade))'],
        ['documento_aguardando', 'DOCUMENTO_NAO_AGUARDA', "EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade AND estado = 'AGUARDANDO_TRANSFERENCIA')"],
        ['dentro_do_prazo', 'PRAZO_DO_ANEXO_ENCERRADO', `EXISTS (SELECT 1 FROM doc_documentos WHERE id = $entidade AND ${INSTANTE} < strftime('%Y-%m-%dT%H:%M:%fZ', recebido_em, '+' || $prazo || ' hours'))`],
        ['sem_transferencia_em_curso', 'TRANSFERENCIA_EM_CURSO', `NOT EXISTS (SELECT 1 FROM ${B} AND concluido_em IS NULL AND transferencia_ate IS NOT NULL AND ${INSTANTE} < transferencia_ate)`],
        ['dentro_do_limite', 'BILHETE_TENTATIVAS_ESGOTADAS', `NOT EXISTS (SELECT 1 FROM ${B} AND tentativas >= $limite)`],
        ...precondicoesDaPasta().map(([n,e,s])=>[n,e,`(${s.replaceAll(ATOR,'(SELECT pessoa_id FROM doc_documentos WHERE id=$entidade)')} OR EXISTS(SELECT 1 FROM doc_documentos WHERE id=$entidade AND pessoa_id IS NULL AND (EXISTS(SELECT 1 FROM doc_solicitacao_documentos WHERE documento_id=$entidade) OR EXISTS(SELECT 1 FROM cha_mensagem_documentos WHERE documento_id=$entidade))))`]),
      ],
      escritas: [
        `UPDATE doc_bilhetes SET token_hash = $token_hash, emitido_em = ${INSTANTE}, expira_em = ${expira} WHERE documento_id = $entidade AND concluido_em IS NULL AND ${MARCA}`,
        `INSERT INTO doc_bilhetes (id, documento_id, token_hash, emitido_em, expira_em) SELECT $bilhete_id, $entidade, $token_hash, ${INSTANTE}, ${expira}
      WHERE NOT EXISTS (SELECT 1 FROM ${B}) AND ${MARCA}`,
      ],
      devolver: { bilhete },
    };
  },
  resultado: async (db, id) => (await todas(db, 'SELECT d.id AS documento_id, b.expira_em FROM doc_documentos AS d JOIN doc_bilhetes AS b ON b.documento_id = d.id WHERE d.id = $id', { id })).linhas[0] ?? null,
});

operacoes.push(operacaoLeitura);
operacoes.push(operacaoAusencia);
// O aluno abre, dentro do portal, um anexo que ele mesmo mandou num pedido
// (08/12/2026, como os comprovantes do Licita). Ele continua sem acesso ao
// Drive (DOC-R08): recebe um bilhete de leitura de 2 minutos, a página o
// leva ao adaptador, que lê o arquivo no Drive e devolve o conteúdo; a
// página confere tamanho e SHA-256 antes de mostrar. Nada passa pelo Worker.
operacoes.push({
  codigo: 'DOC.DOCUMENTO.ABRIR', natureza: 'LEITURA', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos', uuids: ['documento_id'], entidadeId: (d) => d.documento_id,
  titular: `EXISTS(SELECT 1 FROM doc_documentos d WHERE d.id=$entidade AND ((${ATOR} IS NOT NULL AND d.pessoa_id=${ATOR} AND ${ANEXO_PROPRIO('d')}) OR (${ANEXO_DO_PEDIDO_PENDENTE('d','$conta')}) OR ${DO_SOLICITANTE('d.id')}))`,
  validar: (d) => (!ehUuid(d.documento_id) || Object.keys(d).some((k) => k !== 'documento_id') ? { motivo: 'CAMPO_INVALIDO' } : null),
  montar: async () => {
    const r = await emitirLeitura('$entidade', 'DOC.DOCUMENTO.ABRIR');
    return { ...r, precondicao: [['documento_recebido', 'DOCUMENTO_INDISPONIVEL', "EXISTS(SELECT 1 FROM doc_documentos WHERE id=$entidade AND estado='NO_DRIVE')"]],
      leituras: [`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) dados FROM doc_documentos WHERE id=$entidade AND ${MARCA}`] };
  },
  resultado: (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].dados) : null),
});

// DOC-R08: o titular vê os próprios documentos (nome, tipo, situação), nunca
// o ID do Drive; e a situação da pasta dele para receber anexos (DOC-R10).
const SITUACAO_DA_PASTA = `CASE WHEN NOT ${RAIZ_ALUNOS} THEN 'NAO_CONFIGURADA'
    WHEN NOT EXISTS (SELECT 1 FROM doc_pastas WHERE finalidade = 'RAIZ_ALUNOS' AND estado = 'NO_DRIVE') THEN 'INDISPONIVEL'
    WHEN EXISTS (${PASTA_DO_ATOR} AND estado = 'NO_DRIVE') THEN 'PRONTA'
    WHEN EXISTS (${PASTA_DO_ATOR}) THEN 'INDISPONIVEL'
    WHEN (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id = ${ATOR}) > 1 THEN 'A_ESCOLHER'
    WHEN NOT EXISTS (SELECT 1 FROM pes_pessoas WHERE id = ${ATOR} AND numero_usp IS NOT NULL) THEN 'SEM_NUMERO_USP'
    ELSE 'SERA_CRIADA' END`;
// pode_reenviar (08/12/2026): "Enviar de novo" em Meus documentos, com o mesmo
// arquivo e dentro do prazo do anexo; a Colação tem a retomada própria.
export const CONSULTA_DOCUMENTOS = `SELECT json_object('pasta', ${SITUACAO_DA_PASTA}, 'documentos', json((SELECT json_group_array(json(x)) FROM (
    SELECT json_object('id', d.id, 'tipo', t.nome, 'nome_arquivo', d.nome_arquivo, 'formato', d.formato, 'tamanho_bytes', d.tamanho_bytes, 'estado', d.estado,
      'recebido_em', d.recebido_em, 'conferido', d.conferido_em IS NOT NULL, 'protocolo', s.protocolo, 'solicitacao_id', s.id,
      'tipo_codigo', d.tipo_codigo, 'sha256', d.sha256,
      'substituido', EXISTS (SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id = d.id), 'pode_trocar', ${ANEXO_TROCAVEL('d')},
      'pode_reenviar', d.estado = 'AGUARDANDO_TRANSFERENCIA' AND s.id IS NOT NULL AND s.tipo_codigo <> 'COL' AND NOT EXISTS (SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id = d.id)
        AND ${INSTANTE} < strftime('%Y-%m-%dT%H:%M:%fZ', d.recebido_em, '+${PRAZO_DO_ANEXO_HORAS} hours')) AS x
    FROM doc_documentos AS d JOIN doc_tipos AS t ON t.codigo = d.tipo_codigo
    LEFT JOIN doc_solicitacao_documentos AS l ON l.documento_id = d.id LEFT JOIN sol_solicitacoes AS s ON s.id = l.solicitacao_id
    WHERE d.pessoa_id = ${ATOR} ORDER BY d.recebido_em DESC, d.id LIMIT 50)))) AS dados WHERE ${MARCA}`;
operacoes.push({
  codigo: 'DOC.DOCUMENTOS.CONSULTAR', natureza: 'LEITURA', exige: 'CONTA_INSTITUCIONAL', entidade: 'doc_documentos', entidadeId: () => null,
  validar: (d) => (Object.keys(d).length ? { motivo: 'CAMPO_INVALIDO', campo: Object.keys(d)[0] } : null),
  montar: () => ({ escritas: [], leituras: [CONSULTA_DOCUMENTOS] }),
  resultado: (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].dados) : null),
});

// Reações à conclusão das tarefas que doc pediu (fato int.TAREFA_CONCLUIDA,
// R5): o efeito no Google só aparece aqui depois de o adaptador confirmar.
// $entidade é a tarefa e $retorno o que o adaptador devolveu.
const TAREFA = (tipo, estados = "'CONCLUIDA'") => `(SELECT entidade_id FROM int_tarefas WHERE id = $entidade AND tipo_codigo = '${tipo}' AND estado IN (${estados}))`;
const reacaoConclusao = {
  fato: 'int.TAREFA_CONCLUIDA',
  conflitos: [],
  instrucoes: () => [
    // Pasta criada.
    alteracao({ tabela: 'doc_pastas', registro: 'id', campo: 'estado', anterior: 'estado', novo: "'NO_DRIVE'", de: 'doc_pastas', condicao: `id = ${TAREFA('DRIVE.PASTA.CRIAR')} AND estado = 'AGUARDANDO_CRIACAO'` }),
    `UPDATE doc_pastas SET drive_pasta_id = json_extract($retorno, '$.drive_pasta_id'), estado = 'NO_DRIVE', versao = versao + 1
      WHERE id = ${TAREFA('DRIVE.PASTA.CRIAR')} AND estado = 'AGUARDANDO_CRIACAO' AND ${MARCA}`,
    // Arquivo enviado ou documento gerado: NO_DRIVE só com o SHA-256 conferido (envio); falha definitiva, FALHA_TRANSFERENCIA.
    alteracao({ tabela: 'doc_documentos', registro: 'id', campo: 'estado', anterior: 'estado', novo: "CASE WHEN sha256 IS NULL OR sha256 = json_extract($retorno, '$.sha256') THEN 'NO_DRIVE' ELSE 'FALHA_TRANSFERENCIA' END", de: 'doc_documentos',
      condicao: `id IN (${TAREFA('DRIVE.ARQUIVO.ENVIAR')}, ${TAREFA('DOCS.DOCUMENTO.GERAR')}) AND estado = 'AGUARDANDO_TRANSFERENCIA'` }),
    `UPDATE doc_documentos SET
        estado = CASE WHEN sha256 IS NULL OR sha256 = json_extract($retorno, '$.sha256') THEN 'NO_DRIVE' ELSE 'FALHA_TRANSFERENCIA' END,
        drive_arquivo_id = CASE WHEN sha256 IS NULL OR sha256 = json_extract($retorno, '$.sha256') THEN json_extract($retorno, '$.drive_arquivo_id') END,
        transferido_em = CASE WHEN sha256 IS NULL OR sha256 = json_extract($retorno, '$.sha256') THEN ${INSTANTE} END,
        armazenamento_temporario_ref = CASE WHEN sha256 IS NULL OR sha256 = json_extract($retorno, '$.sha256') THEN NULL ELSE armazenamento_temporario_ref END,
        sha256=CASE WHEN origem='GERADO' THEN coalesce(sha256,json_extract($retorno,'$.sha256')) ELSE sha256 END,
        tamanho_bytes=CASE WHEN origem='GERADO' THEN coalesce(tamanho_bytes,json_extract($retorno,'$.tamanho_bytes')) ELSE tamanho_bytes END,
        pasta_id = coalesce((SELECT json_extract(payload_json, '$.pasta_id') FROM int_tarefas WHERE id = $entidade), pasta_id), versao = versao + 1
      WHERE id IN (${TAREFA('DRIVE.ARQUIVO.ENVIAR')}, ${TAREFA('DOCS.DOCUMENTO.GERAR')}) AND estado = 'AGUARDANDO_TRANSFERENCIA' AND ${MARCA}`,
    `UPDATE doc_documentos SET estado = 'FALHA_TRANSFERENCIA', versao = versao + 1
      WHERE id IN (${TAREFA('DRIVE.ARQUIVO.ENVIAR', "'FALHA_DEFINITIVA'")}, ${TAREFA('DOCS.DOCUMENTO.GERAR', "'FALHA_DEFINITIVA'")}) AND estado = 'AGUARDANDO_TRANSFERENCIA' AND ${MARCA}`,
    // Arquivo movido (moveTo, o ID não muda): a pasta nova do payload.
    `UPDATE doc_pastas SET drive_pasta_id=json_extract($retorno,'$.drive_pasta_id'),estado='NO_DRIVE',versao=versao+1
     WHERE id=(SELECT json_extract(payload_json,'$.pasta_id') FROM int_tarefas WHERE id=$entidade AND tipo_codigo='DRIVE.ARQUIVO.MOVER' AND estado='CONCLUIDA') AND finalidade='PESSOA' AND estado='AGUARDANDO_CRIACAO' AND ${MARCA}`,
    alteracao({ tabela: 'doc_documentos', registro: 'id', campo: 'pasta_id', anterior: 'pasta_id', novo: "(SELECT json_extract(payload_json, '$.pasta_id') FROM int_tarefas WHERE id = $entidade)", de: 'doc_documentos', condicao: `id = ${TAREFA('DRIVE.ARQUIVO.MOVER')}` }),
    `UPDATE doc_documentos SET pasta_id = (SELECT json_extract(payload_json, '$.pasta_id') FROM int_tarefas WHERE id = $entidade), versao = versao + 1 WHERE id = ${TAREFA('DRIVE.ARQUIVO.MOVER')} AND ${MARCA}`,
    // Conferência da reconciliação: o que não foi achado (ou está na lixeira) fica INDISPONIVEL; nada é apagado.
    `UPDATE doc_documentos SET estado = 'INDISPONIVEL', versao = versao + 1 WHERE estado = 'NO_DRIVE' AND id IN (SELECT json_extract(d.value, '$.id') FROM int_tarefas AS t, json_each(json_extract($retorno, '$.diferencas')) AS d
        WHERE t.id = $entidade AND t.tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' AND t.estado = 'CONCLUIDA' AND json_extract(d.value, '$.tabela') = 'doc_documentos' AND json_extract(d.value, '$.codigo') IN ('ARQUIVO_AUSENTE', 'ARQUIVO_NA_LIXEIRA')) AND ${MARCA}`,
    `UPDATE doc_pastas SET estado = 'INDISPONIVEL', versao = versao + 1 WHERE estado = 'NO_DRIVE' AND id IN (SELECT json_extract(d.value, '$.id') FROM int_tarefas AS t, json_each(json_extract($retorno, '$.diferencas')) AS d
        WHERE t.id = $entidade AND t.tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' AND t.estado = 'CONCLUIDA' AND json_extract(d.value, '$.tabela') = 'doc_pastas' AND json_extract(d.value, '$.codigo') IN ('PASTA_AUSENTE', 'PASTA_NA_LIXEIRA')) AND ${MARCA}`,
  ],
};

export const reacoes = [
  reacaoConclusao,
  {
    fato: 'pes.PESSOA_INCORPORADA',
    conflitos: [['sem_pasta_de_pessoa_duplicada', 'PASTA_DA_PESSOA_DUPLICADA', "NOT (EXISTS (SELECT 1 FROM doc_pastas WHERE pessoa_id = $entidade AND finalidade = 'PESSOA') AND EXISTS (SELECT 1 FROM doc_pastas WHERE pessoa_id = $fica AND finalidade = 'PESSOA'))"]],
    instrucoes: () => [
      alteracao({ tabela: 'doc_pastas', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'doc_pastas', condicao: 'pessoa_id = $entidade' }),
      `UPDATE doc_pastas SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
      alteracao({ tabela: 'doc_documentos', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'doc_documentos', condicao: 'pessoa_id = $entidade' }),
      `UPDATE doc_documentos SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
    ],
  },
];

// Referência de pasta informada pela administração na ficha. DOC grava o
// destino e enfileira a transferência dos anexos provisórios dessa pessoa;
// o adaptador executa a movimentação, sem apagar os arquivos históricos.
export function pastaDaPessoaInformada(){return [
 `INSERT INTO doc_pastas(id,finalidade,pessoa_id,nome,drive_pasta_id,estado,criada_em)
  SELECT $pasta_nova,'PESSOA',$entidade,substr($nome,1,200),$drive,'NO_DRIVE',${INSTANTE}
  WHERE ${MARCA} AND $drive IS NOT NULL AND NOT EXISTS(SELECT 1 FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=$entidade)`,
 alteracao({tabela:'doc_pastas',registro:'id',campo:'drive_pasta_id',de:'doc_pastas',condicao:"finalidade='PESSOA' AND pessoa_id=$entidade AND drive_pasta_id IS NOT $drive"}),
 `UPDATE doc_pastas SET drive_pasta_id=$drive,estado=CASE WHEN $drive IS NULL THEN 'AGUARDANDO_CRIACAO' ELSE 'NO_DRIVE' END,versao=versao+1 WHERE finalidade='PESSOA' AND pessoa_id=$entidade AND drive_pasta_id IS NOT $drive AND ${MARCA}`,
 ...cancelarTarefas(`SELECT t.id FROM int_tarefas t JOIN doc_documentos d ON d.id=t.entidade_id JOIN doc_pastas_solicitacoes o ON o.pasta_id=d.pasta_id JOIN doc_pastas pasta ON pasta.finalidade='PESSOA' AND pasta.pessoa_id=d.pessoa_id
 WHERE t.tipo_codigo='DRIVE.ARQUIVO.MOVER' AND t.entidade_tabela='doc_documentos' AND d.pessoa_id=$entidade AND (json_extract(t.payload_json,'$.pasta_versao') IS NOT pasta.versao OR json_extract(t.payload_json,'$.pasta_id') IS NOT pasta.id)`,'PASTA_ATUALIZADA'),
 instrucoesDeTarefa({id:UUID_SQL,tipo:'DRIVE.ARQUIVO.MOVER',modulo:'doc',entidadeTabela:'doc_documentos',entidadeId:'d.id',chave:"'mover-documento-'||d.id||'-'||pasta.id||'-v'||pasta.versao",
 de:"doc_documentos d JOIN doc_pastas_solicitacoes o ON o.pasta_id=d.pasta_id JOIN doc_pastas pasta ON pasta.finalidade='PESSOA' AND pasta.pessoa_id=d.pessoa_id",
 condicao:"d.pessoa_id=$entidade AND d.estado='NO_DRIVE' AND pasta.estado='NO_DRIVE' AND $drive IS NOT NULL AND d.pasta_id IS NOT pasta.id",
 payload:"json_object('drive_arquivo_id',d.drive_arquivo_id,'pasta_id',pasta.id,'pasta_versao',pasta.versao,'destino',json_object('pasta_drive_id',pasta.drive_pasta_id))"}),
];}
export const precondicoesPastaInformada=()=>[['pasta_sem_transferencia','PASTA_EM_TRANSFERENCIA',`($drive IS (SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=$entidade) OR NOT EXISTS(SELECT 1 FROM int_tarefas t JOIN doc_documentos d ON d.id=t.entidade_id WHERE t.tipo_codigo='DRIVE.ARQUIVO.MOVER' AND t.entidade_tabela='doc_documentos' AND t.estado='EM_EXECUCAO' AND d.pessoa_id=$entidade))`]];
