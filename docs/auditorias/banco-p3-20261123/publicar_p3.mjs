// Publicacao exclusiva do Worker do banco em homologacao, pelo responsavel (D-040).
// Entradas privadas: prova P2, preparo 5c8376c e segredos-worker.json fora do Git.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { conferir } from './conferir_preflight.mjs';

export const SHA = '5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const WORKER = 'gradip-banco-homologacao';
export const URL = 'https://gradip-banco-homologacao.gradip-usp.workers.dev';
export const ALUNO = 'https://gradip-plataforma-beta.gradip-usp.workers.dev';
export const EQUIPE = 'https://gradip-servidores-beta.gradip-usp.workers.dev';
export const CHAVES = ['GOOGLE_CLIENTES', 'DOMINIOS_PERMITIDOS', 'ORIGENS', 'ADAPTADOR_AUDIENCIAS', 'IMPRESSAO_CHAVE'];
const FONTES = {
  "docs/banco/ddl/proposta/01_sis.sql": "348736f7f92a846f8ce4e5e2d01b62d0be0904e2",
  "docs/banco/ddl/proposta/02_ins.sql": "1a9950db6b1e5f526ff0db1be45853c9bdf193c5",
  "docs/banco/ddl/proposta/03_pes.sql": "792a2ab0ae63a606903126c75c75da8eb6253a2c",
  "docs/banco/ddl/proposta/04_ace.sql": "a9dae195f5546925507307d91e354fe1c9459c92",
  "docs/banco/ddl/proposta/05_int.sql": "6be83f99e18aeb8815ec13493d01e913494c43cc",
  "docs/banco/ddl/proposta/06_aud.sql": "30a2ba2d0136b2b4953993f1eec41b4eac6e50e2",
  "docs/banco/ddl/proposta/07_doc.sql": "12ac73911b7adb04911d6b9c90553ebae83f3b7d",
  "docs/banco/ddl/proposta/08_sol.sql": "8122bbbbd46a76d30305d7d34200a53bd5050d83",
  "docs/banco/ddl/proposta/41_ace.sql": "8f4df351bfe2107cd19a759e3279b544ecb3e682",
  "docs/banco/ddl/proposta/42_int.sql": "087bc6d4f3616662a072bab9a6f5ab011ff06491",
  "docs/banco/ddl/proposta/43_aud.sql": "c9bc9c2c0380396c81c1fa8bcf5932ac74a50cbd",
  "docs/banco/ddl/proposta/44_doc.sql": "b7dd6bfde4218cc4d8544a44d495a75970a44097",
  "docs/banco/ddl/proposta/45_doc.sql": "906a34bfd19588ff1a85b5047018f1d320bdb6fb",
  "docs/banco/ddl/proposta/46_ace.sql": "79e818bfa74acf3a8ef48c046ff5f0412cd32450",
  "migrations/0001_sis_registro.sql": "284086052f8c0f646b8f6154ff686447991b421a",
  "migrations/0002_ins_estrutura_institucional.sql": "3cb545746120a38223876172c4f3635b8b357ede",
  "migrations/0003_pes_cadastro_unico.sql": "52c4079d1777ff6dcfc809e0915900f27b9182d5",
  "migrations/0004_ace_identidade_e_permissoes.sql": "475f275adbdaa57b322714368ce52a9335fa5645",
  "migrations/0005_int_fila_de_tarefas.sql": "373faecc95eb115f25d0fc1b6d94b84a8b8af6fd",
  "migrations/0006_aud_auditoria.sql": "d5833ad0c4228d273f9c92747326013cd3f1af65",
  "migrations/0007_doc_documentos.sql": "e7bc434125c5945a207c182449902799d5fe6d1a",
  "migrations/0008_sol_nucleo_solicitacoes.sql": "aadc6a0802e3eae01746c597b1a084580cf02060",
  "migrations/0041_ace_sessoes_e_entradas.sql": "7a0bd9c2a21bc1fc4bf938e93f1d6e07ce8f1fe1",
  "migrations/0042_int_reserva_por_tentativa.sql": "9565e522841054f37076251a9ed68cd50faf1418",
  "migrations/0043_aud_expurgo_da_navegacao.sql": "3337dbaabec97824c700c66aa1453153a9a657ef",
  "migrations/0044_doc_bilhetes_de_envio.sql": "c3f83c26954f5f2b408f82e9fb0d9abbfe8bcdd3",
  "migrations/0045_doc_transferencia_do_bilhete.sql": "4dfa74940d8a42987ccb55ebfe665314799e9c02",
  "migrations/0046_ace_admissoes_gmail.sql": "ecb0715338608995bf3866530942cee4c7ef9974",
  "docs/banco/homologacao/p3_preflight.mjs": "7d1c6c9ce2ca6aeb566c9fd960ddb2f54c26f22c",
  "docs/banco/ferramentas/migracoes.mjs": "e21db7f3d2740ee4a3b1dcef1d28b0d226c488c0",
  "docs/banco/ensaios/p1-local/sql.mjs": "0b504d35609b15c4c62f242d8f781b87b428170a",
  "worker/banco/api.mjs": "779790dead358a160c354717bd4f1f2dd79ac378",
  "worker/banco/campos.mjs": "be99b9b89c703ea633a428143a89831b44e41752",
  "worker/banco/catalogo.mjs": "7678087743a40efbe1d7ce461fdbe4b851b7271a",
  "worker/banco/d1.mjs": "6972974cecb838b158e83f5c24aebe0ea39ca42e",
  "worker/banco/google.mjs": "c7f26be209be2ae1e1c05f9702e1fbd78c6f29ae",
  "worker/banco/identidade.mjs": "62740efc14306749e1a55c7223c176fc787100e3",
  "worker/banco/impressao.mjs": "0bf24097ca45b1f253171457a6996c3c6e6889c4",
  "worker/banco/index.mjs": "fe912a52b30cdd20dc0dfe68564f1179d9ebfa67",
  "worker/banco/modulos/ace.mjs": "aaf3f0db0be0112e9cd8260632be0025f09bce66",
  "worker/banco/modulos/aud.mjs": "858c6e3951f76125800450819188bfa97266327c",
  "worker/banco/modulos/doc.mjs": "5a9ef20ce011ee5a4d89848e1155980281d3457f",
  "worker/banco/modulos/ins.mjs": "0935efcc2d2c3d602b9ec73974eebc97f1a4e91d",
  "worker/banco/modulos/int.mjs": "0b11d519b6f4f8b167b54c4e3b631ae5803e7a0f",
  "worker/banco/modulos/pes.mjs": "2f9baad710339a2a574b7ab3625e40007bf081a4",
  "worker/banco/modulos/sis.mjs": "d7f040202f8184f75827ee9dadb6a1e331ba0683",
  "worker/banco/modulos/sol.mjs": "369e59a71c196bbcd3863308a7623273ff7f8504",
  "worker/banco/rotinas.mjs": "e50ad94afed4c00113d2f0874b32bd343b91fe79",
  "worker/banco/servico.mjs": "ac9da6d7ae7a7c6e5c6452053c0b977f295dffc3",
  "worker/banco/sessao.mjs": "8e5c60d68a2169a03e0fefcda6cd6c5c3ee42687",
  "worker/banco/unidade.mjs": "826681f06c6d01559f84f99795b6a8dc6003d3e1",
  "worker/banco/uuid.mjs": "96232ad315067d6ea48e7b7e7b501095677c60da",
  "wrangler.banco.jsonc": "62b2f883af32103af505c1456af60c43b2d1e9ed"
};
const ler = p => readFileSync(p, 'utf8');
const json = (s, motivo) => { try { return JSON.parse(s); } catch { throw new Error(motivo); } };
const salvar = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', { mode: 0o600 });
const hash = t => createHash('sha256').update(t).digest('hex');
const ID = /^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/;
const origem = `${EQUIPE}=EQUIPE,${ALUNO}=ALUNO`;

