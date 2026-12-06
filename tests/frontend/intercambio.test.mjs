import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seloComposto } from '../../shared/intercambio-selo.mjs';
import { partesConfirmacao, textoResultado, chaveDisciplina, limparLivre, saudacao } from '../../shared/intercambio-texto.mjs';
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
});
