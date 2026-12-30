// Dados fictícios dos testes do banco (pacote P2). Nada daqui vai para as
// migrations: o módulo de teste (tst e tsx), os tipos de pedido, as
// pessoas, as contas, as sessões e o relógio controlado só existem no banco
// de teste. Nomes inventados, e-mails no domínio reservado .invalid.
import { novoBanco } from './d1_local.mjs';
import { criarServico } from '../../../worker/banco/servico.mjs';
import { identidadeDeTeste } from '../../../worker/banco/identidade.mjs';
import * as tst from './modulo_tst.mjs';
import { comPerfilDeChefia } from './perfil_chefia.mjs';

export const AGORA = '2027-03-01T12:00:00.000Z';
export const INICIO = '2027-02-01T00:00:00.000Z';
export const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const P = { ALUNO: uuid(1), EQUIPE: uuid(2), GESTOR: uuid(3), DUP: uuid(4), LEITOR: uuid(5), OUTRA: uuid(6) };
export const I = { ALUNO: uuid(11), EQUIPE: uuid(12), GESTOR: uuid(13), DUP: uuid(14), LEITOR: uuid(15), SEM: uuid(16) };
export const S = { ALUNO: uuid(51), EQUIPE: uuid(52), GESTOR: uuid(53), DUP: uuid(54), LEITOR: uuid(55), SEM: uuid(56) };
export const A = { TST: uuid(31), PES: uuid(32), ACE: uuid(33), INS: uuid(34), LEITOR: uuid(35), DUP_TST: uuid(36) };
export const CURSO = uuid(61); export const UNIDADE = uuid(62); export const JANELA = uuid(63);
export const CHAVE_FICTICIA = 'chave-ficticia-de-teste-0123456789abcdef-nao-usar';
export const ENV_TESTE = Object.freeze({ AMBIENTE: 'teste-local', IDENTIDADE_DE_TESTE: 'permitida', IMPRESSAO_CHAVE: CHAVE_FICTICIA, MODULOS_HABILITADOS: 'sis,ins,pes,ace,int,aud,doc,sol,tst,tsx' });

const pessoa = (id, nome, nusp) => `('${id}', '${nome}', '${nome.toLowerCase()}', ${nusp ? `'${nusp}'` : 'NULL'}, 'EQUIPE', '${INICIO}', '${INICIO}')`;
const conta = (id, sub, email, p) => `('${id}', 'GOOGLE', '${sub}', '${email}', ${p ? `'${p}'` : 'NULL'}, '${p ? 'MANUAL' : 'PENDENTE'}', '${INICIO}', '${INICIO}')`;
const sessao = (id, conta, n) => `('${id}', '${conta}', '${n.repeat(64)}', '2027-03-01T08:00:00.000Z', '2027-03-01T20:00:00.000Z', '${AGORA}')`;
const atrib = (id, p, mod, perfil) => `('${id}', '${p}', '${mod}', '${perfil}', '${INICIO}', '${INICIO}', '${P.GESTOR}')`;
const estado = (tipo, cod, classe, requer, inicial, rej, ordem, publico) => `('${tipo}', '${cod}', '${cod}', '${publico}', '${classe}', ${requer}, ${inicial}, ${rej}, ${ordem}, 'Estado fictício do tipo de teste.')`;

