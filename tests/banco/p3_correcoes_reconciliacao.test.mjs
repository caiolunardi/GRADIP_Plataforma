// Mandato 10, achado P3-B-03: a reconciliação diária cobre o universo
// inteiro em rodízio, com a continuação persistida em payload.cobertura,
// ordem estável (quando, tabela, id) e no máximo 100 itens por dia. A página
// só avança depois de concluída; sem conclusão, a do dia seguinte repete o
// trecho. O adaptador real (Nucleo.ciclo) executa as conferências contra um
// Drive simulado. Falha no código auditado (61707c9): lá a página é sempre
// a mesma e o item 101 nunca é conferido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import { cenarioP3, adaptador, ligarAdaptador } from './apoio/p3.mjs';
import { AGORA, INICIO, P, uuid, um, sql } from './apoio/cenario.mjs';
import { carregarAdaptador, servicosGoogle } from './apoio/google_apps.mjs';
import { reconciliar } from '../../worker/banco/rotinas.mjs';

const registrar = (linha) => { if (process.env.GRADIP_MATRIZ) appendFileSync(process.env.GRADIP_MATRIZ, `${JSON.stringify(linha)}\n`); };
const dia = (n) => new Date(Date.parse(AGORA) + n * 86400000).toISOString();
const RAIZ_ID = uuid(7000);
const doc = (i) => uuid(7100 + i);
const pasta = (i) => uuid(7400 + i);
const SHA = 'a'.repeat(64);

