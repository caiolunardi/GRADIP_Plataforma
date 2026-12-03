// Revisão independente do PR #72 (S-01 e SEG-007).
// Dados fictícios, D1 local e Google simulado. Não chama Cloudflare, Gmail nem Drive reais.
// O arquivo prova o contrato no código revisado e falha no produto anterior (d40dfe4)
// nos casos em que a barreira ainda não existia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cenarioP3, ENV_P3, entrar, pedir, adaptador, ligarAdaptador, ORIGEM_ALUNO } from '../../../../tests/banco/apoio/p3.mjs';
import { P, S, AGORA, uuid, sql, um } from '../../../../tests/banco/apoio/cenario.mjs';
import { DECLARACAO } from '../../../../worker/banco/modulos/trt.mjs';
import { reservadas } from '../../../../worker/banco/modulos/int.mjs';
import { servicosGoogle, carregarAdaptador, simples } from '../../../../tests/banco/apoio/google_apps.mjs';

const LOGIN = 'um@exemplo.invalid';
const PDF = Buffer.from('%PDF-1.4\nanexo ficticio da revisao');
const RAIZ_ID = uuid(870001);
const RAIZ_DRIVE = 'pasta-alunos-revisao';
const sha = (b) => createHash('sha256').update(b).digest('hex');
let seq = 870100;
const novo = () => uuid(++seq);

function dados(email, extra = {}) {
  return {
    id: novo(), chave_envio: novo(), nome_informado: 'Pessoa Ficticia Um', numero_usp_informado: '1000001',
    ingresso_ano: 2026, email_contato: email, confirmou: true, ciente_pendente: true, declaracao_versao: DECLARACAO, divergencia: false, ...extra,
  };
}

async function prepararTrt(t) {
  const c = await cenarioP3({ env: { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',trt' } });
  t.after(() => c.fechar());
  await c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES('TRT_REVISAO','TRT ficticio da revisao','CONTINUO','trt',1,?1)").bind(AGORA).run();
  const login = await entrar(c, { sub: 'sub-ficticio-1', email: LOGIN }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200);
  c.aluno = (d) => pedir(c.api, 'POST', '/api/operacoes/TRT.PEDIDO.ENVIAR', { origem: ORIGEM_ALUNO, cookie: login.enviar, corpo: { execucao_id: novo(), dados: d } });
  await c.db.prepare("UPDATE ace_sessoes SET portal='EQUIPE' WHERE id=?1").bind(S.EQUIPE).run();
  await c.db.prepare("INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES(?1,?2,'trt','ADMINISTRADOR','2027-01-01T00:00:00.000Z',?3,?4)").bind(novo(), P.EQUIPE, AGORA, P.GESTOR).run();
  c.equipe = (codigo, d) => c.servico.alterar(codigo, { identidade: c.quem.equipe, execucao_id: novo(), dados: d });
  c.gravarEmail = (email, pessoa = P.ALUNO, quando = AGORA) => c.db.prepare("INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES(?1,?2,'OUTRO',0,'EQUIPE',?3)").bind(email, pessoa, quando).run();
  c.tornarAtual = (email) => c.db.prepare('INSERT INTO pes_contatos(pessoa_id,email_usp,email_alternativo) VALUES(?1,?2,?3) ON CONFLICT(pessoa_id) DO UPDATE SET email_alternativo=excluded.email_alternativo').bind(P.ALUNO, LOGIN, email).run();
  c.copias = () => sql(c.db, "SELECT endereco,papel FROM int_mensagem_destinatarios WHERE papel='CC' ORDER BY endereco");
  return c;
}

async function enviar(c, email, extra) {
  const d = dados(email, extra);
  const r = await c.aluno(d);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  return d;
}

async function reservar(c) {
  await ligarAdaptador(c.db);
  const r = await adaptador(c, 'reservar', { execucao_id: novo() });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  return r.corpo.tarefas;
}

function executarGmail(tarefa, props) {
  const s = servicosGoogle({ props });
  const { N, g } = carregarAdaptador(s);
  return { s, enviado: simples(N.executar(g, tarefa)) };
}

