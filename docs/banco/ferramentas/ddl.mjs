#!/usr/bin/env node
// =====================================================================
// Ferramenta de conferência da PROPOSTA de banco (docs/banco).
// Não cria banco em lugar nenhum, não é migration e não fala com a
// Cloudflare: carrega o DDL proposto num SQLite temporário EM MEMÓRIA
// (node:sqlite), com dados fictícios, confere e descarta.
//
//   node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
//       compila o DDL, confere as convenções do MODELO_LOGICO.md §2,
//       roda os cenários de integridade e o teste de extensibilidade.
//       Também confere as dependências entre módulos (só para baixo,
//       sem ciclo) e a documentação: toda regra, decisão pendente,
//       lacuna, operação e tipo de tarefa citado existe no registro ou
//       no catálogo, todo link relativo existe.
//   node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario
//       gera docs/banco/DICIONARIO_DE_DADOS.md e docs/banco/diagramas/
//       a partir das anotações e do esquema.
//   node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
//       só compara: sai com erro se o dicionário ou um diagrama no Git
//       estiver desatualizado em relação ao DDL (detecção de divergência).
//   node --no-warnings docs/banco/ferramentas/ddl.mjs campos [--conferir]
//       gera (ou só compara) worker/banco/campos.mjs, a classe de cópia de
//       cada coluna na trilha de alterações (DP-21, D-045).
//   node --no-warnings docs/banco/ferramentas/ddl.mjs impacto <alvo>
//       análise de impacto de uma tabela, módulo, regra ou operação:
//       quem referencia, quem escreve, quais regras e cenários citam.
//       Alvo desconhecido sai com código 2. Uso em ferramentas/README.md.
//
// O SQLite local NÃO é o D1. O que só o D1 responde (atomicidade do
// batch, migrations, gatilhos, visões, índices parciais) fica para os
// portões do pacote P1 (PLANO_IMPLEMENTACAO.md).
// =====================================================================
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const emitirAviso = process.emitWarning;
process.emitWarning = (aviso, ...resto) => {
  if (String(aviso).includes('SQLite')) return;
  return emitirAviso.call(process, aviso, ...resto);
};
const { DatabaseSync } = await import('node:sqlite');

const AQUI = dirname(fileURLToPath(import.meta.url));
const BANCO = join(AQUI, '..');
const PROPOSTA = join(BANCO, 'ddl', 'proposta');
const SIMULACAO = join(BANCO, 'ddl', 'simulacao');
const DICIONARIO = join(BANCO, 'DICIONARIO_DE_DADOS.md');
const TAGS_OBRIGATORIAS = ['dominio', 'modulo', 'finalidade', 'classe', 'retencao', 'origem', 'consumidores', 'alteracao', 'exclusao'];
const LIMITE_COLUNAS_D1 = 100;
const LIMITE_PADRAO_GLOB_D1 = 50;
// Únicas colunas admitidas com nome de tabela (referência polimórfica de
// infraestrutura, MODELO_LOGICO.md, seção 2.9). Qualquer outra é recusada.
const COLUNAS_POLIMORFICAS = ['aud_eventos.entidade_tabela', 'aud_alteracoes.tabela', 'int_tarefas.entidade_tabela', 'int_divergencias.entidade_tabela', 'mig_origens.tabela_destino', 'mig_divergencias.tabela_destino'];

// ---------------------------------------------------------------------
// Leitura e análise das anotações
// ---------------------------------------------------------------------
function arquivosSql(pasta) {
  return readdirSync(pasta).filter((n) => n.endsWith('.sql')).sort().map((nome) => ({
    nome, caminho: join(pasta, nome), sql: readFileSync(join(pasta, nome), 'utf8'),
  }));
}

function extrairCheck(definicao) {
  const saida = [];
  let i = definicao.indexOf('CHECK (');
  while (i >= 0) {
    let nivel = 0; let j = i + 6;
    for (; j < definicao.length; j++) {
      if (definicao[j] === '(') nivel++;
      if (definicao[j] === ')') { nivel--; if (nivel === 0) break; }
    }
    saida.push(definicao.slice(i + 7, j));
    i = definicao.indexOf('CHECK (', j);
  }
  return saida;
}

function analisar(arquivo) {
  const linhas = arquivo.sql.split('\n');
  const r = { ...arquivo, migration: null, tabelas: [], indices: [], visoes: [], gatilhos: [], acrescimos: [], erros: [] };
  const m = arquivo.sql.match(/(?:Futura migration|Migration):\s*(?:\n--\s*)?(?:migrations\/)?([0-9]{4}_[a-z0-9_]+\.sql)/);
  r.migration = m ? m[1] : null;
  let tags = {}; let ultimaTag = null; let comentarios = []; let tabela = null;
  for (let n = 0; n < linhas.length; n++) {
    const linha = linhas[n];
    if (tabela) {
      if (linha.startsWith(');')) { r.tabelas.push(tabela); tabela = null; continue; }
      const restricao = linha.match(/^\s{2}(CHECK|FOREIGN KEY|PRIMARY KEY|UNIQUE)\b(.*?),?$/);
      if (restricao) { tabela.restricoes.push((restricao[1] + restricao[2]).trim()); continue; }
      const col = linha.match(/^\s{2}([a-z_][a-z0-9_]*)\s+(.*?)\s*--\s*(N[0-4])([^|]*)\|\s*(.*)$/);
      if (col) {
        const definicao = col[2].replace(/,\s*$/, '');
        tabela.colunas.push({ nome: col[1], definicao, classe: col[3], nota: col[4].trim(), descricao: col[5].trim(), checks: extrairCheck(definicao) });
      } else if (linha.trim()) {
        r.erros.push(`${arquivo.nome}:${n + 1}: linha de coluna sem anotação "-- Nx | descrição" em ${tabela.nome}`);
      }
      continue;
    }
    const tag = linha.match(/^-- @([a-z_]+)\s?(.*)$/);
    if (tag) { tags[tag[1]] = tag[2].trim(); ultimaTag = tag[1]; comentarios = []; continue; }
    if (linha.startsWith('--')) {
      const texto = linha.replace(/^--\s?/, '');
      if (ultimaTag && texto && !texto.startsWith('=')) tags[ultimaTag] += ' ' + texto.trim();
      else comentarios.push(texto);
      continue;
    }
    ultimaTag = null;
    // Coluna acrescida por migration posterior (pacote P3): uma linha, com a
    // mesma anotação "-- Nx | descrição" das colunas do CREATE TABLE. A
    // coluna entra na tabela anotada do arquivo de origem (juntarAcrescimos).
    const ac = linha.match(/^ALTER TABLE ([a-z0-9_]+) ADD COLUMN ([a-z_][a-z0-9_]*) (.*?);\s*--\s*(N[0-4])([^|]*)\|\s*(.*)$/);
    if (ac) {
      r.acrescimos.push({ tabela: ac[1], linha: n + 1, coluna: { nome: ac[2], definicao: ac[3], classe: ac[4], nota: ac[5].trim(), descricao: ac[6].trim(), checks: extrairCheck(ac[3]) } });
      comentarios = []; continue;
    }
    if (/^ALTER TABLE /.test(linha)) r.erros.push(`${arquivo.nome}:${n + 1}: ALTER TABLE fora do formato "ALTER TABLE t ADD COLUMN c ...; -- Nx | descrição"`);
    const ct = linha.match(/^CREATE TABLE ([a-z0-9_]+) \($/);
    if (ct) {
      if (tags.tabela !== ct[1]) r.erros.push(`${arquivo.nome}:${n + 1}: CREATE TABLE ${ct[1]} sem bloco "-- @tabela ${ct[1]}" logo antes`);
      for (const t of TAGS_OBRIGATORIAS) if (!tags[t]) r.erros.push(`${arquivo.nome}:${n + 1}: ${ct[1]} sem a anotação @${t}`);
      tabela = { nome: ct[1], tags, colunas: [], restricoes: [], arquivo: arquivo.nome, migration: r.migration };
      tags = {}; comentarios = []; continue;
    }
    const ix = linha.match(/^CREATE (UNIQUE )?INDEX ([a-z0-9_]+) ON ([a-z0-9_]+) \((.*?)\)(?: WHERE (.*?))?;\s*(?:--\s*(.*))?$/);
    if (ix) {
      if (!ix[6]) r.erros.push(`${arquivo.nome}:${n + 1}: índice ${ix[2]} sem o motivo em comentário`);
      r.indices.push({ nome: ix[2], unico: !!ix[1], tabela: ix[3], colunas: ix[4], condicao: ix[5] || '', motivo: ix[6] || '' });
      comentarios = []; continue;
    }
    if (/^CREATE (UNIQUE )?INDEX /.test(linha)) r.erros.push(`${arquivo.nome}:${n + 1}: índice fora do formato de uma linha`);
    const cv = linha.match(/^CREATE VIEW ([a-z0-9_]+) AS/);
    if (cv) { r.visoes.push({ nome: cv[1], comentario: comentarios.join(' ').trim() }); comentarios = []; continue; }
    const cg = linha.match(/^CREATE TRIGGER ([a-z0-9_]+) (BEFORE|AFTER) (UPDATE|DELETE|INSERT) ON ([a-z0-9_]+)/);
    if (cg) { r.gatilhos.push({ nome: cg[1], quando: `${cg[2]} ${cg[3]}`, tabela: cg[4], comentario: comentarios.join(' ').trim() }); continue; }
    if (linha.trim() === '') comentarios = [];
  }
  return r;
}

// As colunas acrescidas por ALTER TABLE entram na tabela anotada, com a
// nota "acrescida em <migration>", para as convenções e o dicionário.
function juntarAcrescimos(analises) {
  const tabelas = new Map(analises.flatMap((a) => a.tabelas.map((t) => [t.nome, t])));
  for (const a of analises) for (const x of a.acrescimos) {
    const t = tabelas.get(x.tabela);
    if (!t) { a.erros.push(`${a.nome}:${x.linha}: ALTER TABLE ${x.tabela} sem tabela anotada antes`); continue; }
    t.colunas.push({ ...x.coluna, nota: [x.coluna.nota, `acrescida em ${a.migration ?? a.nome}`].filter(Boolean).join(' ') });
  }
  return analises;
}
const analisarTodos = (arquivos) => juntarAcrescimos(arquivos.map(analisar));

// ---------------------------------------------------------------------
// Banco temporário em memória
// ---------------------------------------------------------------------
function novoBanco(arquivos) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const a of arquivos) {
    try { db.exec(a.sql); } catch (e) { throw new Error(`${a.nome}: ${e.message}`); }
  }
  return db;
}
const tabelasDe = (db) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((x) => x.name);
const esquema = (db) => new Map(db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all().map((x) => [`${x.type}:${x.name}`, x.sql]));
function contagens(db) { const m = new Map(); for (const t of tabelasDe(db)) m.set(t, db.prepare(`SELECT count(*) AS n FROM "${t}"`).get().n); return m; }

function indicesDaTabela(db, tabela) {
  return db.prepare(`PRAGMA index_list("${tabela}")`).all().map((ix) => ({
    nome: ix.name, unico: !!ix.unique, parcial: !!ix.partial, origem: ix.origin,
    colunas: db.prepare(`PRAGMA index_info("${ix.name}")`).all().sort((a, b) => a.seqno - b.seqno).map((c) => c.name),
  }));
}
function chavesEstrangeiras(db, tabela) {
  const porId = new Map();
  for (const fk of db.prepare(`PRAGMA foreign_key_list("${tabela}")`).all()) {
    if (!porId.has(fk.id)) porId.set(fk.id, { tabela: fk.table, de: [], para: [], aoExcluir: fk.on_delete, aoAtualizar: fk.on_update });
    porId.get(fk.id).de.push(fk.from); porId.get(fk.id).para.push(fk.to);
  }
  return [...porId.values()];
}
function colunasDaTabela(db, tabela) { return db.prepare(`PRAGMA table_xinfo("${tabela}")`).all(); }

// ---------------------------------------------------------------------
// Conferência das convenções (MODELO_LOGICO.md, seção 2)
// ---------------------------------------------------------------------
function conferirConvencoes(db, analises, modulos) {
  const erros = []; const avisos = [];
  const anotadas = new Map();
  for (const a of analises) { erros.push(...a.erros); for (const t of a.tabelas) anotadas.set(t.nome, t); }
  for (const tabela of tabelasDe(db)) {
    const t = anotadas.get(tabela);
    if (!t) { erros.push(`${tabela}: tabela sem anotação`); continue; }
    if (!tabela.startsWith(t.tags.modulo + '_')) erros.push(`${tabela}: nome não começa pelo módulo "${t.tags.modulo}_"`);
    if (!modulos.has(t.tags.modulo)) erros.push(`${tabela}: módulo "${t.tags.modulo}" não registrado em sis_modulos`);
    const cols = colunasDaTabela(db, tabela);
    if (cols.length > LIMITE_COLUNAS_D1) erros.push(`${tabela}: ${cols.length} colunas, acima do limite do D1 (${LIMITE_COLUNAS_D1})`);
    const anotadasCols = new Set(t.colunas.map((c) => c.nome));
    for (const c of cols) if (!anotadasCols.has(c.name)) erros.push(`${tabela}.${c.name}: coluna sem anotação`);
    for (const c of cols) if (/(^|_)tabela(_|$)/.test(c.name) && !COLUNAS_POLIMORFICAS.includes(`${tabela}.${c.name}`)) erros.push(`${tabela}.${c.name}: referência polimórfica fora das seis colunas admitidas (MODELO_LOGICO.md, seção 2.9)`);
    const indices = indicesDaTabela(db, tabela);
    const pk = cols.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk).map((c) => c.name);
    const cobertas = [pk, ...indices.map((i) => i.colunas)];
    const unicas = [pk, ...indices.filter((i) => i.unico && !i.parcial).map((i) => i.colunas)].filter((cs) => cs.length);
    const excecoes = [...String(t.tags.fk_sem_indice || '').split(':')[0].matchAll(/\(([^)]*)\)/g)].map((m) => m[1].split(',').map((x) => x.trim()).join(','));
    for (const fk of chavesEstrangeiras(db, tabela)) {
      const comecaPorEla = cobertas.some((cs) => fk.de.every((c, i) => cs[i] === c));
      const chaveUnicaPrefixo = unicas.some((cs) => cs.length <= fk.de.length && cs.every((c, i) => fk.de[i] === c));
      const declarada = excecoes.includes(fk.de.join(','));
      if (declarada && (comecaPorEla || chaveUnicaPrefixo)) avisos.push(`${tabela} (${fk.de.join(', ')}): exceção @fk_sem_indice declarada, mas a chave já tem índice`);
      if (!comecaPorEla && !chaveUnicaPrefixo && !declarada) erros.push(`${tabela} (${fk.de.join(', ')}) → ${fk.tabela}: chave estrangeira sem índice que comece por ela`);
      if (fk.aoExcluir !== 'NO ACTION' || fk.aoAtualizar !== 'NO ACTION') erros.push(`${tabela} → ${fk.tabela}: ação ${fk.aoExcluir}/${fk.aoAtualizar}; a convenção é NO ACTION`);
    }
  }
  for (const a of analises) {
    for (const g of a.sql.matchAll(/GLOB '([^']*)'/g)) {
      if (Buffer.byteLength(g[1], 'utf8') > LIMITE_PADRAO_GLOB_D1) erros.push(`${a.nome}: padrão GLOB com mais de ${LIMITE_PADRAO_GLOB_D1} bytes: '${g[1]}'`);
    }
    for (const ix of a.indices) if (!tabelasDe(db).includes(ix.tabela)) avisos.push(`${a.nome}: índice ${ix.nome} sobre tabela de outro arquivo (${ix.tabela})`);
  }
  return { erros, avisos };
}

// ---------------------------------------------------------------------
// Cenários com dados fictícios (nenhum dado real; nomes e e-mails
// inventados em domínio reservado .invalid)
// ---------------------------------------------------------------------
const AGORA = '2027-03-01T12:00:00.000Z';
const INICIO = '2027-02-01T00:00:00.000Z';
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const P_ALUNO = uuid(1); const P_EQUIPE = uuid(2); const P_GESTOR = uuid(3);
const I_ALUNO = uuid(11); const I_EQUIPE = uuid(12); const I_GESTOR = uuid(13);
const PEDIDO_TRT = uuid(21); const PEDIDO_COL_A = uuid(22); const PEDIDO_COL_B = uuid(23);
const ATRIB_TRT = uuid(31); const ATRIB_GH = uuid(32);
const DISC = 'disc_' + uuid(41); const DISC_PSC = 'disc_' + uuid(43);
const S_ALUNO = uuid(51); const S_EQUIPE = uuid(52);

