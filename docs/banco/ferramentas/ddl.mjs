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
//   node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario
//       gera docs/banco/DICIONARIO_DE_DADOS.md a partir das anotações.
//   node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
//       só compara: sai com erro se o dicionário no Git estiver
//       desatualizado em relação ao DDL (detecção de divergência).
//
// O SQLite local NÃO é o D1. O que só o D1 responde (atomicidade do
// batch, migrations, gatilhos, visões, índices parciais) fica para os
// portões do pacote P1 (PLANO_IMPLEMENTACAO.md).
// =====================================================================
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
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
  const r = { ...arquivo, migration: null, tabelas: [], indices: [], visoes: [], gatilhos: [], erros: [] };
  const m = arquivo.sql.match(/Futura migration:\s*(?:\n--\s*)?([0-9]{4}_[a-z0-9_]+\.sql)/);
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
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const P_ALUNO = uuid(1); const P_EQUIPE = uuid(2);
const I_ALUNO = uuid(11); const I_EQUIPE = uuid(12);
const PEDIDO_TRT = uuid(21); const PEDIDO_COL_A = uuid(22); const PEDIDO_COL_B = uuid(23);
const ATRIB_TRT = uuid(31); const ATRIB_GH = uuid(32);
const DISC = 'disc_' + uuid(41);

function dadosFicticios(db) {
  db.exec(`
    INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20271', 2027, 1, '${AGORA}');
    INSERT INTO pes_pessoas (id, nome, nome_normalizado, origem, criada_em, atualizada_em) VALUES
      ('${P_ALUNO}', 'Pessoa Ficticia Um', 'pessoa ficticia um', 'EQUIPE', '${AGORA}', '${AGORA}'),
      ('${P_EQUIPE}', 'Pessoa Ficticia Dois', 'pessoa ficticia dois', 'EQUIPE', '${AGORA}', '${AGORA}');
    INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES
      ('${I_ALUNO}', 'GOOGLE', 'sub-ficticio-1', 'um@exemplo.invalid', '${P_ALUNO}', 'MANUAL', '${AGORA}', '${AGORA}'),
      ('${I_EQUIPE}', 'GOOGLE', 'sub-ficticio-2', 'dois@exemplo.invalid', '${P_EQUIPE}', 'MANUAL', '${AGORA}', '${AGORA}');
    INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES
      ('${ATRIB_TRT}', '${P_EQUIPE}', 'trt', 'ADMINISTRADOR', '${AGORA}', '${AGORA}'),
      ('${ATRIB_GH}', '${P_EQUIPE}', 'gh', 'SECRETARIA', '${AGORA}', '${AGORA}');
    INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em)
      VALUES ('${PEDIDO_TRT}', 'TRT', 'chave-ficticia-trt-1', 'PORTAL', '${I_ALUNO}', 'um@exemplo.invalid', '${P_ALUNO}', 'CONFIRMADA', '20271', '${AGORA}', 'PENDENTE', '${AGORA}');
    INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES ('${PEDIDO_TRT}', 1);
    INSERT INTO ec_disciplinas (id, codigo, nome, universo, situacao, criada_em, atualizada_em) VALUES
      ('${DISC}', 'PSA9901', 'Disciplina Ficticia', 'IP', 'ATIVA', '${AGORA}', '${AGORA}');
  `);
}

function emTransacao(db, instrucoes) {
  db.exec('BEGIN');
  try {
    const mudancas = instrucoes.map(([sql, p]) => db.prepare(sql).run(p || {}).changes);
    db.exec('COMMIT');
    return { ok: true, mudancas };
  } catch (e) { db.exec('ROLLBACK'); return { ok: false, erro: e.message }; }
}
function espera(cond, texto, resultados) { resultados.push({ ok: !!cond, texto }); }
function falha(db, sql) { try { db.exec(sql); return null; } catch (e) { return e.message; } }

// Unidade de trabalho com guarda (INTEGRIDADE_E_CONCORRENCIA.md, seção 3).
function concluirPedido(execucao, versaoLida) {
  const p = { exec: execucao, agora: AGORA, ident: I_EQUIPE, pessoa: P_EQUIPE, id: PEDIDO_TRT, versao: versaoLida };
  const marca = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
  return [
    [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em)
      SELECT $exec, 'TRT.PEDIDO.CONCLUIR', $agora
      WHERE EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = $id AND tipo_codigo = 'TRT' AND versao = $versao AND estado_codigo = 'PENDENTE')
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)`, { exec: p.exec, agora: p.agora, id: p.id, versao: p.versao }],
    [`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, canal, entidade_tabela, entidade_id)
      SELECT $exec, $agora, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', $ident, $pessoa, 'ADMINISTRADOR', 'API', 'sol_solicitacoes', $id WHERE ${marca}`, { exec: p.exec, agora: p.agora, ident: p.ident, pessoa: p.pessoa, id: p.id }],
    [`UPDATE sol_solicitacoes SET estado_codigo = 'CONCLUIDO', estado_alterado_em = $agora, encerrado_em = $agora, versao = versao + 1
      WHERE id = $id AND ${marca}`, { exec: p.exec, agora: p.agora, id: p.id }],
    [`INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT $id, 'TRT', 'ESTADO_ALTERADO', $agora, 'PENDENTE', 'CONCLUIDO', $versao + 1, $pessoa, $exec, 1 WHERE ${marca}`, { id: p.id, agora: p.agora, versao: p.versao, pessoa: p.pessoa, exec: p.exec }],
    [`INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT seq, 'sol_solicitacoes', $id, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO' FROM aud_eventos WHERE execucao_id = $exec AND ${marca}`, { id: p.id, exec: p.exec }],
    [`DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec`, { exec: p.exec }],
  ];
}

