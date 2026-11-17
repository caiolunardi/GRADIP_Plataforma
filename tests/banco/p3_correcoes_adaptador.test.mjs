// Mandato 10: regressões dos achados P3-B-01, P3-B-04 e P3-NB-01 da
// auditoria do mandato 09, com o núcleo e a FACHADA REAIS do adaptador
// (Nucleo.js e Codigo.js) e os serviços do Apps Script simulados
// (apoio/google_apps.mjs). Falham no código auditado (61707c9) e passam na
// correção. Nada sai para o Google: o simulador só registra as chamadas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { servicosGoogle, carregarAdaptador, comSinal, simples } from './apoio/google_apps.mjs';
import { appendFileSync } from 'node:fs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };

const CAMPOS = { NOME: 'Pessoa Ficticia', CURSO: 'Curso Ficticio', ANO: '2027 ($1 e \\ literais)' };
const PRONTO = 'Declaramos que Pessoa Ficticia cursa Curso Ficticio desde 2027 ($1 e \\ literais).';
const tarefaDoc = (id = 't-doc-1') => ({ id, tipo_codigo: 'DOCS.DOCUMENTO.GERAR', payload: { modelo: 'modelo-ficticio', pasta_drive_id: 'pasta-ficticia', nome: 'Declaracao ficticia', campos: CAMPOS } });
const copias = (s) => [...s.arquivos.values()].filter((a) => a.appProperties?.gradipTarefa);

for (const [caso, preparar] of [
  ['falha logo depois da cópia (abertura do documento)', (s) => { s.falhas.abrir = 1; }],
  ['falha depois de parte das substituições', (s) => { s.falhas.substituirNa = 2; }],
  ['falha depois de preencher, ao marcar PRONTO', (s) => { s.falhas.marcar = 1; }],
]) {
  test(`P3-B-01: ${caso}: a retomada completa a mesma cópia e só então devolve SUCESSO`, () => {
    const s = servicosGoogle();
    const { N, g } = carregarAdaptador(s);
    preparar(s);
    const primeira = simples(N.executar(g, tarefaDoc()));
    assert.equal(primeira.resultado, 'FALHA_REPROCESSAVEL');
    assert.equal(copias(s).length, 1);
    assert.notEqual(copias(s)[0].appProperties.gradipEstado, 'PRONTO', 'a cópia incompleta não fica PRONTO');
    const segunda = simples(N.executar(g, tarefaDoc()));
    assert.equal(segunda.resultado, 'SUCESSO', JSON.stringify(segunda));
    const [doc] = copias(s);
    assert.deepEqual([copias(s).length, s.conta.copias, doc.corpo, doc.appProperties.gradipEstado, segunda.retorno.drive_arquivo_id], [1, 1, PRONTO, 'PRONTO', doc.id]);
    registrar({ suite: 'correcoes', caso: `P3-B-01 ${caso}`, esperado: 'FALHA_REPROCESSAVEL, depois SUCESSO com o documento preenchido e uma cópia', obtido: `${primeira.resultado}, ${segunda.resultado}, ${copias(s).length} cópia, ${doc.appProperties.gradipEstado}` });
  });
}

test('P3-B-01: finalizado e com a resposta ao Worker perdida, a repetição devolve o mesmo documento sem copiar, abrir nem preencher de novo', () => {
  const s = servicosGoogle();
  const { N, g } = carregarAdaptador(s);
  const primeira = simples(N.executar(g, tarefaDoc()));
  assert.equal(primeira.resultado, 'SUCESSO');
  const antes = { ...s.conta };
  const repeticao = simples(N.executar(g, tarefaDoc()));
  assert.deepEqual([repeticao.resultado, repeticao.retorno.drive_arquivo_id, repeticao.retorno.reaproveitado], ['SUCESSO', primeira.retorno.drive_arquivo_id, true]);
  assert.deepEqual([s.conta.copias, s.conta.aberturas, s.conta.substituicoes], [antes.copias, antes.aberturas, antes.substituicoes]);
  assert.equal(copias(s)[0].corpo, PRONTO);
  // Os argumentos reais: cópia marcada COPIA, troca com escape do Java.
  registrar({ suite: 'correcoes', caso: 'P3-B-01 repetição depois da conclusão íntegra', esperado: 'SUCESSO reaproveitado, nenhuma cópia nova', obtido: `${repeticao.resultado}, ${s.conta.copias} cópia` });
});

