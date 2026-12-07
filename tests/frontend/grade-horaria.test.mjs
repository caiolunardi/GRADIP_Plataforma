// Grade horária (B11): regras puras compartilhadas e telas, sem rede.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../shared/grade-horaria/regras.mjs';
import { renderGh, renderQuadro, rascunhoDe, dadosDaFicha, problemasDoRascunho, MENSAGENS, PAPEL_DA_ROTA } from '../../src/modules/grade-horaria.js';

const h = (dia, ini, fim) => ({ dia, inicio: R.minutos(ini), fim: R.minutos(fim) });
const base = { modalidade: 'TEORICA', grupo: 'PSA', departamento: 'PSA', ministrantes: [], vagas: { psicologia: null, fora: null, intercambistas: null, sessenta: null }, versao: 1, versao_departamental: 1 };
const OB = { ...base, id: 'ob', codigo: 'PSA9001', nome: 'Obrigatória', tipo: 'OBRIGATORIA', tipo_psicologo: 'OBRIGATORIA', periodo_psicologo: 2, creditos_aula: 4, oferta: 'OFERECIDA', encontros: [h(2, '08:00', '12:00')], vagas: { ...base.vagas, psicologia: 70 } };
const LIC = { ...base, id: 'lic', codigo: 'PSA9201', nome: 'Só Licenciatura', tipo: 'OBRIGATORIA', tipo_psicologo: null, periodo_psicologo: null, creditos_aula: 2, oferta: 'OFERECIDA', encontros: [h(4, '08:00', '10:00')] };
const OP = { ...base, id: 'op', codigo: 'PSA9101', nome: 'Eletiva', tipo: 'ELETIVA', tipo_psicologo: 'ELETIVA', periodo_psicologo: 2, creditos_aula: 4, oferta: null, encontros: [] };
const OP6 = { ...OP, id: 'op6', codigo: 'PSA9102', periodo_psicologo: 6, creditos_aula: 2 };
const TODAS = [OB, LIC, OP, OP6];
const codigos = (l) => l.map((x) => x.codigo);

test('janelas, reserva de segunda e soma dos créditos-aula (§9.1, §9.9, §9.11)', () => {
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [h(3, '07:30', '11:30')], TODAS)), ['FORA_DA_JANELA']);
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [h(3, '10:00', '14:00')], TODAS)), ['FORA_DA_JANELA']);
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [h(1, '14:00', '18:00')], TODAS)), ['SEGUNDA_RESERVADA']);
  assert.deepEqual(R.problemasDoHorario(OP, [h(1, '14:00', '18:00')], TODAS, { excecaoCg: true }), []);
  assert.deepEqual(R.problemasDoHorario(OP, [h(1, '08:00', '12:00')], TODAS), []); // segunda de manhã é livre
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [h(3, '14:00', '17:00')], TODAS)), ['DURACAO_DIFERENTE']);
  assert.deepEqual(codigos(R.problemasDoHorario({ ...OP, creditos_aula: null }, [h(3, '14:00', '17:00')], TODAS)), ['SEM_CREDITOS_AULA']);
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [], TODAS)), ['SEM_HORARIO']);
});

test('conflito por encontro só com obrigatória do Psicólogo do mesmo semestre ideal (§9.1, §9.3)', () => {
  const r = R.problemasDoHorario(OP, [h(3, '14:00', '16:00'), h(2, '10:00', '12:00')], TODAS);
  assert.deepEqual(codigos(r), ['CONFLITO_OBRIGATORIA']);
  assert.equal(r[0].encontro, 1);
  assert.equal(r[0].obrigatoria.codigo, 'PSA9001');
  assert.match(r[0].mensagem, /Ter.*08:00–12:00/);
  assert.deepEqual(R.problemasDoHorario(OP, [h(3, '14:00', '16:00'), h(5, '14:00', '16:00')], TODAS), []);
  assert.deepEqual(R.problemasDoHorario(OP6, [h(2, '08:00', '10:00')], TODAS), [], 'outro semestre ideal');
  assert.deepEqual(R.problemasDoHorario(OP, [h(4, '08:00', '12:00')], TODAS), [], 'obrigatória só da Licenciatura não bloqueia');
  assert.deepEqual(codigos(R.problemasDoHorario(OP, [h(3, '14:00', '16:00'), h(3, '15:00', '17:00')], TODAS)), ['ENCONTROS_SOBREPOSTOS']);
});

