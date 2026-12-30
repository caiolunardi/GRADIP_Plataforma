// Auditoria independente do P3 (PR #22, 61707c9), só local e dados fictícios.
// Observa defeitos no código auditado; exit 0 significa reproduzidos, não corrigidos.
// Uso: WRANGLER_FERRAMENTAS=<dir> GRADIP_MODELO=<estado-local> node este.mjs <repo-PR22>
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

assert(process.argv[2], 'Informe o checkout local do PR #22.');
const raiz = resolve(process.argv[2]);
const carregar = (p) => import(pathToFileURL(join(raiz, p)).href);
const { cenarioP3, entrar, pedir, adaptador, ligarAdaptador, ORIGEM_ALUNO } = await carregar('tests/banco/apoio/p3.mjs');
const { uuid, P, INICIO, um, sql } = await carregar('tests/banco/apoio/cenario.mjs');
const { reconciliar } = await carregar('worker/banco/rotinas.mjs');
const fonteN = readFileSync(join(raiz, 'adaptador/apps-script/Nucleo.js'), 'utf8');
const fonteC = readFileSync(join(raiz, 'adaptador/apps-script/Codigo.js'), 'utf8');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const simples = (o) => JSON.parse(JSON.stringify(o));
const emitir = (id, dados) => console.log(JSON.stringify({ prova: id, ...dados }));
function nucleo(extras = {}) {
  const v = vm.createContext({ ...extras });
  vm.runInContext(fonteN + '\nthis.N = Nucleo;', v);
  return v;
}
emitir('FONTES', { revisao: '61707c90f80066e8ff658eb9d600057336ba9508', nucleo_sha256: sha(fonteN), fachada_sha256: sha(fonteC), somente_local: true });

