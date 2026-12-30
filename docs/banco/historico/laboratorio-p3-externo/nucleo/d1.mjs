// Adaptadores D1. Mesmo contrato para o D1 local (binding do Miniflare,
// testes) e para o D1 remoto (Wrangler 4.162.0, só no host, com autorização).
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { falhar } from './erros.mjs';
import { instrucoes, exigirSomenteLeitura } from './sql.mjs';
import { consumirAutorizacao, exigirVigente, conferirFerramentas } from './guardas.mjs';

const sha256 = (t) => createHash('sha256').update(t).digest('hex');
// Texto canônico da configuração temporária do Wrangler para o alvo.
export function textoConfigWrangler(config) {
  return JSON.stringify({ account_id: config.alvo.conta_cloudflare, name: 'gradip-banco', compatibility_date: '2026-11-13', workers_dev: false,
    env: { homologacao: { account_id: config.alvo.conta_cloudflare, name: 'gradip-banco-homologacao', workers_dev: false,
      d1_databases: [{ binding: 'BANCO', database_name: config.alvo.d1_nome, database_id: config.alvo.d1_uuid, migrations_dir: join(config.produto.checkout, 'migrations') }] } } }, null, 2);
}
export function configApontaParaAlvo(w, config) {
  const h = w?.env?.homologacao; const d = h?.d1_databases;
  return w?.account_id === config.alvo.conta_cloudflare && h?.account_id === config.alvo.conta_cloudflare && Array.isArray(d) && d.length === 1
    && d[0].binding === 'BANCO' && d[0].database_id === config.alvo.d1_uuid && d[0].database_name === config.alvo.d1_nome;
}
const BOOKMARK = /^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i;

// Local: recebe o binding D1 (getPlatformProxy). Método declarado: D1_LOCAL.
// Escrita só se o adaptador for criado com { escrita: true } (testes do fluxo);
// consultar() nunca escreve: o SQL passa por exigirSomenteLeitura.
export function d1Local(db, { escrita = false } = {}) {
  const consultar = async (sql) => (await db.prepare(exigirSomenteLeitura(sql)).all()).results;
  return Object.freeze({
    metodo: 'D1_LOCAL_MINIFLARE',
    consultar,
    async aplicar(sql) {
      if (escrita !== true) falhar('ESCRITA_NAO_HABILITADA_NO_ADAPTADOR');
      const l = instrucoes(sql); await db.batch(l.map((s) => db.prepare(s))); return { instrucoes: l.length };
    },
    async marcador() { const r = await consultar("SELECT count(*) n, max(seq) seq FROM aud_eventos"); return { bookmark: `LOCAL-${r[0].n}-${r[0].seq ?? 0}`, local: true }; },
    async exportar(arquivo) {
      const t = await consultar("SELECT name FROM sqlite_master WHERE type='table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name");
      const dump = {};
      for (const { name } of t) dump[name] = await consultar(`SELECT * FROM "${name}"`);
      const texto = JSON.stringify(dump);
      writeFileSync(arquivo, texto, { mode: 0o600 });
      return { arquivo, bytes: Buffer.byteLength(texto), sha256: sha256(texto), local: true };
    },
    async agora() { return (await consultar("SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') agora"))[0].agora; },
  });
}

// Visão somente leitura de qualquer adaptador: só consultar() e agora().
// aplicar() existe apenas para recusar; marcador/exportar não existem.
// É o único adaptador que o modo consulta (--apenas-conferir) enxerga.
export function somenteLeitura(d1) {
  if (!d1 || typeof d1.consultar !== 'function') falhar('D1_AUSENTE');
  return Object.freeze({
    metodo: d1.metodo, somente_leitura: true, alvo_digest: d1.alvo_digest,
    consultar: async (sql, etapa) => d1.consultar(exigirSomenteLeitura(sql), etapa),
    agora: async () => (typeof d1.agora === 'function' ? d1.agora() : falhar('RELOGIO_INDISPONIVEL')),
    aplicar: async () => falhar('ESCRITA_EM_MODO_CONSULTA'),
  });
}

