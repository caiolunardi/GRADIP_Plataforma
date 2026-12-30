// Testes de arquitetura dos pacotes P2 e P3 (sem banco): quem escreve o quê
// (PES-R08), nada apaga documento (DOC-R04), nenhuma escrita sem a marca e
// sem a hora do Worker no batch (ACE-R09), a configuração publicada sem
// injeção de identidade e sem valor real, e quem emite cada identidade (P3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unidadeDeTrabalho, autorizacaoConta, MARCA } from '../../worker/banco/unidade.mjs';
import { injecaoPermitida, identidadeDeTeste } from '../../worker/banco/identidade.mjs';
import { montarCatalogo, reacoesDe, MODULOS_DO_NUCLEO } from '../../worker/banco/catalogo.mjs';
import { tst } from './apoio/modulo_tst.mjs';
import worker from '../../worker/banco/index.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORKER = join(RAIZ, 'worker', 'banco');
const arquivos = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(join(d, e.name)) : e.name.endsWith('.mjs') ? [join(d, e.name)] : []));
const escritas = (texto) => [...texto.matchAll(/\b(INSERT INTO|UPDATE|DELETE FROM)\s+([a-z]+_[a-z0-9_]+)/g)].map((m) => ({ verbo: m[1], tabela: m[2] }));

test('PES-R08: cada módulo do Worker só escreve nas tabelas do próprio módulo; o cadastro só é gravado por pes', () => {
  const fora = [];
  for (const f of arquivos(join(WORKER, 'modulos'))) {
    const modulo = relative(join(WORKER,'modulos'),f).split(sep)[0].replace(/\.mjs$/,'');
    for (const e of escritas(readFileSync(f, 'utf8'))) if (!e.tabela.startsWith(`${modulo}_`)) fora.push(`${modulo}: ${e.verbo} ${e.tabela}`);
  }
  assert.deepEqual(fora, []);
  const pesFora = arquivos(WORKER).filter((f) => !f.endsWith(join('modulos', 'pes.mjs'))).flatMap((f) => escritas(readFileSync(f, 'utf8')).filter((e) => e.tabela.startsWith('pes_')).map((e) => `${basename(f)}: ${e.verbo} ${e.tabela}`));
  assert.deepEqual(pesFora, []);
});

test('ADR-B004: fora dos módulos, só a unidade de trabalho escreve, e só a marca (sis) e o evento de auditoria (aud)', () => {
  const tabelas = new Set();
  for (const f of arquivos(WORKER).filter((x) => !x.includes(`${join('banco', 'modulos')}`))) for (const e of escritas(readFileSync(f, 'utf8'))) tabelas.add(`${basename(f)}: ${e.verbo} ${e.tabela}`);
  assert.deepEqual([...tabelas].sort(), ['unidade.mjs: DELETE FROM sis_execucoes_em_curso', 'unidade.mjs: INSERT INTO aud_eventos', 'unidade.mjs: INSERT INTO sis_execucoes_em_curso', 'unidade.mjs: UPDATE sis_execucoes_em_curso']);
});

test('DOC-R04 AUD-R07: nenhuma pasta, documento ou pedido é apagado; cancelamento de janela futura tem guarda e auditoria', () => {
  const apagam = arquivos(WORKER).flatMap((f) => escritas(readFileSync(f, 'utf8')).filter((e) => e.verbo === 'DELETE FROM').map((e) => `${basename(f)}: ${e.tabela}`));
  // B10: apenas vínculos substituídos e recibos de revisão; catálogo, currículos, importações e histórico nunca são apagados.
  // B3: o código anterior registrado por engano sai pela ficha (a retirada fica em ec_historico).
  // Chamados, 1B: a decisão de alcance da execução em curso sai no fim do batch, como a marca.
  // Chamados, etapa 2: o formulário que um assunto deixa de oferecer sai, com a retirada na trilha.
  assert.deepEqual([...new Set(apagam)].sort(), ['alcance.mjs: ate_alcances_em_curso', 'aud.mjs: aud_navegacao', 'configuracao.mjs: cha_assunto_formularios', 'ec.mjs: ec_codigos_anteriores', 'estrutura.mjs: ec_ajustes_disciplina', 'estrutura.mjs: ec_ajustes_oferta', 'estrutura.mjs: ec_codigos_anteriores', 'importacao-estrutura.mjs: ec_ofertas', 'importacao-estrutura.mjs: ec_requisitos', 'importacao-estrutura.mjs: ec_revisao_paginas', 'ins.mjs: ins_contatos_setor', 'ins.mjs: ins_janelas', 'ins.mjs: ins_unidades', 'unidade.mjs: sis_execucoes_em_curso']);
  // Exceção aprovada no plano 150: apenas programação futura, sem pedido, com exclusão auditada.
  const ins=readFileSync(join(WORKER,'modulos','ins.mjs'),'utf8');
  assert.ok(ins.includes("'JANELA_COM_HISTORICO'"));assert.ok(ins.includes('abre_em>${INSTANTE}'));assert.ok(ins.includes('NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE janela_id=${id})'));assert.ok(ins.includes("operacao:'EXCLUSAO'"));
  // Pedido do Caio em 08/12/2026: excluir setor. Só a unidade sem uso nenhum, com a própria caixa institucional e trilha; o gatilho da 0076 recusa o resto.
  assert.ok(ins.includes("['sem_uso','SETOR_EM_USO',`NOT ${USO_DA_UNIDADE('$entidade')}`]"));
  assert.match(readFileSync(join(RAIZ,'migrations','0076_ins_setores_gerenciador.sql'),'utf8'),/CREATE TRIGGER ins_unidades_exclusao_sem_uso BEFORE DELETE ON ins_unidades/);
});

