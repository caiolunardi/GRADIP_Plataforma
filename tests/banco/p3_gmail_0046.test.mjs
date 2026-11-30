// Mandato 12, prova 9: a 0046 (ace_admissoes) com o Wrangler local de
// verdade (sem conta). Um banco nasce só com as 13 migrations já aplicadas
// na homologação (0001 a 0008 e 0041 a 0045, pasta temporária) e recebe
// dados fictícios do P2 e do P3: contas Workspace, sessões com portal,
// eventos com ator, entradas recusadas e o cliente do adaptador ligado.
// Mostra: a 0046 é a única pendente e se aplica sem mudar nenhuma linha que
// já existia (só acrescenta as duas operações, as duas permissões do Gestor de
// acessos, a descrição nova do login e o registro dela); reaplicar não tem
// pendência; catálogo, d1_migrations, registro, checksums e chaves
// estrangeiras conferem (R-01 a R-05); as 13 migrations são as mesmas, byte a
// byte, do commit 2a904de. A 0046 também se aplica num D1 vazio. No banco
// expandido, o Worker do mandato 12 admite e faz entrar uma conta Gmail
// fictícia, e as contas Workspace que já existiam continuam as mesmas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { RAIZ, wranglerLocal, pastaTemporaria, abrirProxy, configComMigrations } from './apoio/d1_local.mjs';
import { DADOS, P, I, S, uuid } from './apoio/cenario.mjs';
import { googleFicticio, pedir, devolverCookie, CLIENTE_OAUTH, CONTA_EXECUCAO, ORIGEM_EQUIPE, ENV_GMAIL } from './apoio/p3.mjs';
import { CONSULTA_RETRATO, CONSULTA_FK, conferirRetrato, lerSaidaWrangler } from '../../docs/banco/ferramentas/migracoes.mjs';
import { criarApi } from '../../worker/banco/api.mjs';
import { criarVerificador } from '../../worker/banco/google.mjs';
import * as tst from './apoio/modulo_tst.mjs';
import { gerar as gerarAdmissao } from '../../docs/banco/homologacao/p3_admissao_inicial.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const BASE_SHA = '2a904de';
const APLICADAS = readdirSync(join(RAIZ, 'migrations')).filter((f) => /^(000[1-8]|004[1-5])_.*\.sql$/.test(f)).sort();
const NOVA = '0046_ace_admissoes_gmail.sql';
// SHA-256 das 13 migrations no commit 2a904de, fixados aqui para a prova não
// depender do histórico do git (falhava em clone raso). Conferidos com
// `git show 2a904de:migrations/<arquivo> | sha256sum` em 30/11/2026.
const SHA256_NO_2A904DE = {
  '0001_sis_registro.sql': '649572796fa9b9dd213b7ffe848ffc3a64989ee91a4c6197d68c08a9d231dd2a',
  '0002_ins_estrutura_institucional.sql': '09581766c281c53457723fa0d0e10459e6a2c7a1f3489e1654a902a28d9450a9',
  '0003_pes_cadastro_unico.sql': 'ee202fb34926634fc37605d68e17dc0355440827485344d669bff9ed83494e1d',
  '0004_ace_identidade_e_permissoes.sql': 'a92da9b85539aff012f29989743834df2e8084236d0df117e953616fbfd6fc0b',
  '0005_int_fila_de_tarefas.sql': 'd803ab05064108b587da18b138367ebd122fb5f69b70cb1a41c519c715d931d6',
  '0006_aud_auditoria.sql': '59f9e849937373e8472a4e659d56e77e4fb83fc410e2ac374cca0680a65a4d68',
  '0007_doc_documentos.sql': '6ce0027c9bd3500acc2a2d4ae365a91c4bada7b4494ecfdda91fb7d2372e247d',
  '0008_sol_nucleo_solicitacoes.sql': 'e74764d6945b356f88c82ccc719d113c1d792bbc0c76837f2904cdc0eb735649',
  '0041_ace_sessoes_e_entradas.sql': '231986992ac74028fb8cd0e4a54fe0c96a591dc9bfd0b8a877dbe4eb3f02a32b',
  '0042_int_reserva_por_tentativa.sql': 'f0bd2b9aa23ab6be491d78b85b691a5b0c4322f796a24b8773637c6ae3a498aa',
  '0043_aud_expurgo_da_navegacao.sql': '02d9fee08ed87f2c77ddaa3d6bb2af42b783e7fc62465bbcc2caba6903feca01',
  '0044_doc_bilhetes_de_envio.sql': '2ddce17918a918051501ee27ab234dc8b00ead6707b1a1721d4a75768ff3f99c',
  '0045_doc_transferencia_do_bilhete.sql': '951e291272f02b2c64b89b07ede5064b660dc4fdbab65207d9b41e7e667b0438',
};

