// Recusas e guardas: nada aqui alcança rede, Cloudflare ou Google. O
// "wrangler" remoto é um espião (chamar) que só registra argumentos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { configTeste, provaFicticia, tmp, exemplo } from './apoio.mjs';
import { principal } from '../executar.mjs';
import { carregarConfig, validarConfig } from '../nucleo/config.mjs';
import { autorizar } from '../nucleo/guardas.mjs';
import { d1Remoto } from '../nucleo/d1.mjs';
import { abrirJornal } from '../nucleo/jornal.mjs';

const GIT = process.env.GRADIP_PRODUTO_GIT;
if (!GIT) throw new Error('GRADIP_PRODUTO_GIT ausente (checkout git do produto 5c8376c)');
const PRE_OK = async () => ({ codigo: 0, saida: { preflight_p3: 'JA_APLICADA' } });
const espiao = (saida = () => '') => { const chamadas = []; const f = (bin, args, o) => { chamadas.push({ args, env: o.env, cwd: o.cwd }); return { status: 0, stdout: saida(args), stderr: '' }; }; f.chamadas = chamadas; return f; };
const real = (m = (x) => x) => configTeste((x) => { x.ficticio = false; x.lotes_autorizados = ['B1', 'B4', 'B5']; x.produto.checkout = GIT; x.apps_script.projeto_confirmado_por_prova = true; return m(x) ?? x; });
const gravar = (c) => { const d = tmp('p3x-cli-'); const a = join(d, 'config.json'); writeFileSync(a, JSON.stringify(c)); return a; };
const recusa = (motivo) => (e) => { assert.equal(e.motivo, motivo); return true; };

test('config: ausente, inexistente, JSON inválido e dentro de Git são recusadas', async () => {
  await assert.rejects(principal(['--lote', 'B1']), recusa('CONFIG_AUSENTE'));
  await assert.rejects(principal(['--config', '/nao/existe.json', '--lote', 'B1']), recusa('CONFIG_AUSENTE'));
  const d = tmp('p3x-inv-'); writeFileSync(join(d, 'c.json'), '{nao json');
  assert.throws(() => carregarConfig(join(d, 'c.json')), recusa('CONFIG_JSON_INVALIDO'));
  const g = tmp('p3x-git-'); mkdirSync(join(g, '.git')); mkdirSync(join(g, 'sub')); writeFileSync(join(g, 'sub', 'c.json'), JSON.stringify(exemplo()));
  assert.throws(() => carregarConfig(join(g, 'sub', 'c.json')), recusa('CONFIG_DENTRO_DE_REPOSITORIO_GIT'));
  await assert.rejects(principal(['--config', gravar(configTeste()), '--lote', 'B9']), recusa('LOTE_DESCONHECIDO'));
});

test('config: nome do D1 sem UUID, perfil default, revisão errada e conta inválida são recusados', () => {
  const v = (m) => () => { const c = exemplo(); m(c); validarConfig(c); };
  assert.throws(v((c) => { delete c.alvo.d1_uuid; }), recusa('D1_UUID_AUSENTE_NOME_NAO_BASTA'));
  assert.throws(v((c) => { c.alvo.perfil_wrangler = 'default'; }), recusa('PERFIL_WRANGLER_INVALIDO'));
  assert.throws(v((c) => { c.produto.revisao = 'f'.repeat(40); }), recusa('PRODUTO_DIVERGENTE_NA_CONFIG'));
  assert.throws(v((c) => { c.alvo.conta_cloudflare = 'conta'; }), recusa('CONTA_CLOUDFLARE_INVALIDA'));
  assert.throws(v((c) => { c.caixas_permitidas = ['Maiuscula@Exemplo.invalid']; }), recusa('ALLOWLIST_INVALIDA'));
  assert.throws(v((c) => { c.alvo.worker_url = 'http://banco.exemplo.invalid'; }), recusa('URL_DE_ALVO_INVALIDA'));
});