function dadosFicticios(db, { relogioControlado = true } = {}) {
  db.exec(`
    INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20271', 2027, 1, '${AGORA}');
    INSERT INTO pes_pessoas (id, nome, nome_normalizado, origem, criada_em, atualizada_em) VALUES
      ('${P_ALUNO}', 'Pessoa Ficticia Um', 'pessoa ficticia um', 'EQUIPE', '${AGORA}', '${AGORA}'),
      ('${P_EQUIPE}', 'Pessoa Ficticia Dois', 'pessoa ficticia dois', 'EQUIPE', '${AGORA}', '${AGORA}'),
      ('${P_GESTOR}', 'Pessoa Ficticia Tres', 'pessoa ficticia tres', 'EQUIPE', '${AGORA}', '${AGORA}');
    INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES
      ('${I_ALUNO}', 'GOOGLE', 'sub-ficticio-1', 'um@exemplo.invalid', '${P_ALUNO}', 'MANUAL', '${AGORA}', '${AGORA}'),
      ('${I_EQUIPE}', 'GOOGLE', 'sub-ficticio-2', 'dois@exemplo.invalid', '${P_EQUIPE}', 'MANUAL', '${AGORA}', '${AGORA}'),
      ('${I_GESTOR}', 'GOOGLE', 'sub-ficticio-3', 'tres@exemplo.invalid', '${P_GESTOR}', 'MANUAL', '${AGORA}', '${AGORA}');
    INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES
      ('${S_ALUNO}', '${I_ALUNO}', '${'a'.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}'),
      ('${S_EQUIPE}', '${I_EQUIPE}', '${'b'.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}');
    INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES
      ('${ATRIB_TRT}', '${P_EQUIPE}', 'trt', 'ADMINISTRADOR', '${INICIO}', '${INICIO}', '${P_GESTOR}'),
      ('${ATRIB_GH}', '${P_EQUIPE}', 'gh', 'SECRETARIA', '${INICIO}', '${INICIO}', '${P_GESTOR}');
    INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em)
      VALUES ('${PEDIDO_TRT}', 'TRT', 'chave-ficticia-trt-1', 'PORTAL', '${I_ALUNO}', 'um@exemplo.invalid', '${P_ALUNO}', 'CONFIRMADA', '20271', '${AGORA}', 'PENDENTE', '${AGORA}');
    INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES ('${PEDIDO_TRT}', 1);
    INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, criada_em, atualizada_em) VALUES
      ('${DISC}', 'PSA9901', 'Disciplina Ficticia', 'IP', 'ATIVA', '${AGORA}', '${AGORA}');
  `);
  if (relogioControlado) relogioDeTeste(db);
}
// Relógio controlado, só no banco de teste. A instrução 1 da unidade de
// trabalho lê o relógio do banco ('now'), como em produção; este gatilho
// troca o instante que ela gravou na marca pelo de teste_relogio, para o
// cenário fixar a hora da decisão. Nada mais do batch lê hora: a guarda,
// a classificação e as escritas leem o instante da marca. O cenário C13g
// roda sem o gatilho, com o relógio real do SQLite.
function relogioDeTeste(db) {
  db.exec(`CREATE TABLE teste_relogio (agora TEXT NOT NULL);
    INSERT INTO teste_relogio (agora) VALUES ('${AGORA}');
    CREATE TRIGGER teste_relogio_na_marca AFTER INSERT ON sis_execucoes_em_curso
    BEGIN UPDATE sis_execucoes_em_curso SET iniciada_em = (SELECT agora FROM teste_relogio) WHERE execucao_id = NEW.execucao_id; END;`);
}
const acertarRelogio = (db, instante) => db.exec(`UPDATE teste_relogio SET agora = '${instante}'`);

// Só os parâmetros que a instrução usa ($nome), conferidos antes do
// BEGIN: parâmetro sem valor é erro da ferramenta, não batch recusado.
function parametros(sql, p) {
  const saida = {};
  for (const [, nome] of sql.matchAll(/\$([a-z_]+)/g)) {
    if (p[nome] === undefined) throw new Error(`instrução sem o parâmetro $${nome}: ${sql.slice(0, 80)}`);
    saida[nome] = p[nome];
  }
  return saida;
}
// Um batch: todas as instruções numa transação. SELECT devolve a linha
// (leituras); as demais, quantas linhas mudaram (mudancas).
function emTransacao(db, instrucoes) {
  const preparadas = instrucoes.map(([sql, p]) => [sql, parametros(sql, p || {})]);
  db.exec('BEGIN');
  try {
    const mudancas = []; const leituras = [];
    for (const [sql, valores] of preparadas) {
      const instrucao = db.prepare(sql);
      if (/^\s*SELECT\b/.test(sql)) leituras.push(instrucao.get(valores)); else mudancas.push(instrucao.run(valores).changes);
    }
    db.exec('COMMIT');
    return { ok: true, mudancas, leituras };
  } catch (e) { db.exec('ROLLBACK'); return { ok: false, erro: e.message }; }
}
function espera(cond, texto, resultados) { resultados.push({ ok: !!cond, texto }); }
function falha(db, sql) { try { db.exec(sql); return null; } catch (e) { return e.message; } }

// Unidade de trabalho (INTEGRIDADE_E_CONCORRENCIA.md, seção 3).
// Instrução 1: a marca entra com o instante da decisão, lido do relógio
// do banco; é a única leitura de hora do batch. Instrução 2, a guarda: a
// marca só é admitida se valem, nesse instante e no estado da transação,
// a autorização (A, ACE-R09), a pré-condição de negócio (B) e a execução
// nova (C). Instrução 3, a classificação: as mesmas condições, montadas da
// mesma lista e com o mesmo instante, só para o Worker saber depois por
// que a marca não foi admitida; ela não decide nenhuma instrução. As
// escritas só agem com a marca admitida e gravam o mesmo instante.
// No SQLite, 'now' é UTC, com milissegundos (%f), e tem o mesmo valor em
// toda a instrução; o formato é o das datas do DDL. No D1, o portão
// G-D1-01 confere o mesmo (PLANO_IMPLEMENTACAO.md, seção 4).
const RELOGIO_DO_BANCO = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const INSTANTE = '(SELECT iniciada_em FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
const MARCA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)';
const ATOR = '(SELECT pessoa_id FROM ace_identidades WHERE id = $conta)';
const PERFIL_USADO = '(SELECT perfil_codigo FROM ace_atribuicoes WHERE id = $atribuicao)';
// [condição, motivo da recusa, SQL em função do instante t], na ordem em
// que o motivo é escolhido: a causa (bloqueio, revogação, vigência) antes
// da sessão, porque revogar e bloquear também encerram as sessões
// (ACE-R06). Na guarda e na classificação, t é o instante da decisão; na
// checagem prévia do Worker, a hora dele ($agora). Início inclusivo; fim
// da atribuição e expiração da sessão exclusivos.
const CONTA_ATIVA = ['conta_ativa', 'CONTA_BLOQUEADA', () => 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND bloqueada_em IS NULL)'];
const SESSAO_ABERTA = ['sessao_aberta', 'SESSAO_INVALIDA', (t) => `EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND identidade_id = $conta AND encerrada_em IS NULL AND ${t} < expira_em)`];
const autorizacaoPerfil = (operacao, escopo) => [
  CONTA_ATIVA,
  ['atribuicao_da_conta', 'ATRIBUICAO_DE_OUTRA_CONTA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta WHERE a.id = $atribuicao AND (a.pessoa_id = i.pessoa_id OR a.unidade_id = i.unidade_id))'],
  ['atribuicao_nao_revogada', 'ATRIBUICAO_REVOGADA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)'],
  ['atribuicao_vigente', 'ATRIBUICAO_FORA_DA_VIGENCIA', (t) => `EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND inicio_em <= ${t} AND (fim_em IS NULL OR ${t} < fim_em))`],
  ['perfil_com_operacao', 'PERFIL_SEM_OPERACAO', () => `EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_perfis AS p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1 JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo JOIN ace_operacoes AS o ON o.codigo = po.operacao_codigo AND o.ativa = 1 WHERE a.id = $atribuicao AND po.operacao_codigo = '${operacao}')`],
  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', () => escopo]] : []),
  SESSAO_ABERTA,
];
const autorizacaoConta = (operacao, titular) => [
  CONTA_ATIVA,
  ['operacao_ativa', 'OPERACAO_INATIVA', () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND ativa = 1)`],
  ...(titular ? [['titular', 'FORA_DO_ESCOPO', () => titular]] : []),
  SESSAO_ABERTA,
];
function unidadeDeTrabalho({ operacao, autorizacao, precondicao, entidade, p, escritas }) {
  const condicoes = autorizacao.map(([nome, , sql]) => [nome, sql(INSTANTE)]);
  const guarda = [...condicoes.map(([, sql]) => sql), precondicao, 'NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)'].join('\n        AND ');
  const classificacao = `SELECT m.admitida, m.iniciada_em AS instante,
        ${condicoes.map(([nome, sql]) => `${sql} AS ${nome}`).join(',\n        ')},
        ${precondicao} AS precondicao,
        e.operacao_codigo AS anterior_operacao, e.resultado AS anterior_resultado, e.ator_identidade_id AS anterior_conta,
        json_extract(e.detalhe_json, '$.operacao') AS anterior_pedida
      FROM sis_execucoes_em_curso AS m LEFT JOIN aud_eventos AS e ON e.execucao_id = m.execucao_id
      WHERE m.execucao_id = $exec`;
  return {
    operacao, autorizacao, entidade, p,
    instrucoes: [
      [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em) VALUES ($exec, '${operacao}', ${RELOGIO_DO_BANCO})`, p],
      [`UPDATE sis_execucoes_em_curso SET admitida = 1
      WHERE execucao_id = $exec
        AND ${guarda}`, p],
      [classificacao, p],
      ...escritas.map((sql) => [sql, p]),
      ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],
    ],
  };
}
// O que o Worker responde, só com o resultado do batch (seção 3, tabela):
// a linha da classificação, que traz a admissão e o instante da decisão.
function decidir(res, uw) {
  if (!res.ok) return { resposta: 'FALHA', motivo: res.erro };
  const c = res.leituras[0];
  if (!c) return { resposta: 'FALHA', motivo: 'SEM_CLASSIFICACAO' };
  const instante = c.instante;
  if (c.admitida === 1) return { resposta: 'SUCESSO', instante };
  const falsas = uw.autorizacao.filter(([nome]) => c[nome] !== 1);
  if (falsas.length) return { resposta: 'NEGADO', motivo: falsas[0][1], falsas: falsas.map(([nome]) => nome), chaveLivre: c.anterior_resultado === null, instante };
  if (c.anterior_resultado !== null) {
    const mesmaConta = c.anterior_conta === (uw.p.conta ?? null);
    const mesmaOperacao = c.anterior_operacao === uw.operacao || (c.anterior_operacao === 'ACE.ACESSO.NEGAR' && c.anterior_pedida === uw.operacao);
    return mesmaConta && mesmaOperacao ? { resposta: 'REPETICAO', registrado: c.anterior_resultado, instante } : { resposta: 'RECUSADO', motivo: 'CHAVE_REAPROVEITADA', instante };
  }
  if (c.precondicao !== 1) return { resposta: 'CONFLITO', instante };
  return { resposta: 'FALHA', motivo: 'MARCA_NAO_ADMITIDA', instante };
}
function executar(db, uw) { const res = emTransacao(db, uw.instrucoes); return { ...res, decisao: decidir(res, uw) }; }
// Recusa dentro da escrita: segundo batch, só o evento ACE.ACESSO.NEGAR,
// sem dado pessoal além do ator, com o instante da decisão. Se a chave já
// tem evento (repetição depois da revogação), a recusa vai noutra chave e
// nada do que foi registrado é devolvido.
function registrarRecusa(db, uw, decisao, outraChave) {
  const registro = decisao.chaveLivre ? uw.p.exec : outraChave;
  return emTransacao(db, [[`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, detalhe_json)
      SELECT $registro, $instante, 'ACE.ACESSO.NEGAR', 'NEGADO', $motivo, $conta, ${ATOR}, $sessao, 'API', $tabela, $entidade,
             json_object('operacao', $operacao, 'execucao_pedida', $exec, 'condicoes_falsas', json($falsas))
      WHERE NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $registro)`,
  { ...uw.p, registro, instante: decisao.instante, motivo: decisao.motivo, operacao: uw.operacao, tabela: uw.entidade[0], entidade: uw.entidade[1], falsas: JSON.stringify(decisao.falsas) }]]);
}

// TRT.PEDIDO.CONCLUIR (PERFIL): o exemplo da seção 3.
function concluirPedido(exec, versao, { atribuicao = ATRIB_TRT, conta = I_EQUIPE, sessao = S_EQUIPE } = {}) {
  return unidadeDeTrabalho({
    operacao: 'TRT.PEDIDO.CONCLUIR', autorizacao: autorizacaoPerfil('TRT.PEDIDO.CONCLUIR'), entidade: ['sol_solicitacoes', PEDIDO_TRT],
    precondicao: "EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')",
    p: { exec, conta, sessao, atribuicao, id: PEDIDO_TRT, versao },
    escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${INSTANTE}, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', $conta, ${ATOR}, ${PERFIL_USADO}, $sessao, 'API', 'sol_solicitacoes', $id WHERE ${MARCA}`,
      `UPDATE sol_solicitacoes SET estado_codigo = 'CONCLUIDO', estado_alterado_em = ${INSTANTE}, encerrado_em = ${INSTANTE}, versao = versao + 1
      WHERE id = $id AND ${MARCA}`,
      `INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT $id, 'TRT', 'ESTADO_ALTERADO', ${INSTANTE}, 'PENDENTE', 'CONCLUIDO', $versao + 1, ${ATOR}, $exec, 1 WHERE ${MARCA}`,
      `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT seq, 'sol_solicitacoes', $id, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO' FROM aud_eventos WHERE execucao_id = $exec AND ${MARCA}`,
    ],
  });
}

// Controle do cenário C12d e nada mais: o molde da versão auditada
// (commit 0bfa1b9), em que a marca só lia a pré-condição de negócio e a
// permissão ficava na conferência prévia do Worker (achado B-01).
function concluirPedidoComoNaVersaoAuditada(execucao, versaoLida) {
  const p = { exec: execucao, agora: AGORA, ident: I_EQUIPE, pessoa: P_EQUIPE, id: PEDIDO_TRT, versao: versaoLida };
  const marca = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
  return [
    [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
      SELECT $exec, 'TRT.PEDIDO.CONCLUIR', $agora
      WHERE EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)`, p],
    [`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, canal, entidade_tabela, entidade_id)
      SELECT $exec, $agora, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', $ident, $pessoa, 'ADMINISTRADOR', 'API', 'sol_solicitacoes', $id WHERE ${marca}`, p],
    [`UPDATE sol_solicitacoes SET estado_codigo = 'CONCLUIDO', estado_alterado_em = $agora, encerrado_em = $agora, versao = versao + 1
      WHERE id = $id AND ${marca}`, p],
    [`INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT $id, 'TRT', 'ESTADO_ALTERADO', $agora, 'PENDENTE', 'CONCLUIDO', $versao + 1, $pessoa, $exec, 1 WHERE ${marca}`, p],
    [`INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT seq, 'sol_solicitacoes', $id, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO' FROM aud_eventos WHERE execucao_id = $exec AND ${marca}`, p],
    ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],
  ];
}

