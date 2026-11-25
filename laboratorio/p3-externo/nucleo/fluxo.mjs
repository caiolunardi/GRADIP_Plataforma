// Fluxo comum dos lotes: guardas -> diagnóstico -> backup -> recurso ->
// execução -> conferência -> limpeza (finally). Retomável pelo jornal.
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { falhar, motivoDe } from './erros.mjs';
import { abrirJornal } from './jornal.mjs';
import { somenteLeitura } from './d1.mjs';

const sha = (t) => createHash('sha256').update(t).digest('hex');

// Plano sem efeito: nenhuma chamada a D1, HTTP ou Google.
export function planoDoLote(lote, config, plano = lote.novoPlano(config)) {
  lote.validarPlano(plano, config);
  return {
    lote: lote.id, modo: 'PLANO', efeitos: 0, criterios: lote.criterios,
    casos: lote.casos(plano).map((c) => ({ criterio: c.criterio, metodo_prova: c.metodo_prova, passo_externo: c.passo_externo ?? null })),
    sql: { fixture_sha256: sha(lote.fixture(plano)), limpeza_sha256: sha(lote.limpeza(plano)), estado_sha256: sha(lote.consultaEstado(plano)) },
    passos_externos: lote.passosExternos(plano),
  };
}

// Veredito geral. PASS só se: conferência concluída, sem erro original nem de
// limpeza, limpeza confirmada ou não necessária, todo critério do lote com um
// caso, e todo caso executado com status de sucesso. Qualquer FALHA, ERRO,
// status desconhecido, caso ausente ou pendência (inclusive passo externo e
// evidência externa ainda não anexada) dá FAIL. Roteiros não automatizados e
// itens opcionais sem recurso não contam como PASS: ficam listados à parte.
const SUCESSO = new Set(['LOCAL_OK', 'PROPOSTA_DE_FECHO']);
const NAO_EXECUTADO = new Set(['NAO_EXECUTADO_ROTEIRO', 'NAO_EXECUTADO_SEM_RECURSO']);
export function veredito(s, criterios) {
  const motivos = [];
  if (s.erro_original) motivos.push(`ERRO:${s.erro_original}`);
  if (s.erro_limpeza || s.limpeza === 'FALHOU') motivos.push(`LIMPEZA:${s.erro_limpeza ?? 'FALHOU'}`);
  if (s.situacao !== 'CONFERIDA') motivos.push(`SITUACAO:${s.situacao ?? 'INDEFINIDA'}`);
  if (!['CONFIRMADA', 'NAO_NECESSARIA'].includes(s.limpeza) && s.situacao === 'CONFERIDA') motivos.push(`LIMPEZA:${s.limpeza}`);
  const nao_executados = [];
  let executados = 0;
  if (s.situacao === 'CONFERIDA') {
    if (!Array.isArray(s.casos) || s.casos.length === 0) motivos.push('SEM_CASOS');
    else {
      for (const c of s.casos) {
        if (!c || typeof c.criterio !== 'string' || typeof c.status !== 'string') { motivos.push('CASO_MALFORMADO'); continue; }
        if (NAO_EXECUTADO.has(c.status)) { nao_executados.push(`${c.criterio}:${c.status}`); continue; }
        executados++;
        if (!SUCESSO.has(c.status)) motivos.push(`${c.criterio}:${c.status}`);
      }
      const presentes = new Set(s.casos.map((c) => c?.criterio));
      for (const k of criterios ?? []) if (!presentes.has(k)) motivos.push(`CASO_AUSENTE:${k}`);
      if (executados === 0) motivos.push('NENHUM_CASO_EXECUTADO');
    }
  }
  return { resultado_geral: motivos.length ? 'FAIL' : 'PASS', motivos_fail: motivos, casos_executados: executados, nao_executados };
}
// Exit code do CLI: 0 só para PLANO ou PASS; 3 parado em passo externo; 2 FAIL.
export function codigoDeSaida(r) {
  if (r?.modo === 'PLANO') return 0;
  if (r?.resultado_geral === 'PASS' && !r.erro_original && !r.erro_limpeza) return 0;
  return r?.situacao === 'AGUARDANDO_PASSO_EXTERNO' ? 3 : 2;
}

