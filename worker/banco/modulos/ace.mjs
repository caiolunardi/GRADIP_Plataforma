// Módulo ace (Acesso). Login, sessões, vínculo da conta, concessão e
// revogação de perfis, bloqueio de conta e (mandato 12, D-048) admissão das
// contas Gmail. Pacote P3 (D-045, mandato 09):
// ACE.SESSAO.INICIAR depois de o Worker conferir o token do Google (D-013),
// com a conta resolvida por provedor e sujeito e vinculada sozinha só quando
// o e-mail verificado é de exatamente uma pessoa (ACE-R07); a sessão guarda só
// o SHA-256 do token do cookie; saída, expiração, revogação e bloqueio
// encerram a sessão com o motivo.
// Revogar e bloquear encerram, no mesmo batch, as sessões abertas da pessoa
// ou da conta (ACE-R06). A autorização de cada escrita é conferida pela
// guarda da unidade de trabalho (ACE-R09). O login e a vinculação da conta
// (ACE-R01, ACE-R02, ACE-R07) são do pacote P3. Reação à incorporação de
// cadastro (DP-26): as contas e as atribuições vigentes passam ao cadastro
// que fica; as revogadas, que são histórico, ficam com o incorporado.
import { MARCA, INSTANTE, ATOR } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas, primeira, lote } from '../d1.mjs';
import { ehUuid } from '../uuid.mjs';
import {SECOES_PORTAL,MENUS_PORTAL,validarRegrasPortal} from '../../../shared/portal-acessos.mjs';
import {menusDaContaSql} from '../portal-politica.mjs';
import {menusDoCargoSql,comMenusDoCargo} from './ate/aplicacao.mjs';
import {reacoesDe} from '../catalogo.mjs';
import {EQUIPE_SQL,MESTRE_ATOR,colaborador,mestre,portalEquipe,emailUsp,emailAlternativo,pessoaDoEmailAtual} from '../pessoas-regras.mjs';

export const MODULO = 'ace';
const INSTANTE_ISO = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/;
const MOTIVO = (m) => typeof m === 'string' && m.trim().length >= 3 && m.length <= 300;

// Encerra as sessões abertas das contas escolhidas por `contas` (SQL que devolve ids).
const encerrarSessoes = (contas, motivo) => `UPDATE ace_sessoes SET encerrada_em = ${INSTANTE}, motivo_encerramento = '${motivo}'
      WHERE encerrada_em IS NULL AND identidade_id IN (${contas}) AND ${MARCA}`;

const CONTA_DO_SUJEITO = "(SELECT id FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = $sujeito)";
// ACE-R07: o endereço é de uma pessoa só (pes_emails, DP-23); a pessoa
// incorporada não recebe conta nova.
const PESSOA_DO_EMAIL_LEGADO = '(SELECT e.pessoa_id FROM pes_emails AS e JOIN pes_pessoas AS p ON p.id = e.pessoa_id AND p.incorporada_por_id IS NULL WHERE e.endereco = $email)';
// Mandato 12 (D-048): a admissão vigente e ainda não usada do e-mail do
// token, na rota do Gmail. O Gmail não vincula pelo e-mail de contato.
const ADMISSAO_LIVRE = '(SELECT id FROM ace_admissoes WHERE email = $email AND identidade_id IS NULL AND revogada_em IS NULL)';
const DA_ADMISSAO = (col) => `(SELECT ${col} FROM ace_admissoes WHERE id = ${ADMISSAO_LIVRE})`;
const PORTAIS = new Set(['ALUNO', 'EQUIPE']);
const EMAIL_GMAIL = /^[^\s@]{1,64}@gmail\.com$/;
const HASH = /^[0-9a-f]{64}$/;