// Controle do cenário C13h e nada mais: o molde da entrega a5e58d5, em que
// a guarda e as datas usavam a hora capturada pelo Worker antes do batch
// ($agora), e não o relógio do banco (resíduo do B-01 na reauditoria). As
// escritas são as de concluirPedido, com $agora e a marca sem admissão.
function concluirPedidoComoEmA5e58d5(exec, versao, agora) {
  const uw = concluirPedido(exec, versao);
  const marca = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
  const guarda = [...uw.autorizacao.map(([, , f]) => f('$agora')),
    "EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')",
    'NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)'].join('\n        AND ');
  const p = { ...uw.p, agora };
  return [
    [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
      SELECT $exec, 'TRT.PEDIDO.CONCLUIR', $agora
      WHERE ${guarda}`, p],
    ...uw.instrucoes.slice(3, -1).map(([sql]) => [sql.replaceAll(INSTANTE, '$agora').replaceAll(MARCA, marca), p]),
    ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],
  ];
}

// TRT.ALUNO.AVISAR (PERFIL): alteração que cria mensagem e tarefa no
// mesmo batch. Pré-condição simplificada: a confirmação de aviso repetido
// (TRT-R07) é do pacote P4.
function avisarAluno(exec, tarefa, mensagem) {
  return unidadeDeTrabalho({
    operacao: 'TRT.ALUNO.AVISAR', autorizacao: autorizacaoPerfil('TRT.ALUNO.AVISAR'), entidade: ['sol_solicitacoes', PEDIDO_TRT],
    precondicao: "EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND tipo_codigo = 'TRT') AND NOT EXISTS (SELECT 1 FROM sol_notificacoes WHERE solicitacao_id = $id AND finalidade = 'AVISO')",
    p: { exec, conta: I_EQUIPE, sessao: S_EQUIPE, atribuicao: ATRIB_TRT, id: PEDIDO_TRT, tarefa, mensagem },
    escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${INSTANTE}, 'TRT.ALUNO.AVISAR', 'SUCESSO', $conta, ${ATOR}, ${PERFIL_USADO}, $sessao, 'API', 'sol_solicitacoes', $id WHERE ${MARCA}`,
      `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, disponivel_em, criada_em)
      SELECT $tarefa, 'GMAIL.MENSAGEM.ENVIAR', 'trt', 'int_mensagens', $mensagem, 'aviso-' || $mensagem, 'PENDENTE', ${INSTANTE}, ${INSTANTE} WHERE ${MARCA}`,
      `INSERT INTO int_mensagens (id, modulo_codigo, finalidade, estado, assunto, corpo_texto, tarefa_id, criada_em)
      SELECT $mensagem, 'trt', 'TRT.AVISO', 'PRONTA', 'Aviso ficticio', 'Texto ficticio do aviso.', $tarefa, ${INSTANTE} WHERE ${MARCA}`,
      `INSERT INTO int_mensagem_destinatarios (mensagem_id, endereco, papel, pessoa_id)
      SELECT $mensagem, 'um@exemplo.invalid', 'PARA', solicitante_pessoa_id FROM sol_solicitacoes WHERE id = $id AND ${MARCA}`,
      `INSERT INTO sol_notificacoes (solicitacao_id, mensagem_id, finalidade, criada_em) SELECT $id, $mensagem, 'AVISO', ${INSTANTE} WHERE ${MARCA}`,
    ],
  });
}

// GH.LINHA.SALVAR (PERFIL com escopo por recurso, GH-R07): a SECRETARIA
// só grava as abas de gh_escopos_edicao; o ADMINISTRADOR, qualquer aba.
const ESCOPO_GRADE = "(EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND modulo_codigo = 'gh' AND perfil_codigo = 'ADMINISTRADOR') OR EXISTS (SELECT 1 FROM gh_escopos_edicao AS e JOIN gh_linhas AS l ON l.grupo_codigo = e.grupo_codigo WHERE e.atribuicao_id = $atribuicao AND l.id = $linha))";
function salvarLinha(exec, linha, sala, versao) {
  return unidadeDeTrabalho({
    operacao: 'GH.LINHA.SALVAR', autorizacao: autorizacaoPerfil('GH.LINHA.SALVAR', ESCOPO_GRADE), entidade: ['gh_linhas', linha],
    precondicao: "EXISTS (SELECT 1 FROM gh_linhas AS l JOIN gh_grades AS g ON g.periodo_letivo_id = l.periodo_letivo_id WHERE l.id = $linha AND l.versao = $versao AND l.retirada_em IS NULL AND g.situacao = 'ATUAL')",
    p: { exec, conta: I_EQUIPE, sessao: S_EQUIPE, atribuicao: ATRIB_GH, linha, sala, versao },
    escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${INSTANTE}, 'GH.LINHA.SALVAR', 'SUCESSO', $conta, ${ATOR}, ${PERFIL_USADO}, $sessao, 'API', 'gh_linhas', $linha WHERE ${MARCA}`,
      `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT e.seq, 'gh_linhas', $linha, 'sala', 'ALTERACAO', l.sala, $sala FROM aud_eventos AS e JOIN gh_linhas AS l ON l.id = $linha WHERE e.execucao_id = $exec AND ${MARCA}`,
      `UPDATE gh_linhas SET sala = $sala, atualizada_em = ${INSTANTE}, atualizada_por_pessoa_id = ${ATOR}, versao = versao + 1 WHERE id = $linha AND ${MARCA}`,
    ],
  });
}

// COL.PEDIDO.ENVIAR (CONTA_INSTITUCIONAL): protocolo sem RETURNING
// (seção 5), com todas as instruções presas à marca.
function receberColacao(id, chave, exec) {
  return unidadeDeTrabalho({
    operacao: 'COL.PEDIDO.ENVIAR', autorizacao: autorizacaoConta('COL.PEDIDO.ENVIAR'), entidade: ['sol_solicitacoes', id], precondicao: '1',
    p: { exec, id, chave, conta: I_ALUNO, sessao: S_ALUNO },
    escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${INSTANTE}, 'COL.PEDIDO.ENVIAR', 'SUCESSO', $conta, ${ATOR}, $sessao, 'API', 'sol_solicitacoes', $id WHERE ${MARCA}`,
      `INSERT INTO sol_sequencias_protocolo (tipo_codigo, periodo_chave, ultimo_numero) SELECT 'COL', '20271', 0 WHERE ${MARCA} ON CONFLICT (tipo_codigo, periodo_chave) DO NOTHING`,
      `UPDATE sol_sequencias_protocolo SET ultimo_numero = ultimo_numero + 1 WHERE tipo_codigo = 'COL' AND periodo_chave = '20271' AND ${MARCA}`,
      `INSERT INTO sol_solicitacoes (id, tipo_codigo, protocolo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em)
      SELECT $id, 'COL', t.prefixo_protocolo || '-' || s.periodo_chave || '-' || substr('00000' || s.ultimo_numero, -5), $chave, 'PORTAL', $conta, 'um@exemplo.invalid', ${ATOR}, 'CONFIRMADA', '20271', ${INSTANTE}, 'RECEBIDO', ${INSTANTE}
      FROM sol_sequencias_protocolo AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo
      WHERE s.tipo_codigo = 'COL' AND s.periodo_chave = '20271' AND ${MARCA}`,
    ],
  });
}

