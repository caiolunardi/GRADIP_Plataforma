// Confronto do mandato 03: casos comuns aplicados à proposta Claude
// (PR #13, fb9d607). Usa as funções da própria ferramenta (ddl.mjs, via
// o módulo derivado ddl_lib.mjs, que só acrescenta exportações) e um
// SQLite temporário em memória com dados fictícios. Uso:
//   node --no-warnings cc_claude.mjs <caminho de ddl_lib.mjs>
import { pathToFileURL } from 'node:url';
import * as K from './comum.mjs';

const C = await import(pathToFileURL(process.argv[2]).href);
const PROPOSTA = 'Claude'; const SHA = 'fb9d6077b6e125e7a6c6544e8e51586762b07a1e';
const proposta = C.arquivosSql(C.PROPOSTA);
const resultados = [];
function registrar(caso, exercido, esperado, observado, passou, extra = {}) {
  const r = { proposta: PROPOSTA, sha: SHA, caso, exercido, esperado, observado, veredito: passou ? 'CONFORME' : 'NAO_CONFORME', ...extra };
  resultados.push(r); console.log(JSON.stringify(r));
}
const base = ({ relogio = true } = {}) => { const db = C.novoBanco(proposta); C.dadosFicticios(db, { relogioControlado: relogio }); return db; };
// Retrato do pedido de trancamento total e do que uma escrita pode deixar.
const foto = (db) => ({ ...db.prepare(`SELECT s.estado_codigo AS estado, s.versao,
    (SELECT count(*) FROM sol_eventos WHERE solicitacao_id = s.id) AS historico,
    (SELECT count(*) FROM aud_eventos WHERE entidade_id = s.id AND resultado = 'SUCESSO') AS sucessos,
    (SELECT count(*) FROM aud_alteracoes) AS alteracoes,
    (SELECT count(*) FROM sis_execucoes_em_curso) AS transitorio,
    (SELECT count(*) FROM int_tarefas) AS tarefas,
    (SELECT count(*) FROM int_mensagens) AS mensagens,
    (SELECT count(*) FROM sol_notificacoes) AS notificacoes,
    (SELECT count(*) FROM aud_eventos WHERE operacao_codigo = 'ACE.ACESSO.NEGAR') AS recusas_auditadas
  FROM sol_solicitacoes AS s WHERE s.id = '${C.PEDIDO_TRT}'`).get() });
const NEGOCIO = ['estado', 'versao', 'historico', 'sucessos', 'alteracoes', 'transitorio', 'tarefas', 'mensagens', 'notificacoes'];
const semNegocio = (a, b) => NEGOCIO.every((k) => a[k] === b[k]);
// Checagem prévia do Worker: as mesmas condições, com a hora dele.
const previa = (db, uw, hora) => { const sql = `SELECT ${uw.autorizacao.map(([, , c]) => c('$agora')).join(' AND ')} AS autorizada`; return db.prepare(sql).get(C.parametros(sql, { ...uw.p, agora: hora })).autorizada; };
const revogar = (db, id = C.ATRIB_TRT) => db.exec(`UPDATE ace_atribuicoes SET revogada_em = '${C.AGORA}', revogada_por_pessoa_id = '${C.P_GESTOR}', motivo_revogacao = 'revogacao ficticia (confronto)', versao = versao + 1 WHERE id = '${id}'`);
const recusar = (db, uw, x, outra) => (x.decisao.resposta === 'NEGADO' ? C.registrarRecusa(db, uw, x.decisao, outra) : { ok: false });
let n = 900; const id = () => C.uuid(++n);

