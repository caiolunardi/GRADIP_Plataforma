// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): monta a ferramenta
// como biblioteca para rodar os mesmos cenários (C1 a C13) no SQLite em
// memória e no D1 local. Lê o ddl.mjs da árvore extraída do SHA de partida,
// confere o sha256, pega o texto até a "Linha de comando" (nada abaixo dela)
// e adapta os seguintes pontos, com conferência de ocorrência única:
//   1. novoBanco: se o ensaio instalou globalThis.ENSAIO_D1, o banco novo é
//      uma cópia do banco D1 local que o `wrangler d1 migrations apply
//      --local` criou; sem ele, nada muda (SQLite em memória).
//   2. emTransacao: se o banco tem emLote (o D1 local), o lote vai inteiro
//      num DB.batch(), porque o D1 não aceita BEGIN e COMMIT; no SQLite,
//      nada muda.
//   3. tabelasDe e esquema: o catálogo dos cenários inclui só objetos do
//      aplicativo, com o mesmo filtro usado pelo retrato do banco único.
// Acrescenta as exportações no fim do arquivo.
// Uso: node montar_lib.mjs <ddl.mjs> <sha256 esperado> <saída ddl_lib_d1.mjs>
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { FILTRO_CATALOGO } from './d1_sincrono.mjs';

const [origem, esperado, destino] = process.argv.slice(2);
const sha = (t) => createHash('sha256').update(t).digest('hex');
const texto = readFileSync(origem, 'utf8');
if (sha(texto) !== esperado) throw new Error(`ddl.mjs com sha256 ${sha(texto)}, esperado ${esperado}`);
const linhas = texto.split('\n');
const corte = linhas.findIndex((l, i) => l === '// Linha de comando' && linhas[i - 1].startsWith('// ----'));
if (corte < 0) throw new Error('marca "Linha de comando" não encontrada');
let lib = linhas.slice(0, corte - 1).join('\n') + '\n';

const trocar = (antes, depois) => {
  const n = lib.split(antes).length - 1;
  if (n !== 1) throw new Error(`trecho com ${n} ocorrências (esperada 1): ${antes.slice(0, 60)}`);
  lib = lib.replace(antes, depois);
};
trocar('function novoBanco(arquivos) {\n',
  'function novoBanco(arquivos) {\n  if (globalThis.ENSAIO_D1) return globalThis.ENSAIO_D1.novoBanco(arquivos); // ensaio P1: D1 local\n');
trocar('  const preparadas = instrucoes.map(([sql, p]) => [sql, parametros(sql, p || {})]);\n',
  '  const preparadas = instrucoes.map(([sql, p]) => [sql, parametros(sql, p || {})]);\n  if (typeof db.emLote === \'function\') return db.emLote(preparadas); // ensaio P1: o lote num DB.batch() do D1 local\n');
trocar("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  `SELECT name FROM sqlite_master WHERE type = 'table' AND ${FILTRO_CATALOGO} ORDER BY name`);
trocar("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'",
  `SELECT type, name, sql FROM sqlite_master WHERE ${FILTRO_CATALOGO}`);
lib += `
// ---- Exportações acrescentadas pelo ensaio P1 ----
export { arquivosSql, analisar, novoBanco, contagens, tabelasDe, esquema, conferirConvencoes, dadosFicticios, relogioDeTeste, acertarRelogio,
  parametros, emTransacao, falha, unidadeDeTrabalho, decidir, executar, registrarRecusa, concluirPedido, avisarAluno, salvarLinha,
  receberColacao, corrigirColacao, autorizacaoPerfil, autorizacaoConta, cenarios, RELOGIO_DO_BANCO, INSTANTE, MARCA, ATOR, PERFIL_USADO,
  PROPOSTA, SIMULACAO, AGORA, INICIO, uuid, P_ALUNO, P_EQUIPE, P_GESTOR, I_ALUNO, I_EQUIPE, I_GESTOR, PEDIDO_TRT, PEDIDO_COL_A, PEDIDO_COL_B,
  ATRIB_TRT, ATRIB_GH, DISC, DISC_PSC, S_ALUNO, S_EQUIPE, CONSULTAS, GUARDAS };
`;
writeFileSync(destino, lib);
console.log(JSON.stringify({ origem_sha256: esperado, linhas_aproveitadas: corte - 1, desvios: 4, lib_sha256: sha(lib) }));