// B-01. A fachada REAL marca a cópia antes de preencher o documento.
{
  let copia = null, aberturas = 0, substituicoes = 0;
  const contexto = nucleo({
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'homologacao' }) },
    Drive: { Files: {
      copy: (metadados) => { copia = { id: 'copia-ficticia-00001', ...metadados }; return { id: copia.id }; },
      list: () => ({ files: copia ? [{ id: copia.id }] : [] }),
    } },
    DocumentApp: { openById: () => { aberturas++; if (aberturas === 1) throw new Error('quota temporaria ficticia'); return { getBody: () => ({ replaceText: () => { substituicoes++; } }) }; } },
  });
  vm.runInContext(fonteC, contexto);
  const g = contexto.fachada_();
  const t = { id: uuid(91001), tipo_codigo: 'DOCS.DOCUMENTO.GERAR', payload: { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-ficticia', nome: 'Documento ficticio', campos: { NOME: 'Pessoa ficticia' } } };
  const primeira = simples(contexto.N.executar(g, t));
  const segunda = simples(contexto.N.executar(g, t));
  assert.equal(primeira.resultado, 'FALHA_REPROCESSAVEL');
  assert.equal(segunda.resultado, 'SUCESSO');
  assert.equal(copia.appProperties.gradipTarefa, t.id);
  assert.equal(aberturas, 1);
  assert.equal(substituicoes, 0);
  emitir('B-01', { reproduzido: true, primeira: primeira.resultado, retomada: segunda.resultado, copia_marcada: true, aberturas, campos_preenchidos: substituicoes });
}

// B-02. Falha no Drive depois de consumir o bilhete impede a retomada.
{
  const c = await cenarioP3();
  try {
    await ligarAdaptador(c.db);
    const sessao = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
    assert.equal(sessao.status, 200);
    const pdf = Buffer.from('%PDF-1.4\nconteudo ficticio');
    const pedido = await pedir(c.api, 'POST', '/api/operacoes/DOC.BILHETE.EMITIR', { origem: ORIGEM_ALUNO, cookie: sessao.enviar, corpo: { execucao_id: uuid(92000), dados: { id: uuid(92001), bilhete_id: uuid(92002), tipo_codigo: 'RG', nome_arquivo: 'ficticio.pdf', formato: 'PDF', tamanho_bytes: pdf.length, sha256: sha(pdf) } } });
    assert.equal(pedido.corpo.resposta, 'SUCESSO');
    const bilhete = pedido.corpo.devolvido.bilhete;
    let criacoes = 0, n = 92100;
    const g = { deBase64: (s) => Buffer.from(s, 'base64'), sha256: sha, propriedades: { ler: () => 'pasta-recebidos-ficticia' }, drive: { acharPorPropriedade: () => null, criarArquivo: () => { criacoes++; throw new Error('quota temporaria ficticia'); } } };
    const N = nucleo().N;
    const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
    const enviar = () => N.receberArquivo(g, chamar, () => uuid(++n), { bilhete, conteudo_base64: pdf.toString('base64') });
    await assert.rejects(enviar, /quota temporaria ficticia/);
    const depoisDaFalha = await um(c.db, 'SELECT d.estado, b.usado_em IS NOT NULL AS consumido, b.concluido_em IS NOT NULL AS concluido FROM doc_documentos d JOIN doc_bilhetes b ON b.documento_id = d.id WHERE d.id = ?1', uuid(92001));
    const retomada = simples(await enviar());
    assert.deepEqual(depoisDaFalha, { estado: 'AGUARDANDO_TRANSFERENCIA', consumido: 1, concluido: 0 });
    assert.deepEqual(retomada, { ok: false, erro: 'BILHETE_USADO' });
    assert.equal(criacoes, 1);
    emitir('B-02', { reproduzido: true, depois_da_falha: depoisDaFalha, retomada, criacoes_tentadas: criacoes });
  } finally { await c.fechar(); }
}

// B-03. Duas rodadas diárias produzem a mesma primeira página de 100.
{
  const c = await cenarioP3();
  try {
    const docs = Array.from({ length: 101 }, (_, i) => ({ id: uuid(93000 + i), quando: new Date(Date.UTC(2027, 1, 1, 0, i)).toISOString() }));
    await c.db.batch(docs.map(({ id, quando }, i) => c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, estado, drive_arquivo_id, recebido_em, transferido_em) VALUES (?1, 'RG', ?2, 'GERADO', 'Documento ficticio', 'GDOC', 'NO_DRIVE', ?3, ?4, ?5)").bind(id, P.ALUNO, `arquivo-ficticio-${i}`, INICIO, quando)));
    const a = await reconciliar(c.servico);
    await c.mover('2027-03-02T12:00:00.000Z');
    const b = await reconciliar(c.servico);
    const tarefas = await sql(c.db, "SELECT payload_json FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' ORDER BY criada_em, id");
    assert.equal(tarefas.length, 2);
    const paginas = tarefas.map((t) => JSON.parse(t.payload_json).itens.map((x) => x.id));
    assert.equal(paginas[0].length, 100);
    assert.deepEqual(paginas[0], paginas[1]);
    assert.equal(paginas.flat().includes(docs[0].id), false);
    emitir('B-03', { reproduzido: true, documentos: 101, rodadas: 2, tamanhos: paginas.map((p) => p.length), unicos_conferiveis: new Set(paginas.flat()).size, antigo_omitido: true, resultados_rotina: [a, b] });
  } finally { await c.fechar(); }
}

// B-04. A fachada real manda destinatário CCO no cabeçalho PARA.
{
  let rascunho = null;
  const props = new Map([['AMBIENTE', 'homologacao'], ['DESTINOS_PERMITIDOS', 'visivel@exemplo.invalid,oculto@exemplo.invalid']]);
  const contexto = nucleo({
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    GmailApp: { createDraft: (para, assunto, texto, opcoes) => { rascunho = { para, assunto, texto, opcoes }; return { send: () => ({ getId: () => 'mensagem-ficticia-0001' }) }; } },
  });
  vm.runInContext(fonteC, contexto);
  const r = simples(contexto.N.executar(contexto.fachada_(), { id: uuid(94001), tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', mensagem: { id: uuid(94002), assunto: 'Ficticio', corpo_texto: 'Ficticio', destinatarios: [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }, { endereco: 'oculto@exemplo.invalid', papel: 'CCO' }] } }));
  assert.equal(r.resultado, 'SUCESSO');
  assert.equal(rascunho.para, 'visivel@exemplo.invalid,oculto@exemplo.invalid');
  assert.equal(rascunho.opcoes.bcc, undefined);
  emitir('B-04', { reproduzido: true, resposta: r.resultado, cco_exposto_no_para: true, bcc_preservado: false });
}

// NB-01. Contrato de Byte[] com sinal é diferente de Buffer do Node.
// Esta é simulação de representação; não houve execução no runtime Google.
{
  const N = nucleo().N;
  const formatos = { PDF: Buffer.from('%PDF-1.4'), PNG: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), JPEG: Buffer.from([0xff, 0xd8, 0xff, 0xe0]) };
  const obtido = Object.entries(formatos).map(([formato, bytes]) => ({ formato, sem_sinal: N.formatoPeloConteudo(bytes), com_sinal: N.formatoPeloConteudo(Array.from(new Int8Array(bytes))) }));
  assert.deepEqual(obtido, [{ formato: 'PDF', sem_sinal: 'PDF', com_sinal: 'PDF' }, { formato: 'PNG', sem_sinal: 'PNG', com_sinal: null }, { formato: 'JPEG', sem_sinal: 'JPEG', com_sinal: null }]);
  emitir('NB-01', { reproduzido: true, representacao_simulada: 'Int8Array convertido para Array', formatos: obtido, verificar_runtime_google: true });
}
// NB-02. O estado EM_EXECUCAO aceito pelo P2 impede adicionar a 0042.
// SQLite em memória; não altera nenhum dos bancos criados pelo Wrangler.
{
  const bancoP2 = () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = OFF');
    for (const nome of readdirSync(join(raiz, 'migrations')).sort().filter((n) => /^(000[1-8]|0041)_/.test(n))) db.exec(readFileSync(join(raiz, 'migrations', nome), 'utf8'));
    return db;
  };
  const migration = readFileSync(join(raiz, 'migrations/0042_int_reserva_por_tentativa.sql'), 'utf8');
  const vazio = bancoP2();
  try { vazio.exec(migration); } finally { vazio.close(); }
  const db = bancoP2();
  try {
    db.exec("INSERT INTO int_clientes (codigo, descricao, conta_execucao, ativo) VALUES ('FICTICIO', 'Cliente ficticio para auditoria', 'execucao@exemplo.invalid', 1)");
    db.prepare("INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, disponivel_em, criada_em, reservada_por, reservada_ate) VALUES (?, 'DRIVE.PASTA.CRIAR', 'int', 'int_tarefas', ?, 'ficticia-migration-0042', 'EM_EXECUCAO', ?, ?, 'FICTICIO', ?)").run(uuid(95001), uuid(95001), INICIO, INICIO, '2027-03-01T12:05:00.000Z');
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    let erro = null;
    try { db.exec(migration); } catch (e) { erro = e.message; }
    assert.match(erro, /CHECK constraint failed/);
    emitir('NB-02', { reproduzido: true, banco_sem_reserva_migra: true, banco_com_reserva_p2_migra: false, erro, sqlite_em_memoria: true, precondicao_operacional_necessaria: true });
  } finally { db.close(); }
}
emitir('RESUMO', { bloqueantes_reproduzidos: 4, nao_bloqueantes_reproduzidos: 2, google_simulado: true, d1: 'local', chamadas_remotas: 0 });