// COL.PEDIDO.CORRIGIR (CONTA_INSTITUCIONAL sobre o próprio pedido): a
// pré-condição de negócio lê só col_pedidos (cenário C11c).
function corrigirColacao(exec) {
  return unidadeDeTrabalho({
    operacao: 'COL.PEDIDO.CORRIGIR', entidade: ['sol_solicitacoes', PEDIDO_COL_A],
    autorizacao: autorizacaoConta('COL.PEDIDO.CORRIGIR', 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND identidade_id = $conta)'),
    precondicao: 'EXISTS (SELECT 1 FROM col_pedidos WHERE solicitacao_id = $id AND conferencia_iniciada_em IS NULL)',
    p: { exec, conta: I_ALUNO, sessao: S_ALUNO, id: PEDIDO_COL_A },
    escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id)
      SELECT $exec, ${INSTANTE}, 'COL.PEDIDO.CORRIGIR', 'SUCESSO', $conta, ${ATOR}, $sessao, 'API', 'sol_solicitacoes', $id WHERE ${MARCA}`,
    ],
  });
}

function cenarios(proposta, simulacao) {
  const r = [];
  // C1. Unidade de trabalho com guarda e versão.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const a = executar(db, concluirPedido(uuid(101), 1));
    espera(a.ok && a.mudancas.join() === '1,1,1,1,1,1,1' && a.decisao.resposta === 'SUCESSO', 'C1a: conclusão autorizada com a versão lida: a marca entra com o instante da decisão, a guarda a admite, o batch grava evento, estado, linha do tempo e alteração e tira a marca (1,1,1,1,1,1,1): SUCESSO', r);
    const b = executar(db, concluirPedido(uuid(102), 1));
    espera(b.ok && b.mudancas.join() === '1,0,0,0,0,0,1' && b.decisao.resposta === 'CONFLITO', 'C1b: outra conclusão com a versão já superada: a marca entra e sai sem ser admitida, e nada do negócio muda (1,0,0,0,0,0,1); a classificação do mesmo batch dá CONFLITO', r);
    const c = executar(db, concluirPedido(uuid(101), 2));
    espera(c.ok && c.mudancas.join() === '1,0,0,0,0,0,1' && c.decisao.resposta === 'REPETICAO' && c.decisao.registrado === 'SUCESSO', 'C1c: repetir a mesma execução (mesmo execucao_id) não reaplica nada (1,0,0,0,0,0,1); a classificação dá REPETICAO, e o Worker devolve o resultado já registrado (SUCESSO)', r);
    const s = db.prepare(`SELECT estado_codigo, versao, (SELECT count(*) FROM aud_eventos) AS eventos, (SELECT count(*) FROM sol_eventos) AS linha_do_tempo, (SELECT count(*) FROM sis_execucoes_em_curso) AS marcas FROM sol_solicitacoes WHERE id = '${PEDIDO_TRT}'`).get();
    espera(s.estado_codigo === 'CONCLUIDO' && s.versao === 2 && s.eventos === 1 && s.linha_do_tempo === 1 && s.marcas === 0, 'C1d: estado final CONCLUIDO, versão 2, um evento de auditoria, um da linha do tempo e nenhuma marca sobrando', r);
  }
  // C2. Atomicidade no SQLite: falha no meio desfaz tudo.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const x = emTransacao(db, [
      [`INSERT INTO sol_notas (solicitacao_id, texto, autor_pessoa_id, registrada_em) VALUES ('${PEDIDO_TRT}', 'nota ficticia', '${P_EQUIPE}', '${AGORA}')`],
      [`UPDATE sol_solicitacoes SET estado_codigo = 'INEXISTENTE' WHERE id = '${PEDIDO_TRT}'`],
    ]);
    const notas = db.prepare('SELECT count(*) AS n FROM sol_notas').get().n;
    espera(!x.ok && notas === 0, 'C2: estado inexistente é recusado pela chave estrangeira composta e a nota do mesmo lote não fica (SQLite local; no D1, portão G-D1-01)', r);
  }
  // C3. Protocolo sequencial sem RETURNING.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const a = executar(db, receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(161)));
    const b = executar(db, receberColacao(PEDIDO_COL_B, 'chave-ficticia-col-b', uuid(162)));
    const ps = db.prepare("SELECT protocolo FROM sol_solicitacoes WHERE tipo_codigo = 'COL' ORDER BY protocolo").all().map((x) => x.protocolo);
    espera(a.decisao.resposta === 'SUCESSO' && b.decisao.resposta === 'SUCESSO' && ps.join() === 'PCG-20271-00001,PCG-20271-00002', 'C3a: dois recebimentos geram PCG-20271-00001 e PCG-20271-00002', r);
    const c = executar(db, receberColacao(uuid(24), 'chave-ficticia-col-a', uuid(163)));
    const seq = () => db.prepare("SELECT ultimo_numero FROM sol_sequencias_protocolo WHERE tipo_codigo = 'COL'").get().ultimo_numero;
    const marcas = () => db.prepare('SELECT count(*) AS n FROM sis_execucoes_em_curso').get().n;
    espera(!c.ok && seq() === 2 && marcas() === 0, 'C3b: reenvio com a mesma chave de envio é recusado e o número não é consumido (SOL-R03); a marca, que a instrução 1 já tinha gravado e a guarda admitido, sai com o rollback', r);
    db.exec(`UPDATE ace_sessoes SET encerrada_em = '${AGORA}', motivo_encerramento = 'SAIDA' WHERE id = '${S_ALUNO}'`);
    const d = executar(db, receberColacao(uuid(25), 'chave-ficticia-col-c', uuid(164)));
    const pedidos = db.prepare("SELECT count(*) AS n FROM sol_solicitacoes WHERE tipo_codigo = 'COL'").get().n;
    espera(d.ok && d.decisao.resposta === 'NEGADO' && d.decisao.motivo === 'SESSAO_INVALIDA' && pedidos === 2 && seq() === 2, 'C3c: envio com a sessão do aluno já encerrada é recusado dentro do batch (NEGADO, SESSAO_INVALIDA): nenhum pedido, nenhum número consumido (ACE-R09, classe CONTA_INSTITUCIONAL)', r);
  }
  // C4. Auditoria só por acréscimo; expurgo só apaga valores.
  {
    const db = novoBanco(proposta); dadosFicticios(db); executar(db, concluirPedido(uuid(101), 1));
    espera(/só inclusão/.test(falha(db, "UPDATE aud_eventos SET resultado = 'FALHA'") || ''), 'C4a: alterar evento de auditoria é recusado pelo gatilho', r);
    espera(/só inclusão/.test(falha(db, 'DELETE FROM aud_eventos') || ''), 'C4b: apagar evento de auditoria é recusado', r);
    espera(/expurgo/.test(falha(db, "UPDATE aud_alteracoes SET valor_novo = 'outro'") || ''), 'C4c: reescrever valor auditado é recusado', r);
    espera(falha(db, `UPDATE aud_alteracoes SET valor_anterior = NULL, valor_novo = NULL, expurgado_em = '${AGORA}'`) === null, 'C4d: expurgo (apagar os valores e marcar a data) é aceito', r);
  }
  // C5. Unicidades condicionais (índices parciais).
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    db.exec(`INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20271', 'ATUAL', 'ENVIO', '${AGORA}')`);
    db.exec(`INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20272', 2027, 2, '${AGORA}')`);
    espera(/UNIQUE/.test(falha(db, `INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20272', 'ATUAL', 'ENVIO', '${AGORA}')`) || ''), 'C5a: segunda grade ATUAL é recusada', r);
    espera(/UNIQUE/.test(falha(db, `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES ('${uuid(33)}', '${P_EQUIPE}', 'trt', 'LEITOR', '${AGORA}', '${AGORA}')`) || ''), 'C5b: segundo perfil vigente da mesma pessoa no mesmo módulo é recusado', r);
    db.exec(`UPDATE ace_atribuicoes SET revogada_em = '${AGORA}', revogada_por_pessoa_id = '${P_EQUIPE}', motivo_revogacao = 'troca de perfil (teste)' WHERE id = '${ATRIB_TRT}'`);
    espera(falha(db, `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES ('${uuid(33)}', '${P_EQUIPE}', 'trt', 'LEITOR', '${AGORA}', '${AGORA}')`) === null, 'C5c: depois de revogar, o novo perfil é aceito e a atribuição antiga continua registrada', r);
    const servico = (codigo, modulo, endereco) => `INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, endereco_externo, ativo, criado_em) VALUES ('${codigo}', 'Servico ficticio', 'SAZONAL', ${modulo ? `'${modulo}'` : 'NULL'}, ${endereco ? `'${endereco}'` : 'NULL'}, 0, '${AGORA}')`;
    db.exec(servico('SERVICO_FICTICIO_A', 'trt', null));
    espera(/UNIQUE/.test(falha(db, servico('SERVICO_FICTICIO_B', 'trt', null)) || '') && falha(db, servico('SERVICO_FICTICIO_C', null, 'https://exemplo.invalid/formulario')) === null,
      'C5d: segundo serviço do mesmo módulo é recusado e serviço ainda fora da plataforma, sem módulo, é aceito (INS-R06)', r);
  }
  // C6. Subtipo preso ao tipo pela chave composta.
  {
    const db = novoBanco(proposta); dadosFicticios(db); executar(db, receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(161)));
    espera(/FOREIGN KEY/.test(falha(db, `INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES ('${PEDIDO_COL_A}', 1)`) || ''), 'C6: dados de trancamento total não se prendem a um pedido de colação', r);
  }
  // C7. Coluna gerada e visões.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    db.exec(`INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, criada_em, atualizada_em) VALUES ('disc_${uuid(42)}', 'XYZ0001', 'Externa Ficticia', 'EXTERNA', 'ATIVA', '${AGORA}', '${AGORA}')`);
    const g = db.prepare("SELECT codigo, uso_grade FROM ec_disciplinas ORDER BY codigo").all().map((x) => `${x.codigo}:${x.uso_grade}`).join();
    espera(g === 'PSA9901:1,XYZ0001:0', 'C7a: uso_grade é calculado pelo universo (EXTERNA = 0)', r);
    const v = db.prepare("SELECT tipo_codigo, quantidade FROM sol_vw_pendencias").all();
    espera(v.length === 1 && v[0].tipo_codigo === 'TRT' && v[0].quantidade === 1, 'C7b: a visão de pendências conta o pedido pendente pelo critério requer_acao_equipe', r);
    espera(db.prepare('SELECT count(*) AS n FROM ec_vw_disciplinas_efetivas').get().n === 2, 'C7c: a visão das disciplinas efetivas responde', r);
  }
  // C8. Teste de extensibilidade e mudança destrutiva.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    db.exec(`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal) VALUES ('${uuid(201)}', '${AGORA}', 'GH.ENVIO.APLICAR', 'SUCESSO', '${I_EQUIPE}', '${P_EQUIPE}', 'API');
      INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20271', 'ATUAL', 'ENVIO', '${AGORA}');
      INSERT INTO gh_envios (id, periodo_letivo_id, modo, formato, previa_assinatura, linhas_total, aplicado_em, aplicado_por_pessoa_id, execucao_id) VALUES ('${uuid(202)}', '20271', 'ABERTURA', 'grade-horaria-envio/1', '${'0'.repeat(64)}', 1, '${AGORA}', '${P_EQUIPE}', '${uuid(201)}');
      INSERT INTO gh_linhas (id, periodo_letivo_id, grupo_codigo, ordem, origem, envio_id, disciplina_id, codigo_no_envio, nome_no_envio, atualizada_em) VALUES ('${uuid(203)}', '20271', 'PSA', 1, 'ENVIO', '${uuid(202)}', '${DISC}', 'PSA9901', 'Disciplina Ficticia', '${AGORA}');
      INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em, definido_por_pessoa_id) VALUES ('${ATRIB_GH}', 'PSA', '${AGORA}', '${P_EQUIPE}');`);
    const antes = esquema(db); const linhasAntes = contagens(db);
    const [s90, s91, s92] = simulacao;
    let erro = null; try { db.exec(s90.sql); } catch (e) { erro = e.message; }
    const depois90 = esquema(db);
    const alterados = [...antes.keys()].filter((k) => depois90.get(k) !== antes.get(k));
    const novos = [...depois90.keys()].filter((k) => !antes.has(k));
    const foraDoPrefixo = novos.filter((k) => !k.split(':')[1].startsWith('sap_'));
    espera(erro === null && alterados.length === 0 && foraDoPrefixo.length === 0 && novos.length > 0,
      `C8a: serviço hipotético entra sem alterar nenhum objeto existente (${novos.filter((k) => k.startsWith('table:')).length} tabelas e ${novos.filter((k) => k.startsWith('index:')).length} índices novos, todos sap_)${erro ? ' — ' + erro : ''}`, r);
    const linhas90 = contagens(db);
    const referencia = [...linhas90.keys()].filter((t) => !t.startsWith('sap_') && linhas90.get(t) !== linhasAntes.get(t)).map((t) => `${t} +${linhas90.get(t) - linhasAntes.get(t)}`);
    espera(referencia.length > 0, `C8b: o que muda fora do módulo são só linhas de referência: ${referencia.join(', ')}`, r);
    const modulos90 = new Set(db.prepare('SELECT codigo FROM sis_modulos').all().map((x) => x.codigo));
    const conv90 = conferirConvencoes(db, analisarTodos([...proposta, s90]), modulos90).erros.filter((e) => e.includes('sap_') || e.startsWith(s90.nome));
    espera(conv90.length === 0, `C8e: as tabelas do serviço hipotético passam pelas mesmas convenções da proposta (anotações, prefixo, módulo registrado, índice das chaves, NO ACTION)${conv90.length ? ' — ' + conv90.slice(0, 3).join('; ') : ''}`, r);
    erro = null; try { db.exec(s91.sql); } catch (e) { erro = e.message; }
    const depois91 = esquema(db);
    const alt91 = [...depois90.keys()].filter((k) => depois91.get(k) !== depois90.get(k));
    espera(erro === null && alt91.join() === 'table:pes_pessoas', `C8c: nome social entra por expansão, alterando só pes_pessoas${erro ? ' — ' + erro : ''}`, r);
    const filhos = db.prepare('SELECT (SELECT count(*) FROM gh_linhas) + (SELECT count(*) FROM gh_escopos_edicao) AS n').get().n;
    erro = null; try { db.exec(s92.sql); } catch (e) { erro = e.message; try { db.exec('ROLLBACK'); } catch { /* sem transação aberta */ } }
    const fk = db.prepare('PRAGMA foreign_key_check').all();
    const semColuna = !colunasDaTabela(db, 'gh_grupos').some((c) => c.name === 'departamento_id');
    const filhosDepois = db.prepare('SELECT (SELECT count(*) FROM gh_linhas) + (SELECT count(*) FROM gh_escopos_edicao) AS n').get().n;
    espera(erro === null && fk.length === 0 && semColuna && filhos === filhosDepois && filhos > 0, `C8d: reconstrução de tabela referenciada (cópia auxiliar, mesmo nome, reinserção) preserva as referências${erro ? ' — ' + erro : ''}`, r);
  }
  // C10. Migração reproduzível: a mesma execução não roda duas vezes.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const lote = (n, modo, estado, sha) => `INSERT INTO mig_lotes (id, fonte_codigo, modo, fonte_sha256, fonte_exportada_em, estado, iniciado_em, concluido_em, executado_por_pessoa_id) VALUES ('${uuid(n)}', 'FONTE_FICTICIA', '${modo}', '${sha.repeat(64)}', '${AGORA}', '${estado}', '${AGORA}', ${estado === 'EM_ANDAMENTO' ? 'NULL' : `'${AGORA}'`}, '${P_EQUIPE}')`;
    db.exec(`INSERT INTO mig_fontes (codigo, chave_id_index, tipo_recurso, aba, leitura_colunas, modulo_destino_codigo, descricao) VALUES ('FONTE_FICTICIA', 'FONTE_FICTICIA', 'PLANILHA', 'Aba', 'TITULO', 'trt', 'Fonte fictícia do cenário C10.');
      ${lote(301, 'EXECUCAO', 'CONCLUIDO', 'a')}; ${lote(302, 'ENSAIO', 'CONCLUIDO', 'a')}`);
    espera(/UNIQUE/.test(falha(db, lote(303, 'EXECUCAO', 'CONCLUIDO', 'a')) || '') && falha(db, lote(304, 'EXECUCAO', 'CONCLUIDO', 'b')) === null,
      'C10a: a execução do mesmo instantâneo da fonte é recusada na segunda vez; instantâneo novo é aceito', r);
    db.exec(lote(305, 'ENSAIO', 'EM_ANDAMENTO', 'c'));
    espera(/UNIQUE/.test(falha(db, lote(306, 'DIAGNOSTICO', 'EM_ANDAMENTO', 'c')) || ''), 'C10b: dois lotes em andamento na mesma fonte são recusados', r);
  }
  // C11. Direção das dependências em execução (ARQUITETURA.md, seção 4, R5).
  {
    const db = novoBanco(proposta); dadosFicticios(db); executar(db, concluirPedido(uuid(101), 1));
    const reacao =(n, canal, causa) => `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, causa_execucao_id) VALUES ('${uuid(n)}', '${AGORA}', 'DIP.ENCAMINHAMENTO.AUTOMATICO', 'SUCESSO', '${canal}', ${causa ? `'${causa}'` : 'NULL'})`;
    espera(/CHECK/.test(falha(db, reacao(111, 'REACAO', null)) || '') && /CHECK/.test(falha(db, reacao(112, 'ROTINA_AGENDADA', uuid(101))) || '') && falha(db, reacao(113, 'REACAO', uuid(101))) === null,
      'C11a: evento de reação exige a execução que o provocou (e só ele a tem); com a causa, é aceito sem conta', r);
    const estado = (codigo, classe) => `INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, identificacao_rejeitada, ordem, descricao) VALUES ('COL', '${codigo}', 'Ficticio', 'Ficticio', '${classe}', 0, 1, 9, 'Estado fictício do cenário C11.')`;
    espera(/UNIQUE/.test(falha(db, estado('OUTRO_REJEITADO', 'ENCERRADA')) || '') && /CHECK/.test(falha(db, estado('ABERTO_REJEITADO', 'ABERTA')) || ''),
      'C11b: cada tipo tem no máximo um estado de identificação rejeitada, e ele é encerrado: o serviço de sol escolhe pelo papel, não pelo código', r);
    executar(db, receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(161)));
    db.exec(`INSERT INTO col_pedidos (solicitacao_id, colacao_periodo_id) VALUES ('${PEDIDO_COL_A}', '20271')`);
    const antes = executar(db, corrigirColacao(uuid(121))).decisao.resposta;
    db.exec(`UPDATE col_pedidos SET conferencia_iniciada_em = '${AGORA}' WHERE solicitacao_id = '${PEDIDO_COL_A}' AND conferencia_iniciada_em IS NULL`);
    const depois = executar(db, corrigirColacao(uuid(122))).decisao.resposta;
    espera(antes === 'SUCESSO' && depois === 'CONFLITO', 'C11c: a correção do aluno entra antes da marca de conferência iniciada e é barrada depois dela (CONFLITO); a pré-condição de negócio lê só col_pedidos, e a autorização, a conta, a sessão e a titularidade do pedido (COL-R02, ACE-R09)', r);
  }
  // C9. Controle negativo: a receita comum de reconstrução falha com chaves ligadas.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    db.exec(`INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em) VALUES ('${ATRIB_GH}', 'PSA', '${AGORA}')`);
    const e = falha(db, `BEGIN; PRAGMA defer_foreign_keys = ON;
      CREATE TABLE gh_grupos_nova AS SELECT * FROM gh_grupos; DROP TABLE gh_grupos; ALTER TABLE gh_grupos_nova RENAME TO gh_grupos; COMMIT;`);
    try { db.exec('ROLLBACK'); } catch { /* já desfeito */ }
    espera(/FOREIGN KEY/.test(e || ''), 'C9: a receita comum (copiar para tabela nova, apagar a antiga, renomear) falha no COMMIT mesmo com defer_foreign_keys: por isso o procedimento da seção 6 de MIGRACOES.md', r);
  }
  // C12. Autorização dentro da escrita (ACE-R09; achado B-01 da auditoria
  // independente da P0). Cada recusa compara, antes e depois, o estado e a
  // versão do pedido, a linha do tempo, os eventos de sucesso, as
  // alterações, as marcas, as tarefas e as mensagens; o controle positivo
  // vem junto do caso negativo.
  {
    const foto = (db) => db.prepare(`SELECT s.estado_codigo AS estado, s.versao,
        (SELECT count(*) FROM sol_eventos WHERE solicitacao_id = s.id) AS linha_do_tempo,
        (SELECT count(*) FROM aud_eventos WHERE entidade_id = s.id AND resultado = 'SUCESSO' AND operacao_codigo IN ('TRT.PEDIDO.CONCLUIR', 'TRT.ALUNO.AVISAR')) AS sucessos,
        (SELECT count(*) FROM aud_alteracoes) AS alteracoes,
        (SELECT count(*) FROM sis_execucoes_em_curso) AS marcas,
        (SELECT count(*) FROM int_tarefas) AS tarefas,
        (SELECT count(*) FROM int_mensagens) AS mensagens
      FROM sol_solicitacoes AS s WHERE s.id = '${PEDIDO_TRT}'`).get();
    const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    const recusas = (db) => db.prepare("SELECT execucao_id, ocorrido_em, motivo_codigo AS motivo, json_extract(detalhe_json, '$.operacao') AS pedida, json_extract(detalhe_json, '$.execucao_pedida') AS execucao_pedida FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR' ORDER BY seq").all();
    // Checagem prévia do Worker: as mesmas condições de autorização, lidas antes do batch.
    const checagemPrevia = (db, uw, horaDoWorker = AGORA) => { const sql = `SELECT ${uw.autorizacao.map(([, , c]) => c('$agora')).join(' AND ')} AS autorizada`; return db.prepare(sql).get(parametros(sql, { ...uw.p, agora: horaDoWorker })).autorizada; };
    const novo = () => { const db = novoBanco(proposta); dadosFicticios(db); return db; };
    const revogarSo = (db, quando) => db.exec(`UPDATE ace_atribuicoes SET revogada_em = '${quando}', revogada_por_pessoa_id = '${P_GESTOR}', motivo_revogacao = 'revogacao ficticia (cenario C12)', versao = versao + 1 WHERE id = '${ATRIB_TRT}'`);
    // Executa, grava a recusa e confere que nada do negócio mudou.
    const semEfeito = (db, uw, motivo, outraChave) => {
      const antes = foto(db); const n = recusas(db).length;
      const x = executar(db, uw);
      const reg = x.decisao.resposta === 'NEGADO' ? registrarRecusa(db, uw, x.decisao, outraChave) : { ok: false };
      const depois = foto(db); const ev = recusas(db);
      const passou = x.decisao.resposta === 'NEGADO' && x.decisao.motivo === motivo && reg.ok && igual(antes, depois) && ev.length === n + 1 && ev[n].motivo === motivo && ev[n].pedida === uw.operacao;
      return { ...x, passou, antes, evento: ev[n] || {} };
    };
    {
      const db = novo(); const antes = foto(db);
      const x = executar(db, concluirPedido(uuid(131), 1)); const depois = foto(db);
      espera(x.decisao.resposta === 'SUCESSO' && antes.estado === 'PENDENTE' && antes.versao === 1 && depois.estado === 'CONCLUIDO' && depois.versao === 2
        && depois.linha_do_tempo === antes.linha_do_tempo + 1 && depois.sucessos === antes.sucessos + 1 && depois.alteracoes === antes.alteracoes + 1
        && depois.marcas === 0 && depois.tarefas === antes.tarefas && recusas(db).length === 0,
      'C12a: controle positivo, com sessão aberta, conta ativa e atribuição vigente: a conclusão muda o pedido uma vez (PENDENTE v1 → CONCLUIDO v2), com um evento de sucesso, uma linha do tempo e uma alteração, sem recusa e sem marca sobrando', r);
    }
    {
      const db = novo(); const uw = concluirPedido(uuid(132), 1);
      const previa = checagemPrevia(db, uw);
      const p = { agora: AGORA, gestor: P_GESTOR, conta: I_GESTOR, atribuicao: ATRIB_TRT, exec: uuid(141) };
      const revogacao = emTransacao(db, [
        ["UPDATE ace_atribuicoes SET revogada_em = $agora, revogada_por_pessoa_id = $gestor, motivo_revogacao = 'revogacao ficticia (cenario C12)', versao = versao + 1 WHERE id = $atribuicao AND revogada_em IS NULL", p],
        ["UPDATE ace_sessoes SET encerrada_em = $agora, motivo_encerramento = 'REVOGACAO' WHERE encerrada_em IS NULL AND identidade_id IN (SELECT i.id FROM ace_identidades AS i JOIN ace_atribuicoes AS a ON a.pessoa_id = i.pessoa_id WHERE a.id = $atribuicao)", p],
        ["INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal, entidade_tabela, entidade_id) VALUES ($exec, $agora, 'ACE.ATRIBUICAO.REVOGAR', 'SUCESSO', $conta, $gestor, 'API', 'ace_atribuicoes', $atribuicao)", p],
      ]);
      const s = semEfeito(db, uw, 'ATRIBUICAO_REVOGADA', uuid(142));
      espera(previa === 1 && revogacao.ok && revogacao.mudancas.join() === '1,1,1' && s.passou && s.decisao.falsas.join() === 'atribuicao_nao_revogada,sessao_aberta'
        && s.antes.estado === 'PENDENTE' && s.antes.versao === 1 && s.evento.execucao_id === uuid(132),
      'C12b: concessão válida na checagem prévia; a revogação é confirmada (ACE.ATRIBUICAO.REVOGAR, que também encerra as sessões da pessoa, ACE-R06) com o pedido ainda PENDENTE na versão esperada; a conclusão é recusada dentro do batch (NEGADO, ATRIBUICAO_REVOGADA): pedido, versão, linha do tempo, sucessos, alterações, marcas e tarefas iguais, e só o evento ACE.ACESSO.NEGAR gravado', r);
    }
    {
      const db = novo(); const uw = concluirPedido(uuid(133), 1);
      const previa = checagemPrevia(db, uw);
      revogarSo(db, '2027-03-01T12:00:05.000Z');
      const s = semEfeito(db, uw, 'ATRIBUICAO_REVOGADA', uuid(143));
      espera(previa === 1 && s.passou && s.decisao.falsas.join() === 'atribuicao_nao_revogada' && s.leituras[0].precondicao === 1
        && s.antes.estado === 'PENDENTE' && s.antes.versao === 1 && s.evento.execucao_id === uuid(133),
      'C12c: caso controlado, só a atribuição revogada: sessão aberta, conta ativa, perfil com a operação e pedido PENDENTE na versão esperada, e a revogação com horário 5 s depois do instante da decisão (relógio de outra instância adiantado). NEGADO (ATRIBUICAO_REVOGADA), única condição falsa, pela situação e não pelo horário; o pedido fica como estava', r);
    }
    {
      const db = novo(); revogarSo(db, '2027-03-01T12:00:05.000Z'); const antes = foto(db);
      const x = emTransacao(db, concluirPedidoComoNaVersaoAuditada(uuid(134), 1)); const depois = foto(db);
      espera(x.ok && x.mudancas.join() === '1,1,1,1,1,1' && antes.estado === 'PENDENTE' && antes.versao === 1 && depois.estado === 'CONCLUIDO' && depois.versao === 2 && depois.sucessos === antes.sucessos + 1,
        'C12d: controle com o molde da versão auditada (0bfa1b9), no mesmo estado e com a mesma comparação do C12c: a conclusão passa (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso). É o B-01 reproduzido; a guarda nova recusa o mesmo caso no C12c', r);
    }
    {
      const db = novo(); const uw = concluirPedido(uuid(135), 1);
      const primeira = executar(db, uw).decisao; const repeticao = executar(db, uw).decisao;
      revogarSo(db, AGORA);
      const s = semEfeito(db, uw, 'ATRIBUICAO_REVOGADA', uuid(144));
      espera(primeira.resposta === 'SUCESSO' && repeticao.resposta === 'REPETICAO' && repeticao.registrado === 'SUCESSO' && s.passou && s.decisao.registrado === undefined
        && s.antes.estado === 'CONCLUIDO' && s.antes.versao === 2 && s.evento.execucao_id === uuid(144) && s.evento.execucao_pedida === uuid(135),
      'C12e: repetição da mesma execução: antes da revogação, devolve o resultado registrado (REPETICAO, SUCESSO); depois, é NEGADO sem devolver nada do que foi registrado, nada muda, e a recusa vai numa chave nova que aponta a execução pedida', r);
    }
    {
      const db = novo();
      db.exec(`UPDATE ace_atribuicoes SET fim_em = '2027-03-01T11:00:00.000Z' WHERE id = '${ATRIB_TRT}'`);
      const vencida = semEfeito(db, concluirPedido(uuid(136), 1), 'ATRIBUICAO_FORA_DA_VIGENCIA', uuid(146));
      db.exec(`UPDATE ace_atribuicoes SET fim_em = NULL, inicio_em = '2027-03-02T00:00:00.000Z' WHERE id = '${ATRIB_TRT}'`);
      const futura = semEfeito(db, concluirPedido(uuid(137), 1), 'ATRIBUICAO_FORA_DA_VIGENCIA', uuid(147));
      espera(vencida.passou && vencida.decisao.falsas.join() === 'atribuicao_vigente' && futura.passou && futura.decisao.falsas.join() === 'atribuicao_vigente',
        'C12f: atribuição vencida (fim_em antes do instante da decisão) e atribuição que ainda não começou (inicio_em depois dele), sem nenhuma revogação: NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA), e o pedido fica como estava', r);
    }
    {
      const a = novo(); a.exec(`UPDATE ace_sessoes SET encerrada_em = '${AGORA}', motivo_encerramento = 'SAIDA' WHERE id = '${S_EQUIPE}'`);
      const encerrada = semEfeito(a, concluirPedido(uuid(138), 1), 'SESSAO_INVALIDA', uuid(148));
      const b = novo(); b.exec(`UPDATE ace_sessoes SET expira_em = '2027-03-01T11:30:00.000Z' WHERE id = '${S_EQUIPE}'`);
      const expirada = semEfeito(b, concluirPedido(uuid(139), 1), 'SESSAO_INVALIDA', uuid(149));
      espera(encerrada.passou && encerrada.decisao.falsas.join() === 'sessao_aberta' && expirada.passou && expirada.decisao.falsas.join() === 'sessao_aberta',
        'C12g: sessão encerrada pela pessoa (SAIDA) e sessão expirada (expira_em antes do instante da decisão), com a atribuição vigente: NEGADO (SESSAO_INVALIDA), e o pedido fica como estava', r);
    }
    {
      const db = novo(); db.exec(`UPDATE ace_identidades SET bloqueada_em = '${AGORA}', bloqueio_motivo = 'bloqueio ficticio (cenario C12)' WHERE id = '${I_EQUIPE}'`);
      const s = semEfeito(db, concluirPedido(uuid(150), 1), 'CONTA_BLOQUEADA', uuid(151));
      espera(s.passou && s.decisao.falsas.join() === 'conta_ativa', 'C12h: conta bloqueada na plataforma com a sessão ainda aberta: NEGADO (CONTA_BLOQUEADA), e o pedido fica como estava', r);
    }
    {
      const db = novo(); revogarSo(db, AGORA);
      db.exec(`INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${uuid(33)}', '${P_EQUIPE}', 'trt', 'LEITOR', '${AGORA}', '${AGORA}', '${P_GESTOR}')`);
      const s = semEfeito(db, concluirPedido(uuid(152), 1, { atribuicao: uuid(33) }), 'PERFIL_SEM_OPERACAO', uuid(153));
      espera(s.passou && s.decisao.falsas.join() === 'perfil_com_operacao', 'C12i: troca de perfil para LEITOR (atribuição nova e vigente), que não inclui TRT.PEDIDO.CONCLUIR: NEGADO (PERFIL_SEM_OPERACAO), e o pedido fica como estava', r);
    }
    {
      const db = novo();
      db.exec(`INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES ('${uuid(53)}', '${I_GESTOR}', '${'c'.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}')`);
      const s = semEfeito(db, concluirPedido(uuid(154), 1, { conta: I_GESTOR, sessao: uuid(53) }), 'ATRIBUICAO_DE_OUTRA_CONTA', uuid(155));
      espera(s.passou && s.decisao.falsas.join() === 'atribuicao_da_conta', 'C12l: outra conta, com sessão aberta, apresentando a atribuição vigente de outra pessoa: NEGADO (ATRIBUICAO_DE_OUTRA_CONTA), porque o banco liga a atribuição ao titular da conta da sessão; o pedido fica como estava', r);
    }
    {
      const db = novo();
      db.exec(`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, canal) VALUES ('${uuid(201)}', '${AGORA}', 'GH.ENVIO.APLICAR', 'SUCESSO', '${I_EQUIPE}', '${P_EQUIPE}', 'API');
        INSERT INTO gh_grades (periodo_letivo_id, situacao, origem, aberta_em) VALUES ('20271', 'ATUAL', 'ENVIO', '${AGORA}');
        INSERT INTO gh_envios (id, periodo_letivo_id, modo, formato, previa_assinatura, linhas_total, aplicado_em, aplicado_por_pessoa_id, execucao_id) VALUES ('${uuid(202)}', '20271', 'ABERTURA', 'grade-horaria-envio/1', '${'0'.repeat(64)}', 2, '${AGORA}', '${P_EQUIPE}', '${uuid(201)}');
        INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, criada_em, atualizada_em) VALUES ('${DISC_PSC}', 'PSC9901', 'Disciplina Ficticia Dois', 'IP', 'ATIVA', '${AGORA}', '${AGORA}');
        INSERT INTO gh_linhas (id, periodo_letivo_id, grupo_codigo, ordem, origem, envio_id, disciplina_id, codigo_no_envio, nome_no_envio, atualizada_em) VALUES
          ('${uuid(203)}', '20271', 'PSA', 1, 'ENVIO', '${uuid(202)}', '${DISC}', 'PSA9901', 'Disciplina Ficticia', '${AGORA}'),
          ('${uuid(204)}', '20271', 'PSC', 1, 'ENVIO', '${uuid(202)}', '${DISC_PSC}', 'PSC9901', 'Disciplina Ficticia Dois', '${AGORA}');
        INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em, definido_por_pessoa_id) VALUES ('${ATRIB_GH}', 'PSA', '${AGORA}', '${P_GESTOR}');`);
      const linha = (id) => db.prepare(`SELECT sala, versao, (SELECT count(*) FROM aud_eventos WHERE entidade_id = '${id}' AND resultado = 'SUCESSO') AS sucessos, (SELECT count(*) FROM aud_alteracoes WHERE registro_id = '${id}') AS alteracoes FROM gh_linhas WHERE id = '${id}'`).get();
      const psa = executar(db, salvarLinha(uuid(205), uuid(203), 'Sala ficticia 1', 1));
      const antesPsc = linha(uuid(204));
      const uw = salvarLinha(uuid(206), uuid(204), 'Sala ficticia 2', 1);
      const psc = executar(db, uw); const reg = psc.decisao.resposta === 'NEGADO' ? registrarRecusa(db, uw, psc.decisao, uuid(207)) : { ok: false };
      const depoisPsa = linha(uuid(203)); const depoisPsc = linha(uuid(204)); const ev = recusas(db);
      const marcas = db.prepare('SELECT count(*) AS n FROM sis_execucoes_em_curso').get().n;
      espera(psa.decisao.resposta === 'SUCESSO' && depoisPsa.sala === 'Sala ficticia 1' && depoisPsa.versao === 2 && depoisPsa.sucessos === 1 && depoisPsa.alteracoes === 1
        && psc.decisao.resposta === 'NEGADO' && psc.decisao.motivo === 'FORA_DO_ESCOPO' && psc.decisao.falsas.join() === 'escopo' && reg.ok
        && igual(antesPsc, depoisPsc) && depoisPsc.sala === null && depoisPsc.versao === 1 && ev.length === 1 && ev[0].pedida === 'GH.LINHA.SALVAR' && marcas === 0,
      'C12j: escopo por recurso (GH-R07): a SECRETARIA com escopo PSA grava a linha da aba PSA (SUCESSO, versão 2, um evento e uma alteração); na linha da aba PSC, com tudo o mais válido, NEGADO (FORA_DO_ESCOPO), e a linha fica como estava', r);
    }
    {
      const a = novo(); const antesA = foto(a);
      const ok = executar(a, avisarAluno(uuid(180), uuid(181), uuid(182))); const depoisA = foto(a);
      const b = novo(); revogarSo(b, AGORA);
      const s = semEfeito(b, avisarAluno(uuid(183), uuid(184), uuid(185)), 'ATRIBUICAO_REVOGADA', uuid(186));
      espera(ok.decisao.resposta === 'SUCESSO' && depoisA.tarefas === antesA.tarefas + 1 && depoisA.mensagens === antesA.mensagens + 1 && depoisA.sucessos === antesA.sucessos + 1
        && s.passou && s.antes.tarefas === 0 && s.antes.mensagens === 0,
      'C12k: alteração que cria tarefa (TRT.ALUNO.AVISAR): no controle, uma mensagem e uma tarefa de envio no mesmo batch; com a atribuição revogada, NEGADO, sem mensagem, sem tarefa e sem evento de sucesso', r);
    }
    // C13. Vigência no instante da decisão, pelo relógio do banco (resíduo do
    // B-01 na reauditoria da P0). A checagem prévia usa a hora do Worker; a
    // guarda, o instante que a instrução 1 leu do relógio do banco, aqui
    // controlado (teste_relogio). O prazo vence entre as duas.
    const PRAZO = '2027-03-01T13:00:00.000Z';
    const NA_CHECAGEM = '2027-03-01T12:59:59.000Z';
    const NA_DECISAO = '2027-03-01T13:00:01.000Z';
    const ULTIMO_MS = '2027-03-01T12:59:59.999Z';
    const datasGravadas = (db) => db.prepare(`SELECT s.estado_alterado_em, s.encerrado_em,
        (SELECT group_concat(ocorrido_em) FROM sol_eventos WHERE solicitacao_id = s.id) AS linha_do_tempo,
        (SELECT group_concat(ocorrido_em) FROM aud_eventos WHERE entidade_id = s.id AND resultado = 'SUCESSO') AS sucessos
      FROM sol_solicitacoes AS s WHERE s.id = '${PEDIDO_TRT}'`).get();
    // Recusa no instante da decisão: só a condição esperada é falsa, a versão
    // lida ainda vale, a guarda não admitiu a marca, e a classificação e o
    // evento de recusa têm o mesmo instante.
    const recusaNoInstante = (s, falsa, instante) => s.passou && s.decisao.falsas.join() === falsa && s.leituras[0].precondicao === 1
      && s.mudancas[1] === 0 && s.leituras[0].admitida === 0 && s.decisao.instante === instante && s.leituras[0].instante === instante
      && s.evento.ocorrido_em === instante && s.antes.estado === 'PENDENTE' && s.antes.versao === 1 && s.antes.marcas === 0;
    {
      const db = novo(); db.exec(`UPDATE ace_atribuicoes SET fim_em = '${PRAZO}' WHERE id = '${ATRIB_TRT}'`);
      const uw = concluirPedido(uuid(190), 1);
      const previa = checagemPrevia(db, uw, NA_CHECAGEM);
      acertarRelogio(db, NA_DECISAO);
      const s = semEfeito(db, uw, 'ATRIBUICAO_FORA_DA_VIGENCIA', uuid(191));
      espera(previa === 1 && recusaNoInstante(s, 'atribuicao_vigente', NA_DECISAO),
        'C13a: atribuição vigente na checagem prévia (12:59:59.000, hora do Worker), com fim às 13:00:00.000; a decisão de escrita vem às 13:00:01.000, pelo relógio do banco: NEGADO (ATRIBUICAO_FORA_DA_VIGENCIA), única condição falsa, com o pedido ainda na versão esperada; pedido, versão, linha do tempo, sucessos, alterações, marcas e tarefas iguais, e a classificação e a recusa com o instante da decisão', r);
    }
    {
      const db = novo(); db.exec(`UPDATE ace_sessoes SET expira_em = '${PRAZO}' WHERE id = '${S_EQUIPE}'`);
      const uw = concluirPedido(uuid(192), 1);
      const previa = checagemPrevia(db, uw, NA_CHECAGEM);
      acertarRelogio(db, NA_DECISAO);
      const s = semEfeito(db, uw, 'SESSAO_INVALIDA', uuid(193));
      const c = novo(); c.exec(`UPDATE ace_sessoes SET expira_em = '${PRAZO}' WHERE id = '${S_ALUNO}'`);
      const envio = receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(194));
      const previaAluno = checagemPrevia(c, envio, NA_CHECAGEM);
      acertarRelogio(c, NA_DECISAO);
      const y = executar(c, envio); const regAluno = y.decisao.resposta === 'NEGADO' ? registrarRecusa(c, envio, y.decisao, uuid(195)) : { ok: false };
      const aluno = c.prepare(`SELECT (SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo = 'COL') AS pedidos, (SELECT count(*) FROM sol_sequencias_protocolo) AS sequencias,
          (SELECT count(*) FROM aud_eventos WHERE resultado = 'SUCESSO') AS sucessos, (SELECT count(*) FROM sis_execucoes_em_curso) AS marcas,
          (SELECT ocorrido_em FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR') AS recusa_em`).get();
      espera(previa === 1 && recusaNoInstante(s, 'sessao_aberta', NA_DECISAO)
        && previaAluno === 1 && y.decisao.resposta === 'NEGADO' && y.decisao.motivo === 'SESSAO_INVALIDA' && y.decisao.falsas.join() === 'sessao_aberta' && y.mudancas[1] === 0 && regAluno.ok
        && aluno.pedidos === 0 && aluno.sequencias === 0 && aluno.sucessos === 0 && aluno.marcas === 0 && aluno.recusa_em === NA_DECISAO,
        'C13b: atribuição vigente e sessão aberta na checagem prévia; a sessão expira às 13:00:00.000, entre a checagem e a decisão (13:00:01.000, relógio do banco): NEGADO (SESSAO_INVALIDA), única condição falsa, e nada do negócio muda; o mesmo no envio do aluno (COL.PEDIDO.ENVIAR, classe CONTA_INSTITUCIONAL): nenhum pedido, nenhum número de protocolo, nenhum evento de sucesso', r);
    }
    {
      const a = novo(); a.exec(`UPDATE ace_sessoes SET expira_em = '${PRAZO}' WHERE id = '${S_EQUIPE}'`); acertarRelogio(a, PRAZO);
      const sessao = semEfeito(a, concluirPedido(uuid(196), 1), 'SESSAO_INVALIDA', uuid(197));
      const b = novo(); b.exec(`UPDATE ace_atribuicoes SET fim_em = '${PRAZO}' WHERE id = '${ATRIB_TRT}'`); acertarRelogio(b, PRAZO);
      const atribuicao = semEfeito(b, concluirPedido(uuid(198), 1), 'ATRIBUICAO_FORA_DA_VIGENCIA', uuid(199));
      espera(recusaNoInstante(sessao, 'sessao_aberta', PRAZO) && recusaNoInstante(atribuicao, 'atribuicao_vigente', PRAZO),
        'C13c: no instante exato da expiração da sessão (expira_em igual ao instante da decisão) e no do fim da atribuição (fim_em igual a ele), a guarda recusa (SESSAO_INVALIDA; ATRIBUICAO_FORA_DA_VIGENCIA): fim e expiração são exclusivos, e nada do negócio muda', r);
    }
    {
      const db = novo();
      db.exec(`UPDATE ace_atribuicoes SET inicio_em = '${ULTIMO_MS}', fim_em = '${PRAZO}' WHERE id = '${ATRIB_TRT}';
        UPDATE ace_sessoes SET expira_em = '${PRAZO}' WHERE id = '${S_EQUIPE}'`);
      const uw = concluirPedido(uuid(200), 1);
      const previa = checagemPrevia(db, uw, ULTIMO_MS);
      acertarRelogio(db, ULTIMO_MS);
      const antes = foto(db); const x = executar(db, uw); const depois = foto(db); const d = datasGravadas(db);
      espera(previa === 1 && x.decisao.resposta === 'SUCESSO' && x.mudancas[1] === 1 && x.leituras[0].admitida === 1 && x.decisao.instante === ULTIMO_MS
        && antes.estado === 'PENDENTE' && antes.versao === 1 && depois.estado === 'CONCLUIDO' && depois.versao === 2
        && depois.linha_do_tempo === antes.linha_do_tempo + 1 && depois.sucessos === antes.sucessos + 1 && depois.alteracoes === antes.alteracoes + 1
        && depois.marcas === 0 && depois.tarefas === antes.tarefas && recusas(db).length === 0
        && d.estado_alterado_em === ULTIMO_MS && d.encerrado_em === ULTIMO_MS && d.linha_do_tempo === ULTIMO_MS && d.sucessos === ULTIMO_MS,
        'C13d: controle positivo no limite: a atribuição começa no instante da decisão (início inclusivo), e ela e a sessão vencem 1 ms depois; a conclusão passa uma vez (PENDENTE v1 → CONCLUIDO v2), com um evento de sucesso, uma linha do tempo e uma alteração, sem recusa nem marca sobrando, e todas as datas gravadas são o instante da decisão', r);
    }
    {
      const caminhos = [concluirPedido(uuid(101), 1), avisarAluno(uuid(180), uuid(181), uuid(182)), salvarLinha(uuid(205), uuid(203), 'Sala ficticia 1', 1),
        receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a', uuid(161)), corrigirColacao(uuid(121))];
      const temporais = (uw) => uw.autorizacao.filter(([nome]) => ['atribuicao_vigente', 'sessao_aberta'].includes(nome)).map(([, , f]) => f(INSTANTE));
      const conforme = caminhos.every((uw) => {
        const sqls = uw.instrucoes.map(([sql]) => sql);
        return sqls[0].includes(RELOGIO_DO_BANCO) && sqls.slice(1).every((s) => !s.includes("'now'")) && sqls.every((s) => !s.includes('$agora'))
          && temporais(uw).length >= 1 && temporais(uw).every((c) => sqls[1].includes(c) && sqls[2].includes(c));
      });
      espera(conforme, 'C13e: nos cinco caminhos de escrita da ferramenta que usam essas guardas (TRT.PEDIDO.CONCLUIR, TRT.ALUNO.AVISAR, GH.LINHA.SALVAR, COL.PEDIDO.ENVIAR e COL.PEDIDO.CORRIGIR), a hora só é lida na instrução 1, do relógio do banco; nenhuma instrução usa a hora do Worker ($agora), e a guarda e a classificação comparam a vigência e a sessão com o mesmo instante, o da marca', r);
    }
    {
      const db = novo(); const uw = concluirPedido(uuid(210), 1);
      uw.instrucoes.splice(-1, 0, [`UPDATE sol_solicitacoes SET estado_codigo = 'INEXISTENTE' WHERE id = $id AND ${MARCA}`, uw.p]);
      const antes = foto(db); const x = executar(db, uw); const depois = foto(db);
      espera(!x.ok && /FOREIGN KEY/.test(x.erro || '') && igual(antes, depois) && depois.marcas === 0 && recusas(db).length === 0,
        'C13f: limpeza da marca: nos sucessos e nas recusas acima, ela sai no fim do batch; com uma escrita que falha depois de a guarda admitir (estado inexistente, recusado pela chave estrangeira composta), o rollback leva juntos a marca, o evento de sucesso e a mudança do pedido (também no reenvio do C3b)', r);
    }
    {
      const db = novoBanco(proposta); dadosFicticios(db, { relogioControlado: false });
      const iso = (ms) => new Date(ms).toISOString(); const t0 = Date.now();
      db.exec(`UPDATE ace_atribuicoes SET inicio_em = '${iso(t0 - 3600e3)}' WHERE id = '${ATRIB_TRT}';
        UPDATE ace_sessoes SET criada_em = '${iso(t0 - 3600e3)}', expira_em = '${iso(t0 + 3600e3)}' WHERE id = '${S_EQUIPE}'`);
      // Mandato 13 (P3-M12-N-01): a origem do instante é conferida com o
      // próprio relógio do SQLite, lido antes e depois do batch. A hora do
      // JavaScript é outro relógio e pode ficar alguns milissegundos à frente
      // (observado no Windows); ela não serve de limite.
      const relogioDoBanco = () => db.prepare(`SELECT ${RELOGIO_DO_BANCO} AS t`).get().t;
      const antes = relogioDoBanco(); const x = executar(db, concluirPedido(uuid(211), 1)); const depois = relogioDoBanco();
      const d = datasGravadas(db); const instante = x.decisao.instante;
      espera(x.decisao.resposta === 'SUCESSO' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/.test(instante || '') && antes <= instante && instante <= depois
        && d.estado_alterado_em === instante && d.linha_do_tempo === instante && d.sucessos === instante
        && db.prepare('SELECT count(*) AS n FROM sis_execucoes_em_curso').get().n === 0,
        'C13g: sem o relógio controlado, o instante da decisão vem do relógio do SQLite (UTC, com milissegundos), fica entre as leituras do mesmo relógio do banco antes e depois do batch e é o mesmo na classificação e nas datas gravadas', r);
    }
    {
      const db = novo(); db.exec(`UPDATE ace_atribuicoes SET fim_em = '${PRAZO}' WHERE id = '${ATRIB_TRT}'`); acertarRelogio(db, NA_DECISAO);
      const antes = foto(db); const x = emTransacao(db, concluirPedidoComoEmA5e58d5(uuid(212), 1, NA_CHECAGEM)); const depois = foto(db);
      espera(x.ok && x.mudancas[0] === 1 && antes.estado === 'PENDENTE' && antes.versao === 1 && depois.estado === 'CONCLUIDO' && depois.versao === 2 && depois.sucessos === antes.sucessos + 1,
        'C13h: controle com o molde da entrega a5e58d5, no mesmo estado do C13a: com a hora que o Worker capturou na checagem prévia (12:59:59.000), a conclusão passa (PENDENTE v1 → CONCLUIDO v2, com evento de sucesso) depois do fim da atribuição. É o resíduo da reauditoria reproduzido; a guarda nova recusa o mesmo caso no C13a', r);
    }
  }
  return r;
}

