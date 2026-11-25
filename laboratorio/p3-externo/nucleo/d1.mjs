// Adaptadores D1. Mesmo contrato para o D1 local (binding do Miniflare,
// testes) e para o D1 remoto (Wrangler 4.162.0, só no host, com autorização).
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { falhar } from './erros.mjs';
import { instrucoes } from './sql.mjs';
import { ehAutorizacao, conferirFerramentas } from './guardas.mjs';

const sha256 = (t) => createHash('sha256').update(t).digest('hex');
const BOOKMARK = /^(?:[0-9a-f]{8}-){3}[0-9a-f]{32}$/i;

// Local: recebe o binding D1 (getPlatformProxy). Método declarado: D1_LOCAL.
export function d1Local(db) {
  return {
    metodo: 'D1_LOCAL_MINIFLARE',
    async consultar(sql) { return (await db.prepare(sql).all()).results; },
    async aplicar(sql) { const l = instrucoes(sql); await db.batch(l.map((s) => db.prepare(s))); return { instrucoes: l.length }; },
    async marcador() { const r = await this.consultar("SELECT count(*) n, max(seq) seq FROM aud_eventos"); return { bookmark: `LOCAL-${r[0].n}-${r[0].seq ?? 0}`, local: true }; },
    async exportar(arquivo) {
      const t = await this.consultar("SELECT name FROM sqlite_master WHERE type='table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name");
      const dump = {};
      for (const { name } of t) dump[name] = await this.consultar(`SELECT * FROM "${name}"`);
      const texto = JSON.stringify(dump);
      writeFileSync(arquivo, texto, { mode: 0o600 });
      return { arquivo, bytes: Buffer.byteLength(texto), sha256: sha256(texto), local: true };
    },
  };
}

// Remoto: wrangler d1 com o perfil da config, conta e UUID conferidos.
// Tokens e chaves do ambiente do processo não chegam ao filho.
export async function d1Remoto({ config, autorizacao, saidas, chamar = spawnSync }) {
  if (!ehAutorizacao(autorizacao, 'LEITURA')) falhar('ADAPTADOR_REMOTO_SEM_AUTORIZACAO');
  const { bin } = conferirFerramentas(config.ferramentas_wrangler);
  const mod = await import(pathToFileURL(join(config.produto.checkout, 'docs', 'banco', 'ferramentas', 'migracoes.mjs')).href);
  mkdirSync(saidas, { recursive: true });
  const cfg = join(saidas, 'wrangler.privado.json');
  writeFileSync(cfg, JSON.stringify({ account_id: config.alvo.conta_cloudflare, name: 'gradip-banco', compatibility_date: '2026-11-13', workers_dev: false,
    env: { homologacao: { account_id: config.alvo.conta_cloudflare, name: 'gradip-banco-homologacao', workers_dev: false,
      d1_databases: [{ binding: 'BANCO', database_name: config.alvo.d1_nome, database_id: config.alvo.d1_uuid, migrations_dir: join(config.produto.checkout, 'migrations') }] } } }, null, 2), { mode: 0o600 });
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: config.alvo.conta_cloudflare, CLOUDFLARE_AUTH_PROFILE: config.alvo.perfil_wrangler, CI: '1', DO_NOT_TRACK: '1',
    WRANGLER_SEND_METRICS: 'false', WRANGLER_SEND_ERROR_REPORTS: 'false', WRANGLER_LOG_PATH: join(saidas, 'wrangler.log') };
  for (const k of Object.keys(env)) if (/^(CLOUDFLARE_API_|CF_API_|CLOUDFLARE_EMAIL|CF_EMAIL|GOOGLE_|GRADIP_P3_|DOMINIOS_PERMITIDOS$|ORIGENS$|ADAPTADOR_AUDIENCIAS$|IMPRESSAO_CHAVE$)/.test(k)) delete env[k];
  let serial = 0;
  // Perfil explícito na linha de comando e no ambiente (o mesmo valor).
  const alvo = ['BANCO', '--env', 'homologacao', '--config', cfg, '--profile', config.alvo.perfil_wrangler];
  const wr = (args, etapa) => {
    const r = chamar(process.execPath, [bin, ...args], { cwd: saidas, env, encoding: 'utf8', timeout: 300000, maxBuffer: 32 * 1024 * 1024 });
    const pre = join(saidas, `${String(++serial).padStart(3, '0')}-${etapa}`);
    writeFileSync(`${pre}.stdout.txt`, r.stdout ?? '', { mode: 0o600 }); writeFileSync(`${pre}.stderr.txt`, r.stderr ?? '', { mode: 0o600 });
    if (r.status !== 0) falhar(`WRANGLER_FALHOU_${etapa.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`);
    return r.stdout;
  };
  const escrita = () => { if (!ehAutorizacao(autorizacao, 'ESCRITA')) falhar('ESCRITA_SEM_AUTORIZACAO_DE_ESCRITA'); };
  return {
    metodo: 'SQL_REMOTO_WRANGLER',
    async consultar(sql, etapa = 'consulta') {
      const e = mod.lerEnvelope(wr(['d1', 'execute', ...alvo, '--remote', '--json', '--command', sql], etapa));
      if (!e.ok) falhar('RESPOSTA_REMOTA_INVALIDA'); return e.linhas;
    },
    // Importação: a saída pode vir como texto mesmo com --json; vale o exit
    // code, e o efeito é confirmado depois por SELECT independente.
    async aplicar(sql, etapa = 'aplicar') {
      escrita();
      const arquivo = join(saidas, `${etapa}.privado.sql`);
      if (existsSync(arquivo)) falhar('ARQUIVO_SQL_PRIVADO_PREEXISTENTE');
      writeFileSync(arquivo, sql, { mode: 0o600, flag: 'wx' });
      try { wr(['d1', 'execute', ...alvo, '--remote', '--yes', '--json', '--file', arquivo], etapa); } finally { unlinkSync(arquivo); }
      return { instrucoes: instrucoes(sql).length, sha256: sha256(sql) };
    },
    async marcador() {
      const tt = JSON.parse(wr(['d1', 'time-travel', 'info', ...alvo, '--json'], 'bookmark'));
      if (typeof tt.bookmark !== 'string' || !BOOKMARK.test(tt.bookmark)) falhar('BOOKMARK_INVALIDO');
      return { bookmark: tt.bookmark };
    },
    async exportar(arquivo) {
      // Wrangler 4.162.0: a confirmação não interativa do export é --skip-confirmation.
      wr(['d1', 'export', ...alvo, '--remote', '--skip-confirmation', '--output', arquivo], 'export');
      const t = readFileSync(arquivo, 'utf8');
      if (!/CREATE TABLE\b/i.test(t) || !t.includes('sis_migracoes_registro')) falhar('BACKUP_INVALIDO');
      return { arquivo, bytes: Buffer.byteLength(t), sha256: sha256(t) };
    },
    async agora() { return (await this.consultar("SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') agora", 'relogio'))[0].agora; },
  };
}
