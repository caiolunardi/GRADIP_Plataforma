import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const BANCO = 'gradip-homologacao';
const REVISAO = 'f0af3233a302e9132b16ca34ab0998e0d3ba85ba';
const VERSAO_WRANGLER = '4.162.0';
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function lerJson(texto, etapa) {
  try {
    return JSON.parse(texto.trim());
  } catch {
    throw new Error(`${etapa} devolveu JSON invalido.`);
  }
}

function executar() {
  const [, , ferramentas, pastaTrabalho] = process.argv;
  if (!ferramentas || !pastaTrabalho) {
    throw new Error('Uso: node criar_d1.mjs <pasta do Wrangler> <pasta da prova>');
  }
  const conta = process.env.GRADIP_P2_CONTA_ESPERADA?.trim();
  if (!conta || !/^[0-9a-f]{32}$/i.test(conta)) {
    throw new Error('Informe localmente o Account ID institucional em GRADIP_P2_CONTA_ESPERADA.');
  }
  const pacote = resolve(ferramentas, 'node_modules', 'wrangler');
  const manifesto = join(pacote, 'package.json');
  const wrangler = join(pacote, 'bin', 'wrangler.js');
  if (!existsSync(manifesto) || !existsSync(wrangler) ||
      lerJson(readFileSync(manifesto, 'utf8'), 'O manifesto do Wrangler').version !== VERSAO_WRANGLER) {
    throw new Error(`A pasta de ferramentas precisa ter o Wrangler ${VERSAO_WRANGLER}.`);
  }

  mkdirSync(pastaTrabalho, { recursive: true });
  const prova = resolve(pastaTrabalho, 'prova.json');
  const anterior = existsSync(prova) ? lerJson(readFileSync(prova, 'utf8'), 'A prova local') : null;
  if (anterior && (anterior.conta_esperada !== conta || anterior.nome !== BANCO || !UUID.test(anterior.id))) {
    throw new Error('A prova local identifica outro alvo ou tem um ID invalido.');
  }
  const pastaIsolada = mkdtempSync(join(tmpdir(), 'gradip-d1-hml-'));
  const env = {
    ...process.env,
    CLOUDFLARE_ACCOUNT_ID: conta,
    CI: '1',
    DO_NOT_TRACK: '1',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_SEND_ERROR_REPORTS: 'false',
  };
  function chamar(args, etapa) {
    const r = spawnSync(process.execPath, [wrangler, ...args], {
      cwd: pastaIsolada, env, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024,
    });
    if (r.status !== 0) {
      throw new Error(`${etapa} falhou no Wrangler (status ${r.status ?? r.error?.code ?? 'indisponivel'}).`);
    }
    return r.stdout;
  }
  function listar() {
    const bancos = lerJson(chamar(['d1', 'list', '--json'], 'Listagem'), 'A listagem');
    if (!Array.isArray(bancos) || bancos.some((item) => typeof item?.name !== 'string' || !UUID.test(item.uuid))) {
      throw new Error('A listagem do Wrangler tem formato inesperado.');
    }
    const encontrados = bancos.filter((item) => item.name === BANCO);
    if (encontrados.length > 1) throw new Error('Mais de um banco encontrado com o nome esperado.');
    return encontrados[0];
  }

  try {
    const sessao = lerJson(chamar(['whoami', '--json'], 'Conferencia da sessao'), 'O whoami');
    if (!Array.isArray(sessao?.accounts) || !sessao.accounts.some((item) => item.id === conta)) {
      throw new Error('A sessao do Wrangler precisa ter acesso a conta institucional do GRADIP.');
    }
    const existente = listar();
    if (anterior && existente?.uuid !== anterior.id) {
      throw new Error('O banco listado diverge da prova local. Confira o alvo na Cloudflare.');
    }
    let alvo = existente;
    if (!alvo) {
      chamar(['d1', 'create', BANCO, '--update-config=false'], 'Criacao do D1');
      alvo = listar();
    }
    if (!alvo) throw new Error('A confirmacao do D1 na listagem falhou. Confira o painel e rode o roteiro novamente.');
    const info = lerJson(chamar(['d1', 'info', BANCO, '--json'], 'Conferencia do D1'), 'O d1 info');
    if (info?.uuid !== alvo.uuid || (info.name !== undefined && info.name !== BANCO)) {
      throw new Error('O d1 info devolveu outro alvo.');
    }
    const estado = existente ? 'ja_existia' : 'criado';
    const tabelas = Number.isInteger(info.num_tables) ? info.num_tables : null;
    const registro = { nome: BANCO, id: alvo.uuid, conta_esperada: conta, revisao: REVISAO,
      estado: anterior?.estado ?? estado, tabelas, conferido_em: new Date().toISOString() };
    const temporario = `${prova}.${process.pid}.tmp`;
    writeFileSync(temporario, JSON.stringify(registro, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    renameSync(temporario, prova);
    console.log(JSON.stringify({ banco: BANCO, estado, conta_confirmada: true, tabelas }));
  } finally {
    rmSync(pastaIsolada, { recursive: true, force: true });
  }
}

try {
  executar();
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