// Planos de consulta das leituras mais frequentes (SQLite local).
const CONSULTAS = [
  ['Pedido pelo protocolo', "SELECT id FROM sol_solicitacoes WHERE protocolo = 'PCG-20271-00001'"],
  ['Pedidos de uma pessoa (Meus pedidos)', `SELECT id, tipo_codigo, estado_codigo FROM sol_solicitacoes WHERE solicitante_pessoa_id = '${P_ALUNO}' ORDER BY recebido_em DESC`],
  ['Fila de um tipo e estado', "SELECT id FROM sol_solicitacoes WHERE tipo_codigo = 'TRT' AND estado_codigo = 'PENDENTE' ORDER BY recebido_em LIMIT 50"],
  ['Pessoa pelo Nº USP', "SELECT id FROM pes_pessoas WHERE numero_usp = '1234567'"],
  ['Pessoa pelo e-mail', "SELECT pessoa_id FROM pes_emails WHERE endereco = 'um@exemplo.invalid'"],
  ['Conta pelo sujeito do Google', "SELECT id FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = 'sub-ficticio-1'"],
  ['Sessão pelo resumo do token', `SELECT identidade_id FROM ace_sessoes WHERE token_hash = '${'a'.repeat(64)}'`],
  ['Perfil vigente da pessoa no módulo', `SELECT perfil_codigo FROM ace_atribuicoes WHERE pessoa_id = '${P_EQUIPE}' AND modulo_codigo = 'trt' AND revogada_em IS NULL`],
  ['Disciplina pelo código', "SELECT id FROM ec_disciplinas WHERE codigo = 'PSA9901' AND situacao <> 'SUBSTITUIDA'"],
  ['Uma aba da grade', "SELECT id FROM gh_linhas WHERE periodo_letivo_id = '20271' AND grupo_codigo = 'PSA' ORDER BY ordem"],
  ['Próximas tarefas do adaptador', "SELECT id FROM int_tarefas WHERE estado = 'PENDENTE' AND disponivel_em <= '2027-03-01T12:00:00.000Z' ORDER BY disponivel_em LIMIT 10"],
  ['Eventos de auditoria de um registro', `SELECT seq FROM aud_eventos WHERE entidade_tabela = 'sol_solicitacoes' AND entidade_id = '${PEDIDO_TRT}' ORDER BY seq`],
  ['Processos de diploma de uma colação', "SELECT id FROM dip_processos WHERE colacao_periodo_id = '20271' AND cancelado_em IS NULL"],
];
// A guarda (instrução 2) de duas escritas (cenários C12 e C13): toda
// condição lê por chave, inclusive o instante da decisão na marca.
const GUARDAS = () => [
  ['Guarda da escrita TRT.PEDIDO.CONCLUIR (autorização, pré-condição, execução nova)', concluirPedido(uuid(101), 1)],
  ['Guarda da escrita GH.LINHA.SALVAR, com o escopo da secretaria', salvarLinha(uuid(205), uuid(203), 'Sala ficticia 1', 1)],
];
function planos(proposta) {
  const db = novoBanco(proposta); dadosFicticios(db);
  const plano = (nome, sql, valores) => {
    const passos = db.prepare('EXPLAIN QUERY PLAN ' + sql).all(valores).map((x) => x.detail);
    const varre = passos.some((p) => /^SCAN [a-z_]+$/.test(p) || /^SCAN [a-z_]+ AS/.test(p));
    return { nome, sql, passos, varre };
  };
  return [...CONSULTAS.map(([nome, sql]) => plano(nome, sql, {})),
    ...GUARDAS().map(([nome, uw]) => plano(nome, uw.instrucoes[1][0], parametros(uw.instrucoes[1][0], uw.p)))];
}

