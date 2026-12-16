import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seloComposto } from '../../shared/intercambio-selo.mjs';
import { partesConfirmacao, textoResultado, chaveDisciplina, limparLivre, saudacao, TEXTOS_ALUNO, MOTIVOS_ALUNO, mensagemAluno, assuntoConfirmacao, assuntoResultado } from '../../shared/intercambio-texto.mjs';
import { renderPage } from '../../src/pages/render.js';
import { byId } from '../../src/modules/catalog.js';
import { renderMix } from '../../src/modules/intercambio.js';

test('saudação nas faixas confirmadas em 06/12/2026, hora de São Paulo', () => {
  const em = (iso) => saudacao(Date.parse(iso));
  assert.deepEqual(em('2026-06-15T03:00:00.000Z'), ['Bom dia', 'Good morning'], '0h');
  assert.deepEqual(em('2026-06-15T14:59:00.000Z'), ['Bom dia', 'Good morning'], '11h59');
  assert.deepEqual(em('2026-06-15T15:00:00.000Z'), ['Boa tarde', 'Good afternoon'], '12h');
  assert.deepEqual(em('2026-06-15T20:59:00.000Z'), ['Boa tarde', 'Good afternoon'], '17h59');
  assert.deepEqual(em('2026-06-15T21:00:00.000Z'), ['Boa noite', 'Good evening'], '18h');
  assert.deepEqual(em('2026-06-16T02:59:00.000Z'), ['Boa noite', 'Good evening'], '23h59');
});

const acento = /[áàâãéêíóôõúç]/i;
const soPortugues = /\b(turma|disciplina|matrícula|protocolo|observações|enviar|aluno|período|já|não)\b/i;
function exigirIngles(id, item) {
  assert.equal(typeof item.pt, 'string', id);
  assert.equal(typeof item.en, 'string', id);
  assert.ok(item.pt.trim() && item.en.trim(), id);
  assert.notEqual(item.pt.trim(), item.en.trim(), id);
  assert.doesNotMatch(item.en, acento, id);
  assert.doesNotMatch(item.en, soPortugues, id);
}
function metadeIngles(texto) {
  const corte = texto.indexOf('------------------------------');
  assert.ok(corte > 0, texto);
  return texto.slice(corte);
}

