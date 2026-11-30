// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): gera, numa pasta
// temporária, as migrations de ensaio e os dados fictícios. Nada aqui vai
// para a pasta migrations/ do repositório (P2). Saídas:
//   A/          os 18 arquivos da proposta, sem nenhuma mudança, com o nome
//               da anotação "Futura migration" de cada um (CL-2 como está);
//   B/          os mesmos, com o comentário depois do ";" reposicionado para
//               a linha de cima (sql.mjs) e, no fim, o registro do ensaio em
//               sis_migracoes_registro com o sha256 do corpo (H-P1-06);
//   variantes/  as migrations descartáveis dos portões G-D1-02, H-P1-05 e
//               H-P1-06, cada uma numa pasta com o nome real do arquivo;
//   dados_ensaio.sql, manifesto.json e equivalencia.json.
// Uso: node gerar.mjs <ddl_lib_d1.mjs> <pasta de saída>
import { pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { instrucoes, semComentarios, reposicionar, MARCA_REGISTRO } from './sql.mjs';

const [lib, saida] = process.argv.slice(2);
if (existsSync(saida) && readdirSync(saida).length) throw new Error(`pasta de saída não vazia: ${saida}`);
const C = await import(pathToFileURL(lib).href);
const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
const raizBanco = join(C.PROPOSTA, '..', '..');
const origemDe = (a) => relative(join(raizBanco, '..', '..'), a.caminho);
const gravar = (caminho, texto) => { mkdirSync(join(caminho, '..'), { recursive: true }); writeFileSync(caminho, texto); };
const manifesto = [];

const literal = (s) => `'${s.replace(/'/g, "''")}'`;
const registro = ({ nome, modulo, natureza, reversivel, descricao }) => `INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em) VALUES (${literal(nome)}, ${literal(modulo)}, ${literal(natureza)}, ${reversivel}, ${literal(descricao)}, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));\n`;
// Corpo + marca + registro; a descrição leva o sha256 do corpo.
const comRegistro = (corpo, dados) => {
  const c = corpo.endsWith('\n') ? corpo : corpo + '\n';
  const h = sha(c);
  return { texto: `${c}${MARCA_REGISTRO}\n${registro({ ...dados, descricao: `${dados.descricao} corpo-sha256=${h}` })}`, corpo_sha256: h };
};
const moduloDe = (nome) => nome.match(/^[0-9]{4}_([a-z]+)_/)[1];
const unica = (texto, trecho) => { const n = texto.split(trecho).length - 1; if (n !== 1) throw new Error(`trecho com ${n} ocorrências (esperada 1): ${trecho.slice(0, 60)}`); };

// ---- A e B: os 18 arquivos da proposta ----
const proposta = C.arquivosSql(C.PROPOSTA).map((a) => ({ ...a, migration: C.analisar(a).migration }));
if (proposta.some((a) => !a.migration)) throw new Error('arquivo da proposta sem a anotação "Futura migration"');
if (new Set(proposta.map((a) => a.migration)).size !== proposta.length) throw new Error('nomes de migration repetidos');
const equivalencia = [];
for (const a of proposta) {
  gravar(join(saida, 'A', a.migration), a.sql);
  manifesto.push({ variante: 'A', arquivo: `A/${a.migration}`, origem: origemDe(a), origem_sha256: sha(a.sql), arquivo_sha256: sha(a.sql), transformacoes: [] });
  const r = reposicionar(a.sql);
  const b = comRegistro(r.sql, { nome: a.migration, modulo: moduloDe(a.migration), natureza: 'CRIACAO', reversivel: 0,
    descricao: `Ensaio P1 local: ${origemDe(a)} da proposta, com os comentários depois do ";" reposicionados (CL-2).` });
  gravar(join(saida, 'B', a.migration), b.texto);
  manifesto.push({ variante: 'B', arquivo: `B/${a.migration}`, origem: origemDe(a), origem_sha256: sha(a.sql), arquivo_sha256: sha(b.texto), corpo_sha256: b.corpo_sha256,
    transformacoes: [`${r.movidos} comentários depois do ";" movidos para a linha de cima`, 'registro do ensaio acrescentado depois da marca'] });
  // Equivalência do SQL executável, instrução a instrução (A × B sem o registro).
  const ia = instrucoes(a.sql).map((x) => semComentarios(x.texto)).filter(Boolean);
  const ib = instrucoes(b.texto).map((x) => semComentarios(x.texto)).filter(Boolean);
  const ultima = ib.pop();
  equivalencia.push({ migration: a.migration, instrucoes_A: ia.length, instrucoes_B_sem_registro: ib.length, comentarios_movidos: r.movidos,
    sql_executavel_igual: JSON.stringify(ia) === JSON.stringify(ib), ultima_de_B_e_o_registro: ultima.startsWith('INSERT INTO sis_migracoes_registro'),
    sha256_executavel_A: sha(ia.join(';\n')), sha256_executavel_B_sem_registro: sha(ib.join(';\n')) });
}

// ---- Variantes descartáveis ----
// Nas simulações, a anotação é "Futura migration, se aprovada:" ou "se fosse real:".
const simulacao = C.arquivosSql(C.SIMULACAO).map((a) => ({ ...a, migration: (a.sql.match(/Futura migration[^:\n]*:\s*(?:\n--\s*)?([0-9]{4}_[a-z0-9_]+\.sql)/) || [])[1] }));
const s91 = simulacao.find((a) => a.migration === '0041_pes_nome_social.sql');
const s92 = simulacao.find((a) => a.migration === '0042_gh_grupos_sem_departamento.sql');
if (!s91 || !s92) throw new Error('simulações 91 e 92 não encontradas pela anotação');
// O registro fixo da simulação (aplicada_em de 12/11) sai; entra o do ensaio, com o mesmo nome, módulo, natureza e reversibilidade.
const RE_REGISTRO = /\nINSERT INTO sis_migracoes_registro \(nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em\) VALUES\n {2}\('([0-9]{4}_[a-z0-9_]+\.sql)', '([a-z]+)', '([A-Z_]+)', ([01]), '((?:[^']|'')*)', NULL, NULL, '[^']+'\);\n/;
const semRegistroFixo = (a) => {
  const m = a.sql.match(RE_REGISTRO);
  if (!m || a.sql.split('INSERT INTO sis_migracoes_registro').length !== 2) throw new Error(`${a.nome}: registro da simulação fora do formato`);
  if (m[1] !== a.migration) throw new Error(`${a.nome}: o registro (${m[1]}) não é o da anotação (${a.migration})`);
  return { sql: a.sql.replace(m[0], '\n'), dados: { nome: m[1], modulo: m[2], natureza: m[3], reversivel: Number(m[4]), descricao: m[5].replace(/''/g, "'") } };
};
const semLinha = (texto, linha) => { unica(texto, `\n${linha}\n`); return texto.replace(`\n${linha}\n`, '\n'); };
const variante = (pasta, nome, texto, origem, transformacoes, corpo_sha256) => {
  gravar(join(saida, 'variantes', pasta, nome), texto);
  manifesto.push({ variante: pasta, arquivo: `variantes/${pasta}/${nome}`, origem, arquivo_sha256: sha(texto), ...(corpo_sha256 ? { corpo_sha256 } : {}), transformacoes });
};
{
  const { sql, dados } = semRegistroFixo(s91);
  const r = reposicionar(sql); const v = comRegistro(r.sql, { ...dados, descricao: `${dados.descricao} Ensaio P1 local.` });
  variante('0041-expansao', s91.migration, v.texto, origemDe(s91), ['registro fixo da simulação trocado pelo do ensaio', `${r.movidos} comentário reposicionado`], v.corpo_sha256);
}
{
  variante('0042-com-begin', s92.migration, s92.sql, origemDe(s92), ['nenhuma: a simulação como está, com BEGIN; e COMMIT;']);
  const { sql, dados } = semRegistroFixo(s92);
  const semTransacao = semLinha(semLinha(sql, 'BEGIN;'), 'COMMIT;');
  const r = reposicionar(semTransacao); const v = comRegistro(r.sql, { ...dados, descricao: `${dados.descricao} Ensaio P1 local, procedimento da seção 6.` });
  variante('0042-secao6', s92.migration, v.texto, origemDe(s92), ['linhas BEGIN; e COMMIT; retiradas: a transação é a da migration', 'registro fixo trocado pelo do ensaio', `${r.movidos} comentários reposicionados`], v.corpo_sha256);
  const semDefer = semLinha(r.sql, 'PRAGMA defer_foreign_keys = ON;');
  const w = comRegistro(semDefer, { ...dados, descricao: `${dados.descricao} Ensaio P1 local, controle sem defer_foreign_keys.` });
  variante('0042-sem-defer', s92.migration, w.texto, origemDe(s92), ['como 0042-secao6, sem a linha PRAGMA defer_foreign_keys = ON;'], w.corpo_sha256);
  // A receita comum do cenário C9, como migration.
  const receita = `-- Ensaio P1 local: a receita comum do cenário C9 do ddl.mjs como migration (controle negativo do G-D1-02).
PRAGMA defer_foreign_keys = ON;
CREATE TABLE gh_grupos_nova AS SELECT * FROM gh_grupos;
DROP TABLE gh_grupos;
ALTER TABLE gh_grupos_nova RENAME TO gh_grupos;
`;
  const x = comRegistro(receita, { ...dados, descricao: `${dados.descricao} Ensaio P1 local, receita comum (copiar, apagar, renomear).` });
  variante('0042-receita-comum', s92.migration, x.texto, 'receita do cenário C9 do ddl.mjs', ['corpo escrito pelo ensaio'], x.corpo_sha256);
}
{
  const corpo = `-- Ensaio P1 local: migration descartável que falha na última instrução (G-D1-02).
-- Antes da falha: tabela e índice novos, coluna nova numa tabela existente,
-- dados alterados e o registro da própria migration. A última instrução
-- viola o CHECK de natureza de sis_migracoes_registro.
CREATE TABLE ens_falha_tardia (id INTEGER NOT NULL PRIMARY KEY, texto TEXT NOT NULL);
CREATE INDEX ens_falha_tardia_texto ON ens_falha_tardia (texto);
ALTER TABLE pes_pessoas ADD COLUMN ensaio_falha TEXT NULL;
UPDATE pes_pessoas SET ensaio_falha = 'alterado pelo ensaio';
INSERT INTO ens_falha_tardia (id, texto) VALUES (1, 'linha ficticia');
`;
  const dados = { nome: '0043_ensaio_falha_tardia.sql', modulo: 'sis', natureza: 'CRIACAO', reversivel: 0, descricao: 'Ensaio P1 local: migration descartável que falha na última instrução.' };
  const v = comRegistro(corpo, dados);
  const texto = `${v.texto}INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em) VALUES ('0043_ensaio_falha_tardia_b.sql', 'sis', 'NATUREZA_INEXISTENTE', 0, 'Instrução que falha de propósito.', NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));\n`;
  variante('0043-falha-tardia', dados.nome, texto, 'escrita pelo ensaio', ['corpo escrito pelo ensaio; registro do ensaio; depois dele, a instrução que falha'], v.corpo_sha256);
}
for (const [n, letra] of [['0050', 'b'], ['0045', 'a']]) {
  const nome = `${n}_ensaio_ordem_${letra}.sql`;
  const corpo = `-- Ensaio P1 local: ordem de aplicação (H-P1-06). O corpo é idempotente de
-- propósito, para mostrar que o registro recusa a reaplicação manual.
CREATE TABLE IF NOT EXISTS ens_ordem_${letra} (id INTEGER NOT NULL PRIMARY KEY);
`;
  const v = comRegistro(corpo, { nome, modulo: 'sis', natureza: 'CRIACAO', reversivel: 1, descricao: `Ensaio P1 local: migration ${n} do teste de ordem.` });
  variante(`${n}-ordem`, nome, v.texto, 'escrita pelo ensaio', ['corpo escrito pelo ensaio'], v.corpo_sha256);
}