test('padrão é PLANO: sem --executar nenhum wrangler, D1 ou HTTP', async () => {
  const chamar = espiao();
  for (const l of ['B1', 'B4', 'B5']) {
    const r = await principal(['--config', gravar(configTeste()), '--lote', l], { chamar, conferirPreflight: async () => { throw new Error('nao deveria'); } });
    assert.equal(r.modo, 'PLANO'); assert.equal(r.efeitos, 0);
  }
  assert.equal(chamar.chamadas.length, 0);
});

test('--executar recusa config fictícia, lote não autorizado e B4/B5 sem projeto Apps Script identificado', async () => {
  const chamar = espiao();
  await assert.rejects(principal(['--config', gravar(configTeste()), '--lote', 'B1', '--executar'], { chamar, conferirPreflight: PRE_OK }), recusa('CONFIG_FICTICIA_NAO_EXECUTA'));
  await assert.rejects(principal(['--config', gravar(real((x) => { x.lotes_autorizados = ['B1']; })), '--lote', 'B4', '--executar'], { chamar, conferirPreflight: PRE_OK }), recusa('LOTE_NAO_AUTORIZADO_NA_CONFIG'));
  await assert.rejects(principal(['--config', gravar(real((x) => { x.apps_script.projeto_confirmado_por_prova = false; })), '--lote', 'B5', '--executar'], { chamar, conferirPreflight: PRE_OK }), recusa('PROJETO_APPS_SCRIPT_NAO_IDENTIFICADO'));
  assert.equal(chamar.chamadas.length, 0);
});

test('guardas: produto fora do Git, prova ausente, UUID/conta/nome divergentes e allowlist violada', async () => {
  const chamar = espiao();
  const a = (c) => autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  await assert.rejects(a(real((x) => { x.produto.checkout = tmp('p3x-naogit-'); })), recusa('PRODUTO_OU_FONTES_DIVERGENTES'));
  await assert.rejects(a(real()), recusa('PROVA_PRIVADA_AUSENTE_NESTE_COMPUTADOR'));
  const casos = [
    [{ id: '00000000-0000-4000-8000-0000000000aa' }, 'UUID_D1_DIVERGENTE_DA_PROVA'],
    [{ conta: 'f'.repeat(32) }, 'CONTA_DIVERGENTE_DA_PROVA'],
    [{ nome: 'outro-banco' }, 'NOME_D1_DIVERGENTE_DA_PROVA'],
    [{ allowlist: ['caixa-a@exemplo.invalid'] }, 'CAIXA_FORA_DA_ALLOWLIST_PRIVADA'],
  ];
  for (const [mudar, motivo] of casos) { const c = real(); provaFicticia(c, mudar); await assert.rejects(a(c), recusa(motivo)); }
  const c = real(); provaFicticia(c);
  await assert.rejects(autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: async () => ({ codigo: 1 }) }), recusa('ALVO_OU_PREFLIGHT_NAO_CONFIRMADO'));
  await assert.rejects(autorizar({ config: c, lote: 'B1', executar: true, nivel: 'ESCRITA', conferirPreflight: PRE_OK }), recusa('CATALOGO_NAO_CONFERIDO'));
  assert.equal(chamar.chamadas.length, 0);
});