async function prepararAnexo(t) {
  const c = await cenarioP3();
  t.after(() => c.fechar());
  await ligarAdaptador(c.db);
  await c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ_ALUNOS', 'Alunos', ?2, 'NO_DRIVE', ?3)").bind(RAIZ_ID, RAIZ_DRIVE, AGORA).run();
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-revisao', WORKER_URL: 'https://worker.ficticio.invalid', CLIENTE: 'ADAPTADOR_WORKSPACE', ENVIO_DIRETO: 'ABERTO' } });
  s.arquivos.set(RAIZ_DRIVE, { id: RAIZ_DRIVE, pasta: true, pai: null, lixeira: false, appProperties: {} });
  const carregado = carregarAdaptador(s);
  const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: LOGIN }, { origem: ORIGEM_ALUNO })).enviar;
  const op = (codigo, dadosOp) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { origem: ORIGEM_ALUNO, cookie: aluno, corpo: { execucao_id: novo(), dados: dadosOp } });
  const emitir = async (bytes = PDF) => {
    const id = novo();
    const r = await op('DOC.BILHETE.EMITIR', { id, bilhete_id: novo(), tipo_codigo: 'DOCUMENTO_ALUNO', nome_arquivo: 'comprovante.pdf', formato: 'PDF', tamanho_bytes: bytes.length, sha256: sha(bytes) });
    assert.equal(r.corpo.resposta, 'SUCESSO', JSON.stringify(r.corpo));
    return { id, bilhete: r.corpo.devolvido.bilhete };
  };
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  const receber = (bilhete, bytes = PDF) => Promise.resolve(carregado.N.receberArquivo(carregado.g, chamar, novo, { bilhete, conteudo_base64: bytes.toString('base64') })).then(simples);
  const pastaLegado = (id, nome) => s.arquivos.set(id, { id, pasta: true, pai: RAIZ_DRIVE, nome, lixeira: false, appProperties: {} });
  const pastasNovas = () => [...s.arquivos.values()].filter((a) => a.pasta && a.pai === RAIZ_DRIVE && !String(a.id).startsWith('legado-') && !String(a.id).startsWith('parcial-'));
  return { c, s, N: carregado.N, g: carregado.g, R: carregado.R, P: carregado.P, emitir, receber, pastaLegado, pastasNovas };
}

function busca(s, impl) {
  const listar = s.servicos.Drive.Files.list;
  s.servicos.Drive.Files.list = (op) => (op.q.includes('name contains') ? impl(op, listar) : listar(op));
}

const EXATA = 'Pessoa Ficticia Um 1000001';
const item = (id, nome = EXATA) => ({ id, name: nome });

async function semPastaEscolhida(x, id) {
  assert.equal(x.s.conta.criados, 0);
  assert.equal((await sql(x.c.db, "SELECT 1 FROM doc_pastas WHERE finalidade='PESSOA'")).length, 0);
  assert.equal((await um(x.c.db, 'SELECT estado FROM doc_documentos WHERE id=?1', id)).estado, 'AGUARDANDO_TRANSFERENCIA');
  assert.equal([...x.s.arquivos.values()].filter((f) => f.appProperties?.gradipDocumento === id).length, 0);
}

