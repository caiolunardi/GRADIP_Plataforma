// Segunda passada, 02/12/2026. Dados fictícios. D1 local. Sem rede de produto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cenarioP3, ENV_P3, entrar, pedir, ORIGEM_ALUNO, claims } from '../../../../tests/banco/apoio/p3.mjs';
import { uuid, um } from '../../../../tests/banco/apoio/cenario.mjs';
import { DECLARACAO } from '../../../../worker/banco/modulos/trt.mjs';
import { operacoes as operacoesDoc, formatoPeloConteudo } from '../../../../worker/banco/modulos/doc.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const env = { ...ENV_P3, MODULOS_HABILITADOS: ENV_P3.MODULOS_HABILITADOS + ',trt,doc' };
let serial = 910000;
const novo = () => uuid(++serial);

function nucleo() {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(RAIZ, 'adaptador/apps-script/Nucleo.js'), 'utf8'), sandbox);
  return sandbox.Nucleo;
}

async function aluno(t) {
  const c = await cenarioP3({ env });
  t.after(() => c.fechar());
  await c.db.prepare("INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES ('TRT_SERVICO','Trancamento','CONTINUO','trt',1,'2027-01-01T00:00:00.000Z')").run();
  const login = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(login.status, 200, JSON.stringify(login.corpo));
  c.cookie = login.enviar;
  c.chamar = (codigo, dados, exec = novo(), cookie = c.cookie) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { corpo: { execucao_id: exec, dados }, cookie, origem: ORIGEM_ALUNO });
  return c;
}

const pedido = (extra = {}) => ({
  id: novo(), chave_envio: novo(), nome_informado: 'Pessoa Ficticia Um', numero_usp_informado: '1000001',
  ingresso_ano: 2024, email_contato: 'um@exemplo.invalid', confirmou: true, ciente_pendente: true,
  declaracao_versao: DECLARACAO, divergencia: false, ...extra,
});

test('TRT: o ano de ingresso gravado é o do cliente, não o do vínculo', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const v = novo();
  const pessoa = (await um(c.db, "SELECT pessoa_id FROM ace_identidades WHERE email_login='um@exemplo.invalid'")).pessoa_id;
  await c.db.prepare("INSERT INTO pes_vinculos (id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES (?1,?2,'ALUNO','EQUIPE','2027-01-01T00:00:00.000Z')").bind(v, pessoa).run();
  await c.db.prepare('INSERT INTO pes_vinculos_aluno (vinculo_id,ingresso_ano,ingresso_semestre) VALUES (?1,2024,1)').bind(v).run();
  const r = await c.chamar('TRT.PEDIDO.ENVIAR', pedido({ ingresso_ano: 2000 }));
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal((await um(c.db, 'SELECT ingresso_ano_informado AS a FROM trt_pedidos WHERE solicitacao_id=?1', r.corpo.resultado.id)).a, 2000);
});

test('login novo não apaga a sessão anterior', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const segunda = await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO });
  assert.equal(segunda.status, 200);
  const antiga = await c.chamar('TRT.FORMULARIO.CONSULTAR', {});
  assert.equal(antiga.status, 200, JSON.stringify(antiga.corpo));
  const nova = await c.chamar('TRT.FORMULARIO.CONSULTAR', {}, novo(), segunda.enviar);
  assert.equal(nova.status, 200);
});

test('aluno não conclui pedido da equipe', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const r = await c.chamar('TRT.PEDIDO.CONCLUIR', { id: novo(), versao: 1 });
  assert.equal(r.status, 403);
});

test('API do banco: conta de aluno emite bilhete avulso com nome de caminho', { timeout: 180000 }, async (t) => {
  const c = await aluno(t);
  const fonte = readFileSync(join(RAIZ, 'laboratorio/trt-demo/worker.mjs'), 'utf8');
  assert.equal(fonte.includes("'DOC.BILHETE.EMITIR'"), false);
  const emitir = operacoesDoc.find((o) => o.codigo === 'DOC.BILHETE.EMITIR');
  const nome = '../fora\u0000nao';
  const nomeOk = '../segredo.pdf';
  assert.equal(emitir.validar({ id: novo(), bilhete_id: novo(), tipo_codigo: 'RG', nome_arquivo: nomeOk, formato: 'PDF', tamanho_bytes: 5, sha256: 'ab'.repeat(32) }), null);
  const id = novo();
  const r = await c.chamar('DOC.BILHETE.EMITIR', { id, bilhete_id: novo(), tipo_codigo: 'RG', nome_arquivo: nomeOk, formato: 'PDF', tamanho_bytes: 5, sha256: 'ab'.repeat(32) });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal(typeof r.corpo.devolvido?.bilhete, 'string');
  assert.equal((await um(c.db, 'SELECT nome_arquivo AS n FROM doc_documentos WHERE id=?1', id)).n, nomeOk);
  assert.equal(emitir.validar({ id: novo(), bilhete_id: novo(), tipo_codigo: 'RG', nome_arquivo: nome, formato: 'PDF', tamanho_bytes: 5, sha256: 'ab'.repeat(32) }), null);
});

test('adaptador: Reply-To fora da lista ainda sai; exceção depois de ENVIANDO não reenvia', () => {
  const N = nucleo();
  const enviados = [];
  const props = new Map();
  const g = {
    ambiente: 'homologacao',
    propriedades: { ler: (k) => (k === 'DESTINOS_PERMITIDOS' ? 'aluno@exemplo.invalid' : props.get(k) ?? null), gravar: (k, v) => props.set(k, v) },
    gmail: { enviar: (m) => { enviados.push(m); return 'id-1'; } },
  };
  const base = { id: 't1', tipo_codigo: 'GMAIL.MENSAGEM.ENVIAR', mensagem: { id: 'm1', assunto: 'A', corpo_texto: 'texto', responder_para: 'fora@exemplo.invalid', destinatarios: [{ papel: 'PARA', endereco: 'aluno@exemplo.invalid' }] } };
  const ok = N.executar(g, base);
  assert.equal(ok.resultado, 'SUCESSO');
  assert.equal(enviados[0].responderPara, 'fora@exemplo.invalid');
  props.clear();
  let n = 0;
  g.gmail.enviar = () => { n += 1; throw new Error('rede caiu antes do aceite'); };
  const primeira = N.executar(g, { ...base, mensagem: { ...base.mensagem, id: 'm2' } });
  assert.equal(primeira.resultado, 'INCERTO');
  assert.equal(n, 1);
  const segunda = N.executar(g, { ...base, mensagem: { ...base.mensagem, id: 'm2' } });
  assert.equal(segunda.resultado, 'INCERTO');
  assert.equal(n, 1);
});

test('adaptador: cabeçalho PDF seguido de HTML passa como PDF', () => {
  const N = nucleo();
  const bytes = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e]);
  assert.equal(formatoPeloConteudo(bytes), 'PDF');
  assert.equal(N.formatoPeloConteudo(bytes), 'PDF');
});

test('consulta do Drive interpola o id da pasta sem escapar aspas', () => {
  const fonte = readFileSync(join(RAIZ, 'adaptador/apps-script/Codigo.js'), 'utf8');
  assert.match(fonte, /"'" \+ pasta \+ "' in parents/);
  const pasta = "abc' or name contains '";
  const q = "'" + pasta + "' in parents and trashed = false";
  assert.equal(q.includes("or name contains"), true);
});
