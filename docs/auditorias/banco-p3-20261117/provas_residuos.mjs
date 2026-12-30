// Verifica��es independentes locais, sem D1/Google remoto.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = resolve(process.argv[2] || join(import.meta.dirname, 'codigo'));
const { servicosGoogle, carregarAdaptador } = await import(pathToFileURL(join(repo, 'tests/banco/apoio/google_apps.mjs')).href);
const { avaliar, linhaDoResultado } = await import(pathToFileURL(join(repo, 'docs/banco/homologacao/p3_preflight.mjs')).href);
const saidas = [];
function emit(r) { saidas.push(r); console.log(JSON.stringify(r)); }
const sim = servicosGoogle();
const { N, g } = carregarAdaptador(sim);
const t = { id: '00000000-0000-4000-8000-000000096001', tipo_codigo: 'DOCS.DOCUMENTO.GERAR', payload: { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-ficticia', nome: 'Documento ficticio', campos: { NOME: 'Pessoa ficticia' } } };
const r = N.executar(g, t);
const arquivo = sim.arquivos.get(r.retorno.drive_arquivo_id);
assert.equal(r.resultado, 'SUCESSO');
assert.equal(arquivo.appProperties.gradipEstado, 'PRONTO');
assert.match(arquivo.corpo, /\{\{CURSO\}\}/);
assert.match(arquivo.corpo, /\{\{ANO\}\}/);
emit({ id: 'DOCUMENTO_COM_MARCADOR_NAO_FORNECIDO', resposta: r.resultado, marca: arquivo.appProperties.gradipEstado, corpo_ficticio: arquivo.corpo });
const simVazio = servicosGoogle(); const vazio = carregarAdaptador(simVazio);
const respostaVazia = vazio.N.executar(vazio.g, { ...t, payload: { ...t.payload, campos: {} } });
const arquivoVazio = simVazio.arquivos.get(respostaVazia.retorno.drive_arquivo_id);
assert.equal(respostaVazia.resultado, 'SUCESSO');
assert.equal(arquivoVazio.appProperties.gradipEstado, 'PRONTO');
assert.equal(arquivoVazio.corpo, 'Declaramos que {{NOME}} cursa {{CURSO}} desde {{ANO}}.');
emit({ id: 'DOCUMENTO_PAYLOAD_VAZIO', resposta: respostaVazia.resultado, marca: arquivoVazio.appProperties.gradipEstado, corpo_ficticio: arquivoVazio.corpo });
const simCompleto = servicosGoogle(); const completo = carregarAdaptador(simCompleto);
const respostaCompleta = completo.N.executar(completo.g, { ...t, payload: { ...t.payload, campos: { NOME: 'Pessoa ficticia', CURSO: 'Curso ficticio', ANO: '2027' } } });
const arquivoCompleto = simCompleto.arquivos.get(respostaCompleta.retorno.drive_arquivo_id);
assert.equal(respostaCompleta.resultado, 'SUCESSO');
assert.doesNotMatch(arquivoCompleto.corpo, /\{\{/);
emit({ id: 'CONTROLE_DOCUMENTO_COMPLETO', resposta: respostaCompleta.resultado, marca: arquivoCompleto.appProperties.gradipEstado, corpo_ficticio: arquivoCompleto.corpo });
const valid = { tem_0042: 0, em_execucao: 0, vigentes: 0, vencidas: 0, emails: 0, ultima_reserva_ate: null, tratamento_registrado: 0, agora: '2027-03-01T12:00:00.000Z' };
for (const [id, entrada] of [
  ['PREFLIGHT_FALHA_WRANGLER', { success: false, results: [valid] }],
  ['PREFLIGHT_DADOS_INCOMPLETOS', { success: true, results: [{ vigentes: 0 }] }],
  ['PREFLIGHT_TEM_0042_STRING_ZERO', { success: true, results: [{ ...valid, tem_0042: '0', em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' }] }],
]) {
  const obtido = avaliar(linhaDoResultado(entrada));
  assert.equal(obtido.saida, 0);
  emit({ id, entrada, situacao: obtido.situacao, saida: obtido.saida, instrucao: obtido.orientacao });
}
const para = avaliar(linhaDoResultado({ success: true, results: [{ ...valid, em_execucao: 1, vigentes: 1, ultima_reserva_ate: '2027-03-01T12:05:00.000Z' }] }));
assert.equal(para.saida, 3);
emit({ id: 'CONTROLE_PREFLIGHT_RESERVA_VIGENTE', situacao: para.situacao, saida: para.saida });
writeFileSync(join(import.meta.dirname, 'provas_residuos.jsonl'), saidas.map(r => JSON.stringify(r)).join('\n') + '\n');
