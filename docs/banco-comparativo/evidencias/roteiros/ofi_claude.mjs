// Confronto do mandato 03, caso CC-E1 (extensão por módulo): o módulo
// sintético de ofícios aplicado à proposta Claude (PR #13, fb9d607).
// Usa as funções da própria ferramenta (ddl_lib.mjs da cópia intacta) e
// o arquivo 50_ofi.sql escrito para o ensaio. Dados fictícios, SQLite
// em memória. Uso:
//   node --no-warnings ofi_claude.mjs <ddl_lib.mjs intacto> <50_ofi.sql>
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const C = await import(pathToFileURL(process.argv[2]).href);
const OFI_SQL = readFileSync(process.argv[3], 'utf8');
const PROPOSTA = 'Claude'; const SHA = 'fb9d6077b6e125e7a6c6544e8e51586762b07a1e';
const saida = [];
function registrar(caso, exercido, esperado, observado, passou) {
  const r = { proposta: PROPOSTA, sha: SHA, caso, exercido, esperado, observado, veredito: passou ? 'CONFORME' : 'NAO_CONFORME' };
  saida.push(r); console.log(JSON.stringify(r));
}
const { INSTANTE, MARCA, ATOR, PERFIL_USADO, uuid, AGORA, INICIO } = C;
const q = (db, sql) => db.prepare(sql).all();
const n = (db, sql) => db.prepare(sql).get().n;

// 1. Estrutura: o que o módulo muda no que já existe (como o C8a/C8b).
const db = C.novoBanco(C.arquivosSql(C.PROPOSTA)); C.dadosFicticios(db);
const antes = C.esquema(db); const linhasAntes = C.contagens(db);
let erro = null; try { db.exec(OFI_SQL); } catch (e) { erro = e.message; }
const depois = C.esquema(db); const linhasDepois = C.contagens(db);
const alterados = [...antes.keys()].filter((k) => depois.get(k) !== antes.get(k));
const novos = [...depois.keys()].filter((k) => !antes.has(k));
const foraDoPrefixo = novos.filter((k) => !k.split(':')[1].startsWith('ofi_'));
const referencia = [...linhasDepois.keys()].filter((t) => !t.startsWith('ofi_') && linhasDepois.get(t) !== linhasAntes.get(t)).map((t) => `${t} +${linhasDepois.get(t) - linhasAntes.get(t)}`);
registrar('CC-E1a', 'aplicar 50_ofi.sql sobre a proposta carregada com os dados fictícios da ferramenta e comparar sqlite_master e a contagem de linhas de cada tabela',
  'nenhum objeto existente alterado; objetos novos só ofi_; fora do módulo, só linhas de referência',
  { erro, alterados, novos: { tabelas: novos.filter((k) => k.startsWith('table:')).length, indices: novos.filter((k) => k.startsWith('index:')).length, gatilhos: novos.filter((k) => k.startsWith('trigger:')).length, nomes: novos }, foraDoPrefixo, linhasForaDoModulo: referencia },
  erro === null && alterados.length === 0 && foraDoPrefixo.length === 0 && novos.length > 0);