test('pendências por turma no formato pedido (§9.4, §9.6, §9.10)', () => {
  assert.deepEqual(R.pendenciasDaTurma(OB), ['Falta informar o ministrante']);
  assert.deepEqual(R.pendenciasDaTurma(OP), ['Falta responder se será oferecida']);
  assert.deepEqual(R.pendenciasDaTurma({ ...OP, oferta: 'NAO_OFERECIDA' }), ['Falta justificar a não oferta']);
  const com = { ...OP, oferta: 'OFERECIDA', ministrantes: [{ pessoa_id: 'p', departamento_id: 'd' }], encontros: [h(3, '08:00', '12:00')], vagas: { psicologia: 10, fora: 2, intercambistas: 1, sessenta: null } };
  assert.deepEqual(R.pendenciasDaTurma(com, TODAS), ['Faltam vagas para 60+']);
  assert.deepEqual(R.pendenciasDaTurma({ ...com, vagas_conforme_anterior: true }, TODAS), []);
  assert.match(R.pendenciasDaTurma({ ...com, vagas: { psicologia: 0, fora: 0, intercambistas: 0, sessenta: 0 } }, TODAS)[0], /sem nenhuma vaga/);
  assert.deepEqual(R.pendenciasDaTurma({ ...OP, grupo: 'INTER', oferta: 'OFERECIDA' }), [], '470 sem ministrante é da Graduação');
  assert.deepEqual(R.pendenciasDaTurma({ ...OB, modalidade: 'PRATICA' }), [], 'prática fica fora');
});

test('470: aval de cada departamento; depois de mudança basta o aval do atual (§9.10)', () => {
  const t = { ...OP, grupo: 'INTER', versao_departamental: 3, ministrantes: [{ departamento_id: 'A' }, { departamento_id: 'B' }, { departamento_id: 'A' }] };
  assert.deepEqual(R.departamentosDaTurma(t), ['A', 'B']);
  assert.equal(R.situacao470(t, [{ turma_id: 'op', departamento_id: 'A', versao_departamental: 2 }]).pronta, false);
  assert.equal(R.situacao470(t, [{ turma_id: 'op', departamento_id: 'A', versao_departamental: 2 }, { turma_id: 'op', departamento_id: 'B', versao_departamental: 2 }]).pronta, false);
  assert.equal(R.situacao470(t, [{ turma_id: 'op', departamento_id: 'A', versao_departamental: 2 }, { turma_id: 'op', departamento_id: 'B', versao_departamental: 3 }]).pronta, true);
  assert.equal(R.conferidaPor(t, 'B'), true);
  assert.equal(R.conferidaPor(OB, 'B'), false);
});

test('sugestões respeitam janelas, reserva e obrigatórias; ordenam pela sobreposição com optativas (§9.8)', () => {
  const outra = { ...OP6, oferta: 'OFERECIDA', encontros: [h(3, '08:00', '10:00')] };
  const l = R.sugestoes(OP, [...TODAS, outra], { dia: 3 });
  assert.ok(l.length > 0);
  assert.ok(l.every((x) => x.dia === 3 && R.dentroDaJanela(x) && x.fim - x.inicio === 240));
  assert.equal(l.at(-1).optativas, 1);
  assert.ok(R.sugestoes(OP, TODAS, { dia: 2 }).every((x) => !R.cruzam(x, OB.encontros[0])));
  assert.ok(R.sugestoes(OP, TODAS, { dia: 1 }).every((x) => x.fim <= 720));
  assert.ok(R.sugestoes(OP, TODAS, { aPartirDe: R.minutos('14:00') }).every((x) => x.inicio >= 840));
});

test('entrada validada igual no navegador e no Worker', () => {
  assert.deepEqual(R.lerEncontros([h(5, '08:00', '10:00'), h(2, '08:00', '10:00')]).map((e) => e.dia), [2, 5]);
  assert.equal(R.lerEncontros([{ dia: 6, inicio: 480, fim: 600 }]), null);
  assert.equal(R.lerEncontros([{ dia: 1, inicio: 480, fim: 600, sala: 'x' }]), null);
  assert.equal(R.lerEncontros(Array(6).fill(h(2, '08:00', '09:00'))), null);
  assert.deepEqual(R.lerVagas({ psicologia: 10, fora: '' }), { psicologia: 10, fora: null, intercambistas: null, sessenta: null });
  assert.equal(R.lerVagas({ psicologia: -1 }), null);
  assert.equal(R.lerVagas({ outros: 1 }), null);
});

