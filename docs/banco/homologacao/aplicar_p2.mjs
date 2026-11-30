import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  aplicarEmMemoria, checksum, conferirPasta, conferirRetrato, lerEnvelope,
  CONSULTA_FK, CONSULTA_RETRATO, PASTA_MIGRATIONS,
} from '../ferramentas/migracoes.mjs';

const BANCO = 'gradip-homologacao';
const REVISAO = 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba';
const VERSAO = '4.162.0';
const PERFIL = 'gradip-institucional';
const ARQUIVO_CARGA = 'docs/banco/homologacao/dados_ficticios.sql';
const CARGA = fileURLToPath(new URL('dados_ficticios.sql', import.meta.url));

// Compara os registros de teste e seu evento de manutenção sem ler dados pessoais.
const CONTAGEM_CARGA = "SELECT " + [
  'ins_periodos_letivos', 'ins_tipos_unidade', 'ins_unidades', 'ins_cursos',
  'ins_habilitacoes', 'pes_pessoas', 'pes_emails', 'pes_vinculos', 'aud_eventos', 'aud_alteracoes',
].map(tabela => "(SELECT count(*) FROM " + tabela + ") AS " + tabela).join(', ') +
  ", (SELECT count(*) FROM pes_pessoas WHERE numero_usp IN ('990000001', '990000002')) AS pessoas_ficticias" +
  ", (SELECT count(*) FROM aud_eventos WHERE operacao_codigo = 'AUD.MANUTENCAO.REGISTRAR'" +
  " AND resultado = 'SUCESSO' AND canal = 'MANUTENCAO'" +
  " AND json_extract(detalhe_json, '$.arquivo') = '" + ARQUIVO_CARGA + "'" +
  " AND json_extract(detalhe_json, '$.versao') = 1) AS evento_carga";

const lerJson = (texto, etapa) => {
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error(etapa + ' devolveu JSON inválido.');
  }
};

function obterWrangler(trabalho) {
  const ferramentas = [
    join(trabalho, '..', 'P1-e330bd6', 'ensaio', 'ferramentas'),
    join(trabalho, 'ferramentas'),
  ];
  for (const pasta of ferramentas) {
    const pacote = join(pasta, 'node_modules', 'wrangler');
    const manifesto = join(pacote, 'package.json');
    const bin = join(pacote, 'bin', 'wrangler.js');
    if (existsSync(manifesto) && existsSync(bin) &&
        lerJson(readFileSync(manifesto, 'utf8'), 'Manifesto do Wrangler').version === VERSAO) {
      return bin;
    }
  }
  throw new Error('O Wrangler ' + VERSAO + ' do ensaio P1/P2 não foi localizado.');
}

function lerProva(trabalho) {
  const arquivo = join(trabalho, 'prova.json');
  if (!existsSync(arquivo)) throw new Error('Use o computador em que o D1 de homologação foi confirmado.');
  const prova = lerJson(readFileSync(arquivo, 'utf8'), 'Prova do D1');
  if (prova?.nome !== BANCO || prova.revisao !== REVISAO ||
      typeof prova.conta_esperada !== 'string' || !/^[0-9a-f]{32}$/i.test(prova.conta_esperada) ||
      typeof prova.id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(prova.id)) {
    throw new Error('A prova local precisa identificar o D1 de homologação da revisão aprovada.');
  }
  return prova;
}

function salvarJson(pasta, arquivo, dado) {
  writeFileSync(join(pasta, arquivo), JSON.stringify(dado, null, 2) + '\n', { mode: 0o600 });
}

