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

export const MODULO = 'doc';
export const LIMITE_BYTES = 10 * 1024 * 1024;
export const LIMITE_ARQUIVOS = 5;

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
      if (typeof a.nome_arquivo !== 'string' || a.nome_arquivo.length < 1 || a.nome_arquivo.length > 255) { r = { erro: { motivo: 'CAMPO_INVALIDO', campo: `arquivos[${i}].nome_arquivo` } }; break; }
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

export const reacoes = [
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