test('telas: rotas, quadro mínimo, ficha preserva o rascunho e monta a entrada certa', () => {
  assert.deepEqual(PAPEL_DA_ROTA, { 'fluxo-grade-docente': 'docente', 'fluxo-grade': 'secretaria', 'fluxo-grade-consolidacao': 'graduacao' });
  const quadro = renderQuadro([{ ...OB }, { ...OP6, oferta: 'OFERECIDA', encontros: [h(3, '08:00', '10:00')] }], { semestre: '2' });
  assert.match(quadro, /PSA9001/); assert.doesNotMatch(quadro, /PSA9102/);
  const dados = { ciclo: { id: 'c', ano: 2027, semestre: 2, situacao: 'LIBERADO', prazo_envio: '2027-03-21T02:59:59.999Z' }, departamento: { id: 'd', sigla: 'PSA' }, turmas: [{ ...OB, pendencias: [] }, { ...OP, ministro: true, pendencias: ['Falta responder se será oferecida'] }], quadro: [OB], enviado: false };
  const r = { ...rascunhoDe(OP), oferta: 'OFERECIDA', encontros: [h(2, '10:00', '12:00'), h(3, '14:00', '16:00')] };
  const s = { dados, aberta: 'op', rascunho: r };
  const html = renderGh(s, 'docente');
  assert.match(html, /cruza a obrigatória PSA9001/);
  assert.match(html, /data-gh="salvar" disabled/);
  assert.match(html, /Vou ministrar|Não vou ministrar/);
  assert.equal(problemasDoRascunho(OP, { ...r, encontros: [h(3, '14:00', '16:00'), h(5, '14:00', '16:00')] }, dados.turmas, 'docente').length, 0);
  // Não oferta não manda horário nem vagas; a marcação manda vagas vazias.
  assert.deepEqual(dadosDaFicha(OP, { ...r, oferta: 'NAO_OFERECIDA', justificativa: 'x' }, 'docente'), { turma_id: 'op', versao: 1, oferta: 'NAO_OFERECIDA', justificativa: 'x' });
  const conforme = dadosDaFicha(OP, { ...r, conforme: true }, 'secretaria');
  assert.equal(conforme.vagas, null); assert.equal(conforme.vagas_conforme_anterior, true);
  // Obrigatória: docente/secretaria não mandam horário nem vagas.
  assert.deepEqual(dadosDaFicha(OB, rascunhoDe(OB), 'secretaria'), { turma_id: 'ob', versao: 1 });
  assert.ok(Array.isArray(dadosDaFicha(OB, rascunhoDe(OB), 'graduacao').encontros));
  // Conflito de versão: o rascunho fica na tela com o aviso.
  const conflito = renderGh({ ...s, conflito: true, erro: MENSAGENS.VERSAO_SUPERADA }, 'docente');
  assert.match(conflito, /O que você digitou foi mantido/); assert.match(conflito, /Versão atual gravada/);
  for (const k of ['ENTREGA_JA_ENVIADA', 'GRADE_ALTERADA', 'PRAZO_ENCERRADO', 'CONFLITO_OBRIGATORIA', 'SEGUNDA_RESERVADA']) assert.ok(MENSAGENS[k]);
});

test('secretaria: encaminhamento só sem pendências; depois só consulta', () => {
  const dados = { ciclo: { id: 'c', ano: 2027, semestre: 2, situacao: 'LIBERADO' }, departamento: { id: 'd', sigla: 'PSA' }, docentes: [], quadro: [], assinatura: 'a'.repeat(64),
    turmas: [{ ...OB, conferida_por_mim: true, pendencias: ['Falta informar o ministrante'] }] };
  assert.match(renderGh({ dados }, 'secretaria'), /data-gh="preparar-envio" disabled/);
  dados.turmas[0].pendencias = [];
  assert.match(renderGh({ dados }, 'secretaria'), /data-gh="preparar-envio" >/);
  dados.entrega = { enviada_em: '2027-03-05T12:00:00Z', enviada_por: 'Pessoa' };
  const html = renderGh({ dados }, 'secretaria');
  assert.match(html, /somente para consulta/); assert.doesNotMatch(html, /preparar-envio/); assert.doesNotMatch(html, /Incluir ministrante/);
});