// Dados do P2 (os do cenário, sem os objetos só de teste: tabela do subtipo
// fictício e relógio controlado, que não são do esquema) e do P3.
const DADOS_P2 = DADOS.filter((s) => !/^\s*CREATE /.test(s) && !s.includes('teste_relogio'));
const agoraMenos = (min) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${min} minutes')`;
const DADOS_P3 = [
  // O relógio aqui é o do banco (sem teste_relogio): as atribuições do
  // cenário passam a valer desde 30 dias atrás.
  `UPDATE ace_atribuicoes SET inicio_em = ${agoraMenos(43200)}, concedida_em = ${agoraMenos(43200)}`,
  `UPDATE ace_sessoes SET portal = CASE WHEN identidade_id = '${I.ALUNO}' THEN 'ALUNO' ELSE 'EQUIPE' END WHERE id <> '${S.SEM}'`,
  `INSERT INTO ace_entradas_recusadas (recebido_em, portal, motivo_codigo, dominio_hospedado) VALUES (${agoraMenos(30)}, 'EQUIPE', 'DOMINIO_NAO_PERMITIDO', 'outro.invalid'), (${agoraMenos(20)}, 'ALUNO', 'TOKEN_EXPIRADO', NULL), (${agoraMenos(10)}, 'ALUNO', 'DOMINIO_NAO_PERMITIDO', NULL)`,
  `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, ator_identidade_id, detalhe_json) VALUES ('${uuid(9501)}', ${agoraMenos(40)}, 'ACE.SESSAO.INICIAR', 'SUCESSO', 'API', '${I.ALUNO}', json_object('portal', 'ALUNO')), ('${uuid(9502)}', ${agoraMenos(35)}, 'ACE.SESSAO.INICIAR', 'SUCESSO', 'API', '${I.GESTOR}', json_object('portal', 'EQUIPE'))`,
  `UPDATE int_clientes SET conta_execucao = '${CONTA_EXECUCAO}', ativo = 1 WHERE codigo = 'ADAPTADOR_WORKSPACE'`,
];

const tabelas = async (db) => (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all()).results.map((x) => x.name);
async function retratoDosDados(db) {
  const r = {};
  for (const t of await tabelas(db)) r[t] = (await db.prepare(`SELECT * FROM "${t}"`).all()).results.map((x) => JSON.stringify(x)).sort();
  return r;
}
async function comProxy(dir, fn) { const p = await abrirProxy(dir); try { return await fn(p.env.BANCO); } finally { await p.dispose(); } }
const lerJson = (dir, q, config) => { const r = wranglerLocal(['d1', 'execute', 'BANCO', '--json', '--command', q], { persistir: dir, config }); assert.equal(r.status, 0, r.saida); return lerSaidaWrangler(r.stdout); };
function conferirCatalogo(dir) {
  const retrato = JSON.parse(lerJson(dir, CONSULTA_RETRATO)[0].retrato);
  const itens = conferirRetrato(retrato, lerJson(dir, CONSULTA_FK));
  assert.deepEqual(itens.filter((i) => !i.ok), [], JSON.stringify(itens));
  return { itens, retrato };
}

