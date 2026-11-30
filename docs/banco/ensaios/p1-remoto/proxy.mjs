// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): o binding DB
// pelo getPlatformProxy do Wrangler. "remoto": a configuração tem
// "remote": true no binding e o Wrangler abre a sessão remota (um Worker de
// proxy temporário que ele mesmo cria e encerra); senão, o D1 local na pasta
// de estado indicada.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function abrirD1(ferramentas, configuracao, estado) {
  const require = createRequire(join(ferramentas, 'package.json'));
  const wrangler = await import(pathToFileURL(require.resolve('wrangler')).href);
  const p = await wrangler.getPlatformProxy(estado === 'remoto' ? { configPath: configuracao, remoteBindings: true } : { configPath: configuracao, persist: { path: estado } });
  return { db: p.env.DB, fechar: () => p.dispose() };
}
// meta de uma resposta do D1, só com o que a medição usa.
export const metaDe = (m = {}) => ({ rows_read: m.rows_read ?? null, rows_written: m.rows_written ?? null, duration: m.duration ?? null,
  sql_duration_ms: m.timings?.sql_duration_ms ?? null, served_by_region: m.served_by_region ?? null, served_by_primary: m.served_by_primary ?? null, size_after: m.size_after ?? null, total_attempts: m.total_attempts ?? null });
