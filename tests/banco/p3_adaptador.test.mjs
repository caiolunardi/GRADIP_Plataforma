// Pacote P3, mandato 09: o núcleo do adaptador Apps Script (adaptador/
// apps-script/Nucleo.js) rodado no Node, num contexto isolado, com Drive,
// Gmail, planilha e propriedades fictícios. Mostra a idempotência de cada
// tipo do lado do Google e, de ponta a ponta com a API do Worker no D1 local,
// a retomada de uma conclusão perdida e o envio direto por bilhete (DP-08 c).
// O que depende da conta Google de teste (cotas, recepção real do arquivo,
// arquivo movido à mão, CORS do Web App) fica para o roteiro de homologação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { AGORA, INICIO, P, uuid, um, sql, enviar } from './apoio/cenario.mjs';
import { selar, ancorar } from '../../worker/banco/rotinas.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ctx = vm.createContext({});
vm.runInContext(`${readFileSync(join(RAIZ, 'adaptador', 'apps-script', 'Nucleo.js'), 'utf8')}\nthis.Nucleo = Nucleo;`, ctx);
const N = ctx.Nucleo;
const sha = (b) => createHash('sha256').update(Buffer.from(b)).digest('hex');
const mais = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
// O contexto isolado tem os próprios Object e Array; compara pelo JSON.
const igual = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);

// Google fictício em memória.
function googleFalso({ ambiente = 'homologacao', destinos = 'um@exemplo.invalid' } = {}) {
  let n = 0;
  const objetos = new Map(); const enviados = []; const linhas = []; const props = new Map([['DESTINOS_PERMITIDOS', destinos], ['PASTA_RECEBIDOS_ID', 'pasta-recebidos-ficticia']]);
  const temporario = new Map();
  const novo = (o) => { const id = `obj-ficticio-${String(++n).padStart(4, '0')}`; objetos.set(id, { id, lixeira: false, ...o }); return id; };
  const conta = { criadas: 0, falharGmail: null, falharDrive: null };
  for (const id of ['pasta-raiz-ficticia', 'pasta-destino-ficticia', 'pasta-recebidos-ficticia']) objetos.set(id, { id, tipo: 'PASTA', pai: null, lixeira: false, props: {} });
  const g = {
    ambiente, agora: () => AGORA, sha256: (b) => sha(b), deBase64: (s) => Buffer.from(s, 'base64'),
    travaDePasta: () => ({ tryLock: () => true, releaseLock() {} }),
    propriedades: { todas: () => Object.fromEntries(props), apagar: k => props.delete(k), ler: (k) => props.get(k) ?? null, gravar: (k, v) => props.set(k, v) },
    temporario: { ler: (ref) => temporario.get(ref) ?? null },
    drive: {
      acharPorPropriedade: (pasta, chave, valor, tipo) => { if (conta.falharDrive) throw new Error(conta.falharDrive); for (const o of objetos.values()) if (o.pai === pasta && !o.lixeira && o.props?.[chave] === valor && (tipo !== 'PASTA' || o.tipo === 'PASTA')) return o.id; return null; },
      criarPasta: (pai, nome, p) => { conta.criadas++; return novo({ tipo: 'PASTA', pai, nome, props: p }); },
      criarArquivo: (pai, nome, bytes, p) => { conta.criadas++; return novo({ tipo: 'ARQUIVO', pai, nome, bytes: Buffer.from(bytes), props: p }); },
      bytes: (id) => objetos.get(id).bytes,
      estado: (id) => { const o = objetos.get(id); return o ? { pai: o.pai, lixeira: o.lixeira } : null; },
      mover: (id, destino) => { objetos.get(id).pai = destino; conta.movidos = (conta.movidos ?? 0) + 1; },
      propriedades: (id) => ({ ...(objetos.get(id)?.props ?? {}) }),
      marcar: (id, p) => { const o = objetos.get(id); o.props = { ...o.props, ...p }; },
    },
    docs: {
      copiar: (modelo, pasta, nome, p) => { conta.criadas++; return novo({ tipo: 'ARQUIVO', pai: pasta, nome, props: { ...p }, modelo, campos: {} }); },
      preencher: (id, campos) => { Object.assign(objetos.get(id).campos, campos); return { invalidos: [], ausentes: [], pendentes: [] }; },
    },
    gmail: { enviar: (m) => { if (conta.falharGmail) throw new Error(conta.falharGmail); enviados.push(m); return `gmail-ficticio-${enviados.length}`; } },
    planilha: { linhas: () => linhas.map((l) => [...l]), acrescentar: (l) => { linhas.push(l); return linhas.length; } },
  };
  return { g, objetos, enviados, linhas, props, temporario, conta, novo };
}

