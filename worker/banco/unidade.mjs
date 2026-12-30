// Unidade de trabalho do Worker (pacote P2 do banco; INTEGRIDADE_E_CONCORRENCIA.md,
// seção 3; ADR-B004 aceito pela D-041). Toda alteração é um batch só:
//   1. marca, com o instante da decisão lido uma vez do relógio do banco e
//      a impressão digital do conteúdo (I-1);
//   2. guarda: admite a marca só se valem, nesse instante e no estado da
//      transação, a autorização (A, ACE-R09), a pré-condição de negócio (B),
//      a execução nova (C) e, no envio, a chave de envio livre;
//   3. classificação: as mesmas condições, com o mesmo instante, para o
//      Worker saber depois por que a marca não foi admitida;
//   4. o evento de auditoria do sucesso (AUD-R01), as escritas do módulo e
//      as reações no mesmo batch, todas presas à marca admitida;
//   5. o registro da recusa (NEGADO), do conflito (CONFLITO) e da repetição
//      com conteúdo divergente (RECUSADO), presos à marca não admitida, com
//      o mesmo instante (DN-2 e DN-3, decididos pela D-041);
//   6. a retirada da marca, admitida ou não.
// A guarda, a classificação e os registros saem da mesma lista de condições,
// para que nunca divirjam. Nenhuma instrução usa a hora do Worker.
// Pacote P3 (D-045, mandato 09): a mesma unidade serve ao login (as escritas
// que criam a conta e a sessão vêm antes do evento, que as cita), às rotinas
// agendadas e ao adaptador (canal e ator próprios, sem conta de pessoa), às
// leituras de dado restrito (o evento e a leitura no mesmo batch) e à regra
// da conta de setor (DP-02).
import { lote } from './d1.mjs';
import {DONO_DA_ATRIBUICAO,mestreDaConta} from './portal-politica.mjs';
import {pessoaDoEmailAtual} from './pessoas-regras.mjs';
import {papelNoSetor,papelQueIndica} from './ate-regras.mjs';

export const RELOGIO_DO_BANCO = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
export const INSTANTE = '(SELECT iniciada_em FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
export const IMPRESSAO = '(SELECT impressao FROM sis_execucoes_em_curso WHERE execucao_id = $exec)';
export const MARCA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 1)';
export const NAO_ADMITIDA = 'EXISTS (SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id = $exec AND admitida = 0)';
export const ATOR = '(SELECT pessoa_id FROM ace_identidades WHERE id = $conta)';
export const PERFIL_USADO = '(SELECT perfil_codigo FROM ace_atribuicoes WHERE id = $atribuicao)';
export const SEQ_DO_EVENTO = '(SELECT seq FROM aud_eventos WHERE execucao_id = $exec)';
const EXECUCAO_NOVA = 'NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec)';
const CHAVE_LIVRE = 'NOT EXISTS (SELECT 1 FROM sol_solicitacoes WHERE chave_envio = $chave)';
// SOL-R03: a chave de envio ocupada só devolve o pedido à conta que o enviou.
const CHAVE_DA_CONTA = 'EXISTS (SELECT 1 FROM sol_solicitacoes WHERE chave_envio = $chave AND identidade_id IS $conta)';