function conferirHistorico(consultar, esperado) {
  const objetos = consultar("SELECT type, name FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'");
  const d1 = objetos.find(o => o.name === 'd1_migrations' && o.type === 'table');
  const registro = objetos.find(o => o.name === 'sis_migracoes_registro' && o.type === 'table');

  // Um D1 vazio pode já ter a tabela de controle se a primeira migration falhou.
  if (!registro) {
    const historico = d1 ? consultar('SELECT name FROM d1_migrations ORDER BY id') : [];
    if (historico.length === 0 && objetos.length === Number(Boolean(d1))) return 0;
    throw new Error('O catálogo inicial do D1 diverge de um banco vazio do P2.');
  }

  const aplicadas = d1 ? consultar('SELECT name FROM d1_migrations ORDER BY id') : [];
  const checksums = consultar('SELECT nome, checksum_sha256 FROM sis_migracoes_registro ORDER BY nome');
  if (!aplicadas.length || aplicadas.length !== checksums.length || aplicadas.length > esperado.length ||
      !aplicadas.every(({ name }, i) => name === esperado[i].nome &&
        checksums[i].nome === name && checksums[i].checksum_sha256 === esperado[i].checksum)) {
    throw new Error('O histórico do D1 diverge das migrations auditadas do P2.');
  }
  return aplicadas.length;
}