// Remoto: wrangler d1 com o perfil da config, conta e UUID conferidos.
// Tokens e chaves do ambiente do processo não chegam ao filho.
// Cada autorização é consumida aqui (uso único) e amarra o adaptador ao
// digest do alvo conferido. Um adaptador de LEITURA não tem aplicar().
export async function d1Remoto({ config, lote, autorizacao, saidas, chamar = spawnSync }) {
  if (!autorizacao) falhar('ADAPTADOR_REMOTO_SEM_AUTORIZACAO');
  const vinculo = consumirAutorizacao(autorizacao, { config, lote, nivel: 'LEITURA' });
  const { bin } = conferirFerramentas(config.ferramentas_wrangler);
  const mod = await import(pathToFileURL(join(config.produto.checkout, 'docs', 'banco', 'ferramentas', 'migracoes.mjs')).href);
  mkdirSync(saidas, { recursive: true });
  // Configuração passada ao Wrangler: arquivo EXCLUSIVO desta instância
  // (nome com UUID novo, criado com 'wx', nunca sobrescreve), somente leitura,
  // com os bytes esperados guardados aqui. Antes de CADA invocação o arquivo é
  // relido e conferido (bytes + alvo); qualquer alteração impede a chamada.
  const cfg = join(saidas, `wrangler-${randomUUID()}.privado.json`);
  const cfgTexto = textoConfigWrangler(config);
  const cfgSha = sha256(cfgTexto);
  try { writeFileSync(cfg, cfgTexto, { mode: 0o400, flag: 'wx' }); } catch { falhar('CONFIG_WRANGLER_JA_EXISTE_OU_INACESSIVEL'); }
  const conferirArquivoDeConfig = () => {
    let st, bytes;
    try { st = lstatSync(cfg); } catch { falhar('CONFIG_WRANGLER_AUSENTE_ANTES_DA_CHAMADA'); }
    if (!st.isFile() || st.isSymbolicLink()) falhar('CONFIG_WRANGLER_NAO_E_ARQUIVO_REGULAR');
    try { bytes = readFileSync(cfg); } catch { falhar('CONFIG_WRANGLER_ILEGIVEL'); }
    if (sha256(bytes) !== cfgSha) falhar('CONFIG_WRANGLER_ALTERADA_ANTES_DA_CHAMADA');
    // Redundante com o hash, mas explícito: o arquivo aponta para o alvo autorizado.
    if (!configApontaParaAlvo(JSON.parse(bytes.toString('utf8')), config)) falhar('CONFIG_WRANGLER_FORA_DO_ALVO');
    return true;
  };
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: config.alvo.conta_cloudflare, CLOUDFLARE_AUTH_PROFILE: config.alvo.perfil_wrangler, CI: '1', DO_NOT_TRACK: '1',
    WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', WRANGLER_LOG_PATH: join(saidas, 'wrangler.log') };
  for (const k of Object.keys(env)) if (/^(CLOUDFLARE_API_|CF_API_|CLOUDFLARE_EMAIL|CF_EMAIL|GOOGLE_|GRADIP_P3_|DOMINIOS_PERMITIDOS$|ORIGENS$|ADAPTADOR_AUDIENCIAS$|IMPRESSAO_CHAVE$)/.test(k)) delete env[k];
  let serial = 0;
  // Perfil explícito na linha de comando e no ambiente (o mesmo valor).
  const alvo = ['BANCO', '--env', 'homologacao', '--config', cfg, '--profile', config.alvo.perfil_wrangler];
  const wr = (args, etapa) => {
    // Ordem: autorização vigente (feita pelo chamador) -> arquivo conferido -> processo.
    conferirArquivoDeConfig();
    const r = chamar(process.execPath, [bin, ...args], { cwd: saidas, env, encoding: 'utf8', timeout: 300000, maxBuffer: 32 * 1024 * 1024 });
    const pre = join(saidas, `${String(++serial).padStart(3, '0')}-${etapa}`);
    writeFileSync(`${pre}.stdout.txt`, r.stdout ?? '', { mode: 0o600 }); writeFileSync(`${pre}.stderr.txt`, r.stderr ?? '', { mode: 0o600 });
    if (r.status !== 0) falhar(`WRANGLER_FALHOU_${etapa.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`);
    return r.stdout;
  };
  // Checagem no ponto de escrita: nível ESCRITA, não revogada, mesmo alvo.
  const escrita = () => exigirVigente(autorizacao, { config, lote, nivel: 'ESCRITA' });
  const leitura = {
    metodo: 'SQL_REMOTO_WRANGLER', alvo_digest: vinculo.digest, nivel: vinculo.nivel, arquivo_config: cfg,
    async consultar(sql, etapa = 'consulta') {
      exigirVigente(autorizacao, { config, lote, nivel: 'LEITURA' });
      const e = mod.lerEnvelope(wr(['d1', 'execute', ...alvo, '--remote', '--json', '--command', exigirSomenteLeitura(sql)], etapa));
      if (!e.ok) falhar('RESPOSTA_REMOTA_INVALIDA'); return e.linhas;
    },
    async marcador() {
      exigirVigente(autorizacao, { config, lote, nivel: 'LEITURA' });
      const tt = JSON.parse(wr(['d1', 'time-travel', 'info', ...alvo, '--json'], 'bookmark'));
      if (typeof tt.bookmark !== 'string' || !BOOKMARK.test(tt.bookmark)) falhar('BOOKMARK_INVALIDO');
      return { bookmark: tt.bookmark };
    },
    async exportar(arquivo) {
      exigirVigente(autorizacao, { config, lote, nivel: 'LEITURA' });
      // Wrangler 4.162.0: a confirmação não interativa do export é --skip-confirmation.
      wr(['d1', 'export', ...alvo, '--remote', '--skip-confirmation', '--output', arquivo], 'export');
      const t = readFileSync(arquivo, 'utf8');
      if (!/CREATE TABLE\b/i.test(t) || !t.includes('sis_migracoes_registro')) falhar('BACKUP_INVALIDO');
      return { arquivo, bytes: Buffer.byteLength(t), sha256: sha256(t) };
    },
    async agora() { return (await leitura.consultar("SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') agora", 'relogio'))[0].agora; },
    async aplicar() { falhar('ESCRITA_SEM_AUTORIZACAO_DE_ESCRITA'); },
  };
  if (vinculo.nivel !== 'ESCRITA') return Object.freeze(leitura);
  return Object.freeze({
    ...leitura,
    // Importação: a saída pode vir como texto mesmo com --json; vale o exit
    // code, e o efeito é confirmado depois por SELECT independente.
    async aplicar(sql, etapa = 'aplicar') {
      escrita();
      const arquivo = join(saidas, `${etapa}.privado.sql`);
      if (existsSync(arquivo)) falhar('ARQUIVO_SQL_PRIVADO_PREEXISTENTE');
      writeFileSync(arquivo, sql, { mode: 0o600, flag: 'wx' });
      try {
        if (sha256(readFileSync(arquivo)) !== sha256(sql)) falhar('SQL_PRIVADO_ALTERADO_ANTES_DA_CHAMADA');
        escrita();
        wr(['d1', 'execute', ...alvo, '--remote', '--yes', '--json', '--file', arquivo], etapa);
      } finally { unlinkSync(arquivo); }
      return { instrucoes: instrucoes(sql).length, sha256: sha256(sql) };
    },
  });
}
