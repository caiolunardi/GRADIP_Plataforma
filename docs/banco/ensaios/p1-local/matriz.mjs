// Ensaio local do pacote P1 (docs/banco/ensaios/P1.md): matriz de
// resultados por portão, lida das saídas do roteiro. Cada linha diz o
// critério, o valor achado, de que arquivo e chave ele vem, e se o
// critério vale. Imprime a matriz inteira e termina com código 1 se algum
// item falhar (0 se todos valerem). Uso: node matriz.mjs <pasta das saídas>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [saidas] = process.argv.slice(2);
const linhas = (n) => readFileSync(join(saidas, n), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const um = (n) => JSON.parse(readFileSync(join(saidas, n), 'utf8'));
const saida = [];
const item = (portao, criterio, valor, ok, fonte) => saida.push({ portao, criterio, valor, ok: !!ok, fonte });
// Se uma saída faltar ou vier sem um campo, a avaliação para ali: imprime os itens já avaliados, um item
// falho com o motivo e o resumo, e termina com código 1. Nunca termina com 0 com a matriz incompleta.
const imprimir = () => {
  for (const x of saida) console.log(JSON.stringify(x));
  const falhos = saida.filter((x) => !x.ok).map((x) => `${x.portao}: ${x.criterio}`);
  console.log(JSON.stringify({ resumo: { itens: saida.length, ok: saida.length - falhos.length, falhos } }));
  return falhos.length;
};
process.on('uncaughtException', (e) => { item('Matriz', 'avaliação completa das saídas', `interrompida: ${e.message}`, false, 'matriz.mjs'); imprimir(); process.exit(1); });
const cli = Object.fromEntries(linhas('migracoes_cli.jsonl').map((x) => [x.passo, x]));
const cen = { A: linhas('cenarios_rota_A.jsonl'), B: linhas('cenarios_rota_B.jsonl') };
const dn = linhas('recusa_no_lote.jsonl'); const rel = linhas('relogio.jsonl'); const ger = um('gerar.json');
const todas = (ap) => Object.values(ap.resultado).every((s) => s === 'aplicada') && Object.keys(ap.resultado).length;

// CL-2, H-P1-03, G-D1-03: a rota real das migrations.
const p1 = cli['1-rota-A-como-esta']; const p2 = cli['2-rota-B-reposicionada'];
item('CL-2 / H-P1-03', 'os 18 arquivos da proposta, como estão (198 comentários depois do ";"), aplicados por `wrangler d1 migrations apply --local`', `status ${p1.aplicar.status}; ${todas(p1.aplicar)} aplicadas`, p1.aplicar.status === 0 && todas(p1.aplicar) === 18, 'migracoes_cli.jsonl, passo 1-rota-A-como-esta, aplicar');
item('CL-2 / H-P1-03', 'd1_migrations com os 18 nomes, na ordem dos arquivos', `${p1.retrato.d1_migrations} linhas; em ordem: ${p1.d1_migrations_em_ordem}`, p1.retrato.d1_migrations === 18 && p1.d1_migrations_em_ordem, 'passo 1, retrato.d1_migrations e d1_migrations_em_ordem');
item('G-D1-03', 'os mesmos objetos que a ferramenta cria no SQLite em memória (tipo, nome, tabela e SQL)', `D1 ${JSON.stringify(p1.retrato.objetos)} (com d1_migrations e sqlite_sequence); ferramenta ${JSON.stringify(p1.ferramenta.objetos)}; iguais: ${p1.esquema_igual_ao_da_ferramenta}`, p1.esquema_igual_ao_da_ferramenta, 'passo 1, esquema_igual_ao_da_ferramenta');
item('G-D1-03', 'linhas de referência gravadas pelas migrations iguais às da ferramenta (valor e tipo)', String(p1.linhas_iguais_as_da_ferramenta), p1.linhas_iguais_as_da_ferramenta, 'passo 1, linhas_iguais_as_da_ferramenta');
item('G-D1-03', 'integrity_check e foreign_key_check', `integrity_check ${p1.retrato.integrity_check} (cópia do arquivo); foreign_key_check ${p1.retrato.foreign_key_check}; pelo binding: quick_check ${p1.binding.quick_check}, foreign_key_check ${p1.binding.foreign_key_check}, integrity_check ${p1.binding.integrity_check}`,
  p1.retrato.integrity_check === 'ok' && p1.retrato.foreign_key_check === 0 && p1.binding.quick_check === 'ok' && p1.binding.foreign_key_check === 0, 'passo 1, retrato e binding');
item('CL-2', 'variante reposicionada (comentário na linha de cima) com o mesmo SQL executável, instrução a instrução', `${ger.comentarios_movidos_em_B} comentários movidos; ${ger.instrucoes_A} instruções; SQL executável igual: ${ger.sql_executavel_igual_em_todos}`, ger.sql_executavel_igual_em_todos && ger.comentarios_movidos_em_B === 198, 'gerar.json e equivalencia.json');
item('CL-2', 'variante reposicionada aplicada pela mesma rota, com o mesmo esquema', `status ${p2.aplicar.status}; ${todas(p2.aplicar)} aplicadas; esquema igual ao de A: ${p2.esquema_igual_ao_de_A}; ao da ferramenta: ${p2.esquema_igual_ao_da_ferramenta}`, p2.aplicar.status === 0 && p2.esquema_igual_ao_de_A && p2.esquema_igual_ao_da_ferramenta, 'passo 2-rota-B-reposicionada');

// C1 a C13 e H-P1-04, nas duas rotas.
for (const v of ['A', 'B']) {
  const l = cen[v]; const r = l.find((x) => x.resumo_cenarios).resumo_cenarios;
  item(`G-D1-03 / H-P1-04 (rota ${v})`, 'C1 a C13 no D1 local com o mesmo resultado do SQLite local (contagem por changes())', `${r.d1_changes_ok} de ${r.total}; diferentes: ${r.divergentes_changes.join(', ') || 'nenhum'}`, r.d1_changes_ok === r.total - 1 && r.divergentes_changes.join() === 'C9', `cenarios_rota_${v}.jsonl, resumo_cenarios`);
  const c9 = l.find((x) => x.id === 'C9-detalhe');
  // C9 pelo efeito esperado em cada motor, não pela igualdade entre eles: a receita é recusada, o esquema
  // fica como estava, não sobra violação de chave estrangeira nem a tabela intermediária gh_grupos_nova.
  const efeitoC9 = (m) => ({ recusada: typeof m?.erro === 'string' && m.erro.length > 0, esquema_preservado: m?.esquema_igual_depois === true, violacoes_fk: m?.foreign_key_check, tabela_intermediaria: m?.gh_grupos_nova });
  const okC9 = (e) => e.recusada && e.esquema_preservado && e.violacoes_fk === 0 && e.tabela_intermediaria === 0;
  const e9 = { sqlite: efeitoC9(c9.sqlite), d1: efeitoC9(c9.d1) };
  item(`G-D1-03 (rota ${v})`, 'C9 pelo efeito esperado em cada motor: recusada, esquema preservado, 0 violações de chave estrangeira, sem a tabela intermediária; a mensagem pode mudar',
    `SQLite "${c9.sqlite?.erro}" ${JSON.stringify(e9.sqlite)}; D1 "${String(c9.d1?.erro).replace(/reference = \S+/, 'reference = …')}" ${JSON.stringify(e9.d1)}`, okC9(e9.sqlite) && okC9(e9.d1), `cenarios_rota_${v}.jsonl, C9-detalhe (sqlite e d1)`);
  const g = l.find((x) => x.id === 'H-P1-04-gravados');
  item(`H-P1-04 (rota ${v})`, 'a mesma sequência de escritas grava os mesmos valores com os mesmos tipos nos dois motores', `${g.tabelas_iguais_em_valor_e_tipo} de ${g.tabelas} tabelas iguais, ${g.linhas} linhas${g.fora_da_comparacao?.length ? `; fora: ${g.fora_da_comparacao.join('; ')}` : ''}`, g.ok, `cenarios_rota_${v}.jsonl, H-P1-04-gravados`);
  const m = l.find((x) => x.id === 'marcas-sobrando');
  item(`G-D1-01 (rota ${v})`, 'limpeza dos registros transitórios: nenhuma marca sobrando nos bancos D1 dos cenários', `${m.bancos_d1} bancos; ${m.marcas} marcas`, m.marcas === 0 && m.bancos_d1 > 0, `cenarios_rota_${v}.jsonl, marcas-sobrando`);
  const ids = Object.fromEntries(l.filter((x) => /^C\d/.test(x.id || '') && x.id !== 'C9-detalhe').map((x) => [x.id, x.d1_changes]));
  const rollback = ['C2', 'C3b', 'C13f'];
  item(`G-D1-01 (rota ${v})`, 'batch com instrução que falha desfaz as anteriores (C2, C3b, C13f)', rollback.map((k) => `${k} ${ids[k]}`).join('; '), rollback.every((k) => ids[k] === true), `cenarios_rota_${v}.jsonl, linhas C2, C3b e C13f`);
  const unidade = Object.keys(ids).filter((k) => /^C(1[a-d]|12|13)/.test(k));
  item(`G-D1-01 (rota ${v})`, 'guarda, classificação e recusa leem o estado do próprio batch e o instante da marca (C1, C12, C13)', `${unidade.filter((k) => ids[k]).length} de ${unidade.length}`, unidade.every((k) => ids[k]), `cenarios_rota_${v}.jsonl, linhas C1a a C13h`);
}

// G-D1-01: relógio.
const rd = rel.find((x) => x.id === 'G-D1-01-relogio-d1-no-worker'); const rs = rel.find((x) => x.id === 'G-D1-01-relogio-node-sqlite'); const g13 = rel.find((x) => x.id === 'G-D1-01-C13g-no-worker');
item('G-D1-01', 'formato e resolução do relógio do banco (UTC, milissegundos, o formato do DDL)', `${rd.exemplo}; menor passo entre batches ${rd.entre_batches.menor_passo_positivo_ms} ms`, rd.formato_com_milissegundos && rd.entre_batches.menor_passo_positivo_ms === 1, 'relogio.jsonl, G-D1-01-relogio-d1-no-worker');
item('G-D1-01', 'valor igual dentro de uma instrução (D1 e node:sqlite)', `D1: agregação ${rd.agregacao_de_um_passo.distintos}, INSERT…SELECT ${rd.insert_select_de_um_passo.distintos}, ${rd.instrucao_que_devolve_muitas_linhas.linhas} linhas ${rd.instrucao_que_devolve_muitas_linhas.distintos} valor; node:sqlite: ${rs.agregacao_de_um_passo.distintos}, ${rs.insert_select_de_um_passo.distintos}, ${rs.instrucao_que_devolve_muitas_linhas.distintos}`,
  rd.mesma_linha_tres_chamadas_iguais && rd.agregacao_de_um_passo.distintos === 1 && rd.insert_select_de_um_passo.distintos === 1 && rd.instrucao_que_devolve_muitas_linhas.distintos === 1, 'relogio.jsonl');
item('G-D1-01', "'now' muda entre instruções do mesmo batch: por isso a marca lê o relógio uma vez só", `D1 ${rd.no_mesmo_batch.diferenca_ms} ms entre a 1ª e a 3ª; node:sqlite ${rs.na_mesma_transacao.diferenca_ms} ms`, rd.no_mesmo_batch.diferenca_ms > 0, 'relogio.jsonl, no_mesmo_batch');
item('G-D1-01', 'avanço entre batches e diferença para a hora do Worker', `${rd.entre_batches.batches} batches; nunca recua: ${rd.entre_batches.nunca_recua}; banco entre as horas do Worker: ${rd.entre_batches.banco_entre_as_horas_do_worker} (diferença de ${rd.entre_batches.menor_diferenca_ms} a ${rd.entre_batches.maior_diferenca_banco_menos_worker_antes_ms} ms)`, rd.entre_batches.nunca_recua && rd.entre_batches.banco_entre_as_horas_do_worker, 'relogio.jsonl, entre_batches');
item('G-D1-01', 'C13g de dentro do Worker: relógio real do banco, mesmo instante na classificação e nas datas gravadas', `${g13.resposta}, ${g13.instante}; entre as horas do Worker: ${g13.instante_entre_as_horas_do_worker}; datas iguais: ${g13.datas_gravadas_iguais_ao_instante}`, g13.ok && g13.instante_entre_as_horas_do_worker, 'relogio.jsonl, G-D1-01-C13g-no-worker');

// G-D1-02 e H-P1-05.
const t = cli['3b-0042-controles'].tentativas;
// O erro de SQL que cada controle tem de dar (escolhido por mensagens.mjs, sem os avisos do ambiente).
const ESPERADO_0042 = { '0042-com-begin': /BEGIN TRANSACTION or SAVEPOINT/, '0042-sem-defer': /SQLITE_CONSTRAINT_FOREIGNKEY/, '0042-receita-comum': /SQLITE_CONSTRAINT_FOREIGNKEY/ }; const p3 = cli['3c-0042-secao-6']; const p4 = cli['4-0043-falha-na-ultima-instrucao'];
item('G-D1-02', 'migration que falha na última instrução deixa o banco como estava', `status ${p4.aplicar.status}: ${p4.aplicar.erro_sql}; banco igual: ${p4.mudou.igual}; continua pendente: ${p4.pendentes_depois.join()}`, p4.aplicar.status !== 0 && /SQLITE_CONSTRAINT_CHECK/.test(p4.aplicar.erro_sql) && p4.mudou.igual && p4.pendentes_depois.includes('0043_ensaio_falha_tardia.sql') && p4.sem_tabela_nova && p4.sem_coluna_nova, 'migracoes_cli.jsonl, passo 4');
item('G-D1-02 / H-P1-05', 'reconstrução de gh_grupos (C8d) como migration, com defer_foreign_keys: referências preservadas', `status ${p3.aplicar.status}; foreign_key_check ${p3.foreign_key_check}; filhos ${JSON.stringify(p3.filhos_antes)} → ${JSON.stringify(p3.filhos_depois)}; mudou: ${p3.mudou.objetos.join(', ')}`,
  p3.aplicar.status === 0 && p3.foreign_key_check === 0 && JSON.stringify(p3.filhos_antes) === JSON.stringify(p3.filhos_depois) && p3.linhas_de_gh_grupos_iguais_nas_colunas_que_ficam && p3.sem_departamento_id, 'migracoes_cli.jsonl, passo 3c-0042-secao-6');
for (const x of t) item('G-D1-02 / H-P1-05', `controle ${x.variante}: recusado e banco igual`, `status ${x.aplicar.status}: ${String(x.aplicar.erro_sql).replace(/reference = \S+/, 'reference = …').slice(0, 160)} (${x.aplicar.origem_do_erro_sql}); banco igual: ${x.banco_igual_ao_anterior}`, x.aplicar.status !== 0 && ESPERADO_0042[x.variante].test(x.aplicar.erro_sql) && x.banco_igual_ao_anterior, 'migracoes_cli.jsonl, passo 3b-0042-controles');

// H-P1-06.
const p5 = cli['5-registro-das-migrations'];
item('H-P1-06', 'd1_migrations e sis_migracoes_registro com os mesmos nomes; checksum de cada corpo conferido', `${p2.conferencia.aplicadas} aplicadas, ${p2.conferencia.registradas} registradas; ok: ${p2.conferencia.ok}`, p2.conferencia.ok && p2.conferencia.aplicadas === 18, 'passo 2, conferencia');
item('H-P1-06 / ordem de aplicação', 'migration com número menor, posta depois, é aplicada e registrada', `${p5.ordem.d1_migrations_fim.join('; ')}; ${p5.ordem.conferencia.fora_da_ordem_numerica.join('; ')}`, p5.ordem.aplicar_0045.status === 0 && p5.ordem.conferencia.ok && p5.ordem.conferencia.fora_da_ordem_numerica.length === 1, 'passo 5, ordem');
item('H-P1-06', 'reaplicar não faz nada', `nada a aplicar: ${p5.reaplicacao.aplicar.nada_a_aplicar}; banco igual: ${p5.reaplicacao.banco_igual}`, p5.reaplicacao.aplicar.nada_a_aplicar && p5.reaplicacao.banco_igual, 'passo 5, reaplicacao');
item('H-P1-06', 'executar à mão uma migration já aplicada (corpo idempotente): o registro recusa', `${p5.execucao_manual_de_migration_aplicada.resultado.erro_sql}; banco igual: ${p5.execucao_manual_de_migration_aplicada.banco_igual}`, p5.execucao_manual_de_migration_aplicada.resultado.status !== 0 && /UNIQUE constraint failed: sis_migracoes_registro\.nome/.test(p5.execucao_manual_de_migration_aplicada.resultado.erro_sql) && p5.execucao_manual_de_migration_aplicada.banco_igual, 'passo 5, execucao_manual_de_migration_aplicada');
const alt = p5.arquivo_alterado_depois_de_aplicado;
item('H-P1-06', 'arquivo alterado depois de aplicado: o Wrangler não percebe; o checksum detecta', `wrangler: nada a aplicar ${alt.wrangler_list.nada_a_aplicar}; coluna nova no banco: ${alt.coluna_texto_no_banco}; checksum divergente: ${alt.conferencia.checksum_divergente.join()}; restaurado: ${p5.arquivo_restaurado.conferencia.ok}`,
  alt.wrangler_list.nada_a_aplicar && !alt.coluna_texto_no_banco && alt.conferencia.checksum_divergente.join() === '0045_ensaio_ordem_a.sql' && p5.arquivo_restaurado.conferencia.ok, 'passo 5, arquivo_alterado_depois_de_aplicado');

// DN-2 e DN-3.
const res = dn.find((x) => x.resumo_dn2_dn3).resumo_dn2_dn3;
item('DN-2 / DN-3', 'NEGADO e CONFLITO registrados no mesmo batch da tentativa, com o instante da decisão e sem efeito de negócio', `${res.casos} casos; todos ok: ${res.todos_ok}; SQLite = D1: ${res.iguais_entre_sqlite_e_d1}; mesmo resultado que em dois batches: ${res.mesmo_resultado_em_um_e_dois_batches}`, res.todos_ok && res.iguais_entre_sqlite_e_d1 && res.mesmo_resultado_em_um_e_dois_batches, 'recusa_no_lote.jsonl, resumo_dn2_dn3');
const passos = dn.filter((x) => x.caso).flatMap((x) => x.passos.map((p) => ({ caso: x.caso, ...p })));
const reg = passos.filter((p) => ['NEGADO', 'CONFLITO'].includes(p.resposta));
item('DN-2 / DN-3', 'a trilha existe ao fim do 1º batch (um batch) e só depois do 2º (dois batches)', `${reg.length} recusas e conflitos; com trilha depois do 1º batch: um batch ${reg.filter((p) => p.trilha_depois_do_1o_batch.um_batch.length === 1).length}, dois batches ${reg.filter((p) => p.trilha_depois_do_1o_batch.dois_batches.length > 0).length}`,
  reg.every((p) => p.trilha_depois_do_1o_batch.um_batch.length === 1 && p.trilha_depois_do_1o_batch.dois_batches.length === 0), 'recusa_no_lote.jsonl, passos[].trilha_depois_do_1o_batch');
const falha = passos.filter((p) => p.resposta === 'FALHA');
item('DN-2 / DN-3', 'falha do próprio batch (C13f): nada fica, nem trilha; é o único caso que ainda precisa de outro batch para registrar', `${falha.length} caso; trilha depois do 1º batch: ${JSON.stringify(falha.map((p) => p.trilha_depois_do_1o_batch))}`, falha.length === 1 && falha.every((p) => p.trilha_depois_do_1o_batch.um_batch.length === 0 && p.negocio_igual), 'recusa_no_lote.jsonl, caso falha_do_proprio_batch (C13f)');

// Diferenças da seção 6 do P1.md, pela sonda D1-limites-locais (as duas rotas têm de dar o mesmo). Aqui o
// critério é a diferença se reproduzir como o relatório a descreve, não um portão passar.
const lim = { A: cen.A.find((x) => x.id === 'D1-limites-locais'), B: cen.B.find((x) => x.id === 'D1-limites-locais') };
const tx = Object.fromEntries(lim.A.textos.map((x) => [x.caso, x])); const ab = JSON.stringify(lim.A) === JSON.stringify(lim.B) ? 'iguais nas rotas A e B' : 'DIFERENTES entre as rotas';
const recusa = (r, re) => !!r && r.ok === false && re.test(r.erro); const um1 = (r) => (r.ok ? JSON.stringify(r.valor) : `"${r.erro}"`);
const COM = ['comentario_de_linha_depois_do_ponto_e_virgula', 'comentario_de_bloco_depois_do_ponto_e_virgula']; const SEM = ['ponto_e_virgula_no_fim', 'comentario_antes_da_instrucao', 'comentario_sem_ponto_e_virgula'];
item('Diferença (CL-2)', 'prepare() de uma instrução com comentário depois do ";": recusado pelo D1 local e aceito pelo node:sqlite; com o comentário antes da instrução ou sem o ";", aceito nos dois',
  `D1 ${um1(tx[COM[0]].d1_all)} (linha e bloco); node:sqlite ${um1(tx[COM[0]].sqlite_all)}; ${ab}`,
  COM.every((k) => recusa(tx[k].d1_all, /did not contain a statement/) && tx[k].sqlite_all.ok) && SEM.every((k) => tx[k].d1_all.ok && tx[k].sqlite_all.ok) && ab.startsWith('iguais'), 'cenarios_rota_A.jsonl e _B, D1-limites-locais, textos');
const duas = lim.A.duas_escritas_num_prepare; const d2 = tx.duas_instrucoes;
item('Diferença (G-D1-03 / H-P1-04)', 'prepare() com duas instruções: o D1 local executa as duas e o node:sqlite só a primeira',
  `escritas: D1 grava ${JSON.stringify(duas.d1.linhas)}, node:sqlite ${JSON.stringify(duas.sqlite.linhas)}; leitura: D1 ${um1(d2.d1_all)} e, de novo, ${um1(d2.d1_all_de_novo)}; node:sqlite ${um1(d2.sqlite_all)}; ${ab}`,
  JSON.stringify(duas.d1.linhas) === '[1,2]' && JSON.stringify(duas.sqlite.linhas) === '[1]' && JSON.stringify(d2.d1_all.valor) === '[{"dois":2}]' && JSON.stringify(d2.sqlite_all.valor) === '[{"um":1}]' && ab.startsWith('iguais'), 'idem, duas_escritas_num_prepare e textos.duas_instrucoes');
const fk = lim.A.foreign_keys_off;
item('Diferença (G-D1-02)', 'PRAGMA foreign_keys = OFF é aceito pelo D1 local e não tem efeito; no node:sqlite desliga as chaves',
  `D1: foreign_keys ${fk.d1.no_mesmo_batch.valor?.[1]?.[0]?.foreign_keys} no mesmo batch e ${fk.d1.em_outra_chamada.valor?.[0]?.foreign_keys} em outra chamada; violação depois do OFF ${um1(fk.d1.violacao_depois_do_off)}; node:sqlite: foreign_keys ${fk.sqlite.depois_do_off}, violação gravada (${um1(fk.sqlite.violacao_depois_do_off)}); ${ab}`,
  fk.d1.no_mesmo_batch.valor?.[1]?.[0]?.foreign_keys === 1 && fk.d1.em_outra_chamada.valor?.[0]?.foreign_keys === 1 && recusa(fk.d1.violacao_depois_do_off, /FOREIGN KEY/) && fk.sqlite.depois_do_off === 0 && fk.sqlite.violacao_depois_do_off.ok && ab.startsWith('iguais'), 'idem, foreign_keys_off');
const RECUSADOS = [['begin', /transaction/], ['savepoint', /SAVEPOINT/], ['sqlite_version', /not authorized/], ['integrity_check', /SQLITE_AUTH/], ['so_comentario', /No SQL statements/]];
item('Diferença (G-D1-03)', 'o que o binding do D1 local recusa (BEGIN, SAVEPOINT, sqlite_version(), integrity_check, texto só de comentário) e o que responde (quick_check, foreign_keys, defer_foreign_keys)',
  `${RECUSADOS.map(([k]) => `${k}: ${tx[k].d1_all.ok ? 'aceito' : 'recusado'}`).join('; ')}; quick_check ${tx.quick_check.d1_all.valor?.[0]?.quick_check}; foreign_keys ${tx.foreign_keys.d1_all.valor?.[0]?.foreign_keys}; defer_foreign_keys ${tx.defer_foreign_keys.d1_all.valor?.[0]?.defer_foreign_keys}; ${ab}`,
  RECUSADOS.every(([k, re]) => recusa(tx[k].d1_all, re)) && tx.quick_check.d1_all.valor?.[0]?.quick_check === 'ok' && tx.foreign_keys.d1_all.valor?.[0]?.foreign_keys === 1 && tx.defer_foreign_keys.d1_all.ok && ab.startsWith('iguais'), 'idem, textos');

process.exitCode = imprimir() ? 1 : 0;