// ---------------------------------------------------------------------
// Dicionário de dados
// ---------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
function gerarDicionario(proposta, analises) {
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON');
  const semeadas = new Map(); let anteriores = new Map();
  for (const a of proposta) {
    db.exec(a.sql);
    const agora = contagens(db);
    semeadas.set(a.nome, [...agora.entries()].filter(([t, n]) => n > (anteriores.get(t) || 0)).map(([t, n]) => `${t} (${n - (anteriores.get(t) || 0)})`));
    anteriores = agora;
  }
  const referenciadaPor = new Map();
  for (const t of tabelasDe(db)) for (const fk of chavesEstrangeiras(db, t)) {
    if (!referenciadaPor.has(fk.tabela)) referenciadaPor.set(fk.tabela, []);
    referenciadaPor.get(fk.tabela).push(`${t} (${fk.de.join(', ')})`);
  }
  const L = [];
  L.push('# Dicionário de dados — proposta da rodada 1', '');
  L.push('> **Estado: PROPOSTO, não aplicado em nenhum banco.** Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir das anotações de `docs/banco/ddl/proposta/*.sql` e do esquema que o SQLite monta com elas. Não edite à mão: mude o DDL e gere de novo. `ddl.mjs dicionario --conferir` acusa dicionário desatualizado (GOVERNANCA.md, seção 5).', '');
  L.push('Convenções de nomes, tipos, datas e chaves: [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2. Classes de dados N0 a N4: [PRINCIPIOS.md](PRINCIPIOS.md), seção 4. Regras citadas (XXX-Rnn): [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md). Cardinalidade das chaves estrangeiras: lado da tabela descrita → tabela referenciada; "0..1" quando a coluna aceita NULL; "1:1" quando a coluna também é única.', '');
  L.push('## Resumo por arquivo', '', '| Arquivo | Futura migration | Tabelas | Visões | Gatilhos |', '|---|---|---|---|---|');
  for (const a of analises) L.push(`| [${a.nome}](ddl/proposta/${a.nome}) | ${a.migration || '—'} | ${a.tabelas.length} | ${a.visoes.length} | ${a.gatilhos.length} |`);
  L.push('', `Total: ${analises.reduce((s, a) => s + a.tabelas.length, 0)} tabelas, ${tabelasDe(db).reduce((s, t) => s + indicesDaTabela(db, t).filter((i) => i.origem === 'c').length, 0)} índices criados explicitamente, ${analises.reduce((s, a) => s + a.visoes.length, 0)} visões e ${analises.reduce((s, a) => s + a.gatilhos.length, 0)} gatilhos.`, '');
  const camadas = camadasDosModulos(db);
  L.push('## Dependências entre módulos', '', 'Chaves estrangeiras de uma tabela de um módulo para uma tabela de outro módulo. A regra R1 de [ARQUITETURA.md](ARQUITETURA.md), seção 4, só admite dependência para a mesma camada ou para baixo (DOMINIO → TRANSVERSAL → NUCLEO), com a exceção de `sis_modulos`, que todo módulo pode citar. `ddl.mjs conferir` recusa dependência para cima e ciclo entre módulos. Diagramas: [diagramas/](diagramas/README.md).', '', '| De | Para | Chaves estrangeiras |', '|---|---|---|');
  for (const [k, lista] of [...dependenciasEntreModulos(db)].sort((x, y) => x[0].localeCompare(y[0]))) {
    const [a, b] = k.split('>');
    L.push(`| ${a} (${camadas.get(a)}) | ${b} (${camadas.get(b)}) | ${esc(lista.join('; '))} |`);
  }
  L.push('');
  for (const a of analises) {
    L.push(`## ${a.nome}`, '');
    L.push(`Futura migration: \`${a.migration || '—'}\`. Linhas de referência semeadas: ${semeadas.get(a.nome).length ? semeadas.get(a.nome).join(', ') : 'nenhuma'}.`, '');
    for (const t of a.tabelas) {
      const cols = colunasDaTabela(db, t.nome);
      const fks = chavesEstrangeiras(db, t.nome);
      const indices = indicesDaTabela(db, t.nome);
      const anot = new Map(t.colunas.map((c) => [c.nome, c]));
      const fkDe = new Map(); for (const fk of fks) fk.de.forEach((c, i) => fkDe.set(c, [...(fkDe.get(c) || []), `${fk.tabela}.${fk.para[i] || '(pk)'}`]));
      const unicas = new Set(indices.filter((i) => i.unico && !i.parcial && i.colunas.length === 1).map((i) => i.colunas[0]));
      L.push(`### ${t.nome}`, '');
      L.push('| Atributo | Valor |', '|---|---|');
      L.push(`| Domínio | ${esc(t.tags.dominio)} |`, `| Módulo | ${esc(t.tags.modulo)} |`, `| Finalidade | ${esc(t.tags.finalidade)} |`, `| Classe | ${esc(t.tags.classe)} |`, `| Retenção | ${esc(t.tags.retencao)} |`, `| Origem | ${esc(t.tags.origem)} |`, `| Consumidores | ${esc(t.tags.consumidores)} |`, `| Atualização | ${esc(t.tags.alteracao)} |`, `| Exclusão | ${esc(t.tags.exclusao)} |`, `| Migration | ${esc(a.migration)} (proposta) |`);
      L.push(`| Referenciada por | ${esc((referenciadaPor.get(t.nome) || []).join(', ') || '—')} |`);
      if (t.tags.fk_sem_indice) L.push(`| Chave estrangeira sem índice (exceção declarada) | ${esc(t.tags.fk_sem_indice)} |`);
      L.push('');
      L.push('| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |', '|---|---|---|---|---|---|---|');
      for (const c of cols) {
        const n = anot.get(c.name) || {};
        const chave = [c.pk ? 'PK' : '', fkDe.has(c.name) ? `FK → ${[...new Set(fkDe.get(c.name))].join(', ')}` : '', unicas.has(c.name) ? 'única' : ''].filter(Boolean).join('; ');
        const tipo = c.hidden === 2 || c.hidden === 3 ? `${c.type} (gerada)` : c.type;
        L.push(`| \`${c.name}\` | ${tipo} | ${c.notnull || c.pk ? 'não' : 'sim'} | ${esc(c.dflt_value ?? '')} | ${chave} | ${n.classe || '?'}${n.nota ? ' ' + esc(n.nota) : ''} | ${esc(n.descricao)} |`);
      }
      const restricoes = [...t.colunas.flatMap((c) => c.checks.map((k) => `\`${c.nome}\`: \`${esc(k)}\``)), ...t.restricoes.map((k) => `tabela: \`${esc(k)}\``)];
      if (restricoes.length) { L.push('', '**Restrições (CHECK, UNIQUE e chaves compostas):**', ''); for (const k of restricoes) L.push(`- ${k}`); }
      if (fks.length) {
        L.push('', '| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |', '|---|---|---|---|');
        for (const fk of fks) {
          const opcional = fk.de.some((c) => !cols.find((x) => x.name === c).notnull);
          const unica = indices.some((i) => i.unico && !i.parcial && i.colunas.length === fk.de.length && fk.de.every((c) => i.colunas.includes(c))) || (fk.de.length === cols.filter((x) => x.pk).length && fk.de.every((c) => cols.find((x) => x.name === c).pk));
          L.push(`| (${fk.de.join(', ')}) | ${fk.tabela} (${fk.para.map((p) => p || 'pk').join(', ')}) | ${unica ? '1:1' : 'N:1'}${opcional ? ', 0..1' : ', obrigatória'} | ${fk.aoExcluir} / ${fk.aoAtualizar} |`);
        }
      }
      const doArquivo = new Map(a.indices.filter((i) => i.tabela === t.nome).map((i) => [i.nome, i]));
      if (doArquivo.size) {
        L.push('', '| Índice | Único | Colunas | Condição | Motivo |', '|---|---|---|---|---|');
        for (const i of doArquivo.values()) L.push(`| \`${i.nome}\` | ${i.unico ? 'sim' : 'não'} | ${esc(i.colunas)} | ${esc(i.condicao) || '—'} | ${esc(i.motivo)} |`);
      }
      const regras = [...new Set((JSON.stringify(t)).match(/\b[A-Z]{2,4}-R[0-9]{2}\b/g) || [])].sort();
      const decisoes = [...new Set((JSON.stringify(t)).match(/\b(DP|L)-[0-9]{2}\b/g) || [])].sort();
      if (regras.length || decisoes.length) L.push('', `Regras citadas: ${regras.join(', ') || '—'}. Decisões pendentes e lacunas citadas: ${decisoes.join(', ') || '—'}.`);
      L.push('');
    }
    for (const v of a.visoes) L.push(`### Visão ${v.nome}`, '', esc(v.comentario) || '—', '');
    for (const g of a.gatilhos) L.push(`### Gatilho ${g.nome}`, '', `${g.quando} em \`${g.tabela}\`. ${esc(g.comentario)}`, '');
  }
  return L.join('\n').replace(/[ \t]+$/gm, '');
}