// ---- Dados fictícios ----
// dadosFicticios do ddl.mjs, sem o relógio de teste, e as linhas do cenário C8 (grade, envio, linha e escopo).
const capturado = []; C.dadosFicticios({ exec: (s) => capturado.push(s) }, { relogioControlado: false });
if (capturado.length !== 1) throw new Error('dadosFicticios mudou de forma');
const { uuid, AGORA, I_EQUIPE, P_EQUIPE, DISC, ATRIB_GH } = C;
const c8 = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal) VALUES ('${uuid(201)}', '${AGORA}', 'GH.ENVIO.APLICAR', 'SUCESSO', '${I_EQUIPE}', '${P_EQUIPE}', 'API');
INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20271', 'ATUAL', 'ENVIO', '${AGORA}');
INSERT INTO gh_envios (id, periodo_letivo_id, modo, formato, previa_assinatura, linhas_total, aplicado_em, aplicado_por_pessoa_id, execucao_id) VALUES ('${uuid(202)}', '20271', 'ABERTURA', 'grade-horaria-envio/1', '${'0'.repeat(64)}', 1, '${AGORA}', '${P_EQUIPE}', '${uuid(201)}');
INSERT INTO gh_linhas (id, periodo_letivo_id, grupo_codigo, ordem, origem, envio_id, disciplina_id, codigo_no_envio, nome_no_envio, atualizada_em) VALUES ('${uuid(203)}', '20271', 'PSA', 1, 'ENVIO', '${uuid(202)}', '${DISC}', 'PSA9901', 'Disciplina Ficticia', '${AGORA}');
INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em, definido_por_pessoa_id) VALUES ('${ATRIB_GH}', 'PSA', '${AGORA}', '${P_EQUIPE}');
`;
const dados = `-- Ensaio P1 local: dados fictícios (dadosFicticios do ddl.mjs sem o relógio de teste e as linhas do cenário C8).\n-- Nomes inventados e e-mails no domínio reservado .invalid.\n${capturado[0].trim().split('\n').map((l) => l.trim()).join('\n')}\n${c8}`;
gravar(join(saida, 'dados_ensaio.sql'), dados);
manifesto.push({ variante: 'dados', arquivo: 'dados_ensaio.sql', origem: 'dadosFicticios do ddl.mjs e linhas do cenário C8', arquivo_sha256: sha(dados), transformacoes: [] });

writeFileSync(join(saida, 'manifesto.json'), JSON.stringify(manifesto, null, 1) + '\n');
writeFileSync(join(saida, 'equivalencia.json'), JSON.stringify(equivalencia, null, 1) + '\n');
console.log(JSON.stringify({ arquivos: manifesto.length, A: proposta.length, B: proposta.length,
  comentarios_movidos_em_B: equivalencia.reduce((n, e) => n + e.comentarios_movidos, 0),
  sql_executavel_igual_em_todos: equivalencia.every((e) => e.sql_executavel_igual && e.ultima_de_B_e_o_registro && e.instrucoes_A === e.instrucoes_B_sem_registro),
  instrucoes_A: equivalencia.reduce((n, e) => n + e.instrucoes_A, 0) }));