function executar(trabalho) {
  const prova = lerProva(trabalho);
  const wrangler = obterWrangler(trabalho);
  const pasta = conferirPasta();
  if (pasta.length !== 47 || pasta.some(item => !item.ok)) {
    const falhas = pasta.filter(item => !item.ok).map(item => item.id);
    const detalhe = falhas.length ? falhas.join(' | ') : `${pasta.length} de 47 verificações`;
    throw new Error(`A conferência da pasta de migrations do P2 falhou (${detalhe}).`);
  }
  const esperado = readdirSync(PASTA_MIGRATIONS).sort().map(nome => ({
    nome, checksum: checksum(readFileSync(join(PASTA_MIGRATIONS, nome), 'utf8')),
  }));

  const modelo = aplicarEmMemoria(PASTA_MIGRATIONS);
  let base, comCarga;
  try {
    const contagem = modelo.prepare(CONTAGEM_CARGA);
    base = contagem.get();
    modelo.exec(readFileSync(CARGA, 'utf8'));
    comCarga = contagem.get();
  } finally {
    modelo.close();
  }

  const evidencias = join(trabalho, 'execucoes');
  mkdirSync(evidencias, { recursive: true, mode: 0o700 });
  const saidas = mkdtempSync(join(evidencias, 'p2-'));
  const isolada = mkdtempSync(join(tmpdir(), 'gradip-p2-'));
  const config = join(isolada, 'wrangler.json');
  const env = {
    ...process.env,
    CLOUDFLARE_ACCOUNT_ID: prova.conta_esperada,
    CLOUDFLARE_AUTH_PROFILE: PERFIL,
    CI: '1',
    DO_NOT_TRACK: '1',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_SEND_ERROR_REPORTS: 'false',
  };
  for (const chave of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY',
    'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL']) delete env[chave];

  function wr(args, etapa) {
    const resultado = spawnSync(process.execPath, [wrangler, ...args], {
      cwd: isolada, env, encoding: 'utf8', timeout: 300000, maxBuffer: 8 * 1024 * 1024,
    });
    if (resultado.status !== 0) {
      writeFileSync(join(saidas, etapa + '.log'), (resultado.stdout ?? '') + '\n' + (resultado.stderr ?? ''), { mode: 0o600 });
      throw new Error('Falha em ' + etapa + ' no Wrangler (' +
        (resultado.status ?? resultado.error?.code ?? 'status indisponível') +
        '). Consulte o log local em P2-homologacao\\execucoes.');
    }
    return resultado.stdout;
  }

  const alvo = ['BANCO', '--env', 'homologacao', '--config', config, '--remote'];
  function consultar(sql) {
    const saida = wr(['d1', 'execute', ...alvo, '--json', '--command', sql], 'consulta');
    const envelope = lerEnvelope(saida);
    if (!envelope.ok) throw new Error('Consulta D1 recusada (' + envelope.erro + ').');
    return envelope.linhas;
  }

  try {
    const sessao = lerJson(wr(['whoami', '--json'], 'sessao'), 'whoami');
    if (!Array.isArray(sessao?.accounts) || !sessao.accounts.some(a => a?.id === prova.conta_esperada)) {
      throw new Error('O perfil ' + PERFIL + ' precisa ter acesso à conta institucional.');
    }
    const bancos = lerJson(wr(['d1', 'list', '--json'], 'listagem'), 'd1 list');
    const alvos = Array.isArray(bancos) ? bancos.filter(b => b?.name === BANCO) : [];
    if (alvos.length !== 1 || alvos[0].uuid !== prova.id) {
      throw new Error('O nome e o UUID em D1 precisam coincidir com a prova local.');
    }

    cpSync(PASTA_MIGRATIONS, join(isolada, 'migrations'), { recursive: true });
    salvarJson(isolada, 'wrangler.json', {
      name: 'gradip-banco',
      compatibility_date: '2026-11-13',
      account_id: prova.conta_esperada,
      env: {
        homologacao: {
          name: 'gradip-banco-homologacao',
          account_id: prova.conta_esperada,
          workers_dev: false,
          d1_databases: [
            { binding: 'BANCO', database_name: BANCO, database_id: prova.id, migrations_dir: 'migrations' },
          ],
        },
      },
    });

    if (conferirHistorico(consultar, esperado) < esperado.length) {
      console.log('Aplicando as migrations pendentes do P2...');
      wr(['d1', 'migrations', 'apply', ...alvo], 'migrations');
    }
    const retrato = consultar(CONSULTA_RETRATO);
    if (retrato.length !== 1 || typeof retrato[0].retrato !== 'string') {
      throw new Error('O D1 devolveu um retrato de catálogo fora do formato esperado.');
    }
    const checks = conferirRetrato(lerJson(retrato[0].retrato, 'Catálogo'), consultar(CONSULTA_FK));
    salvarJson(saidas, 'catalogo.json', checks);
    if (checks.length !== 5 || checks.some(item => !item.ok)) {
      throw new Error('A conferência do catálogo do D1 falhou. Veja catalogo.json nas saídas locais.');
    }

    const mesmo = (lido, previsto) => lido.length === 1 &&
      Object.keys(previsto).every(tabela => lido[0][tabela] === previsto[tabela]);
    const antes = consultar(CONTAGEM_CARGA);
    let carga = 'ja_aplicada';
    if (!mesmo(antes, comCarga)) {
      if (!mesmo(antes, base)) {
        throw new Error('A carga no D1 está parcial ou diverge dos dados fictícios aprovados.');
      }
      const tt = lerJson(wr(['d1', 'time-travel', 'info', 'BANCO', '--env', 'homologacao',
        '--config', config, '--json'], 'bookmark'), 'Time Travel');
      if (typeof tt?.bookmark !== 'string' || !/^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i.test(tt.bookmark)) {
        throw new Error('O Time Travel não devolveu um bookmark válido para a carga.');
      }
      salvarJson(saidas, 'bookmark-antes-carga.json', { bookmark: tt.bookmark, em: new Date().toISOString() });
      console.log('Carregando os dados fictícios...');
      wr(['d1', 'execute', ...alvo, '--file', CARGA, '--yes'], 'carga');
      carga = 'aplicada';
    }

    if (!mesmo(consultar(CONTAGEM_CARGA), comCarga) || consultar(CONSULTA_FK).length !== 0) {
      throw new Error('As contagens da carga ou as chaves estrangeiras divergiram após a aplicação.');
    }
    const resumo = {
      banco: BANCO,
      revisao: REVISAO.slice(0, 7),
      migrations: esperado.length,
      catalogo: '5/5',
      carga,
      pessoas_ficticias: comCarga.pessoas_ficticias,
      violacoes_fk: 0,
    };
    salvarJson(saidas, 'resumo.json', resumo);
    console.log(JSON.stringify(resumo));
  } finally {
    rmSync(isolada, { recursive: true, force: true });
  }
}

try {
  if (process.argv.length !== 3) throw new Error('Uso: node aplicar_p2.mjs <pasta P2-homologacao>');
  executar(resolve(process.argv[2]));
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