// ---------------------------------------------------------------------
// Dependências entre módulos e diagramas (gerados do esquema)
// ---------------------------------------------------------------------
const moduloDe = (tabela) => tabela.split('_')[0];
const ORDEM_CAMADA = { NUCLEO: 0, TRANSVERSAL: 1, DOMINIO: 2 };
function camadasDosModulos(db) { return new Map(db.prepare('SELECT codigo, camada FROM sis_modulos').all().map((m) => [m.codigo, m.camada])); }
function dependenciasEntreModulos(db) {
  const arestas = new Map();
  for (const t of tabelasDe(db)) for (const fk of chavesEstrangeiras(db, t)) {
    const a = moduloDe(t); const b = moduloDe(fk.tabela);
    if (a === b) continue;
    const k = `${a}>${b}`;
    if (!arestas.has(k)) arestas.set(k, []);
    arestas.get(k).push(`${t} (${fk.de.join(', ')}) → ${fk.tabela}`);
  }
  return arestas;
}
function conferirDependencias(db) {
  const erros = []; const camadas = camadasDosModulos(db); const grafo = new Map();
  for (const k of dependenciasEntreModulos(db).keys()) {
    const [a, b] = k.split('>');
    if (b === 'sis') continue;
    if (ORDEM_CAMADA[camadas.get(a)] < ORDEM_CAMADA[camadas.get(b)]) erros.push(`${a} (${camadas.get(a)}) depende de ${b} (${camadas.get(b)}): dependência para cima (ARQUITETURA.md, seção 4, R1)`);
    if (!grafo.has(a)) grafo.set(a, []);
    grafo.get(a).push(b);
  }
  const estado = new Map();
  const visitar = (m, caminho) => {
    if (estado.get(m) === 2) return;
    if (estado.get(m) === 1) { erros.push(`ciclo entre módulos: ${[...caminho, m].join(' → ')}`); return; }
    estado.set(m, 1);
    for (const n of grafo.get(m) || []) visitar(n, [...caminho, m]);
    estado.set(m, 2);
  };
  for (const m of grafo.keys()) visitar(m, []);
  return erros;
}

const DIAGRAMAS = join(BANCO, 'diagramas');
const GRUPOS_DIAGRAMA = [
  { arquivo: 'nucleo.md', titulo: 'Núcleo: instituição, pessoas e acesso', modulos: ['ins', 'pes', 'ace'] },
  { arquivo: 'transversal.md', titulo: 'Camada transversal: sistema, auditoria, integrações, documentos e migração', modulos: ['sis', 'aud', 'int', 'doc', 'mig'] },
  { arquivo: 'solicitacoes.md', titulo: 'Solicitações: núcleo sol_ e pedidos de matrícula e habilitação', modulos: ['sol', 'exc', 'trp', 'trt', 'hab'] },
  { arquivo: 'colacao-e-diplomas.md', titulo: 'Pedido de colação e processo de diploma', modulos: ['col', 'dip'] },
  { arquivo: 'curriculos.md', titulo: 'Estrutura curricular e regras curriculares', modulos: ['ec', 'rc'] },
  { arquivo: 'grade-horaria.md', titulo: 'Grade horária', modulos: ['gh'] },
];
const AVISO_GERADO = '> Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir do esquema que o SQLite monta com `ddl/proposta/*.sql`. Não edite à mão. **Estado: PROPOSTO, não aplicado em nenhum banco.**';
function gerarDiagramas(proposta) {
  const db = novoBanco(proposta); const saida = new Map(); const camadas = camadasDosModulos(db);
  const tabelas = tabelasDe(db);
  for (const g of GRUPOS_DIAGRAMA) {
    const internas = tabelas.filter((t) => g.modulos.includes(moduloDe(t)));
    const L = [`# ${g.titulo}`, '', AVISO_GERADO, '', `Módulos: ${g.modulos.map((m) => `\`${m}\``).join(', ')}. Entidades com atributos são do grupo; as demais aparecem só pela relação. Atributos mostrados: chave primária (PK), chaves estrangeiras (FK) e colunas únicas (UK). As chaves para \`aud_eventos\` (coluna \`execucao_id\`) aparecem só no diagrama da camada transversal. Lista completa de colunas e restrições: [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).`, '', '```mermaid', 'erDiagram'];
    for (const t of internas) {
      const cols = colunasDaTabela(db, t); const fks = chavesEstrangeiras(db, t);
      const unicas = new Set(indicesDaTabela(db, t).filter((i) => i.unico && !i.parcial && i.colunas.length === 1).map((i) => i.colunas[0]));
      const emFk = new Set(fks.flatMap((f) => f.de));
      const atributos = cols.filter((c) => c.pk || emFk.has(c.name) || unicas.has(c.name)).map((c) => {
        const chaves = [c.pk ? 'PK' : '', emFk.has(c.name) ? 'FK' : '', unicas.has(c.name) && !c.pk ? 'UK' : ''].filter(Boolean).join(', ');
        return `    ${(c.type || 'ANY').split(' ')[0]} ${c.name} ${chaves}`;
      });
      L.push(`  ${t} {`, ...atributos, '  }');
    }
    for (const t of internas) {
      const cols = colunasDaTabela(db, t);
      const indices = indicesDaTabela(db, t);
      for (const fk of chavesEstrangeiras(db, t)) {
        if (fk.tabela === 'aud_eventos' && g.arquivo !== 'transversal.md') continue;
        const opcional = fk.de.some((c) => !cols.find((x) => x.name === c).notnull);
        const pk = cols.filter((x) => x.pk).map((x) => x.name);
        const unica = indices.some((i) => i.unico && !i.parcial && i.colunas.length === fk.de.length && fk.de.every((c) => i.colunas.includes(c))) || (pk.length === fk.de.length && fk.de.every((c) => pk.includes(c)));
        L.push(`  ${fk.tabela} ${opcional ? '|o' : '||'}--${unica ? 'o|' : 'o{'} ${t} : "${fk.de.join(', ')}"`);
      }
    }
    L.push('```', '');
    saida.set(g.arquivo, L.join('\n'));
  }
  const deps = dependenciasEntreModulos(db);
  const M = ['# Dependências entre módulos', '', AVISO_GERADO, '', 'Cada seta vai do módulo que guarda a chave estrangeira para o módulo dono da tabela referenciada; o número é a quantidade de chaves. As setas para `sis` (registro de módulos) e para `aud` (coluna `execucao_id`) estão omitidas para não esconder o resto; a lista completa, com cada chave, está na seção "Dependências entre módulos" do [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md).', '', '```mermaid', 'flowchart BT'];
  for (const camada of ['DOMINIO', 'TRANSVERSAL', 'NUCLEO']) {
    M.push(`  subgraph ${camada}`);
    for (const [m, c] of camadas) if (c === camada) M.push(`    ${m}`);
    M.push('  end');
  }
  for (const [k, lista] of [...deps].sort((x, y) => x[0].localeCompare(y[0]))) {
    const [a, b] = k.split('>');
    if (b === 'sis' || b === 'aud') continue;
    M.push(`  ${a} -->|${lista.length}| ${b}`);
  }
  M.push('```', '');
  saida.set('modulos.md', M.join('\n'));
  const R = ['# Diagramas do modelo', '', AVISO_GERADO, '', 'Diagramas entidade-relacionamento em Mermaid, gerados do DDL para não divergirem dele. O modelo conceitual, escrito à mão e sem colunas, está em [MODELO_CONCEITUAL.md](../MODELO_CONCEITUAL.md).', '', '| Diagrama | Módulos |', '|---|---|', '| [Dependências entre módulos](modulos.md) | todos |'];
  for (const g of GRUPOS_DIAGRAMA) R.push(`| [${g.titulo}](${g.arquivo}) | ${g.modulos.join(', ')} |`);
  R.push('');
  saida.set('README.md', R.join('\n'));
  return saida;
}