test('M12 prova 9: a 0046 expande um P3 povoado com as 13 migrations sem mudar os dados; reaplicar não tem pendência; catálogo, checksums e FK conferem; as 13 migrations são as do 2a904de; a 0046 se aplica num D1 vazio', { timeout: 900000 }, async () => {
  const base = pastaTemporaria('gmail0046');
  try {
    // As 13 migrations aplicadas são as do commit de partida, byte a byte.
    assert.equal(APLICADAS.length, 13);
    assert.deepEqual(APLICADAS, Object.keys(SHA256_NO_2A904DE).sort());
    for (const f of APLICADAS) {
      const atual = createHash('sha256').update(readFileSync(join(RAIZ, 'migrations', f))).digest('hex');
      assert.equal(atual, SHA256_NO_2A904DE[f], `${f} mudou desde ${BASE_SHA}`);
    }
    assert.ok(!(NOVA in SHA256_NO_2A904DE), 'a 0046 não existe no 2a904de');
    registrar({ suite: 'gmail0046', caso: 'M12-9 13 migrations aplicadas iguais às do 2a904de', esperado: 'byte a byte', obtido: 'iguais' });

    // P3 povoado: só as 13 migrations (configuração temporária), mais os dados.
    const m13 = join(base, 'migrations-13');
    mkdirSync(m13);
    for (const f of APLICADAS) cpSync(join(RAIZ, 'migrations', f), join(m13, f));
    const config13 = join(base, 'wrangler.13.jsonc');
    writeFileSync(config13, configComMigrations(m13));
    const dir = join(base, 'estado');
    const ap = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir, config: config13 });
    assert.equal(ap.status, 0, ap.saida);
    const antes = await comProxy(dir, async (db) => {
      await db.batch([...DADOS_P2, ...DADOS_P3].map((s) => db.prepare(s)));
      return retratoDosDados(db);
    });
    assert.equal(antes.sis_migracoes_registro.length, 13);
    assert.equal(antes.ace_admissoes, undefined);
    for (const t of ['ace_identidades', 'ace_sessoes', 'ace_atribuicoes', 'ace_entradas_recusadas', 'aud_eventos', 'pes_pessoas', 'pes_emails']) assert.ok(antes[t].length > 0, t);
    assert.equal(lerJson(dir, "SELECT count(*) AS n FROM ace_sessoes WHERE portal IS NOT NULL", config13)[0].n, 5);

    // Preservar a campanha histórica da 0046: a fixture de upgrade desta
    // etapa contém exatamente 14 arquivos, mesmo quando o produto evolui.
    const m14=join(base,'migrations-14');mkdirSync(m14);
    for(const f of [...APLICADAS,NOVA])cpSync(join(RAIZ,'migrations',f),join(m14,f));
    const config14=join(base,'wrangler.14.jsonc');writeFileSync(config14,configComMigrations(m14));
    const lista = wranglerLocal(['d1', 'migrations', 'list', 'BANCO'], { persistir: dir, config:config14 });
    assert.equal(lista.status, 0, lista.saida);
    assert.match(lista.saida, new RegExp(NOVA.replace('.', '\\.')));
    for (const f of APLICADAS) assert.equal(lista.saida.includes(f), false, `${f} não pode estar pendente`);
    const ap46 = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir, config:config14 });
    assert.equal(ap46.status, 0, ap46.saida);
    const re = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: dir, config:config14 });
    assert.equal(re.status, 0, re.saida);
    assert.match(re.saida, /No migrations to apply/);
    registrar({ suite: 'gmail0046', caso: 'M12-9 0046 sobre o P3 povoado e reaplicação', esperado: 'só a 0046 pendente; depois nenhuma', obtido: 'conforme' });

    // Nenhuma linha que existia mudou; o acréscimo é só o da 0046.
    const depois = await comProxy(dir, retratoDosDados);
    const MUDAM = new Set(['ace_operacoes', 'ace_perfil_operacoes', 'sis_migracoes_registro', 'd1_migrations']);
    assert.deepEqual(Object.keys(depois).filter((t) => !(t in antes)), ['ace_admissoes']);
    assert.deepEqual(depois.ace_admissoes, []);
    for (const t of Object.keys(antes)) if (!MUDAM.has(t)) assert.deepEqual(depois[t], antes[t], `dados de ${t}`);
    const novas = (a, b) => b.filter((x) => !a.includes(x)).map((x) => JSON.parse(x));
    const sumidas = (a, b) => a.filter((x) => !b.includes(x)).map((x) => JSON.parse(x));
    assert.deepEqual(novas(antes.ace_perfil_operacoes, depois.ace_perfil_operacoes).map((x) => x.operacao_codigo).sort(), ['ACE.ADMISSAO.CONCEDER', 'ACE.ADMISSAO.REVOGAR']);
    assert.deepEqual(sumidas(antes.ace_perfil_operacoes, depois.ace_perfil_operacoes), []);
    assert.deepEqual(novas(antes.ace_operacoes, depois.ace_operacoes).map((x) => x.codigo).sort(), ['ACE.ADMISSAO.CONCEDER', 'ACE.ADMISSAO.REVOGAR', 'ACE.SESSAO.INICIAR']);
    const antiga = sumidas(antes.ace_operacoes, depois.ace_operacoes);
    assert.deepEqual(antiga.map((x) => x.codigo), ['ACE.SESSAO.INICIAR'], 'só a descrição do login muda');
    const nova = novas(antes.ace_operacoes, depois.ace_operacoes).find((x) => x.codigo === 'ACE.SESSAO.INICIAR');
    assert.deepEqual({ ...nova, descricao: null }, { ...antiga[0], descricao: null });
    assert.deepEqual(sumidas(antes.sis_migracoes_registro, depois.sis_migracoes_registro), [], 'registro e checksums das 13 intactos');
    assert.deepEqual(novas(antes.sis_migracoes_registro, depois.sis_migracoes_registro).map((x) => x.nome), [NOVA]);
    registrar({ suite: 'gmail0046', caso: 'M12-9 dados do P3 povoado depois da 0046', esperado: 'iguais; só as linhas da 0046 a mais', obtido: 'conforme' });

    // A preservação byte a byte e dos dados da 0046 foi conferida acima.
    // Só agora avançar o banco até o catálogo atual (incluindo o piloto TRT).
    const atual=wranglerLocal(['d1','migrations','apply','BANCO'],{persistir:dir});assert.equal(atual.status,0,atual.saida);
    // Catálogo atual, d1_migrations, registro, checksums e FK (R-01 a R-05).
    const { itens } = conferirCatalogo(dir);
    assert.deepEqual(itens.map((i) => i.id.slice(0, 4)), ['R-01', 'R-02', 'R-03', 'R-04', 'R-05']);
    registrar({ suite: 'gmail0046', caso: 'M12-9 catálogo, checksums e FK depois da 0046', esperado: 'R-01 a R-05', obtido: `${itens.filter((i) => i.ok).length}/5` });

    // A admissão inicial do responsável (passo 5 do roteiro), pelo --file do
    // Wrangler, como no remoto; a segunda vez é recusada sem mudar nada.
    const RESP = 'gradip_ficticio_responsavel@gmail.com';
    const arq = join(base, 'admissao.sql');
    const adm0 = gerarAdmissao({ email: RESP, nome: 'Responsavel Ficticio da Homologacao', saida: arq });
    writeFileSync(arq, adm0.texto);
    const ex = wranglerLocal(['d1', 'execute', 'BANCO', '--file', arq], { persistir: dir });
    assert.equal(ex.status, 0, ex.saida);
    const arq2 = join(base, 'admissao2.sql');
    writeFileSync(arq2, gerarAdmissao({ email: RESP, nome: 'Outro Nome', saida: arq2 }).texto);
    const contar = () => lerJson(dir, 'SELECT (SELECT count(*) FROM pes_pessoas) AS p, (SELECT count(*) FROM ace_admissoes) AS a, (SELECT count(*) FROM ace_atribuicoes) AS t, (SELECT count(*) FROM aud_eventos) AS e');
    const antesDaSegunda = contar();
    assert.notEqual(wranglerLocal(['d1', 'execute', 'BANCO', '--file', arq2], { persistir: dir }).status, 0);
    assert.deepEqual(contar(), antesDaSegunda);
    registrar({ suite: 'gmail0046', caso: 'M12-9 admissão inicial do responsável pelo --file do Wrangler', esperado: 'aplicada uma vez; a segunda recusada sem mudança', obtido: 'conforme' });

    // O Worker do mandato 12 no banco expandido: o responsável (Gmail
    // admitido pela manutenção) admite outro Gmail fictício, que entra
    // vinculado; as contas que já existiam continuam as mesmas.
    await comProxy(dir, async (db) => {
      const g = await googleFicticio();
      const agora = () => new Date().toISOString();
      let n = 95000;
      const api = criarApi({ env: ENV_GMAIL, db, extras: [tst.tst, tst.tsx], verificador: criarVerificador({ buscar: g.buscar }), agora, novoUuid: () => uuid(++n) });
      const login = async (cl) => {
        const s = Math.floor(Date.now() / 1000);
        const r = await pedir(api, 'POST', '/api/sessao', { corpo: { credencial: await g.token({ iss: 'https://accounts.google.com', aud: CLIENTE_OAUTH, email_verified: true, iat: s - 10, exp: s + 3600, ...cl }) }, origem: ORIGEM_EQUIPE });
        return { ...r, enviar: r.cookie ? devolverCookie(r.cookie) : null };
      };
      const antigo = await login({ sub: 'sub-ficticio-3', email: 'tres@exemplo.invalid', hd: 'exemplo.invalid' });
      assert.equal(antigo.status, 200, JSON.stringify(antigo.corpo));
      const gestor = await login({ sub: 'sub-gmail-responsavel', email: RESP });
      assert.deepEqual([gestor.status, gestor.corpo.vinculacao], [200, 'MANUAL'], JSON.stringify(gestor.corpo));
      const email = 'gradip_ficticio_expansao@gmail.com';
      const antesDe = await login({ sub: 'sub-gmail-expansao', email });
      assert.deepEqual([antesDe.status, antesDe.corpo.motivo], [403, 'CONTA_NAO_ADMITIDA']);
      const adm = await pedir(api, 'POST', '/api/operacoes/ACE.ADMISSAO.CONCEDER', { corpo: { execucao_id: uuid(9601), dados: { id: uuid(9602), email, pessoa_id: P.OUTRA } }, cookie: gestor.enviar });
      assert.equal(adm.corpo.resposta, 'SUCESSO', JSON.stringify(adm.corpo));
      const gm = await login({ sub: 'sub-gmail-expansao', email });
      assert.deepEqual([gm.status, gm.corpo.vinculacao], [200, 'MANUAL'], JSON.stringify(gm.corpo));
      const ws = await login({ sub: 'sub-ficticio-1', email: 'um@exemplo.invalid', hd: 'exemplo.invalid' });
      assert.equal(ws.status, 200);
      const contas = (await db.prepare("SELECT sujeito, id, pessoa_id FROM ace_identidades WHERE sujeito IN ('sub-ficticio-1', 'sub-ficticio-3', 'sub-gmail-expansao') ORDER BY sujeito").all()).results;
      assert.deepEqual(contas.map((x) => [x.sujeito, x.pessoa_id]), [['sub-ficticio-1', P.ALUNO], ['sub-ficticio-3', P.GESTOR], ['sub-gmail-expansao', P.OUTRA]]);
      assert.deepEqual([contas[0].id, contas[1].id], [I.ALUNO, I.GESTOR]);
      const usada = (await db.prepare('SELECT identidade_id FROM ace_admissoes WHERE id = ?1').bind(uuid(9602)).all()).results[0];
      assert.equal(usada.identidade_id, contas[2].id);
    });
    // Depois do uso, o catálogo e as FK continuam conferindo.
    conferirCatalogo(dir);
    registrar({ suite: 'gmail0046', caso: 'M12-9 Worker do mandato 12 no P3 expandido', esperado: 'Gmail admitido entra; contas antigas iguais; R-01 a R-05', obtido: 'conforme' });

    // D1 vazio: todas as migrations atuais, incluindo a expansão TRT.
    const vazio = join(base, 'vazio');
    const av = wranglerLocal(['d1', 'migrations', 'apply', 'BANCO'], { persistir: vazio });
    assert.equal(av.status, 0, av.saida);
    const { retrato } = conferirCatalogo(vazio);
    assert.deepEqual(retrato.registro.map((x) => x.nome),readdirSync(join(RAIZ,'migrations')).filter(f=>f.endsWith('.sql')).sort());
    registrar({ suite: 'gmail0046', caso: 'M12-9 migrations atuais num D1 local vazio', esperado: '16 migrations; R-01 a R-05', obtido: `${retrato.registro.length} migrations; conforme` });
  } finally { rmSync(base, { recursive: true, force: true }); }
});