// ---------------- A. Autorização e vigência na escrita ----------------
{ // CC-A0: controle positivo.
  const db = base(); const a = foto(db); const x = C.executar(db, C.concluirPedido(id(), 1)); const d = foto(db);
  registrar('CC-A0', 'TRT.PEDIDO.CONCLUIR com atribuição vigente, sessão aberta e versão lida 1', 'SUCESSO; PENDENTE v1 → CONCLUIDO v2; +1 histórico, +1 sucesso; nada transitório',
    { resposta: x.decisao.resposta, antes: a, depois: d },
    x.decisao.resposta === 'SUCESSO' && d.estado === 'CONCLUIDO' && d.versao === a.versao + 1 && d.historico === a.historico + 1 && d.sucessos === a.sucessos + 1 && d.transitorio === 0);
}
{ // CC-A1: revogação entre a checagem e a escrita.
  const db = base(); const uw = C.concluirPedido(id(), 1); const p = previa(db, uw, C.AGORA); revogar(db);
  const a = foto(db); const x = C.executar(db, uw); const reg = recusar(db, uw, x, id()); const d = foto(db);
  registrar('CC-A1', 'checagem prévia autorizada; atribuição revogada; mesma conclusão', 'NEGADO ATRIBUICAO_REVOGADA; pedido, versão, histórico, sucesso, tarefa e transitório iguais (registro da recusa anotado à parte)',
    { previa: p, resposta: x.decisao.resposta, motivo: x.decisao.motivo, falsas: x.decisao.falsas, recusaAuditada: reg.ok && d.recusas_auditadas === a.recusas_auditadas + 1, antes: a, depois: d },
    p === 1 && x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'ATRIBUICAO_REVOGADA' && semNegocio(a, d));
}
{ // CC-A2: atribuição vence entre a checagem e a decisão (relógio real do SQLite).
  const db = base({ relogio: false }); const t0 = Date.now(); const fim = K.iso(t0 + 700);
  db.exec(`UPDATE ace_atribuicoes SET inicio_em = '${K.iso(t0 - 3600e3)}', fim_em = '${fim}' WHERE id = '${C.ATRIB_TRT}';
    UPDATE ace_sessoes SET criada_em = '${K.iso(t0 - 3600e3)}', expira_em = '${K.iso(t0 + 3600e3)}' WHERE id = '${C.S_EQUIPE}'`);
  const uw = C.concluirPedido(id(), 1); const horaWorker = K.iso(Date.now()); const p = previa(db, uw, horaWorker);
  await K.dormir(1000);
  const a = foto(db); const x = C.executar(db, uw); const reg = recusar(db, uw, x, id()); const d = foto(db);
  registrar('CC-A2', `atribuição com fim em ${fim}; checagem prévia às ${horaWorker} (hora do Worker); decisão ~1 s depois (relógio real do SQLite)`, 'NEGADO ATRIBUICAO_FORA_DA_VIGENCIA; nada do negócio muda',
    { previa: p, resposta: x.decisao.resposta, motivo: x.decisao.motivo, instanteDaDecisao: x.decisao.instante, recusaAuditada: reg.ok && d.recusas_auditadas === a.recusas_auditadas + 1, antes: a, depois: d },
    p === 1 && x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'ATRIBUICAO_FORA_DA_VIGENCIA' && x.decisao.instante >= fim && semNegocio(a, d));
}
{ // CC-A3: sessão expira entre a checagem e a decisão (relógio real).
  const db = base({ relogio: false }); const t0 = Date.now(); const exp = K.iso(t0 + 700);
  db.exec(`UPDATE ace_atribuicoes SET inicio_em = '${K.iso(t0 - 3600e3)}' WHERE id = '${C.ATRIB_TRT}';
    UPDATE ace_sessoes SET criada_em = '${K.iso(t0 - 3600e3)}', expira_em = '${exp}' WHERE id = '${C.S_EQUIPE}'`);
  const uw = C.concluirPedido(id(), 1); const horaWorker = K.iso(Date.now()); const p = previa(db, uw, horaWorker);
  await K.dormir(1000);
  const a = foto(db); const x = C.executar(db, uw); const reg = recusar(db, uw, x, id()); const d = foto(db);
  registrar('CC-A3', `sessão com expira_em ${exp}; checagem prévia às ${horaWorker}; decisão ~1 s depois (relógio real)`, 'NEGADO SESSAO_INVALIDA; nada do negócio muda',
    { previa: p, resposta: x.decisao.resposta, motivo: x.decisao.motivo, falsas: x.decisao.falsas, instanteDaDecisao: x.decisao.instante, recusaAuditada: reg.ok && d.recusas_auditadas === a.recusas_auditadas + 1, antes: a, depois: d },
    p === 1 && x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'SESSAO_INVALIDA' && semNegocio(a, d));
}
{ // CC-A4a: perfil sem a operação (LEITOR do trt).
  const db = base(); revogar(db); const leitor = id();
  db.exec(`INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES ('${leitor}', '${C.P_EQUIPE}', 'trt', 'LEITOR', '${C.INICIO}', '${C.INICIO}', '${C.P_GESTOR}')`);
  const uw = C.concluirPedido(id(), 1, { atribuicao: leitor }); const a = foto(db); const x = C.executar(db, uw); const d = foto(db);
  registrar('CC-A4a', 'conclusão com atribuição vigente de LEITOR (perfil sem TRT.PEDIDO.CONCLUIR)', 'NEGADO PERFIL_SEM_OPERACAO; nada do negócio muda',
    { resposta: x.decisao.resposta, motivo: x.decisao.motivo, falsas: x.decisao.falsas }, x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'PERFIL_SEM_OPERACAO' && semNegocio(a, d));
}
{ // CC-A4b: atribuição vigente de outro módulo (gh, SECRETARIA) usada no trt.
  const db = base(); const uw = C.concluirPedido(id(), 1, { atribuicao: C.ATRIB_GH }); const a = foto(db); const x = C.executar(db, uw); const d = foto(db);
  registrar('CC-A4b', 'conclusão do TRT apresentando a atribuição vigente do módulo gh (outro escopo)', 'NEGADO; nada do negócio muda',
    { resposta: x.decisao.resposta, motivo: x.decisao.motivo, falsas: x.decisao.falsas, observacao: 'O pedido não tem unidade: o escopo de solicitações é o módulo; o escopo por recurso existe na grade (C12j da ferramenta).' },
    x.decisao.resposta === 'NEGADO' && semNegocio(a, d));
}
{ // CC-A5: operação autorizada grava uma vez (repetição da mesma execução).
  const db = base(); const e = id(); C.executar(db, C.concluirPedido(e, 1)); const a = foto(db);
  const y = C.executar(db, C.concluirPedido(e, 1)); const d = foto(db);
  registrar('CC-A5', 'mesma conclusão repetida com o mesmo execucao_id depois do sucesso', 'REPETICAO com o resultado registrado; nenhuma escrita nova',
    { resposta: y.decisao.resposta, registrado: y.decisao.registrado, mudancas: y.mudancas, antes: a, depois: d }, y.decisao.resposta === 'REPETICAO' && y.decisao.registrado === 'SUCESSO' && semNegocio(a, d));
}

