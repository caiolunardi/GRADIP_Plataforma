// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): a rota real das
// migrations, pelo próprio Wrangler (`wrangler d1 migrations apply --local`,
// `migrations list` e `d1 execute --local --file`), sempre com --config e
// --persist-to explícitos, numa pasta de trabalho temporária. Portões e
// hipóteses: CL-2, G-D1-03 e H-P1-03 (passos 1 e 2), G-D1-02 e H-P1-05
// (passos 3 e 4), H-P1-06 (passo 5). Nada vai à Cloudflare: não há conta,
// token nem banco remoto. Cada passo emite uma linha JSON. Uso:
//   node --no-warnings migracoes_cli.mjs <ddl_lib_d1.mjs> <pasta do gerar.mjs> <pasta de trabalho vazia> <ferramentas>
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { cpSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { retratar, retratoDe, comparar, conferirRegistro, consultar, verificarPeloBinding } from './retrato.mjs';
import { separar, erroSql } from './mensagens.mjs';

const [lib, gerados, trabalho, ferramentas] = process.argv.slice(2);
if (existsSync(trabalho) && readdirSync(trabalho).length) throw new Error(`pasta de trabalho não vazia: ${trabalho}`);
mkdirSync(trabalho, { recursive: true });
const C = await import(pathToFileURL(lib).href);
const require = createRequire(join(ferramentas, 'package.json'));
const WRANGLER = join(dirname(require.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const versaoWrangler = JSON.parse(readFileSync(require.resolve('wrangler/package.json'), 'utf8')).version;
const limpar = (t) => String(t).replace(/\x1b\[[0-9;]*m/g, '').split(trabalho).join('<trabalho>').split(ferramentas).join('<ferramentas>');
const emitir = (o) => console.log(limpar(JSON.stringify(o)));
// Sem conta, sem token, sem telemetria; os registros do Wrangler ficam na pasta de trabalho.
const AMBIENTE = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', DO_NOT_TRACK: '1', WRANGLER_LOG_PATH: join(trabalho, 'logs-wrangler') };
for (const k of Object.keys(AMBIENTE)) if (/^CLOUDFLARE_/.test(k)) delete AMBIENTE[k];
const tmp = join(trabalho, 'tmp'); mkdirSync(tmp);
// Log bruto: stdout e stderr de cada chamada do Wrangler, inteiros, numerados na ordem.
const brutos = join(trabalho, 'brutos'); mkdirSync(brutos); let chamada = 0;

// Um projeto de ensaio: wrangler.jsonc próprio, pasta "palco" de migrations e pasta de estado.
function projeto(nome, estadoInicial) {
  const dir = join(trabalho, nome); mkdirSync(join(dir, 'palco'), { recursive: true });
  writeFileSync(join(dir, 'wrangler.jsonc'), JSON.stringify({ name: 'gradip-ensaio-p1-local', compatibility_date: '2026-11-13',
    d1_databases: [{ binding: 'DB', database_name: 'gradip-ensaio-p1', database_id: '00000000-0000-4000-8000-0000000000d1', migrations_dir: 'palco' }] }, null, 2) + '\n');
  if (estadoInicial) cpSync(estadoInicial, join(dir, 'estado'), { recursive: true });
  const wr = (args) => {
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [WRANGLER, ...args, '--config', join(dir, 'wrangler.jsonc'), '--persist-to', join(dir, 'estado')], { cwd: dir, env: AMBIENTE, encoding: 'utf8', timeout: 600000 });
    const saida = limpar(r.stdout || ''); const erro = limpar(r.stderr || '');
    const bruto = `${String(++chamada).padStart(3, '0')}-${nome}-${args.slice(0, 3).join('-')}`;
    writeFileSync(join(brutos, `${bruto}.stdout.txt`), saida); writeFileSync(join(brutos, `${bruto}.stderr.txt`), erro);
    // erros: as mensagens do comando, sem os avisos do ambiente; erro_sql: a que explica a falha.
    const { mensagens, avisos_runtime } = separar(erro);
    return { status: r.status, ms: Date.now() - t0, saida, erro, erros: mensagens.slice(0, 12), avisos_runtime, ...(r.status ? erroSql(mensagens) : {}), bruto };
  };
  const tabelaDeStatus = (saida) => [...saida.matchAll(/│ ([0-9]{4}_[a-z0-9_]+\.sql)\s*│ (\S+)\s*│/g)].map((m) => [m[1], m[2] === '✅' ? 'aplicada' : m[2] === '❌' ? 'falhou' : 'pendente']);
  const p = {
    dir, palco: join(dir, 'palco'), estado: join(dir, 'estado'), configuracao: join(dir, 'wrangler.jsonc'),
    aplicar() {
      const r = wr(['d1', 'migrations', 'apply', 'DB', '--local']);
      const status = tabelaDeStatus(r.saida); const finais = new Map(status);
      return { status: r.status, ms: r.ms, nada_a_aplicar: /No migrations to apply/.test(r.saida), resultado: Object.fromEntries(finais), erros: r.erros,
        avisos_runtime: r.avisos_runtime, ...(r.status ? { erro_sql: r.erro_sql, erro_wrangler: r.erro_wrangler, origem_do_erro_sql: r.origem } : {}), bruto: r.bruto,
        comandos: [...r.saida.matchAll(/(\d+) commands? executed successfully/g)].map((m) => Number(m[1])) };
    },
    listar() {
      const r = wr(['d1', 'migrations', 'list', 'DB', '--local']);
      return { status: r.status, pendentes: [...r.saida.matchAll(/│ ([0-9]{4}_[a-z0-9_]+\.sql)\s*│/g)].map((m) => m[1]), nada_a_aplicar: /No migrations to apply/.test(r.saida) };
    },
    executarArquivo(arquivo) {
      const r = wr(['d1', 'execute', 'DB', '--local', '--file', arquivo]);
      return { status: r.status, ms: r.ms, erros: r.erros, avisos_runtime: r.avisos_runtime, ...(r.status ? { erro_sql: r.erro_sql, erro_wrangler: r.erro_wrangler, origem_do_erro_sql: r.origem } : {}), bruto: r.bruto, sucesso: /executed successfully/.test(r.saida) };
    },
    copiar(origem, nome) { cpSync(join(origem, nome), join(dir, 'palco', nome)); },
    retirar(nome) { rmSync(join(dir, 'palco', nome)); },
    retrato() { return retratar(join(dir, 'estado'), tmp); },
  };
  return p;
}
const resumo = (r) => ({ esquema_sha256: r.esquema_sha256, objetos: r.objetos, tabelas: Object.keys(r.tabelas).length,
  linhas: Object.values(r.tabelas).reduce((n, t) => n + t.linhas, 0), d1_migrations: r.d1_migrations.length, registro: r.registro.length,
  integrity_check: r.integrity_check, foreign_key_check: r.foreign_key_check, versao_sqlite_no_cabecalho: r.versao_sqlite_no_cabecalho });
const semD1 = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !/(^|:)(d1_migrations|sqlite_sequence)$/.test(k)));

const versaoDe = (pacote) => { try { return JSON.parse(readFileSync(require.resolve(`${pacote}/package.json`), 'utf8')).version; } catch { return null; } };
emitir({ passo: 'ambiente', node: process.version, wrangler: versaoWrangler, miniflare: versaoDe('miniflare'), workerd: versaoDe('workerd'), plataforma: process.platform });

// ---- Passo 1. CL-2 como está: os 18 arquivos da proposta, sem mudança (A) ----
const ferramenta = retratoDe(C.novoBanco(C.arquivosSql(C.PROPOSTA)));
const A = projeto('rota-A');
for (const n of readdirSync(join(gerados, 'A'))) A.copiar(join(gerados, 'A'), n);
const listaA = A.listar(); const apA = A.aplicar(); const rA = A.retrato();
const esquemaIgual = (r) => JSON.stringify(semD1(r.esquema)) === JSON.stringify(semD1(ferramenta.esquema));
const dadosIguais = (r, fora = []) => JSON.stringify(Object.fromEntries(Object.entries(semD1(r.tabelas)).filter(([t]) => !fora.includes(t)))) === JSON.stringify(Object.fromEntries(Object.entries(semD1(ferramenta.tabelas)).filter(([t]) => !fora.includes(t))));
emitir({ passo: '1-rota-A-como-esta', pendentes_antes: listaA.pendentes.length, aplicar: apA, retrato: resumo(rA),
  d1_migrations_em_ordem: rA.d1_migrations.map((x) => x.name).join() === readdirSync(join(gerados, 'A')).sort().join() && rA.d1_migrations.every((x, i) => x.id === i + 1),
  ferramenta: { esquema_sha256: ferramenta.esquema_sha256, objetos: ferramenta.objetos },
  esquema_igual_ao_da_ferramenta: esquemaIgual(rA), linhas_iguais_as_da_ferramenta: dadosIguais(rA), binding: await verificarPeloBinding(ferramentas, A.configuracao, A.estado),
  conferencia: conferirRegistro(rA, A.palco) });

// ---- Passo 2. CL-2 reposicionado, com o registro e o checksum de cada migration (B) ----
const B = projeto('rota-B');
for (const n of readdirSync(join(gerados, 'B'))) B.copiar(join(gerados, 'B'), n);
const apB = B.aplicar(); const rB = B.retrato();
emitir({ passo: '2-rota-B-reposicionada', aplicar: apB, retrato: resumo(rB), esquema_igual_ao_da_ferramenta: esquemaIgual(rB), esquema_igual_ao_de_A: rB.esquema_sha256 === rA.esquema_sha256,
  linhas_iguais_as_da_ferramenta_fora_o_registro: dadosIguais(rB, ['sis_migracoes_registro']), registro_aplicada_em: [rB.registro[0]?.aplicada_em, rB.registro.at(-1)?.aplicada_em],
  binding: await verificarPeloBinding(ferramentas, B.configuracao, B.estado), conferencia: conferirRegistro(rB, B.palco) });

// ---- Passo 3. Reconstrução de tabela referenciada como migration (G-D1-02, H-P1-05) ----
const R = projeto('reconstrucao', B.estado);
for (const n of readdirSync(join(gerados, 'B'))) R.copiar(join(gerados, 'B'), n);
const carga = R.executarArquivo(join(gerados, 'dados_ensaio.sql'));
const r0 = R.retrato();
R.copiar(join(gerados, 'variantes', '0041-expansao'), '0041_pes_nome_social.sql');
const ap41 = R.aplicar(); const r1 = R.retrato();
const filhos = (estado) => consultar(estado, tmp, "SELECT (SELECT count(*) FROM gh_linhas) AS gh_linhas, (SELECT count(*) FROM gh_escopos_edicao) AS gh_escopos_edicao, (SELECT group_concat(grupo_codigo) FROM gh_linhas) AS grupos_das_linhas")[0];
const grupos = (estado) => JSON.stringify(consultar(estado, tmp, 'SELECT codigo, nome_aba, prefixo_codigo, padrao, ordem, ativo FROM gh_grupos ORDER BY codigo'));
emitir({ passo: '3a-carga-e-0041', carga, retrato_com_dados: resumo(r0), aplicar_0041: ap41, mudou: comparar(r0, r1), conferencia: conferirRegistro(r1, R.palco) });
const tentativas = [];
for (const v of ['0042-com-begin', '0042-sem-defer', '0042-receita-comum']) {
  R.copiar(join(gerados, 'variantes', v), '0042_gh_grupos_sem_departamento.sql');
  const ap = R.aplicar(); const lista = R.listar(); const r = R.retrato(); const dif = comparar(r1, r);
  tentativas.push({ variante: v, aplicar: ap, banco_igual_ao_anterior: dif.igual, mudou: dif, pendentes_depois: lista.pendentes, foreign_key_check: r.foreign_key_check });
  R.retirar('0042_gh_grupos_sem_departamento.sql');
}
emitir({ passo: '3b-0042-controles', tentativas });
const antesFilhos = filhos(R.estado); const antesGrupos = grupos(R.estado);
R.copiar(join(gerados, 'variantes', '0042-secao6'), '0042_gh_grupos_sem_departamento.sql');
const ap42 = R.aplicar(); const r5 = R.retrato();
const colunas = consultar(R.estado, tmp, 'SELECT name FROM pragma_table_info(\'gh_grupos\') ORDER BY cid').map((x) => x.name);
emitir({ passo: '3c-0042-secao-6', aplicar: ap42, mudou: comparar(r1, r5), foreign_key_check: r5.foreign_key_check, integrity_check: r5.integrity_check,
  filhos_antes: antesFilhos, filhos_depois: filhos(R.estado), linhas_de_gh_grupos_iguais_nas_colunas_que_ficam: antesGrupos === grupos(R.estado),
  colunas_de_gh_grupos: colunas, sem_departamento_id: !colunas.includes('departamento_id'),
  binding: await verificarPeloBinding(ferramentas, R.configuracao, R.estado), conferencia: conferirRegistro(r5, R.palco) });

// ---- Passo 4. Migration descartável que falha na última instrução (G-D1-02) ----
R.copiar(join(gerados, 'variantes', '0043-falha-tardia'), '0043_ensaio_falha_tardia.sql');
const ap43 = R.aplicar(); const lista43 = R.listar(); const r6 = R.retrato();
emitir({ passo: '4-0043-falha-na-ultima-instrucao', aplicar: ap43, mudou: comparar(r5, r6), pendentes_depois: lista43.pendentes,
  sem_tabela_nova: !('table:ens_falha_tardia' in r6.esquema), sem_coluna_nova: !consultar(R.estado, tmp, "SELECT name FROM pragma_table_info('pes_pessoas')").some((x) => x.name === 'ensaio_falha') });
R.retirar('0043_ensaio_falha_tardia.sql');

// ---- Passo 5. Registro das migrations (H-P1-06) ----
const reaplicar = R.aplicar(); const r7 = R.retrato();
R.copiar(join(gerados, 'variantes', '0050-ordem'), '0050_ensaio_ordem_b.sql');
const ap50 = R.aplicar();
R.copiar(join(gerados, 'variantes', '0045-ordem'), '0045_ensaio_ordem_a.sql');
const lista45 = R.listar(); const ap45 = R.aplicar(); const r9 = R.retrato();
const manual = R.executarArquivo(join(R.palco, '0050_ensaio_ordem_b.sql')); const r10 = R.retrato();
const original = readFileSync(join(R.palco, '0045_ensaio_ordem_a.sql'), 'utf8');
const alterado = original.replace('CREATE TABLE IF NOT EXISTS ens_ordem_a (id INTEGER NOT NULL PRIMARY KEY);', 'CREATE TABLE IF NOT EXISTS ens_ordem_a (id INTEGER NOT NULL PRIMARY KEY, texto TEXT NULL);');
if (alterado === original) throw new Error('0045: trecho a alterar não encontrado');
writeFileSync(join(R.palco, '0045_ensaio_ordem_a.sql'), alterado);
const listaAlterado = R.listar(); const apAlterado = R.aplicar(); const r11 = R.retrato();
const conferenciaAlterado = conferirRegistro(r11, R.palco);
writeFileSync(join(R.palco, '0045_ensaio_ordem_a.sql'), original);
emitir({ passo: '5-registro-das-migrations',
  reaplicacao: { aplicar: reaplicar, banco_igual: comparar(r6, r7).igual },
  ordem: { aplicar_0050: ap50, pendentes_ao_entrar_0045: lista45.pendentes, aplicar_0045: ap45, d1_migrations_fim: r9.d1_migrations.slice(-4).map((x) => `${x.id} ${x.name}`), conferencia: conferirRegistro(r9, R.palco) },
  execucao_manual_de_migration_aplicada: { arquivo: '0050_ensaio_ordem_b.sql', resultado: manual, banco_igual: comparar(r9, r10).igual },
  arquivo_alterado_depois_de_aplicado: { arquivo: '0045_ensaio_ordem_a.sql', mudanca: 'coluna texto acrescentada ao CREATE TABLE', wrangler_list: listaAlterado, wrangler_apply: apAlterado,
    banco_igual: comparar(r9, r11).igual, coluna_texto_no_banco: (r11.esquema['table:ens_ordem_a'] || '').includes('texto'), conferencia: conferenciaAlterado },
  arquivo_restaurado: { conferencia: conferirRegistro(r11, R.palco) },
  final: { retrato: resumo(r11), binding: await verificarPeloBinding(ferramentas, R.configuracao, R.estado) } });
rmSync(tmp, { recursive: true, force: true });
