// Preflight da 0042 (pacote P3, mandato 10, achado P3-NB-02): só leitura.
// A 0042 exige reserva_id em toda tarefa EM_EXECUCAO; num banco do P2 com
// tarefa reservada ela falha. O preflight diz o que fazer antes de aplicar
// as migrations do P3 (0041 em diante):
//   OK          (saída 0) nenhuma tarefa EM_EXECUCAO: aplicar as migrations
//               pendentes, da 0041 em diante.
//   JA_APLICADA (saída 0) a 0042 já está registrada: nada a fazer aqui.
//   PARADA      (saída 3) há reserva vigente: parar o adaptador, esperar o
//               fim da última reserva (ultima_reserva_ate) e rodar de novo.
//               Nunca encurtar a reserva nem apagar a tentativa.
//   TRATAR      (saída 4) só reservas vencidas: rodar p3_reservas_antigas.sql
//               e rodar o preflight de novo (deve dar OK).
//   RECUSADO    (saída 2) a leitura não é válida (envelope sem success: true,
//               mais de um envelope ou linha, campo ausente, a mais ou de
//               outro tipo, contagens ou instantes incoerentes, arquivo
//               vazio): não aplicar nada e repetir a consulta (mandato 11).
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
import { lerEnvelope } from '../ferramentas/migracoes.mjs';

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

// Leitura estrita (P3-NB-02, mandato 11): a mesma do R-05
// (migracoes.mjs, lerEnvelope): um envelope só, com success: true, e uma
// linha só, com exatamente os campos da consulta, nos tipos certos e
// coerentes entre si. Qualquer outra coisa é RECUSADO (saída 2): nada de
// valor inventado para dado ausente.
const CAMPOS = ['tem_0042', 'em_execucao', 'vigentes', 'vencidas', 'emails', 'ultima_reserva_ate', 'tratamento_registrado', 'agora'];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const contagem = (v) => Number.isSafeInteger(v) && v >= 0;
const instante = (v) => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));

// O motivo da recusa da linha, ou null se ela é válida.
export function conferirLinha(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return 'LINHA_FORA_DO_FORMATO';
  const chaves = Object.keys(r).sort();
  const faltam = CAMPOS.filter((k) => !(k in r));
  if (faltam.length) return `CAMPO_AUSENTE:${faltam.join(',')}`;
  const sobram = chaves.filter((k) => !CAMPOS.includes(k));
  if (sobram.length) return `CAMPO_INESPERADO:${sobram.join(',')}`;
  for (const k of ['em_execucao', 'vigentes', 'vencidas', 'emails']) if (!contagem(r[k])) return `TIPO_INVALIDO:${k}`;
  for (const k of ['tem_0042', 'tratamento_registrado']) if (r[k] !== 0 && r[k] !== 1) return `TIPO_INVALIDO:${k}`;
  if (!instante(r.agora)) return 'TIPO_INVALIDO:agora';
  if (r.ultima_reserva_ate !== null && !instante(r.ultima_reserva_ate)) return 'TIPO_INVALIDO:ultima_reserva_ate';
  if (r.vigentes + r.vencidas !== r.em_execucao) return 'INCOERENTE:em_execucao_diferente_de_vigentes_mais_vencidas';
  if (r.emails > r.em_execucao) return 'INCOERENTE:emails_acima_de_em_execucao';
  if ((r.em_execucao === 0) !== (r.ultima_reserva_ate === null)) return 'INCOERENTE:ultima_reserva_ate';
  if (r.em_execucao > 0) {
    const fim = Date.parse(r.ultima_reserva_ate); const agora = Date.parse(r.agora);
    if (r.vigentes > 0 && !(fim > agora)) return 'INCOERENTE:vigente_sem_reserva_futura';
    if (r.vigentes === 0 && fim > agora) return 'INCOERENTE:reserva_futura_sem_vigente';
  }
  return null;
}

const recusa = (motivo) => ({ situacao: 'RECUSADO', saida: 2, motivo, orientacao: `Leitura do preflight recusada (${motivo}). Não aplique a 0042 nem rode o tratamento: repita a consulta e confira a saída do Wrangler.` });

export function avaliar(r) {
  const motivo = conferirLinha(r);
  if (motivo) return recusa(motivo);
  const base = { ...r };
  if (r.tem_0042 === 1) return { ...base, situacao: 'JA_APLICADA', saida: 0, orientacao: 'A 0042 já está registrada; não há reserva antiga a tratar.' };
  if (r.vigentes > 0) return { ...base, situacao: 'PARADA', saida: 3, orientacao: `Há ${r.vigentes} reserva(s) vigente(s). Pare o adaptador (gatilho), espere passar ${r.ultima_reserva_ate} e rode o preflight de novo. Não aplique a 0042, não encurte reservas e não apague tentativas.` };
  if (r.vencidas > 0) return { ...base, situacao: 'TRATAR', saida: 4, orientacao: `Há ${r.vencidas} tarefa(s) EM_EXECUCAO com a reserva vencida (${r.emails} de e-mail, que ficarão ENVIO_INCERTO sem reenvio). Rode docs/banco/homologacao/p3_reservas_antigas.sql e o preflight de novo.` };
  return { ...base, situacao: 'OK', saida: 0, orientacao: 'Nenhuma tarefa EM_EXECUCAO: as migrations pendentes, da 0041 em diante, podem ser aplicadas.' };
}

// Do texto da saída `wrangler d1 execute --json` à avaliação.
export function avaliarSaida(texto) {
  const e = lerEnvelope(texto);
  if (!e.ok) return recusa(e.erro);
  if (e.linhas.length !== 1) return recusa(e.linhas.length === 0 ? 'SEM_LINHA' : 'MAIS_DE_UMA_LINHA');
  return avaliar(e.linhas[0]);
}

function local(pasta, env) {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const exigir = createRequire(join(process.env.WRANGLER_FERRAMENTAS || raiz, 'package.json'));
  const bin = join(dirname(exigir.resolve('wrangler/package.json')), 'bin', 'wrangler.js');
  const ambiente = Object.fromEntries(Object.entries({ ...process.env, WRANGLER_SEND_METRICS: 'false', DO_NOT_TRACK: '1', CI: '1' }).filter(([k]) => !k.startsWith('CLOUDFLARE_')));
  const args = [bin, 'd1', 'execute', 'BANCO', ...(env ? ['--env', env] : []), '--local', '--persist-to', pasta, '--config', join(raiz, 'wrangler.banco.jsonc'), '--json', '--command', CONSULTA];
  const r = spawnSync(process.execPath, args, { cwd: raiz, env: { ...ambiente, WRANGLER_LOG_PATH: join(pasta, 'logs-wrangler') }, encoding: 'utf8', timeout: 300000 });
  // Falha do Wrangler: a saída não é lida como liberação (vira RECUSADO).
  return r.status === 0 ? r.stdout : '';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  const valor = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (a.includes('--consulta')) { console.log(CONSULTA); process.exit(0); }
  let texto;
  if (valor('--local')) texto = local(valor('--local'), valor('--env'));
  else if (valor('--resultado')) { try { texto = readFileSync(valor('--resultado'), 'utf8'); } catch { texto = ''; } }
  else { console.error('Uso: p3_preflight.mjs --consulta | --local <pasta> [--env homologacao] | --resultado <arquivo.json>'); process.exit(2); }
  const v = avaliarSaida(texto);
  console.log(JSON.stringify(v, null, 2));
  process.exit(v.saida);
}