// ---------------- B. Atomicidade e auditoria ----------------
{ // CC-B1: falha controlada depois da etapa de negócio (no histórico, após o UPDATE do pedido).
  const db = base(); const e = id();
  db.exec(`CREATE TRIGGER teste_falha_historico BEFORE INSERT ON sol_eventos WHEN NEW.execucao_id = '${e}' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_HISTORICO'); END`);
  const a = foto(db); const x = C.executar(db, C.concluirPedido(e, 1)); const d = foto(db);
  db.exec('DROP TRIGGER teste_falha_historico');
  const y = C.executar(db, C.concluirPedido(e, 1)); const z = foto(db);
  registrar('CC-B1', 'gatilho de teste aborta a gravação do histórico, depois do UPDATE do pedido e do evento de sucesso; depois, a mesma execução é refeita', 'FALHA; rollback total (pedido, histórico, sucesso, alteração, transitório iguais); refazer dá SUCESSO uma vez',
    { primeira: { ok: x.ok, erro: x.erro, resposta: x.decisao.resposta }, antes: a, depoisDaFalha: d, refeita: y.decisao.resposta, depoisDeRefazer: z },
    !x.ok && /FALHA_DE_TESTE_HISTORICO/.test(x.erro) && semNegocio(a, d) && y.decisao.resposta === 'SUCESSO' && z.versao === a.versao + 1 && z.historico === a.historico + 1 && z.sucessos === a.sucessos + 1 && z.transitorio === 0);
}
{ // CC-B2: falha na última escrita do aviso (depois da tarefa externa e da mensagem).
  const db = base(); const e = id(); const tarefa = id(); const msg = id();
  db.exec(`CREATE TRIGGER teste_falha_aviso BEFORE INSERT ON sol_notificacoes WHEN NEW.mensagem_id = '${msg}' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_AVISO'); END`);
  const a = foto(db); const x = C.executar(db, C.avisarAluno(e, tarefa, msg)); const d = foto(db);
  db.exec('DROP TRIGGER teste_falha_aviso');
  const y = C.executar(db, C.avisarAluno(e, tarefa, msg)); const z = foto(db);
  registrar('CC-B2', 'TRT.ALUNO.AVISAR com gatilho de teste que aborta a última instrução (sol_notificacoes), depois de int_tarefas, int_mensagens e destinatário; depois, refeito', 'FALHA; sem tarefa, mensagem, sucesso nem transitório; refazer cria uma tarefa e uma mensagem',
    { primeira: { ok: x.ok, erro: x.erro }, antes: a, depoisDaFalha: d, refeita: y.decisao.resposta, depoisDeRefazer: z },
    !x.ok && semNegocio(a, d) && y.decisao.resposta === 'SUCESSO' && z.tarefas === a.tarefas + 1 && z.mensagens === a.mensagens + 1 && z.notificacoes === a.notificacoes + 1 && z.transitorio === 0);
}