// [condição, motivo da recusa, SQL em função do instante t], na ordem em
// que o motivo é escolhido: a causa (bloqueio, revogação, vigência) antes
// da sessão, porque revogar e bloquear também encerram as sessões (ACE-R06).
// Início da atribuição inclusivo; fim e expiração da sessão exclusivos.
export const CONTA_ATIVA = ['conta_ativa', 'CONTA_BLOQUEADA', () => 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND bloqueada_em IS NULL)'];
export const SESSAO_ABERTA = ['sessao_aberta', 'SESSAO_INVALIDA', (t) => `EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND identidade_id = $conta AND encerrada_em IS NULL AND ${t} < expira_em)`];
// DP-02 (D-045): alteração feita por usuário exige conta pessoal. A conta de
// setor (vinculada a uma unidade) só lê; a guarda recusa a escrita dela mesmo
// que exista, por engano, uma atribuição de escrita para a unidade.
export const CONTA_PESSOAL = ['conta_pessoal', 'CONTA_DE_SETOR', () => 'NOT EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND unidade_id IS NOT NULL)'];
const ESCREVE = new Set(['ALTERACAO', 'MANUTENCAO']);
const setor = (classe) => (ESCREVE.has(classe?.natureza ?? 'ALTERACAO') ? [CONTA_PESSOAL] : []);
// A operação do código precisa estar em ace_operacoes no mesmo módulo, com a
// mesma natureza e a mesma classe de autorização que o código usa (ACE-R09,
// ADR-B009): uma divergência no catálogo do banco recusa a alteração no
// próprio batch, mesmo que tenha surgido depois da preparação.
const operacaoConforme = (operacao, exige, { modulo, natureza } = {}) => ['operacao_conforme', 'OPERACAO_DIVERGENTE_DO_CATALOGO',
  () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND modulo_codigo = '${modulo ?? operacao.split('.')[0].toLowerCase()}' AND natureza = '${natureza ?? 'ALTERACAO'}' AND exige = '${exige}')`];
// Mandato 12: perfil só vale por conta cujo vínculo a equipe decidiu
// (MANUAL: ACE.IDENTIDADE.VINCULAR ou admissão do Gmail). A conta vinculada
// sozinha pelo e-mail de contato (AUTOMATICA, ACE-R07) continua com as
// operações CONTA_INSTITUCIONAL da própria pessoa, mas não usa atribuição:
// editar um e-mail em pes_emails não entrega os perfis de alguém a outra conta.
export const VINCULO_CONFIRMADO = ['vinculo_confirmado', 'VINCULO_NAO_CONFIRMADO', () => "EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND vinculacao = 'MANUAL')"];
// O administrador mestre opera qualquer funcionalidade de perfil. A trilha
// grava perfil nulo porque não há atribuição escolhida. O "ver como" não
// passa por aqui: continua sendo a conta de quem está logado.
export const autorizacaoMestre = (operacao, classe) => [
  CONTA_ATIVA,
  VINCULO_CONFIRMADO,
  operacaoConforme(operacao, 'PERFIL', classe),
  ...setor(classe),
  ['mestre', 'PERFIL_SEM_OPERACAO', () => mestreDaConta],
  ['portal_equipe', 'PORTAL_DIVERGENTE', () => "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')"],
  SESSAO_ABERTA,
];
export const autorizacaoPerfil = (operacao, escopo, classe) => [
  CONTA_ATIVA,
  VINCULO_CONFIRMADO,
  operacaoConforme(operacao, 'PERFIL', classe),
  ...setor(classe),
  ['atribuicao_da_conta', 'ATRIBUICAO_DE_OUTRA_CONTA', () => `EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_identidades AS i ON i.id = $conta WHERE a.id = $atribuicao AND ${DONO_DA_ATRIBUICAO})`],
  ['atribuicao_nao_revogada', 'ATRIBUICAO_REVOGADA', () => 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND revogada_em IS NULL)'],
  ['atribuicao_vigente', 'ATRIBUICAO_FORA_DA_VIGENCIA', (t) => `EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $atribuicao AND inicio_em <= ${t} AND (fim_em IS NULL OR ${t} < fim_em))`],
  ['perfil_com_operacao', 'PERFIL_SEM_OPERACAO', () => `EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_perfis AS p ON p.modulo_codigo = a.modulo_codigo AND p.codigo = a.perfil_codigo AND p.ativo = 1 JOIN ace_perfil_operacoes AS po ON po.modulo_codigo = a.modulo_codigo AND po.perfil_codigo = a.perfil_codigo JOIN ace_operacoes AS o ON o.codigo = po.operacao_codigo AND o.ativa = 1 WHERE a.id = $atribuicao AND po.operacao_codigo = '${operacao}')`],
  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', () => escopo]] : []),
  SESSAO_ABERTA,
];
export const autorizacaoConta = (operacao, titular, classe) => [
  CONTA_ATIVA,
  operacaoConforme(operacao, 'CONTA_INSTITUCIONAL', classe),
  ...setor(classe),
  ['operacao_ativa', 'OPERACAO_INATIVA', () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND ativa = 1)`],
  ...(titular ? [['titular', 'FORA_DO_ESCOPO', () => titular]] : []),
  SESSAO_ABERTA,
];

