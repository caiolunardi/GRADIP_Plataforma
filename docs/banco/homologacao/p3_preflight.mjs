// Preflight da 0042 (pacote P3, mandato 10, achado P3-NB-02): só leitura.
// A 0042 exige reserva_id em toda tarefa EM_EXECUCAO; num banco do P2 com
// tarefa reservada ela falha. O preflight diz o que fazer antes de aplicar
// 0041 a 0045:
//   OK          (saída 0) nenhuma tarefa EM_EXECUCAO: aplicar as migrations.
//   JA_APLICADA (saída 0) a 0042 já está registrada: nada a fazer aqui.
//   PARADA      (saída 3) há reserva vigente: parar o adaptador, esperar o
//               fim da última reserva (ultima_reserva_ate) e rodar de novo.
//               Nunca encurtar a reserva nem apagar a tentativa.
//   TRATAR      (saída 4) só reservas vencidas: rodar p3_reservas_antigas.sql
//               e rodar o preflight de novo (deve dar OK).
// Uso:
//   node docs/banco/homologacao/p3_preflight.mjs --consulta
//       imprime a consulta (para o wrangler d1 execute ... --json --command)
//   node docs/banco/homologacao/p3_preflight.mjs --local <pasta de estado> [--env homologacao]
//       roda a consulta no D1 local (ensaio deste PR)
//   node docs/banco/homologacao/p3_preflight.mjs --resultado <arquivo.json>
//       avalia a saída --json que o responsável gravou do D1 remoto (D-040);
//       este programa nunca chama o D1 remoto.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const EXECUCAO_TRATAMENTO = 'a0000000-0000-4000-8000-0000000000f2';
const AGORA = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const EM = "FROM int_tarefas WHERE estado = 'EM_EXECUCAO'";
export const CONSULTA = `SELECT (SELECT count(*) FROM sis_migracoes_registro WHERE nome = '0042_int_reserva_por_tentativa.sql') AS tem_0042,
 (SELECT count(*) ${EM}) AS em_execucao,
 (SELECT count(*) ${EM} AND reservada_ate > ${AGORA}) AS vigentes,
 (SELECT count(*) ${EM} AND reservada_ate <= ${AGORA}) AS vencidas,
 (SELECT count(*) ${EM} AND tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR') AS emails,
 (SELECT max(reservada_ate) ${EM}) AS ultima_reserva_ate,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id = '${EXECUCAO_TRATAMENTO}') AS tratamento_registrado,
 ${AGORA} AS agora`.replace(/\s*\n\s*/g, ' ');

export function avaliar(r) {
  const base = { ...r };
  if (r.tem_0042) return { ...base, situacao: 'JA_APLICADA', saida: 0, orientacao: 'A 0042 já está registrada; não há reserva antiga a tratar.' };
  if (r.vigentes > 0) return { ...base, situacao: 'PARADA', saida: 3, orientacao: `Há ${r.vigentes} reserva(s) vigente(s). Pare o adaptador (gatilho), espere passar ${r.ultima_reserva_ate} e rode o preflight de novo. Não aplique a 0042, não encurte reservas e não apague tentativas.` };
  if (r.vencidas > 0) return { ...base, situacao: 'TRATAR', saida: 4, orientacao: `Há ${r.vencidas} tarefa(s) EM_EXECUCAO com a reserva vencida (${r.emails} de e-mail, que ficarão ENVIO_INCERTO sem reenvio). Rode docs/banco/homologacao/p3_reservas_antigas.sql e o preflight de novo.` };
  return { ...base, situacao: 'OK', saida: 0, orientacao: 'Nenhuma tarefa EM_EXECUCAO: as migrations 0041 a 0045 podem ser aplicadas.' };
}

// A saída de `wrangler d1 execute --json`: [{ results: [linha], success }].
export function linhaDoResultado(json) {
  const r = Array.isArray(json) ? json[0] : json;
  const linha = r?.results?.[0];
  if (!linha || !('vigentes' in linha)) throw new Error('Resultado sem a linha do preflight.');
  return linha;
}

function local(pasta, env) {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const exigir = createRequire(join(process.env.WRANGLER_FERRAMENTAS || raiz, 'package.json'));
  const bin = join(dirname(exigir.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
  const ambiente = Object.fromEntries(Object.entries({ ...process.env, WRANGLER_SEND_METRICS: 'false', DO_NOT_TRACK: '1', CI: '1' }).filter(([k]) => !k.startsWith('CLOUDFLARE_')));
  const args = [bin, 'd1', 'execute', 'BANCO', ...(env ? ['--env', env] : []), '--local', '--persist-to', pasta, '--config', join(raiz, 'wrangler.banco.jsonc'), '--json', '--command', CONSULTA];
  const r = spawnSync(process.execPath, args, { cwd: raiz, env: { ...ambiente, WRANGLER_LOG_PATH: join(pasta, 'logs-wrangler') }, encoding: 'utf8', timeout: 300000 });
  if (r.status !== 0) throw new Error(`wrangler falhou (${r.status}): ${r.stderr || r.stdout}`);
  return JSON.parse(r.stdout);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  const valor = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (a.includes('--consulta')) { console.log(CONSULTA); process.exit(0); }
  let json;
  if (valor('--local')) json = local(valor('--local'), valor('--env'));
  else if (valor('--resultado')) json = JSON.parse(readFileSync(valor('--resultado'), 'utf8'));
  else { console.error('Uso: p3_preflight.mjs --consulta | --local <pasta> [--env homologacao] | --resultado <arquivo.json>'); process.exit(2); }
  const v = avaliar(linhaDoResultado(json));
  console.log(JSON.stringify(v, null, 2));
  process.exit(v.saida);
}