// ---------------- C. Idempotência e concorrência ----------------
const colacao = (db) => db.prepare(`SELECT (SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo = 'COL') AS pedidos,
  (SELECT group_concat(protocolo) FROM sol_solicitacoes WHERE tipo_codigo = 'COL') AS protocolos,
  (SELECT coalesce(max(ultimo_numero), 0) FROM sol_sequencias_protocolo WHERE tipo_codigo = 'COL') AS numeros,
  (SELECT count(*) FROM aud_eventos WHERE operacao_codigo = 'COL.PEDIDO.ENVIAR') AS eventos,
  (SELECT count(*) FROM sis_execucoes_em_curso) AS transitorio`).get();
{ // CC-C1: chave de envio repetida (mesmos dados).
  const db = base(); const e = id();
  const x = C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', e)); const a = colacao(db);
  const y = C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', e)); const b = colacao(db);
  const z = C.executar(db, C.receberColacao(C.PEDIDO_COL_B, 'chave-ficticia-col-a', id())); const c = colacao(db);
  registrar('CC-C1', 'COL.PEDIDO.ENVIAR (único envio implementado na ferramenta; o envio de TRT não tem roteiro) repetido: (i) mesmo execucao_id e mesma chave_envio; (ii) execucao_id novo, id novo gerado pelo Worker e mesma chave_envio', '(i) REPETICAO sem gastar número; (ii) recusado sem gastar número; um pedido, um protocolo, um evento',
    { primeira: x.decisao.resposta, repeticaoMesmaExecucao: y.decisao.resposta, repeticaoOutraExecucao: { resposta: z.decisao.resposta, motivo: z.decisao.motivo }, depois: c,
      observacao: 'O batch não devolve o protocolo; o Worker o lê depois pelo id (INTEGRIDADE_E_CONCORRENCIA.md, seção 5). Na repetição (ii) a ferramenta devolve FALHA genérica (UNIQUE de chave_envio); devolver o pedido existente é contrato do serviço (SOL-R03), não do banco.' },
    x.decisao.resposta === 'SUCESSO' && y.decisao.resposta === 'REPETICAO' && !z.ok && c.pedidos === 1 && c.numeros === 1 && c.eventos === 1 && c.transitorio === 0 && a.protocolos === c.protocolos);
}
{ // CC-C2: chave reaproveitada com dados divergentes.
  const db = base(); const e = id();
  C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-col-a', e)); const a = colacao(db);
  const y = C.executar(db, C.receberColacao(C.PEDIDO_COL_B, 'chave-ficticia-col-b', e)); const b = colacao(db);
  const z = C.executar(db, C.receberColacao(C.PEDIDO_COL_B, 'chave-ficticia-col-a', id())); const c = colacao(db);
  registrar('CC-C2', 'mesmo execucao_id com outro pedido e outra chave_envio; depois, execucao_id novo com a chave_envio do primeiro e outro pedido', 'recusa tipada de divergência (como IDEMPOTENCY_CONFLICT) e nenhuma escrita',
    { mesmaExecucaoDadosDivergentes: { resposta: y.decisao.resposta, registrado: y.decisao.registrado }, mesmaChaveDadosDivergentes: { resposta: z.decisao.resposta, motivo: z.decisao.motivo }, antes: a, depois: c,
      observacao: 'Não há escrita dupla, mas a divergência não é detectada: com o mesmo execucao_id a resposta é REPETICAO (o resultado do primeiro), e com a mesma chave_envio é FALHA genérica. Lacuna: impressão digital do conteúdo (ver incorporação I-2).' },
    // Critério comum às três: a reutilização sequencial com dados divergentes recebe resposta tipada, que não é a repetição
    // do primeiro resultado nem falha genérica, e nada é gravado. Na corrida, basta não haver escrita dupla (tipagem anotada).
    !['REPETICAO', 'SUCESSO', 'FALHA'].includes(y.decisao.resposta) && c.pedidos === 1,
    { escritaDupla: c.pedidos !== 1, corridaTipada: false, notaCorrida: 'o caminho (ii) é o da corrida: o segundo batch com a mesma chave_envio cai na UNIQUE' });
}
{ // CC-C3: disputa pela mesma versão.
  const db = base(); const a = foto(db);
  const x = C.executar(db, C.concluirPedido(id(), 1)); const y = C.executar(db, C.concluirPedido(id(), 1)); const d = foto(db);
  registrar('CC-C3', 'duas conclusões com a mesma versão lida (1) e execuções diferentes, em sequência no mesmo banco', 'uma SUCESSO e a outra CONFLITO tipado; versão 2; um histórico',
    { primeira: x.decisao.resposta, segunda: y.decisao.resposta, depois: d, observacao: 'O SQLite e o D1 serializam escritas; a disputa é decidida pela pré-condição de versão no batch (C1b da ferramenta). O CONFLITO não é gravado pela ferramenta; INTEGRIDADE_E_CONCORRENCIA.md, seção 3, prevê um segundo batch.' },
    x.decisao.resposta === 'SUCESSO' && y.decisao.resposta === 'CONFLITO' && d.versao === a.versao + 1 && d.historico === a.historico + 1);
}