// SISTEMA (P3): a operação conforme e ativa; no adaptador, também o cliente
// ativo com a conta de execução que o Worker conferiu no token (situação,
// no estado da transação; AUTENTICACAO_E_PERMISSOES.md, seção 3.1). O tipo
// da tarefa e a reserva entram como condição de cada operação.
const operacaoAtiva = (operacao) => ['operacao_ativa', 'OPERACAO_INATIVA', () => `EXISTS (SELECT 1 FROM ace_operacoes WHERE codigo = '${operacao}' AND ativa = 1)`];
// Cargo (Chamados, etapa 1A): a operação declara a autoridade em vez de um
// perfil. MESTRE: só a administração mestre. CHEFIA: titular ou substituta em
// exercício no setor $setor, ou mestre. TITULAR: o mesmo, sem a substituta,
// que não indica outra pessoa (CAR-R05). EQUIPE: qualquer conta pessoal do
// portal dos servidores, só para saber dos próprios cargos. A vigência, o
// vínculo e a trava da Graduação com a Contabilidade são conferidos no
// instante do banco, dentro do batch. Não há atribuição de perfil: o papel
// usado vai no detalhe do evento e no histórico do módulo.
const AUTORIDADES = {
  MESTRE: [['mestre', 'SOMENTE_MESTRE', () => mestreDaConta]],
  CHEFIA: [['cargo_em_exercicio', 'SEM_CARGO_NO_SETOR', (t) => `${papelNoSetor(t)} IS NOT NULL`]],
  TITULAR: [
    ['cargo_em_exercicio', 'SEM_CARGO_NO_SETOR', (t) => `${papelNoSetor(t)} IS NOT NULL`],
    ['indica_substituicao', 'SUBSTITUTA_NAO_DELEGA', (t) => `${papelQueIndica(t)} IS NOT NULL`],
  ],
  EQUIPE: [],
};
export const autorizacaoCargo = (operacao, autoridade, classe) => {
  if (!AUTORIDADES[autoridade]) throw new Error(`${operacao}: autoridade desconhecida: ${autoridade}`);
  return [
    CONTA_ATIVA,
    VINCULO_CONFIRMADO,
    operacaoConforme(operacao, 'PERFIL', classe),
    operacaoAtiva(operacao),
    CONTA_PESSOAL,
    ['portal_equipe', 'PORTAL_DIVERGENTE', () => "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')"],
    ...AUTORIDADES[autoridade],
    SESSAO_ABERTA,
  ];
};
// O cargo no lugar do perfil e do menu, numa operação de serviço (Chamados,
// etapa 1B; CAR-R02): sem atribuição a escolher, com a mesma conta confirmada,
// pessoal e do portal da equipe. cargoAbre diz se o setor daquele serviço é o
// do cargo e se ele não está bloqueado para a pessoa.
export const autorizacaoPeloCargo = (operacao, escopo, classe, cargoAbre) => [
  CONTA_ATIVA,
  VINCULO_CONFIRMADO,
  operacaoConforme(operacao, 'PERFIL', classe),
  operacaoAtiva(operacao),
  CONTA_PESSOAL,
  ['portal_equipe', 'PORTAL_DIVERGENTE', () => "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')"],
  cargoAbre,
  ...(escopo ? [['escopo', 'FORA_DO_ESCOPO', () => escopo]] : []),
  SESSAO_ABERTA,
];
export const autorizacaoRotina = (operacao, classe) => [operacaoConforme(operacao, 'SISTEMA', classe), operacaoAtiva(operacao)];
export const autorizacaoReacao = (operacao, classe, causas = []) => [
  ...autorizacaoRotina(operacao,classe),
  ['causa_confirmada','CAUSA_DA_REACAO_INVALIDA',()=>`EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=$causa AND resultado='SUCESSO' AND operacao_codigo=$causa_operacao AND operacao_codigo IN (${causas.map(c=>`'${c}'`).join(',')||'NULL'}) AND entidade_tabela='sol_solicitacoes' AND entidade_id=$entidade AND entidade_id=$causa_entidade)`],
];
export const CLIENTE_ATIVO = ['cliente_ativo', 'CLIENTE_NAO_AUTORIZADO', () => 'EXISTS (SELECT 1 FROM int_clientes WHERE codigo = $cliente AND ativo = 1 AND conta_execucao IS NOT NULL AND conta_execucao = $conta_execucao)'];
export const autorizacaoAdaptador = (operacao, classe, extra = []) => [operacaoConforme(operacao, 'SISTEMA', classe), operacaoAtiva(operacao), CLIENTE_ATIVO, ...extra];
// Login (ACE.SESSAO.INICIAR, PUBLICO): a conta ainda pode não existir; vale
// a conta do sujeito do token não estar bloqueada (ACE.IDENTIDADE.BLOQUEAR).
// Rota GMAIL (mandato 12, D-048): a conta do sujeito precisa ter entrado por
// uma admissão (ace_admissoes.identidade_id) ou, no primeiro acesso, existir
// uma admissão vigente e ainda não usada para o e-mail verificado do token.
// A condição está na guarda do batch: revogar a admissão depois da checagem
// prévia impede a abertura da sessão.
// pes_emails e pes_pessoas existem desde o P3. pes_contatos é da base real e não entra nesta guarda.
const pessoaPeloEmail = `EXISTS(SELECT 1 FROM pes_emails AS e JOIN pes_pessoas AS p ON p.id=e.pessoa_id WHERE e.endereco=$email AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL)`;
const contaDePessoaVigente = `EXISTS(SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id=i.pessoa_id WHERE i.provedor='GOOGLE' AND i.sujeito=$sujeito AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL)`;
const contaArquivada = `EXISTS(SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id=i.pessoa_id WHERE i.provedor='GOOGLE' AND i.sujeito=$sujeito AND (p.arquivada_em IS NOT NULL OR p.incorporada_por_id IS NOT NULL))`;
const contaDeSetor = `EXISTS(SELECT 1 FROM ace_identidades AS i JOIN ins_unidades AS u ON u.id=i.unidade_id WHERE i.provedor='GOOGLE' AND i.sujeito=$sujeito AND u.encerrada_em IS NULL) OR EXISTS(SELECT 1 FROM ins_contatos_setor AS c JOIN ins_unidades AS u ON u.id=c.unidade_id WHERE c.email=$email AND u.encerrada_em IS NULL)`;
// E-mail fora do cadastro vigente não abre sessão. Conta já ligada a pessoa
// arquivada também não, mesmo que o vínculo seja MANUAL.
export const CONTA_ADMITIDA = ['conta_admitida', 'CONTA_NAO_ADMITIDA', () => `(NOT ${contaArquivada} AND (($rota = 'WORKSPACE' AND (${pessoaPeloEmail} OR ${contaDePessoaVigente} OR ${contaDeSetor}))
    OR ($rota='GMAIL' AND (EXISTS (SELECT 1 FROM ace_admissoes AS a JOIN ace_identidades AS i ON i.id = a.identidade_id WHERE i.provedor = 'GOOGLE' AND i.sujeito = $sujeito)
    OR (NOT EXISTS (SELECT 1 FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = $sujeito)
        AND EXISTS (SELECT 1 FROM ace_admissoes WHERE email = $email AND identidade_id IS NULL AND revogada_em IS NULL))))))`];