export const DADOS = [
  `INSERT INTO sis_modulos (codigo, nome, dominio, camada, descricao, estado, versao_contrato, documentacao, registrado_em) VALUES
    ('tst', 'Módulo fictício de teste', 'Teste', 'DOMINIO', 'Módulo fictício, só do banco de teste do pacote P2.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/ensaios/P2.md', '${INICIO}'),
    ('tsx', 'Módulo fictício contínuo', 'Teste', 'DOMINIO', 'Módulo fictício de serviço contínuo, só do banco de teste.', 'EM_DESENVOLVIMENTO', '0.1.0', 'docs/banco/ensaios/P2.md', '${INICIO}')`,
  `INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20271', 2027, 1, '${INICIO}')`,
  `INSERT INTO ins_tipos_unidade (codigo, nome) VALUES ('DEPARTAMENTO', 'Departamento')`,
  `INSERT INTO ins_unidades (id, sigla, nome, ambito, tipo_codigo, criada_em, atualizada_em) VALUES ('${UNIDADE}', 'DFT', 'Departamento Fictício', 'IPUSP', 'DEPARTAMENTO', '${INICIO}', '${INICIO}')`,
  `INSERT INTO ins_cursos (id, codigo_jupiter, nome, unidade_id, criado_em) VALUES ('${CURSO}', '99001', 'Curso Fictício', '${UNIDADE}', '${INICIO}')`,
  `INSERT INTO ins_servicos (codigo, nome, regime, modulo_codigo, criado_em) VALUES ('TST_SERVICO', 'Serviço fictício sazonal', 'SAZONAL', 'tst', '${INICIO}'), ('TSX_SERVICO', 'Serviço fictício contínuo', 'CONTINUO', 'tsx', '${INICIO}')`,
  `INSERT INTO ins_janelas (id, servico_codigo, periodo_letivo_id, abre_em, fecha_em, criada_em, atualizada_em) VALUES ('${JANELA}', 'TST_SERVICO', '20271', '2027-02-15T00:00:00.000Z', '2027-03-10T23:59:00.000Z', '${INICIO}', '${INICIO}')`,
  `INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) VALUES
    ${pessoa(P.ALUNO, 'Pessoa Ficticia Um', '1000001')}, ${pessoa(P.EQUIPE, 'Pessoa Ficticia Dois', '1000002')}, ${pessoa(P.GESTOR, 'Pessoa Ficticia Tres', null)},
    ${pessoa(P.DUP, 'Pessoa Ficticia Um Duplicada', null)}, ${pessoa(P.LEITOR, 'Pessoa Ficticia Cinco', null)}, ${pessoa(P.OUTRA, 'Pessoa Ficticia Seis', null)}`,
  `INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) VALUES
    ('um@exemplo.invalid', '${P.ALUNO}', 'INSTITUCIONAL', 1, 'EQUIPE', '${INICIO}'), ('dois@exemplo.invalid', '${P.EQUIPE}', 'INSTITUCIONAL', 1, 'EQUIPE', '${INICIO}'),
    ('dup@exemplo.invalid', '${P.DUP}', 'OUTRO', 1, 'EQUIPE', '${INICIO}'), ('seis@exemplo.invalid', '${P.OUTRA}', 'OUTRO', 1, 'EQUIPE', '${INICIO}')`,
  `INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES
    ${conta(I.ALUNO, 'sub-ficticio-1', 'um@exemplo.invalid', P.ALUNO)}, ${conta(I.EQUIPE, 'sub-ficticio-2', 'dois@exemplo.invalid', P.EQUIPE)},
    ${conta(I.GESTOR, 'sub-ficticio-3', 'tres@exemplo.invalid', P.GESTOR)}, ${conta(I.DUP, 'sub-ficticio-4', 'dup@exemplo.invalid', P.DUP)},
    ${conta(I.LEITOR, 'sub-ficticio-5', 'cinco@exemplo.invalid', P.LEITOR)}, ${conta(I.SEM, 'sub-ficticio-6', 'sem@exemplo.invalid', null)}`,
  `INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES
    ${sessao(S.ALUNO, I.ALUNO, 'a')}, ${sessao(S.EQUIPE, I.EQUIPE, 'b')}, ${sessao(S.GESTOR, I.GESTOR, 'c')}, ${sessao(S.DUP, I.DUP, 'd')}, ${sessao(S.LEITOR, I.LEITOR, 'e')}, ${sessao(S.SEM, I.SEM, 'f')}`,
  `INSERT INTO ace_perfis (modulo_codigo, codigo, nome, descricao) VALUES ('tst', 'ADMINISTRADOR', 'Administrador fictício', 'Perfil fictício do banco de teste.'), ('tst', 'LEITOR', 'Leitor fictício', 'Perfil fictício do banco de teste.')`,
  `INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, descricao, desde) VALUES
    ('TST.PEDIDO.ENVIAR', 'tst', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 'Envio de pedido fictício (teste).', '0.1.0'),
    ('TST.PEDIDO.CONCLUIR', 'tst', 'ALTERACAO', 'PERFIL', 'ALTA', 'Conclusão de pedido fictício (teste).', '0.1.0'),
    ('TST.PEDIDO.FALHAR', 'tst', 'ALTERACAO', 'PERFIL', 'ALTA', 'Escrita que falha depois de admitida (teste).', '0.1.0'),
    ('TST.PEDIDOS.CONSULTAR', 'tst', 'LEITURA', 'PERFIL', 'BAIXA', 'Consulta fictícia (teste).', '0.1.0'),
    ('TSX.PEDIDO.ENVIAR', 'tsx', 'ALTERACAO', 'CONTA_INSTITUCIONAL', 'MEDIA', 'Envio de pedido fictício contínuo (teste).', '0.1.0')`,
  `INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo) VALUES ('tst', 'ADMINISTRADOR', 'TST.PEDIDO.CONCLUIR'), ('tst', 'ADMINISTRADOR', 'TST.PEDIDO.FALHAR'), ('tst', 'ADMINISTRADOR', 'TST.PEDIDOS.CONSULTAR'), ('tst', 'LEITOR', 'TST.PEDIDOS.CONSULTAR')`,
  `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) VALUES
    ${atrib(A.TST, P.EQUIPE, 'tst', 'ADMINISTRADOR')}, ${atrib(A.PES, P.EQUIPE, 'pes', 'ADMINISTRADOR')}, ${atrib(A.ACE, P.GESTOR, 'ace', 'ADMINISTRADOR')},
    ${atrib(A.INS, P.EQUIPE, 'ins', 'ADMINISTRADOR')}, ${atrib(A.LEITOR, P.LEITOR, 'tst', 'LEITOR')}`,
  `INSERT INTO sol_tipos (codigo, nome, modulo_codigo, prefixo_protocolo, aceita_identificacao_pendente, descricao) VALUES
    ('TST', 'Pedido fictício', 'tst', 'TST', 1, 'Tipo fictício do banco de teste, com protocolo e identificação pendente.'),
    ('TSX', 'Pedido fictício contínuo', 'tsx', NULL, 0, 'Tipo fictício do banco de teste, sem protocolo e sem identificação pendente.')`,
  `INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, identificacao_rejeitada, ordem, descricao) VALUES
    ${estado('TST', 'RECEBIDO', 'ABERTA', 1, 1, 0, 1, 'Recebido')}, ${estado('TST', 'AGUARDANDO_IDENTIFICACAO', 'ABERTA', 1, 0, 0, 2, 'Recebido')},
    ${estado('TST', 'CONCLUIDO', 'ENCERRADA', 0, 0, 0, 3, 'Processado')}, ${estado('TST', 'IDENTIFICACAO_REJEITADA', 'ENCERRADA', 0, 0, 1, 4, 'Identificação não confirmada')},
    ${estado('TSX', 'RECEBIDO', 'ABERTA', 1, 1, 0, 1, 'Recebido')}, ${estado('TSX', 'CONCLUIDO', 'ENCERRADA', 0, 0, 0, 2, 'Processado')}`,
  // Subtipo fictício: aponta só pedido do tipo TST (ADR-B002, cenário C6).
  `CREATE TABLE tst_pedidos (solicitacao_id TEXT NOT NULL PRIMARY KEY, tipo_codigo TEXT NOT NULL CHECK (tipo_codigo = 'TST'), detalhe TEXT NULL, FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo))`,
  // Relógio controlado: com uma linha em teste_relogio, a marca recebe esse
  // instante; sem linha, fica o do relógio do banco.
  'CREATE TABLE teste_relogio (agora TEXT NOT NULL)',
  `INSERT INTO teste_relogio (agora) VALUES ('${AGORA}')`,
  `CREATE TRIGGER teste_relogio_na_marca AFTER INSERT ON sis_execucoes_em_curso WHEN EXISTS (SELECT 1 FROM teste_relogio)
    BEGIN UPDATE sis_execucoes_em_curso SET iniciada_em = (SELECT agora FROM teste_relogio) WHERE execucao_id = NEW.execucao_id; END`,
];