export const operacoes = [
  {
    // Login. A identidade de entrada só existe depois de o Worker conferir o
    // token (google.mjs); o e-mail e o token não entram na impressão nem no
    // evento: o evento cita a conta e a sessão.
    codigo: 'ACE.SESSAO.INICIAR', natureza: 'ACESSO', exige: 'PUBLICO', entidade: 'ace_sessoes',
    uuids: ['sessao', 'conta'], entidadeId: (d) => d.sessao,
    conteudo: (d) => ({ portal: d.portal, sessao: d.sessao }),
    validar(d) {
      if (!PORTAIS.has(d.portal)) return { motivo: 'CAMPO_INVALIDO', campo: 'portal' };
      if (!ehUuid(d.sessao) || !ehUuid(d.conta)) return { motivo: 'UUID_INVALIDO', campo: 'sessao' };
      if (typeof d.token_hash !== 'string' || !HASH.test(d.token_hash)) return { motivo: 'CAMPO_INVALIDO', campo: 'token_hash' };
      if (!Number.isInteger(d.minutos) || d.minutos < 5 || d.minutos > 1440) return { motivo: 'CAMPO_INVALIDO', campo: 'minutos' };
      return null;
    },
    // Rota WORKSPACE: a conta nova vincula sozinha pelo e-mail de contato
    // (ACE-R07, AUTOMATICA), que só dá as operações da própria pessoa; perfil
    // exige vínculo MANUAL (unidade.mjs, VINCULO_CONFIRMADO). Rota GMAIL
    // (mandato 12): a guarda exige a admissão; a conta nova nasce com o
    // vínculo dela (MANUAL) e a admissão recebe a conta no mesmo batch, o que
    // fixa o sujeito: outra conta não a usa mais.
    montar: ({ dados, identidade,env }) => {
      const PESSOA_DO_EMAIL=env.PORTAL_REAL==='1'&&env.LOGIN_EMAIL_ALTERNATIVO==='1'?pessoaDoEmailAtual('$email'):PESSOA_DO_EMAIL_LEGADO;
      return ({
      params: { sujeito: identidade.sujeito, email: identidade.email, dominio: identidade.dominio ?? null, rota: identidade.rota, email_cadastrado:env.PORTAL_REAL==='1'&&env.LOGIN_EMAIL_ALTERNATIVO==='1'?1:0, portal: dados.portal, token_hash: dados.token_hash, minutos: dados.minutos, conta_nova: dados.conta, nova: identidade.conta ? 0 : 1 },
      ator: CONTA_DO_SUJEITO,
      sessao: '(SELECT id FROM ace_sessoes WHERE id = $entidade)',
      // A conta e a sessão vêm antes do evento, que cita as duas.
      antesDoEvento: [
        `INSERT INTO ace_identidades (id, provedor, sujeito, email_login, dominio_hospedado, pessoa_id, unidade_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em)
      SELECT $conta_nova, 'GOOGLE', $sujeito, $email, $dominio,
        CASE WHEN $rota = 'GMAIL' THEN ${DA_ADMISSAO('pessoa_id')} ELSE ${PESSOA_DO_EMAIL} END,
        CASE WHEN $rota = 'GMAIL' THEN ${DA_ADMISSAO('unidade_id')} ${env.PORTAL_REAL==='1'?"WHEN "+PESSOA_DO_EMAIL+" IS NULL THEN (SELECT unidade_id FROM ins_contatos_setor WHERE email=$email)":''} END,
        CASE WHEN $rota = 'GMAIL' THEN 'MANUAL' ${env.PORTAL_REAL==='1'?"WHEN EXISTS(SELECT 1 FROM ins_contatos_setor WHERE email=$email) THEN 'AUTOMATICA'":''} ELSE 'AUTOMATICA' END, ${INSTANTE}, ${INSTANTE}
      WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = $sujeito)`,
        `UPDATE ace_admissoes SET identidade_id = ${CONTA_DO_SUJEITO}, consumida_em = ${INSTANTE}, versao = versao + 1
      WHERE $rota = 'GMAIL' AND id = ${ADMISSAO_LIVRE}
        AND NOT EXISTS (SELECT 1 FROM ace_admissoes WHERE identidade_id = ${CONTA_DO_SUJEITO}) AND ${MARCA}`,
        `INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em, portal)
      SELECT $entidade, ${CONTA_DO_SUJEITO}, $token_hash, ${INSTANTE}, strftime('%Y-%m-%dT%H:%M:%fZ', ${INSTANTE}, '+' || $minutos || ' minutes'), ${INSTANTE}, $portal WHERE ${MARCA}`,
      ],
      escritas: [
        alteracao({ tabela: 'ace_identidades', registro: '$conta_nova', campo: 'vinculacao', operacao: 'INCLUSAO', novo: 'vinculacao', de: 'ace_identidades', condicao: 'id = $conta_nova AND $nova = 1' }),
        alteracao({ tabela: 'ace_identidades', registro: '$conta_nova', campo: 'pessoa_id', operacao: 'INCLUSAO', novo: 'pessoa_id', de: 'ace_identidades', condicao: 'id = $conta_nova AND $nova = 1 AND pessoa_id IS NOT NULL' }),
        alteracao({ tabela: 'ace_identidades', registro: '$conta_nova', campo: 'unidade_id', operacao: 'INCLUSAO', novo: 'unidade_id', de: 'ace_identidades', condicao: 'id = $conta_nova AND $nova = 1 AND unidade_id IS NOT NULL' }),
        // Gmail: a admissão usada neste batch recebe a conta.
        alteracao({ tabela: 'ace_admissoes', registro: 'id', campo: 'identidade_id', novo: 'identidade_id', de: 'ace_admissoes', condicao: `$rota = 'GMAIL' AND identidade_id = ${CONTA_DO_SUJEITO} AND consumida_em = ${INSTANTE}` }),
        // Conta Workspace que já existia e continua pendente: vincula sozinha se agora o e-mail é de uma pessoa.
        alteracao({ tabela: 'ace_identidades', registro: 'id', campo: 'pessoa_id', novo: PESSOA_DO_EMAIL, de: 'ace_identidades', condicao: `provedor = 'GOOGLE' AND sujeito = $sujeito AND $nova = 0 AND $rota = 'WORKSPACE' AND vinculacao = 'PENDENTE' AND ${PESSOA_DO_EMAIL} IS NOT NULL` }),
        alteracao({ tabela: 'ace_identidades', registro: 'id', campo: 'email_login', de: 'ace_identidades', condicao: "provedor = 'GOOGLE' AND sujeito = $sujeito AND $nova = 0 AND email_login <> $email" }),
        `UPDATE ace_identidades SET pessoa_id = CASE WHEN vinculacao = 'PENDENTE' AND $rota = 'WORKSPACE' THEN ${PESSOA_DO_EMAIL} ELSE pessoa_id END,
        vinculacao = CASE WHEN vinculacao = 'PENDENTE' AND $rota = 'WORKSPACE' AND ${PESSOA_DO_EMAIL} IS NOT NULL THEN 'AUTOMATICA' ELSE vinculacao END,
        email_login = $email, dominio_hospedado = $dominio, ultimo_acesso_em = ${INSTANTE}, versao = versao + 1
      WHERE provedor = 'GOOGLE' AND sujeito = $sujeito AND $nova = 0 AND ${MARCA}`,
      ],
    });},
    resultado: async (db, id) => (await todas(db, `SELECT s.id AS sessao, s.expira_em, s.portal, i.id AS conta, i.vinculacao, i.pessoa_id, i.unidade_id
      FROM ace_sessoes AS s JOIN ace_identidades AS i ON i.id = s.identidade_id WHERE s.id = $id`, { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.SESSAO.ENCERRAR', natureza: 'ACESSO', exige: 'CONTA_INSTITUCIONAL', entidade: 'ace_sessoes', uuids: ['sessao'], entidadeId: (d) => d.sessao,
    titular: '$entidade = $sessao',
    // S-13 (decisão de 07/12/2026): "sair de todos os lugares" encerra também
    // as outras sessões abertas da mesma conta e das outras contas da mesma
    // pessoa. Conta de setor não alcança as contas de outras pessoas.
    validar: (d) => (Object.keys(d).some((k) => !['sessao', 'todas'].includes(k)) || (d.todas !== undefined && d.todas !== true) ? { motivo: 'CAMPO_INVALIDO' } : null),
    montar: ({ dados }) => ({
      escritas: [dados.todas
        ? `UPDATE ace_sessoes SET encerrada_em = ${INSTANTE}, motivo_encerramento = 'SAIDA' WHERE encerrada_em IS NULL AND identidade_id IN (SELECT id FROM ace_identidades WHERE id = $conta OR (pessoa_id IS NOT NULL AND pessoa_id = (SELECT pessoa_id FROM ace_identidades WHERE id = $conta))) AND ${MARCA}`
        : `UPDATE ace_sessoes SET encerrada_em = ${INSTANTE}, motivo_encerramento = 'SAIDA' WHERE id = $sessao AND encerrada_em IS NULL AND ${MARCA}`],
      ...(dados.todas ? { detalheSucesso: "json_object('todas', 1)" } : {}),
    }),
  },
  {
    // Rotina: a sessão vencida já é recusada pela guarda (instante); aqui ela
    // fica encerrada com o motivo, para a contagem e a limpeza.
    codigo: 'ACE.SESSOES.EXPIRAR', natureza: 'MANUTENCAO', exige: 'SISTEMA', chamador: 'rotina', entidade: null,
    montar: () => ({
      detalheSucesso: `json_object('expiradas', (SELECT count(*) FROM ace_sessoes WHERE encerrada_em IS NULL AND expira_em <= ${INSTANTE}))`,
      escritas: [`UPDATE ace_sessoes SET encerrada_em = ${INSTANTE}, motivo_encerramento = 'EXPIRACAO' WHERE encerrada_em IS NULL AND expira_em <= ${INSTANTE} AND ${MARCA}`],
    }),
  },
  {
    // ACE-R07: vínculo manual pela equipe, a uma pessoa ou (DP-02) a uma
    // unidade (conta de setor). Trocar um vínculo existente encerra as
    // sessões da conta, como a revogação (ACE-R06).
    codigo: 'ACE.IDENTIDADE.VINCULAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_identidades', uuids: ['id', 'pessoa_id', 'unidade_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if ((d.pessoa_id ? 1 : 0) + (d.unidade_id ? 1 : 0) !== 1) return { motivo: 'CAMPO_INVALIDO', campo: 'pessoa_id' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, pessoa: dados.pessoa_id ?? null, unidade: dados.unidade_id ?? null },
      precondicao: [
        ['conta_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $entidade AND versao = $versao)'],
        ['destino_existe', 'DESTINO_INEXISTENTE', '(($pessoa IS NOT NULL AND EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $pessoa AND incorporada_por_id IS NULL)) OR ($unidade IS NOT NULL AND EXISTS (SELECT 1 FROM ins_unidades WHERE id = $unidade)))'],
      ],
      escritas: [
        alteracao({ tabela: 'ace_identidades', registro: '$entidade', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$pessoa', de: 'ace_identidades', condicao: 'id = $entidade AND pessoa_id IS NOT $pessoa' }),
        alteracao({ tabela: 'ace_identidades', registro: '$entidade', campo: 'unidade_id', anterior: 'unidade_id', novo: '$unidade', de: 'ace_identidades', condicao: 'id = $entidade AND unidade_id IS NOT $unidade' }),
        alteracao({ tabela: 'ace_identidades', registro: '$entidade', campo: 'vinculacao', anterior: 'vinculacao', novo: "'MANUAL'", de: 'ace_identidades', condicao: "id = $entidade AND vinculacao <> 'MANUAL'" }),
        encerrarSessoes("SELECT id FROM ace_identidades WHERE id = $entidade AND vinculacao <> 'PENDENTE' AND (pessoa_id IS NOT $pessoa OR unidade_id IS NOT $unidade)", 'REVOGACAO'),
        `UPDATE ace_identidades SET pessoa_id = $pessoa, unidade_id = $unidade, vinculacao = 'MANUAL', versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, unidade_id, vinculacao, versao FROM ace_identidades WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.ATRIBUICAO.CONCEDER', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_atribuicoes',
    uuids: ['id', 'pessoa_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.modulo !== 'string' || !/^[a-z]{3}$/.test(d.modulo)) return { motivo: 'CAMPO_INVALIDO', campo: 'modulo' };
      if (typeof d.perfil !== 'string' || !/^[A-Z0-9_]{3,40}$/.test(d.perfil)) return { motivo: 'CAMPO_INVALIDO', campo: 'perfil' };
      for (const c of ['inicio_em', 'fim_em']) if (d[c] !== undefined && d[c] !== null && !(typeof d[c] === 'string' && INSTANTE_ISO.test(d[c]))) return { motivo: 'CAMPO_INVALIDO', campo: c };
      if (d.observacao !== undefined && d.observacao !== null && !(typeof d.observacao === 'string' && d.observacao.length <= 200)) return { motivo: 'CAMPO_INVALIDO', campo: 'observacao' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, modulo: dados.modulo, perfil: dados.perfil, inicio: dados.inicio_em ?? null, fim: dados.fim_em ?? null, observacao: dados.observacao ?? null },
      precondicao: [
        ['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $pessoa AND incorporada_por_id IS NULL)'],
        ['perfil_ativo', 'PERFIL_INATIVO', 'EXISTS (SELECT 1 FROM ace_perfis WHERE modulo_codigo = $modulo AND codigo = $perfil AND ativo = 1)'],
        ['atribuicao_nova', 'ATRIBUICAO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $entidade)'],
        // ACE-R04: um perfil vigente por pessoa e módulo (o índice único também barra).
        ['sem_vigente_no_modulo', 'ATRIBUICAO_VIGENTE_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes WHERE pessoa_id = $pessoa AND modulo_codigo = $modulo AND revogada_em IS NULL)'],
        ['sem_autoconcessao', 'AUTOCONCESSAO_BLOQUEADA', 'NOT EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND pessoa_id IS $pessoa)'],
      ],
      escritas: [
        `INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, observacao, inicio_em, fim_em, concedida_em, concedida_por_pessoa_id)
      SELECT $entidade, $pessoa, $modulo, $perfil, $observacao, coalesce($inicio, ${INSTANTE}), $fim, ${INSTANTE}, ${ATOR} WHERE ${MARCA}`,
        alteracao({ tabela: 'ace_atribuicoes', registro: '$entidade', campo: 'perfil_codigo', operacao: 'INCLUSAO', novo: '$perfil' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, modulo_codigo, perfil_codigo, revogada_em, versao FROM ace_atribuicoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.ATRIBUICAO.REVOGAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_atribuicoes',
    uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (!MOTIVO(d.motivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, motivo_texto: dados.motivo },
      precondicao: [['vigente_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_atribuicoes WHERE id = $entidade AND versao = $versao AND revogada_em IS NULL)']],
      escritas: [
        alteracao({ tabela: 'ace_atribuicoes', registro: '$entidade', campo: 'revogada_em', novo: INSTANTE }),
        // Texto livre (DP-21): a marca da mudança, sem o texto.
        alteracao({ tabela: 'ace_atribuicoes', registro: '$entidade', campo: 'motivo_revogacao', novo: '$motivo_texto' }),
        `UPDATE ace_atribuicoes SET revogada_em = ${INSTANTE}, revogada_por_pessoa_id = ${ATOR}, motivo_revogacao = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        // ACE-R06: as sessões das contas da pessoa (ou da conta de setor) que tinha o perfil.
        encerrarSessoes(`SELECT i.id FROM ace_identidades AS i JOIN ace_atribuicoes AS a ON a.id = $entidade
          WHERE (a.pessoa_id IS NOT NULL AND i.pessoa_id = a.pessoa_id) OR (a.unidade_id IS NOT NULL AND i.unidade_id = a.unidade_id)`, 'REVOGACAO'),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, revogada_em, versao FROM ace_atribuicoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'ACE.IDENTIDADE.BLOQUEAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_identidades',
    uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (typeof d.bloquear !== 'boolean') return { motivo: 'CAMPO_INVALIDO', campo: 'bloquear' };
      if (d.bloquear && !MOTIVO(d.motivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, motivo_texto: dados.bloquear ? dados.motivo : null, bloquear: dados.bloquear ? 1 : 0 },
      precondicao: [['conta_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_identidades WHERE id = $entidade AND versao = $versao)']],
      escritas: [
        alteracao({ tabela: 'ace_identidades', registro: '$entidade', campo: 'bloqueada_em', novo: `CASE WHEN $bloquear = 1 THEN ${INSTANTE} END` }),
        `UPDATE ace_identidades SET bloqueada_em = CASE WHEN $bloquear = 1 THEN ${INSTANTE} END, bloqueio_motivo = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        encerrarSessoes('SELECT $entidade WHERE $bloquear = 1', 'BLOQUEIO'),
      ],
    }),
  },
  {
    // Mandato 12 (D-048): admissão de uma conta @gmail.com. A equipe informa
    // o e-mail verificado (o sujeito ainda é desconhecido) e o vínculo que a
    // conta terá no primeiro acesso. Nada de privilégio sai daqui: perfis
    // continuam por ACE.ATRIBUICAO.CONCEDER, e a conta de setor só lê (DP-02).
    codigo: 'ACE.ADMISSAO.CONCEDER', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_admissoes', uuids: ['id', 'pessoa_id', 'unidade_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.email !== 'string' || d.email !== d.email.trim().toLowerCase() || !EMAIL_GMAIL.test(d.email)) return { motivo: 'CAMPO_INVALIDO', campo: 'email' };
      if ((d.pessoa_id ? 1 : 0) + (d.unidade_id ? 1 : 0) !== 1) return { motivo: 'CAMPO_INVALIDO', campo: 'pessoa_id' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { email: dados.email, pessoa: dados.pessoa_id ?? null, unidade: dados.unidade_id ?? null },
      precondicao: [
        ['admissao_nova', 'ADMISSAO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_admissoes WHERE id = $entidade)'],
        ['destino_existe', 'DESTINO_INEXISTENTE', '(($pessoa IS NOT NULL AND EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $pessoa AND incorporada_por_id IS NULL)) OR ($unidade IS NOT NULL AND EXISTS (SELECT 1 FROM ins_unidades WHERE id = $unidade)))'],
        ['sem_admissao_vigente', 'ADMISSAO_VIGENTE_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ace_admissoes WHERE email = $email AND revogada_em IS NULL)'],
        // A conta que já entrou com esse e-mail segue pelo bloqueio e pelo vínculo.
        ['sem_conta_do_email', 'CONTA_JA_EXISTE', 'NOT EXISTS (SELECT 1 FROM ace_identidades WHERE email_login = $email)'],
      ],
      escritas: [
        `INSERT INTO ace_admissoes (id, email, pessoa_id, unidade_id, admitida_em, admitida_por_pessoa_id)
      SELECT $entidade, $email, $pessoa, $unidade, ${INSTANTE}, ${ATOR} WHERE ${MARCA}`,
        alteracao({ tabela: 'ace_admissoes', registro: '$entidade', campo: 'email', operacao: 'INCLUSAO', novo: '$email' }),
        alteracao({ tabela: 'ace_admissoes', registro: '$entidade', campo: 'pessoa_id', operacao: 'INCLUSAO', novo: '$pessoa', condicao: '$pessoa IS NOT NULL' }),
        alteracao({ tabela: 'ace_admissoes', registro: '$entidade', campo: 'unidade_id', operacao: 'INCLUSAO', novo: '$unidade', condicao: '$unidade IS NOT NULL' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, unidade_id, identidade_id, revogada_em, versao FROM ace_admissoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    // Revoga a admissão. Ainda sem uso, ninguém mais entra por ela; já usada,
    // a conta é bloqueada e as sessões dela se encerram no mesmo batch, pelo
    // bloqueio que já existe (ACE-R06): a guarda de toda operação passa a
    // recusar CONTA_BLOQUEADA, inclusive a que estava entre a checagem prévia
    // e o batch. Readmitir uma conta que já entrou é desbloqueá-la
    // (ACE.IDENTIDADE.BLOQUEAR).
    codigo: 'ACE.ADMISSAO.REVOGAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ace_admissoes', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      if (!MOTIVO(d.motivo)) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { versao: dados.versao, motivo_texto: dados.motivo },
      precondicao: [['vigente_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM ace_admissoes WHERE id = $entidade AND versao = $versao AND revogada_em IS NULL)']],
      escritas: [
        alteracao({ tabela: 'ace_admissoes', registro: '$entidade', campo: 'revogada_em', novo: INSTANTE }),
        // Texto livre (DP-21): a marca da mudança, sem o texto.
        alteracao({ tabela: 'ace_admissoes', registro: '$entidade', campo: 'motivo_revogacao', novo: '$motivo_texto' }),
        alteracao({ tabela: 'ace_identidades', registro: 'i.id', campo: 'bloqueada_em', novo: INSTANTE, de: 'ace_identidades AS i JOIN ace_admissoes AS a ON a.identidade_id = i.id', condicao: 'a.id = $entidade AND i.bloqueada_em IS NULL' }),
        `UPDATE ace_identidades SET bloqueada_em = ${INSTANTE}, bloqueio_motivo = 'Admissão revogada.', versao = versao + 1
      WHERE id = (SELECT identidade_id FROM ace_admissoes WHERE id = $entidade) AND bloqueada_em IS NULL AND ${MARCA}`,
        encerrarSessoes('SELECT identidade_id FROM ace_admissoes WHERE id = $entidade AND identidade_id IS NOT NULL', 'BLOQUEIO'),
        `UPDATE ace_admissoes SET revogada_em = ${INSTANTE}, revogada_por_pessoa_id = ${ATOR}, motivo_revogacao = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, identidade_id, revogada_em, versao FROM ace_admissoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// DP-26: reação do ace à incorporação (pes.PESSOA_INCORPORADA). $entidade é
// o cadastro incorporado e $fica o que fica.
export const reacoes = [
  {
    fato: 'pes.PESSOA_INCORPORADA',
    conflitos: [['sem_atribuicao_vigente_duplicada', 'ATRIBUICAO_VIGENTE_DUPLICADA', 'NOT EXISTS (SELECT 1 FROM ace_atribuicoes AS a JOIN ace_atribuicoes AS b ON b.modulo_codigo = a.modulo_codigo AND b.pessoa_id = $fica AND b.revogada_em IS NULL WHERE a.pessoa_id = $entidade AND a.revogada_em IS NULL)']],
    instrucoes: () => [
      alteracao({ tabela: 'ace_identidades', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'ace_identidades', condicao: 'pessoa_id = $entidade' }),
      `UPDATE ace_identidades SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
      alteracao({ tabela: 'ace_atribuicoes', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'ace_atribuicoes', condicao: 'pessoa_id = $entidade AND revogada_em IS NULL' }),
      `UPDATE ace_atribuicoes SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND revogada_em IS NULL AND ${MARCA}`,
      // Mandato 12: a admissão ainda não usada passa ao cadastro que fica; a
      // usada já está na conta, que a instrução acima moveu.
      alteracao({ tabela: 'ace_admissoes', registro: 'id', campo: 'pessoa_id', anterior: 'pessoa_id', novo: '$fica', de: 'ace_admissoes', condicao: 'pessoa_id = $entidade AND identidade_id IS NULL AND revogada_em IS NULL' }),
      `UPDATE ace_admissoes SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND identidade_id IS NULL AND revogada_em IS NULL AND ${MARCA}`,
    ],
  },
];

// ---- Sessão (leituras e o último uso; sem evento) ----
// A sessão pelo resumo do token do cookie, em qualquer situação: a checagem
// prévia e a guarda decidem se ela vale (encerrada, expirada, conta bloqueada).
export async function sessaoPeloToken(db, tokenHash) {
  return (await primeira(db, `SELECT s.id AS sessao, s.identidade_id AS conta, s.portal, s.expira_em, s.encerrada_em, s.ultimo_uso_em, i.bloqueada_em, i.vinculacao, i.pessoa_id, i.unidade_id
    FROM ace_sessoes AS s JOIN ace_identidades AS i ON i.id = s.identidade_id WHERE s.token_hash = $h`, { h: tokenHash })).linha;
}
export async function contaDoSujeito(db, sujeito) {
  return (await primeira(db, `SELECT id, bloqueada_em FROM ace_identidades WHERE provedor = 'GOOGLE' AND sujeito = $sujeito`, { sujeito })).linha;
}
// O último uso é gravado no máximo uma vez a cada `minutos` (parâmetro do
// ambiente), com a hora do Worker: é informativo e não decide nada.
export async function tocarSessao(db, sessao, agora, minutos) {
  return lote(db, [[`UPDATE ace_sessoes SET ultimo_uso_em = $agora WHERE id = $sessao AND encerrada_em IS NULL AND ultimo_uso_em < strftime('%Y-%m-%dT%H:%M:%fZ', $agora, '-' || $minutos || ' minutes')`, { agora, sessao, minutos }]]);
}
// Login recusado antes de existir conta (token assinado pelo Google, mas
// recusado): só o motivo, o portal e o domínio na recusa por domínio.
export async function registrarEntradaRecusada(db, { portal, motivo, dominio }) {
  return lote(db, [[`INSERT INTO ace_entradas_recusadas (recebido_em, portal, motivo_codigo, dominio_hospedado) VALUES (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), $portal, $motivo, $dominio)`,
    { portal, motivo, dominio: motivo === 'DOMINIO_NAO_PERMITIDO' ? dominio ?? null : null }]]);
}
export async function haSessoesVencidas(db, agora) {
  return (await primeira(db, 'SELECT EXISTS (SELECT 1 FROM ace_sessoes WHERE encerrada_em IS NULL AND expira_em <= $agora) AS ha', { agora })).linha.ha === 1;
}

// A proteção do mestre não concede acesso; mantém as atribuições explícitas.

for(const op of operacoes){
 const montar=op.montar;
 if(!['ACE.IDENTIDADE.VINCULAR','ACE.IDENTIDADE.BLOQUEAR','ACE.ATRIBUICAO.REVOGAR'].includes(op.codigo))continue;
 op.montar=ctx=>{const m=montar(ctx);const sql=op.codigo==='ACE.IDENTIDADE.VINCULAR'
  ? "NOT EXISTS(SELECT 1 FROM ace_mestres WHERE identidade_id=$entidade AND (pessoa_id IS NOT $pessoa OR $unidade IS NOT NULL))"
  :op.codigo==='ACE.IDENTIDADE.BLOQUEAR'
  ? "($bloquear=0 OR NOT EXISTS(SELECT 1 FROM ace_mestres WHERE identidade_id=$entidade))"
  :"NOT EXISTS(SELECT 1 FROM ace_atribuicoes AS a JOIN ace_mestres AS m ON m.pessoa_id=a.pessoa_id WHERE a.id=$entidade AND a.perfil_codigo='ADMINISTRADOR')";
  return {...m,precondicao:[...(m.precondicao??[]),['mestre_preservado','MESTRE_PROTEGIDO',sql]]};
 };
}

const MODULOS=['pes','trt','gh','apr','fin'];
const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const operacoesPerfis=[
 {codigo:'ACE.PERFIS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'pes_pessoas',uuids:['id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
  montar:()=>({escritas:[],leituras:[`SELECT json_object('mestre',${mestre('$entidade')},'colaborador',${colaborador('$entidade')},
   'modulos',(SELECT json_group_array(json_object('codigo',m.codigo,'nome',m.nome,'implementado',EXISTS(SELECT 1 FROM ace_operacoes WHERE modulo_codigo=m.codigo AND ativa=1 AND exige='PERFIL'),'perfis',(SELECT json_group_array(json_object('codigo',codigo,'nome',nome)) FROM ace_perfis WHERE modulo_codigo=m.codigo AND ativo=1))) FROM sis_modulos AS m WHERE m.codigo IN ('pes','trt','gh','apr','fin')),
   'atribuicoes',(SELECT json_group_array(json_object('id',id,'modulo',modulo_codigo,'perfil',perfil_codigo,'escopo_unidade_id',escopo_unidade_id,'versao',versao)) FROM ace_atribuicoes WHERE pessoa_id=$entidade AND revogada_em IS NULL),
   'identidades',(SELECT json_group_array(json_object('id',id,'email',email_login,'vinculacao',vinculacao,'bloqueada',bloqueada_em IS NOT NULL,'versao',versao)) FROM ace_identidades WHERE pessoa_id=$entidade)) AS dados WHERE ${MARCA}`]}),resultado:parse},
 {codigo:'ACE.PERFIL.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'pes_pessoas',uuids:['id','atribuicao_nova_id','atribuicao_anterior_id','escopo_unidade_id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
  validar(d){if(Object.keys(d).some(k=>!['id','modulo','perfil','escopo_unidade_id','versao','atribuicao_nova_id','atribuicao_anterior_id'].includes(k))||!MODULOS.includes(d.modulo)||!Number.isInteger(d.versao)||d.versao<0||!ehUuid(d.atribuicao_nova_id)||!(d.perfil===null||typeof d.perfil==='string'&&/^[A-Z_]{3,40}$/.test(d.perfil)))return{motivo:'CAMPO_INVALIDO'};return null;},
  montar:({dados:d})=>({params:{modulo:d.modulo,perfil:d.perfil,escopo_novo:d.perfil===null?null:(d.escopo_unidade_id??null),versao:d.versao,nova:d.atribuicao_nova_id,anterior:d.atribuicao_anterior_id??null},
   precondicao:[portalEquipe,
    ['pessoa_colaboradora','VINCULO_DE_EQUIPE_OBRIGATORIO',colaborador('$entidade')],
    ['versao','VERSAO_SUPERADA',"(($versao=0 AND $anterior IS NULL AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=$entidade AND modulo_codigo=$modulo AND revogada_em IS NULL)) OR EXISTS(SELECT 1 FROM ace_atribuicoes WHERE id=$anterior AND pessoa_id=$entidade AND modulo_codigo=$modulo AND revogada_em IS NULL AND versao=$versao))"],
    ['perfil_valido','PERFIL_INATIVO',"($perfil IS NULL OR EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo=$modulo AND codigo=$perfil AND ativo=1))"],
    ['escopo_valido','ESCOPO_INVALIDO',"($escopo_novo IS NULL OR EXISTS(SELECT 1 FROM ins_unidades WHERE id=$escopo_novo AND encerrada_em IS NULL)) AND ($modulo<>'pes' OR $perfil<>'ADMINISTRADOR' OR $escopo_novo IS NULL) AND ($modulo<>'trt' OR $escopo_novo IS NULL) AND ($perfil IS NULL OR $perfil NOT IN ('DEPARTAMENTO','DOCENTE') OR ($escopo_novo IS NOT NULL AND EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=$entidade AND unidade_id=$escopo_novo AND tipo_codigo IN ('DOCENTE','SERVIDOR') AND encerrado_em IS NULL)))"],
    ['mestre_preservado','MESTRE_PROTEGIDO',`(NOT ${mestre('$entidade')} OR ($perfil IS NOT NULL AND $perfil='ADMINISTRADOR' AND $escopo_novo IS NULL))`],
    ['id_novo','ATRIBUICAO_EXISTENTE','NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE id=$nova)']
   ],escritas:[
    alteracao({tabela:'ace_atribuicoes',registro:'id',campo:'revogada_em',novo:INSTANTE,de:'ace_atribuicoes',condicao:'pessoa_id=$entidade AND modulo_codigo=$modulo AND revogada_em IS NULL'}),
    `UPDATE ace_atribuicoes SET revogada_em=${INSTANTE},revogada_por_pessoa_id=${ATOR},motivo_revogacao='Configuração de acesso atualizada pela administração mestre.',versao=versao+1 WHERE pessoa_id=$entidade AND modulo_codigo=$modulo AND revogada_em IS NULL AND ${MARCA}`,
    `INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,escopo_unidade_id,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT $nova,$entidade,$modulo,$perfil,$escopo_novo,${INSTANTE},${INSTANTE},${ATOR} WHERE $perfil IS NOT NULL AND ${MARCA}`,
    alteracao({tabela:'ace_atribuicoes',registro:'$nova',campo:'perfil_codigo',operacao:'INCLUSAO',novo:'$perfil',condicao:'$perfil IS NOT NULL'}),
    `UPDATE ace_sessoes SET encerrada_em=${INSTANTE},motivo_encerramento='REVOGACAO' WHERE encerrada_em IS NULL AND portal='EQUIPE' AND identidade_id IN(SELECT id FROM ace_identidades WHERE pessoa_id=$entidade) AND NOT ${mestre('$entidade')} AND ${MARCA}`
   ],leituras:[`SELECT json_object('salvo',1,'sessao_revogada',NOT ${mestre('$entidade')}) AS dados WHERE ${MARCA}`]}),resultado:parse}
];

operacoes.push(...operacoesPerfis);

// Roda antes de gravar os contatos novos: emailUsp/emailAlternativo ainda são
// os antigos. Quando algum contato muda, perde o acesso só a conta cujo login
// não é mais nenhum dos contatos atuais; trocar o USP não derruba o alternativo
// que continua igual (auditoria de 30/11/2026, A1).
export function acessosAposTrocaEmail(){
 const alterado=`((${emailUsp('$entidade')}) IS NOT $email OR (${emailAlternativo('$entidade')}) IS NOT $alt)`;
 const foraDosContatos='email_login IS NOT $email AND email_login IS NOT $alt';
 return [
`UPDATE ace_sessoes SET encerrada_em=${INSTANTE},motivo_encerramento='REVOGACAO' WHERE encerrada_em IS NULL AND identidade_id IN (SELECT id FROM ace_identidades WHERE pessoa_id=$entidade AND ${foraDosContatos}) AND $versao>0 AND ${alterado} AND ${MARCA}`,
`UPDATE ace_identidades SET bloqueada_em=${INSTANTE},bloqueio_motivo='E-mail de acesso alterado pela administração.',versao=versao+1 WHERE pessoa_id=$entidade AND bloqueada_em IS NULL AND ${foraDosContatos} AND $versao>0 AND ${alterado} AND ${MARCA}`
];}

export function acessosAposRetirarVinculo(pessoa='$entidade',extra='1'){return [
`UPDATE ace_atribuicoes SET revogada_em=${INSTANTE},revogada_por_pessoa_id=${ATOR},motivo_revogacao='Pessoa sem vínculo ativo de servidor ou docente.',versao=versao+1 WHERE pessoa_id=${pessoa} AND revogada_em IS NULL AND NOT ${colaborador(pessoa)} AND (${extra}) AND ${MARCA}`,
`UPDATE ace_sessoes SET encerrada_em=${INSTANTE},motivo_encerramento='REVOGACAO' WHERE encerrada_em IS NULL AND portal='EQUIPE' AND identidade_id IN(SELECT id FROM ace_identidades WHERE pessoa_id=${pessoa}) AND NOT ${colaborador(pessoa)} AND (${extra}) AND ${MARCA}`
];}

// Metadados da própria conta para o cabeçalho. O alvo vem exclusivamente
// da sessão resolvida pelo Worker; não aceita pessoa/identidade do cliente.
export async function contaDaPropriaSessao(db,sessao,conta,portal,agora,real=false,cargo=false){
 const r=await primeira(db,`SELECT json_object('referencia',i.id,'nome',coalesce(p.nome,u.nome,i.email_login),'email',i.email_login,'numero_usp',p.numero_usp,'portal',s.portal,
  'portal_acl',${real?1:0},'menus',${real?menusDaContaSql():"json('{}')"},'ensaio',${real&&portal==='ALUNO'?1:0},'confirmada',i.vinculacao='MANUAL','mestre',EXISTS(SELECT 1 FROM ace_mestres WHERE identidade_id=i.id AND pessoa_id=i.pessoa_id),
  'vinculos',(SELECT json_group_array(json_object('tipo',v.tipo_codigo,'cargo',v.cargo,'setor',un.sigla,'setor_nome',un.nome)) FROM pes_vinculos AS v LEFT JOIN ins_unidades AS un ON un.id=v.unidade_id WHERE v.pessoa_id=i.pessoa_id AND v.encerrado_em IS NULL AND (($portal='ALUNO' AND v.tipo_codigo='ALUNO') OR ($portal='EQUIPE' AND v.tipo_codigo IN ('SERVIDOR','DOCENTE')))),
  'acessos',(SELECT json_group_array(json_object('modulo',a.modulo_codigo,'nome',m.nome,'perfil',pf.nome,'setor',un.sigla)) FROM ace_atribuicoes AS a JOIN ace_perfis AS pf ON pf.modulo_codigo=a.modulo_codigo AND pf.codigo=a.perfil_codigo JOIN sis_modulos AS m ON m.codigo=a.modulo_codigo LEFT JOIN ins_unidades AS un ON un.id=coalesce(a.escopo_unidade_id,a.unidade_id) WHERE $portal='EQUIPE' AND i.vinculacao='MANUAL' AND (a.pessoa_id=i.pessoa_id OR a.unidade_id=i.unidade_id) AND a.revogada_em IS NULL AND pf.ativo=1 AND a.inicio_em<=$agora AND (a.fim_em IS NULL OR $agora<a.fim_em))) AS dados
 FROM ace_sessoes AS s JOIN ace_identidades AS i ON i.id=s.identidade_id LEFT JOIN pes_pessoas AS p ON p.id=i.pessoa_id LEFT JOIN ins_unidades AS u ON u.id=i.unidade_id
 WHERE s.id=$sessao AND i.id=$conta AND s.portal=$portal AND s.encerrada_em IS NULL AND s.expira_em>$agora AND i.bloqueada_em IS NULL AND (p.id IS NULL OR p.incorporada_por_id IS NULL)`,{sessao,conta,portal,agora});
 if(!r.linha)return null;
 // Chamados, etapa 1B: o cargo em exercício abre os menus do setor.
 const dados=JSON.parse(r.linha.dados);
 return cargo&&real&&portal==='EQUIPE'?comMenusDoCargo(dados,(await todas(db,menusDoCargoSql('$agora'),{conta,agora})).linhas.map(x=>x.menu)):dados;
}

// Acesso ao portal: somente o mestre configura pessoa ou setor.
const alvoPortal=d=>({pessoa:d.tipo==='PESSOA'?d.id:null,unidade:d.tipo==='SETOR'?d.id:null});
const alvoConf='pessoa_id IS $pessoa AND unidade_id IS $unidade';
const configuracaoPortalSql=()=>`SELECT json_object('tipo',CASE WHEN $pessoa IS NULL THEN 'SETOR' ELSE 'PESSOA' END,'id',$entidade,
 'nome',coalesce((SELECT nome FROM pes_pessoas WHERE id=$pessoa),(SELECT nome FROM ins_unidades WHERE id=$unidade)),
 'mestre',EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=$pessoa),'colaborador',($unidade IS NOT NULL OR ${colaborador('$pessoa')}),
 'versao',coalesce((SELECT versao FROM ace_portal_acessos WHERE ${alvoConf}),0),
 'regras',json(coalesce((SELECT regras_json FROM ace_portal_acessos WHERE ${alvoConf}),'{}')),
 'herdadas',(SELECT json_group_array(json_object('setor',u.sigla,'regras',json(a.regras_json))) FROM pes_vinculos AS v JOIN ins_unidades AS u ON u.id=v.unidade_id JOIN ace_portal_acessos AS a ON a.unidade_id=v.unidade_id WHERE v.pessoa_id=$pessoa AND v.encerrado_em IS NULL AND v.tipo_codigo IN ('SERVIDOR','DOCENTE')),
 'identidades',(SELECT json_group_array(json_object('id',id,'email',email_login,'vinculacao',vinculacao,'bloqueada',bloqueada_em IS NOT NULL,'versao',versao)) FROM ace_identidades WHERE ($pessoa IS NOT NULL AND pessoa_id=$pessoa) OR ($unidade IS NOT NULL AND unidade_id=$unidade)),
 'contatos',(SELECT json_group_array(email) FROM ins_contatos_setor WHERE unidade_id=$unidade)) AS dados WHERE ${MARCA}`;
const validarAlvo=d=>!['PESSOA','SETOR'].includes(d.tipo)?{motivo:'CAMPO_INVALIDO'}:null;
operacoes.push({codigo:'ACE.PORTAL.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'ace_portal_acessos',uuids:['id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
 validar:validarAlvo,montar:({dados:d})=>({params:alvoPortal(d),escritas:[],leituras:[configuracaoPortalSql()]}),resultado:parse});
operacoes.push({codigo:'ACE.PORTAL.CONFIGURAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ace_portal_acessos',uuids:['id','config_nova_id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
 validar(d){if(validarAlvo(d)||Object.keys(d).some(k=>!['id','tipo','config_nova_id','versao','regras'].includes(k))||!ehUuid(d.config_nova_id)||!Number.isInteger(d.versao)||d.versao<0||!validarRegrasPortal(d.regras))return{motivo:'CAMPO_INVALIDO'};return null;},
 montar:({dados:d,env,extras})=>{
  const params={...alvoPortal(d),config_nova:d.config_nova_id,versao:d.versao,regras:JSON.stringify(Object.fromEntries(Object.entries(d.regras).sort()))};
  const escritas=[
   `INSERT INTO ace_portal_acessos(id,pessoa_id,unidade_id,regras_json,atualizada_em,atualizada_por_pessoa_id) SELECT $config_nova,$pessoa,$unidade,$regras,${INSTANTE},${ATOR} WHERE $versao=0 AND ${MARCA}`,
   `UPDATE ace_portal_acessos SET regras_json=$regras,versao=versao+1,atualizada_em=${INSTANTE},atualizada_por_pessoa_id=${ATOR} WHERE ${alvoConf} AND $versao>0 AND ${MARCA}`,
   alteracao({tabela:'ace_portal_acessos',registro:'(SELECT id FROM ace_portal_acessos WHERE '+alvoConf+')',campo:'regras_json',novo:'$regras'})
  ];
  const nivelMenu=chave=>`coalesce(json_extract($regras,'$."${chave}"'),-1)`;
  const menuLigado=chave=>`${nivelMenu(chave)}>=1`;
  for(const mod of [...new Set(MENUS_PORTAL.map(m=>m.modulo))].filter(mod=>mod!=='busp')){
   const algum=`(${MENUS_PORTAL.filter(m=>m.modulo===mod).map(m=>menuLigado(m.id)).join(' OR ')})`;
   params['acesso_'+mod]=crypto.randomUUID();
   escritas.push(`UPDATE ace_atribuicoes SET revogada_em=${INSTANTE},revogada_por_pessoa_id=${ATOR},motivo_revogacao='Permissão retirada pelo administrador.',versao=versao+1 WHERE ${alvoConf} AND modulo_codigo='${mod}' AND perfil_codigo='PORTAL_GERENCIADO' AND revogada_em IS NULL AND NOT ${algum} AND ${MARCA}`);
   escritas.push(`INSERT INTO ace_atribuicoes(id,pessoa_id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT $acesso_${mod},$pessoa,$unidade,'${mod}','PORTAL_GERENCIADO',${INSTANTE},${INSTANTE},${ATOR} WHERE ${algum} AND EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo='${mod}' AND codigo='PORTAL_GERENCIADO') AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE ${alvoConf} AND modulo_codigo='${mod}' AND revogada_em IS NULL) AND ${MARCA}`);
  }
  params.acesso_busp_grad=crypto.randomUUID();params.acesso_busp_cont=crypto.randomUUID();
  const sai=perfil=>`(perfil_codigo='${perfil}' AND NOT ${menuLigado(perfil==='GRADUACAO'?'gerenciador-busp':'painel-financeiro')})`;
  const restante=mantido=>`EXISTS(SELECT 1 FROM ace_atribuicoes WHERE ${alvoConf} AND modulo_codigo='busp' AND revogada_em IS NULL AND perfil_codigo<>'${mantido}' AND NOT ${sai('GRADUACAO')} AND NOT ${sai('CONTABILIDADE')})`;
  escritas.push(`UPDATE ace_atribuicoes SET revogada_em=${INSTANTE},revogada_por_pessoa_id=${ATOR},motivo_revogacao='Permissão retirada pelo administrador.',versao=versao+1 WHERE ${alvoConf} AND modulo_codigo='busp' AND perfil_codigo='GRADUACAO' AND revogada_em IS NULL AND NOT ${menuLigado('gerenciador-busp')} AND ${MARCA}`);
  escritas.push(`UPDATE ace_atribuicoes SET revogada_em=${INSTANTE},revogada_por_pessoa_id=${ATOR},motivo_revogacao='Permissão retirada pelo administrador.',versao=versao+1 WHERE ${alvoConf} AND modulo_codigo='busp' AND perfil_codigo='CONTABILIDADE' AND revogada_em IS NULL AND NOT ${menuLigado('painel-financeiro')} AND ${MARCA}`);
  escritas.push(`INSERT INTO ace_atribuicoes(id,pessoa_id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT $acesso_busp_grad,$pessoa,$unidade,'busp','GRADUACAO',${INSTANTE},${INSTANTE},${ATOR} WHERE ${menuLigado('gerenciador-busp')} AND EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo='busp' AND codigo='GRADUACAO') AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE ${alvoConf} AND modulo_codigo='busp' AND revogada_em IS NULL) AND ${MARCA}`);
  escritas.push(`INSERT INTO ace_atribuicoes(id,pessoa_id,unidade_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT $acesso_busp_cont,$pessoa,$unidade,'busp','CONTABILIDADE',${INSTANTE},${INSTANTE},${ATOR} WHERE ${menuLigado('painel-financeiro')} AND EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo='busp' AND codigo='CONTABILIDADE') AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE ${alvoConf} AND modulo_codigo='busp' AND revogada_em IS NULL) AND ${MARCA}`);
  escritas.push(`UPDATE ace_sessoes SET encerrada_em=${INSTANTE},motivo_encerramento='REVOGACAO' WHERE portal='EQUIPE' AND encerrada_em IS NULL AND identidade_id IN(SELECT i.id FROM ace_identidades AS i WHERE NOT EXISTS(SELECT 1 FROM ace_mestres WHERE identidade_id=i.id) AND (($pessoa IS NOT NULL AND i.pessoa_id=$pessoa) OR ($unidade IS NOT NULL AND (i.unidade_id=$unidade OR EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=i.pessoa_id AND v.unidade_id=$unidade AND v.encerrado_em IS NULL AND v.tipo_codigo IN ('SERVIDOR','DOCENTE')))))) AND ${MARCA}`);
  return {params,precondicao:[portalEquipe,
   ['busp_menus_exclusivos','PERFIL_JA_VIGENTE',`NOT (${menuLigado('painel-financeiro')} AND ${menuLigado('gerenciador-busp')})`],
   ['busp_contabilidade','PERFIL_JA_VIGENTE',`NOT (${menuLigado('painel-financeiro')} AND ${restante('CONTABILIDADE')})`],
   ['busp_graduacao','PERFIL_JA_VIGENTE',`NOT (${menuLigado('gerenciador-busp')} AND ${restante('GRADUACAO')})`],
   ['mestre_preservado','MESTRE_PROTEGIDO',"NOT EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=$pessoa)"],
   // Outro módulo pode recusar as regras propostas (o ate, por cargo do outro
   // lado do BUSP). Reação com ligada só entra com a chave dela ligada.
   ...reacoesDe('ace.PORTAL_CONFIGURANDO',extras).filter(r=>!r.ligada||r.ligada(env)).flatMap(r=>r.conflitos??[]),
   ['alvo','DESTINO_INEXISTENTE',`(($pessoa IS NOT NULL AND ${colaborador('$pessoa')}) OR ($unidade IS NOT NULL AND EXISTS(SELECT 1 FROM ins_unidades WHERE id=$unidade AND encerrada_em IS NULL)))`],
   ['versao','VERSAO_SUPERADA',`(($versao=0 AND NOT EXISTS(SELECT 1 FROM ace_portal_acessos WHERE ${alvoConf})) OR EXISTS(SELECT 1 FROM ace_portal_acessos WHERE ${alvoConf} AND versao=$versao))`]
  ],escritas,leituras:[configuracaoPortalSql()]};
 },resultado:parse});

// Áreas de permissão (pedido do Caio em 09/12/2026): agrupam as permissões
// na ficha de Pessoas. Só apresentação: nenhuma escrita aqui concede ou
// retira acesso; a matriz continua em ace_portal_acessos. Somente o mestre.
export const MENUS_EM_AREA=new Set(MENUS_PORTAL.filter(m=>!['painel-servidores','auditoria'].includes(m.id)).map(m=>m.id));
const NOME_AREA=n=>typeof n==='string'&&n===n.trim()&&n.length>=2&&n.length<=80&&!/[\u0000-\u001f\u007f]/.test(n);
const areasSql=()=>`SELECT json_object('areas',(SELECT json_group_array(json_object('id',a.id,'nome',a.nome,'ordem',a.ordem,'versao',a.versao,'menus',(SELECT json_group_array(menu_id) FROM (SELECT menu_id FROM ace_areas_permissao_menus WHERE area_id=a.id ORDER BY ordem,menu_id)))) FROM (SELECT id,nome,ordem,versao FROM ace_areas_permissao WHERE excluida_em IS NULL ORDER BY ordem,nome) AS a)) AS dados WHERE ${MARCA}`;
const ESCOPO_AREAS=`${EQUIPE_SQL} AND ${MESTRE_ATOR}`;
const areaVigente="EXISTS(SELECT 1 FROM ace_areas_permissao WHERE id=$entidade AND versao=$versao AND excluida_em IS NULL)";
operacoes.push(
 {codigo:'ACE.AREAS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'ace_areas_permissao',entidadeId:()=>null,escopo:ESCOPO_AREAS,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:()=>({params:{},escritas:[],leituras:[areasSql()]}),resultado:parse},
 {codigo:'ACE.AREA.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ace_areas_permissao',uuids:['id'],entidadeId:d=>d.id,escopo:ESCOPO_AREAS,
  validar(d){
   if(Object.keys(d).some(k=>!['id','versao','nome','menus'].includes(k))||!Number.isInteger(d.versao)||d.versao<0)return{motivo:'CAMPO_INVALIDO'};
   if(!NOME_AREA(d.nome))return{motivo:'AREA_NOME_INVALIDO',campo:'nome'};
   if(!Array.isArray(d.menus)||d.menus.length>MENUS_EM_AREA.size||new Set(d.menus).size!==d.menus.length||d.menus.some(m=>!MENUS_EM_AREA.has(m)))return{motivo:'CAMPO_INVALIDO',campo:'menus'};
   return null;
  },
  montar:({dados:d})=>({params:{nome:d.nome,versao:d.versao,menus:JSON.stringify(d.menus)},
   precondicao:[portalEquipe,
    ['versao','VERSAO_SUPERADA',`(($versao=0 AND NOT EXISTS(SELECT 1 FROM ace_areas_permissao WHERE id=$entidade)) OR ${areaVigente})`],
    ['nome_livre','AREA_NOME_EM_USO',"NOT EXISTS(SELECT 1 FROM ace_areas_permissao WHERE lower(nome)=lower($nome) AND excluida_em IS NULL AND id<>$entidade)"]],
   escritas:[
    `INSERT INTO ace_areas_permissao(id,nome,ordem,criada_em,atualizada_em) SELECT $entidade,$nome,coalesce((SELECT max(ordem)+1 FROM ace_areas_permissao WHERE excluida_em IS NULL),0),${INSTANTE},${INSTANTE} WHERE $versao=0 AND ${MARCA}`,
    alteracao({tabela:'ace_areas_permissao',registro:'$entidade',campo:'nome',operacao:'INCLUSAO',novo:'$nome',condicao:'$versao=0'}),
    alteracao({tabela:'ace_areas_permissao',registro:'id',campo:'nome',anterior:'nome',novo:'$nome',de:'ace_areas_permissao',condicao:'id=$entidade AND $versao>0 AND nome<>$nome'}),
    `UPDATE ace_areas_permissao SET nome=$nome,atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND $versao>0 AND ${MARCA}`,
    alteracao({tabela:'ace_areas_permissao_menus',registro:'menu_id',campo:'area_id',anterior:'area_id',novo:'NULL',de:'ace_areas_permissao_menus',condicao:"area_id=$entidade AND menu_id NOT IN (SELECT value FROM json_each($menus))"}),
    `UPDATE ace_areas_permissao_menus SET area_id=NULL,atualizada_em=${INSTANTE} WHERE area_id=$entidade AND menu_id NOT IN (SELECT value FROM json_each($menus)) AND ${MARCA}`,
    alteracao({tabela:'ace_areas_permissao_menus',registro:'j.value',campo:'area_id',anterior:'m.area_id',novo:'$entidade',de:'json_each($menus) AS j LEFT JOIN ace_areas_permissao_menus AS m ON m.menu_id=j.value',condicao:'m.area_id IS NOT $entidade'}),
    `INSERT INTO ace_areas_permissao_menus(menu_id,area_id,ordem,atualizada_em) SELECT value,$entidade,key,${INSTANTE} FROM json_each($menus) WHERE ${MARCA} ON CONFLICT(menu_id) DO UPDATE SET area_id=excluded.area_id,ordem=excluded.ordem,atualizada_em=excluded.atualizada_em`
   ],leituras:[areasSql()]}),resultado:parse},
 {codigo:'ACE.AREA.EXCLUIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ace_areas_permissao',uuids:['id'],entidadeId:d=>d.id,escopo:ESCOPO_AREAS,
  validar:d=>Object.keys(d).some(k=>!['id','versao'].includes(k))||!Number.isInteger(d.versao)||d.versao<1?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{versao:d.versao},
   precondicao:[portalEquipe,['versao','VERSAO_SUPERADA',areaVigente]],
   escritas:[
    alteracao({tabela:'ace_areas_permissao_menus',registro:'menu_id',campo:'area_id',anterior:'area_id',novo:'NULL',de:'ace_areas_permissao_menus',condicao:'area_id=$entidade'}),
    `UPDATE ace_areas_permissao_menus SET area_id=NULL,atualizada_em=${INSTANTE} WHERE area_id=$entidade AND ${MARCA}`,
    alteracao({tabela:'ace_areas_permissao',registro:'$entidade',campo:'excluida_em',novo:INSTANTE}),
    `UPDATE ace_areas_permissao SET excluida_em=${INSTANTE},atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND ${MARCA}`
   ],leituras:[areasSql()]}),resultado:parse},
 {codigo:'ACE.AREAS.ORDENAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ace_areas_permissao',entidadeId:()=>null,escopo:ESCOPO_AREAS,
  validar:d=>Object.keys(d).some(k=>k!=='ids')||!Array.isArray(d.ids)||!d.ids.length||d.ids.length>100||new Set(d.ids).size!==d.ids.length||!d.ids.every(ehUuid)?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{ids:JSON.stringify(d.ids)},
   precondicao:[portalEquipe,['mesmas_areas','VERSAO_SUPERADA',"(SELECT count(*) FROM json_each($ids))=(SELECT count(*) FROM ace_areas_permissao WHERE excluida_em IS NULL) AND NOT EXISTS(SELECT 1 FROM json_each($ids) WHERE value NOT IN (SELECT id FROM ace_areas_permissao WHERE excluida_em IS NULL))"]],
   escritas:[
    alteracao({tabela:'ace_areas_permissao',registro:'a.id',campo:'ordem',anterior:'a.ordem',novo:'j.key',de:'ace_areas_permissao AS a JOIN json_each($ids) AS j ON j.value=a.id',condicao:'a.ordem<>j.key'}),
    `UPDATE ace_areas_permissao SET ordem=(SELECT key FROM json_each($ids) WHERE value=ace_areas_permissao.id),atualizada_em=${INSTANTE},versao=versao+1 WHERE excluida_em IS NULL AND ordem<>(SELECT key FROM json_each($ids) WHERE value=ace_areas_permissao.id) AND ${MARCA}`
   ],leituras:[areasSql()]}),resultado:parse}
);
