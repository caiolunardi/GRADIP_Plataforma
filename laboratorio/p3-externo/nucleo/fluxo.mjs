// Fluxo comum dos lotes: guardas -> diagnóstico -> backup -> recurso ->
// execução -> conferência -> limpeza (finally). Retomável pelo jornal.
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { falhar, motivoDe } from './erros.mjs';
import { abrirJornal } from './jornal.mjs';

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

export async function rodarLote({ lote, config, dir, d1, ambiente = {}, informar = () => {}, apenasConferir = false }) {
  if (!d1) falhar('D1_AUSENTE');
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
    j.encerrar(saida.situacao);
    writeFileSync(join(dir, `resultado-t${j.tentativa}.json`), JSON.stringify(saida, null, 2) + '\n', { mode: 0o600 });
  }
  return saida;
}
