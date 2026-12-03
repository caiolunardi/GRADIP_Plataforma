// Anexos na pasta do aluno (DOC-R07, DOC-R10; migration 0059). O núcleo e a
// fachada REAIS do adaptador (Nucleo.js e Codigo.js, com o Drive simulado)
// falam com a API real do Worker no D1 local. Com a pasta dos alunos
// configurada, o arquivo vai para a pasta do aluno: a registrada, a do
// legado achada pelo Nº USP ou uma nova "Nome completo Nº USP".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cenarioP3, adaptador, ligarAdaptador, entrar, pedir, ORIGEM_ALUNO } from './apoio/p3.mjs';
import { uuid, um, sql, P, INICIO } from './apoio/cenario.mjs';
import { servicosGoogle, carregarAdaptador, simples } from './apoio/google_apps.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const PDF = Buffer.from('%PDF-1.4\nanexo ficticio do aluno');
const RAIZ_ID = uuid(880001);
const RAIZ_DRIVE = 'pasta-alunos-ficticia';

async function preparar({ raiz = true } = {}) {
  const c = await cenarioP3();
  await ligarAdaptador(c.db);
  if (raiz) await c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ_ALUNOS', 'Alunos', ?2, 'NO_DRIVE', ?3)").bind(RAIZ_ID, RAIZ_DRIVE, INICIO).run();
  const s = servicosGoogle({ props: { PASTA_RECEBIDOS_ID: 'pasta-recebidos-ficticia' } });
  s.arquivos.set(RAIZ_DRIVE, { id: RAIZ_DRIVE, pasta: true, pai: null, lixeira: false, appProperties: {} });
  const { N, g } = carregarAdaptador(s);
  const aluno = (await entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO })).enviar;
  let n = 880100;
  const novo = () => uuid(++n);
  const op = (codigo, dados) => pedir(c.api, 'POST', '/api/operacoes/' + codigo, { origem: ORIGEM_ALUNO, cookie: aluno, corpo: { execucao_id: novo(), dados } });
  const emitir = async (bytes = PDF) => {
    const id = novo();
    const r = await op('DOC.BILHETE.EMITIR', { id, bilhete_id: novo(), tipo_codigo: 'DOCUMENTO_ALUNO', nome_arquivo: 'comprovante.pdf', formato: 'PDF', tamanho_bytes: bytes.length, sha256: sha(bytes) });
    return { r: r.corpo, id, bilhete: r.corpo.devolvido?.bilhete };
  };
  const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
  const receber = (bilhete, bytes = PDF) => Promise.resolve(N.receberArquivo(g, chamar, novo, { bilhete, conteudo_base64: bytes.toString('base64') })).then(simples);
  const pastasDe = (pai) => [...s.arquivos.values()].filter((a) => a.pasta && a.pai === pai);
  const pastaLegado = (id, nome) => s.arquivos.set(id, { id, pasta: true, pai: RAIZ_DRIVE, nome, lixeira: false, appProperties: {} });
  return { c, s, op, emitir, receber, pastasDe, pastaLegado };
}
const com = (fn, o) => async () => { const x = await preparar(o); try { await fn(x); } finally { await x.c.fechar(); } };