// 2. Ligar o catálogo do módulo (a migration de dados de referência do
// passo 7 do GUIA_NOVO_MODULO) e cadastrar os dados de cada ambiente.
const CG = uuid(7001); const PSA = uuid(7002); const PSC = uuid(7003);
const P_DEST_A = uuid(7011); const P_DEST_B = uuid(7012);
const ATRIB_OFI = uuid(7021); const ATRIB_LEITOR = uuid(7022); const S_GESTOR = uuid(7031);
const CLIENTE = 'ADAPTADOR_FICTICIO';
db.exec(`UPDATE ace_operacoes SET ativa = 1 WHERE modulo_codigo = 'ofi';
  UPDATE int_tipos_tarefa SET ativo = 1 WHERE codigo = 'GMAIL.RASCUNHO.CRIAR';
  UPDATE sis_modulos SET estado = 'EM_HOMOLOGACAO' WHERE codigo = 'ofi';
  INSERT INTO ins_tipos_unidade (codigo, nome) VALUES ('COLEGIADO', 'Colegiado'), ('DEPARTAMENTO', 'Departamento');
  INSERT INTO ins_unidades (id, sigla, nome, ambito, tipo_codigo, criada_em, atualizada_em) VALUES
    ('${CG}', 'CG', 'Colegiado Ficticio', 'IPUSP', 'COLEGIADO', '${AGORA}', '${AGORA}'),
    ('${PSA}', 'PSA', 'Departamento Ficticio A', 'IPUSP', 'DEPARTAMENTO', '${AGORA}', '${AGORA}'),
    ('${PSC}', 'PSC', 'Departamento Ficticio C', 'IPUSP', 'DEPARTAMENTO', '${AGORA}', '${AGORA}');
  INSERT INTO pes_pessoas (id, nome, nome_normalizado, origem, criada_em, atualizada_em) VALUES
    ('${P_DEST_A}', 'Chefia Ficticia A', 'chefia ficticia a', 'EQUIPE', '${AGORA}', '${AGORA}'),
    ('${P_DEST_B}', 'Chefia Ficticia C', 'chefia ficticia c', 'EQUIPE', '${AGORA}', '${AGORA}');
  INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES
    ('${ATRIB_OFI}', '${C.P_EQUIPE}', 'ofi', 'ADMINISTRADOR', '${INICIO}', '${INICIO}', '${C.P_GESTOR}'),
    ('${ATRIB_LEITOR}', '${C.P_GESTOR}', 'ofi', 'LEITOR', '${INICIO}', '${INICIO}', '${C.P_GESTOR}');
  INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES
    ('${S_GESTOR}', '${C.I_GESTOR}', '${'c'.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}');
  INSERT INTO ofi_escopos_emissao (atribuicao_id, orgao_unidade_id, definido_em, definido_por_pessoa_id) VALUES ('${ATRIB_OFI}', '${CG}', '${AGORA}', '${C.P_GESTOR}');
  INSERT INTO int_clientes (codigo, descricao, ativo) VALUES ('${CLIENTE}', 'Adaptador ficticio do ensaio', 1);
  INSERT INTO int_cliente_tipos (cliente_codigo, tipo_codigo) VALUES ('${CLIENTE}', 'GMAIL.RASCUNHO.CRIAR');`);

