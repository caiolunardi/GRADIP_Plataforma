// Fase 8 — teste adversarial da proposta do Claude no D1 LOCAL (Miniflare 4/workerd). Somente leitura da branch dele;
// nenhum recurso Cloudflare. Dados fictícios (domínio .invalid), padrão de unidade de trabalho de
// INTEGRIDADE_E_CONCORRENCIA.md §3 da proposta do Claude reescrito aqui com parâmetros posicionais.
// Uso: MINIFLARE=/tmp/d1mf4/node_modules/miniflare/dist/src/index.js node comparativo_claude_d1.mjs /tmp/plano_claude.json
import fs from "node:fs";
const { Miniflare } = await import(process.env.MINIFLARE ?? "miniflare");
const plano = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const mf = new Miniflare({ modules: true, script: "export default { fetch() { return new Response('ok') } }", d1Databases: ["DB"] });
const db = await mf.getD1Database("DB");
const out = []; let ok = 0, total = 0;
const caso = async (id, desc, fn) => { total++; try { const d = await fn(); ok++; out.push(`[PASS] ${id} ${desc}${d ? " — " + d : ""}`); } catch (e) { out.push(`[FAIL] ${id} ${desc} — ${e.message}`); } };
const AGORA = "2027-03-01T12:00:00.000Z";
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const P_ALUNO = uuid(1), P_EQUIPE = uuid(2), I_ALUNO = uuid(11), I_EQUIPE = uuid(12), PEDIDO = uuid(21), ATRIB = uuid(31);
const soma = (r, k) => r.reduce((a, x) => a + (x.meta?.[k] ?? 0), 0);
const conta = async (t) => (await db.prepare(`SELECT count(*) n FROM ${t}`).first()).n;

