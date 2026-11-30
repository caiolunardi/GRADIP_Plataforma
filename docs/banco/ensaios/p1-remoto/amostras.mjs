// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): confere a
// leitura (tt.mjs) contra as saídas de exemplo da página oficial do Time
// Travel (lida em 16/11/2026, atualizada em 06/11/2026) e contra o formato
// --json do Wrangler 4.162.0 (o objeto da API, com bookmark e
// previous_bookmark). No modo local é o que dá para testar do Time Travel.
import { lerBookmark, lerRestauracao } from './tt.mjs';

const INFO = `🚧 Time Traveling...
⚠ The current bookmark is '00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683'
⚡ To restore to this specific bookmark, run:
 \`wrangler d1 time-travel restore YOUR_DATABASE --bookmark=00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683\``;
const RESTORE = `🚧 Restoring database YOUR_DATABASE from bookmark 00000080-ffffffff-00004c60-390376cb1c4dd679b74a19d19f5ca5be
⚠ This will overwrite all data in database YOUR_DATABASE.
In-flight queries and transactions will be cancelled.
✔ OK to proceed (y/N) … yes
⚡ Time travel in progress...
✅ Database YOUR_DATABASE restored back to bookmark 00000080-ffffffff-00004c60-390376cb1c4dd679b74a19d19f5ca5be
↩ To undo this operation, you can restore to the previous bookmark: 00000085-ffffffff-00004c6d-2510c8b03a2eb2c48b2422bb3b33fad5`;
const JSON_INFO = JSON.stringify({ bookmark: '00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683' }, null, 2);
const JSON_RESTORE = JSON.stringify({ bookmark: '00000080-ffffffff-00004c60-390376cb1c4dd679b74a19d19f5ca5be', previous_bookmark: '00000085-ffffffff-00004c6d-2510c8b03a2eb2c48b2422bb3b33fad5' }, null, 2);
const casos = [
  ['info em texto', lerBookmark(INFO), '00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683'],
  ['info em json', lerBookmark(JSON_INFO), '00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683'],
  ['restore em texto: desfazer', lerRestauracao(RESTORE).desfazer, '00000085-ffffffff-00004c6d-2510c8b03a2eb2c48b2422bb3b33fad5'],
  ['restore em json: desfazer', lerRestauracao(JSON_RESTORE).desfazer, '00000085-ffffffff-00004c6d-2510c8b03a2eb2c48b2422bb3b33fad5'],
  ['restore em json: restaurado para', lerRestauracao(JSON_RESTORE).restaurado_para, '00000080-ffffffff-00004c60-390376cb1c4dd679b74a19d19f5ca5be'],
];
for (const [caso, lido, esperado] of casos) console.log(JSON.stringify({ caso, lido, ok: lido === esperado }));
console.log(JSON.stringify({ resumo_amostras: { casos: casos.length, ok: casos.every(([, l, e]) => l === e) } }));