// CADASTRO é opt-in da base real: exige contato atual no instante do batch.
// Só o modo novo gera SQL que depende das tabelas da base real (0048/0049).
// Conta de setor (secretaria) entra pela mesma rota: o e-mail é a caixa atual de
// um setor aberto e a conta não está ligada a pessoa nem a outro setor. O #83 levou
// o domínio institucional para CADASTRO e deixava essas contas sem sessão.
const SETOR_DO_EMAIL=`(SELECT c.unidade_id FROM ins_contatos_setor AS c JOIN ins_unidades AS u ON u.id=c.unidade_id WHERE c.email=$email AND u.encerrada_em IS NULL)`;
const CONTA_CADASTRADA=['conta_admitida','CONTA_NAO_ADMITIDA',()=>`(${CONTA_ADMITIDA[2]()}
    OR ($rota='CADASTRO' AND $email_cadastrado=1 AND ${pessoaDoEmailAtual('$email')} IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM ace_identidades WHERE provedor='GOOGLE' AND email_login=$email AND sujeito<>$sujeito)
      AND NOT EXISTS(SELECT 1 FROM ace_identidades WHERE provedor='GOOGLE' AND sujeito=$sujeito AND (pessoa_id IS NOT ${pessoaDoEmailAtual('$email')} OR email_login<>$email)))
    OR ($rota='CADASTRO' AND $email_cadastrado=1 AND ${pessoaDoEmailAtual('$email')} IS NULL AND ${SETOR_DO_EMAIL} IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM ace_identidades WHERE provedor='GOOGLE' AND email_login=$email AND sujeito<>$sujeito)
      AND NOT EXISTS(SELECT 1 FROM ace_identidades WHERE provedor='GOOGLE' AND sujeito=$sujeito AND (pessoa_id IS NOT NULL OR unidade_id IS NOT ${SETOR_DO_EMAIL} OR email_login<>$email))))`];
