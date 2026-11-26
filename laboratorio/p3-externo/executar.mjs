#!/usr/bin/env node
// Executor dos lotes externos B1, B4, B5 e LA (laboratório; nunca no produto).
// Padrão: PLANO (sem D1, sem HTTP, sem Google). Escrita só com --executar,
// config real fora do Git, prova privada conferida, preflight e catálogo.
//   node executar.mjs --config <config.json> --lote B1|B4|B5|LA [--executar]
//        [--confirmar PASSO]... [--apenas-conferir]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { carregarConfig, exigirConfigDoLote } from './nucleo/config.mjs';
import { autorizar, reconferirAlvo, conferirCatalogo } from './nucleo/guardas.mjs';
import { d1Remoto, somenteLeitura } from './nucleo/d1.mjs';
import { planoDoLote, rodarLote, codigoDeSaida } from './nucleo/fluxo.mjs';
import { falhar, motivoDe } from './nucleo/erros.mjs';
import * as B1 from './lotes/b1.mjs';
import * as B4 from './lotes/b4.mjs';
import * as B5 from './lotes/b5.mjs';
import * as LA from './lotes/la.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const LOTES = { B1, B4, B5, LA };

export function lerArgs(argv) {
  const a = { executar: false, confirmar: [], apenasConferir: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--config') a.config = argv[++i];
    else if (k === '--lote') a.lote = argv[++i];
    else if (k === '--executar') a.executar = true;
    else if (k === '--apenas-conferir') a.apenasConferir = true;
    else if (k === '--confirmar') a.confirmar.push(argv[++i]);
    else falhar('ARGUMENTO_DESCONHECIDO');
  }
  if (!LOTES[a.lote]) falhar('LOTE_DESCONHECIDO');
  return a;
}

// Preflight original (somente leitura) do pacote banco-p3-20261123.
// Carregado só quando a guarda chega nele (depois das recusas baratas).
function preflightOriginal(config) {
  return async () => {
    const arq = join(AQUI, '..', '..', 'docs', 'auditorias', 'banco-p3-20261123', 'conferir_preflight.mjs');
    if (!existsSync(arq)) falhar('CONFERENCIA_DE_PREFLIGHT_AUSENTE');
    const { conferir } = await import(pathToFileURL(arq).href);
    return conferir({ preparo: config.prova_privada.preparo, provaP2: config.prova_privada.prova_p2, ferramentas: config.ferramentas_wrangler });
  };
}

// Ambiente do host: HTTP ao Worker de homologação e relógio do D1.
function ambienteHost(config, d1) {
  return {
    http: async (metodo, caminho, { cookie, corpo } = {}) => {
      const r = await fetch(new URL(caminho, config.alvo.worker_url), { method: metodo, redirect: 'error',
        headers: { origin: config.alvo.origem_equipe, 'x-gradip-requisicao': '1', ...(cookie ? { cookie } : {}), ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}) },
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined });
      const t = await r.text();
      let c = null; try { c = t ? JSON.parse(t) : null; } catch { c = null; }
      return { status: r.status, corpo: c };
    },
    agora: () => d1.agora(),
    dormir: (ms) => new Promise((ok) => { const t0 = Date.now(); const iv = setInterval(() => console.error(`[ativo] aguardando ${Math.round((ms - (Date.now() - t0)) / 1000)} s`), 60000); setTimeout(() => { clearInterval(iv); ok(); }, ms); }),
  };
}

export async function principal(argv, { conferirPreflight, chamar, informar = (m) => console.error(m) } = {}) {
  const a = lerArgs(argv);
  const config = carregarConfig(a.config);
  const lote = LOTES[a.lote];
  exigirConfigDoLote(config, a.lote);
  if (!a.executar) return planoDoLote(lote, config);
  const pre = conferirPreflight ?? preflightOriginal(config);
  const dir = join(config.saidas, a.lote);
  // Leitura: autorização própria, consumida pelo adaptador de leitura.
  const leitura = await autorizar({ config, lote: a.lote, executar: true, nivel: 'LEITURA', conferirPreflight: pre });
  // Nenhum efeito local (nem pasta de saídas) antes das guardas.
  mkdirSync(dir, { recursive: true });
  const d1Leitura = await d1Remoto({ config, lote: a.lote, autorizacao: leitura, saidas: join(dir, 'wrangler-leitura'), chamar });
  // Modo consulta: nenhuma autorização de escrita é emitida; o fluxo recebe
  // só a visão somente leitura do adaptador de leitura.
  if (a.apenasConferir) {
    return rodarLote({ lote, config, dir, d1: somenteLeitura(d1Leitura), ambiente: { provas: leitura.provas }, informar, apenasConferir: true });
  }
  // Escrita: emitida só depois do catálogo lido do MESMO alvo pelo adaptador de leitura.
  const escrita = await autorizar({ config, lote: a.lote, executar: true, nivel: 'ESCRITA', conferirPreflight: pre, d1Leitura });
  const d1 = await d1Remoto({ config, lote: a.lote, autorizacao: escrita, saidas: join(dir, 'wrangler'), chamar });
  const arqConf = join(dir, 'confirmacoes.json');
  const confirmados = new Set([...(existsSync(arqConf) ? JSON.parse(readFileSync(arqConf, 'utf8')) : []), ...a.confirmar]);
  writeFileSync(arqConf, JSON.stringify([...confirmados]) + '\n', { mode: 0o600 });
  const ambiente = { ...ambienteHost(config, d1), confirmados, provas: escrita.provas,
    // Reconfere produto, fontes e prova imediatamente antes da carga; se o
    // digest do alvo mudou, a autorização é revogada e aplicar() recusa.
    antesDaEscrita: async () => { await reconferirAlvo(escrita, config); await conferirCatalogo(d1, config.produto.checkout); } };
  return rodarLote({ lote, config, dir, d1, ambiente, informar, apenasConferir: false });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal(process.argv.slice(2)).then((r) => { console.log(JSON.stringify(r, null, 2)); process.exitCode = codigoDeSaida(r); })
    .catch((e) => { console.log(JSON.stringify({ recusa: motivoDe(e) })); process.exitCode = 1; });
}
