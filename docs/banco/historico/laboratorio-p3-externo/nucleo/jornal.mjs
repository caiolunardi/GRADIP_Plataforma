// Jornal retomável por lote: plano fixo, tentativas numeradas e etapas
// recurso -> execução -> conferência -> limpeza. Nada é sobrescrito; uma
// tentativa nova só começa depois do diagnóstico do estado deixado.
import { readFileSync, writeFileSync, existsSync, mkdirSync, openSync, closeSync, unlinkSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { falhar } from './erros.mjs';
import { dentroDeGit } from './config.mjs';

export const ETAPAS = ['guardas', 'diagnostico', 'backup', 'recurso', 'execucao', 'conferencia', 'limpeza'];
const salvar = (p, v) => writeFileSync(p, JSON.stringify(v, null, 2) + '\n', { mode: 0o600 });
const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');

export function abrirJornal(dir, lote, criarPlano, { agora = () => new Date().toISOString() } = {}) {
  mkdirSync(dir, { recursive: true });
  if (dentroDeGit(realpathSync(dir))) falhar('SAIDAS_DENTRO_DE_GIT');
  let trava;
  try { trava = openSync(join(dir, 'jornal.lock'), 'wx', 0o600); } catch { falhar('LOTE_EM_EXECUCAO_OU_TRAVA_ANTIGA_DIAGNOSTICAR'); }
  const arqPlano = join(dir, 'plano.privado.json');
  const arqJornal = join(dir, 'jornal.json');
  let plano;
  if (existsSync(arqPlano)) plano = JSON.parse(readFileSync(arqPlano, 'utf8'));
  else { plano = criarPlano(); writeFileSync(arqPlano, JSON.stringify(plano, null, 2) + '\n', { mode: 0o600, flag: 'wx' }); }
  if (plano.lote !== lote) { closeSync(trava); unlinkSync(join(dir, 'jornal.lock')); falhar('PLANO_DE_OUTRO_LOTE'); }
  const j = existsSync(arqJornal) ? JSON.parse(readFileSync(arqJornal, 'utf8')) : { lote, plano_sha256: hash(plano), tentativas: [] };
  if (j.plano_sha256 !== hash(plano)) { closeSync(trava); unlinkSync(join(dir, 'jornal.lock')); falhar('PLANO_DIVERGENTE_NA_RETOMADA'); }
  const anterior = j.tentativas.at(-1) ?? null;
  const tentativa = { numero: j.tentativas.length + 1, inicio: agora(), etapas: [], fim: null, resultado: 'EM_CURSO', retomada_de: anterior?.numero ?? null };
  j.tentativas.push(tentativa); salvar(arqJornal, j);
  const feitas = (etapa) => j.tentativas.some((t) => t.etapas.some((e) => e.etapa === etapa && e.resultado === 'OK'));
  return {
    plano, tentativa: tentativa.numero, anterior,
    feita: feitas,
    registrar(etapa, resultado, dados = {}) {
      if (!ETAPAS.includes(etapa)) falhar('ETAPA_DESCONHECIDA');
      tentativa.etapas.push({ etapa, resultado, em: agora(), ...dados }); salvar(arqJornal, j);
    },
    encerrar(resultado) { tentativa.fim = agora(); tentativa.resultado = resultado; salvar(arqJornal, j); closeSync(trava); unlinkSync(join(dir, 'jornal.lock')); },
    dir,
  };
}
