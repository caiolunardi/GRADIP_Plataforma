// Migrations 0001 a 0008 no D1 local pelo Wrangler (pacote P2): aplicação
// limpa, segunda aplicação sem pendência, catálogo, os dois registros, as
// chaves estrangeiras, a conferência de checksum (I-3), os controles
// negativos das ferramentas e a rota do prepare() (CL-2). Nada vai à Cloudflare.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, writeFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { wranglerLocal, pastaTemporaria, modeloMigrado, novoBanco, abrirProxy, RAIZ, configComMigrations } from './apoio/d1_local.mjs';
import { conferirPasta, conferirRetrato, lerSaidaWrangler, lerEnvelope, CONSULTA_RETRATO, CONSULTA_FK, CONSULTA_ESQUEMA, PASTA_MIGRATIONS, checksum, instrucoesParaPrepare, instrucoesComComentarioFinal } from '../../docs/banco/ferramentas/migracoes.mjs';
import { preparar } from '../../worker/banco/d1.mjs';

const ARQUIVOS = readdirSync(PASTA_MIGRATIONS).filter((x) => x.endsWith('.sql')).sort();
const falhos = (itens) => itens.filter((i) => !i.ok).map((i) => i.id.split(' ')[0]);
const lerRetrato = (estado) => {
  const r = wranglerLocal(['d1', 'execute', 'BANCO', '--json', '--command', CONSULTA_RETRATO], { persistir: estado });
  assert.equal(r.status, 0, r.saida);
  return JSON.parse(lerSaidaWrangler(r.stdout)[0].retrato);
};
const lerFk = (estado) => { const r = wranglerLocal(['d1', 'execute', 'BANCO', '--json', '--command', CONSULTA_FK], { persistir: estado }); assert.equal(r.status, 0, r.saida); return lerSaidaWrangler(r.stdout); };
const copiaDaPasta = () => { const d = pastaTemporaria('migrations'); cpSync(PASTA_MIGRATIONS, d, { recursive: true }); return d; };
const editar = (pasta, arquivo, f) => writeFileSync(join(pasta, arquivo), f(readFileSync(join(pasta, arquivo), 'utf8')));

let estado; let retrato;
before(() => { estado = modeloMigrado(); retrato = lerRetrato(estado); });

