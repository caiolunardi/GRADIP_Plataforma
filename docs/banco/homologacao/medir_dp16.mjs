// DP-16: mede no D1 remoto por meio do mesmo binding testado no P1.
// O operador roda com o perfil institucional. O único banco gravável
// é o criado para esta execução, com as mesmas migrations do P2.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { abrirD1 } from '../ensaios/p1-remoto/proxy.mjs';
import { conferirPasta, conferirRetrato, CONSULTA_FK, CONSULTA_RETRATO, PASTA_MIGRATIONS } from '../ferramentas/migracoes.mjs';
import { medirNucleoDP16, prepararCenarioDP16 } from './cenario_dp16.mjs';

const HOMOLOGACAO = 'gradip-homologacao';
const REVISAO = 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba';
const VERSAO = '4.162.0';
const PERFIL = 'gradip-institucional';
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function json(texto, etapa) {
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error(etapa + ' devolveu JSON inválido.');
  }
}

function lerProva(trabalho) {
  const arquivo = join(trabalho, 'prova.json');
  if (!existsSync(arquivo)) throw new Error('Use o PC que confirmou o D1 de homologação.');
  const p = json(readFileSync(arquivo, 'utf8'), 'Prova do D1');
  if (p?.nome !== HOMOLOGACAO || p.revisao !== REVISAO || !UUID.test(p.id) ||
      !/^[0-9a-f]{32}$/i.test(p.conta_esperada)) {
    throw new Error('A prova local do D1 de homologação diverge da revisão auditada.');
  }
  return p;
}

function obterFerramentas(trabalho) {
  const locais = [join(trabalho, '..', 'P1-e330bd6', 'ensaio', 'ferramentas'), join(trabalho, 'ferramentas')];
  for (const pasta of locais) {
    const pacote = join(pasta, 'node_modules', 'wrangler');
    const manifesto = join(pacote, 'package.json');
    const bin = join(pacote, 'bin', 'wrangler.js');
    if (existsSync(manifesto) && existsSync(bin) &&
        json(readFileSync(manifesto, 'utf8'), 'Manifesto do Wrangler').version === VERSAO) {
      return { pasta, bin };
    }
  }
  throw new Error('A instalação do Wrangler ' + VERSAO + ' do ensaio P1/P2 não foi localizada.');
}

function gravar(pasta, nome, dado) {
  writeFileSync(join(pasta, nome), JSON.stringify(dado, null, 2) + '\n', { mode: 0o600 });
}

async function consultar(db, sql) {
  const r = await db.prepare(sql).all();
  if (r?.success !== true || !Array.isArray(r.results)) {
    throw new Error('O binding devolveu uma consulta incompleta.');
  }
  return r.results;
}

