// Auditoria independente do Mandato 13: fachada real; Google simulado.
// Uso: node provas_independentes.mjs <checkout auditado>
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = resolve(process.argv[2]);
const { servicosGoogle, carregarAdaptador } = await import(pathToFileURL(join(repo, 'tests/banco/apoio/google_apps.mjs')).href);
const PDF = Buffer.from('%PDF-1.4\nDocumento Ficticio do Auditor');
const B = 'Z'.repeat(43);
const DOC = '00000000-0000-4000-8000-000000160001';
const TRANSF = '00000000-0000-4000-8000-000000160002';
const payload = (bytes = PDF) => ({ bilhete: B, conteudo_base64: bytes.toString('base64') });
const post = (obj, type = 'text/plain;charset=UTF-8') => ({ postData: { type, contents: typeof obj === 'string' ? obj : JSON.stringify(obj) } });
function cenario(aberto = true) {
  const s = servicosGoogle({ props: { WORKER_URL: 'https://worker.exemplo.invalid', CLIENTE: 'ADAPTADOR_WORKSPACE', PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia', ...(aberto ? { ENVIO_DIRETO: 'ABERTO' } : {}) } });
  const ad = carregarAdaptador(s);
  const chamar = (e) => { const r = ad.P(e); assert.equal(r.tipo, 'application/json'); return JSON.parse(r.texto); };
  return { s, ad, chamar };
}
const resultados = [];
function prova(id, descricao, executar) {
  try { const evidencia = executar(); const r = { id, descricao, ok: true, evidencia }; resultados.push(r); console.log(JSON.stringify(r)); }
  catch (e) { const r = { id, descricao, ok: false, erro: e.message }; resultados.push(r); console.log(JSON.stringify(r)); }
}
function semEfeitos(x) {
  assert.equal(x.s.web.chamadas.length, 0); assert.equal(x.s.web.tokens, 0);
  assert.equal(x.s.conta.criados, 0); assert.deepEqual(x.ad.logs, []);
}
prova('M13-A01', 'O interruptor exige ABERTO exato antes de qualquer trava ou serviço', () => {
  const x = cenario(false);
  for (const valor of [null, 'aberto', 'ABERTO ', ' ABERTO', 'FECHADO']) {
    if (valor === null) x.s.props.delete('ENVIO_DIRETO'); else x.s.props.set('ENVIO_DIRETO', valor);
    assert.deepEqual(x.chamar(post(payload())), { ok: false, erro: 'ENVIO_DESLIGADO' });
  }
  semEfeitos(x); assert.equal(x.s.trava.tentativas, 0);
  return { valores_recusados: 5, chamadas_worker: 0, arquivos_criados: 0, tentativas_trava: 0 };
});
prova('M13-A02', 'Treze formatos malformados recusados antes da trava, token e escrita', () => {
  const x = cenario();
  const casos = [{}, null, { postData: { contents: JSON.stringify(payload()) } }, post(null), post([]), post('{'), post({ bilhete: B, conteudo_base64: {} }), post({ bilhete: {}, conteudo_base64: PDF.toString('base64') }), post({ ...payload(), ENVIO_DIRETO: 'ABERTO' }), post('{"bilhete":"' + B + '","conteudo_base64":"JVBERi0=","__proto__":{}}'), post({ bilhete: B, conteudo_base64: 'AAAA\u0000AAA' }), post(payload(), 'application/json'), post(payload(), 'text/plaintext')];
  for (const caso of casos) assert.equal(x.chamar(caso).ok, false);
  semEfeitos(x); assert.equal(x.s.trava.tentativas, 0);
  return { entradas_recusadas: casos.length, chamadas_worker: 0, arquivos_criados: 0, tentativas_trava: 0 };
});
prova('M13-A03', 'Bilhete desconhecido só consulta a rota autorizada com a identidade da execução', () => {
  const x = cenario();
  x.s.web.responder = (rota) => { assert.equal(rota, 'bilhetes/usar'); return { resposta: 'NEGADO', motivo: 'BILHETE_INEXISTENTE' }; };
  assert.deepEqual(x.chamar(post(payload(), 'TEXT/PLAIN; charset=utf-8')), { ok: false, erro: 'BILHETE_INEXISTENTE' });
  assert.equal(x.s.web.chamadas.length, 1); assert.equal(x.s.web.tokens, 1);
  assert.equal(x.s.web.chamadas[0].cliente, 'ADAPTADOR_WORKSPACE'); assert.equal(x.s.web.chamadas[0].comToken, true);
  assert.equal(x.s.conta.criados, 0); assert.equal(x.s.trava.presa, false); assert.deepEqual(x.ad.logs, []);
  return { chamadas_worker: 1, token_da_execucao: true, arquivos_criados: 0, trava_liberada: true };
});
prova('M13-A04', 'Limite decodificado de 10 MiB é conferido mesmo quando o corpo cabe no limite', () => {
  const x = cenario(); const bytes = Buffer.alloc(10 * 1024 * 1024 + 1); PDF.copy(bytes);
  const e = post(payload(bytes)); assert.ok(e.postData.contents.length <= x.ad.N.LIMITE_CORPO);
  assert.deepEqual(x.chamar(e), { ok: false, erro: 'ARQUIVO_GRANDE_DEMAIS' });
  semEfeitos(x); assert.equal(x.s.trava.presa, false);
  return { bytes: bytes.length, corpo_cabe_no_limite: true, chamadas_worker: 0, arquivos_criados: 0, trava_liberada: true };
});
prova('M13-A05', 'Resposta perdida após concluir retoma o mesmo arquivo sem revelar bilhete, token ou ID Drive', () => {
  const x = cenario(); let concluido = false;
  const metadados = { documento_id: DOC, transferencia_id: TRANSF, nome_arquivo: 'ficticio.pdf', formato: 'PDF', tamanho_bytes: PDF.length, sha256: createHash('sha256').update(PDF).digest('hex') };
  x.s.web.responder = (rota) => {
    if (rota === 'bilhetes/usar') return { resposta: 'SUCESSO', resultado: { ...metadados, concluido, estado: concluido ? 'NO_DRIVE' : 'EM_TRANSFERENCIA' } };
    assert.equal(rota, 'bilhetes/concluir'); concluido = true; throw new Error('Resposta ficticia perdida depois da conclusao');
  };
  assert.deepEqual(x.chamar(post(payload())), { ok: false, erro: 'FALHA_TEMPORARIA' });
  assert.equal(x.s.conta.criados, 1); assert.equal(x.s.web.chamadas.length, 2); assert.equal(x.s.trava.presa, false);
  const r = x.chamar(post(payload())); assert.deepEqual(r, { ok: true, erro: null, documento_id: DOC, ja_concluido: true });
  assert.equal(x.s.conta.criados, 1); assert.equal(x.s.web.chamadas.length, 3); assert.equal(x.s.trava.presa, false);
  const [f] = [...x.s.arquivos.values()].filter(a => a.appProperties?.gradipDocumento === DOC);
  assert.ok(f); assert.equal(JSON.stringify(r).includes(f.id), false); assert.equal(JSON.stringify(r).includes(B), false); assert.equal(JSON.stringify(r).includes('token-ficticio'), false); assert.deepEqual(x.ad.logs, []);
  return { chamadas_primeiro_envio: 2, chamadas_repeticao_concluida: 1, arquivos_criados_total: 1, conclusao_recuperada: true, logs: 0 };
});
prova('M13-A06', 'Falha do Worker libera a trava; desligamento posterior impede nova chamada', () => {
  const x = cenario(); x.s.web.responder = () => { throw new Error('Falha ficticia do Worker'); };
  assert.deepEqual(x.chamar(post(payload())), { ok: false, erro: 'FALHA_TEMPORARIA' });
  assert.equal(x.s.web.chamadas.length, 1); assert.equal(x.s.trava.presa, false); assert.equal(x.s.conta.criados, 0);
  x.s.props.delete('ENVIO_DIRETO');
  assert.deepEqual(x.chamar(post(payload())), { ok: false, erro: 'ENVIO_DESLIGADO' });
  assert.equal(x.s.web.chamadas.length, 1); assert.equal(x.s.trava.tentativas, 1); assert.deepEqual(x.ad.logs, []);
  return { chamadas_antes_de_desligar: 1, chamadas_adicionais: 0, arquivos_criados: 0, trava_liberada: true };
});
const falhos = resultados.filter(r => !r.ok).map(r => r.id);
console.log(JSON.stringify({ resumo: { casos: resultados.length, ok: resultados.length - falhos.length, falhos, somente_local: true, google_simulado: true } }));
if (falhos.length) process.exitCode = 1;