test('adaptador remoto: sem autorização (ou forjada) não roda; leitura sem tokens no ambiente; escrita exige ESCRITA', async () => {
  const c = real(); provaFicticia(c);
  const chamar = espiao(() => JSON.stringify([{ results: [{ n: 1 }], success: true, meta: {} }]));
  await assert.rejects(d1Remoto({ config: c, lote: 'B1', autorizacao: null, saidas: tmp(), chamar }), recusa('ADAPTADOR_REMOTO_SEM_AUTORIZACAO'));
  await assert.rejects(d1Remoto({ config: c, lote: 'B1', autorizacao: { nivel: 'ESCRITA' }, saidas: tmp(), chamar }), recusa('AUTORIZACAO_INVALIDA_OU_COPIADA'));
  assert.equal(chamar.chamadas.length, 0);
  const leitura = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  const antes = process.env.CLOUDFLARE_API_TOKEN; process.env.CLOUDFLARE_API_TOKEN = 'token-ficticio-que-nao-pode-vazar';
  try {
    const saidas = tmp();
    const d1 = await d1Remoto({ config: c, lote: 'B1', autorizacao: leitura, saidas, chamar });
    await d1.consultar('SELECT 1 n');
    const ch = chamar.chamadas[0];
    assert.ok(ch.args.includes('--remote') && ch.args.includes('--json') && ch.args.includes('--profile') && ch.args.includes(c.alvo.perfil_wrangler));
    assert.equal(ch.env.CLOUDFLARE_API_TOKEN, undefined); assert.equal(ch.env.CLOUDFLARE_AUTH_PROFILE, c.alvo.perfil_wrangler); assert.equal(ch.env.CLOUDFLARE_ACCOUNT_ID, c.alvo.conta_cloudflare);
    const w = JSON.parse(readFileSync(d1.arquivo_config, 'utf8'));
    assert.ok(d1.arquivo_config.startsWith(saidas) && /wrangler-[0-9a-f-]{36}\.privado\.json$/.test(d1.arquivo_config));
    assert.deepEqual([w.env.homologacao.d1_databases[0].database_id, w.env.homologacao.d1_databases[0].database_name, w.account_id], [c.alvo.d1_uuid, c.alvo.d1_nome, c.alvo.conta_cloudflare]);
    await assert.rejects(d1.aplicar('SELECT 1;\n'), recusa('ESCRITA_SEM_AUTORIZACAO_DE_ESCRITA'));
    assert.equal(chamar.chamadas.length, 1, 'escrita recusada sem chamar o wrangler');
  } finally { if (antes === undefined) delete process.env.CLOUDFLARE_API_TOKEN; else process.env.CLOUDFLARE_API_TOKEN = antes; }
});

test('adaptador remoto: bookmark inválido e export sem tabelas são recusados; export usa --skip-confirmation', async () => {
  const c = real(); provaFicticia(c);
  const leitura = await autorizar({ config: c, lote: 'B1', executar: true, nivel: 'LEITURA', conferirPreflight: PRE_OK });
  const chamar = espiao((args) => args.includes('time-travel') ? JSON.stringify({ bookmark: 'nao-e-bookmark' }) : '');
  const d1 = await d1Remoto({ config: c, lote: 'B1', autorizacao: leitura, saidas: tmp(), chamar });
  await assert.rejects(d1.marcador(), recusa('BOOKMARK_INVALIDO'));
  const arq = join(tmp(), 'b.sql'); writeFileSync(arq, '-- vazio');
  await assert.rejects(d1.exportar(arq), recusa('BACKUP_INVALIDO'));
  assert.ok(chamar.chamadas.at(-1).args.includes('--skip-confirmation'));
});

test('jornal: saídas dentro de Git recusadas; trava impede duas execuções do mesmo lote', () => {
  const g = tmp('p3x-gj-'); mkdirSync(join(g, '.git'));
  assert.throws(() => abrirJornal(join(g, 'saidas'), 'B1', () => ({ lote: 'B1' })), recusa('SAIDAS_DENTRO_DE_GIT'));
  const d = join(tmp('p3x-j-'), 'B1');
  const j = abrirJornal(d, 'B1', () => ({ lote: 'B1' }));
  assert.throws(() => abrirJornal(d, 'B1', () => ({ lote: 'B1' })), recusa('LOTE_EM_EXECUCAO_OU_TRAVA_ANTIGA_DIAGNOSTICAR'));
  j.encerrar('TESTE');
  const j2 = abrirJornal(d, 'B1', () => ({ lote: 'B1' }));
  assert.equal(j2.tentativa, 2); assert.equal(j2.anterior.resultado, 'TESTE'); j2.encerrar('TESTE');
  assert.throws(() => abrirJornal(d, 'B4', () => ({ lote: 'B4' })), recusa('PLANO_DE_OUTRO_LOTE'));
});