test('P3-B-04: a fachada real passa PARA no primeiro argumento e CC e CCO nas opções cc e bcc; o CCO não aparece nos campos visíveis', () => {
  const s = servicosGoogle({ props: { DESTINOS_PERMITIDOS: 'visivel@exemplo.invalid,copia@exemplo.invalid,oculto@exemplo.invalid' } });
  const { N, g } = carregarAdaptador(s);
  const t = { id: 't-mail-1', tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', payload: {}, mensagem: { id: 'm-1', assunto: 'Ficticio', corpo_texto: 'Texto ficticio', destinatarios: [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }, { endereco: 'copia@exemplo.invalid', papel: 'CC' }, { endereco: 'oculto@exemplo.invalid', papel: 'CCO' }] } };
  const r = simples(N.executar(g, t));
  assert.equal(r.resultado, 'SUCESSO');
  assert.equal(s.rascunhos.length, 1);
  const [d] = s.rascunhos;
  assert.deepEqual([d.para, d.opcoes.cc, d.opcoes.bcc], ['visivel@exemplo.invalid', 'copia@exemplo.invalid', 'oculto@exemplo.invalid']);
  assert.equal(`${d.para},${d.opcoes.cc}`.includes('oculto@'), false);
  // A repetição não reenvia (marca ENVIADA).
  assert.equal(simples(N.executar(g, t)).retorno.ja_enviada, true);
  assert.equal(s.conta.enviados, 1);
  registrar({ suite: 'correcoes', caso: 'P3-B-04 papéis no Gmail', esperado: 'para=PARA, cc=CC, bcc=CCO', obtido: `para=${d.para}, cc=${d.opcoes.cc}, bcc=${d.opcoes.bcc}` });
});

test('P3-B-04: CC ou CCO fora da lista de teste, mensagem sem PARA e papel desconhecido são recusados antes de qualquer envio; o envio incerto não se repete', () => {
  const s = servicosGoogle({ props: { DESTINOS_PERMITIDOS: 'visivel@exemplo.invalid' } });
  const { N, g } = carregarAdaptador(s);
  const msg = (id, destinatarios) => ({ id: `t-${id}`, tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', payload: {}, mensagem: { id, assunto: 'Ficticio', corpo_texto: 'Texto', destinatarios } });
  const casos = [
    ['CCO fora da lista', msg('m-2', [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }, { endereco: 'real@outro.invalid', papel: 'CCO' }]), 'DESTINO_NAO_PERMITIDO'],
    ['CC fora da lista', msg('m-3', [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }, { endereco: 'real@outro.invalid', papel: 'CC' }]), 'DESTINO_NAO_PERMITIDO'],
    ['sem PARA', msg('m-4', [{ endereco: 'visivel@exemplo.invalid', papel: 'CCO' }]), 'SEM_DESTINATARIO_PARA'],
    ['papel desconhecido', msg('m-5', [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }, { endereco: 'visivel@exemplo.invalid', papel: 'RESPONDER' }]), 'PAPEL_NAO_SUPORTADO'],
  ];
  for (const [caso, t, codigo] of casos) {
    const r = simples(N.executar(g, t));
    assert.deepEqual([r.resultado, r.erro.codigo], ['FALHA_DEFINITIVA', codigo], caso);
    assert.equal(s.props.get(`gradip_msg_${t.mensagem.id}`), undefined, `${caso}: nem a marca ENVIANDO`);
    registrar({ suite: 'correcoes', caso: `P3-B-04 ${caso}`, esperado: `${codigo}, nada enviado`, obtido: `${r.erro.codigo}, ${s.rascunhos.length} rascunhos` });
  }
  assert.equal(s.rascunhos.length, 0);
  // Exceção do Gmail depois da marca: INCERTO, e a repetição não envia.
  s.falhas.rascunho = 1;
  const t = msg('m-6', [{ endereco: 'visivel@exemplo.invalid', papel: 'PARA' }]);
  assert.equal(simples(N.executar(g, t)).erro.codigo, 'ENVIO_INCERTO');
  assert.equal(simples(N.executar(g, t)).erro.codigo, 'ENVIO_INCERTO');
  assert.equal(s.conta.enviados, 0);
});

test('P3-NB-01: formato pelos primeiros bytes com Buffer (sem sinal) e com Byte[] do Apps Script (com sinal); PNG exige a assinatura inteira', () => {
  const { N } = carregarAdaptador(servicosGoogle());
  const amostras = {
    PDF: Buffer.from('%PDF-1.4\nficticio'),
    PNG: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
    JPEG: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]),
  };
  const obtido = Object.entries(amostras).map(([f, b]) => [f, N.formatoPeloConteudo(b), N.formatoPeloConteudo(comSinal(b))]);
  assert.deepEqual(obtido, [['PDF', 'PDF', 'PDF'], ['PNG', 'PNG', 'PNG'], ['JPEG', 'JPEG', 'JPEG']]);
  const invalidos = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x00, 0x00]), Buffer.from('<html>nao e pdf</html>'), Buffer.from([0xff, 0xd8])];
  for (const b of invalidos) assert.deepEqual([N.formatoPeloConteudo(b), N.formatoPeloConteudo(comSinal(b))], [null, null]);
  registrar({ suite: 'correcoes', caso: 'P3-NB-01 bytes com e sem sinal', esperado: 'PDF, PNG e JPEG nas duas representações; inválidos recusados', obtido: JSON.stringify(obtido) });
});