// Protocolo sem RETURNING (INTEGRIDADE_E_CONCORRENCIA.md, seção 5).
function receberColacao(id, chave) {
  const p = { id, chave, agora: AGORA, ident: I_ALUNO, pessoa: P_ALUNO };
  return [
    [`INSERT INTO sol_sequencias_protocolo (tipo_codigo, periodo_chave, ultimo_numero) VALUES ('COL', '20271', 0) ON CONFLICT (tipo_codigo, periodo_chave) DO NOTHING`],
    [`UPDATE sol_sequencias_protocolo SET ultimo_numero = ultimo_numero + 1 WHERE tipo_codigo = 'COL' AND periodo_chave = '20271'`],
    [`INSERT INTO sol_solicitacoes (id, tipo_codigo, protocolo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em)
      SELECT $id, 'COL', t.prefixo_protocolo || '-' || s.periodo_chave || '-' || substr('00000' || s.ultimo_numero, -5), $chave, 'PORTAL', $ident, 'um@exemplo.invalid', $pessoa, 'CONFIRMADA', '20271', $agora, 'RECEBIDO', $agora
      FROM sol_sequencias_protocolo AS s JOIN sol_tipos AS t ON t.codigo = s.tipo_codigo
      WHERE s.tipo_codigo = 'COL' AND s.periodo_chave = '20271'`, p],
  ];
}