export function validarSegredos(s) {
  if (!s || Object.keys(s).sort().join() !== [...CHAVES].sort().join() || CHAVES.some(k => typeof s[k] !== 'string')) throw new Error('SEGREDOS_FORA_DO_FORMATO');
  if (!ID.test(s.GOOGLE_CLIENTES) || !ID.test(s.ADAPTADOR_AUDIENCIAS)) throw new Error('ID_OAUTH_INVALIDO');
  if (s.GOOGLE_CLIENTES.toLowerCase() === s.ADAPTADOR_AUDIENCIAS.toLowerCase()) throw new Error('PUBLICOS_DO_LOGIN_E_ADAPTADOR_IGUAIS');
  const ds = s.DOMINIOS_PERMITIDOS.split(',').map(d => d.trim().toLowerCase());
  if (!ds.length || ds.some(d => !/^(?=.{4,253}$)(?:(?!-)[a-z0-9-]{1,63}(?<!-)\.)+[a-z]{2,63}$/.test(d) || d === 'gmail.com' || d === 'googlemail.com')) throw new Error('DOMINIOS_WORKSPACE_INVALIDOS');
  if (s.ORIGENS !== origem || !/^[A-Za-z0-9_-]{43}$/.test(s.IMPRESSAO_CHAVE)) throw new Error('ORIGENS_OU_CHAVE_INVALIDAS');
  return s;
}