await caso("K-D1-01", `DDL do Claude (${plano.arquivos} arquivos, ${plano.ddl.length} instruções) aplicado no D1 local`, async () => {
  for (const s of plano.ddl) await db.prepare(s).run();
  const n = await db.prepare("SELECT type, count(*) n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' GROUP BY type ORDER BY type").all();
  return JSON.stringify(n.results);
});
await caso("K-D1-02", "semente fictícia (pessoa, conta, atribuição, pedido TRT pendente)", async () => {
  await db.batch([
    db.prepare("INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20271', 2027, 1, ?)").bind(AGORA),
    db.prepare("INSERT INTO pes_pessoas (id, nome, nome_normalizado, origem, criada_em, atualizada_em) VALUES (?, 'Pessoa Ficticia Um', 'pessoa ficticia um', 'EQUIPE', ?, ?), (?, 'Pessoa Ficticia Dois', 'pessoa ficticia dois', 'EQUIPE', ?, ?)").bind(P_ALUNO, AGORA, AGORA, P_EQUIPE, AGORA, AGORA),
    db.prepare("INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES (?, 'GOOGLE', 'sub-ficticio-1', 'um@exemplo.invalid', ?, 'MANUAL', ?, ?), (?, 'GOOGLE', 'sub-ficticio-2', 'dois@exemplo.invalid', ?, 'MANUAL', ?, ?)").bind(I_ALUNO, P_ALUNO, AGORA, AGORA, I_EQUIPE, P_EQUIPE, AGORA, AGORA),
    db.prepare("INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em) VALUES (?, ?, 'trt', 'ADMINISTRADOR', ?, ?)").bind(ATRIB, P_EQUIPE, AGORA, AGORA),
    db.prepare("INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em) VALUES (?, 'TRT', 'chave-ficticia-trt-1', 'PORTAL', ?, 'um@exemplo.invalid', ?, 'CONFIRMADA', '20271', ?, 'PENDENTE', ?)").bind(PEDIDO, I_ALUNO, P_ALUNO, AGORA, AGORA),
    db.prepare("INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES (?, 1)").bind(PEDIDO),
  ]);
  return `pedidos=${await conta("sol_solicitacoes")}`;
});
const concluir = (exec, versao) => {
  const marca = "EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = ?1)";
  return [
    db.prepare(`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em) SELECT ?1, 'TRT.PEDIDO.CONCLUIR', ?2
      WHERE EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = ?3 AND tipo_codigo = 'TRT' AND versao = ?4 AND estado_codigo = 'PENDENTE')
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ?1)`).bind(exec, AGORA, PEDIDO, versao),
    db.prepare(`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, canal, entidade_tabela, entidade_id)
      SELECT ?1, ?2, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', ?3, ?4, 'ADMINISTRADOR', 'API', 'sol_solicitacoes', ?5 WHERE ${marca}`).bind(exec, AGORA, I_EQUIPE, P_EQUIPE, PEDIDO),
    db.prepare(`UPDATE sol_solicitacoes SET estado_codigo = 'CONCLUIDO', estado_alterado_em = ?2, encerrado_em = ?2, versao = versao + 1 WHERE id = ?3 AND ${marca}`).bind(exec, AGORA, PEDIDO),
    db.prepare(`INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular)
      SELECT ?3, 'TRT', 'ESTADO_ALTERADO', ?2, 'PENDENTE', 'CONCLUIDO', ?4 + 1, ?5, ?1, 1 WHERE ${marca}`).bind(exec, AGORA, PEDIDO, versao, P_EQUIPE),
    db.prepare(`INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT seq, 'sol_solicitacoes', ?2, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO' FROM aud_eventos WHERE execucao_id = ?1 AND ${marca}`).bind(exec, PEDIDO),
    db.prepare("DELETE FROM sis_execucoes_em_curso WHERE execucao_id = ?1").bind(exec),
  ];
};
// K-D1-03 roda ANTES da conclusão: revoga a atribuição e mostra que o batch do padrão não a consulta.
await caso("K-D1-03", "ADVERSARIAL: atribuição revogada entre a checagem de perfil (leitura no Worker) e o batch — o batch de alteração não reconfere o perfil", async () => {
  await db.prepare("UPDATE ace_atribuicoes SET revogada_em = ?, revogada_por_pessoa_id = ?, motivo_revogacao = 'teste ficticio', versao = versao + 1 WHERE id = ?").bind(AGORA, P_EQUIPE, ATRIB).run().catch(async (e) => { throw new Error("revogação recusada: " + e.message); });
  const r = await db.batch(concluir(uuid(101), 1));
  const ch = r.map((x) => x.meta.changes).join(",");
  const s = await db.prepare("SELECT estado_codigo, versao FROM sol_solicitacoes WHERE id = ?").bind(PEDIDO).first();
  if (s.estado_codigo !== "CONCLUIDO") throw new Error("batch não aplicou: " + JSON.stringify(s));
  return `changes=${ch}; pedido ${s.estado_codigo} v${s.versao} com atribuição já revogada (janela TOCTOU; na proposta Grok a autorização é asserção dentro do batch — V-SEG-03)`;
});
await caso("K-D1-04", "unidade de trabalho do Claude em batch() real: custo e marca removida", async () => {
  // a conclusão já ocorreu no K-D1-03; mede uma segunda execução sobre outro pedido
  const P2 = uuid(22);
  await db.batch([db.prepare("INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em) VALUES (?, 'TRT', 'chave-ficticia-trt-2', 'PORTAL', ?, 'um@exemplo.invalid', ?, 'CONFIRMADA', '20271', ?, 'PENDENTE', ?)").bind(P2, I_ALUNO, P_ALUNO, AGORA, AGORA),
    db.prepare("INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES (?, 1)").bind(P2)]);
  const sqls = [
    ["INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em) SELECT ?1, 'TRT.PEDIDO.CONCLUIR', ?2 WHERE EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id = ?3 AND versao = 1 AND estado_codigo = 'PENDENTE') AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ?1)", [uuid(102), AGORA, P2]],
    ["INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, canal, entidade_tabela, entidade_id) SELECT ?1, ?2, 'TRT.PEDIDO.CONCLUIR', 'SUCESSO', ?3, ?4, 'ADMINISTRADOR', 'API', 'sol_solicitacoes', ?5 WHERE EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = ?1)", [uuid(102), AGORA, I_EQUIPE, P_EQUIPE, P2]],
    ["UPDATE sol_solicitacoes SET estado_codigo = 'CONCLUIDO', estado_alterado_em = ?2, encerrado_em = ?2, versao = versao + 1 WHERE id = ?3 AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = ?1)", [uuid(102), AGORA, P2]],
    ["INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, ator_pessoa_id, execucao_id, visivel_titular) SELECT ?3, 'TRT', 'ESTADO_ALTERADO', ?2, 'PENDENTE', 'CONCLUIDO', 2, ?4, ?1, 1 WHERE EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = ?1)", [uuid(102), AGORA, P2, P_EQUIPE]],
    ["INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo) SELECT seq, 'sol_solicitacoes', ?2, 'estado_codigo', 'ALTERACAO', 'PENDENTE', 'CONCLUIDO' FROM aud_eventos WHERE execucao_id = ?1 AND EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = ?1)", [uuid(102), P2]],
    ["DELETE FROM sis_execucoes_em_curso WHERE execucao_id = ?1", [uuid(102)]],
  ];
  const r = await db.batch(sqls.map(([s, p]) => db.prepare(s).bind(...p)));
  const ch = r.map((x) => x.meta.changes).join(",");
  if (ch !== "1,1,1,1,1,1" || (await conta("sis_execucoes_em_curso")) !== 0) throw new Error("changes=" + ch);
  return `changes=${ch} rows_written=${soma(r, "rows_written")} rows_read=${soma(r, "rows_read")} (sem job de integração; comparar com 20 da transição Grok, que inclui job e idempotência)`;
});
await caso("K-D1-05", "versão superada: batch confirma com 0 alterações (Worker infere CONFLITO pela contagem)", async () => {
  const r = await db.batch(concluir(uuid(103), 1));
  const ch = r.map((x) => x.meta.changes).join(",");
  if (ch !== "0,0,0,0,0,0") throw new Error(ch); return `changes=${ch}`;
});
await caso("K-D1-06", "repetição do mesmo execucao_id não reaplica (C1c no D1)", async () => {
  const r = await db.batch(concluir(uuid(101), 2));
  const ch = r.map((x) => x.meta.changes).join(",");
  const ev = await conta("sol_eventos");
  if (ch !== "0,0,0,0,0,0") throw new Error(ch); return `changes=${ch}; sol_eventos=${ev}`;
});
await caso("K-D1-07", "atomicidade do batch no D1 com o esquema do Claude (marca + FK violada → nada fica; portão G-D1-01 dele)", async () => {
  const antes = await conta("sis_execucoes_em_curso");
  try { await db.batch([db.prepare("INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em) VALUES (?, 'TRT.PEDIDO.CONCLUIR', ?)").bind(uuid(104), AGORA),
    db.prepare("INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES (?, 1)").bind(uuid(999))]); throw new Error("batch não falhou"); }
  catch (e) { if (!/FOREIGN KEY/.test(e.message)) throw e; }
  const depois = await conta("sis_execucoes_em_curso"); if (antes !== depois) throw new Error(`resíduo ${antes}->${depois}`);
  return `marcas ${antes}->${depois}`;
});
await caso("K-D1-08", "gatilhos de auditoria só-acréscimo do Claude no D1", async () => {
  let m1 = "", m2 = "";
  try { await db.prepare("UPDATE aud_eventos SET resultado = 'FALHA'").run(); } catch (e) { m1 = e.message; }
  try { await db.prepare("DELETE FROM aud_eventos").run(); } catch (e) { m2 = e.message; }
  if (!m1 || !m2 || /no such table/.test(m1 + m2)) throw new Error("alteração/exclusão aceita ou tabela ausente: " + m1 + m2); return `${m1.slice(0, 60)} | ${m2.slice(0, 60)}`;
});
out.push(`TOTAL: ${ok}/${total} PASS`);
const cab = `Comparativo adversarial — DDL do Claude (branch claude/arquitetura-banco-rodada-1, somente leitura) no D1 local (Miniflare 4/workerd) — ${new Date().toISOString()}`;
console.log([cab, ...out].join("\n"));
await mf.dispose();