test('P3-B-03: rodízio persistido: 101 documentos e 3 pastas com datas empatadas, página não concluída repetida, inclusões no meio do ciclo, fim e reinício do ciclo; a divergência do item 101 aparece', async () => {
  const c = await cenarioP3();
  try {
    await ligarAdaptador(c.db);
    const { N, g: fachada } = carregarAdaptador(servicosGoogle());
    // Drive simulado: todos no lugar, menos o documento 101 (sumiu) e a pasta 3 (fora do lugar).
    const drive = new Map();
    const g = { ...fachada, drive: { estado: (id) => drive.get(id) ?? null } };
    const ins = [c.db.prepare("INSERT INTO doc_pastas (id, finalidade, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'RAIZ', 'Raiz fictícia', 'pasta-raiz-ficticia', 'NO_DRIVE', ?2)").bind(RAIZ_ID, INICIO)];
    for (let i = 1; i <= 101; i++) {
      ins.push(c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, pasta_id, recebido_em, transferido_em) VALUES (?1, 'CERTIDAO', ?2, 'ENVIO_EQUIPE', 'certidao-ficticia.pdf', 'PDF', 10, ?3, 'NO_DRIVE', ?4, ?5, ?6, ?6)").bind(doc(i), P.ALUNO, SHA, `arquivo-ficticio-${i}`, RAIZ_ID, INICIO));
      if (i !== 101) drive.set(`arquivo-ficticio-${i}`, { pai: 'pasta-raiz-ficticia', lixeira: false });
    }
    for (let i = 1; i <= 3; i++) {
      ins.push(c.db.prepare("INSERT INTO doc_pastas (id, finalidade, pasta_superior_id, nome, drive_pasta_id, estado, criada_em) VALUES (?1, 'PROVISORIA_PEDIDO', ?2, ?3, ?4, 'NO_DRIVE', ?5)").bind(pasta(i), RAIZ_ID, `Pasta fictícia ${i}`, `pasta-ficticia-${i}`, INICIO));
      drive.set(`pasta-ficticia-${i}`, { pai: i === 3 ? 'outra-pasta-ficticia' : 'pasta-raiz-ficticia', lixeira: false });
    }
    await c.db.batch(ins);
    let n = 7800;
    const chamar = (rota, corpo) => adaptador(c, rota, corpo).then((r) => r.corpo);
    const adaptadorRoda = async () => JSON.parse(JSON.stringify(await N.ciclo(g, chamar, () => uuid(++n))));
    const conferencias = async () => (await sql(c.db, "SELECT id, estado, payload_json FROM int_tarefas WHERE tipo_codigo = 'DRIVE.CONFERENCIA.EXECUTAR' ORDER BY criada_em, id")).map((t) => ({ ...t, p: JSON.parse(t.payload_json) }));
    const ids = (t) => t.p.itens.map((x) => x.id);

    // Dia 1: primeira página (100 itens: documentos, pela ordem estável).
    await c.mover(dia(0));
    await reconciliar(c.servico);
    await reconciliar(c.servico);
    let ts = await conferencias();
    assert.equal(ts.length, 1, 'uma conferência por dia');
    assert.deepEqual([ts[0].p.itens.length, ts[0].p.cobertura.ciclo, ts[0].p.cobertura.inicio_do_ciclo, ts[0].p.cobertura.fim, ts[0].p.cobertura.universo], [100, 1, 1, 0, 104]);
    assert.deepEqual(ids(ts[0]), Array.from({ length: 100 }, (_, i) => doc(i + 1)), 'empate na data: ordem por tabela e id');

    // Dia 2: o adaptador não rodou; a página se repete, sem pular itens.
    await c.mover(dia(1));
    await reconciliar(c.servico);
    ts = await conferencias();
    assert.deepEqual([ts.length, ts[1].p.cobertura.repetida, ts[1].p.cobertura.ciclo], [2, 1, 1]);
    assert.deepEqual(ids(ts[1]), ids(ts[0]));
    const r2 = await adaptadorRoda();
    assert.deepEqual(r2.map((x) => x.resposta), ['SUCESSO', 'SUCESSO']);

    // Inclusões no meio do ciclo: uma depois do ponteiro, outra antes.
    await c.db.batch([
      c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, pasta_id, recebido_em, transferido_em) VALUES (?1, 'CERTIDAO', ?2, 'ENVIO_EQUIPE', 'nova.pdf', 'PDF', 10, ?3, 'NO_DRIVE', 'arquivo-ficticio-tarde', ?4, ?5, ?5)").bind(doc(201), P.ALUNO, SHA, RAIZ_ID, dia(1)),
      c.db.prepare("INSERT INTO doc_documentos (id, tipo_codigo, pessoa_id, origem, nome_arquivo, formato, tamanho_bytes, sha256, estado, drive_arquivo_id, pasta_id, recebido_em, transferido_em) VALUES (?1, 'CERTIDAO', ?2, 'ENVIO_EQUIPE', 'antiga.pdf', 'PDF', 10, ?3, 'NO_DRIVE', 'arquivo-ficticio-cedo', ?4, ?5, ?5)").bind(doc(202), P.ALUNO, SHA, RAIZ_ID, '2027-01-01T00:00:00.000Z'),
    ]);
    drive.set('arquivo-ficticio-tarde', { pai: 'pasta-raiz-ficticia', lixeira: false });
    drive.set('arquivo-ficticio-cedo', { pai: 'pasta-raiz-ficticia', lixeira: false });

    // Dia 3: continua do ponteiro: o documento 101, as pastas e o que entrou depois; fecha o ciclo.
    await c.mover(dia(2));
    await reconciliar(c.servico);
    ts = await conferencias();
    const t3 = ts[2];
    assert.deepEqual(ids(t3), [doc(101), pasta(1), pasta(2), pasta(3), doc(201)]);
    assert.deepEqual([t3.p.cobertura.ciclo, t3.p.cobertura.inicio_do_ciclo, t3.p.cobertura.fim, t3.p.cobertura.desde.id], [1, 0, 1, doc(100)]);
    await adaptadorRoda();
    assert.equal((await um(c.db, 'SELECT estado FROM doc_documentos WHERE id = ?1', doc(101))).estado, 'INDISPONIVEL');
    const div = await sql(c.db, "SELECT codigo, entidade_id FROM int_divergencias WHERE codigo IN ('ARQUIVO_AUSENTE', 'PASTA_FORA_DO_LUGAR') ORDER BY codigo");
    assert.deepEqual(div, [{ codigo: 'ARQUIVO_AUSENTE', entidade_id: doc(101) }, { codigo: 'PASTA_FORA_DO_LUGAR', entidade_id: pasta(3) }]);
    // A mesma rotina no mesmo dia não cria conferência nem divergência nova.
    await reconciliar(c.servico);
    assert.equal((await conferencias()).length, 3);
    assert.equal((await sql(c.db, "SELECT count(*) AS n FROM int_divergencias WHERE codigo IN ('ARQUIVO_AUSENTE', 'PASTA_FORA_DO_LUGAR')"))[0].n, 2);

    // Dia 4: ciclo novo, do início; o documento antigo, incluído no meio do ciclo anterior, vem primeiro.
    await c.mover(dia(3));
    await reconciliar(c.servico);
    const t4 = (await conferencias())[3];
    assert.deepEqual([t4.p.cobertura.ciclo, t4.p.cobertura.inicio_do_ciclo, t4.p.itens.length, t4.p.itens[0].id, t4.p.cobertura.universo], [2, 1, 100, doc(202), 105]);
    registrar({ suite: 'correcoes', caso: 'P3-B-03 rodízio da reconciliação', esperado: 'páginas de até 100, repetição sem conclusão, item 101 conferido no dia seguinte (ARQUIVO_AUSENTE), ciclo 2 recomeça', obtido: `dia 1: 100, dia 2: repetida, dia 3: ${t3.p.itens.length} itens e ${div.map((d) => d.codigo).join(', ')}, dia 4: ciclo ${t4.p.cobertura.ciclo}` });
  } finally { await c.fechar(); }
});