test('textos e motivos do aluno têm inglês', () => {
  for (const [id, item] of Object.entries(TEXTOS_ALUNO)) exigirIngles(id, item);
  for (const codigo of ['LIMITE_DE_DISCIPLINAS', 'DISCIPLINA_JA_SOLICITADA', 'DISCIPLINA_NAO_MATRICULADA', 'IDENTIFICACAO_INCOMPLETA', 'SERVICO_FECHADO', 'DISCIPLINA_INVALIDA', 'DISCIPLINA_REPETIDA', 'TURMA_INVALIDA', 'TEXTO_LONGO_DEMAIS', 'CAMPO_INVALIDO', 'TRANSPORTE', 'GENERICO']) {
    exigirIngles(codigo, MOTIVOS_ALUNO[codigo]);
    assert.match(mensagemAluno(codigo), new RegExp(MOTIVOS_ALUNO[codigo].en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.equal(mensagemAluno('CODIGO_DESCONHECIDO'), mensagemAluno('GENERICO'));
});

test('e-mails do aluno são bilíngues por inteiro', () => {
  const quando = Date.parse('2027-03-01T15:00:00.000Z');
  for (const modalidade of ['INCLUSAO', 'EXCLUSAO']) {
    const partes = partesConfirmacao({ modalidade, nome: '', disciplinas: [{ codigo: 'PSA0001', turma: '1' }, { codigo: 'PSE0003', turma: '' }], quando });
    const corpo = `${partes.antes}INT-20271-00001${partes.meio}INT-20271-00001${partes.depois}`;
    const en = metadeIngles(corpo);
    assert.match(assuntoConfirmacao(modalidade), / \/ /);
    assert.match(en, /Good afternoon, Student/);
    assert.match(en, /PSA0001 — class 1/);
    assert.match(en, /^[\s\S]*PSE0003\n/);
    assert.doesNotMatch(en, /PSE0003 — turma/);
    assert.match(en, /Protocol: INT-20271-00001/);
    assert.match(en, /Best regards/);
    assert.match(en, /Undergraduate Studies Office Team/);
    assert.doesNotMatch(en, /\b(turma|Protocolo|Atenciosamente|matrícula|disciplina)\b/);
    const resultado = textoResultado({ modalidade, nome: 'Intercambista Teste', deferidos: [{ codigo: 'PSA0001', turma: '1' }], indeferidos: [{ codigo: 'PSE0003', turma: '2', motivo: 'Sem vaga' }], protocolo: 'INT-20271-00008', quando });
    const resultadoEn = metadeIngles(resultado);
    assert.match(assuntoResultado(modalidade), / \/ /);
    assert.match(resultadoEn, /Good afternoon, Intercambista/);
    assert.match(resultadoEn, /PSA0001 — class 1/);
    assert.match(resultadoEn, /Reason: Sem vaga/);
    assert.match(resultadoEn, /Protocol: INT-20271-00008/);
    assert.match(resultadoEn, /Best regards/);
    assert.doesNotMatch(resultadoEn, /\b(turma|Protocolo|Atenciosamente)\b/);
  }
});

test('selo e textos bilíngues da matrícula dos intercambistas', () => {
  assert.equal(seloComposto({ inclusao: true, exclusao: false }).statusTextoEn, 'Open only for course inclusion');
  assert.equal(seloComposto({ inclusao: false, exclusao: true, reabre: '2027-08-01T00:00:00.000Z' }).reabre, null);
  assert.equal(seloComposto({ reabre: '2027-08-01T00:00:00.000Z' }).reabre, '2027-08-01T00:00:00.000Z');
  assert.equal(limparLivre('=PSA', 80), null);
  assert.equal(chaveDisciplina('Psá 0001'), chaveDisciplina('psa 0001'));
  const partes = partesConfirmacao({ modalidade: 'EXCLUSAO', nome: 'Intercambista Teste', disciplinas: [{ codigo: 'PSA0001', turma: '1' }], quando: Date.parse('2027-03-01T15:00:00.000Z') });
  assert.match(partes.antes, /^Boa tarde/);
  assert.match(partes.antes, /excluída da sua matrícula/);
  assert.match(partes.meio, /Course Removal|removal from your enrollment/);
  const resultado = textoResultado({ modalidade: 'INCLUSAO', nome: 'Intercambista Teste', deferidos: [{ codigo: 'PSA0001', turma: '1' }], indeferidos: [], protocolo: 'INT-20271-00001', quando: Date.parse('2027-03-01T15:00:00.000Z') });
  assert.match(resultado, /^Boa tarde/);
  assert.match(resultado, /incluída na sua matrícula/);
  assert.match(resultado, /added to your enrollment/);
  assert.match(resultado, /INT-20271-00001/);
  assert.equal(byId['gerenciador-intercambio'].type, 'manager');
  const html = renderPage({ view: 'gerenciador-intercambio', audience: 'servidor' });
  assert.ok(html.includes('Matrícula dos intercambistas') || html.includes('gerenciador'));
  const tela = renderMix({ carregando: false, context: { email: 'intercambista.teste.01@exemplo.invalid', nome: 'Intercambista Teste', numero_usp: '9900101', cadastro: 1, inclusao_aberta: 1, exclusao_aberta: 0, matriculadas: [], pendentes_inclusao: [], selo: seloComposto({ inclusao: true, exclusao: false }) }, draft: { modalidade: 'INCLUSAO', disciplinas: [{ codigo: '', turma: '' }], excluir: [] } }, 'aluno');
  assert.match(tela, /Course enrollment/);
  assert.match(tela, /Aberto somente para inclusão/);
  assert.match(tela, /intercambista\.teste\.01@exemplo\.invalid/);
  assert.ok(!tela.includes('<input name="email"'));
  assert.match(tela, /Full name/);
  assert.match(tela, /Submit/);
  assert.match(tela, /Name as in your passport/);
  const exclusao = renderMix({ carregando: false, context: { email: 'intercambista.teste.01@exemplo.invalid', nome: 'Intercambista Teste', numero_usp: '9900101', cadastro: 1, inclusao_aberta: 0, exclusao_aberta: 1, matriculadas: [{ codigo: 'PSA0001', turma: '2', chave: 'psa0001', exclusao_pendente: 1 }], pendentes_inclusao: [], selo: seloComposto({ inclusao: false, exclusao: true }) }, draft: { modalidade: 'EXCLUSAO', disciplinas: [], excluir: [] }, erro: mensagemAluno('DISCIPLINA_NAO_MATRICULADA') }, 'aluno');
  assert.match(exclusao, /Course removal/);
  assert.match(exclusao, /Removal request under review/);
  assert.match(exclusao, /class 2/);
  assert.match(exclusao, /You can only remove a course/);
  assert.match(exclusao, /Outside the deadline|Submit/);
  const recibo = renderMix({ carregando: false, context: { email: 'intercambista.teste.01@exemplo.invalid', inclusao_aberta: 1, exclusao_aberta: 1, matriculadas: [], pendentes_inclusao: ['pse0003'], selo: seloComposto({ inclusao: true, exclusao: true }) }, draft: { modalidade: 'INCLUSAO', disciplinas: [{ codigo: '', turma: '' }], excluir: [] }, recibo: { protocolo: 'INT-20271-00009', disciplinas: [{ codigo: 'PSA0001', turma: '1' }] } }, 'aluno');
  assert.match(recibo, /Request received/);
  assert.match(recibo, /Protocol/);
  assert.match(recibo, /INT-20271-00009/);
  assert.match(recibo, /Under review/);
  assert.match(recibo, /class 1/);
  assert.match(recibo, /Already under review/);
});

test('Gerenciador MIX compacto (16/12/2026): cartões, filtros com rótulo, ficha com decisão por disciplina e aviso opcional', () => {
  const pedido = { id: '00000000-0000-4000-8000-000000000001', nome: 'Ana <b>', numero_usp: '123', email: 'ana@exemplo.invalid', recebido_em: '2027-01-01T12:00:00Z', identificacao: 'CONFIRMADA', disciplinas: [{ ordem: 1, codigo: 'PSA0001', turma: '1', situacao: 'PENDENTE' }] };
  const ficha = { id: pedido.id, nome: 'Ana <b>', modalidade: 'INCLUSAO', email: 'ana@exemplo.invalid', versao: 1, identificacao: 'CONFIRMADA', disciplinas: [{ ordem: 1, codigo: 'PSA0001', turma: '1', situacao: 'PENDENTE' }, { ordem: 2, codigo: 'PSB0002', situacao: 'INDEFERIDO', motivo: 'Sem <i>vaga</i>' }] };
  const fila = renderMix({ context: { inclusao: 1, inclusao_alunos: 1, pedidos: [pedido] }, aba: 'INCLUSAO', decisoes: {}, motivos: {} }, 'equipe');
  assert.match(fila, /class="ger-cartao" data-trt="abrir"/);
  assert.match(fila, /<span>Fila \/ Queue<\/span><select/);
  assert.match(fila, /PSA0001 — turma 1/);
  assert.ok(!fila.includes('Ana <b>'));
  const sem = renderMix({ context: { pedidos: [pedido] }, aba: 'INCLUSAO', ficha, decisoes: {}, motivos: {} }, 'equipe');
  assert.match(sem, /data-ficha-modal/);
  assert.equal((sem.match(/name="decisao-1"/g) ?? []).length, 2);
  assert.ok(!sem.includes('name="decisao-2"'));
  assert.match(sem, /data-mix="salvar" disabled/);
  assert.match(sem, /name="avisar_aluno" checked/);
  assert.ok(sem.includes('Sem &lt;i&gt;vaga&lt;/i&gt;'));
  const marcado = renderMix({ context: { pedidos: [pedido] }, aba: 'INCLUSAO', ficha, decisoes: { 1: 'INDEFERIDO' }, motivos: { 1: 'x' }, avisarAluno: false }, 'equipe');
  assert.match(marcado, /name="motivo-1"/);
  assert.doesNotMatch(marcado, /data-mix="salvar" disabled/);
  assert.doesNotMatch(marcado, /name="avisar_aluno" checked/);
  const concluidos = renderMix({ context: { alunos: [{ nome: 'Bia', numero_usp: '9', email: 'bia@exemplo.invalid', quantidade: 1, disciplinas: [{ modalidade: 'INCLUSAO', codigo: 'PSA0001', situacao: 'DEFERIDO' }] }] }, aba: 'CONCLUIDOS', termo: '', decisoes: {}, motivos: {} }, 'equipe');
  assert.match(concluidos, /ger-cartao-estatico/);
  assert.match(concluidos, /<span>Buscar \/ Search<\/span><input/);
  assert.match(concluidos, /Deferida/);
});