// ---------------------------------------------------------------------
// Conferência entre DDL e documentação
// ---------------------------------------------------------------------
function arquivosMd(pasta) {
  const saida = [];
  for (const e of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) saida.push(...arquivosMd(caminho));
    else if (e.name.endsWith('.md')) saida.push(caminho);
  }
  return saida;
}
function conferirDocumentacao(db, todosSql) {
  const erros = [];
  const ler = (rel) => (existsSync(join(BANCO, rel)) ? readFileSync(join(BANCO, rel), 'utf8') : null);
  const regras = ler('REGRAS_DE_NEGOCIO.md'); const riscos = ler('RISCOS_E_LACUNAS.md');
  const mds = arquivosMd(BANCO);
  const textos = [...todosSql.map((a) => ({ nome: `ddl/${a.nome}`, texto: a.sql })), ...mds.map((c) => ({ nome: relative(BANCO, c), texto: readFileSync(c, 'utf8') }))];
  const definida = (doc, id) => new RegExp(`^\\| ${id} \\||^#{2,4} ${id}\\b`, 'm').test(doc);
  const citadas = new Map();
  for (const { nome, texto } of textos) for (const id of texto.match(/\b([A-Z]{2,4}-R[0-9]{2}|DP-[0-9]{2}|L-[0-9]{2})\b/g) || []) {
    if (!citadas.has(id)) citadas.set(id, nome);
  }
  for (const [id, onde] of [...citadas].sort()) {
    const doc = /^(DP|L)-/.test(id) ? riscos : regras;
    const nomeDoc = /^(DP|L)-/.test(id) ? 'RISCOS_E_LACUNAS.md' : 'REGRAS_DE_NEGOCIO.md';
    if (!doc) { erros.push(`${nomeDoc} não existe (${id} é citado em ${onde})`); continue; }
    if (!definida(doc, id)) erros.push(`${id}: citado em ${onde} e não definido em ${nomeDoc}`);
  }
  // Toda operação ou tipo de tarefa citado existe no catálogo (proposta ou simulação).
  const catalogo = new Set();
  for (const { sql } of todosSql) for (const m of sql.matchAll(/^\s*\('([A-Z]{2,5}(?:\.[A-Z_]+){2,})',/gm)) catalogo.add(m[1]);
  const semCatalogo = new Set();
  for (const { nome, texto } of textos) for (const m of texto.matchAll(/(?<![A-Za-z0-9_.])([A-Z]{2,5}(?:\.[A-Z_]+){2,})(?![A-Za-z0-9_*])/g)) {
    if (catalogo.has(m[1]) || semCatalogo.has(m[1])) continue;
    semCatalogo.add(m[1]);
    erros.push(`${m[1]}: citado em ${nome} e não está no catálogo (ace_operacoes ou int_tipos_tarefa)`);
  }
  const raiz = join(BANCO, '..', '..');
  for (const m of db.prepare('SELECT codigo, documentacao FROM sis_modulos').all()) {
    if (!existsSync(join(raiz, m.documentacao))) erros.push(`sis_modulos.documentacao de ${m.codigo} aponta para ${m.documentacao}, que não existe`);
  }
  for (const c of mds) {
    const texto = readFileSync(c, 'utf8');
    for (const l of texto.matchAll(/\]\(([^)\s]+)\)/g)) {
      const alvo = l[1];
      if (/^(https?:|mailto:|#)/.test(alvo)) continue;
      const caminho = join(dirname(c), decodeURI(alvo.split('#')[0]));
      if (!existsSync(caminho)) erros.push(`${relative(BANCO, c)}: link para ${alvo}, que não existe`);
    }
  }
  return erros;
}

// ---------------------------------------------------------------------
// Análise de impacto: MÓDULO → REGRA → OPERAÇÃO → TABELA →
// RELACIONAMENTO → CONSUMIDOR (MAPA_DE_DEPENDENCIAS.md, seção 4).
// Só lê o DDL, o registro de regras e a documentação; não decide nada.
// ---------------------------------------------------------------------
const ID_REGRA = /\b[A-Z]{2,4}-R[0-9]{2}\b/g;
function registroDeRegras() {
  const regras = new Map();
  const caminho = join(BANCO, 'REGRAS_DE_NEGOCIO.md');
  if (!existsSync(caminho)) return regras;
  for (const linha of readFileSync(caminho, 'utf8').split('\n')) {
    const m = linha.match(/^\| ([A-Z]{2,4}-R[0-9]{2}) \| (.*) \|\s*$/);
    if (!m) continue;
    const c = m[2].split(' | ').map((x) => x.trim());
    if (c.length !== 8) continue;
    regras.set(m[1], {
      id: m[1], texto: c[0], classe: c[2], estado: c[4], testes: c[7],
      operacoes: c[5].match(/[A-Z*][A-Z_*]*(?:\.[A-Z_*]+)+/g) || [],
      tabelas: c[6].match(/\b[a-z]{2,4}_[a-z0-9_]+\b/g) || [],
    });
  }
  return regras;
}
const casaOperacao = (padrao, codigo) => new RegExp(`^${padrao.replace(/\./g, '\\.').replace(/\*/g, '[A-Z_.]+')}$`).test(codigo);
function citacoes(alvo, sqls) {
  const re = new RegExp(`(^|[^A-Za-z0-9_.])${alvo.replace(/[.*]/g, '\\$&')}(?![A-Za-z0-9_])`, 'm');
  const mds = arquivosMd(BANCO).filter((c) => c !== DICIONARIO && !c.startsWith(DIAGRAMAS + '/'));
  return [...mds.filter((c) => re.test(readFileSync(c, 'utf8'))).map((c) => relative(BANCO, c)),
    ...sqls.filter((a) => re.test(a.sql)).map((a) => relative(BANCO, a.caminho))].sort();
}
function impacto(db, analises, sqls, alvo) {
  const L = []; const item = (titulo, v) => L.push(`  ${titulo}: ${Array.isArray(v) ? (v.length ? v.join('; ') : 'nenhum') : v}`);
  const tabelas = new Set(tabelasDe(db));
  const anotadas = new Map(analises.flatMap((a) => a.tabelas.map((t) => [t.nome, t])));
  const regras = registroDeRegras();
  const modulos = new Map(db.prepare('SELECT codigo, camada, dominio, estado, versao_contrato, documentacao FROM sis_modulos').all().map((m) => [m.codigo, m]));
  const operacoes = new Map(db.prepare('SELECT codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, ativa, descricao FROM ace_operacoes').all().map((o) => [o.codigo, o]));
  const perfisCom = (op) => db.prepare("SELECT modulo_codigo || '.' || perfil_codigo AS p FROM ace_perfil_operacoes WHERE operacao_codigo = ? ORDER BY 1").all(op).map((x) => x.p);
  const opsDasRegras = (lista) => [...new Set(lista.flatMap((r) => [...operacoes.keys()].filter((c) => r.operacoes.some((p) => casaOperacao(p, c)))))].sort();
  const quemUsa = (op) => { const o = operacoes.get(op); const p = perfisCom(op); return o.exige === 'PERFIL' ? (p.join(', ') || 'nenhum perfil') : o.exige; };
  const chegam = (t) => [...tabelas].flatMap((o) => chavesEstrangeiras(db, o).filter((fk) => fk.tabela === t && o !== t).map((fk) => `${o} (${fk.de.join(', ')}) [${moduloDe(o)}]`));
  const saem = (t) => chavesEstrangeiras(db, t).filter((fk) => fk.tabela !== t).map((fk) => `(${fk.de.join(', ')}) → ${fk.tabela} [${moduloDe(fk.tabela)}]`);
  const objetos = db.prepare("SELECT type, name, sql FROM sqlite_master WHERE type IN ('view', 'trigger')").all();
  const deTabela = (t) => {
    const a = anotadas.get(t); const m = modulos.get(moduloDe(t));
    L.push(`Tabela ${t} — módulo ${m.codigo} (${m.camada}); ddl/proposta/${a.arquivo}; futura migration ${a.migration || 'não declarada'}`);
    item('Finalidade', a.tags.finalidade);
    item('Quem altera (@alteracao)', a.tags.alteracao);
    item('Consumidores declarados (@consumidores)', a.tags.consumidores);
    const doRegistro = [...regras.values()].filter((r) => r.tabelas.includes(t));
    item('Regras do registro que citam a tabela', doRegistro.map((r) => r.id));
    item('Regras citadas nas anotações', [...new Set(JSON.stringify(a).match(ID_REGRA) || [])].sort());
    const ops = new Set(opsDasRegras(doRegistro));
    for (const c of operacoes.keys()) if (new RegExp(`(^|[^A-Z_.])${c.replace(/\./g, '\\.')}(?![A-Z_])`).test(a.tags.alteracao || '')) ops.add(c);
    item('Operações (pelas regras e por @alteracao), com quem pode executá-las', [...ops].sort().map((c) => `${c} [${quemUsa(c)}]`));
    item('Chaves que saem', saem(t));
    item('Chaves que chegam (quem quebra se a chave mudar)', chegam(t));
    item('Visões e gatilhos', objetos.filter((o) => new RegExp(`\\b${t}\\b`).test(o.sql)).map((o) => `${o.type === 'view' ? 'visão' : 'gatilho'} ${o.name}`));
    item('Referências polimórficas que podem guardar o nome dela', COLUNAS_POLIMORFICAS.join(', '));
    item('Documentos que citam', citacoes(t, sqls));
  };
  if (tabelas.has(alvo)) {
    deTabela(alvo);
  } else if (modulos.has(alvo)) {
    const m = modulos.get(alvo); const deps = dependenciasEntreModulos(db);
    const conta = (lado) => [...deps].filter(([k]) => k.split('>')[lado === 'sai' ? 0 : 1] === alvo).map(([k, v]) => `${k.split('>')[lado === 'sai' ? 1 : 0]} (${v.length})`);
    L.push(`Módulo ${alvo} — ${m.camada}, ${m.dominio}; contrato ${m.versao_contrato}; estado ${m.estado}; documentação ${m.documentacao}`);
    item('Tabelas', [...tabelas].filter((t) => moduloDe(t) === alvo));
    item('Operações', [...operacoes.values()].filter((o) => o.modulo_codigo === alvo).map((o) => `${o.codigo} [${o.exige}${o.ativa ? '' : ', inativa'}]`));
    item('Perfis', db.prepare('SELECT codigo FROM ace_perfis WHERE modulo_codigo = ? ORDER BY 1').all(alvo).map((x) => x.codigo));
    item('Depende de (módulo e número de chaves)', conta('sai'));
    item('Dependem dele (afetados por mudança de contrato)', conta('chega'));
    const cruz = db.prepare("SELECT po.modulo_codigo || '.' || po.perfil_codigo AS perfil, po.operacao_codigo AS op, o.modulo_codigo AS dono FROM ace_perfil_operacoes po JOIN ace_operacoes o ON o.codigo = po.operacao_codigo WHERE o.modulo_codigo <> po.modulo_codigo AND (o.modulo_codigo = ? OR po.modulo_codigo = ?) ORDER BY 1, 2").all(alvo, alvo);
    item('Permissões entre módulos', cruz.map((x) => `${x.perfil} → ${x.op}`));
    item('Regras do módulo', [...regras.keys()].filter((id) => id.startsWith(alvo.toUpperCase() + '-')));
  } else if (regras.has(alvo)) {
    const r = regras.get(alvo);
    L.push(`Regra ${alvo} — ${r.texto}`);
    item('Classe e estado', `${r.classe}; ${r.estado}`);
    item('Testes', r.testes);
    item('Operações', opsDasRegras([r]).map((c) => `${c} [${quemUsa(c)}]`));
    for (const t of r.tabelas.filter((x) => tabelas.has(x))) item(`Tabela ${t}: consumidores declarados`, anotadas.get(t).tags.consumidores);
    for (const t of r.tabelas.filter((x) => tabelas.has(x))) item(`Tabela ${t}: chaves que chegam`, chegam(t));
    item('Documentos e DDL que citam a regra', citacoes(alvo, sqls));
  } else if (operacoes.has(alvo)) {
    const o = operacoes.get(alvo);
    L.push(`Operação ${alvo} — ${o.descricao}`);
    item('Módulo, natureza, exigência e criticidade', `${o.modulo_codigo}; ${o.natureza}; ${o.exige}; ${o.criticidade}${o.le_dado_restrito ? '; lê dado restrito (sempre auditada)' : ''}${o.ativa ? '' : '; inativa'}`);
    item('Perfis que a incluem', perfisCom(alvo));
    const rs = [...regras.values()].filter((r) => r.operacoes.some((p) => casaOperacao(p, alvo)));
    item('Regras que a citam', rs.map((r) => r.id));
    const ts = new Set(rs.flatMap((r) => r.tabelas.filter((x) => tabelas.has(x))));
    for (const [nome, a] of anotadas) if (new RegExp(`(^|[^A-Z_.])${alvo.replace(/\./g, '\\.')}(?![A-Z_])`).test(a.tags.alteracao || '')) ts.add(nome);
    item('Tabelas (pelas regras e por @alteracao)', [...ts].sort());
    item('Documentos e DDL que citam a operação', citacoes(alvo, sqls));
  } else {
    return `"${alvo}" não é tabela, módulo, regra (XXX-Rnn) nem operação (MODULO.OBJETO.ACAO) da proposta.`;
  }
  return L.join('\n');
}

// ---------------------------------------------------------------------
// DP-21 (D-045): classe de cópia de cada coluna na trilha de alterações,
// gerada do DDL anotado para o Worker (worker/banco/campos.mjs). Só as
// tabelas que já têm migration (núcleo do P2 e mudanças posteriores).
// COPIA: campo estruturado N0 ou N1, sem identificação do aluno e sem texto
// livre; os demais ficam com valor_omitido = 1: identificação do aluno
// (nome, Nº USP, e-mail, sujeito da conta; também o e-mail da conta de
// execução do adaptador), N2 pessoal (até a lista e o
// prazo da DP-11), N3, N4 e texto livre (observação, motivo, justificativa,
// descrição, resolução, texto, assunto, corpo).
// ---------------------------------------------------------------------
const CAMPOS_GERADOS = join(BANCO, '..', '..', 'worker', 'banco', 'campos.mjs');
const IDENTIFICACAO = new Set(['ace_admissoes.email', 'int_clientes.conta_execucao', 'pes_pessoas.nome', 'pes_pessoas.nome_normalizado', 'pes_pessoas.numero_usp', 'pes_emails.endereco', 'ace_identidades.email_login', 'ace_identidades.sujeito', 'sol_solicitacoes.email_envio', 'sol_solicitacoes.nome_informado', 'sol_solicitacoes.numero_usp_informado', 'int_mensagem_destinatarios.endereco']);
const TEXTO_LIVRE = /(^|_)(observacao|observacoes|motivo|justificativa|texto|descricao|resolucao|assunto|corpo)(_|$)|^erro_mensagem$/;
const noRecorteDasMigrations = (a) => { const n = Number((a.migration || '').slice(0, 4)); return (n >= 1 && n <= 8) || n >= 41; };
function classeDeCopia(tabela, c) {
  if (IDENTIFICACAO.has(`${tabela}.${c.nome}`)) return 'OMITE_IDENTIFICACAO';
  if (c.classe === 'N2') return 'OMITE_N2';
  if (c.classe === 'N3') return 'OMITE_N3';
  if (c.classe === 'N4') return 'OMITE_N4';
  if (TEXTO_LIVRE.test(c.nome) && !c.nome.endsWith('_codigo') && !/\bIN \(/.test(c.definicao)) return 'OMITE_TEXTO_LIVRE';
  return 'COPIA';
}
function gerarCampos(analises) {
  const linhas = analises.filter(noRecorteDasMigrations).flatMap((a) => a.tabelas.flatMap((t) => t.colunas.map((c) => [`${t.nome}.${c.nome}`, classeDeCopia(t.nome, c)]))).sort((x, y) => x[0].localeCompare(y[0]));
  return ['// Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs campos` a partir',
    '// das anotações do DDL (classe N0 a N4 de cada coluna). Não edite à mão: mude o DDL e',
    '// gere de novo; `ddl.mjs campos --conferir` acusa arquivo desatualizado. DP-21 (D-045):',
    '// só COPIA grava antes e depois em aud_alteracoes; os demais ficam com valor_omitido = 1.',
    'export const CAMPOS = Object.freeze({',
    ...linhas.map(([k, v]) => `  '${k}': '${v}',`), '});', ''].join('\n');
}

// ---------------------------------------------------------------------
// Linha de comando
// ---------------------------------------------------------------------
const [comando = 'conferir', opcao] = process.argv.slice(2);
const proposta = arquivosSql(PROPOSTA);
const simulacao = existsSync(SIMULACAO) ? arquivosSql(SIMULACAO) : [];
const analises = analisarTodos(proposta);

if (comando === 'dicionario') {
  const gerados = new Map([[DICIONARIO, gerarDicionario(proposta, analises)]]);
  for (const [nome, texto] of gerarDiagramas(proposta)) gerados.set(join(DIAGRAMAS, nome), texto);
  if (opcao === '--conferir') {
    const divergentes = [...gerados].filter(([caminho, texto]) => (existsSync(caminho) ? readFileSync(caminho, 'utf8') : '') !== texto).map(([caminho]) => relative(BANCO, caminho));
    const sobrando = existsSync(DIAGRAMAS) ? readdirSync(DIAGRAMAS).filter((n) => !gerados.has(join(DIAGRAMAS, n))).map((n) => `diagramas/${n}`) : [];
    if (divergentes.length || sobrando.length) {
      console.error(`DIVERGÊNCIA: ${[...divergentes, ...sobrando.map((n) => n + ' (não gerado pela ferramenta)')].join(', ')} não corresponde ao DDL. Gere de novo com "ddl.mjs dicionario".`);
      process.exit(1);
    }
    console.log(`Dicionário e ${gerados.size - 1} diagramas de acordo com o DDL.`);
  } else {
    mkdirSync(DIAGRAMAS, { recursive: true });
    for (const [caminho, texto] of gerados) { writeFileSync(caminho, texto); console.log(`Gerado ${relative(BANCO, caminho)} (${texto.length} caracteres).`); }
  }
} else if (comando === 'conferir') {
  let falhou = false;
  const db = novoBanco(proposta);
  console.log(`SQLite ${db.prepare('SELECT sqlite_version() AS v').get().v} em memória; ${proposta.length} arquivos da proposta carregados.`);
  const fk = db.prepare('PRAGMA foreign_key_check').all();
  const integ = db.prepare('PRAGMA integrity_check').get().integrity_check;
  console.log(`foreign_key_check: ${fk.length ? JSON.stringify(fk) : 'sem violações'}; integrity_check: ${integ}`);
  if (fk.length || integ !== 'ok') falhou = true;
  const nTab = tabelasDe(db).length;
  const nIdx = tabelasDe(db).reduce((s, t) => s + indicesDaTabela(db, t).filter((i) => i.origem === 'c').length, 0);
  console.log(`Tabelas: ${nTab}; índices criados: ${nIdx}; visões: ${analises.reduce((s, a) => s + a.visoes.length, 0)}; gatilhos: ${analises.reduce((s, a) => s + a.gatilhos.length, 0)}.`);
  const modulos = new Set(db.prepare('SELECT codigo FROM sis_modulos').all().map((x) => x.codigo));
  const conv = conferirConvencoes(db, analises, modulos);
  console.log(`\nConvenções: ${conv.erros.length ? conv.erros.length + ' problema(s)' : 'todas atendidas'}`);
  for (const e of conv.erros) console.log('  ERRO ' + e);
  for (const a of conv.avisos) console.log('  aviso ' + a);
  if (conv.erros.length) falhou = true;
  const deps = conferirDependencias(db);
  console.log(`\nDependências entre módulos: ${deps.length ? deps.length + ' problema(s)' : 'só para a mesma camada ou para baixo, sem ciclo'}`);
  for (const e of deps) console.log('  ERRO ' + e);
  if (deps.length) falhou = true;
  const docs = conferirDocumentacao(db, [...proposta, ...simulacao]);
  console.log(`\nDocumentação: ${docs.length ? docs.length + ' problema(s)' : 'regras, decisões, lacunas, links e documentação dos módulos conferem'}`);
  for (const e of docs) console.log('  ERRO ' + e);
  if (docs.length) falhou = true;
  console.log('\nCenários com dados fictícios:');
  for (const c of cenarios(proposta, simulacao)) { console.log(`  ${c.ok ? 'ok  ' : 'FALHA'} ${c.texto}`); if (!c.ok) falhou = true; }
  console.log('\nPlanos de consulta (EXPLAIN QUERY PLAN):');
  for (const p of planos(proposta)) { console.log(`  ${p.varre ? 'VARRE' : 'índice'}  ${p.nome}: ${p.passos.join(' | ')}`); if (p.varre) falhou = true; }
  console.log(falhou ? '\nRESULTADO: há problemas.' : '\nRESULTADO: tudo conferido.');
  process.exit(falhou ? 1 : 0);
} else if (comando === 'campos') {
  const texto = gerarCampos(analises);
  if (opcao === '--conferir') {
    if ((existsSync(CAMPOS_GERADOS) ? readFileSync(CAMPOS_GERADOS, 'utf8') : '') !== texto) { console.error('DIVERGÊNCIA: worker/banco/campos.mjs não corresponde ao DDL. Gere de novo com "ddl.mjs campos".'); process.exit(1); }
    console.log(`worker/banco/campos.mjs de acordo com o DDL (${texto.split('\n').length - 7} colunas).`);
  } else { writeFileSync(CAMPOS_GERADOS, texto); console.log(`Gerado worker/banco/campos.mjs (${texto.split('\n').length - 7} colunas).`); }
} else if (comando === 'impacto' && opcao) {
  const texto = impacto(novoBanco(proposta), analises, [...proposta, ...simulacao], opcao);
  console.log(texto);
  if (texto.startsWith('"')) process.exit(2);
} else { console.error('Uso: ddl.mjs conferir | dicionario [--conferir] | campos [--conferir] | impacto <tabela | módulo | regra | operação>'); process.exit(2); }