test('DP-26: as reações à incorporação são declaradas pelos módulos (ace, doc, sol), cada uma com as próprias escritas presas à marca', () => {
  const r = reacoesDe('pes.PESSOA_INCORPORADA');
  assert.deepEqual(r.map((x) => x.modulo), ['ace', 'doc', 'sol', 'dip', 'ate', 'cha']);
  for (const x of r) for (const sql of x.instrucoes()) { assert.ok(sql.includes(MARCA)); for (const e of escritas(sql)) assert.ok(e.tabela.startsWith(`${x.modulo}_`) || e.tabela === 'aud_alteracoes', `${x.modulo}: ${e.tabela}`); }
  assert.deepEqual(r.flatMap((x) => x.conflitos.map((c) => c[1])), ['ATRIBUICAO_VIGENTE_DUPLICADA', 'PASTA_DA_PESSOA_DUPLICADA', 'PROCESSO_COLACAO_DUPLICADO', 'CARGO_DUPLICADO', 'FUNCOES_INCOMPATIVEIS']);
  assert.ok(readFileSync(join(WORKER, 'modulos', 'pes.mjs'), 'utf8').includes("reacoesDe(FATO_INCORPORACAO"), 'pes publica o fato sem nomear quem reage');
});

test('ACE-R09: a unidade de trabalho recusa escrita sem a marca e não usa a hora do Worker dentro do batch', () => {
  const base = { operacao: 'TST.PEDIDO.CONCLUIR', autorizacao: autorizacaoConta('TST.PEDIDO.CONCLUIR'), entidade: 'sol_solicitacoes', p: { exec: 'e', conta: 'c', sessao: 's', impressao: 'i', outra: 'o', entidade: 'x' } };
  assert.throws(() => unidadeDeTrabalho({ ...base, escritas: ["UPDATE sol_solicitacoes SET versao = versao + 1 WHERE id = $entidade"] }), /sem a marca/);
  const uw = unidadeDeTrabalho({ ...base, escritas: [`UPDATE sol_solicitacoes SET versao = versao + 1 WHERE id = $entidade AND ${MARCA}`] });
  assert.ok(uw.instrucoes.every(([sql]) => !sql.includes('$agora')));
  assert.match(uw.instrucoes[0][0], /strftime\('%Y-%m-%dT%H:%M:%fZ', 'now'\)/);
  assert.match(uw.instrucoes.at(-1)[0], /^DELETE FROM sis_execucoes_em_curso WHERE execucao_id = \$exec$/);
  assert.equal(uw.instrucoes.filter(([sql]) => /strftime\('%Y-%m-%dT%H:%M:%fZ', 'now'\)/.test(sql)).length, 1, 'o relógio do banco é lido uma vez, na marca');
});

test('catálogo do código: cada operação do núcleo pertence ao próprio módulo, sem repetição', () => {
  const c = montarCatalogo();
  assert.deepEqual(MODULOS_DO_NUCLEO.map((m) => m.MODULO), ['sis', 'ins', 'pes', 'ace', 'int', 'aud', 'doc', 'sol']);
  for (const [codigo, op] of c) assert.ok(codigo.startsWith(op.modulo.toUpperCase() + '.'));
  assert.throws(() => montarCatalogo([tst, tst]), /repetida/);
  assert.throws(() => montarCatalogo([{ MODULO: 'xyz', operacoes: [{ codigo: 'TST.A.B' }] }]), /fora do módulo/);
});

const lerJsonc = (t) => JSON.parse(t.replace(/^\s*\/\/.*$/gm, ''));
test('P3 ACE-R01: a configuração publicada (local e homologação) não permite identidade injetada nem tem segredo em vars', () => {
  const cfg = lerJsonc(readFileSync(join(RAIZ, 'wrangler.banco.jsonc'), 'utf8'));
  const ambientes = { local: cfg.vars, ...Object.fromEntries(Object.entries(cfg.env).map(([k, v]) => [k, v.vars])) };
  assert.deepEqual(Object.keys(ambientes), ['local', 'homologacao']);
  for (const [nome, vars] of Object.entries(ambientes)) {
    assert.equal(injecaoPermitida(vars), false, nome);
    assert.equal('IDENTIDADE_DE_TESTE' in vars, false, nome);
    assert.notEqual(vars.AMBIENTE, 'teste-local', nome);
    assert.equal('IMPRESSAO_CHAVE' in vars, false, `${nome}: a chave da impressão é segredo (wrangler secret), nunca var`);
    assert.throws(() => identidadeDeTeste(vars, { conta: 'c', sessao: 's' }), /IDENTIDADE_INDISPONIVEL/);
  }
  assert.equal(cfg.env.homologacao.d1_databases[0].binding, 'BANCO');
  assert.equal(cfg.env.homologacao.d1_databases[0].migrations_dir, 'migrations');
});