export function prepararSegredos(preparo, entrada) {
  const arquivo = join(preparo, 'segredos-worker.json');
  if (existsSync(arquivo)) return validarSegredos(json(ler(arquivo), 'SEGREDOS_JSON_INVALIDO'));
  if (existsSync(join(preparo, 'publicacao-worker-ok.json')) || existsSync(join(preparo, 'tentativa-publicacao-worker.json'))) throw new Error('RECUPERAR_ARQUIVO_DE_SEGREDOS_EXISTENTE_NAO_GERAR_OUTRA_CHAVE');
  const s = validarSegredos({ GOOGLE_CLIENTES: String(entrada?.google ?? '').trim(), DOMINIOS_PERMITIDOS: String(entrada?.dominios ?? '').trim().toLowerCase(), ORIGENS: origem,
    ADAPTADOR_AUDIENCIAS: String(entrada?.adaptador ?? '').trim(), IMPRESSAO_CHAVE: randomBytes(32).toString('base64url') });
  writeFileSync(arquivo, JSON.stringify(s, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  return s;
}

function conferirFontes(codigo) {
  for (const [nome, esperado] of Object.entries(FONTES)) {
    const bytes = Buffer.from(ler(join(codigo, nome)).replace(/\r\n/g, '\n'), 'utf8');
    const h = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (h !== esperado) throw new Error('FONTE_DIVERGE_DO_CODIGO_AUDITADO:' + nome);
  }
}

export async function publicar({ preparo, provaP2, ferramentas, entrada, chamar = spawnSync, buscar = fetch, informar = () => {} }) {
  preparo = realpathSync(resolve(preparo)); provaP2 = resolve(provaP2);
  const codigo = join(preparo, 'codigo');
  // Recusa escrita de segredos dentro de qualquer checkout Git.
  for (let p = preparo; ; p = resolve(p, '..')) { if (existsSync(join(p, '.git'))) throw new Error('PREPARO_PRIVADO_DENTRO_DE_GIT'); if (p === resolve(p, '..')) break; }
  conferirFontes(codigo);
  const prep = json(ler(join(preparo, 'preparo.json')), 'PREPARO_INVALIDO');
  if (prep.revisao !== SHA || prep.worker_url !== URL || prep.preparo_p3 !== 'OK') throw new Error('PREPARO_OU_ENDERECO_DIVERGENTE');
  const s = prepararSegredos(preparo, entrada);
  const arquivoSegredos = join(preparo, 'segredos-worker.json');
  const segredoTexto = ler(arquivoSegredos);
  const saidas = mkdtempSync(join(preparo, 'publicacao-'));
  const prova = json(ler(join(provaP2, 'prova.json')), 'PROVA_INVALIDA');
  const base = json(ler(join(codigo, 'wrangler.banco.jsonc')).split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), 'BASE_CONFIG_INVALIDA');
  // git archive pode exportar CRLF no Windows. O catalogo usa copias LF
  // das migrations ja fixadas por hash; o codigo original nao e alterado.
  const pastaM = join(saidas, 'migrations-conferidas'); mkdirSync(pastaM);
  for (const nome of Object.keys(FONTES).filter(n => n.startsWith('migrations/'))) writeFileSync(join(pastaM, nome.slice(11)), ler(join(codigo, nome)).replace(/\r\n/g, '\n'));
  const cfg = { ...base, main: join(codigo, 'worker/banco/index.mjs'), account_id: prova.conta_esperada,
    env: { homologacao: { ...base.env.homologacao, account_id: prova.conta_esperada, workers_dev: true,
      secrets: { required: CHAVES }, d1_databases: [{ binding: 'BANCO', database_name: 'gradip-homologacao', database_id: prova.id, migrations_dir: pastaM }] } } };
  const config = join(saidas, 'wrangler.publicacao.json'); salvar(config, cfg);
  const candidatos = ferramentas ? [ferramentas] : [join(provaP2, 'ferramentas'), join(provaP2, '..', 'P1-e330bd6/ensaio/ferramentas'), join(preparo, '..', 'ferramentas')];
  const f = candidatos.find(p => existsSync(join(p, 'node_modules/wrangler/package.json')) && json(ler(join(p, 'node_modules/wrangler/package.json')), 'WRANGLER_INVALIDO').version === '4.162.0');
  if (!f) throw new Error('WRANGLER_4.162.0_NAO_LOCALIZADO');
  const wrangler = join(f, 'node_modules/wrangler/bin/wrangler.js');
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: prova.conta_esperada, CLOUDFLARE_AUTH_PROFILE: 'gradip-institucional', CI: '1', DO_NOT_TRACK: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', WRANGLER_LOG_PATH: join(saidas, 'wrangler.log') };
  for (const k of [...CHAVES, 'CF_API_TOKEN', 'CF_API_KEY', 'CF_EMAIL', 'CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_KEY', 'CLOUDFLARE_EMAIL', 'GRADIP_P3_GOOGLE', 'GRADIP_P3_ADAPTADOR', 'GRADIP_P3_DOMINIOS']) delete env[k];
  let n = 0;
  const wr = (args, etapa, permitirAusente = false) => {
    const r = chamar(process.execPath, [wrangler, ...args], { cwd: saidas, env, encoding: 'utf8', timeout: 300000, maxBuffer: 16 * 1024 * 1024 });
    const id = String(++n).padStart(2, '0') + '-' + etapa;
    writeFileSync(join(saidas, id + '.stdout.txt'), r.stdout ?? '', { mode: 0o600 }); writeFileSync(join(saidas, id + '.stderr.txt'), r.stderr ?? '', { mode: 0o600 });
    if (r.status !== 0) {
      const msg = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
      const ausente = /\[code:\s*10007\]/.test(msg) || (msg.includes(`Worker "${WORKER}" (env: homologacao) not found.`) && msg.includes('first to create it'));
      if (permitirAusente && ausente) return null;
      throw new Error('WRANGLER_FALHOU:' + etapa + '; logs privados em ' + saidas);
    }
    return r.stdout;
  };
  const alvo = ['--env', 'homologacao', '--config', config];
  const mod = await import(pathToFileURL(join(codigo, 'docs/banco/ferramentas/migracoes.mjs')).href);
  const guard = async () => {
    const g = await conferir({ preparo, provaP2, ferramentas: f, chamar });
    if (g.codigo !== 0 || g.saida.tem_0042 !== 1) throw new Error('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO');
    const r = mod.lerEnvelope(wr(['d1', 'execute', 'BANCO', ...alvo, '--remote', '--json', '--command', mod.CONSULTA_RETRATO], 'catalogo'));
    const fk = mod.lerEnvelope(wr(['d1', 'execute', 'BANCO', ...alvo, '--remote', '--json', '--command', mod.CONSULTA_FK], 'fk'));
    if (!r.ok || !fk.ok || r.linhas.length !== 1 || typeof r.linhas[0].retrato !== 'string') throw new Error('CATALOGO_OU_FK_LEITURA_INVALIDA');
    const checks = mod.conferirRetrato(json(r.linhas[0].retrato, 'RETRATO_INVALIDO'), fk.linhas, pastaM);
    if (checks.length !== 5 || checks.some(c => !c.ok)) throw new Error('CATALOGO_NAO_CONFIRMA_AS_14_MIGRATIONS');
    if (ler(arquivoSegredos) !== segredoTexto) throw new Error('SEGREDOS_MUDARAM_DURANTE_A_CONFERENCIA');
    conferirFontes(codigo);
  };
  informar('Conferindo a conta institucional, o D1 e as 14 migrations...');
  await guard();
  const listaSegredos = (etapa, ausente) => {
    const t = wr(['secret', 'list', ...alvo, '--format', 'json'], etapa, ausente);
    if (t === null) return null;
    const l = json(t, 'LISTA_DE_SEGREDOS_INVALIDA');
    if (!Array.isArray(l) || l.some(x => typeof x?.name !== 'string' || x.type !== 'secret_text')) throw new Error('LISTA_DE_SEGREDOS_INVALIDA');
    return l.map(x => x.name);
  };
  const antes = listaSegredos('segredos-antes', true);
  const tentativa = join(preparo, 'tentativa-publicacao-worker.json');
  const vinculo = { revisao: SHA, worker: WORKER, conta_sha256: hash(prova.conta_esperada), chave_sha256: hash(s.IMPRESSAO_CHAVE) };
  if (antes?.includes('IMPRESSAO_CHAVE')) {
    const anterior = existsSync(tentativa) ? json(ler(tentativa), 'VINCULO_LOCAL_INVALIDO') : null;
    if (JSON.stringify(anterior) !== JSON.stringify(vinculo)) throw new Error('WORKER_JA_TEM_CHAVE_RECUPERE_O_PACOTE_PRIVADO_ORIGINAL');
  }
  informar('Conferindo o empacotamento com os cinco segredos locais...');
  wr(['deploy', ...alvo, '--secrets-file', arquivoSegredos, '--dry-run', '--outdir', join(saidas, 'bundle')], 'dry-run');
  // A conta, o banco, os fontes e o arquivo privado sao reconfirmados antes do upload.
  await guard();
  const listaFinal = listaSegredos('segredos-antes-final', true);
  if (!!antes?.includes('IMPRESSAO_CHAVE') !== !!listaFinal?.includes('IMPRESSAO_CHAVE')) throw new Error('ESTADO_DA_CHAVE_REMOTA_MUDOU_DURANTE_O_PREPARO');
  salvar(tentativa, vinculo);
  informar('Publicando gradip-banco-homologacao com os cinco segredos...');
  wr(['deploy', ...alvo, '--secrets-file', arquivoSegredos], 'deploy');
  const resumo = { publicacao_p3: 'PUBLICADA_VERIFICACAO_PENDENTE', revisao: SHA, worker: WORKER, worker_url: URL, wrangler: '4.162.0', migrations: 14, catalogo: '5/5', violacoes_fk: 0, worker_publicado: true, dados_carregados: false, admissao_inicial: 'PENDENTE', pasta_saidas: saidas };
  salvar(join(preparo, 'publicacao-worker-ok.json'), resumo); salvar(join(saidas, 'resumo.json'), resumo);
  const depois = listaSegredos('segredos-depois', false);
  if (CHAVES.some(k => !depois.includes(k))) throw new Error('PUBLICOU_MAS_LISTA_DE_SEGREDOS_INCOMPLETA');
  const testes = [];
  for (const portal of [ALUNO, EQUIPE]) {
    const op = await buscar(URL + '/api/sessao', { method: 'OPTIONS', headers: { origin: portal }, signal: AbortSignal.timeout(20000) });
    testes.push({ teste: portal === ALUNO ? 'cors-aluno' : 'cors-equipe', ok: op.status === 204 && op.headers.get('access-control-allow-origin') === portal && op.headers.get('access-control-allow-credentials') === 'true' });
  }
  const rec = await buscar(URL + '/api/sessao', { method: 'POST', headers: { origin: ALUNO, 'content-type': 'application/json', 'x-gradip-requisicao': '1' }, body: '{"credencial":"ficticio"}', signal: AbortSignal.timeout(20000) });
  const corpo = await rec.json(); testes.push({ teste: 'token-ficticio-recusado', ok: rec.status === 401 && corpo.erro === 'TOKEN_MALFORMADO' });
  salvar(join(saidas, 'provas-http.json'), testes);
  if (testes.some(t => !t.ok)) throw new Error('WORKER_PUBLICADO_CONFERENCIA_HTTP_PENDENTE');
  Object.assign(resumo, { publicacao_p3: 'OK', segredos: '5/5', provas_http: '3/3', gatilhos_agendados: ['*/5 * * * *', '15 9 * * *'], login_real: 'PENDENTE' });
  salvar(join(preparo, 'publicacao-worker-ok.json'), resumo); salvar(join(saidas, 'resumo.json'), resumo);
  return resumo;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [preparo, provaP2, ferramentas] = process.argv.slice(2);
    if (!preparo || !provaP2) throw new Error('USO: node publicar_p3.mjs <preparo> <prova P2> [ferramentas]');
    console.log(JSON.stringify(await publicar({ preparo, provaP2, ferramentas, entrada: { google: process.env.GRADIP_P3_GOOGLE, adaptador: process.env.GRADIP_P3_ADAPTADOR, dominios: process.env.GRADIP_P3_DOMINIOS }, informar: m => console.log(m) })));
  } catch (e) { console.log(JSON.stringify({ publicacao_p3: 'INTERROMPIDA', motivo: e.message, orientacao: 'Preserve o pacote privado. Se o upload terminou, o Worker pode estar publicado; nao gere outra chave.' })); process.exitCode = 2; }
}