// ---------------- D. Evolução e migração com dados existentes ----------------
const LINHAS = 40; const INVALIDAS = [7, 19, 33];
// Fonte fictícia do legado: aba única do trancamento total (TRANCAMENTO_TOTAL_MATRICULA), sem dado real.
const fonte = Array.from({ length: LINHAS }, (_, i) => ({ linha: i + 2, chave: `TT-FICT-${String(i + 1).padStart(4, '0')}`, email: `aluno${i + 1}@exemplo.invalid`,
  ingresso: INVALIDAS.includes(i + 1) ? 1890 : 2015 + (i % 8), status: i % 3 === 0 ? 'Concluído' : 'Pendente', carimbo: K.iso(Date.UTC(2025, 0, 1) + i * 86400e3) }));
const snapshot = K.sha(JSON.stringify(fonte));
function cargaClaude(db, lote, { falharNaLinha = null } = {}) {
  const instr = [];
  instr.push(`INSERT INTO mig_lotes (id, fonte_codigo, modo, fonte_sha256, fonte_exportada_em, estado, iniciado_em, concluido_em, executado_por_pessoa_id, linhas_lidas, linhas_gravadas, divergencias) VALUES ('${lote}', 'TRT_FICTICIA', 'EXECUCAO', '${snapshot}', '${C.AGORA}', 'CONCLUIDO', '${C.AGORA}', '${C.AGORA}', '${C.P_EQUIPE}', ${LINHAS}, ${LINHAS - INVALIDAS.length}, ${INVALIDAS.length})`);
  fonte.forEach((f, i) => {
    if (falharNaLinha === f.linha) { instr.push("INSERT INTO tabela_inexistente_falha_de_teste VALUES (1)"); return; }
    if (INVALIDAS.includes(i + 1)) {
      instr.push(`INSERT INTO mig_divergencias (id, lote_id, linha_origem, coluna_origem, chave_origem, codigo, descricao, estado) VALUES ('${C.uuid(5000 + i)}', '${lote}', ${f.linha}, 'Ano de Ingresso', '${f.chave}', 'VALOR_FORA_DO_DOMINIO', 'Ano de ingresso fora do intervalo aceito pelo formulário (fictício).', 'ABERTA')`);
      return;
    }
    const sid = C.uuid(3000 + i); const est = f.status === 'Concluído' ? 'CONCLUIDO' : 'PENDENTE';
    instr.push(`INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em, encerrado_em, ingresso_ano_informado)
      VALUES ('${sid}', 'TRT', 'mig-${f.chave}', 'MIGRACAO', NULL, '${f.email}', '${C.P_ALUNO}', 'CONFIRMADA', '20271', '${f.carimbo}', '${est}', '${f.carimbo}', ${est === 'CONCLUIDO' ? `'${f.carimbo}'` : 'NULL'}, ${f.ingresso})`);
    instr.push(`INSERT INTO trt_pedidos (solicitacao_id, ingresso_ano_informado, email_contato, confirmou_trancamento) VALUES ('${sid}', ${f.ingresso}, '${f.email}', 1)`);
    instr.push(`INSERT INTO sol_eventos (solicitacao_id, tipo_codigo, tipo_evento_codigo, ocorrido_em, estado_anterior_codigo, estado_novo_codigo, versao_solicitacao, visivel_titular, detalhe) VALUES ('${sid}', 'TRT', 'MIGRADA', '${f.carimbo}', NULL, '${est}', 1, 1, 'linha ${f.linha} da fonte ficticia')`);
    instr.push(`INSERT INTO mig_origens (lote_id, tabela_destino, registro_id, linha_origem, chave_origem, gravado_em) VALUES ('${lote}', 'sol_solicitacoes', '${sid}', ${f.linha}, '${f.chave}', '${C.AGORA}')`);
  });
  return K.falha(db, ['BEGIN', ...instr, 'COMMIT'].join(';\n') + ';');
}
{
  const db = base();
  db.exec(`INSERT INTO mig_fontes (codigo, chave_id_index, tipo_recurso, aba, leitura_colunas, modulo_destino_codigo, descricao) VALUES ('TRT_FICTICIA', 'TRANCAMENTO_TOTAL', 'PLANILHA', 'Respostas', 'TITULO', 'trt', 'Fonte fictícia do confronto (CC-D1).')`);
  const contar = () => db.prepare(`SELECT (SELECT count(*) FROM sol_solicitacoes WHERE origem = 'MIGRACAO') AS migrados, (SELECT count(*) FROM mig_origens) AS linhagem, (SELECT count(*) FROM mig_divergencias) AS divergencias, (SELECT count(*) FROM mig_lotes) AS lotes`).get();
  // D1a: carga com falha na penúltima linha: nada fica (reversibilidade da carga).
  const e1 = cargaClaude(db, C.uuid(4001), { falharNaLinha: fonte[LINHAS - 2].linha }); const c1 = contar();
  // D1b: carga completa; reconciliação: lidas = gravadas + divergências.
  const e2 = cargaClaude(db, C.uuid(4002)); const c2 = contar();
  // D1c: reaplicação do mesmo instantâneo: recusada inteira (mig_lotes único por fonte + sha + modo EXECUCAO).
  const e3 = cargaClaude(db, C.uuid(4003)); const c3 = contar();
  // Histórico dos pedidos migrados: linhas de sol_eventos e quantas guardam a data da fonte (critério comum às três).
  const hist = db.prepare(`SELECT count(*) AS n, coalesce(sum(e.ocorrido_em = s.recebido_em), 0) AS comDataDoLegado, min(e.ocorrido_em) AS de, max(e.ocorrido_em) AS ate
    FROM sol_eventos e JOIN sol_solicitacoes s ON s.id = e.solicitacao_id WHERE s.origem = 'MIGRACAO'`).get();
  registrar('CC-D1-carga', `carga fictícia de ${LINHAS} linhas do TRT (3 inválidas) por lote de migração, com linhagem (mig_origens) e divergências; falha injetada; carga; reaplicação do mesmo instantâneo`,
    'falha: nada fica; carga: 37 pedidos + 37 linhagens + 3 divergências; reaplicação: recusada sem duplicar; histórico dos migrados com a data do legado',
    { falha: { erro: e1, depois: c1 }, carga: { erro: e2, depois: c2 }, reaplicacao: { erro: e3, depois: c3, barradaPor: 'mig_lotes UNIQUE (fonte_codigo, fonte_sha256), no esquema' }, historicoMigrado: hist },
    e1 && c1.migrados === 0 && c1.lotes === 0 && !e2 && c2.migrados === LINHAS - 3 && c2.linhagem === LINHAS - 3 && c2.divergencias === 3 && /UNIQUE/.test(e3 || '') && c3.migrados === c2.migrados
      && hist.n > 0 && hist.comDataDoLegado === hist.n);
  // Base populada: mais as escritas do serviço no pedido do fixture e um aviso.
  C.executar(db, C.concluirPedido(id(), 1)); C.executar(db, C.avisarAluno(id(), id(), id()));
  const t = 'sol_solicitacoes'; const antes = K.retrato(db, t); const objsAntes = K.objetosDe(db, t); const defAntes = db.prepare("SELECT sql FROM sqlite_master WHERE name = ?").get(t).sql;
  const ALVO = "origem IN ('PORTAL', 'MIGRACAO')";
  const nova = defAntes.replace(ALVO, "origem IN ('PORTAL', 'MIGRACAO', 'BALCAO')");
  const fechoT = K.fecho(db, t);
  // D2a: receita comum (renomear) — controle negativo.
  const novaNome = nova.replace(/^CREATE TABLE sol_solicitacoes/, 'CREATE TABLE "sol_solicitacoes__nova"');
  const eRen = K.falha(db, K.scriptRenomeando(db, t, novaNome)); const aposRen = K.retrato(db, t);
  // D2b: procedimento de mesmo nome com falha depois do DROP — reversibilidade.
  const eRev = K.falha(db, K.scriptMesmoNome(db, t, nova, { falhaTardia: true })); const aposRev = K.retrato(db, t);
  const defAposRev = db.prepare("SELECT sql FROM sqlite_master WHERE name = ?").get(t).sql;
  // D2c: procedimento de mesmo nome (MIGRACOES.md, seção 6) com registro da migration.
  const registro = `INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, aplicada_em) VALUES ('0043_sol_origem_balcao.sql', 'sol', 'RECONSTRUCAO', 0, 'Confronto: amplia o CHECK de origem de sol_solicitacoes (BALCAO).', '${C.AGORA}')`;
  const eOk = K.falha(db, K.scriptMesmoNome(db, t, nova, { extra: registro })); const depois = K.retrato(db, t); const objsDepois = K.objetosDe(db, t);
  const conf = K.conferencias(db);
  // Escrita depois da evolução (critério comum às três): valor novo aceito e o caminho do serviço intacto
  // (aqui, o envio da colação, unidade de trabalho que insere na tabela reconstruída e numa filha dela).
  const balcao = K.falha(db, `INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em) VALUES ('${C.uuid(4100)}', 'TRT', 'chave-balcao-0001', 'BALCAO', '${C.I_EQUIPE}', 'um@exemplo.invalid', '${C.P_ALUNO}', 'CONFIRMADA', '20271', '${C.AGORA}', 'PENDENTE', '${C.AGORA}')`);
  db.exec(`INSERT INTO trt_pedidos (solicitacao_id, confirmou_trancamento) VALUES ('${C.uuid(4100)}', 1)`);
  const servico = C.executar(db, C.receberColacao(C.PEDIDO_COL_A, 'chave-ficticia-evolucao', id())).decisao.resposta;
  // Reaplicação da migration (anotada à parte, nas três): o registro (PK nome) recusa e desfaz a reconstrução inteira.
  const antesReap = K.retrato(db, t); const eReap = K.falha(db, K.scriptMesmoNome(db, t, nova, { extra: registro })); const aposReap = K.retrato(db, t);
  // Sondagem comum (anotada à parte): INSERT direto com a origem nova já em estado final. Por último, porque pode ficar no banco.
  const estadoFinal = K.falha(db, `INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em, encerrado_em) VALUES ('${C.uuid(4101)}', 'TRT', 'chave-balcao-0002', 'BALCAO', '${C.I_EQUIPE}', 'dois@exemplo.invalid', '${C.P_ALUNO}', 'CONFIRMADA', '20271', '${C.AGORA}', 'CONCLUIDO', '${C.AGORA}', '${C.AGORA}')`);
  const cmp = K.compararRetratos(antes, depois);
  registrar('CC-D1-evolucao', `reconstrução de sol_solicitacoes (referenciada por ${K.filhas(db, t).length} tabelas; fecho de ${fechoT.length}) para ampliar o CHECK de origem, na base populada (${cmp.linhas} linhas no fecho)`,
    'receita comum falha sem efeito; falha tardia desfaz tudo; reconstrução preserva linhas, IDs e relações e recria índices e gatilhos; chaves conferidas; valor novo aceito; escrita do serviço intacta (reaplicação e estado final pela origem nova anotados à parte)',
    { receitaComum: { erro: eRen, nadaMudou: K.compararRetratos(antes, aposRen).iguais }, falhaTardia: { erro: eRev, nadaMudou: K.compararRetratos(antes, aposRev).iguais && defAposRev === defAntes },
      procedimento: { erro: eOk, retratosIguais: cmp.iguais, diferentes: cmp.diferentes, objetosRecriados: objsDepois.length, objetosAntes: objsAntes.length, conferencias: conf },
      valorNovo: balcao, escritaDoServicoDepois: servico,
      registroDeMigracao: { existe: 'sis_migracoes_registro (PK nome, sem checksum)', reaplicacao: { erro: eReap, semEfeito: K.compararRetratos(antesReap, aposReap).iguais } },
      estadoFinalPelaOrigemNova: estadoFinal ?? 'aceito (a regra do estado inicial é da unidade de trabalho, não do DDL)',
      fecho: fechoT, objetosRecriadosNomes: objsDepois.map((o) => o.name) },
    !!eRen && K.compararRetratos(antes, aposRen).iguais && eRev && K.compararRetratos(antes, aposRev).iguais && defAposRev === defAntes
      && !eOk && cmp.iguais && objsDepois.length === objsAntes.length && conf.foreign_key_check === 0 && conf.integrity_check === 'ok' && balcao === null && servico === 'SUCESSO');
}

// CC-F1 (fidelidade ao legado) saiu daqui: as mesmas regras do legado são
// sondadas nas três propostas por f1_claude.mjs, f1_grok.py e f1_gpt.mjs.

const resumoFinal = { proposta: PROPOSTA, sha: SHA, total: resultados.length, conformes: resultados.filter((r) => r.veredito === 'CONFORME').length,
  naoConformes: resultados.filter((r) => r.veredito !== 'CONFORME').map((r) => r.caso), ambiente: { node: process.version, sqlite: new (await import('node:sqlite')).DatabaseSync(':memory:').prepare('SELECT sqlite_version() AS v').get().v } };
console.log(JSON.stringify({ resumo: resumoFinal }));