test('P3: o ponto de entrada só responde em /api, e a página de outra origem (ou sem o cabeçalho) é recusada antes de qualquer leitura', async () => {
  const env = { AMBIENTE: 'local', ORIGENS: 'https://equipe.exemplo.invalid=EQUIPE' };
  const fora = await worker.fetch(new Request('https://banco.exemplo.invalid/qualquer', { method: 'POST' }), env);
  assert.equal(fora.status, 404);
  assert.deepEqual(await fora.json(), { erro: 'ROTA_DESCONHECIDA' });
  const semOrigem = await worker.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'POST', headers: { 'content-type': 'application/json', 'x-gradip-requisicao': '1' }, body: '{}' }), env);
  assert.deepEqual([semOrigem.status, (await semOrigem.json()).erro], [403, 'ORIGEM_NAO_PERMITIDA']);
  const semCabecalho = await worker.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'POST', headers: { origin: 'https://equipe.exemplo.invalid', 'content-type': 'application/json' }, body: '{}' }), env);
  assert.deepEqual([semCabecalho.status, (await semCabecalho.json()).erro], [403, 'CABECALHO_AUSENTE']);
  const formulario = await worker.fetch(new Request('https://banco.exemplo.invalid/api/sessao', { method: 'POST', headers: { origin: 'https://equipe.exemplo.invalid', 'x-gradip-requisicao': '1', 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=1' }), env);
  assert.deepEqual([formulario.status, (await formulario.json()).erro], [403, 'TIPO_DE_CONTEUDO']);
});

test('P3 ACE-R01: só api.mjs emite as identidades de sessão, de entrada e do adaptador, e só rotinas.mjs a de rotina', () => {
  const emissores = {};
  for (const f of arquivos(WORKER).filter((x) => basename(x) !== 'identidade.mjs')) {
    const t = readFileSync(f, 'utf8');
    for (const fn of ['identidadeDaSessao', 'identidadeDeEntrada', 'identidadeDoAdaptador', 'identidadeDeRotina', 'identidadeDeReacao', 'identidadeDeTeste']) if (new RegExp(`\\b${fn}\\(`).test(t)) (emissores[fn] ??= []).push(basename(f));
  }
  assert.deepEqual(emissores, { identidadeDaSessao: ['api.mjs'], identidadeDeEntrada: ['api.mjs'], identidadeDoAdaptador: ['api.mjs'], identidadeDeRotina: ['rotinas.mjs'], identidadeDeReacao:['servico.mjs'] });
});

test('P3: a configuração publicada tem as rotinas agendadas e os prazos propostos, e nenhum cliente, domínio ou origem real', async () => {
  const { PRAZOS_PROPOSTOS } = await import('../../worker/banco/sessao.mjs');
  const { CRON_FREQUENTE, CRON_DIARIO } = await import('../../worker/banco/rotinas.mjs');
  const cfg = lerJsonc(readFileSync(join(RAIZ, 'wrangler.banco.jsonc'), 'utf8'));
  for (const [nome, amb] of [['local', cfg], ['homologacao', cfg.env.homologacao]]) {
    assert.deepEqual(amb.triggers.crons, [CRON_FREQUENTE, CRON_DIARIO], nome);
    for (const segredo of ['GOOGLE_CLIENTES', 'DOMINIOS_PERMITIDOS', 'ORIGENS', 'ADAPTADOR_AUDIENCIAS']) assert.equal(segredo in amb.vars, false, `${nome}: ${segredo} vai pelo canal de configuração`);
    assert.deepEqual([amb.vars.SESSAO_EQUIPE_MINUTOS, amb.vars.SESSAO_ALUNO_MINUTOS, amb.vars.SESSAO_ULTIMO_USO_MINUTOS].map(Number), [PRAZOS_PROPOSTOS.EQUIPE, PRAZOS_PROPOSTOS.ALUNO, PRAZOS_PROPOSTOS.ULTIMO_USO], nome);
  }
});

test('dados fictícios: nada de teste nas migrations (tipo fictício, identidades, relógio)', () => {
  const pasta = join(RAIZ, 'migrations');
  const texto = readdirSync(pasta).map((n) => readFileSync(join(pasta, n), 'utf8')).join('\n');
  for (const proibido of ['teste_relogio', 'tst_', "'tst'", 'IDENTIDADE_DE_TESTE', 'exemplo.invalid', 'INSERT INTO ace_identidades', 'INSERT INTO ace_sessoes', 'INSERT INTO pes_pessoas']) assert.equal(texto.includes(proibido), false, proibido);
});