export const autorizacaoEntrada = (operacao, classe, env={}) => [
  ['conta_nao_bloqueada', 'CONTA_BLOQUEADA', () => "NOT EXISTS (SELECT 1 FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = $sujeito AND bloqueada_em IS NOT NULL)"],
  env.PORTAL_REAL==='1'&&env.LOGIN_EMAIL_ALTERNATIVO==='1'?CONTA_CADASTRADA:CONTA_ADMITIDA,
  operacaoConforme(operacao, 'PUBLICO', classe), operacaoAtiva(operacao),
];
const CANAIS = new Set(['API', 'ADAPTADOR', 'ROTINA_AGENDADA', 'MANUTENCAO', 'REACAO']);

const CODIGO = /^[A-Z][A-Z0-9_]*\.[A-Z0-9_]+\.[A-Z0-9_]+$/;
const TABELA = /^[a-z]+_[a-z0-9_]+$/;
const ou = (lista) => lista.map((s) => `(${s})`).join(' AND ') || '1';

// operacao: código; autorizacao: lista acima; precondicao: [[nome, motivo, sql]];
// entidade: tabela do registro afetado (o id vai em p.entidade);
// envio: true quando a operação cria um pedido com chave de envio (p.chave);
// escritas: SQL das alterações, todas com a marca (MARCA) na condição;
// p: parâmetros, com exec, conta, sessao, impressao e outra (e atribuicao na classe PERFIL).
// P3: antesDoEvento: escritas que o evento do sucesso cita (a conta e a
// sessão criadas no login); leituras: SELECT presos à marca, depois das
// escritas (a leitura auditada); detalheSucesso: SQL do detalhe do evento
// (contagens, sem dado pessoal); canal, ator e sessao: SQL do canal, da conta
// que agiu e da sessão do evento (o adaptador e as rotinas não têm conta).
// entidade null: operação sem registro principal (rotina que sela, por exemplo).
// Chamados, etapa 1B: alcance = {abrir, fechar}, a instrução que grava a
// decisão de alcance logo depois da marca e a que a retira antes dela, para a
// guarda, a classificação, o evento e as escritas lerem a mesma decisão.
export function unidadeDeTrabalho({ operacao, autorizacao, precondicao = [], entidade, envio = false, registroEnvio = 'SOL', escritas, antesDoEvento = [], leituras = [], p, detalheConflito, detalheSucesso = null, alcance = null, canal = 'API', ator = '$conta', sessao = '$sessao' }) {
  // Uma correção de Colação é um envio versionado. Mantém a mesma guarda
  // de idempotência e titularidade do núcleo, inclusive entre execuções.
  if(!['SOL','COL_VERSAO'].includes(registroEnvio))throw new Error('registro de envio desconhecido');
  const tabelaEnvio=registroEnvio==='COL_VERSAO'?'col_versoes':'sol_solicitacoes';
  const idEnvio=registroEnvio==='COL_VERSAO'?'solicitacao_id':'id';
  const CHAVE_LIVRE=`NOT EXISTS (SELECT 1 FROM ${tabelaEnvio} WHERE chave_envio = $chave)`;
  const CHAVE_DA_CONTA=`EXISTS (SELECT 1 FROM ${tabelaEnvio} WHERE chave_envio = $chave AND identidade_id IS $conta)`;
  if (!CODIGO.test(operacao)) throw new Error(`código de operação fora da forma: ${operacao}`);
  if (entidade !== null && !TABELA.test(entidade)) throw new Error(`tabela da entidade fora da forma: ${entidade}`);
  if (!CANAIS.has(canal)) throw new Error(`canal fora da lista: ${canal}`);
  for (const k of ['exec', 'conta', 'sessao', 'impressao', 'outra', 'entidade']) if (p[k] === undefined) throw new Error(`unidade de trabalho sem $${k}`);
  if (envio && p.chave === undefined) throw new Error('envio sem $chave');
  if ([...antesDoEvento, ...escritas].some((sql) => !sql.includes(MARCA))) throw new Error(`${operacao}: escrita sem a marca admitida na condição`);
  if (leituras.some((sql) => !/^\s*SELECT\b/.test(sql) || !sql.includes(MARCA))) throw new Error(`${operacao}: leitura fora da forma (SELECT preso à marca)`);
  const causa = p.causa === undefined ? 'NULL' : '$causa';
  const ent = entidade === null ? 'NULL' : `CASE WHEN $entidade IS NULL THEN NULL ELSE '${entidade}' END`;
  const atorPessoa = `(SELECT pessoa_id FROM ace_identidades WHERE id = ${ator})`;
  const auth = autorizacao.map(([nome, motivo, f]) => [nome, motivo, f(INSTANTE)]);
  const pre = precondicao.map(([nome, motivo, sql]) => [`pre_${nome}`, motivo, sql]);
  const autorizada = ou(auth.map(([, , s]) => s));
  const preValida = ou(pre.map(([, , s]) => s));
  const guarda = [...auth.map(([, , s]) => s), ...pre.map(([, , s]) => s), ...(envio ? [CHAVE_LIVRE] : []), EXECUCAO_NOVA].join('\n        AND ');
  const perfil = p.atribuicao !== undefined ? PERFIL_USADO : 'NULL';
  const classificacao = `SELECT m.admitida, m.iniciada_em AS instante, m.impressao AS impressao,
        ${[...auth, ...pre].map(([nome, , s]) => `${s} AS ${nome}`).join(',\n        ')},
        ${envio ? `${CHAVE_LIVRE} AS chave_livre, ${CHAVE_DA_CONTA} AS chave_da_conta, (SELECT envio_impressao FROM ${tabelaEnvio} WHERE chave_envio = $chave AND identidade_id IS $conta) AS chave_impressao, (SELECT ${idEnvio} FROM ${tabelaEnvio} WHERE chave_envio = $chave AND identidade_id IS $conta) AS chave_entidade,` : ''}
        e.operacao_codigo AS anterior_operacao, e.resultado AS anterior_resultado, e.motivo_codigo AS anterior_motivo,
        e.ator_identidade_id AS anterior_conta, e.impressao_conteudo AS anterior_impressao, e.entidade_id AS anterior_entidade,
        json_extract(e.detalhe_json, '$.operacao') AS anterior_pedida
      FROM sis_execucoes_em_curso AS m LEFT JOIN aud_eventos AS e ON e.execucao_id = m.execucao_id
      WHERE m.execucao_id = $exec`;
  const sucesso = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json, causa_execucao_id)
      SELECT $exec, ${INSTANTE}, '${operacao}', 'SUCESSO', ${ator}, ${atorPessoa}, ${perfil}, ${sessao}, '${canal}', ${ent}, $entidade, ${IMPRESSAO}, ${detalheSucesso ?? 'NULL'}, ${causa} WHERE ${MARCA}`;
  // NEGADO: na chave pedida, se ela ainda não tem evento; senão, na chave nova ($outra), que aponta a pedida.
  const chaveDaRecusa = 'CASE WHEN EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec) THEN $outra ELSE $exec END';
  const motivoAuth = `CASE ${auth.map(([, m, s]) => `WHEN NOT (${s}) THEN '${m}'`).join(' ')} END`;
  const falsasAuth = `'[' || substr(${auth.map(([n, , s]) => `CASE WHEN NOT (${s}) THEN ',"${n}"' ELSE '' END`).join(' || ')}, 2) || ']'`;
  const negado = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json, causa_execucao_id)
      SELECT ${chaveDaRecusa}, ${INSTANTE}, 'ACE.ACESSO.NEGAR', 'NEGADO', ${motivoAuth}, ${ator}, ${atorPessoa}, ${sessao}, '${canal}', ${ent}, $entidade, ${IMPRESSAO},
             json_object('operacao', '${operacao}', 'execucao_pedida', $exec, 'condicoes_falsas', json(${falsasAuth})), ${causa}
      WHERE ${NAO_ADMITIDA} AND NOT (${autorizada})${canal === 'API' ? `
        AND ${ator} IS NOT NULL` : ''}
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ${chaveDaRecusa})`;
  // No canal API o evento exige a conta que agiu (CHECK de aud_eventos). Só o
  // login de quem ainda não tem conta chega aqui sem ela (Gmail cuja admissão
  // foi revogada depois da checagem prévia, mandato 12): a recusa fica fora
  // da trilha, como a recusa prévia sem conta, e o batch não falha.
  // CONFLITO: autorizado, execução nova, chave de envio livre e pré-condição falsa; na chave pedida.
  const motivoPre = pre.length ? `CASE ${pre.map(([, m, s]) => `WHEN NOT (${s}) THEN '${m}'`).join(' ')} END` : 'NULL';
  const falsasPre = pre.length ? `'[' || substr(${pre.map(([n, , s]) => `CASE WHEN NOT (${s}) THEN ',"${n.slice(4)}"' ELSE '' END`).join(' || ')}, 2) || ']'` : "'[]'";
  const conflito = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, perfil_codigo, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json, causa_execucao_id)
      SELECT $exec, ${INSTANTE}, '${operacao}', 'CONFLITO', ${motivoPre}, ${ator}, ${atorPessoa}, ${perfil}, ${sessao}, '${canal}', ${ent}, $entidade, ${IMPRESSAO},
             json_object('condicoes_falsas', json(${falsasPre})${detalheConflito ? `, 'conflitos', json(${detalheConflito})` : ''}), ${causa}
      WHERE ${NAO_ADMITIDA} AND ${autorizada} AND ${EXECUCAO_NOVA}${envio ? ` AND ${CHAVE_LIVRE}` : ''}
        AND NOT (${preValida})`;
  // RECUSADO: autorizado, mas a chave já tem evento de outra conta ou operação,
  // ou o mesmo pedido com outro conteúdo, ou a chave de envio já tem pedido
  // de outra conta (CHAVE_EM_USO, SOL-R03) ou com outro conteúdo (CL-1, I-1).
  // Vai na chave nova, que aponta a pedida; nada do evento anterior nem do
  // pedido da chave é copiado.
  const mesmaOrigem = `EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec AND ator_identidade_id IS ${ator} AND (operacao_codigo = '${operacao}' OR (operacao_codigo = 'ACE.ACESSO.NEGAR' AND json_extract(detalhe_json, '$.operacao') = '${operacao}')))`;
  const mesmoConteudo = `EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec AND impressao_conteudo IS ${IMPRESSAO})`;
  const chaveDivergente = envio ? `(${EXECUCAO_NOVA} AND NOT ${CHAVE_LIVRE} AND NOT EXISTS (SELECT 1 FROM ${tabelaEnvio} WHERE chave_envio = $chave AND identidade_id IS $conta AND envio_impressao IS ${IMPRESSAO}))` : '0';
  const recusado = `INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json, causa_execucao_id)
      SELECT $outra, ${INSTANTE}, '${operacao}', 'RECUSADO',
             CASE WHEN NOT ${EXECUCAO_NOVA} AND NOT ${mesmaOrigem} THEN 'CHAVE_REAPROVEITADA' WHEN NOT ${EXECUCAO_NOVA} THEN 'CONTEUDO_DIVERGENTE'${envio ? ` WHEN NOT ${CHAVE_DA_CONTA} THEN 'CHAVE_EM_USO'` : ''} ELSE 'CHAVE_ENVIO_DIVERGENTE' END,
             ${ator}, ${atorPessoa}, ${sessao}, '${canal}', ${ent}, $entidade, ${IMPRESSAO}, json_object('operacao', '${operacao}', 'execucao_pedida', $exec), ${causa}
      WHERE ${NAO_ADMITIDA} AND ${autorizada}
        AND ((NOT ${EXECUCAO_NOVA} AND NOT (${mesmaOrigem} AND ${mesmoConteudo})) OR ${chaveDivergente})
        AND NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $outra)`;
  const instrucoes = [
    [`INSERT INTO sis_execucoes_em_curso (execucao_id, operacao_codigo, iniciada_em, impressao) VALUES ($exec, '${operacao}', ${RELOGIO_DO_BANCO}, $impressao)`, p],
    ...(alcance ? [[alcance.abrir, p]] : []),
    [`UPDATE sis_execucoes_em_curso SET admitida = 1
      WHERE execucao_id = $exec
        AND ${guarda}`, p],
    [classificacao, p],
    ...antesDoEvento.map((sql) => [sql, p]),
    [sucesso, p],
    ...escritas.map((sql) => [sql, p]),
    ...leituras.map((sql) => [sql, p]),
    [negado, p], [conflito, p], [recusado, p],
    ...(alcance ? [[alcance.fechar, p]] : []),
    ['DELETE FROM sis_execucoes_em_curso WHERE execucao_id = $exec', p],
  ];
  return { operacao, autorizacao: auth, precondicao: pre, envio, entidade, p, instrucoes, escritas: antesDoEvento.length + escritas.length, ator };
}

// O que o Worker responde, só com o resultado do batch: a linha da
// classificação (instrução 3), que traz a admissão e o instante da decisão.
// Precedência: autorização, repetição da execução, chave de envio, pré-condição.
// S-02: o texto do motor (gatilho, restrição, preparo) nunca vai ao cliente.
// A resposta leva um código estável; o texto fica em detalheInterno, que a
// API não copia para o JSON e o serviço só manda ao log do Worker.
export function decidir(res, uw) {
  if (!res.ok) return { resposta: 'FALHA', motivo: res.preparo ? 'FALHA_DE_PREPARO' : 'FALHA_NO_BANCO', detalheInterno: res.erro };
  const c = res.leituras[0];
  if (!c) return { resposta: 'FALHA', motivo: 'SEM_CLASSIFICACAO' };
  const instante = c.instante;
  if (c.admitida === 1) return { resposta: 'SUCESSO', instante, ...(res.leituras.length > 1 ? { leituras: res.leituras.slice(1) } : {}) };
  const falsas = uw.autorizacao.filter(([nome]) => c[nome] !== 1);
  if (falsas.length) return { resposta: 'NEGADO', motivo: falsas[0][1], falsas: falsas.map(([nome]) => nome), chaveLivre: c.anterior_resultado === null, instante };
  if (c.anterior_resultado !== null) {
    const mesmaConta = c.anterior_conta === (uw.p.conta ?? null);
    const mesmaOperacao = c.anterior_operacao === uw.operacao || (c.anterior_operacao === 'ACE.ACESSO.NEGAR' && c.anterior_pedida === uw.operacao);
    if (!(mesmaConta && mesmaOperacao)) return { resposta: 'RECUSADO', motivo: 'CHAVE_REAPROVEITADA', instante };
    if (c.anterior_impressao !== c.impressao) return { resposta: 'RECUSADO', motivo: 'CONTEUDO_DIVERGENTE', instante };
    return { resposta: 'REPETICAO', registrado: c.anterior_resultado, motivo: c.anterior_motivo, entidade: c.anterior_entidade, instante };
  }
  if (uw.envio && c.chave_livre !== 1) {
    if (c.chave_da_conta !== 1) return { resposta: 'RECUSADO', motivo: 'CHAVE_EM_USO', instante };
    if (c.chave_impressao !== null && c.chave_impressao === c.impressao) return { resposta: 'REPETICAO', registrado: 'SUCESSO', entidade: c.chave_entidade, instante };
    return { resposta: 'RECUSADO', motivo: 'CHAVE_ENVIO_DIVERGENTE', instante };
  }
  const prefalsas = uw.precondicao.filter(([nome]) => c[nome] !== 1);
  if (prefalsas.length) return { resposta: 'CONFLITO', motivo: prefalsas[0][1], falsas: prefalsas.map(([nome]) => nome.slice(4)), instante };
  return { resposta: 'FALHA', motivo: 'MARCA_NAO_ADMITIDA', instante };
}

export async function executar(db, uw) {
  const res = await lote(db, uw.instrucoes);
  return { ...res, decisao: decidir(res, uw) };
}

// Recusa antes do batch de alteração (validação, módulo não habilitado,
// checagem prévia): o Worker grava só o evento, num batch próprio, com a
// hora em que decidiu, a dele ($agora). Nada do negócio é tocado.
export function recusaPrevia({ operacao, resultado, motivo, entidade, p, detalhe = {}, canal = 'API' }) {
  if (!CANAIS.has(canal)) throw new Error(`canal fora da lista: ${canal}`);
  const negar = resultado === 'NEGADO';
  const causa = p.causa === undefined ? 'NULL' : '$causa';
  const chave = 'CASE WHEN EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = $exec) THEN $outra ELSE $exec END';
  return [[`INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, motivo_codigo, ator_identidade_id, ator_pessoa_id, sessao_id, canal, entidade_tabela, entidade_id, impressao_conteudo, detalhe_json, causa_execucao_id)
      SELECT ${chave}, $agora, '${negar ? 'ACE.ACESSO.NEGAR' : operacao}', '${resultado}', '${motivo}', $conta, ${ATOR}, (SELECT id FROM ace_sessoes WHERE id = $sessao), '${canal}', ${entidade && p.entidade != null ? `'${entidade}', $entidade` : 'NULL, NULL'}, $impressao, $detalhe, ${causa}
      WHERE NOT EXISTS (SELECT 1 FROM aud_eventos WHERE execucao_id = ${chave})`,
  { ...p, detalhe: JSON.stringify({ operacao, execucao_pedida: p.exec_pedida ?? null, etapa: 'antes_do_batch', ...detalhe }) }]];
}
