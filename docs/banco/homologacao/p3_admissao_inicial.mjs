// Admissão inicial do responsável na homologação (mandato 12, D-048).
// Proposta do autor, a reauditar; roda só depois da 0046 aplicada.
//
// A primeira conta com ace.ADMINISTRADOR não tem quem a admita pela API.
// Este programa gera, FORA do repositório, o SQL da manutenção direta
// registrada (GOVERNANCA.md, seção 6) que: cria a pessoa do responsável (ou
// usa uma que já existe), admite o Gmail dele em ace_admissoes (sem
// admitida_por, o único caso que a 0046 aceita), dá a ela os perfis pedidos e
// grava AUD.MANUTENCAO.REGISTRAR com as alterações (o e-mail fica omitido).
// No primeiro login do Gmail, o Worker cria a conta vinculada (MANUAL) e
// grava nela o id da conta; daí em diante, as outras admissões saem pela API
// (ACE.ADMISSAO.CONCEDER, receita p3_gmail.json).
//
// O arquivo tem o e-mail real: não versionar, apagar depois de aplicar.
// Rodar de novo é recusado pelo banco (admissão vigente para o e-mail), sem
// mudar nada: o --file do Wrangler é um batch só.
//
// Uso (responsável, D-040):
//   node docs/banco/homologacao/p3_admissao_inicial.mjs --email <gmail do responsável> --nome "<nome>" --saida <arquivo fora do repo>
//        [--pessoa <uuid de uma pessoa que já existe>] [--perfis ace.ADMINISTRADOR,int.ADMINISTRADOR,pes.ADMINISTRADOR]
//   wrangler d1 execute BANCO --env homologacao --remote --config <gerada> --file <arquivo>
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizarNome } from '../../../worker/banco/modulos/pes.mjs';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
// As mesmas regras do CHECK de ace_admissoes.email e de ACE.ADMISSAO.CONCEDER.
export const EMAIL_GMAIL = /^[^\s@]{1,64}@gmail\.com$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PERFIL = /^[a-z]{2,5}\.[A-Z_]{3,40}$/;
export const PERFIS_PADRAO = ['ace.ADMINISTRADOR', 'int.ADMINISTRADOR', 'pes.ADMINISTRADOR'];
const AGORA = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const dentro = (pasta, alvo) => { const r = relative(pasta, alvo); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };

export function gerar({ email, nome, pessoa, perfis = PERFIS_PADRAO, saida, raiz = RAIZ, novoUuid = randomUUID }) {
  if (typeof email !== 'string' || email !== email.trim().toLowerCase() || !EMAIL_GMAIL.test(email) || email.length > 74) throw new Error('E-mail inválido: um endereço @gmail.com, em minúsculas, como o Google o mostra.');
  if (pessoa !== undefined && !UUID.test(pessoa)) throw new Error('--pessoa precisa ser o UUID de uma pessoa que já existe.');
  if (pessoa === undefined && (typeof nome !== 'string' || !nome.trim() || nome.length > 500 || /[\r\n]/.test(nome))) throw new Error('Informe --nome (a pessoa é criada) ou --pessoa (a pessoa já existe).');
  if (!perfis.length || !perfis.every((p) => PERFIL.test(p)) || new Set(perfis.map((p) => p.split('.')[0])).size !== perfis.length) throw new Error('Perfis no formato modulo.PERFIL, um por módulo.');
  if (!saida || dentro(raiz, resolve(saida)) || (existsSync(dirname(resolve(saida))) && dentro(realpathSync(raiz), realpathSync(dirname(resolve(saida)))))) throw new Error('O SQL gerado fica fora do repositório (tem o e-mail real).');
  const ids = { pessoa: pessoa ?? novoUuid(), admissao: novoUuid(), evento: novoUuid(), atribuicoes: perfis.map(() => novoUuid()) };
  const seq = `(SELECT seq FROM aud_eventos WHERE execucao_id = ${q(ids.evento)})`;
  const alt = (tabela, registro, campo, valor, omitido) => `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_novo, valor_omitido) VALUES (${seq}, ${q(tabela)}, ${q(registro)}, ${q(campo)}, 'INCLUSAO', ${omitido ? 'NULL' : q(valor)}, ${omitido ? 1 : 0})`;
  const linhas = [
    '-- Gerado por docs/banco/homologacao/p3_admissao_inicial.mjs (mandato 12). Tem o e-mail real: fora do Git; apagar depois de aplicar.',
    ...(pessoa ? [] : [`INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) VALUES (${q(ids.pessoa)}, ${q(nome.trim())}, ${q(normalizarNome(nome))}, NULL, 'EQUIPE', ${AGORA}, ${AGORA});`]),
    `INSERT INTO ace_admissoes (id, email, pessoa_id, admitida_em, admitida_por_pessoa_id) VALUES (${q(ids.admissao)}, ${q(email)}, ${q(ids.pessoa)}, ${AGORA}, NULL);`,
    ...perfis.map((p, i) => { const [m, c] = p.split('.'); return `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, observacao, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES (${q(ids.atribuicoes[i])}, ${q(ids.pessoa)}, ${q(m)}, ${q(c)}, 'Responsável pela homologação', ${AGORA}, ${AGORA}, NULL);`; }),
    `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, detalhe_json) VALUES (${q(ids.evento)}, ${AGORA}, 'AUD.MANUTENCAO.REGISTRAR', 'SUCESSO', 'MANUTENCAO', json_object('motivo', 'Admissão inicial do responsável na homologação (mandato 12, D-048)', 'arquivo', 'docs/banco/homologacao/p3_admissao_inicial.mjs', 'versao', 1));`,
    ...(pessoa ? [] : [`${alt('pes_pessoas', ids.pessoa, 'nome', null, true)};`]),
    `${alt('ace_admissoes', ids.admissao, 'email', null, true)};`,
    `${alt('ace_admissoes', ids.admissao, 'pessoa_id', ids.pessoa, false)};`,
    ...perfis.map((p, i) => `${alt('ace_atribuicoes', ids.atribuicoes[i], 'perfil_codigo', p.split('.')[1], false)};`),
  ];
  return { texto: `${linhas.join('\n')}\n`, ids };
}

// As instruções do SQL gerado (sem a linha de comentário), para o ensaio local.
export const instrucoes = (texto) => texto.split('\n').filter((l) => l && !l.startsWith('--')).map((l) => l.replace(/;$/, ''));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  const valor = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  try {
    const perfis = valor('--perfis') ? valor('--perfis').split(',').map((s) => s.trim()) : PERFIS_PADRAO;
    const { texto, ids } = gerar({ email: valor('--email'), nome: valor('--nome'), pessoa: valor('--pessoa'), perfis, saida: valor('--saida') });
    writeFileSync(resolve(valor('--saida')), texto, { flag: 'wx' });
    // Só os UUIDs (sem e-mail): a pessoa do responsável entra nos valores das receitas.
    console.log(JSON.stringify({ saida: resolve(valor('--saida')), pessoa: ids.pessoa, admissao: ids.admissao, perfis }));
  } catch (e) { console.error(e.message); process.exit(2); }
}
