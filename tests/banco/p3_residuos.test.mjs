// Mandato 11: resíduos da reauditoria do mandato 10. (1) P3-B-01: o
// documento gerado só fica PRONTO sem nenhum marcador {{...}} no corpo,
// inclusive os que o payload não informa; núcleo e fachada REAIS com o
// Google simulado. (2) P3-NB-02: o preflight só libera com uma leitura
// válida e coerente, pela função e pela linha de comando (--resultado).
// Falham no HEAD auditado (1e9b1ff) e passam na correção.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';
import { RAIZ, pastaTemporaria } from './apoio/d1_local.mjs';
// Importação por namespace: no HEAD auditado (1e9b1ff) avaliarSaida não existe,
// e cada teste falha sozinho em vez de o arquivo inteiro não carregar.
import * as preflight from '../../docs/banco/homologacao/p3_preflight.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const MODELO = 'Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.';
const tarefa = (campos, id = 't-doc-r') => ({ id, tipo_codigo: 'DOCS.DOCUMENTO.GERAR', payload: { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-ficticia', nome: 'Declaracao ficticia', ...(campos === undefined ? {} : { campos }) } });
const copias = (s) => [...s.arquivos.values()].filter((a) => a.appProperties?.gradipTarefa);

// --- 1. Documento: todos os marcadores do corpo ---------------------------

for (const [caso, campos, faltam] of [
  ['payload parcial (só NOME)', { NOME: 'Pessoa ficticia' }, 'CURSO, ANO'],
  ['payload vazio', {}, 'NOME, CURSO, ANO'],
  ['sem campos no payload', undefined, 'NOME, CURSO, ANO'],
  ['campo omitido depois de um preenchido (NOME e ANO, sem CURSO)', { NOME: 'Pessoa ficticia', ANO: '2027' }, 'CURSO'],
]) {
  test(`P3-B-01 resíduo: ${caso}: FALHA_DEFINITIVA CAMPOS_AUSENTES, cópia única mantida como COPIA, corpo sem troca`, () => {
    const s = servicosGoogle();
    const { N, g } = carregarAdaptador(s);
    const r = simples(N.executar(g, tarefa(campos)));
    assert.deepEqual([r.resultado, r.erro?.codigo, r.erro?.mensagem], ['FALHA_DEFINITIVA', 'CAMPOS_AUSENTES', `Campos sem valor: ${faltam}.`], JSON.stringify(r));
    const [c] = copias(s);
    assert.deepEqual([copias(s).length, c.appProperties.gradipEstado, c.corpo, s.conta.substituicoes], [1, 'COPIA', MODELO, 0]);
    // A repetição com o mesmo payload falha igual, na mesma cópia, sem trocar nada.
    assert.equal(simples(N.executar(g, tarefa(campos))).erro?.codigo, 'CAMPOS_AUSENTES');
    assert.deepEqual([copias(s).length, s.conta.copias, copias(s)[0].appProperties.gradipEstado, copias(s)[0].corpo], [1, 1, 'COPIA', MODELO]);
    registrar({ suite: 'residuos', caso: `P3-B-01 ${caso}`, esperado: `CAMPOS_AUSENTES (${faltam}), COPIA, corpo intacto`, obtido: `${r.erro.codigo}, ${c.appProperties.gradipEstado}` });
  });
}

test('P3-B-01 resíduo: preenchimento completo fica PRONTO; a repetição devolve o mesmo documento', () => {
  const s = servicosGoogle();
  const { N, g } = carregarAdaptador(s);
  const r = simples(N.executar(g, tarefa({ NOME: 'Pessoa ficticia', CURSO: 'Curso ficticio', ANO: 2027 })));
  assert.equal(r.resultado, 'SUCESSO', JSON.stringify(r));
  const [c] = copias(s);
  assert.deepEqual([c.corpo, c.appProperties.gradipEstado], ['Declaramos que Pessoa ficticia cursa Curso ficticio desde 2027.', 'PRONTO']);
  const antes = { ...s.conta };
  const rep = simples(N.executar(g, tarefa({ NOME: 'Pessoa ficticia', CURSO: 'Curso ficticio', ANO: 2027 })));
  assert.deepEqual([rep.retorno.drive_arquivo_id, rep.retorno.reaproveitado, s.conta.copias, s.conta.aberturas, s.conta.substituicoes], [c.id, true, antes.copias, antes.aberturas, antes.substituicoes]);
  registrar({ suite: 'residuos', caso: 'P3-B-01 preenchimento completo', esperado: 'SUCESSO, PRONTO, repetição reaproveitada', obtido: `${r.resultado}, ${c.appProperties.gradipEstado}, ${rep.retorno.reaproveitado}` });
});

test('P3-B-01 resíduo: retomada depois de falha no meio das trocas completa a mesma cópia; a falha por campo ausente não vira PRONTO depois', () => {
  const s = servicosGoogle();
  const { N, g } = carregarAdaptador(s);
  s.falhas.substituirNa = 2;
  const completos = { NOME: 'Pessoa ficticia', CURSO: 'Curso ficticio', ANO: '2027' };
  assert.equal(simples(N.executar(g, tarefa(completos))).resultado, 'FALHA_REPROCESSAVEL');
  assert.equal(copias(s)[0].appProperties.gradipEstado, 'COPIA');
  // Uma repetição com payload parcial, depois da troca parcial: CURSO e ANO
  // ainda estão no corpo e sem valor; nada é marcado PRONTO.
  const parcial = simples(N.executar(g, tarefa({ NOME: 'Pessoa ficticia' })));
  assert.deepEqual([parcial.resultado, parcial.erro?.codigo, copias(s)[0].appProperties.gradipEstado], ['FALHA_DEFINITIVA', 'CAMPOS_AUSENTES', 'COPIA']);
  s.falhas.substituirNa = 0;
  const fim = simples(N.executar(g, tarefa(completos)));
  assert.deepEqual([fim.resultado, copias(s).length, copias(s)[0].corpo, copias(s)[0].appProperties.gradipEstado], ['SUCESSO', 1, 'Declaramos que Pessoa ficticia cursa Curso ficticio desde 2027.', 'PRONTO']);
});

test('P3-B-01 resíduo: contrato explícito: marcador de outra forma no modelo e valor ou nome inválido no payload são recusados; sobra depois da troca não vira PRONTO', () => {
  const s = servicosGoogle();
  const { N, g } = carregarAdaptador(s);
  s.arquivos.set('modelo-espaco', { id: 'modelo-espaco', pai: null, lixeira: false, appProperties: {}, corpo: 'Nome: {{NOME}}; turma: {{ TURMA }}.' });
  const t = { ...tarefa({ NOME: 'Pessoa ficticia', TURMA: 'A' }, 't-doc-esp'), payload: { ...tarefa({ NOME: 'Pessoa ficticia', TURMA: 'A' }).payload, modelo: 'modelo-espaco' } };
  const r = simples(N.executar(g, t));
  assert.deepEqual([r.resultado, r.erro?.codigo], ['FALHA_DEFINITIVA', 'MARCADOR_INVALIDO']);
  assert.equal(copias(s).find((c) => c.appProperties.gradipTarefa === 't-doc-esp').appProperties.gradipEstado, 'COPIA');
  for (const [campos, motivo] of [[{ NOME: 'Valor {{CURSO}}', CURSO: 'x', ANO: '1' }, 'valor com chaves'], [{ 'NO ME': 'x' }, 'nome com espaço'], [{ NOME: { a: 1 } }, 'valor objeto']]) {
    const x = simples(N.executar(g, tarefa(campos, `t-doc-${motivo.length}`)));
    assert.deepEqual([x.resultado, x.erro?.codigo], ['FALHA_DEFINITIVA', 'CAMPO_INVALIDO'], motivo);
  }
  // Sobra depois da troca (o Google deixou um marcador): DOCUMENTO_INCOMPLETO, sem PRONTO.
  const s2 = servicosGoogle();
  const a = carregarAdaptador(s2);
  const original = s2.servicos.DocumentApp.openById;
  let n = 0;
  s2.servicos.DocumentApp.openById = (id) => { const d = original(id); n++; if (n === 1) { const b = d.getBody(); const rt = b.replaceText; b.replaceText = (p, v) => (p.includes('ANO') ? undefined : rt(p, v)); d.getBody = () => b; } return d; };
  const sobra = simples(a.N.executar(a.g, tarefa({ NOME: 'Pessoa ficticia', CURSO: 'Curso ficticio', ANO: '2027' })));
  assert.deepEqual([sobra.resultado, sobra.erro?.codigo, copias(s2)[0].appProperties.gradipEstado], ['FALHA_REPROCESSAVEL', 'DOCUMENTO_INCOMPLETO', 'COPIA']);
  registrar({ suite: 'residuos', caso: 'P3-B-01 contrato do corpo', esperado: 'MARCADOR_INVALIDO, CAMPO_INVALIDO (3), DOCUMENTO_INCOMPLETO na sobra', obtido: `${r.erro.codigo}, CAMPO_INVALIDO, ${sobra.erro.codigo}` });
});

// --- 2. Preflight: leitura estrita ----------------------------------------

const AGORA = '2027-03-01T12:00:00.000Z';
const linha = (extra = {}) => ({ tem_0042: 0, em_execucao: 0, vigentes: 0, vencidas: 0, emails: 0, ultima_reserva_ate: null, tratamento_registrado: 0, agora: AGORA, ...extra });
const envelope = (linhas, extra = {}) => JSON.stringify([{ results: linhas, success: true, meta: {}, ...extra }]);
const LEGITIMOS = [
  ['OK', envelope([linha()]), 0],
  ['JA_APLICADA', envelope([linha({ tem_0042: 1, em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' })]), 0],
  ['PARADA', envelope([linha({ em_execucao: 3, vigentes: 1, vencidas: 2, emails: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' })]), 3],
  ['TRATAR', envelope([linha({ em_execucao: 2, vencidas: 2, emails: 1, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 4],
];
const RECUSADOS = [
  ['reauditoria: envelope com success false (objeto)', JSON.stringify({ success: false, results: [linha()] }), 'SAIDA_FORA_DO_FORMATO'],
  // As três reproduções na forma literal de provas_residuos.mjs (objeto solto,
  // não a lista que o Wrangler devolve com --json): recusadas já na forma.
  ['reauditoria literal: objeto com success true e linha só com vigentes', JSON.stringify({ success: true, results: [{ vigentes: 0 }] }), 'SAIDA_FORA_DO_FORMATO'],
  ['reauditoria literal: objeto com success true e tem_0042 "0"', JSON.stringify({ success: true, results: [linha({ tem_0042: '0', em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' })] }), 'SAIDA_FORA_DO_FORMATO'],
  ['reauditoria: linha só com vigentes', envelope([{ vigentes: 0 }]), 'CAMPO_AUSENTE'],
  ['reauditoria: tem_0042 "0" (texto) com reserva vigente', envelope([linha({ tem_0042: '0', em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' })]), 'TIPO_INVALIDO:tem_0042'],
  ['entrada vazia', '', 'SAIDA_SEM_JSON'],
  ['envelope de erro do Wrangler', JSON.stringify({ error: { text: 'falha ficticia' } }), 'SAIDA_DE_ERRO'],
  ['envelope sem success', JSON.stringify([{ results: [linha()] }]), 'INSTRUCAO_SEM_SUCESSO'],
  ['success false no envelope', envelope([linha()], { success: false }), 'INSTRUCAO_SEM_SUCESSO'],
  ['dois envelopes', JSON.stringify([{ results: [linha()], success: true }, { results: [linha()], success: true }]), 'SAIDA_COM_MAIS_DE_UM_ENVELOPE'],
  ['nenhum envelope', '[]', 'SAIDA_SEM_ENVELOPE'],
  ['duas linhas', envelope([linha(), linha()]), 'MAIS_DE_UMA_LINHA'],
  ['nenhuma linha', envelope([]), 'SEM_LINHA'],
  ['campo a mais', envelope([linha({ extra: 1 })]), 'CAMPO_INESPERADO'],
  ['contagem negativa', envelope([linha({ vencidas: -1, em_execucao: -1 })]), 'TIPO_INVALIDO'],
  ['contagem fracionária', envelope([linha({ em_execucao: 1.5, vencidas: 1.5, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 'TIPO_INVALIDO'],
  ['agora ausente (nulo)', envelope([linha({ agora: null })]), 'TIPO_INVALIDO:agora'],
  ['total diferente de vigentes mais vencidas', envelope([linha({ em_execucao: 2, vencidas: 1, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 'INCOERENTE'],
  ['e-mails acima do total', envelope([linha({ em_execucao: 1, vencidas: 1, emails: 2, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 'INCOERENTE'],
  ['reserva sem tarefa EM_EXECUCAO', envelope([linha({ ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 'INCOERENTE'],
  ['tarefa EM_EXECUCAO sem instante da reserva', envelope([linha({ em_execucao: 1, vencidas: 1 })]), 'INCOERENTE'],
  ['vigente com reserva já vencida', envelope([linha({ em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T11:00:00.000Z' })]), 'INCOERENTE'],
  ['só vencidas com reserva futura', envelope([linha({ em_execucao: 1, vencidas: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' })]), 'INCOERENTE'],
];

test('P3-NB-02 resíduo: o preflight recusa (saída 2) toda leitura inválida ou incoerente e preserva OK, JA_APLICADA, PARADA e TRATAR', () => {
  for (const [situacao, texto, saida] of LEGITIMOS) assert.deepEqual([preflight.avaliarSaida(texto).situacao, preflight.avaliarSaida(texto).saida], [situacao, saida], situacao);
  for (const [caso, texto, motivo] of RECUSADOS) {
    const v = preflight.avaliarSaida(texto);
    assert.deepEqual([v.situacao, v.saida], ['RECUSADO', 2], caso);
    assert.ok(v.motivo.startsWith(motivo), `${caso}: ${v.motivo}`);
    assert.doesNotMatch(v.orientacao, /podem ser aplicadas|Rode docs\/banco/, caso);
    registrar({ suite: 'residuos', caso: `P3-NB-02 preflight: ${caso}`, esperado: `RECUSADO/2 (${motivo})`, obtido: `${v.situacao}/${v.saida} (${v.motivo})` });
  }
  // A função também recusa a linha solta incompleta.
  assert.equal(preflight.avaliar({ vigentes: 0 }).situacao, 'RECUSADO');
});

test('P3-NB-02 resíduo: a linha de comando --resultado devolve o código de saída e a orientação mostrada ao responsável', () => {
  const dir = pastaTemporaria('preflight');
  try {
    const lerSaida = (r) => { try { return { saida: r.status, v: JSON.parse(r.stdout) }; } catch { return { saida: r.status, v: { situacao: `SAIDA_ILEGIVEL:${r.stderr.trim().split('\n')[0]}` } }; } };
    const rodar = (texto) => { const f = join(dir, 'r.json'); writeFileSync(f, texto); return lerSaida(spawnSync(process.execPath, [join(RAIZ, 'docs', 'banco', 'homologacao', 'p3_preflight.mjs'), '--resultado', f], { encoding: 'utf8' })); };
    for (const [situacao, texto, saida] of LEGITIMOS) { const r = rodar(texto); assert.deepEqual([r.saida, r.v.situacao], [saida, situacao]); }
    // Todas as recusas pela linha de comando; as divergências são juntadas para
    // a mensagem dizer, caso a caso, o que o responsável veria.
    const divergentes = [];
    for (const [caso, texto] of RECUSADOS) {
      const r = rodar(texto);
      if (r.saida !== 2 || r.v.situacao !== 'RECUSADO' || !/Não aplique a 0042/.test(r.v.orientacao || '') || /podem ser aplicadas|Rode docs\/banco/.test(r.v.orientacao || ''))
        divergentes.push(`${caso}: saída ${r.saida}, ${r.v.situacao}, "${r.v.orientacao || ''}"`);
    }
    assert.deepEqual(divergentes, []);
    const ausente = lerSaida(spawnSync(process.execPath, [join(RAIZ, 'docs', 'banco', 'homologacao', 'p3_preflight.mjs'), '--resultado', join(dir, 'nao-existe.json')], { encoding: 'utf8' }));
    assert.deepEqual([ausente.saida, ausente.v.situacao], [2, 'RECUSADO']);
    registrar({ suite: 'residuos', caso: 'P3-NB-02 preflight pela linha de comando', esperado: 'OK/0, JA_APLICADA/0, PARADA/3, TRATAR/4; recusas com saída 2', obtido: 'conforme' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