test('MIGRACOES-9 ADR-B007: aplicação limpa das oito migrations e segunda aplicação sem pendência', () => {
  const dir = pastaTemporaria('aplicar');
  try {
    const a = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir });
    assert.equal(a.status, 0, a.saida);
    for (const n of ARQUIVOS) assert.match(a.saida, new RegExp(`${n.replace('.', '\\.')}\\s*│ ✅`));
    const b = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir });
    assert.equal(b.status, 0); assert.match(b.saida, /No migrations to apply/);
    const l = wranglerLocal(['d1', 'migrations', 'list', 'BANCO'], { persistir: dir });
    assert.match(l.saida, /No migrations to apply/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('R-01 a R-05: o catálogo do D1 é o esquema das migrations; d1_migrations e sis_migracoes_registro conferem; sem violação de FK', () => {
  const itens = conferirRetrato(retrato, lerFk(estado));
  assert.deepEqual(falhos(itens), [], JSON.stringify(itens.filter((i) => !i.ok)));
  assert.deepEqual(retrato.d1_migrations.map((x) => x.name), ARQUIVOS);
  assert.deepEqual(retrato.registro.map((x) => x.nome), ARQUIVOS);
});

test('M-01 a M-12: a pasta migrations/ confere com o DDL anotado (corpo, registro, checksum, LF, CL-2, esquema)', () => {
  assert.deepEqual(falhos(conferirPasta()), []);
});

test('I-3: alteração de uma migration depois de aplicada é detectada pelo checksum, que o Wrangler não confere', () => {
  const pasta = copiaDaPasta();
  try {
    editar(pasta, '0003_pes_cadastro_unico.sql', (t) => t.replace("'Concordância no masculino'", "'Concordância no masculino (alterada)'"));
    // O Wrangler só olha o nome: nada pendente.
    const cfg = join(pastaTemporaria('cfg'), 'wrangler.jsonc');
    writeFileSync(cfg, configComMigrations(pasta));
    assert.match(wranglerLocal(['d1', 'migrations', 'list', 'BANCO'], { persistir: estado, config: cfg }).saida, /No migrations to apply/);
    // A conferência da pasta e a do banco apontam a alteração.
    assert.ok(falhos(conferirPasta(pasta)).includes('M-06'));
    const r = conferirRetrato(retrato, lerFk(estado), pasta);
    assert.deepEqual(falhos(r), ['R-04']);
    assert.deepEqual(r.find((i) => i.id.startsWith('R-04')).divergentes, ['0003_pes_cadastro_unico.sql']);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

// P3-NB-04 (mandato 11): no Windows o caminho da pasta tem "\\", que a
// configuração temporária precisa escapar em JSON; sem isso o Wrangler para
// com InvalidEscapeCharacter antes do controle do checksum.
test('P3-NB-04: a configuração temporária da fixture I-3 serializa um caminho do Windows; o Wrangler lê o caminho exato', () => {
  const caminho = 'C:\\Users\\pessoa-ficticia\\AppData\\Local\\Temp\\gradip-migrations-x1\\nova';
  const texto = configComMigrations(caminho);
  const sem = texto.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const cfg = JSON.parse(sem);
  assert.deepEqual([cfg.d1_databases[0].migrations_dir, cfg.env.homologacao.d1_databases[0].migrations_dir, 'main' in cfg], [caminho, caminho, false]);
  const arq = join(pastaTemporaria('cfg'), 'wrangler.jsonc');
  writeFileSync(arq, texto);
  const r = wranglerLocal(['d1', 'migrations', 'list', 'BANCO'], { persistir: estado, config: arq });
  assert.doesNotMatch(r.saida, /InvalidEscapeCharacter/);
  assert.match(r.saida, /pessoa-ficticia/, 'o Wrangler leu o caminho e procurou a pasta nele');
});

test('controles negativos da pasta: corpo, registro e checksum alterados; arquivo a mais, a menos e renomeado; CRLF', () => {
  const casos = {
    corpo: [(p) => editar(p, '0002_ins_estrutura_institucional.sql', (t) => t.replace('CREATE TABLE ins_cursos (', 'CREATE TABLE ins_cursos (\n  extra TEXT NULL,')), ['M-03', 'M-04', 'M-06', 'M-08']],
    registro: [(p) => editar(p, '0005_int_fila_de_tarefas.sql', (t) => t.replace("'int', 'CRIACAO', 0,", "'int', 'EXPANSAO', 0,")), ['M-03', 'M-06']],
    checksum: [(p) => editar(p, '0006_aud_auditoria.sql', (t) => t.replace(/'[0-9a-f]{64}'\);\n$/, `'${'1'.repeat(64)}');\n`)), ['M-03', 'M-06']],
    a_mais: [(p) => writeFileSync(join(p, '0009_extra.sql'), 'CREATE TABLE sis_extra (id INTEGER);\n'), ['M-02', 'M-09']],
    a_menos: [(p) => rmSync(join(p, '0007_doc_documentos.sql')), ['M-02', 'M-09']],
    renomeado: [(p) => renameSync(join(p, '0004_ace_identidade_e_permissoes.sql'), join(p, '0004_ace_outro_nome.sql')), ['M-02', 'M-11']],
    crlf: [(p) => editar(p, '0001_sis_registro.sql', (t) => t.replace(/\n/g, '\r\n')), ['M-07', 'M-08']],
  };
  const obtidos = {};
  for (const [nome, [estragar, esperados]] of Object.entries(casos)) {
    const p = copiaDaPasta();
    try { estragar(p); const f = new Set(falhos(conferirPasta(p))); obtidos[nome] = [...f]; for (const id of esperados) assert.ok(f.has(id), `${nome}: esperado ${id}, obtido ${[...f]}`); } finally { rmSync(p, { recursive: true, force: true }); }
  }
  // CRLF não muda o checksum (normalização), mas o arquivo é recusado por M-07.
  const t = readFileSync(join(PASTA_MIGRATIONS, '0001_sis_registro.sql'), 'utf8');
  assert.equal(checksum(t.replace(/\n/g, '\r\n')), checksum(t));
  assert.ok(Object.keys(obtidos).length === 7);
  console.log(JSON.stringify({ evidencia: 'controles_negativos_pasta', obtidos }));
});

test('controles negativos do catálogo: índice a mais, SQL alterado, checksum errado, nome sem registro, FK violada', () => {
  const copia = () => JSON.parse(JSON.stringify(retrato));
  const casos = [
    ['indice_a_mais', (r) => r.catalogo.push({ type: 'index', name: 'pes_pessoas_extra', tbl_name: 'pes_pessoas', sql: 'CREATE INDEX pes_pessoas_extra ON pes_pessoas (nome)' }), [], ['R-01']],
    ['sql_alterado', (r) => { const x = r.catalogo.find((o) => o.name === 'ins_cursos'); x.sql = x.sql.replace('nome TEXT', 'nome  TEXT'); }, [], ['R-01']],
    ['checksum_errado', (r) => { r.registro[2].checksum_sha256 = '0'.repeat(64); }, [], ['R-04']],
    ['nome_sem_registro', (r) => { r.registro = r.registro.filter((x) => x.nome !== '0008_sol_nucleo_solicitacoes.sql'); }, [], ['R-03']],
    ['d1_migrations_a_menos', (r) => { r.d1_migrations.pop(); }, [], ['R-02', 'R-03']],
    ['fk_violada', () => {}, [{ table: 'sol_eventos', rowid: 1, parent: 'sol_solicitacoes', fkid: 0 }], ['R-05']],
  ];
  for (const [nome, estragar, fk, esperados] of casos) {
    const r = copia(); estragar(r);
    const f = falhos(conferirRetrato(r, fk));
    console.log(JSON.stringify({ evidencia: 'controle_negativo_catalogo', caso: nome, falhos: f }));
    assert.deepEqual(f, esperados, nome);
  }
});

test('R-05 rodada 048: zero linhas do foreign_key_check só valem num envelope de sucesso; saída vazia, de erro ou sem sucesso reprova o catálogo', () => {
  const dir = pastaTemporaria('r05');
  try {
    const arquivoRetrato = join(dir, 'retrato.json');
    writeFileSync(arquivoRetrato, JSON.stringify([{ results: [{ retrato: JSON.stringify(retrato) }], success: true, meta: {} }]));
    const casos = {
      sucesso: [JSON.stringify([{ results: [], success: true, meta: {} }]), 0, null],
      sem_sucesso: [JSON.stringify([{ results: [], success: false, meta: {} }]), 1, 'INSTRUCAO_SEM_SUCESSO'],
      vazia: ['', 1, 'SAIDA_SEM_JSON'],
      erro: [JSON.stringify({ error: { text: 'D1_ERROR: falha fictícia [code: 7500]' } }), 1, 'SAIDA_DE_ERRO'],
      lista_vazia: ['[]', 1, 'SAIDA_SEM_ENVELOPE'],
      sem_results: [JSON.stringify([{ success: true, meta: {} }]), 1, 'ENVELOPE_SEM_RESULTS'],
      dois_envelopes: [JSON.stringify([{ results: [], success: true }, { results: [], success: true }]), 1, 'SAIDA_COM_MAIS_DE_UM_ENVELOPE'],
      violacao: [JSON.stringify([{ results: [{ table: 'sol_eventos', rowid: 1, parent: 'sol_solicitacoes', fkid: 0 }], success: true, meta: {} }]), 1, null],
    };
    const obtidos = {};
    for (const [nome, [texto, saida, erro]] of Object.entries(casos)) {
      const arquivoFk = join(dir, `fk_${nome}.json`);
      writeFileSync(arquivoFk, texto);
      const r = spawnSync(process.execPath, ['--no-warnings', join(RAIZ, 'docs', 'banco', 'ferramentas', 'migracoes.mjs'), 'catalogo', arquivoRetrato, arquivoFk], { encoding: 'utf8' });
      const linhas = r.stdout.trim().split('\n').map((l) => JSON.parse(l));
      const r05 = linhas.find((l) => l.id?.startsWith('R-05'));
      obtidos[nome] = { saida: r.status, r05: r05.ok, erro: r05.erro ?? null };
      assert.equal(r.status, saida, `${nome}: ${r.stdout}`);
      assert.deepEqual(linhas.at(-1).resumo.falhos, saida ? [r05.id] : [], nome);
      assert.equal(r05.erro ?? null, erro, nome);
    }
    // A leitura do retrato pede o mesmo envelope: saída de erro sai com 2.
    writeFileSync(arquivoRetrato, JSON.stringify({ error: { text: 'falha fictícia' } }));
    assert.equal(spawnSync(process.execPath, ['--no-warnings', join(RAIZ, 'docs', 'banco', 'ferramentas', 'migracoes.mjs'), 'catalogo', arquivoRetrato], { encoding: 'utf8' }).status, 2);
    assert.throws(() => lerSaidaWrangler('Erro [code: 7500] {"x": 1}'), /SAIDA_SEM_JSON/);
    assert.equal(lerEnvelope(casos.sucesso[0]).ok, true);
    console.log(JSON.stringify({ evidencia: 'controles_negativos_r05', obtidos }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('CL-2: o prepare() do D1 recusa o comentário depois do ";"; a rota sem comentários monta o mesmo catálogo do Wrangler', async () => {
  const b = await novoBanco();
  try {
    await assert.rejects(b.db.prepare("SELECT 1 AS x; -- comentário depois do ponto e vírgula").all());
    assert.equal((await b.db.prepare('SELECT 1 AS x').all()).results[0].x, 1);
    assert.throws(() => preparar(b.db, 'SELECT 1 AS x -- comentário', {}), /CL-2/);
    assert.ok(ARQUIVOS.some((n) => instrucoesComComentarioFinal(readFileSync(join(PASTA_MIGRATIONS, n), 'utf8')).length > 0), 'há instruções com comentário final nas migrations');
  } finally { await b.fechar(); }
  // Banco vazio do Wrangler, montado instrução por instrução pelo prepare() do binding.
  const vazio = pastaTemporaria('vazio');
  const proxy = await abrirProxy(vazio);
  try {
    const db = proxy.env.BANCO;
    let n = 0;
    for (const a of ARQUIVOS) for (const s of instrucoesParaPrepare(readFileSync(join(PASTA_MIGRATIONS, a), 'utf8'))) { await db.prepare(s).run(); n++; }
    const catalogo = (await db.prepare(CONSULTA_ESQUEMA).all()).results.map((x) => ({ type: x.type, name: x.name, tbl_name: x.tbl_name, sql: x.sql }));
    assert.ok(n > 150);
    assert.deepEqual(catalogo, retrato.catalogo);
  } finally { await proxy.dispose(); rmSync(vazio, { recursive: true, force: true }); }
});
