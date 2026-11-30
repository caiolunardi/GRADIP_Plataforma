// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): matriz de
// evidências, lida das saídas das etapas (NN-<etapa>.jsonl). Cada linha diz
// o portão, o critério, o valor achado, a fonte e se o critério vale. Itens
// de medição têm ok = medição registrada, e o aceite do plano à parte
// (campo "aceite"), porque a decisão sobre ele é do responsável. Etapa sem
// saída vira item falho "não rodada" (as opcionais, "não pedida"). Imprime a
// matriz inteira e termina com código 1 se algum item falhar. Uso:
//   node matriz_remota.mjs <pasta das saídas> [etapas opcionais pedidas, separadas por vírgula]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [saidas, opcionais = ''] = process.argv.slice(2);
const pedidas = new Set(opcionais.split(',').filter(Boolean));
const saida = [];
const item = (portao, criterio, valor, ok, fonte, extra = {}) => saida.push({ portao, criterio, valor, ok: !!ok, fonte, ...extra });
const imprimir = () => {
  for (const x of saida) console.log(JSON.stringify(x));
  const falhos = saida.filter((x) => !x.ok).map((x) => `${x.portao}: ${x.criterio}`);
  console.log(JSON.stringify({ resumo: { modo, itens: saida.length, ok: saida.length - falhos.length, falhos } }));
  return falhos.length;
};
let modo = null;
process.on('uncaughtException', (e) => { item('Matriz', 'avaliação completa das saídas', `interrompida: ${e.message}`, false, 'matriz_remota.mjs'); imprimir(); process.exit(1); });
const ler = (n) => (existsSync(join(saidas, n)) ? readFileSync(join(saidas, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : null);
const passo = (l, p) => l?.find((x) => x.passo === p);
// Etapa sem saída: item falho ("não rodada"; as opcionais só quando pedidas). Saída vazia ou com parada: item falho.
const etapa = (n, nome, opcional = false) => {
  const l = ler(n);
  if (!l) { if (!opcional || pedidas.has(nome)) item(`Etapa ${nome}`, 'saída da etapa presente', 'não rodada', false, n); return null; }
  if (!l.length) { item(`Etapa ${nome}`, 'saída da etapa com registros', 'saída vazia', false, n); return null; }
  const p = passo(l, 'parada'); if (p) { item(`Etapa ${nome}`, 'etapa concluída sem parada', `parada: ${p.motivo}`, false, n); return null; }
  return l;
};
// Registro obrigatório de uma etapa: se faltar, item falho (a matriz nunca omite em silêncio a verificação).
const exigir = (l, nome, rotulo, fonte, achar = (x) => x.passo === nome) => {
  if (!l) return null;
  const r = l.find(achar); if (!r) item(rotulo, `registro obrigatório "${nome}" presente`, 'ausente', false, fonte);
  return r ?? null;
};
// Arquivo obrigatório auxiliar (04a, 04b, 04c, 06b): ausente ou vazio vira item falho.
const lerObrig = (n, rotulo) => { const l = ler(n); if (!l || !l.length) { item(rotulo, `arquivo ${n} presente e com registros`, l ? 'vazio' : 'ausente', false, n); return null; } return l; };
// Um bloco de itens; se um registro esperado faltar dentro dele, o bloco vira um item falho e a matriz continua.
const bloco = (rotulo, fonte, fn) => { try { fn(); } catch (e) { item(rotulo, 'avaliação completa do bloco', `interrompida: ${e.message}`, false, fonte); } };
// Conta, nome e UUID reconfirmados pela etapa antes de escrever, restaurar ou excluir.
const alvo = (l, nome, fonte) => {
  if (!l) return;
  const a = l.filter((x) => x.passo === 'alvo-confirmado');
  // Registro do modo local só vale numa prova local; no remoto, a conta também tem de ter sido reconfirmada.
  const ok = a.length > 0 && a.every((x) => x.nome === true && x.uuid === true && (x.modo === 'local' ? modo === 'local' : x.modo === 'remoto' && x.conta === true));
  item('Alvo da prova', `conta (só no remoto), nome e UUID reconfirmados na etapa ${nome}, antes de escrever, restaurar ou excluir`, a.length ? a.map((x) => `${x.antes_de}: ${x.modo === 'local' ? 'local, ID fictício' : `conta ${x.conta}, nome ${x.nome}, UUID ${x.uuid}`}`).join('; ') : 'sem registro', ok, `${fonte}, alvo-confirmado`);
};

const pre = etapa('00-preparar.jsonl', 'preparar'); const v = exigir(pre, 'versoes', 'Preparação', '00-preparar.jsonl'); modo = v?.modo ?? null;
if (v) item('Preparação', 'Wrangler 4.162.0 real, árvore de docs/banco no SHA de partida, docs/banco sem mudança local', `wrangler ${v.wrangler}${v.wrangler_falso ? ' (FALSO, dos controles)' : ''}; node ${v.node}; ${v.plataforma}; head ${v.head_do_roteiro?.slice(0, 7)}; sem mudança local: ${v.docs_banco_sem_mudanca_local}`, v.wrangler === '4.162.0' && v.wrangler_falso === false && v.docs_banco_sem_mudanca_local, '00-preparar.jsonl, versoes');
const fl = etapa('01-preflight.jsonl', 'preflight'); const conta = exigir(fl, 'conta', 'Preflight', '01-preflight.jsonl');
if (conta) item('Preflight', modo === 'remoto' ? 'conta esperada confirmada pelo wrangler whoami (saída original) e fixada' : 'modo local, sem conta', modo === 'remoto' ? `verificada: ${conta.verificada}; visível: ${conta.conta_esperada_visivel}; contas: ${conta.contas}; CLOUDFLARE_ACCOUNT_ID igual: ${conta.ambiente?.igual_a_esperada}` : conta.observacao, (modo === 'remoto' ? conta.verificada === true && conta.conta_esperada_visivel === true : conta.modo === 'local') && conta.wrangler_falso === false, '01-preflight.jsonl, conta');
if (fl && modo === 'remoto') { const bp = exigir(fl, 'banco-proposto', 'Preflight', '01-preflight.jsonl'); if (bp) item('Preflight', 'lista de bancos válida e nome proposto livre (ou o ID informado confere)', `lista válida: ${bp.lista_valida}; já existe: ${bp.ja_existe}; ID confere: ${bp.id_confere}`, bp.lista_valida === true && (bp.id_informado ? bp.id_confere === true : bp.ja_existe === false), '01-preflight.jsonl, banco-proposto'); }
const cr = etapa('02-criar.jsonl', 'criar'); const banco = exigir(cr, 'banco', 'Criação', '02-criar.jsonl');
if (banco) item('Criação', modo === 'remoto' ? 'D1 descartável criado (ou informado), confirmado pelo d1 list e pelo d1 info, e alvo fixado' : 'D1 local iniciado', modo === 'remoto' ? `criado agora: ${banco.criado}; ID confere: ${banco.id_confere}; nome confere: ${banco.nome_confere}; lista confere: ${banco.lista_confere}; alvo fixado: ${!!passo(cr, 'alvo-fixado')}; região: ${banco.info?.regiao}` : `criado: ${banco.criado}`, modo === 'remoto' ? banco.id_confere === true && banco.nome_confere === true && banco.lista_confere === true && !!passo(cr, 'alvo-fixado') : banco.criado, '02-criar.jsonl, banco');

// ---- CL-2, H-P1-03, G-D1-03 pela rota remota das migrations ----
const mg = etapa('03-migracoes.jsonl', 'migracoes'); alvo(mg, 'migracoes', '03-migracoes.jsonl'); const rota = exigir(mg, 'rota-<forma>', 'CL-2 / H-P1-03', '03-migracoes.jsonl', (x) => /^rota-/.test(x.passo));
if (rota) bloco('CL-2 / H-P1-03', '03-migracoes.jsonl', () => {
  const todas = Object.values(rota.aplicar.resultado).filter((s) => s === 'aplicada').length;
  item('CL-2 / H-P1-03', `os 18 arquivos da forma ${rota.forma} aplicados por wrangler d1 migrations apply (${modo})`, `status ${rota.aplicar.status}; ${todas} aplicadas${rota.falhou.length ? `; falhou ${rota.falhou.join()}: ${rota.aplicar.erro_sql}` : ''}`, rota.aplicar.status === 0 && todas === 18, '03-migracoes.jsonl, aplicar');
  item('CL-2 / H-P1-03', 'd1_migrations com os 18 nomes, na ordem dos arquivos', `${rota.retrato.d1_migrations} linhas; em ordem: ${rota.d1_migrations_em_ordem}`, rota.retrato.d1_migrations === 18 && rota.d1_migrations_em_ordem, '03-migracoes.jsonl, retrato');
  item('G-D1-03', 'os mesmos objetos da ferramenta e do ensaio local (pela exportação)', `${JSON.stringify(rota.retrato.objetos)}; igual à ferramenta: ${rota.esquema_igual_ao_da_ferramenta}; ao ensaio local: ${rota.esquema_igual_ao_do_ensaio_local}`, rota.esquema_igual_ao_da_ferramenta && rota.esquema_igual_ao_do_ensaio_local, '03-migracoes.jsonl');
  item('G-D1-03', 'linhas de referência iguais às da ferramenta (valor e tipo)', String(rota.linhas_iguais_as_da_ferramenta), rota.linhas_iguais_as_da_ferramenta, '03-migracoes.jsonl');
  item('G-D1-03', 'integrity_check e foreign_key_check na cópia exportada', `integrity_check ${rota.retrato.integrity_check}; foreign_key_check ${rota.retrato.foreign_key_check}`, rota.retrato.integrity_check === 'ok' && rota.retrato.foreign_key_check === 0, '03-migracoes.jsonl, retrato');
  item('Registro (forma do DDL)', 'efeito da forma aplicada no registro das migrations', `forma ${rota.forma}: ${rota.registro.linhas_em_sis_migracoes_registro} linhas em sis_migracoes_registro; ${rota.registro.efeito}`, rota.registro.linhas_em_sis_migracoes_registro === (rota.forma === 'B' ? 18 : 0), '03-migracoes.jsonl, registro');
});

// ---- Binding: C1 a C13, DN-2/DN-3 e relógio, no banco único ----
const bd = etapa('04-binding.jsonl', 'binding'); alvo(bd, 'binding', '04-binding.jsonl');
if (bd) bloco('Binding', '04-binding.jsonl e 04a a 04c', () => {
  const cen = lerObrig('04a-cenarios.jsonl', 'G-D1-03 / H-P1-04'); const r = cen.find((x) => x.resumo_cenarios).resumo_cenarios;
  const casos = cen.filter((x) => /^C\d+[a-z]?$/.test(x.id || ''));
  const ids = Object.fromEntries(casos.map((x) => [x.id, x.d1_changes]));
  // C9 é julgado pelo efeito da recusa. C13g no remoto usa a prova dedicada
  // do relógio, com o mesmo lote e o instante que o D1 gravou.
  const comparados = casos.filter((x) => x.id !== 'C9' && (modo !== 'remoto' || x.id !== 'C13g'));
  const cobertura = r.ids_iguais === true && casos.length === r.total && Object.keys(ids).length === casos.length
    && typeof ids.C9 === 'boolean' && typeof ids.C13g === 'boolean';
  const falhasDeParidade = comparados.filter((x) => x.sqlite !== true || x.d1_changes !== true);
  item('G-D1-03 / H-P1-04', 'paridade dos cenários pelo binding com o SQLite (contagem por changes())',
    `${comparados.length - falhasDeParidade.length} de ${comparados.length} comparados; falhas: ${falhasDeParidade.map((x) => x.id).join(', ') || 'nenhuma'}; suíte bruta: ${r.d1_changes_ok} de ${r.total}, diferentes: ${r.divergentes_changes.join(', ') || 'nenhum'}`,
    cobertura && comparados.length > 0 && falhasDeParidade.length === 0, '04a-cenarios.jsonl, cenários e resumo_cenarios');
  const c9 = cen.find((x) => x.id === 'C9-detalhe');
  const ef = (m) => ({ recusada: typeof m?.erro === 'string' && m.erro.length > 0, esquema_preservado: m?.esquema_igual_depois === true, violacoes_fk: m?.foreign_key_check, tabela_intermediaria: m?.gh_grupos_nova });
  const okc = (e) => e.recusada && e.esquema_preservado && e.violacoes_fk === 0 && e.tabela_intermediaria === 0;
  item('G-D1-03', 'C9 pelo efeito esperado em cada motor', `SQLite ${JSON.stringify(ef(c9.sqlite))}; D1 "${String(c9.d1?.erro).replace(/reference = \S+/, 'reference = …')}" ${JSON.stringify(ef(c9.d1))}`, okc(ef(c9.sqlite)) && okc(ef(c9.d1)), '04a-cenarios.jsonl, C9-detalhe');
  const g = cen.find((x) => x.id === 'H-P1-04-gravados');
  item('H-P1-04', 'a mesma sequência de escritas grava os mesmos valores com os mesmos tipos', `${g.tabelas_iguais_em_valor_e_tipo} de ${g.tabelas} tabelas`, g.ok, '04a-cenarios.jsonl, H-P1-04-gravados');
  item('G-D1-01 / H-P1-02', 'batch com instrução que falha desfaz as anteriores (C2, C3b, C13f)', ['C2', 'C3b', 'C13f'].map((k) => `${k} ${ids[k]}`).join('; '), ['C2', 'C3b', 'C13f'].every((k) => ids[k] === true), '04a-cenarios.jsonl');
  const un = comparados.filter((x) => /^C(1[a-d]|12|13)/.test(x.id));
  item('G-D1-01', 'guarda, classificação e recusa no estado do batch e no instante da marca (C1, C12, C13)', `${un.filter((x) => x.d1_changes === true).length} de ${un.length}`, cobertura && un.length > 0 && un.every((x) => x.d1_changes === true), '04a-cenarios.jsonl');
  const m = cen.find((x) => x.id === 'marcas-sobrando');
  item('G-D1-01', 'nenhuma marca sobrando ao fim de cada cenário', `${m.bancos_d1} reinícios; ${m.bancos_com_marca} com marca; ${m.marcas} marcas`, m.marcas === 0, '04a-cenarios.jsonl, marcas-sobrando');
  const lim = cen.find((x) => x.id === 'D1-limites-locais'); const tx = Object.fromEntries(lim.textos.map((x) => [x.caso, x]));
  const desc = (k) => (tx[k].d1_all.ok ? 'aceito' : `recusado (${String(tx[k].d1_all.erro).slice(0, 60)})`);
  item('Diferença (CL-2), registro', 'prepare() com comentário depois do ";" no binding (no local: recusado)', `linha: ${desc('comentario_de_linha_depois_do_ponto_e_virgula')}; bloco: ${desc('comentario_de_bloco_depois_do_ponto_e_virgula')}`, true, '04a-cenarios.jsonl, D1-limites-locais', { informativo: true });
  item('Diferença, registro', 'o que o binding recusa (no local: BEGIN, SAVEPOINT, sqlite_version(), integrity_check)', ['begin', 'savepoint', 'sqlite_version', 'integrity_check', 'quick_check'].map((k) => `${k}: ${desc(k)}`).join('; '), true, '04a-cenarios.jsonl, D1-limites-locais', { informativo: true });
  const dn = lerObrig('04b-recusa_no_lote.jsonl', 'DN-2 / DN-3'); const res = dn.find((x) => x.resumo_dn2_dn3).resumo_dn2_dn3;
  item('DN-2 / DN-3', 'NEGADO e CONFLITO registrados no mesmo batch, iguais ao SQLite, mesmo resultado em um e dois batches', `${res.casos} casos; ok: ${res.todos_ok}; SQLite = D1: ${res.iguais_entre_sqlite_e_d1}; um = dois: ${res.mesmo_resultado_em_um_e_dois_batches}`, res.todos_ok && res.iguais_entre_sqlite_e_d1 && res.mesmo_resultado_em_um_e_dois_batches, '04b-recusa_no_lote.jsonl');
  const rel = lerObrig('04c-relogio.jsonl', 'G-D1-01 / H-P1-01'); const rd = rel.find((x) => x.id === 'G-D1-01-relogio-d1-no-worker'); const g13 = rel.find((x) => x.id === 'G-D1-01-C13g-no-worker'); const ex = rel.find((x) => x.id === 'relogio-executor');
  item('G-D1-01 / H-P1-01', 'formato com milissegundos; valor igual dentro de uma instrução; muda entre instruções do batch', `${rd.exemplo}; mesma instrução: ${rd.agregacao_de_um_passo.distintos}/${rd.insert_select_de_um_passo.distintos}/${rd.instrucao_que_devolve_muitas_linhas.distintos}; no batch: ${rd.no_mesmo_batch.diferenca_ms} ms`, rd.formato_com_milissegundos && rd.agregacao_de_um_passo.distintos === 1 && rd.insert_select_de_um_passo.distintos === 1 && rd.instrucao_que_devolve_muitas_linhas.distintos === 1, '04c-relogio.jsonl');
  item('G-D1-01 / H-P1-01', `avanço entre batches e diferença para a hora do executor (${ex?.executor ?? 'Worker local'})`, `nunca recua: ${rd.entre_batches.nunca_recua}; menor passo ${rd.entre_batches.menor_passo_positivo_ms} ms; banco entre as horas do executor: ${rd.entre_batches.banco_entre_as_horas_do_worker} (${rd.entre_batches.menor_diferenca_ms} a ${rd.entre_batches.maior_diferenca_banco_menos_worker_antes_ms} ms)`, rd.entre_batches.nunca_recua, '04c-relogio.jsonl', { registro_da_diferenca: true });
  const temIntervaloD1 = ['banco_antes', 'banco_depois', 'instante_entre_as_horas_do_banco'].some((k) => Object.hasOwn(g13, k));
  const formato = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  const intervaloD1 = temIntervaloD1 && g13.instante_entre_as_horas_do_banco === true
    && formato.test(g13.banco_antes) && formato.test(g13.banco_depois)
    && g13.banco_antes <= g13.instante && g13.instante <= g13.banco_depois;
  const provaRelogio = g13.ok === true && g13.resposta === 'SUCESSO' && formato.test(g13.instante)
    && g13.formato_com_milissegundos === true && g13.datas_gravadas_iguais_ao_instante === true && g13.marcas_sobrando === 0
    && (modo !== 'remoto' || ex?.remoto === true) && (!temIntervaloD1 || intervaloD1);
  item('G-D1-01', 'C13g com o relógio real do banco: SUCESSO e o mesmo instante nas datas gravadas',
    `${g13.resposta} ${g13.instante}; datas iguais: ${g13.datas_gravadas_iguais_ao_instante}; marcas: ${g13.marcas_sobrando}; intervalo D1: ${temIntervaloD1 ? intervaloD1 : 'evidência anterior'}; janela do executor: ${g13.instante_entre_as_horas_do_worker}`,
    provaRelogio, '04c-relogio.jsonl, C13g');
  const volta = passo(bd, 'volta-a-foto');
  item('Banco único', 'o banco volta ao estado das migrations ao fim da etapa (para os controles)', `igual à foto: ${volta?.igual_a_foto}`, volta?.igual_a_foto, '04-binding.jsonl, volta-a-foto');
  const custo = (n) => passo(bd, n)?.custo?.total_da_ponte;
  item('Custo da etapa', 'linhas lidas e escritas pelo binding (cota diária do Free: 5 milhões lidas, 100 mil escritas)', `cenários ${JSON.stringify(custo('cenarios'))}; DN ${JSON.stringify(custo('recusa-no-lote'))}`, true, '04-binding.jsonl', { informativo: true });
});

// ---- G-D1-02, H-P1-05, H-P1-06 e ordem ----
const ct = etapa('05-controles.jsonl', 'controles'); alvo(ct, 'controles', '05-controles.jsonl');
if (ct) bloco('Controles', '05-controles.jsonl', () => {
  const t = passo(ct, '3b-0042-controles').tentativas; const p3 = passo(ct, '3c-0042-secao-6'); const p4 = passo(ct, '4-0043-falha-na-ultima-instrucao'); const p5 = passo(ct, '5-registro-das-migrations');
  item('G-D1-02', 'migration que falha na última instrução deixa o banco como estava', `status ${p4.aplicar.status}: ${p4.aplicar.erro_sql}; igual: ${p4.mudou.igual}; pendente: ${p4.pendentes_depois.join()}`, p4.aplicar.status !== 0 && /CHECK constraint failed/.test(p4.aplicar.erro_sql || '') && p4.mudou.igual && p4.pendentes_depois.includes('0043_ensaio_falha_tardia.sql') && p4.sem_tabela_nova && p4.sem_coluna_nova, '05-controles.jsonl, passo 4');
  item('G-D1-02 / H-P1-05', 'reconstrução de gh_grupos como migration, com defer_foreign_keys: referências preservadas', `status ${p3.aplicar.status}; fk ${p3.foreign_key_check}; filhos iguais: ${p3.filhos.gh_linhas[0]}/${p3.filhos.gh_escopos_edicao[0]}; sem departamento_id: ${p3.sem_departamento_id}`, p3.aplicar.status === 0 && p3.foreign_key_check === 0 && p3.filhos.gh_linhas[0] && p3.filhos.gh_escopos_edicao[0] && p3.sem_departamento_id, '05-controles.jsonl, 3c');
  const ESP = { '0042-com-begin': /BEGIN TRANSACTION or SAVEPOINT|transaction/i, '0042-sem-defer': /FOREIGN KEY/, '0042-receita-comum': /FOREIGN KEY/ };
  for (const x of t) item('G-D1-02 / H-P1-05', `controle ${x.variante}: recusado e banco igual`, `status ${x.aplicar.status}: ${String(x.aplicar.erro_sql).replace(/reference = \S+/, 'reference = …').slice(0, 140)} (${x.aplicar.origem}); igual: ${x.banco_igual_ao_anterior}`, x.aplicar.status !== 0 && ESP[x.variante].test(x.aplicar.erro_sql || '') && x.banco_igual_ao_anterior, '05-controles.jsonl, 3b');
  item('Ordem de aplicação / H-P1-06', 'migration de número menor, posta depois, aplicada e registrada', `${p5.ordem.d1_migrations_fim.join('; ')}; ${p5.ordem.conferencia.fora_da_ordem_numerica.join('; ')}`, p5.ordem.aplicar_0045.status === 0 && p5.ordem.conferencia.ok_considerada_a_forma && p5.ordem.conferencia.fora_da_ordem_numerica.length === 1, '05-controles.jsonl, passo 5');
  item('H-P1-06', 'reaplicar não faz nada', `nada a aplicar: ${p5.reaplicacao.aplicar.nada_a_aplicar}; igual: ${p5.reaplicacao.banco_igual}`, p5.reaplicacao.aplicar.nada_a_aplicar && p5.reaplicacao.banco_igual, '05-controles.jsonl, passo 5');
  const man = p5.execucao_manual_de_migration_aplicada;
  item('H-P1-06', 'executar à mão uma migration já aplicada: o registro recusa', `${man.resultado.erro_sql}; igual: ${man.banco_igual}`, man.resultado.status !== 0 && /UNIQUE constraint failed: sis_migracoes_registro\.nome/.test(man.resultado.erro_sql || '') && man.banco_igual, '05-controles.jsonl, passo 5');
  const alt = p5.arquivo_alterado_depois_de_aplicado;
  item('H-P1-06', 'arquivo alterado depois de aplicado: o Wrangler não percebe; o checksum detecta', `nada a aplicar: ${alt.wrangler_list.nada_a_aplicar}; divergente: ${alt.conferencia.checksum_divergente.join()}; restaurado: ${p5.arquivo_restaurado.conferencia.ok_considerada_a_forma}`, alt.wrangler_list.nada_a_aplicar && !alt.coluna_texto_no_banco && alt.conferencia.checksum_divergente.join() === '0045_ensaio_ordem_a.sql' && p5.arquivo_restaurado.conferencia.ok_considerada_a_forma, '05-controles.jsonl, passo 5');
});

// ---- Medições (ok = registrada; aceite à parte) ----
const md = etapa('06-medicoes.jsonl', 'medicoes'); alvo(md, 'medicoes', '06-medicoes.jsonl');
if (md) bloco('Medições', '06-medicoes.jsonl e 06b', () => {
  const lm = passo(md, 'latencia-batch-minimo'); const lt = passo(md, 'latencia-batch-tipico');
  item('Medições / H-P1-07', 'latência de um batch mínimo e de um batch típico (decorrido neste processo; tempo de SQL do D1)', `mínimo: mediana ${lm.decorrido_ms.mediana} ms, p90 ${lm.decorrido_ms.p90}; típico (${lt.instrucoes} instruções): mediana ${lt.decorrido_ms.mediana} ms, p90 ${lt.decorrido_ms.p90}; SQL somado: mediana ${lt.sql_ms_somado.mediana} ms; respostas ${JSON.stringify(lt.respostas)}`, lm.decorrido_ms.n > 0 && lt.decorrido_ms.n > 0, '06-medicoes.jsonl', { aceite: null });
  const cf = md.filter((x) => x.passo === 'consulta-frequente');
  item('Medições / H-P1-07', 'meta.rows_read das 13 consultas frequentes', cf.map((x) => `${x.nome}: ${x.rows_read}`).join('; '), cf.length === 13 && cf.every((x) => typeof x.rows_read === 'number'), '06-medicoes.jsonl', { aceite: null });
  const gd = md.filter((x) => x.passo === 'guarda');
  item('Medições / H-P1-07', 'meta.rows_read das guardas de escrita (instrução 2 da unidade de trabalho)', gd.map((x) => `${x.nome.slice(0, 40)}: guarda ${x.guarda?.rows_read ?? x.erro}; total ${x.total?.rows_read ?? '—'} lidas, ${x.total?.rows_written ?? '—'} escritas`).join('; '), gd.length === 2 && gd.every((x) => typeof x.guarda?.rows_read === 'number'), '06-medicoes.jsonl', { aceite: null });
  const cal = passo(md, 'calibracao-do-volume');
  item('Medições / H-P1-07', 'tamanho do banco informado pelo D1 (calibração da projeção)', `D1: ${cal.tamanho_informado_pelo_d1 ?? '—'}; arquivo local: ${cal.tamanho_do_arquivo_local ?? '—'}; exportação ${cal.exportacao.bytes} bytes`, (modo === 'remoto' ? cal.tamanho_informado_pelo_d1 : cal.tamanho_do_arquivo_local) > 0, '06-medicoes.jsonl', { aceite: null });
  item('Medições', 'tempo da exportação do banco inteiro (wrangler d1 export, decorrido no cliente)', `${cal.exportacao.ms} ms para ${cal.exportacao.bytes} bytes e ${cal.linhas} linhas`, cal.exportacao.ms > 0, '06-medicoes.jsonl, calibracao-do-volume', { aceite: null });
  const vol = lerObrig('06b-volume.jsonl', 'Medições / H-P1-07'); const v10 = passo(vol, 'volume-10-anos'); const pico = passo(vol, 'pico-de-linhas-lidas');
  if (v10) item('Medições / H-P1-07', 'projeção de 10 anos com o DDL real (volumes de HIPÓTESE, a validar)', `esperado ${v10.esperado_mb} MB (páginas cheias: ${v10.esperado_com_paginas_cheias_mb} MB); 10x ${v10.dez_vezes_mb} MB; metade do Free ${v10.metade_do_free} MB`, true, '06b-volume.jsonl', { aceite: v10.esperado_abaixo_de_metade_do_free, hipotese: true });
  else item('Medições / H-P1-07', 'projeção de 10 anos registrada', 'ausente', false, '06b-volume.jsonl');
  if (pico) item('Medições / H-P1-07', 'pico estimado de linhas lidas por dia (frequências de HIPÓTESE)', `${pico.linhas_lidas_por_dia} por dia; metade do limite ${pico.metade_do_limite_free}`, true, '06b-volume.jsonl', { aceite: pico.abaixo_de_metade, hipotese: true });
  const b60 = passo(md, 'batch-de-60-instrucoes');
  item('H-P1-08 (fora do Worker)', 'um batch de 60 instruções numa chamada do binding', b60.ok ? `ok, ${b60.resultados} resultados` : `erro: ${b60.erro}`, b60.ok, '06-medicoes.jsonl', { aceite: null });
});

// ---- Recuperação ----
const rc = etapa('07-recuperacao.jsonl', 'recuperacao'); alvo(rc, 'recuperacao', '07-recuperacao.jsonl');
if (rc) bloco('Recuperação', '07-recuperacao.jsonl', () => {
  const s = exigir(rc, 'selo-de-ensaio', 'H-P1-09', '07-recuperacao.jsonl');
  if (s) item('H-P1-09', 'selo de ensaio (aud-selo/0) gravado antes do ponto escolhido', `${s.eventos} eventos; selados agora ${s.selados_agora}`, s.eventos > 0, '07-recuperacao.jsonl, selo');
  const cf = exigir(rc, 'copia-fora-da-cloudflare', 'H-P1-09 / DP-25', '07-recuperacao.jsonl');
  const desc = (x) => (x ? (x.ok ? `igual ao ponto, integrity ${x.retrato.integrity_check}, fk ${x.retrato.foreign_key_check}, carga ${x.carga.ms} ms` : `falhou: ${x.carga?.erro_sql ?? x.leitura ?? 'retrato diferente'}`) : 'não tentada');
  item('H-P1-09 / DP-25', 'a exportação, como sai, carregada num D1 local vazio (registro)', desc(cf?.como_sai), true, '07-recuperacao.jsonl, copia-fora-da-cloudflare.como_sai', { informativo: true });
  item('H-P1-09 / DP-25', 'cópia exportada restaurada num D1 local vazio, fora da Cloudflare, igual ao ponto escolhido (como sai ou reordenada)', cf ? `${cf.procedimento}: ${desc(cf.reordenada ?? cf.como_sai)}` : 'ausente', cf?.ok, '07-recuperacao.jsonl, copia-fora-da-cloudflare');
  const tt = exigir(rc, 'time-travel', 'H-P1-09', '07-recuperacao.jsonl');
  if (tt?.modo === 'remoto') {
    const mc = tt.mudanca_de_controle; const reg = passo(rc, 'mudanca-de-controle');
    item('H-P1-09', 'mudança de controle feita depois do ponto e confirmada por consulta antes de restaurar', mc ? `status ${mc.status}; presente antes de restaurar: ${mc.presente_antes_de_restaurar} (${mc.linhas_antes} linha); registro: ${reg ? 'sim' : 'ausente'}` : 'ausente', mc?.status === 0 && mc?.presente_antes_de_restaurar === true && mc?.linhas_antes === 1 && reg?.presente_antes_de_restaurar === true, '07-recuperacao.jsonl, mudanca-de-controle');
    item('H-P1-09', 'restauração pelo Time Travel ao bookmark do ponto escolhido, com o bookmark de desfazer registrado', `restore ${tt.restaurar?.status} em ${tt.restaurar?.ms} ms; para o ponto: ${tt.restaurar?.restaurado_para_o_ponto}; desfazer: ${tt.bookmark_de_desfazer ? 'registrado' : 'ausente'}`, tt.restaurar?.status === 0 && tt.restaurar?.restaurado_para_o_ponto === true && !!tt.bookmark_de_desfazer, '07-recuperacao.jsonl, time-travel');
    item('H-P1-09', 'banco restaurado igual ao ponto e sem a mudança de controle, que existia antes da restauração', `igual: ${tt.igual_ao_ponto?.igual}; presente antes: ${mc?.presente_antes_de_restaurar}; ausente depois: ${tt.sem_a_mudanca}`, tt.igual_ao_ponto?.igual === true && mc?.presente_antes_de_restaurar === true && tt.sem_a_mudanca === true, '07-recuperacao.jsonl');
    item('H-P1-09', 'integrity_check, foreign_key_check (cópia exportada) e selo conferidos depois da restauração', `integrity ${tt.copia_exportada?.integrity_check}; fk ${tt.copia_exportada?.foreign_key_check}; selo ok: ${tt.selo?.ok}`, tt.copia_exportada?.integrity_check === 'ok' && tt.copia_exportada?.foreign_key_check === 0 && tt.selo?.ok === true, '07-recuperacao.jsonl');
  } else if (tt) {
    const am = rc.filter((x) => x.passo === 'leitura-das-amostras'); const fim = am.find((x) => x.resumo_amostras);
    item('H-P1-09 (só local)', 'Time Travel: leitura das saídas de exemplo e do formato --json (o Time Travel não existe no D1 local)', `${fim?.resumo_amostras?.casos} casos; ok: ${fim?.resumo_amostras?.ok}`, fim?.resumo_amostras?.ok, '07-recuperacao.jsonl, leitura-das-amostras');
    const cs = exigir(rc, 'conferencia-do-selo', 'H-P1-09', '07-recuperacao.jsonl'); const cp = exigir(rc, 'copia-exportada', 'H-P1-09', '07-recuperacao.jsonl');
    item('H-P1-09 (só local)', 'cópia exportada: integrity_check, foreign_key_check e selo conferido', `integrity ${cp.retrato.integrity_check}; fk ${cp.retrato.foreign_key_check}; selo ok: ${cs.ok}`, cp.retrato.integrity_check === 'ok' && cp.retrato.foreign_key_check === 0 && cs.ok, '07-recuperacao.jsonl');
  }
});
// ---- Limpeza e Worker (opcionais na mesma execução) ----
const lp = etapa('08-limpeza.jsonl', 'limpeza', true); alvo(lp, 'limpeza', '08-limpeza.jsonl');
if (lp) { const x = exigir(lp, 'limpeza', 'Encerramento', '08-limpeza.jsonl'); if (x) item('Encerramento', x.modo === 'remoto' ? 'D1 descartável excluído (código 0) e ausente de uma nova listagem válida' : 'estado do D1 local apagado', x.modo === 'remoto' ? `exclusão ${x.excluir?.status}; lista válida: ${x.lista_valida}; ainda listado: ${x.ainda_listado}` : `apagado: ${x.apagado}`, x.modo === 'remoto' ? x.excluir?.status === 0 && x.lista_valida === true && x.ainda_listado === false : x.apagado === true, '08-limpeza.jsonl'); }
const wk = etapa('09-worker.jsonl', 'worker', true); alvo(wk, 'worker', '09-worker.jsonl');
if (wk) bloco('Worker', '09-worker.jsonl', () => {
  const ops = wk.filter((x) => x.passo === 'worker-operacao');
  const pesadas = ops.filter((x) => x.pedido.op !== 'limite');
  // ok = cada operação teve resposta registrada; o aceite (todas concluídas, dentro do limite de CPU do plano) fica à parte.
  item('RI-17 / H-P1-07', 'operações pesadas no Worker de ensaio (sondas, importação 3.000 + 30 em lotes de 500 e de 3.000, selo de 2 mil e 20 mil eventos)', pesadas.map((x) => `${x.pedido.op}${x.pedido.por_batch ? `/${x.pedido.por_batch}` : ''}${x.pedido.eventos ? `/${x.pedido.eventos}` : ''}: ${x.ok ? 'concluída' : `falha (${x.http ?? ''} ${String(x.resposta?.erro ?? x.resposta?.corpo ?? '').slice(0, 60)})`} (${x.resposta?.decorrido_no_worker_ms ?? '—'} ms pelo relógio do Worker, que só avança na E/S)`).join('; '), pesadas.length === 5, '09-worker.jsonl', { aceite: modo === 'remoto' ? pesadas.every((x) => x.ok) : null });
  const av = ops.find((x) => x.pedido.op === 'limite' && x.pedido.modo === 'avulsas'); const lb = ops.find((x) => x.pedido.op === 'limite' && x.pedido.modo === 'batch');
  item('H-P1-08', 'limite por invocação: 60 consultas avulsas numa invocação; as mesmas 60 num só batch, em outra', `avulsas: ${av?.resposta?.avulsas?.feitas ?? '—'} feitas${av?.resposta?.avulsas?.erro ? `, depois "${av.resposta.avulsas.erro.slice(0, 80)}"` : ''}; batch: ${lb ? (lb.resposta?.batch?.ok ? `ok, ${lb.resposta.batch.resultados} resultados` : `recusado: ${lb.resposta?.batch?.erro ?? lb.resposta?.corpo}`) : '—'}`, !!av && !!lb, '09-worker.jsonl', { aceite: modo === 'remoto' ? !!lb?.resposta?.batch?.ok : null });
  const cpu = passo(wk, 'worker-cpu');
  if (modo === 'remoto') item('RI-17', 'CPU por invocação pelo registro da Cloudflare (tail)', cpu ? `${cpu.eventos} eventos; campos: ${cpu.campos.join(', ')}; cpuTime: ${cpu.por_invocacao.map((x) => x.cpuTime).join(', ')}` : 'ausente', !!cpu && cpu.eventos > 0, '09-worker.jsonl', { aceite: null });
  const ex = passo(wk, 'worker-exclusao');
  if (modo === 'remoto') item('Encerramento', 'Worker temporário apagado', `status ${ex?.status}`, ex?.apagado, '09-worker.jsonl');
});

process.exitCode = imprimir() ? 1 : 0;