async function executar(trabalho) {
  const prova = lerProva(trabalho);
  const ferramentas = obterFerramentas(trabalho);
  const arquivos = conferirPasta();
  if (arquivos.length !== 47 || arquivos.some(item => !item.ok)) {
    throw new Error('A conferência das migrations do P2 falhou (' +
      arquivos.filter(item => !item.ok).map(item => item.id).join(' | ') + ').');
  }
  const pastaSaidas = join(trabalho, 'execucoes');
  mkdirSync(pastaSaidas, { recursive: true, mode: 0o700 });
  const saidas = mkdtempSync(join(pastaSaidas, 'dp16-'));
  const temporaria = mkdtempSync(join(tmpdir(), 'gradip-dp16-'));
  const nome = 'gradip-dp16-' + randomUUID().replaceAll('-', '').slice(0, 12);
  const config = join(temporaria, 'wrangler.json');

  // O Wrangler CLI e o binding usam a mesma conta e perfil. Estas variáveis
  // só existem neste processo Node e nos filhos.
  for (const chave of ['CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN', 'CLOUDFLARE_API_KEY',
    'CF_API_KEY', 'CLOUDFLARE_EMAIL', 'CF_EMAIL']) delete process.env[chave];
  Object.assign(process.env, {
    CLOUDFLARE_ACCOUNT_ID: prova.conta_esperada,
    CLOUDFLARE_AUTH_PROFILE: PERFIL,
    CI: '1',
    DO_NOT_TRACK: '1',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_SEND_ERROR_REPORTS: 'false',
  });

  function wr(args, etapa) {
    const r = spawnSync(process.execPath, [ferramentas.bin, ...args], {
      cwd: temporaria, env: process.env, encoding: 'utf8',
      timeout: 300000, maxBuffer: 8 * 1024 * 1024,
    });
    if (r.status !== 0) {
      writeFileSync(join(saidas, etapa + '.log'), (r.stdout ?? '') + '\n' + (r.stderr ?? ''), { mode: 0o600 });
      throw new Error('Wrangler falhou em ' + etapa + ' (' +
        (r.status ?? r.error?.code ?? 'sem status') + '). Consulte ' + etapa + '.log nas evidências locais.');
    }
    return r.stdout;
  }

  function confirmarConta() {
    const sessao = json(wr(['whoami', '--json'], 'sessao'), 'whoami');
    if (!Array.isArray(sessao?.accounts) || !sessao.accounts.some(a => a?.id === prova.conta_esperada)) {
      throw new Error('O perfil institucional não confirmou a conta do GRADIP.');
    }
  }

  function listar() {
    const bancos = json(wr(['d1', 'list', '--json'], 'listagem'), 'd1 list');
    if (!Array.isArray(bancos) || bancos.some(b => typeof b?.name !== 'string' || !UUID.test(b.uuid))) {
      throw new Error('A listagem D1 ficou incompleta.');
    }
    return bancos;
  }

  function encontrar(bancos, nomeBanco) {
    const itens = bancos.filter(b => b.name === nomeBanco);
    if (itens.length > 1) throw new Error('Há mais de um D1 com o nome esperado.');
    return itens[0];
  }

  let tentativa = false;
  let idCriado;
  let proxy;
  let resultado;
  try {
    confirmarConta();
    const antes = listar();
    if (encontrar(antes, HOMOLOGACAO)?.uuid !== prova.id || encontrar(antes, nome)) {
      throw new Error('A conta ou a prova do D1 de homologação divergiu antes da criação.');
    }

    console.log('Preparando o D1 temporário ' + nome + '...');
    tentativa = true;
    wr(['d1', 'create', nome, '--update-config=false'], 'criacao');
    const criado = encontrar(listar(), nome);
    if (!criado || antes.some(b => b.uuid === criado.uuid) || criado.uuid === prova.id) {
      throw new Error('O D1 recém-criado não foi confirmado.');
    }
    idCriado = criado.uuid;
    gravar(saidas, 'banco-temporario.json', { nome, id: idCriado });
    cpSync(PASTA_MIGRATIONS, join(temporaria, 'migrations'), { recursive: true });
    gravar(temporaria, 'wrangler.json', {
      name: nome, account_id: prova.conta_esperada, compatibility_date: '2026-11-13',
      d1_databases: [{ binding: 'DB', database_name: nome, database_id: idCriado, migrations_dir: 'migrations', remote: true }],
    });
    wr(['d1', 'migrations', 'apply', 'DB', '--remote', '--config', config], 'migrations');

    console.log('Medindo as operações do núcleo com o binding remoto...');
    proxy = await abrirD1(ferramentas.pasta, config, 'remoto');
    const retrato = await consultar(proxy.db, CONSULTA_RETRATO);
    const fk = await consultar(proxy.db, CONSULTA_FK);
    if (retrato.length !== 1 || typeof retrato[0].retrato !== 'string') {
      throw new Error('O binding remoto não confirmou o catálogo do P2.');
    }
    const checks = conferirRetrato(json(retrato[0].retrato, 'Catálogo'), fk);
    gravar(saidas, 'catalogo.json', checks);
    if (checks.length !== 5 || checks.some(r => !r.ok)) {
      throw new Error('O catálogo do D1 temporário diverge do P2 auditado.');
    }
    await prepararCenarioDP16(proxy.db);
    const medicoes = await medirNucleoDP16(proxy.db);
    const marcas = await consultar(proxy.db, 'SELECT count(*) AS n FROM sis_execucoes_em_curso');
    if (marcas.length !== 1 || marcas[0].n !== 0 || (await consultar(proxy.db, CONSULTA_FK)).length !== 0) {
      throw new Error('A conferência final detectou marca pendente ou violação de chave estrangeira.');
    }
    gravar(saidas, 'medicoes.json', medicoes);
    resultado = {
      dp16: 'medido', revisao: REVISAO.slice(0, 7), catalogo: '5/5',
      colunas: ['operacao', 'cenario', 'resposta', 'lidas', 'gravadas'],
      medicoes: medicoes.map(m => [m.operacao, m.caso, m.resposta, m.lidas, m.gravadas]),
    };
  } finally {
    try {
      await proxy?.fechar();
    } finally {
      try {
        if (tentativa) {
          confirmarConta();
          const bancos = listar();
          const alvo = encontrar(bancos, nome);
          if (alvo) {
            if (!idCriado || alvo.uuid !== idCriado || alvo.uuid === prova.id) {
              throw new Error('A exclusão do D1 temporário parou por divergência de UUID (' + nome + ').');
            }
            // A versão fixada do Wrangler recebe o nome no d1 delete.
            wr(['d1', 'delete', nome, '--skip-confirmation'], 'exclusao');
          }
          if (listar().some(b => b.name === nome || b.uuid === idCriado)) {
            throw new Error('O D1 temporário continua listado na conta (' + nome + ').');
          }
        }
      } finally {
        rmSync(temporaria, { recursive: true, force: true });
      }
    }
  }

  resultado.temporario_excluido = true;
  gravar(saidas, 'resumo.json', resultado);
  console.log(JSON.stringify(resultado));
}

try {
  if (process.argv.length !== 3) throw new Error('Uso: node medir_dp16.mjs <pasta P2-homologacao>');
  await executar(resolve(process.argv[2]));
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