function cenarios(proposta, simulacao) {
  const r = [];
  // C1. Unidade de trabalho com guarda e versão.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const a = emTransacao(db, concluirPedido(uuid(101), 1));
    espera(a.ok && a.mudancas.join() === '1,1,1,1,1,1', 'C1a: conclusão com a versão lida põe a marca, grava evento, estado, linha do tempo e alteração e tira a marca (1,1,1,1,1,1)', r);
    const b = emTransacao(db, concluirPedido(uuid(102), 1));
    espera(b.ok && b.mudancas.join() === '0,0,0,0,0,0', 'C1b: outra conclusão com a versão já superada não muda nada (0,…,0): o Worker responde CONFLITO', r);
    const c = emTransacao(db, concluirPedido(uuid(101), 2));
    espera(c.ok && c.mudancas.join() === '0,0,0,0,0,0', 'C1c: repetir a mesma execução (mesmo execucao_id) não reaplica nada: o Worker devolve o resultado já registrado', r);
    const s = db.prepare(`SELECT estado_codigo, versao, (SELECT count(*) FROM aud_eventos) AS eventos, (SELECT count(*) FROM sol_eventos) AS linha_do_tempo, (SELECT count(*) FROM sis_execucoes_em_curso) AS marcas FROM sol_solicitacoes WHERE id = '${PEDIDO_TRT}'`).get();
    espera(s.estado_codigo === 'CONCLUIDO' && s.versao === 2 && s.eventos === 1 && s.linha_do_tempo === 1 && s.marcas === 0, 'C1d: estado final CONCLUIDO, versão 2, um evento de auditoria, um da linha do tempo e nenhuma marca sobrando', r);
  }
  // C2. Atomicidade no SQLite: falha no meio desfaz tudo.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const x = emTransacao(db, [
      [`INSERT INTO sol_notas (solicitacao_id, texto, autor_pessoa_id, origem, registrada_em) VALUES ('${PEDIDO_TRT}', 'nota ficticia', '${P_EQUIPE}', 'EQUIPE', '${AGORA}')`],
      [`UPDATE sol_solicitacoes SET estado_codigo = 'INEXISTENTE' WHERE id = '${PEDIDO_TRT}'`],
    ]);
    const notas = db.prepare('SELECT count(*) AS n FROM sol_notas').get().n;
    espera(!x.ok && notas === 0, 'C2: estado inexistente é recusado pela chave estrangeira composta e a nota do mesmo lote não fica (SQLite local; no D1, portão G-D1-01)', r);
  }
  // C3. Protocolo sequencial sem RETURNING.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    const a = emTransacao(db, receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a'));
    const b = emTransacao(db, receberColacao(PEDIDO_COL_B, 'chave-ficticia-col-b'));
    const ps = db.prepare("SELECT protocolo FROM sol_solicitacoes WHERE tipo_codigo = 'COL' ORDER BY protocolo").all().map((x) => x.protocolo);
    espera(a.ok && b.ok && ps.join() === 'PCG-20271-00001,PCG-20271-00002', 'C3a: dois recebimentos geram PCG-20271-00001 e PCG-20271-00002', r);
    const c = emTransacao(db, receberColacao(uuid(24), 'chave-ficticia-col-a'));
    const seq = db.prepare("SELECT ultimo_numero FROM sol_sequencias_protocolo WHERE tipo_codigo = 'COL'").get().ultimo_numero;
    espera(!c.ok && seq === 2, 'C3b: reenvio com a mesma chave de envio é recusado e o número não é consumido (SOL-R03)', r);
  }
  // C4. Auditoria só por acréscimo; expurgo só apaga valores.
  {
    const db = novoBanco(proposta); dadosFicticios(db); emTransacao(db, concluirPedido(uuid(101), 1));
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
  }
  // C6. Subtipo preso ao tipo pela chave composta.
  {
    const db = novoBanco(proposta); dadosFicticios(db); emTransacao(db, receberColacao(PEDIDO_COL_A, 'chave-ficticia-col-a'));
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
    const foraDoPrefixo = novos.filter((k) => !k.split(':')[1].startsWith('apr_'));
    espera(erro === null && alterados.length === 0 && foraDoPrefixo.length === 0 && novos.length > 0,
      `C8a: serviço hipotético entra sem alterar nenhum objeto existente (${novos.filter((k) => k.startsWith('table:')).length} tabelas e ${novos.filter((k) => k.startsWith('index:')).length} índices novos, todos apr_)${erro ? ' — ' + erro : ''}`, r);
    const linhas90 = contagens(db);
    const referencia = [...linhas90.keys()].filter((t) => !t.startsWith('apr_') && linhas90.get(t) !== linhasAntes.get(t)).map((t) => `${t} +${linhas90.get(t) - linhasAntes.get(t)}`);
    espera(referencia.length > 0, `C8b: o que muda fora do módulo são só linhas de referência: ${referencia.join(', ')}`, r);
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
  // C9. Controle negativo: a receita comum de reconstrução falha com chaves ligadas.
  {
    const db = novoBanco(proposta); dadosFicticios(db);
    db.exec(`INSERT INTO gh_escopos_edicao (atribuicao_id, grupo_codigo, definido_em) VALUES ('${ATRIB_GH}', 'PSA', '${AGORA}')`);
    const e = falha(db, `BEGIN; PRAGMA defer_foreign_keys = ON;
      CREATE TABLE gh_grupos_nova AS SELECT * FROM gh_grupos; DROP TABLE gh_grupos; ALTER TABLE gh_grupos_nova RENAME TO gh_grupos; COMMIT;`);
    try { db.exec('ROLLBACK'); } catch { /* já desfeito */ }
    espera(/FOREIGN KEY/.test(e || ''), 'C9: a receita comum (copiar para tabela nova, apagar a antiga, renomear) falha no COMMIT mesmo com defer_foreign_keys: por isso o procedimento da seção 6 de MIGRACOES.md', r);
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
function planos(proposta) {
  const db = novoBanco(proposta); dadosFicticios(db);
  return CONSULTAS.map(([nome, sql]) => {
    const passos = db.prepare('EXPLAIN QUERY PLAN ' + sql).all().map((x) => x.detail);
    const varre = passos.some((p) => /^SCAN [a-z_]+$/.test(p) || /^SCAN [a-z_]+ AS/.test(p));
    return { nome, sql, passos, varre };
  });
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
  return L.join('\n');
}

// ---------------------------------------------------------------------
// Linha de comando
// ---------------------------------------------------------------------
const [comando = 'conferir', opcao] = process.argv.slice(2);
const proposta = arquivosSql(PROPOSTA);
const simulacao = existsSync(SIMULACAO) ? arquivosSql(SIMULACAO) : [];
const analises = proposta.map(analisar);

if (comando === 'dicionario') {
  const texto = gerarDicionario(proposta, analises);
  if (opcao === '--conferir') {
    const atual = existsSync(DICIONARIO) ? readFileSync(DICIONARIO, 'utf8') : '';
    if (atual !== texto) { console.error('DIVERGÊNCIA: DICIONARIO_DE_DADOS.md não corresponde ao DDL. Gere de novo com "ddl.mjs dicionario".'); process.exit(1); }
    console.log('Dicionário de acordo com o DDL.');
  } else { writeFileSync(DICIONARIO, texto); console.log(`Gerado ${DICIONARIO} (${texto.length} caracteres).`); }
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
  console.log('\nCenários com dados fictícios:');
  for (const c of cenarios(proposta, simulacao)) { console.log(`  ${c.ok ? 'ok  ' : 'FALHA'} ${c.texto}`); if (!c.ok) falhou = true; }
  console.log('\nPlanos de consulta (EXPLAIN QUERY PLAN):');
  for (const p of planos(proposta)) { console.log(`  ${p.varre ? 'VARRE' : 'índice'}  ${p.nome}: ${p.passos.join(' | ')}`); if (p.varre) falhou = true; }
  console.log(falhou ? '\nRESULTADO: há problemas.' : '\nRESULTADO: tudo conferido.');
  process.exit(falhou ? 1 : 0);
} else { console.error('Uso: ddl.mjs conferir | dicionario [--conferir]'); process.exit(2); }