export async function carregar(db) { await db.batch(DADOS.map((s) => db.prepare(s))); }
export const relogio = (db, instante) => db.batch(instante ? [db.prepare('DELETE FROM teste_relogio'), db.prepare('INSERT INTO teste_relogio (agora) VALUES (?1)').bind(instante)] : [db.prepare('DELETE FROM teste_relogio')]);
export const sql = async (db, q, ...v) => (await (v.length ? db.prepare(q).bind(...v) : db.prepare(q)).all()).results;
export const um = async (db, q, ...v) => (await sql(db, q, ...v))[0] ?? null;

// Um banco novo com os dados e o serviço do Worker no ambiente de teste local.
export async function cenario({ env = ENV_TESTE, agora = () => AGORA } = {}) {
  const b = await novoBanco();
  try { await carregar(b.db); } catch (e) { await b.fechar(); throw e; }
  // P-02 (chamados, etapa 1A): a mesma suíte, com a conta da equipe em
  // exercício de chefia. Só com GRADIP_PERFIL_CHEFIA=1; sem ela, nada muda.
  if (process.env.GRADIP_PERFIL_CHEFIA === '1') env = await comPerfilDeChefia(b, env);
  let n = 9000;
  const servico = criarServico({ env, db: b.db, extras: [tst.tst, tst.tsx], agora, novoUuid: () => uuid(++n) });
  const id = (conta, sessao) => identidadeDeTeste(env, { conta, sessao });
  const quem = { aluno: id(I.ALUNO, S.ALUNO), equipe: id(I.EQUIPE, S.EQUIPE), gestor: id(I.GESTOR, S.GESTOR), dup: id(I.DUP, S.DUP), leitor: id(I.LEITOR, S.LEITOR), sem: id(I.SEM, S.SEM) };
  return { ...b, servico, quem, env };
}
// Contagens que mostram que nada mudou (ou o que mudou).
export async function retrato(db) {
  const n = async (t, w = '') => (await um(db, `SELECT count(*) AS n FROM ${t} ${w}`)).n;
  return {
    pedidos: await n('sol_solicitacoes'), eventos_sol: await n('sol_eventos'), sucessos: await n('aud_eventos', "WHERE resultado = 'SUCESSO'"),
    eventos: await n('aud_eventos'), alteracoes: await n('aud_alteracoes'), marcas: await n('sis_execucoes_em_curso'), tarefas: await n('int_tarefas'),
    mensagens: await n('int_mensagens'), sequencias: JSON.stringify(await sql(db, 'SELECT tipo_codigo, periodo_chave, ultimo_numero FROM sol_sequencias_protocolo ORDER BY 1, 2')),
  };
}