test('0059: pasta dos alunos (uma só), tipo DOCUMENTO_ALUNO e consulta dos próprios documentos', com(async ({ c }) => {
  assert.deepEqual(await um(c.db, "SELECT ativo FROM doc_finalidades_pasta WHERE codigo = 'RAIZ_ALUNOS'"), { ativo: 1 });
  assert.deepEqual((await sql(c.db, "SELECT formato_codigo FROM doc_tipo_formatos WHERE tipo_codigo = 'DOCUMENTO_ALUNO' ORDER BY 1")).map((x) => x.formato_codigo), ['JPEG', 'PDF', 'PNG']);
  await assert.rejects(c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ_ALUNOS', 'Outra', 'outra-pasta-alunos', 'NO_DRIVE', ?2)").bind(uuid(880002), INICIO).run());
  assert.deepEqual(await um(c.db, "SELECT natureza, exige FROM ace_operacoes WHERE codigo = 'DOC.DOCUMENTOS.CONSULTAR'"), { natureza: 'LEITURA', exige: 'CONTA_INSTITUCIONAL' });
}));

test('DOC-R10: sem pasta, o adaptador cria "Nome completo Nº USP" na pasta dos alunos, registra a pasta e o segundo envio usa a mesma', com(async (x) => {
  const antes = await x.op('DOC.DOCUMENTOS.CONSULTAR', {});
  assert.deepEqual(antes.corpo.resultado, { pasta: 'SERA_CRIADA', documentos: [] });
  const a = await x.emitir();
  assert.equal(a.r.resposta, 'SUCESSO', JSON.stringify(a.r));
  assert.deepEqual(await x.receber(a.bilhete), { ok: true, erro: null, documento_id: a.id });
  const [pasta] = x.pastasDe(RAIZ_DRIVE);
  assert.equal(pasta.nome, 'Pessoa Ficticia Um 1000001');
  assert.equal(pasta.appProperties.gradipPessoa, P.ALUNO);
  const reg = await um(x.c.db, "SELECT id, pasta_superior_id, nome, drive_pasta_id, estado FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = ?1", P.ALUNO);
  assert.deepEqual({ ...reg, id: undefined }, { id: undefined, pasta_superior_id: RAIZ_ID, nome: 'Pessoa Ficticia Um 1000001', drive_pasta_id: pasta.id, estado: 'NO_DRIVE' });
  const arquivo = [...x.s.arquivos.values()].find((f) => f.appProperties?.gradipDocumento === a.id);
  assert.equal(arquivo.pai, pasta.id);
  assert.deepEqual(await um(x.c.db, 'SELECT estado, pasta_id, drive_arquivo_id FROM doc_documentos WHERE id = ?1', a.id), { estado: 'NO_DRIVE', pasta_id: reg.id, drive_arquivo_id: arquivo.id });
  assert.ok((await sql(x.c.db, "SELECT 1 FROM aud_alteracoes WHERE tabela = 'doc_pastas' AND registro_id = ?1 AND operacao_registro = 'INCLUSAO'", reg.id)).length);

  const b = await x.emitir(Buffer.from('%PDF-1.4\nsegundo anexo ficticio'));
  assert.deepEqual(await x.receber(b.bilhete, Buffer.from('%PDF-1.4\nsegundo anexo ficticio')), { ok: true, erro: null, documento_id: b.id });
  assert.equal(x.pastasDe(RAIZ_DRIVE).length, 1);
  assert.equal((await um(x.c.db, 'SELECT pasta_id FROM doc_documentos WHERE id = ?1', b.id)).pasta_id, reg.id);

  // DOC-R08: o aluno vê nome e situação, nunca o ID do Drive.
  const depois = await x.op('DOC.DOCUMENTOS.CONSULTAR', {});
  assert.equal(depois.corpo.resultado.pasta, 'PRONTA');
  assert.deepEqual(depois.corpo.resultado.documentos.map((d) => [d.nome_arquivo, d.estado, d.tipo]).sort(), [['comprovante.pdf', 'NO_DRIVE', 'Documento enviado pelo aluno'], ['comprovante.pdf', 'NO_DRIVE', 'Documento enviado pelo aluno']]);
  const texto = JSON.stringify(depois.corpo);
  assert.ok(!texto.includes(pasta.id) && !texto.includes(arquivo.id) && !texto.includes(RAIZ_DRIVE));
  assert.equal((await sql(x.c.db, 'PRAGMA foreign_key_check')).length, 0);
}));

test('DOC-R10: a pasta do legado com o Nº USP no nome é reaproveitada; número parecido não conta; duas candidatas recusam sem gravar', com(async (x) => {
  x.pastaLegado('pasta-legado-parecida', 'Outra Pessoa 10000012');
  x.pastaLegado('pasta-legado-certa', 'Pessoa Ficticia Um  1000001');
  const a = await x.emitir();
  assert.deepEqual(await x.receber(a.bilhete), { ok: true, erro: null, documento_id: a.id });
  assert.equal(x.pastasDe(RAIZ_DRIVE).length, 2);
  assert.equal((await um(x.c.db, "SELECT drive_pasta_id FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = ?1", P.ALUNO)).drive_pasta_id, 'pasta-legado-certa');
}));

test('DOC-R10: duas pastas do legado com o mesmo Nº USP: PASTA_DO_ALUNO_AMBIGUA, nada criado nem registrado', com(async (x) => {
  x.pastaLegado('pasta-legado-a', 'Pessoa Ficticia Um 1000001');
  x.pastaLegado('pasta-legado-b', 'PESSOA FICTICIA UM 1000001');
  const a = await x.emitir();
  assert.deepEqual(await x.receber(a.bilhete), { ok: false, erro: 'PASTA_DO_ALUNO_AMBIGUA', documento_id: a.id });
  assert.equal([...x.s.arquivos.values()].filter((f) => f.appProperties?.gradipDocumento === a.id).length, 0);
  assert.equal((await sql(x.c.db, "SELECT 1 FROM doc_pastas WHERE finalidade = 'PESSOA'")).length, 0);
  assert.equal((await um(x.c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', a.id)).estado, 'AGUARDANDO_TRANSFERENCIA');
}));

for(const ambigua of [false,true])test(`SEG-007: pasta exata na página seguinte ${ambigua?'revela ambiguidade':'é reutilizada sem duplicar'}`,com(async x=>{
  if(ambigua)x.pastaLegado('pasta-exata-primeira','Pessoa Ficticia Um 1000001');
  for(let i=0;i<100;i++)x.pastaLegado('pasta-parcial-'+i,'Outra Pessoa 91000001'+i);
  x.pastaLegado('pasta-exata-seguinte','Pessoa Ficticia Um 1000001');
  const a=await x.emitir(),r=await x.receber(a.bilhete);
  const paginas=x.s.listagens.filter(q=>q.q.includes('name contains'));
  assert.ok(paginas.length>=2);assert.ok(paginas[1].pageToken);
  if(ambigua){
    assert.equal(r.erro,'PASTA_DO_ALUNO_AMBIGUA');assert.equal(x.s.conta.criados,0);
    assert.equal((await sql(x.c.db,"SELECT 1 FROM doc_pastas WHERE finalidade='PESSOA'")).length,0);
  }else{
    assert.equal(r.ok,true);assert.equal(x.s.conta.criados,1);
    assert.equal((await um(x.c.db,"SELECT drive_pasta_id FROM doc_pastas WHERE finalidade='PESSOA' AND pessoa_id=?1",P.ALUNO)).drive_pasta_id,'pasta-exata-seguinte');
  }
}));

for(const modo of ['incompleta','token_repetido','limite'])test(`SEG-007: busca ${modo} não cria pasta nem arquivo`,com(async x=>{
  const listar=x.s.servicos.Drive.Files.list;let pagina=0;
  x.s.servicos.Drive.Files.list=op=>{
    if(!op.q.includes('name contains'))return listar(op);
    pagina++;
    return modo==='incompleta'?{files:[],incompleteSearch:true}:{files:[],nextPageToken:modo==='token_repetido'?'mesmo-token':String(pagina)};
  };
  const a=await x.emitir(),r=await x.receber(a.bilhete);
  assert.equal(r.erro,'BUSCA_DA_PASTA_INCOMPLETA');assert.equal(x.s.conta.criados,0);assert.ok(pagina<=100);
  assert.equal((await sql(x.c.db,"SELECT 1 FROM doc_pastas WHERE finalidade='PESSOA'")).length,0);
  assert.equal((await um(x.c.db,'SELECT estado FROM doc_documentos WHERE id=?1',a.id)).estado,'AGUARDANDO_TRANSFERENCIA');
}));

test('SEG-007: página vazia com token continua até a pasta exata',com(async x=>{
  x.pastaLegado('pasta-depois-da-vazia','Pessoa Ficticia Um 1000001');
  const listar=x.s.servicos.Drive.Files.list;let paginas=0;
  x.s.servicos.Drive.Files.list=op=>{
    if(!op.q.includes('name contains'))return listar(op);
    paginas++;return paginas===1?{files:[],nextPageToken:'segunda'}:{files:[{id:'pasta-depois-da-vazia',name:'Pessoa Ficticia Um 1000001'}]};
  };
  const a=await x.emitir();assert.equal((await x.receber(a.bilhete)).ok,true);assert.equal(paginas,2);assert.equal(x.s.conta.criados,1);
}));

test('SEG-007: só cria pasta depois de percorrer todas as páginas sem candidato exato',com(async x=>{
  for(let i=0;i<101;i++)x.pastaLegado('pasta-parcial-'+i,'Outra Pessoa 91000001'+i);
  const a=await x.emitir();assert.equal((await x.receber(a.bilhete)).ok,true);
  assert.ok(x.s.listagens.filter(q=>q.q.includes('name contains')).length>=2);
  assert.equal(x.s.conta.criados,2);assert.equal(x.pastasDe(RAIZ_DRIVE).length,102);
}));

test('SEG-007: mesmo ID reapresentado em outra página não é uma segunda pasta',com(async x=>{
  x.pastaLegado('pasta-unica-repetida','Pessoa Ficticia Um 1000001');
  const listar=x.s.servicos.Drive.Files.list;let paginas=0;
  x.s.servicos.Drive.Files.list=op=>{
    if(!op.q.includes('name contains'))return listar(op);
    paginas++;return{files:[{id:'pasta-unica-repetida',name:'Pessoa Ficticia Um 1000001'}],...(paginas===1?{nextPageToken:'segunda'}:{})};
  };
  const a=await x.emitir();assert.equal((await x.receber(a.bilhete)).ok,true);assert.equal(paginas,2);assert.equal(x.s.conta.criados,1);
}));

test('DOC-R10: pasta registrada recebe o arquivo; cadastro com duas pastas espera a equipe; pasta indisponível recusa', com(async (x) => {
  await x.c.db.prepare("INSERT INTO doc_pastas_importadas (pessoa_id, drive_pasta_id, fonte_json, registrada_em) VALUES (?1, 'importada-um', '[]', ?2), (?1, 'importada-dois', '[]', ?2)").bind(P.ALUNO, INICIO).run();
  assert.equal((await x.op('DOC.DOCUMENTOS.CONSULTAR', {})).corpo.resultado.pasta, 'A_ESCOLHER');
  assert.equal((await x.emitir()).r.motivo, 'PASTA_DO_ALUNO_A_ESCOLHER');
  // A equipe escolhe na ficha (pastaDaPessoaInformada): a pasta fica registrada.
  x.s.arquivos.set('importada-dois', { id: 'importada-dois', pasta: true, pai: RAIZ_DRIVE, nome: 'Pessoa Ficticia Um 1000001', lixeira: false, appProperties: {} });
  const pasta = uuid(880003);
  await x.c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PESSOA', ?2, 'Pasta do cadastro', 'importada-dois', 'NO_DRIVE', ?3)").bind(pasta, P.ALUNO, INICIO).run();
  const a = await x.emitir();
  assert.equal(a.r.resposta, 'SUCESSO', JSON.stringify(a.r));
  assert.deepEqual(await x.receber(a.bilhete), { ok: true, erro: null, documento_id: a.id });
  assert.equal([...x.s.arquivos.values()].find((f) => f.appProperties?.gradipDocumento === a.id).pai, 'importada-dois');
  assert.equal((await um(x.c.db, 'SELECT pasta_id FROM doc_documentos WHERE id = ?1', a.id)).pasta_id, pasta);
  await x.c.db.prepare("UPDATE doc_pastas SET estado = 'INDISPONIVEL' WHERE id = ?1").bind(pasta).run();
  assert.equal((await x.emitir()).r.motivo, 'PASTA_DO_ALUNO_INDISPONIVEL');
  assert.equal((await x.op('DOC.DOCUMENTOS.CONSULTAR', {})).corpo.resultado.pasta, 'INDISPONIVEL');
}));

test('DOC-R10: conclusão com pasta de outra pessoa ou divergente da registrada é recusada', com(async (x) => {
  await x.c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pessoa_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PESSOA', ?2, 'Pasta de outra pessoa', 'pasta-de-outra-pessoa', 'NO_DRIVE', ?3)").bind(uuid(880004), P.EQUIPE, INICIO).run();
  x.pastaLegado('pasta-de-outra-pessoa', 'Pessoa Ficticia Um 1000001');
  const a = await x.emitir();
  assert.deepEqual(await x.receber(a.bilhete), { ok: false, erro: 'PASTA_DE_OUTRA_PESSOA', documento_id: a.id });
  assert.equal((await sql(x.c.db, "SELECT 1 FROM doc_pastas WHERE finalidade = 'PESSOA' AND pessoa_id = ?1", P.ALUNO)).length, 0);
}));

test('Sem a pasta dos alunos configurada, vale o ensaio do P3 (pasta de teste do adaptador)', com(async (x) => {
  assert.equal((await x.op('DOC.DOCUMENTOS.CONSULTAR', {})).corpo.resultado.pasta, 'NAO_CONFIGURADA');
  const a = await x.emitir();
  assert.deepEqual(await x.receber(a.bilhete), { ok: true, erro: null, documento_id: a.id });
  assert.equal([...x.s.arquivos.values()].find((f) => f.appProperties?.gradipDocumento === a.id).pai, 'pasta-recebidos-ficticia');
  assert.equal((await sql(x.c.db, "SELECT 1 FROM doc_pastas WHERE finalidade = 'PESSOA'")).length, 0);
}, { raiz: false }));