export async function rodarLote({ lote, config, dir, d1: d1Dado, ambiente = {}, informar = () => {}, apenasConferir = false }) {
  if (!d1Dado) falhar('D1_AUSENTE');
  // Modo consulta: o fluxo só enxerga a visão somente leitura (sem aplicar,
  // marcador ou exportar); qualquer SQL mutante é recusado no adaptador.
  const d1 = apenasConferir ? somenteLeitura(d1Dado) : d1Dado;
  const j = abrirJornal(dir, lote.id, () => lote.novoPlano(config));
  const plano = lote.validarPlano(j.plano, config);
  const saida = { lote: lote.id, metodo_d1: d1.metodo, tentativa: j.tentativa, casos: null, situacao: null, erro_original: null, erro_limpeza: null, limpeza: 'NAO_NECESSARIA' };
  let carregada = false, limpar = false;
  const estado = async () => lote.avaliarEstado((await d1.consultar(lote.consultaEstado(plano), 'estado'))[0], plano);
  try {
    j.registrar('guardas', 'OK', { metodo_d1: d1.metodo, provas: ambiente.provas ?? 'LOCAL_SEM_ALVO_REAL' });
    let e = await estado();
    j.registrar('diagnostico', 'OK', { estado: e });
    if (e === 'ENCERRADA' && !apenasConferir) falhar('PLANO_JA_ENCERRADO_USE_NOVA_PASTA');
    if (apenasConferir && e === 'VAZIO') falhar('CONFERENCIA_EXIGE_FIXTURE_EXISTENTE');
    if (e === 'VAZIO') {
      informar('Salvando marcador e backup antes da escrita...');
      const m = await d1.marcador();
      writeFileSync(join(dir, `bookmark-t${j.tentativa}.privado.json`), JSON.stringify(m) + '\n', { mode: 0o600 });
      const b = await d1.exportar(join(dir, `backup-t${j.tentativa}.privado.${m.local ? 'json' : 'sql'}`));
      j.registrar('backup', 'OK', { bookmark: 'REGISTRADO', bytes: b.bytes, sha256: b.sha256 });
      if (ambiente.antesDaEscrita) await ambiente.antesDaEscrita();
      if ((await estado()) !== 'VAZIO') falhar('ESTADO_MUDOU_ANTES_DA_CARGA');
      limpar = true;
      const r = await d1.aplicar(lote.fixture(plano), 'recurso');
      e = await estado();
      if (e !== 'CARREGADA') falhar('FIXTURE_NAO_CONFIRMADA');
      carregada = true;
      j.registrar('recurso', 'OK', { instrucoes: r.instrucoes });
    } else if (e === 'CARREGADA') { carregada = true; limpar = !apenasConferir; j.registrar('recurso', 'OK', { reaproveitado: true }); }
    if (!apenasConferir && e === 'CARREGADA') {
      const obs = await lote.executar({ plano, config, d1, informar, dir, ...ambiente });
      j.registrar('execucao', obs.pendente ? 'PENDENTE' : 'OK', { resumo: obs.resumo ?? null, pendente: obs.pendente ?? null });
      if (obs.pendente) { saida.situacao = 'AGUARDANDO_PASSO_EXTERNO'; saida.pendente = obs.pendente; limpar = false; return saida; }
      saida.observacoes = obs.resumo ?? null;
      ambiente.observacoes = obs;
    }
    const linhas = [];
    for (const [i, sql] of lote.consultasFecho(plano).entries()) linhas.push((await d1.consultar(sql, `fecho-${i + 1}`))[0] ?? null);
    saida.casos = lote.avaliarFecho(linhas, { metodo_d1: d1.metodo, observacoes: ambiente.observacoes ?? null, local: d1.metodo !== 'SQL_REMOTO_WRANGLER', plano });
    j.registrar('conferencia', 'OK', { casos: saida.casos.map((c) => ({ criterio: c.criterio, status: c.status })) });
    saida.situacao = 'CONFERIDA';
  } catch (err) {
    saida.erro_original = motivoDe(err); saida.situacao = 'INTERROMPIDA';
    j.registrar(carregada ? 'execucao' : 'recurso', 'FALHA', { motivo: saida.erro_original });
  } finally {
    if (limpar) {
      try {
        await d1.aplicar(lote.limpeza(plano), 'limpeza');
        if (!lote.avaliarLimpeza((await d1.consultar(lote.consultaLimpeza(plano), 'limpeza-conferir'))[0])) falhar('LIMPEZA_NAO_CONFIRMADA');
        saida.limpeza = 'CONFIRMADA'; j.registrar('limpeza', 'OK');
      } catch (err) { saida.erro_limpeza = motivoDe(err); saida.limpeza = 'FALHOU'; j.registrar('limpeza', 'FALHA', { motivo: saida.erro_limpeza }); }
    } else if (saida.situacao === 'AGUARDANDO_PASSO_EXTERNO') saida.limpeza = 'ADIADA_ATE_O_PASSO_EXTERNO';
    Object.assign(saida, veredito(saida, lote.criterios));
    j.encerrar(`${saida.situacao}/${saida.resultado_geral}`);
    writeFileSync(join(dir, `resultado-t${j.tentativa}.json`), JSON.stringify(saida, null, 2) + '\n', { mode: 0o600 });
  }
  return saida;
}