// Ações frequentes dos testes.
export const PEDIDO = uuid(101);
export const dadosDoEnvio = (extra = {}) => ({ id: PEDIDO, chave_envio: 'chave-ficticia-0001', periodo: '20271', textos: { OBSERVACOES: 'texto fictício' }, detalhe: 'A', ...extra });
export const enviar = (c, quem, exec, extra, opcoes) => c.servico.alterar('TST.PEDIDO.ENVIAR', { identidade: quem, execucao_id: exec, dados: dadosDoEnvio(extra) }, opcoes);
export const concluir = (c, exec, versao = 1, { quem = c.quem.equipe, id = PEDIDO, extra = {}, opcoes } = {}) => c.servico.alterar('TST.PEDIDO.CONCLUIR', { identidade: quem, execucao_id: exec, dados: { id, versao, ...extra } }, opcoes);
export const preparar = (c, codigo, quem, exec, dados, opcoes) => c.servico.preparar(codigo, { identidade: quem, execucao_id: exec, dados }, opcoes);
// Executa uma instrução fora do Worker e devolve a mensagem do erro (ou null).
export async function falha(db, q) { try { await db.prepare(q).run(); return null; } catch (e) { return String(e?.cause?.message ?? e?.message ?? e); } }
export const evento = (db, exec) => um(db, 'SELECT * FROM aud_eventos WHERE execucao_id = ?1', exec);
export const ultimoEvento = (db) => um(db, 'SELECT * FROM aud_eventos ORDER BY seq DESC LIMIT 1');
export const pedido = (db, id = PEDIDO) => um(db, 'SELECT * FROM sol_solicitacoes WHERE id = ?1', id);