test('S-01: fila anterior com cópia livre não sai em produção nem na homologação', async (t) => {
  const c = await prepararTrt(t);
  const d = await enviar(c, LOGIN);
  const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', d.id);
  await c.db.prepare("INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel) VALUES(?1,'terceiro.fila@provedor.invalid','CC')").bind(m.mensagem_id).run();
  const tarefas = await reservar(c);
  const tarefa = tarefas.find((x) => x.mensagem?.id === m.mensagem_id);
  assert.deepEqual(tarefa.mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
  const prod = executarGmail(tarefa, { AMBIENTE: 'producao' });
  assert.equal(prod.enviado.resultado, 'SUCESSO');
  assert.equal(prod.s.rascunhos.length, 1);
  assert.equal(prod.s.rascunhos[0].para, LOGIN);
  assert.equal(prod.s.rascunhos[0].opcoes.cc, undefined);
  const homo = executarGmail(tarefa, { AMBIENTE: 'homologacao', DESTINOS_PERMITIDOS: LOGIN });
  assert.equal(homo.enviado.resultado, 'SUCESSO');
  assert.equal(homo.s.rascunhos[0].opcoes.cc, undefined);
  assert.equal((await um(c.db, "SELECT count(*) n FROM int_mensagem_destinatarios WHERE mensagem_id=?1 AND papel='CC'", m.mensagem_id)).n, 1);
});

test('S-01: contato removido ou trocado entre o pedido e a reserva não é copiado nem substituído', async (t) => {
  const c = await prepararTrt(t);
  const removido = 'removido.ficticio@provedor.invalid';
  const trocado = 'trocado.ficticio@provedor.invalid';
  const novoContato = 'novo.ficticio@provedor.invalid';
  await c.gravarEmail(removido);
  await c.tornarAtual(removido);
  const a = await enviar(c, removido);
  await c.db.prepare('UPDATE pes_contatos SET email_alternativo=NULL WHERE pessoa_id=?1').bind(P.ALUNO).run();
  await c.db.prepare('DELETE FROM pes_emails WHERE endereco=?1').bind(removido).run();
  await c.gravarEmail(trocado);
  await c.tornarAtual(trocado);
  const b = await enviar(c, trocado);
  await c.gravarEmail(novoContato, P.ALUNO, '2027-03-02T00:00:00.000Z');
  await c.tornarAtual(novoContato);
  const tarefas = await reservar(c);
  for (const id of [a.id, b.id]) {
    const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', id);
    const tarefa = tarefas.find((x) => x.mensagem?.id === m.mensagem_id);
    assert.deepEqual(tarefa.mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
    const prod = executarGmail(tarefa, { AMBIENTE: 'producao' });
    assert.equal(prod.enviado.resultado, 'SUCESSO');
    assert.equal(prod.s.rascunhos[0].opcoes.cc, undefined);
  }
  const gravadas = (await c.copias()).map((x) => x.endereco);
  assert.deepEqual(gravadas, [removido, trocado]);
  assert.equal(gravadas.includes(novoContato), false);
});

test('S-01: Gmail que não é contato atual não entra em cópia; o que é contato sai em produção e a lista da homologação continua valendo', async (t) => {
  const c = await prepararTrt(t);
  const livre = 'livre.ficticio@gmail.com';
  const proprio = 'alternativo.ficticio@gmail.com';
  const d = await enviar(c, livre);
  const tarefasLivres = await reservar(c);
  const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', d.id);
  const livreTarefa = tarefasLivres.find((x) => x.mensagem?.id === m.mensagem_id);
  assert.deepEqual(livreTarefa.mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
  const prodLivre = executarGmail(livreTarefa, { AMBIENTE: 'producao' });
  assert.equal(prodLivre.enviado.resultado, 'SUCESSO');
  assert.equal(prodLivre.s.conta.enviados, 1);
  assert.equal(prodLivre.s.rascunhos[0].opcoes.cc, undefined);
  const homoLivre = executarGmail(livreTarefa, { AMBIENTE: 'homologacao', DESTINOS_PERMITIDOS: LOGIN });
  assert.equal(homoLivre.enviado.resultado, 'SUCESSO');
  assert.equal(homoLivre.s.rascunhos[0].opcoes.cc, undefined);

  await c.gravarEmail(proprio);
  await c.tornarAtual(proprio);
  const e = await enviar(c, proprio);
  const tarefas = await reservar(c);
  const mp = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', e.id);
  const tarefa = tarefas.find((x) => x.mensagem?.id === mp.mensagem_id);
  assert.ok(tarefa.mensagem.destinatarios.some((x) => x.papel === 'CC' && x.endereco === proprio));
  const prod = executarGmail(tarefa, { AMBIENTE: 'producao' });
  assert.equal(prod.enviado.resultado, 'SUCESSO');
  assert.equal(prod.s.rascunhos[0].opcoes.cc, proprio);
  const bloqueado = executarGmail(tarefa, { AMBIENTE: 'homologacao', DESTINOS_PERMITIDOS: LOGIN });
  assert.equal(bloqueado.enviado.resultado, 'FALHA_DEFINITIVA');
  assert.equal(bloqueado.enviado.erro.codigo, 'DESTINO_NAO_PERMITIDO');
  assert.equal(bloqueado.s.rascunhos.length, 0);
  const permitido = executarGmail(tarefa, { AMBIENTE: 'homologacao', DESTINOS_PERMITIDOS: `${LOGIN},${proprio}` });
  assert.equal(permitido.enviado.resultado, 'SUCESSO');
  assert.equal(permitido.s.rascunhos[0].opcoes.cc, proprio);
});

test('S-01: recibo, aviso e indeferimento não copiam contato da equipe, histórico, pessoa arquivada ou incorporada', async (t) => {
  const c = await prepararTrt(t);
  const historico = 'historico.ficticio@provedor.invalid';
  await c.gravarEmail(historico, P.ALUNO, '2020-01-01T00:00:00.000Z');
  await c.gravarEmail('atual.ficticio@provedor.invalid');
  await c.tornarAtual('atual.ficticio@provedor.invalid');
  const livre = await enviar(c, 'dois@exemplo.invalid');
  const velho = await enviar(c, historico);
  assert.equal((await c.equipe('TRT.ALUNO.AVISAR', { id: livre.id, versao: 1, modelo: 'LIVRE', texto: 'Orientacao ficticia da revisao.' })).resposta, 'SUCESSO');
  assert.equal((await c.equipe('TRT.PEDIDO.INDEFERIR', { id: livre.id, versao: 1, motivo: 'Motivo ficticio da revisao.' })).resposta, 'SUCESSO');
  assert.deepEqual(await c.copias(), []);

  const arquivado = 'arquivado.ficticio@provedor.invalid';
  await c.gravarEmail(arquivado);
  await c.tornarAtual(arquivado);
  const pedArquivo = await enviar(c, arquivado);
  await c.db.prepare('UPDATE pes_pessoas SET arquivada_em=?1 WHERE id=?2').bind(AGORA, P.ALUNO).run();
  const tarefas = await reservar(c);
  const mid = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', pedArquivo.id);
  assert.deepEqual(tarefas.find((x) => x.mensagem?.id === mid.mensagem_id).mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
  await c.db.prepare('UPDATE pes_pessoas SET arquivada_em=NULL WHERE id=?1').bind(P.ALUNO).run();

  const incorporado = 'incorporado.ficticio@provedor.invalid';
  await c.gravarEmail(incorporado);
  await c.tornarAtual(incorporado);
  const pedInc = await enviar(c, incorporado);
  await c.db.prepare('UPDATE pes_pessoas SET incorporada_por_id=?1, incorporada_em=?2 WHERE id=?3').bind(P.OUTRA, AGORA, P.ALUNO).run();
  const tarefas2 = await reservar(c);
  const mid2 = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', pedInc.id);
  const tarefaInc = tarefas2.find((x) => x.mensagem?.id === mid2.mensagem_id);
  assert.ok(tarefaInc, 'a tarefa ainda pendente precisa ser reservada');
  assert.deepEqual(tarefaInc.mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
  assert.equal((await um(c.db, "SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC' AND endereco=?1", historico)).n, 0);
  assert.equal((await um(c.db, "SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC' AND endereco='dois@exemplo.invalid'")).n, 0);
  assert.ok(velho.id);
});

test('S-01: identificação pendente não entrega a cópia; a releitura depois da confirmação só mantém contato ainda atual', async (t) => {
  const c = await prepararTrt(t);
  const email = 'pendente.ficticio@provedor.invalid';
  await c.gravarEmail(email);
  await c.tornarAtual(email);
  const d = await enviar(c, email, { divergencia: true, nome_informado: 'Nome Divergente Ficticio' });
  const ped = await um(c.db, 'SELECT identificacao_estado, solicitante_pessoa_id FROM sol_solicitacoes WHERE id=?1', d.id);
  assert.equal(ped.identificacao_estado, 'PENDENTE');
  assert.equal(ped.solicitante_pessoa_id, null);
  assert.equal((await um(c.db, "SELECT count(*) n FROM int_mensagem_destinatarios WHERE papel='CC' AND endereco=?1", email)).n, 1);
  const tarefas = await reservar(c);
  const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', d.id);
  assert.deepEqual(tarefas.find((x) => x.mensagem?.id === m.mensagem_id).mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
});

test('S-01: payload já montado não é recolhido; uma leitura nova, após a troca, omite a cópia', async (t) => {
  const c = await prepararTrt(t);
  const email = 'janela.ficticio@provedor.invalid';
  await c.gravarEmail(email);
  await c.tornarAtual(email);
  const d = await enviar(c, email);
  const tarefas = await reservar(c);
  const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', d.id);
  const tarefa = tarefas.find((x) => x.mensagem?.id === m.mensagem_id);
  assert.ok(tarefa.mensagem.destinatarios.some((x) => x.papel === 'CC' && x.endereco === email));
  await c.tornarAtual(null);
  const prod = executarGmail(tarefa, { AMBIENTE: 'producao' });
  assert.equal(prod.enviado.resultado, 'SUCESSO');
  assert.equal(prod.s.rascunhos[0].opcoes.cc, email);
  const relida = await reservadas(c.db, [tarefa.reserva_id]);
  assert.deepEqual(relida[0].mensagem.destinatarios, [{ endereco: LOGIN, papel: 'PARA' }]);
});

test('S-01: o filtro da remessa não altera cópia de hab, exc, trp nem a sessão', async (t) => {
  const c = await prepararTrt(t);
  const marcados = [];
  for (const modulo of ['hab', 'exc', 'trp']) {
    const d = await enviar(c, LOGIN);
    const m = await um(c.db, 'SELECT mensagem_id FROM sol_notificacoes WHERE solicitacao_id=?1', d.id);
    await c.db.prepare("INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel) VALUES(?1,'copia.outro.modulo@provedor.invalid','CC')").bind(m.mensagem_id).run();
    await c.db.prepare('UPDATE int_mensagens SET modulo_codigo=?1 WHERE id=?2').bind(modulo, m.mensagem_id).run();
    await c.db.prepare('UPDATE int_tarefas SET modulo_codigo=?1 WHERE entidade_id=?2').bind(modulo, m.mensagem_id).run();
    marcados.push({ modulo, id: m.mensagem_id });
  }
  const tarefas = await reservar(c);
  for (const item of marcados) {
    const msg = tarefas.find((x) => x.mensagem?.id === item.id)?.mensagem;
    assert.ok(msg, item.modulo);
    assert.ok(msg.destinatarios.some((x) => x.papel === 'CC' && x.endereco === 'copia.outro.modulo@provedor.invalid'), item.modulo);
  }
  assert.equal((await um(c.db, 'SELECT count(*) n FROM ace_sessoes')).n >= 1, true);
});

test('SEG-007: pasta exata só na terceira página é reutilizada; duas exatas, uma depois da página 2, recusam', async (t) => {
  for (const ambigua of [false, true]) {
    const x = await prepararAnexo(t);
    const tudo = Array.from({ length: 201 }, (_, i) => item(`parcial-pagina-${String(i).padStart(3, '0')}`, `Outra Pessoa 91000001${i}`));
    if (ambigua) tudo[0] = item('legado-exata-p1');
    tudo.push(item('legado-exata-p3'));
    let consultas = 0;
    busca(x.s, (op) => {
      consultas += 1;
      assert.equal(op.pageSize, 100);
      assert.match(op.fields, /nextPageToken/);
      assert.match(op.fields, /incompleteSearch/);
      const inicio = Number(op.pageToken ?? 0);
      const files = tudo.slice(inicio, inicio + op.pageSize);
      const fim = inicio + op.pageSize;
      return { files, ...(fim < tudo.length ? { nextPageToken: String(fim) } : {}) };
    });
    const a = await x.emitir();
    const r = await x.receber(a.bilhete);
    assert.ok(consultas >= 3, String(consultas));
    if (ambigua) {
      assert.equal(r.erro, 'PASTA_DO_ALUNO_AMBIGUA');
      await semPastaEscolhida(x, a.id);
    } else {
      assert.equal(r.ok, true, JSON.stringify(r));
      assert.equal((await um(x.c.db, "SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=?1", P.ALUNO)).drive_pasta_id, 'legado-exata-p3');
      assert.equal(x.pastasNovas().length, 0);
    }
  }
});

test('SEG-007: o simulador e o código percorrem a terceira página antes de criar ou escolher', async (t) => {
  const x = await prepararAnexo(t);
  for (let i = 0; i < 201; i++) x.pastaLegado(`parcial-simul-${String(i).padStart(3, '0')}`, `Outra Pessoa 91000001${i}`);
  x.pastaLegado('legado-exata-sim', EXATA);
  const a = await x.emitir();
  const r = await x.receber(a.bilhete);
  const paginas = x.s.listagens.filter((q) => q.q.includes('name contains'));
  assert.ok(paginas.length >= 3, JSON.stringify(paginas.map((p) => p.pageToken ?? null)));
  assert.equal(paginas[0].pageSize, 100);
  assert.ok(paginas[1].pageToken);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal((await um(x.c.db, "SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=?1", P.ALUNO)).drive_pasta_id, 'legado-exata-sim');
});

test('SEG-007: página vazia no meio não encerra; o mesmo id repetido não esconde outra pasta exata', async (t) => {
  const x = await prepararAnexo(t);
  const paginas = [
    { files: Array.from({ length: 100 }, (_, i) => item(`parcial-vazia-${i}`, `Outra Pessoa 91000001${i}`)), nextPageToken: 'meio-vazio' },
    { files: [], nextPageToken: 'depois-do-vazio' },
    { files: [item('legado-exata-aaa')], nextPageToken: 'repete-id' },
    { files: [item('legado-exata-aaa')], nextPageToken: 'segunda-exata' },
    { files: [item('legado-exata-bbb', EXATA)] },
  ];
  let i = 0;
  busca(x.s, () => paginas[i++]);
  const a = await x.emitir();
  const r = await x.receber(a.bilhete);
  assert.equal(r.erro, 'PASTA_DO_ALUNO_AMBIGUA');
  assert.equal(i, 5);
  await semPastaEscolhida(x, a.id);
});

for (const modo of ['incompleta_com_candidato', 'token_repetido_com_candidato', 'token_antigo', 'limite_com_candidato']) {
  test(`SEG-007: busca ${modo} não escolhe a pasta já vista nem cria outra`, async (t) => {
    const x = await prepararAnexo(t);
    let i = 0;
    busca(x.s, () => {
      i += 1;
      if (modo === 'incompleta_com_candidato') return { files: [item('legado-exata-p1')], incompleteSearch: true, nextPageToken: 'ainda' };
      if (modo === 'token_repetido_com_candidato') {
        return i === 1
          ? { files: [item('legado-exata-p1')], nextPageToken: 'mesmo' }
          : { files: [item('legado-exata-p2')], nextPageToken: 'mesmo' };
      }
      if (modo === 'token_antigo') {
        return [
          { files: [item('legado-exata-p1')], nextPageToken: 'A' },
          { files: [], nextPageToken: 'B' },
          { files: [item('legado-exata-p2')], nextPageToken: 'A' },
        ][i - 1];
      }
      return { files: i === 1 ? [item('legado-exata-p1')] : [], nextPageToken: `continua-${i}` };
    });
    const a = await x.emitir();
    const r = await x.receber(a.bilhete);
    assert.equal(r.ok, false);
    assert.equal(r.erro, 'BUSCA_DA_PASTA_INCOMPLETA');
    assert.ok(i <= 100);
    await semPastaEscolhida(x, a.id);
  });
}

test('SEG-007: falha no meio, depois de uma candidata, não cria nem escolhe pasta', async (t) => {
  const x = await prepararAnexo(t);
  let i = 0;
  busca(x.s, () => {
    i += 1;
    if (i === 1) return { files: [item('legado-exata-p1')], nextPageToken: 'proxima' };
    throw new Error('falha ficticia no meio da busca');
  });
  const a = await x.emitir();
  await assert.rejects(() => x.receber(a.bilhete), /falha ficticia no meio da busca/);
  assert.equal(i, 2);
  await semPastaEscolhida(x, a.id);

  const y = await prepararAnexo(t);
  let j = 0;
  busca(y.s, () => {
    j += 1;
    if (j === 1) return { files: [item('legado-exata-p1')], nextPageToken: 'proxima' };
    throw new Error('falha ficticia no meio da busca');
  });
  y.s.web.responder = () => ({
    resposta: 'SUCESSO',
    resultado: {
      documento_id: 'doc-ficticio-revisao', nome_arquivo: 'comprovante.pdf', formato: 'PDF', tamanho_bytes: PDF.length,
      sha256: sha(PDF), concluido: false, estado: 'AGUARDANDO_TRANSFERENCIA', transferencia_id: novo(),
      destino: { pessoa_id: P.ALUNO, numero_usp: '1000001', pasta_nome: EXATA, pasta_superior_drive_id: RAIZ_DRIVE },
    },
  });
  const bilhete = 'a'.repeat(43);
  // doPost é o caminho do Web App: UrlFetch síncrono, como no Apps Script.
  const saida = y.P({ postData: { type: 'text/plain', contents: JSON.stringify({ bilhete, conteudo_base64: PDF.toString('base64') }) } });
  const bruto = JSON.parse(saida.texto);
  assert.equal(bruto.ok, false);
  assert.equal(bruto.erro, 'FALHA_TEMPORARIA');
  assert.equal(y.s.conta.criados, 0);
  assert.equal(j, 2);
});

test('SEG-007: busca incompleta deixa o bilhete retomável e a pasta registrada não depende dessa busca', async (t) => {
  const x = await prepararAnexo(t);
  let falhas = 0;
  busca(x.s, (op, listar) => {
    falhas += 1;
    if (falhas === 1) return { files: [item('legado-exata-p1')], incompleteSearch: true };
    return listar(op);
  });
  const a = await x.emitir();
  assert.equal((await x.receber(a.bilhete)).erro, 'BUSCA_DA_PASTA_INCOMPLETA');
  assert.equal((await x.receber(a.bilhete)).erro, 'TRANSFERENCIA_EM_CURSO');
  assert.equal(x.s.conta.criados, 0);
  await x.c.mover('2027-03-01T12:02:05.000Z');
  x.pastaLegado('legado-exata-retomada', EXATA);
  const deNovo = await x.receber(a.bilhete);
  assert.equal(deNovo.ok, true, JSON.stringify(deNovo));
  assert.equal((await um(x.c.db, "SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=?1", P.ALUNO)).drive_pasta_id, 'legado-exata-retomada');

  const y = await prepararAnexo(t);
  const pasta = novo();
  await y.c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PESSOA', ?2, 'Pasta ja escolhida', 'pasta-ja-registrada', 'NO_DRIVE', ?3)").bind(pasta, P.ALUNO, AGORA).run();
  y.s.arquivos.set('pasta-ja-registrada', { id: 'pasta-ja-registrada', pasta: true, pai: RAIZ_DRIVE, nome: EXATA, lixeira: false, appProperties: {} });
  busca(y.s, () => { throw new Error('a busca de legado nao devia rodar'); });
  const b = await y.emitir();
  assert.equal((await y.receber(b.bilhete)).ok, true);
  assert.equal([...y.s.arquivos.values()].find((f) => f.appProperties?.gradipDocumento === b.id).pai, 'pasta-ja-registrada');
});