// 3. OFI.LOTE.EMITIR: um número por destino, ofícios sem documento,
// uma tarefa e uma expedição por destino, um trâmite por ofício.
const LETRAS = 'abcdefgh';
// Escopo por recurso (como o ESCOPO_GRADE da ferramenta): a atribuição só emite pelos órgãos de ofi_escopos_emissao.
const ESCOPO_OFI = 'EXISTS (SELECT 1 FROM ofi_escopos_emissao WHERE atribuicao_id = $atribuicao AND orgao_unidade_id = $orgao)';
function emitirLote(exec, lote, destinos, { atribuicao = ATRIB_OFI, conta = C.I_EQUIPE, sessao = C.S_EQUIPE, emailInvalidoNo = null, orgao = CG } = {}) {
  const p = { exec, conta, sessao, atribuicao, lote, orgao, ano: 2027, assunto: 'Grade horaria ficticia' };
  const escritas = [
    `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id, detalhe_json)
      SELECT $exec, ${INSTANTE}, 'OFI.LOTE.EMITIR', 'SUCESSO', $conta, ${ATOR}, ${PERFIL_USADO}, $sessao, 'API', 'ofi_lotes', $lote, json_object('destinos', ${destinos.length}) WHERE ${MARCA}`,
    `INSERT INTO ofi_contadores (orgao_unidade_id, ano, ultimo_sequencial) SELECT $orgao, $ano, 0 WHERE ${MARCA} ON CONFLICT (orgao_unidade_id, ano) DO NOTHING`,
    `UPDATE ofi_contadores SET ultimo_sequencial = ultimo_sequencial + ${destinos.length} WHERE orgao_unidade_id = $orgao AND ano = $ano AND ${MARCA}`,
    `INSERT INTO ofi_lotes (id, orgao_unidade_id, assunto, emitido_em, emitido_por_pessoa_id, execucao_id) SELECT $lote, $orgao, $assunto, ${INSTANTE}, ${ATOR}, $exec WHERE ${MARCA}`,
  ];
  destinos.forEach((d, i) => {
    const s = LETRAS[i];
    Object.assign(p, { [`oficio_${s}`]: d.oficio, [`tarefa_${s}`]: d.tarefa, [`destino_${s}`]: d.unidade, [`pessoa_${s}`]: d.pessoa, [`email_${s}`]: i === emailInvalidoNo ? 'Fora@Do.Padrao' : d.email });
    const seq = `(c.ultimo_sequencial - ${destinos.length} + ${i + 1})`; // literal inteiro: o node:sqlite liga número JS como REAL, e o número formal sairia "1.0"
    escritas.push(
      `INSERT INTO ofi_oficios (id, lote_id, orgao_unidade_id, ano, sequencial, numero_formal, assunto, destino_unidade_id, destinatario_pessoa_id, destinatario_email, documento_id, situacao, situacao_alterada_em)
      SELECT $oficio_${s}, $lote, c.orgao_unidade_id, c.ano, ${seq}, 'Of.' || u.sigla || '/' || substr('000' || ${seq}, -3) || '/IP/' || strftime('%d%m%Y', ${INSTANTE}), $assunto, $destino_${s}, $pessoa_${s}, $email_${s}, NULL, 'RASCUNHO', ${INSTANTE}
      FROM ofi_contadores AS c JOIN ins_unidades AS u ON u.id = c.orgao_unidade_id WHERE c.orgao_unidade_id = $orgao AND c.ano = $ano AND ${MARCA}`,
      `INSERT INTO int_tarefas (id, tipo_codigo, modulo_codigo, entidade_tabela, entidade_id, chave_deduplicacao, estado, payload_json, disponivel_em, criada_em)
      SELECT $tarefa_${s}, 'GMAIL.RASCUNHO.CRIAR', 'ofi', 'ofi_expedicoes', $oficio_${s}, 'ofi-rascunho-' || $oficio_${s}, 'PENDENTE', json_object('oficio', $oficio_${s}), ${INSTANTE}, ${INSTANTE} WHERE ${MARCA}`,
      `INSERT INTO ofi_expedicoes (oficio_id, tarefa_id, situacao, atualizada_em) SELECT $oficio_${s}, $tarefa_${s}, 'PEDIDA', ${INSTANTE} WHERE ${MARCA}`,
      `INSERT INTO ofi_tramites (oficio_id, ocorrido_em, evento, situacao_nova, ator_pessoa_id, execucao_id) SELECT $oficio_${s}, ${INSTANTE}, 'EMITIDO', 'RASCUNHO', ${ATOR}, $exec WHERE ${MARCA}`,
    );
  });
  return C.unidadeDeTrabalho({ operacao: 'OFI.LOTE.EMITIR', autorizacao: C.autorizacaoPerfil('OFI.LOTE.EMITIR', ESCOPO_OFI), entidade: ['ofi_lotes', lote],
    precondicao: 'EXISTS (SELECT 1 FROM ins_unidades WHERE id = $orgao AND encerrada_em IS NULL)', p, escritas });
}
// INT.TAREFA.RESERVAR e INT.TAREFA.CONCLUIR (SISTEMA), pelo que diz a
// INTEGRACOES_GOOGLE.md, seção 3; a reação de ofi entra no batch da
// conclusão, guardada pela mesma marca (INTEGRIDADE_E_CONCORRENCIA.md, 3.1).
const CLIENTE_ATIVO = ['cliente_ativo', 'CLIENTE_INATIVO', () => 'EXISTS (SELECT 1 FROM int_clientes WHERE codigo = $cliente AND ativo = 1)'];
function reservar(exec, tarefas) {
  const p = { exec, cliente: CLIENTE };
  const escritas = [`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, detalhe_json) SELECT $exec, ${INSTANTE}, 'INT.TAREFA.RESERVAR', 'SUCESSO', 'ADAPTADOR', json_object('cliente', $cliente) WHERE ${MARCA}`];
  tarefas.forEach((t, i) => {
    const k = `tarefa_${LETRAS[i]}`; p[k] = t;
    escritas.push(
      `UPDATE int_tarefas SET estado = 'EM_EXECUCAO', reservada_por = $cliente, tentativas = tentativas + 1, versao = versao + 1,
        reservada_ate = (SELECT strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+' || reserva_segundos || ' seconds') FROM int_tipos_tarefa WHERE codigo = int_tarefas.tipo_codigo)
      WHERE id = $${k} AND estado IN ('PENDENTE', 'FALHA_REPROCESSAVEL') AND disponivel_em <= ${INSTANTE}
        AND EXISTS (SELECT 1 FROM int_cliente_tipos WHERE cliente_codigo = $cliente AND tipo_codigo = int_tarefas.tipo_codigo) AND ${MARCA}`,
      `INSERT INTO int_tentativas (tarefa_id, numero, cliente_codigo, iniciada_em) SELECT id, tentativas, $cliente, ${INSTANTE} FROM int_tarefas AS t
      WHERE id = $${k} AND estado = 'EM_EXECUCAO' AND reservada_por = $cliente AND NOT EXISTS (SELECT 1 FROM int_tentativas WHERE tarefa_id = t.id AND numero = t.tentativas) AND ${MARCA}`);
  });
  return C.unidadeDeTrabalho({ operacao: 'INT.TAREFA.RESERVAR', autorizacao: [CLIENTE_ATIVO], entidade: ['int_tarefas', tarefas[0]], precondicao: '1', p, escritas });
}
function concluir(exec, tarefa, versao, desfecho, { rascunho = null, erroCodigo = null } = {}) {
  const p = { exec, cliente: CLIENTE, tarefa, versao, desfecho, resultado: rascunho ? JSON.stringify({ rascunho }) : null, erro: erroCodigo };
  return C.unidadeDeTrabalho({ operacao: 'INT.TAREFA.CONCLUIR', entidade: ['int_tarefas', tarefa],
    autorizacao: [CLIENTE_ATIVO, ['tipo_permitido', 'TIPO_NAO_PERMITIDO', () => 'EXISTS (SELECT 1 FROM int_tarefas AS t JOIN int_cliente_tipos AS ct ON ct.tipo_codigo = t.tipo_codigo WHERE t.id = $tarefa AND ct.cliente_codigo = $cliente)']],
    precondicao: `EXISTS (SELECT 1 FROM int_tarefas WHERE id = $tarefa AND estado = 'EM_EXECUCAO' AND versao = $versao AND reservada_por = $cliente AND ${INSTANTE} < reservada_ate)`,
    p, escritas: [
      `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, entidade_tabela, entidade_id, detalhe_json)
      SELECT $exec, ${INSTANTE}, 'INT.TAREFA.CONCLUIR', 'SUCESSO', 'ADAPTADOR', 'int_tarefas', $tarefa, json_object('desfecho', $desfecho, 'erro', $erro) WHERE ${MARCA}`,
      `UPDATE int_tarefas SET estado = $desfecho, resultado_json = $resultado, erro_codigo = $erro, concluida_em = ${INSTANTE}, reservada_por = NULL, reservada_ate = NULL, versao = versao + 1 WHERE id = $tarefa AND ${MARCA}`,
      `UPDATE int_tentativas SET terminada_em = ${INSTANTE}, resultado = CASE $desfecho WHEN 'CONCLUIDA' THEN 'SUCESSO' ELSE $desfecho END, erro_codigo = $erro WHERE tarefa_id = $tarefa AND terminada_em IS NULL AND ${MARCA}`,
      // Reação de ofi (fato int.TAREFA_CONCLUIDA, no mesmo batch).
      `UPDATE ofi_expedicoes SET situacao = CASE $desfecho WHEN 'CONCLUIDA' THEN 'RASCUNHO_CRIADO' ELSE 'FALHOU' END, gmail_rascunho_id = json_extract($resultado, '$.rascunho'), erro_codigo = $erro, atualizada_em = ${INSTANTE}
      WHERE tarefa_id = $tarefa AND situacao = 'PEDIDA' AND ${MARCA}`,
      `INSERT INTO ofi_tramites (oficio_id, ocorrido_em, evento, situacao_nova, ator_pessoa_id, execucao_id)
      SELECT x.oficio_id, ${INSTANTE}, CASE x.situacao WHEN 'RASCUNHO_CRIADO' THEN 'RASCUNHO_CRIADO' ELSE 'EXPEDICAO_FALHOU' END, o.situacao, NULL, $exec
      FROM ofi_expedicoes AS x JOIN ofi_oficios AS o ON o.id = x.oficio_id WHERE x.tarefa_id = $tarefa AND ${MARCA}`,
      `INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_anterior, valor_novo)
      SELECT e.seq, 'ofi_expedicoes', x.oficio_id, 'situacao', 'ALTERACAO', 'PEDIDA', x.situacao FROM aud_eventos AS e JOIN ofi_expedicoes AS x ON x.tarefa_id = $tarefa WHERE e.execucao_id = $exec AND ${MARCA}`,
    ] });
}
const foto = () => ({
  contador: db.prepare(`SELECT ultimo_sequencial AS n FROM ofi_contadores WHERE orgao_unidade_id = '${CG}' AND ano = 2027`).get()?.n ?? null,
  lotes: n(db, 'SELECT count(*) AS n FROM ofi_lotes'), oficios: n(db, 'SELECT count(*) AS n FROM ofi_oficios'),
  semDocumento: n(db, 'SELECT count(*) AS n FROM ofi_oficios WHERE documento_id IS NULL'),
  tarefas: n(db, "SELECT count(*) AS n FROM int_tarefas WHERE modulo_codigo = 'ofi'"), expedicoes: n(db, 'SELECT count(*) AS n FROM ofi_expedicoes'),
  tramites: n(db, 'SELECT count(*) AS n FROM ofi_tramites'), eventosOfi: n(db, "SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo = 'OFI.LOTE.EMITIR'"),
  transitorio: n(db, 'SELECT count(*) AS n FROM sis_execucoes_em_curso'),
});
const destinos = [
  { oficio: uuid(7101), tarefa: uuid(7111), unidade: PSA, pessoa: P_DEST_A, email: 'chefia-a@exemplo.invalid' },
  { oficio: uuid(7102), tarefa: uuid(7112), unidade: PSC, pessoa: P_DEST_B, email: 'chefia-c@exemplo.invalid' },
];
// CC-E1b: falha controlada no meio da emissão (o e-mail do 2º destino viola o CHECK depois de o 1º ofício entrar).
{
  const a = foto(); const x = C.executar(db, emitirLote(uuid(7200), uuid(7201), destinos, { emailInvalidoNo: 1 })); const d = foto();
  registrar('CC-E1b', 'emissão de lote com 2 destinos em que a 2ª linha de ofício viola um CHECK, depois de contador, lote, 1º ofício, tarefa, expedição e trâmite',
    'FALHA; nada fica: contador, lotes, ofícios, tarefas, expedições, trâmites, eventos e marca iguais', { resposta: x.decisao.resposta, motivo: x.decisao.motivo, antes: a, depois: d },
    x.decisao.resposta === 'FALHA' && JSON.stringify(a) === JSON.stringify(d));
}
// CC-E1c: controles negativos de permissão: o LEITOR do ofi; e o ADMINISTRADOR com escopo CG emitindo pelo órgão PSA.
{
  const contadores = () => n(db, 'SELECT count(*) AS n FROM ofi_contadores');
  const a = foto(); const ca = contadores();
  const x = C.executar(db, emitirLote(uuid(7202), uuid(7203), destinos, { atribuicao: ATRIB_LEITOR, conta: C.I_GESTOR, sessao: S_GESTOR }));
  const y = C.executar(db, emitirLote(uuid(7206), uuid(7207), destinos, { orgao: PSA }));
  const d = foto(); const cd = contadores();
  registrar('CC-E1c', 'emissão pelo perfil LEITOR do ofi; e pelo ADMINISTRADOR do ofi com escopo CG emitindo pelo órgão PSA',
    'NEGADO nos dois (PERFIL_SEM_OPERACAO e FORA_DO_ESCOPO); nenhum número consumido',
    { leitor: { resposta: x.decisao.resposta, motivo: x.decisao.motivo }, outroOrgao: { resposta: y.decisao.resposta, motivo: y.decisao.motivo, falsas: y.decisao.falsas }, contadores: { antes: ca, depois: cd }, antes: a, depois: d },
    x.decisao.resposta === 'NEGADO' && x.decisao.motivo === 'PERFIL_SEM_OPERACAO' && y.decisao.resposta === 'NEGADO' && y.decisao.motivo === 'FORA_DO_ESCOPO'
      && JSON.stringify(a) === JSON.stringify(d) && ca === cd);
}
// CC-E1d: emissão autorizada, sem documento, dois destinatários; e a repetição da mesma execução.
const EXEC_EMISSAO = uuid(7204); const LOTE = uuid(7205);
{
  const a = foto(); const x = C.executar(db, emitirLote(EXEC_EMISSAO, LOTE, destinos)); const d = foto();
  const numeros = q(db, 'SELECT numero_formal FROM ofi_oficios ORDER BY sequencial').map((r) => r.numero_formal);
  const r = C.executar(db, emitirLote(EXEC_EMISSAO, LOTE, destinos)); const d2 = foto();
  registrar('CC-E1d', 'emissão de lote com 2 destinos, sem documento, pela equipe (ADMINISTRADOR do ofi); depois, a mesma execução repetida',
    'SUCESSO: contador 2, 2 ofícios RASCUNHO sem documento com números 001 e 002, 2 tarefas, 2 expedições, 2 trâmites, 1 evento; repetição = REPETICAO sem mudar nada',
    { resposta: x.decisao.resposta, numeros, antes: a, depois: d, repeticao: r.decisao.resposta, depoisDaRepeticao: d2 },
    x.decisao.resposta === 'SUCESSO' && d.contador === 2 && d.oficios === 2 && d.semDocumento === 2 && d.tarefas === 2 && d.expedicoes === 2 && d.tramites === 2 && d.eventosOfi === 1 && d.transitorio === 0
      && numeros.join() === 'Of.CG/001/IP/01032027,Of.CG/002/IP/01032027' && r.decisao.resposta === 'REPETICAO' && JSON.stringify(d) === JSON.stringify(d2));
}
// CC-E1e: o adaptador reserva as duas tarefas, conclui a 1ª e devolve falha definitiva na 2ª.
{
  const rv = C.executar(db, reservar(uuid(7300), destinos.map((d) => d.tarefa)));
  const v = (t) => db.prepare(`SELECT versao FROM int_tarefas WHERE id = '${t}'`).get().versao;
  const ok = C.executar(db, concluir(uuid(7301), destinos[0].tarefa, v(destinos[0].tarefa), 'CONCLUIDA', { rascunho: 'rascunho-ficticio-1' }));
  const EXEC_FALHA = uuid(7302); const vb = v(destinos[1].tarefa);
  const falhou = C.executar(db, concluir(EXEC_FALHA, destinos[1].tarefa, vb, 'FALHA_DEFINITIVA', { erroCodigo: 'DESTINATARIO_RECUSADO' }));
  const rep = C.executar(db, concluir(EXEC_FALHA, destinos[1].tarefa, vb, 'FALHA_DEFINITIVA', { erroCodigo: 'DESTINATARIO_RECUSADO' }));
  const estado = q(db, `SELECT o.numero_formal, o.situacao, o.documento_id, x.situacao AS expedicao, x.erro_codigo, t.estado AS tarefa, t.tentativas,
      (SELECT group_concat(resultado) FROM int_tentativas WHERE tarefa_id = t.id) AS tentativas_resultado
    FROM ofi_oficios AS o JOIN ofi_expedicoes AS x ON x.oficio_id = o.id JOIN int_tarefas AS t ON t.id = x.tarefa_id ORDER BY o.sequencial`);
  const trilha = q(db, `SELECT o.numero_formal, tr.evento, tr.situacao_nova, e.operacao_codigo, e.canal, e.resultado, e.ator_pessoa_id IS NOT NULL AS com_pessoa, json_extract(e.detalhe_json, '$.desfecho') AS desfecho
    FROM ofi_tramites AS tr JOIN ofi_oficios AS o ON o.id = tr.oficio_id JOIN aud_eventos AS e ON e.execucao_id = tr.execucao_id ORDER BY o.sequencial, tr.id`);
  const alteracoes = q(db, "SELECT registro_id, valor_anterior, valor_novo FROM aud_alteracoes WHERE tabela = 'ofi_expedicoes' ORDER BY id");
  const fk = q(db, 'PRAGMA foreign_key_check'); const integ = db.prepare('PRAGMA integrity_check').get().integrity_check;
  const tramitesFinais = n(db, 'SELECT count(*) AS n FROM ofi_tramites');
  registrar('CC-E1e', 'INT.TAREFA.RESERVAR das 2 tarefas; INT.TAREFA.CONCLUIR da 1ª com sucesso e da 2ª com FALHA_DEFINITIVA (DESTINATARIO_RECUSADO); repetir a conclusão com falha',
    'reserva e conclusões SUCESSO; ofício 001 com rascunho criado e 002 com expedição FALHOU, os dois em RASCUNHO; trilha EMITIDO → RASCUNHO_CRIADO / EXPEDICAO_FALHOU ligada aos eventos; repetição = REPETICAO; FK e integridade ok',
    { reserva: rv.decisao.resposta, conclusao: ok.decisao.resposta, falha: falhou.decisao.resposta, repeticao: rep.decisao.resposta, estado, trilha, alteracoes, tramitesFinais, fk: fk.length, integridade: integ, transitorio: n(db, 'SELECT count(*) AS n FROM sis_execucoes_em_curso') },
    rv.decisao.resposta === 'SUCESSO' && ok.decisao.resposta === 'SUCESSO' && falhou.decisao.resposta === 'SUCESSO' && rep.decisao.resposta === 'REPETICAO'
      && estado[0].expedicao === 'RASCUNHO_CRIADO' && estado[1].expedicao === 'FALHOU' && estado[1].tarefa === 'FALHA_DEFINITIVA' && estado.every((e) => e.situacao === 'RASCUNHO' && e.documento_id === null)
      && trilha.length === 4 && tramitesFinais === 4 && alteracoes.length === 2 && fk.length === 0 && integ === 'ok');
}
console.error(`${saida.filter((r) => r.veredito === 'CONFORME').length}/${saida.length} conformes`);