test('adaptador: cada tipo repetido produz um efeito só no Google (pela propriedade gradipTarefa, pelas marcas do e-mail e pela linha da âncora)', () => {
  const f = googleFalso();
  const arq = f.novo({ tipo: 'ARQUIVO', pai: 'pasta-raiz-ficticia', props: {} });
  f.temporario.set('temporario-ficticio', Buffer.from('%PDF-1.4 conteudo'));
  const tarefas = [
    { id: 't-1', tipo_codigo: 'DRIVE.PASTA.CRIAR', payload: { pasta_superior_drive_id: 'pasta-raiz-ficticia', nome: 'Pasta' } },
    { id: 't-2', tipo_codigo: 'DRIVE.ARQUIVO.ENVIAR', payload: { pasta_drive_id: 'pasta-raiz-ficticia', temporario: 'temporario-ficticio', nome_arquivo: 'rg.pdf' } },
    { id: 't-3', tipo_codigo: 'DRIVE.ARQUIVO.MOVER', payload: { drive_arquivo_id: arq, drive_pasta_id: 'pasta-destino-ficticia' } },
    { id: 't-4', tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', payload: {}, mensagem: { id: 'm-1', assunto: 'Recibo fictício', corpo_texto: 'Texto fictício.', destinatarios: [{ endereco: 'um@exemplo.invalid', papel: 'PARA' }] } },
    { id: 't-5', tipo_codigo: 'DOCS.DOCUMENTO.GERAR', payload: { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-raiz-ficticia', nome: 'Ofício' } },
    { id: 't-6', tipo_codigo: 'AUD.ANCORA.EXPORTAR', payload: { evento_seq: 7, hash: 'a'.repeat(64) } },
    { id: 't-7', tipo_codigo: 'DRIVE.CONFERENCIA.EXECUTAR', payload: { itens: [] } },
  ];
  igual([...N.TIPOS].sort(), tarefas.map((t) => t.tipo_codigo).sort());
  const primeiro = tarefas.map((t) => N.executar(f.g, t));
  const efeitos = () => JSON.stringify({ criadas: f.conta.criadas, movidos: f.conta.movidos, enviados: f.enviados.length, linhas: f.linhas.length });
  const depoisDoPrimeiro = efeitos();
  const segundo = tarefas.map((t) => N.executar(f.g, t));
  assert.equal(efeitos(), depoisDoPrimeiro, 'a repetição não cria, não move, não envia nem acrescenta');
  assert.deepEqual(primeiro.map((r) => r.resultado), Array(7).fill('SUCESSO'));
  assert.deepEqual(segundo.map((r) => r.resultado), Array(7).fill('SUCESSO'));
  assert.equal(segundo[0].retorno.drive_pasta_id, primeiro[0].retorno.drive_pasta_id);
  assert.equal(segundo[1].retorno.sha256, sha('%PDF-1.4 conteudo'));
  assert.equal(segundo[3].retorno.gmail_mensagem_id, 'gmail-ficticio-1');
  assert.deepEqual([segundo[5].retorno.linha, f.linhas.length], [1, 1]);
  assert.deepEqual(JSON.parse(JSON.stringify(f.linhas[0])).slice(0, 2), [7, 'a'.repeat(64)]);
});

test('adaptador INT-R05: envio marcado ENVIANDO sem ENVIADA é INCERTO e não reenvia; só com reenvio_autorizado; destino fora da lista de teste não sai', () => {
  const f = googleFalso();
  const t = { id: 't-1', tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', payload: {}, mensagem: { id: 'm-9', assunto: 'A', corpo_texto: 'B', destinatarios: [{ endereco: 'um@exemplo.invalid', papel: 'PARA' }] } };
  f.conta.falharGmail = 'Service invoked too many times';
  igual(N.executar(f.g, t), { resultado: 'INCERTO', retorno: null, erro: { codigo: 'ENVIO_INCERTO', mensagem: 'O Gmail não confirmou o envio.' } });
  assert.equal(f.props.get('gradip_msg_m-9'), 'ENVIANDO');
  f.conta.falharGmail = null;
  assert.equal(N.executar(f.g, t).resultado, 'INCERTO', 'sem autorização da equipe, não reenvia');
  assert.equal(f.enviados.length, 0);
  assert.equal(N.executar(f.g, { ...t, reserva_id: uuid(99), tentativas: 1, payload: { reenvio_autorizado: true } }).resultado, 'SUCESSO');
  assert.equal(f.enviados.length, 1);
  const fora = N.executar(f.g, { ...t, mensagem: { ...t.mensagem, id: 'm-10', destinatarios: [{ endereco: 'real@outro.invalid', papel: 'PARA' }] } });
  assert.deepEqual([fora.resultado, fora.erro.codigo], ['FALHA_DEFINITIVA', 'DESTINO_NAO_PERMITIDO']);
  assert.equal(N.executar(googleFalso({ destinos: '' }).g, { ...t, mensagem: { ...t.mensagem, id: 'm-11' } }).erro.codigo, 'DESTINO_NAO_PERMITIDO', 'lista vazia: nada sai na homologação');
});

test('adaptador: âncora com outro hash no mesmo seq é ANCORA_DIVERGENTE (nunca sobrescreve); a conferência devolve ausente, lixeira e fora do lugar; erro de cota volta à fila', () => {
  const f = googleFalso();
  f.linhas.push([7, 'b'.repeat(64), AGORA, 'aud-selo/1']);
  const r = N.executar(f.g, { id: 't', tipo_codigo: 'AUD.ANCORA.EXPORTAR', payload: { evento_seq: 7, hash: 'a'.repeat(64) } });
  assert.deepEqual([r.resultado, r.erro.codigo, f.linhas.length], ['FALHA_DEFINITIVA', 'ANCORA_DIVERGENTE', 1]);
  const ok = f.novo({ tipo: 'ARQUIVO', pai: 'pasta-raiz-ficticia' });
  const lixo = f.novo({ tipo: 'ARQUIVO', pai: 'pasta-raiz-ficticia' }); f.objetos.get(lixo).lixeira = true;
  const movido = f.novo({ tipo: 'ARQUIVO', pai: 'pasta-destino-ficticia' });
  const conf = N.executar(f.g, { id: 't', tipo_codigo: 'DRIVE.CONFERENCIA.EXECUTAR', payload: { itens: [
    { tabela: 'doc_documentos', id: 'd1', drive_id: ok, pasta_drive_id: 'pasta-raiz-ficticia' }, { tabela: 'doc_documentos', id: 'd2', drive_id: 'nao-existe-0001', pasta_drive_id: 'pasta-raiz-ficticia' },
    { tabela: 'doc_documentos', id: 'd3', drive_id: lixo, pasta_drive_id: 'pasta-raiz-ficticia' }, { tabela: 'doc_documentos', id: 'd4', drive_id: movido, pasta_drive_id: 'pasta-raiz-ficticia' },
    { tabela: 'doc_pastas', id: 'p1', drive_id: 'pasta-sumida-0001', pasta_drive_id: null } ] } });
  igual(conf.retorno.diferencas, [{ codigo: 'ARQUIVO_AUSENTE', tabela: 'doc_documentos', id: 'd2' }, { codigo: 'ARQUIVO_NA_LIXEIRA', tabela: 'doc_documentos', id: 'd3' }, { codigo: 'ARQUIVO_FORA_DO_LUGAR', tabela: 'doc_documentos', id: 'd4' }, { codigo: 'PASTA_AUSENTE', tabela: 'doc_pastas', id: 'p1' }]);
  f.conta.falharDrive = 'User rate limit exceeded';
  const cota = N.executar(f.g, { id: 't', tipo_codigo: 'DRIVE.PASTA.CRIAR', payload: { pasta_superior_drive_id: 'pasta-raiz-ficticia', nome: 'x' } });
  assert.deepEqual([cota.resultado, cota.erro.codigo], ['FALHA_REPROCESSAVEL', 'COTA_EXCEDIDA']);
  assert.equal(N.executar(f.g, { id: 't', tipo_codigo: 'OUTRO.TIPO.QUALQUER' }).erro.codigo, 'TIPO_DESCONHECIDO');
  assert.equal(N.formatoPeloConteudo(Buffer.from('%PDF-1.7')), 'PDF');
  assert.equal(N.formatoPeloConteudo(Buffer.from('<html>')), null);
});

test('adaptador de ponta a ponta com o Worker: um ciclo conclui pasta, envio, e-mail e âncora; a conclusão perdida é retomada sem duplicar no Google; o e-mail perdido fica ENVIO_INCERTO', async () => {
  const c = await cenarioP3();
  try {
    await ligarAdaptador(c.db);
    const f = googleFalso();
    f.temporario.set('temporario-ficticio-1', Buffer.from('conteudo-ficticio-do-envio'));
    const arq = 'arquivo-mover-ficticio';
    f.objetos.set(arq, { id: arq, tipo: 'ARQUIVO', pai: 'pasta-raiz-ficticia', lixeira: false, props: {} });
    const s = sha('conteudo-ficticio-do-envio');
    await c.db.batch([
      c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ', 'Raiz', 'pasta-raiz-ficticia', 'NO_DRIVE', ?2)").bind(uuid(3000), INICIO),
      c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pessoa_id, pasta_superior_id, nome, estado, criada_em) VALUES (?1, 'PESSOA', ?2, ?3, 'Pasta', 'AGUARDANDO_CRIACAO', ?4)").bind(uuid(3001), P.ALUNO, uuid(3000), INICIO),
      c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, armazenamento_temporario_ref, recebido_em) VALUES (?1, 'RG', ?2, 'ENVIO_EQUIPE', 'rg.pdf', 'PDF', 26, ?3, 'AGUARDANDO_TRANSFERENCIA', 'temporario-ficticio-1', ?4)").bind(uuid(3002), P.ALUNO, s, INICIO),
      c.db.prepare("INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, payload_json, disponivel_em, criada_em) VALUES (?1, 'DRIVE.PASTA.CRIAR', 'doc', 'doc_pastas', ?2, 'pasta-ficticia-3001', 'PENDENTE', ?3, ?4, ?4)").bind(uuid(3010), uuid(3001), JSON.stringify({ pasta_superior_drive_id: 'pasta-raiz-ficticia', nome: 'Pasta' }), INICIO),
      c.db.prepare("INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, payload_json, disponivel_em, criada_em) VALUES (?1, 'DRIVE.ARQUIVO.ENVIAR', 'doc', 'doc_documentos', ?2, 'envio-ficticio-3002', 'PENDENTE', ?3, ?4, ?4)").bind(uuid(3011), uuid(3002), JSON.stringify({ pasta_drive_id: 'pasta-raiz-ficticia', temporario: 'temporario-ficticio-1', nome_arquivo: 'rg.pdf' }), INICIO),
    ]);
    await enviar(c, c.quem.aluno, uuid(3020));
    await selar(c.servico, c.db); await ancorar(c.servico, c.db);
    let n = 3100;
    const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
    // Ciclo com a conclusão do envio de arquivo "perdida" (o Worker não responde).
    const perdeu = (rota, corpo) => (rota === 'concluir' && corpo.tarefa_id === uuid(3011) ? Promise.resolve(null) : chamar(rota, corpo));
    const r1 = await N.ciclo(f.g, perdeu, () => uuid(++n));
    igual(r1.map((x) => [x.tipo, x.resposta]).sort(), [['AUD.ANCORA.EXPORTAR', 'SUCESSO'], ['DRIVE.ARQUIVO.ENVIAR', null], ['DRIVE.PASTA.CRIAR', 'SUCESSO'], ['GMAIL.MENSAGEM.ENVIAR', 'SUCESSO']]);
    assert.equal(f.conta.criadas, 2);
    assert.equal((await um(c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', uuid(3002))).estado, 'AGUARDANDO_TRANSFERENCIA');
    // A reserva vence; o próximo ciclo acha o arquivo pela gradipTarefa e conclui sem criar outro.
    await c.mover(mais((await um(c.db, 'SELECT reservada_ate FROM int_tarefas WHERE id = ?1', uuid(3011))).reservada_ate, 1));
    const r2 = await N.ciclo(f.g, chamar, () => uuid(++n));
    igual(r2.map((x) => [x.tipo, x.resposta]), [['DRIVE.ARQUIVO.ENVIAR', 'SUCESSO']]);
    assert.equal(f.conta.criadas, 2, 'nada duplicado no Drive');
    assert.deepEqual(await um(c.db, 'SELECT estado, drive_arquivo_id FROM doc_documentos WHERE id = ?1', uuid(3002)), { estado: 'NO_DRIVE', drive_arquivo_id: [...f.objetos.values()].find((o) => o.props?.gradipTarefa === uuid(3011)).id });
    assert.deepEqual(await um(c.db, 'SELECT estado, drive_pasta_id FROM doc_pastas WHERE id = ?1', uuid(3001)), { estado: 'NO_DRIVE', drive_pasta_id: [...f.objetos.values()].find((o) => o.props?.gradipTarefa === uuid(3010)).id });
    assert.equal((await um(c.db, 'SELECT estado FROM int_mensagens')).estado, 'ENVIADA');
    assert.equal(f.linhas.length, 1);
    // E-mail cuja conclusão se perde: na rodada seguinte, ENVIO_INCERTO, sem novo envio.
    await enviar(c, c.quem.aluno, uuid(3030), { id: uuid(3031), chave_envio: 'chave-ficticia-0002' });
    const perdeuEmail = (rota, corpo) => (rota === 'concluir' ? Promise.resolve(null) : chamar(rota, corpo));
    await N.ciclo(f.g, perdeuEmail, () => uuid(++n));
    assert.equal(f.enviados.length, 2);
    const t = await um(c.db, "SELECT id, reservada_ate FROM int_tarefas WHERE tipo_codigo = 'GMAIL.MENSAGEM.ENVIAR' AND estado = 'EM_EXECUCAO'");
    await c.mover(mais(t.reservada_ate, 1));
    await N.ciclo(f.g, chamar, () => uuid(++n));
    assert.equal(f.enviados.length, 2, 'nunca reenvia sozinho');
    assert.deepEqual(await um(c.db, 'SELECT estado, erro_codigo FROM int_tarefas WHERE id = ?1', t.id), { estado: 'FALHA_DEFINITIVA', erro_codigo: 'ENVIO_INCERTO' });
  } finally { await c.fechar(); }
});

test('DP-08 (c) de ponta a ponta: a página manda o arquivo ao adaptador com o bilhete; formato pelos primeiros bytes e SHA-256 conferidos; o efeito vale uma vez', async () => {
  const c = await cenarioP3();
  try {
    await ligarAdaptador(c.db);
    const f = googleFalso();
    const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
    const pdf = Buffer.from('%PDF-1.4\nconteudo ficticio do envio direto');
    const emitir = async (n, bytes = pdf) => (await pedir(c.api, 'POST', '/api/operacoes/DOC.BILHETE.EMITIR', { origem: ORIGEM_ALUNO, cookie: aluno, corpo: { execucao_id: uuid(n), dados: { id: uuid(n + 1), bilhete_id: uuid(n + 2), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', formato: 'PDF', tamanho_bytes: bytes.length, sha256: sha(bytes) } } })).corpo.devolvido.bilhete;
    let k = 3300;
    const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
    const b1 = await emitir(3200);
    const r = await N.receberArquivo(f.g, chamar, () => uuid(++k), { bilhete: b1, conteudo_base64: pdf.toString('base64') });
    igual(r, { ok: true, erro: null, documento_id: uuid(3201) });
    const salvo = [...f.objetos.values()].find((o) => o.props?.gradipDocumento === uuid(3201));
    assert.deepEqual([salvo.pai, sha(salvo.bytes)], ['pasta-recebidos-ficticia', sha(pdf)]);
    assert.deepEqual(await um(c.db, 'SELECT estado, drive_arquivo_id FROM doc_documentos WHERE id = ?1', uuid(3201)), { estado: 'NO_DRIVE', drive_arquivo_id: salvo.id });
    // Depois da conclusão, o mesmo bilhete só confirma: nada é gravado de novo (P3-B-02).
    const criadasAntes = f.conta.criadas;
    igual(await N.receberArquivo(f.g, chamar, () => uuid(++k), { bilhete: b1, conteudo_base64: pdf.toString('base64') }), { ok: true, erro: null, documento_id: uuid(3201), ja_concluido: true });
    assert.equal(f.conta.criadas, criadasAntes);
    // Conteúdo que não é PDF: recusado antes de gastar o bilhete.
    const b2 = await emitir(3210);
    igual(await N.receberArquivo(f.g, chamar, () => uuid(++k), { bilhete: b2, conteudo_base64: Buffer.from('<html>nao e pdf</html>').toString('base64') }), { ok: false, erro: 'FORMATO_NAO_ACEITO' });
    assert.equal((await um(c.db, 'SELECT usado_em FROM doc_bilhetes WHERE id = ?1', uuid(3212))).usado_em, null);
    // PDF diferente do declarado: o Worker registra FALHA_TRANSFERENCIA e nada fica no Drive.
    const criadas = f.conta.criadas;
    const outro = await N.receberArquivo(f.g, chamar, () => uuid(++k), { bilhete: b2, conteudo_base64: Buffer.from('%PDF-1.4\noutro conteudo').toString('base64') });
    igual(outro, { ok: false, erro: 'CONTEUDO_DIVERGENTE', documento_id: uuid(3211) });
    assert.equal(f.conta.criadas, criadas);
    assert.equal((await um(c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', uuid(3211))).estado, 'FALHA_TRANSFERENCIA');
  } finally { await c.fechar(); }
});
