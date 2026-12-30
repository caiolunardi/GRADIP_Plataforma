// Módulo pes (Pessoas). Só este módulo grava o cadastro (PES-R08): os
// outros módulos chamam as instruções daqui. Regras de cadastro do P2
// (D-041): um vínculo ativo por pessoa e por tipo (DP-22); um endereço
// pertence a uma pessoa, e a troca do principal conserva o anterior como
// secundário (DP-23); a incorporação de um cadastro duplicado reaponta, no
// mesmo batch, as referências de estado atual pelas reações declaradas dos
// módulos, e é recusada inteira se o reapontamento violar uma unicidade
// (DP-26, PES-R04). Nome e Nº USP entram em aud_alteracoes com valor omitido;
// o e-mail também fica omitido (AUD-R04).
import {seloPsiSql} from '../selo-psi.mjs';
import { MARCA, INSTANTE, ATOR, SEQ_DO_EVENTO } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import { reacoesDe } from '../catalogo.mjs';
import {pastaDaPessoaInformada,precondicoesPastaInformada} from './doc.mjs';
import {acessosAposTrocaEmail,acessosAposRetirarVinculo} from './ace.mjs';
import {EQUIPE_SQL,ESCOPO_UNIDADE,MESTRE_ATOR,colaborador,mestre,noSetor,emailUsp,emailAlternativo,portalEquipe} from '../pessoas-regras.mjs';
import {ehUuid} from '../uuid.mjs';
import {menusDaContaSql} from '../portal-politica.mjs';
import {listaDeMenusDoCargo,comMenusDoCargo} from './ate/aplicacao.mjs';
import {chamados1bLigada} from './ate/alcance.mjs';
import {FILTROS_CONFERENCIA} from '../../../shared/pessoas-conferencia.mjs';
import {consultaConferenciaPessoas,resultadoConferencia} from '../pessoas-conferencia.mjs';

export const MODULO = 'pes';
export const FATO_INCORPORACAO = 'pes.PESSOA_INCORPORADA';

export const normalizarNome = (nome) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const normalizarEmail = (e) => (typeof e === 'string' ? e.trim().toLowerCase() : e);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATA = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const PESSOA_ATIVA = (p) => `EXISTS (SELECT 1 FROM pes_pessoas WHERE id = ${p} AND incorporada_por_id IS NULL)`;

// DP-23: torna o endereço o principal da pessoa. O principal anterior fica
// registrado como secundário (principal = 0), nunca apagado. Usada por
// PES.EMAIL.SALVAR e pela decisão de identificação (SOL.IDENTIFICACAO.DECIDIR).
export function instrucoesDeEmailPrincipal({ pessoa = '$pessoa', endereco = '$endereco', tipo = '$tipo_email', origem = "'EQUIPE'" } = {}) {
  return [
    alteracao({ tabela: 'pes_emails', registro: pessoa, campo: 'principal', anterior: "'1'", novo: "'0'", condicao: `EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = ${pessoa} AND principal = 1 AND endereco <> ${endereco})` }),
    `UPDATE pes_emails SET principal = 0, versao = versao + 1 WHERE pessoa_id = ${pessoa} AND principal = 1 AND endereco <> ${endereco} AND ${MARCA}`,
    alteracao({ tabela: 'pes_emails', registro: pessoa, campo: 'endereco', operacao: 'INCLUSAO', condicao: `NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco})` }),
    `INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) SELECT ${endereco}, ${pessoa}, ${tipo}, 1, ${origem}, ${INSTANTE} WHERE ${MARCA} AND NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco})`,
    `UPDATE pes_emails SET principal = 1, versao = versao + 1 WHERE endereco = ${endereco} AND pessoa_id = ${pessoa} AND principal = 0 AND ${MARCA}`,
  ];
}
// B7: decisão explícita de identificação também atualiza o contato corrente,
// institucional, que é a fonte dos avisos. Um login alternativo continua
// alternativo: não ocupa o campo institucional nem muda seu destinatário.
// Não reaproveita o e-mail declarado no formulário nem elimina o histórico.
export function contatoDaIdentificacao(pessoa,endereco){return [
 `INSERT INTO pes_contatos(pessoa_id,email_usp,email_alternativo) SELECT ${pessoa},${endereco},NULL WHERE ${MARCA} AND substr(${endereco},-7)='@usp.br' ON CONFLICT(pessoa_id) DO UPDATE SET email_usp=excluded.email_usp,email_alternativo=CASE WHEN pes_contatos.email_alternativo=excluded.email_usp THEN NULL ELSE pes_contatos.email_alternativo END`,
];}
// O endereço é livre ou já é desta pessoa (DP-23: um endereço, uma pessoa).
export const emailDisponivel = (pessoa = '$pessoa', endereco = '$endereco') => `NOT EXISTS (SELECT 1 FROM pes_emails WHERE endereco = ${endereco} AND pessoa_id <> ${pessoa})`;
// Cadastro criado exclusivamente pela conferência humana da identificação.
// O semestre permanece NULL quando a equipe não o informou.
export function pessoaDaIdentificacao(){return [
 `INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) SELECT $pessoa,$cad_nome,$cad_nome_normalizado,$cad_nusp,'DECISAO_IDENTIFICACAO',${INSTANTE},${INSTANTE} WHERE ${MARCA}`,
 `INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,origem,registrado_em) SELECT $cad_vinculo,$pessoa,'ALUNO','DECISAO_IDENTIFICACAO',${INSTANTE} WHERE ${MARCA}`,
 `INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano,ingresso_semestre,ingresso_semestre_confirmado) SELECT $cad_vinculo,$cad_ano,$cad_semestre,CASE WHEN $cad_semestre IS NULL THEN 0 ELSE 1 END WHERE ${MARCA}`,
];}

// Conflitos que a própria pes confere na incorporação (DP-22).
const CONFLITOS_PES = [
  ['sem_vinculo_ativo_duplicado', 'VINCULO_ATIVO_DUPLICADO', 'NOT EXISTS (SELECT 1 FROM pes_vinculos AS a JOIN pes_vinculos AS b ON b.tipo_codigo = a.tipo_codigo AND b.pessoa_id = $fica AND b.encerrado_em IS NULL WHERE a.pessoa_id = $entidade AND a.encerrado_em IS NULL)'],
];

export const operacoes = [
  {
    codigo: 'PES.PESSOA.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.nome !== 'string' || !d.nome.trim() || d.nome.length > 500) return { motivo: 'CAMPO_INVALIDO', campo: 'nome' };
      if (d.numero_usp !== undefined && d.numero_usp !== null && !(typeof d.numero_usp === 'string' && /^[0-9]{1,15}$/.test(d.numero_usp))) return { motivo: 'CAMPO_INVALIDO', campo: 'numero_usp' };
      if (d.versao !== undefined && !Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados }) => {
      const params = { nome: dados.nome, nome_normalizado: normalizarNome(dados.nome), numero_usp: dados.numero_usp ?? null, versao: dados.versao ?? 0 };
      if (dados.versao === undefined) {
        return { params, precondicao: [['pessoa_nova', 'PESSOA_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade)'], ['numero_usp_livre', 'NUMERO_USP_EM_USO', '($numero_usp IS NULL OR NOT EXISTS (SELECT 1 FROM pes_pessoas WHERE numero_usp = $numero_usp))']],
          escritas: [
            `INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) SELECT $entidade, $nome, $nome_normalizado, $numero_usp, 'EQUIPE', ${INSTANTE}, ${INSTANTE} WHERE ${MARCA}`,
            alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'nome', operacao: 'INCLUSAO' }),
          ] };
      }
      return { params, precondicao: [['versao_lida', 'VERSAO_SUPERADA', `EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND versao = $versao)`], ['pessoa_ativa', 'PESSOA_INCORPORADA', PESSOA_ATIVA('$entidade')]],
        escritas: [
          alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'nome', condicao: 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND nome <> $nome)' }),
          `UPDATE pes_pessoas SET nome = $nome, nome_normalizado = $nome_normalizado, atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        ] };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'PES.EMAIL.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['pessoa_id'], entidadeId: (d) => d.pessoa_id,
    conteudo: (d) => ({ ...d, endereco: normalizarEmail(d.endereco) }),
    validar(d) {
      const e = normalizarEmail(d.endereco);
      if (typeof e !== 'string' || e.length < 6 || e.length > 254 || !EMAIL.test(e)) return { motivo: 'EMAIL_INVALIDO', campo: 'endereco' };
      if (!['INSTITUCIONAL', 'OUTRO'].includes(d.tipo)) return { motivo: 'CAMPO_INVALIDO', campo: 'tipo' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, endereco: normalizarEmail(dados.endereco), tipo_email: dados.tipo },
      precondicao: [['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', PESSOA_ATIVA('$pessoa')], ['email_da_pessoa_ou_livre', 'EMAIL_DE_OUTRA_PESSOA', emailDisponivel()]],
      escritas: instrucoesDeEmailPrincipal(),
    }),
    resultado: async (db, id) => ({ emails: (await todas(db, 'SELECT endereco, principal FROM pes_emails WHERE pessoa_id = $id ORDER BY endereco', { id })).linhas }),
  },
  {
    codigo: 'PES.VINCULO.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_vinculos', uuids: ['id', 'pessoa_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.tipo_codigo !== 'string' || !/^[A-Z0-9_]{2,40}$/.test(d.tipo_codigo)) return { motivo: 'CAMPO_INVALIDO', campo: 'tipo_codigo' };
      if (d.inicio !== undefined && d.inicio !== null && !(typeof d.inicio === 'string' && DATA.test(d.inicio))) return { motivo: 'CAMPO_INVALIDO', campo: 'inicio' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { pessoa: dados.pessoa_id, tipo: dados.tipo_codigo, inicio: dados.inicio ?? null },
      precondicao: [
        ['pessoa_ativa', 'PESSOA_INEXISTENTE_OU_INCORPORADA', PESSOA_ATIVA('$pessoa')],
        ['tipo_ativo', 'TIPO_DE_VINCULO_INATIVO', 'EXISTS (SELECT 1 FROM pes_tipos_vinculo WHERE codigo = $tipo AND ativo = 1)'],
        ['vinculo_novo', 'VINCULO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_vinculos WHERE id = $entidade)'],
        ['sem_vinculo_ativo_do_tipo', 'VINCULO_ATIVO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM pes_vinculos WHERE pessoa_id = $pessoa AND tipo_codigo = $tipo AND encerrado_em IS NULL)'],
      ],
      escritas: [
        `INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, inicio, origem, registrado_em) SELECT $entidade, $pessoa, $tipo, $inicio, 'EQUIPE', ${INSTANTE} WHERE ${MARCA}`,
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'tipo_codigo', operacao: 'INCLUSAO', novo: '$tipo' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, pessoa_id, tipo_codigo, encerrado_em FROM pes_vinculos WHERE id = $id', { id })).linhas[0] ?? null,
  },
  {
    codigo: 'PES.VINCULO.ENCERRAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_vinculos', uuids: ['id'], entidadeId: (d) => d.id,
    validar(d) {
      if (typeof d.encerrado_em !== 'string' || !DATA.test(d.encerrado_em)) return { motivo: 'CAMPO_INVALIDO', campo: 'encerrado_em' };
      if (typeof d.motivo !== 'string' || !d.motivo.trim() || d.motivo.length > 300) return { motivo: 'CAMPO_INVALIDO', campo: 'motivo' };
      if (!Number.isInteger(d.versao)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { encerrado: dados.encerrado_em, motivo_texto: dados.motivo, versao: dados.versao },
      precondicao: [['vinculo_ativo_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_vinculos WHERE id = $entidade AND versao = $versao AND encerrado_em IS NULL)']],
      escritas: [
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'encerrado_em', novo: '$encerrado' }),
        // Texto livre (DP-21): só a marca da mudança, nunca o motivo escrito.
        alteracao({ tabela: 'pes_vinculos', registro: '$entidade', campo: 'motivo_encerramento', novo: '$motivo_texto' }),
        `UPDATE pes_vinculos SET encerrado_em = $encerrado, motivo_encerramento = $motivo_texto, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
        ...acessosAposRetirarVinculo('(SELECT pessoa_id FROM pes_vinculos WHERE id=$entidade)', "EXISTS(SELECT 1 FROM pes_vinculos WHERE id=$entidade AND tipo_codigo IN ('SERVIDOR','DOCENTE'))"),
      ],
    }),
  },
  {
    codigo: 'PES.PESSOA.INCORPORAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id', 'fica_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (d.id === d.fica_id) return { motivo: 'INCORPORACAO_EM_SI_MESMA', campo: 'fica_id' };
      if (!Number.isInteger(d.versao) || !Number.isInteger(d.versao_fica)) return { motivo: 'CAMPO_INVALIDO', campo: 'versao' };
      return null;
    },
    montar: ({ dados, extras }) => {
      const reacoes = reacoesDe(FATO_INCORPORACAO, extras);
      const conflitos = [...CONFLITOS_PES, ...reacoes.flatMap((r) => r.conflitos ?? [])];
      return {
        params: { fica: dados.fica_id, versao: dados.versao, versao_fica: dados.versao_fica },
        precondicao: [
          ['duplicada_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade AND versao = $versao AND incorporada_por_id IS NULL)'],
          ['fica_na_versao', 'VERSAO_SUPERADA', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $fica AND versao = $versao_fica AND incorporada_por_id IS NULL)'],
          ...conflitos,
        ],
        // Para a equipe saber o que resolver: os conflitos que valem agora.
        detalheConflito: `'[' || substr(${conflitos.map(([, motivo, sql]) => `CASE WHEN NOT (${sql}) THEN ',"${motivo}"' ELSE '' END`).join(' || ')}, 2) || ']'`,
        escritas: [
          alteracao({ tabela: 'pes_pessoas', registro: '$entidade', campo: 'incorporada_por_id', novo: '$fica' }),
          `UPDATE pes_pessoas SET incorporada_por_id = $fica, incorporada_em = ${INSTANTE}, atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $entidade AND ${MARCA}`,
          `UPDATE pes_pessoas SET atualizada_em = ${INSTANTE}, versao = versao + 1 WHERE id = $fica AND ${MARCA}`,
          `UPDATE pes_emails SET principal = 0, versao = versao + 1 WHERE pessoa_id = $entidade AND principal = 1 AND EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = $fica AND principal = 1) AND ${MARCA}`,
          `UPDATE pes_emails SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND ${MARCA}`,
          `UPDATE pes_vinculos SET pessoa_id = $fica, versao = versao + 1 WHERE pessoa_id = $entidade AND encerrado_em IS NULL AND ${MARCA}`,
          ...reacoes.flatMap((r) => r.instrucoes()),
        ],
      };
    },
    resultado: async (db, id) => (await todas(db, 'SELECT id, incorporada_por_id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

// Leituras auditadas (P3; DP-02 e DP-10 da D-045). A busca roda no servidor
// e o evento guarda só a ocorrência e a contagem de resultados: o termo não
// vai para o evento, para a impressão digital nem para o log. Abrir a ficha
// é trilha administrativa (evento com o id técnico da pessoa). Conta de setor
// só vê as pessoas com vínculo ativo na própria unidade.
const UNIDADE_DA_ATRIBUICAO = '(SELECT coalesce(escopo_unidade_id,unidade_id) FROM ace_atribuicoes WHERE id = $atribuicao)';
export const noEscopoDaUnidade = (pessoa) => `(${UNIDADE_DA_ATRIBUICAO} IS NULL OR EXISTS (SELECT 1 FROM pes_vinculos WHERE pessoa_id = ${pessoa} AND unidade_id = ${UNIDADE_DA_ATRIBUICAO} AND encerrado_em IS NULL))`;
export const LIMITE_BUSCA = 50;
const comoPadrao = (t) => `%${t.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const ACHADAS = `SELECT p.id FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND ${noEscopoDaUnidade('p.id')}
        AND (($forma = 'NUMERO_USP' AND p.numero_usp = $termo) OR ($forma = 'EMAIL' AND EXISTS (SELECT 1 FROM pes_emails WHERE pessoa_id = p.id AND endereco = $termo))
          OR ($forma = 'NOME' AND p.nome_normalizado LIKE $padrao ESCAPE '\\'))`;
const formaDoTermo = (t) => (/^[0-9]{1,15}$/.test(t) ? 'NUMERO_USP' : t.includes('@') ? 'EMAIL' : 'NOME');

operacoes.push(
  {
    codigo: 'PES.PESSOA.BUSCAR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'pes_pessoas', entidadeId: () => null,
    conteudo: () => ({}),
    validar(d) {
      if (typeof d.termo !== 'string' || d.termo.trim().length < 3 || d.termo.length > 100) return { motivo: 'CAMPO_INVALIDO', campo: 'termo' };
      return null;
    },
    montar: ({ dados }) => {
      const forma = formaDoTermo(dados.termo.trim());
      const termo = forma === 'NOME' ? normalizarNome(dados.termo) : normalizarEmail(dados.termo);
      return {
        params: { forma, termo, padrao: forma === 'NOME' ? comoPadrao(termo) : '' },
        escritas: [],
        detalheSucesso: `json_object('forma', $forma, 'resultados', (SELECT count(*) FROM (${ACHADAS})), 'limite', ${LIMITE_BUSCA})`,
        leituras: [`SELECT (SELECT json_group_array(json_object('id', id, 'nome', nome, 'numero_usp', numero_usp)) FROM (SELECT p.id, p.nome, p.numero_usp FROM pes_pessoas AS p WHERE p.id IN (${ACHADAS}) ORDER BY p.nome_normalizado, p.id LIMIT ${LIMITE_BUSCA})) AS pessoas,
            (SELECT count(*) FROM (${ACHADAS})) AS total WHERE ${MARCA}`],
      };
    },
    resultado: async (_db, _id, leituras) => (leituras?.[0] ? { pessoas: JSON.parse(leituras[0].pessoas), total: leituras[0].total, limite: LIMITE_BUSCA } : null),
  },
  // Quem só alcança um setor recebe os vínculos ativos. Os encerrados dizem
  // onde a pessoa trabalhou antes (PES-R10) e ficam para quem alcança todos.
  {
    codigo: 'PES.PESSOA.ABRIR', natureza: 'LEITURA', exige: 'PERFIL', entidade: 'pes_pessoas', uuids: ['id'], entidadeId: (d) => d.id,
    escopo: noEscopoDaUnidade('$entidade'),
    montar: () => ({
      precondicao: [['pessoa_existe', 'PESSOA_INEXISTENTE', 'EXISTS (SELECT 1 FROM pes_pessoas WHERE id = $entidade)']],
      escritas: [],
      leituras: [`SELECT json_object('id', p.id, 'nome', p.nome, 'numero_usp', p.numero_usp, 'genero_gramatical', p.genero_gramatical, 'incorporada_por_id', p.incorporada_por_id, 'versao', p.versao,
            'emails', (SELECT json_group_array(json_object('endereco', endereco, 'tipo', tipo, 'principal', principal)) FROM pes_emails WHERE pessoa_id = p.id),
            'vinculos', (SELECT json_group_array(json_object('id', id, 'tipo_codigo', tipo_codigo, 'unidade_id', unidade_id, 'inicio', inicio, 'encerrado_em', encerrado_em, 'versao', versao)) FROM pes_vinculos WHERE pessoa_id = p.id AND (encerrado_em IS NULL OR ${UNIDADE_DA_ATRIBUICAO} IS NULL))) AS ficha
          FROM pes_pessoas AS p WHERE p.id = $entidade AND ${MARCA}`],
    }),
    resultado: async (_db, _id, leituras) => (leituras?.[0] ? JSON.parse(leituras[0].ficha) : null),
  },
);

export async function pessoa(db, id) {
  return (await todas(db, 'SELECT id, nome, numero_usp, incorporada_por_id, versao FROM pes_pessoas WHERE id = $id', { id })).linhas[0] ?? null;
}



for(const op of operacoes){
 if(!['PES.PESSOA.INCORPORAR','PES.VINCULO.ENCERRAR','PES.EMAIL.SALVAR'].includes(op.codigo))continue;
 const original=op.montar;
 op.montar=ctx=>{const m=original(ctx);const sql=op.codigo==='PES.PESSOA.INCORPORAR'
  ? "NOT EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id IN ($entidade,$fica))"
  :op.codigo==='PES.EMAIL.SALVAR'
  ? "NOT EXISTS(SELECT 1 FROM ace_mestres AS m JOIN ace_identidades AS i ON i.id=m.identidade_id WHERE m.pessoa_id=$pessoa AND i.email_login<>$endereco)"
  :"NOT EXISTS(SELECT 1 FROM pes_vinculos AS v JOIN ace_mestres AS m ON m.pessoa_id=v.pessoa_id WHERE v.id=$entidade AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND NOT EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=v.pessoa_id AND encerrado_em IS NULL AND tipo_codigo IN ('SERVIDOR','DOCENTE') AND id<>v.id))";
  return {...m,precondicao:[...(m.precondicao??[]),['mestre_preservado','MESTRE_PROTEGIDO',sql]]};
 };
}

// Ficha de pessoas: um único batch para os dados que a tela edita.
const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const NOME=normalizarNome;
const EMAIL_FICHA=/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
const ATIVA=p=>`EXISTS(SELECT 1 FROM pes_pessoas WHERE id=${p} AND incorporada_por_id IS NULL)`;
const ESCOPO=`${EQUIPE_SQL} AND (${colaborador(ATOR)} OR EXISTS(SELECT 1 FROM ace_identidades AS i JOIN ins_unidades AS u ON u.id=i.unidade_id WHERE i.id=$conta AND u.encerrada_em IS NULL))`;
const CAMPOS=new Set(['id','versao','nome','numero_usp','email_usp','email_alternativo','telefone','telefone_secundario','drive_pasta_id','pasta_nova_id','vinculos','genero_gramatical']);
export const fichaSql=p=>`SELECT json_object('id',p.id,'nome',p.nome,'numero_usp',p.numero_usp,'genero_gramatical',p.genero_gramatical,'versao',p.versao,'selo_psi',${seloPsiSql('p.id')},
 'email_usp',${emailUsp('p.id')},'email_alternativo',${emailAlternativo('p.id')},
 'telefone',(SELECT telefone FROM pes_contatos WHERE pessoa_id=p.id),'telefone_secundario',(SELECT telefone_secundario FROM pes_contatos WHERE pessoa_id=p.id),
 'drive_pasta_id',(SELECT drive_pasta_id FROM doc_pastas WHERE pessoa_id=p.id AND finalidade='PESSOA'),
 'pastas_importadas',(SELECT json_group_array(drive_pasta_id) FROM doc_pastas_importadas WHERE pessoa_id=p.id),
 'emails_cadastrados',(SELECT json_group_array(endereco) FROM pes_emails WHERE pessoa_id=p.id),'mestre',${mestre('p.id')},
 'vinculos',(SELECT json_group_array(json_object('id',v.id,'tipo_codigo',v.tipo_codigo,'unidade_id',v.unidade_id,'cargo',v.cargo,'ingresso_ano',a.ingresso_ano,'ingresso_semestre',a.ingresso_semestre)) FROM pes_vinculos AS v LEFT JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.encerrado_em IS NULL)) AS dados
 FROM pes_pessoas AS p WHERE p.id=${p} AND ${MARCA}`;
const PERFIS_ATOR=`SELECT a.modulo_codigo,a.perfil_codigo,a.escopo_unidade_id FROM ace_atribuicoes AS a JOIN ace_perfis AS p ON p.modulo_codigo=a.modulo_codigo AND p.codigo=a.perfil_codigo AND p.ativo=1 JOIN ace_identidades AS i ON i.id=$conta AND i.pessoa_id=a.pessoa_id AND i.vinculacao='MANUAL' WHERE a.revogada_em IS NULL AND a.inicio_em<=${INSTANTE} AND (a.fim_em IS NULL OR ${INSTANTE}<a.fim_em)`;
// Filtros da lista e da exportação: busca, vínculo e ingresso (ano e,
// opcionalmente, semestre) do vínculo de aluno ativo.
export const LIMITE_EXPORTACAO=5000;
function validarIngresso(d){
 const ano=d.ingresso_ano??null,sem=d.ingresso_semestre??null;
 if(ano!==null&&(!Number.isInteger(ano)||ano<1900||ano>2200))return{motivo:'INGRESSO_INVALIDO',campo:'ingresso_ano'};
 if(sem!==null&&(![1,2].includes(sem)||ano===null))return{motivo:'INGRESSO_INVALIDO',campo:'ingresso_semestre'};
 return null;
}
const parametrosLista=d=>({termo:(d.termo??'').trim().toLowerCase(),padrao:'%'+NOME(d.termo??'').replace(/[\\%_]/g,x=>'\\'+x)+'%',tipo:d.tipo??'',offset:(d.pagina??0)*50,ingano:d.ingresso_ano??null,ingsem:d.ingresso_semestre??null});
const DO_INGRESSO=p=>`EXISTS(SELECT 1 FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=${p} AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL AND a.ingresso_ano=$ingano AND ($ingsem IS NULL OR a.ingresso_semestre=$ingsem))`;
export const FILTRO_INGRESSO=p=>`($ingano IS NULL OR ${DO_INGRESSO(p)})`;
const INGRESSO=p=>`(SELECT a.ingresso_ano || CASE WHEN a.ingresso_semestre IS NULL THEN '' ELSE '/' || a.ingresso_semestre END FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=${p} AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL)`;
const DA_LISTA=`SELECT p.id,p.nome,p.nome_normalizado,p.numero_usp,${emailUsp('p.id')} AS email_usp FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND ${noSetor('p.id')} AND ($tipo='' OR EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo=$tipo AND encerrado_em IS NULL)) AND ${FILTRO_INGRESSO('p.id')} AND ($termo='' OR p.nome_normalizado LIKE $padrao ESCAPE '\\' OR p.numero_usp=$termo OR EXISTS(SELECT 1 FROM pes_emails WHERE pessoa_id=p.id AND endereco=$termo))`;
// Índice da busca instantânea (pedido do responsável em 07/12/2026): as
// mesmas colunas e o mesmo escopo da lista paginada, numa leitura só, para o
// navegador filtrar enquanto se digita. Nada além do que a lista já mostra.
// Acima do limite da exportação, devolve completo:false e a tela volta a
// buscar no banco.
const indicePessoas=d=>({params:parametrosLista({}),escritas:[],detalheSucesso:`json_object('indice',1,'total',(SELECT count(*) FROM (${DA_LISTA})))`,
 leituras:[`SELECT json_object('total',(SELECT count(*) FROM (${DA_LISTA})),'completo',(SELECT count(*) FROM (${DA_LISTA}))<=${LIMITE_EXPORTACAO},'gerado_em',${INSTANTE},'pessoas',(SELECT json_group_array(json_object('id',p.id,'nome',p.nome,'nome_normalizado',p.nome_normalizado,'numero_usp',p.numero_usp,'email_usp',p.email_usp,'vinculos',(SELECT json_group_array(tipo_codigo) FROM pes_vinculos WHERE pessoa_id=p.id AND encerrado_em IS NULL),'ingresso',${INGRESSO('p.id')},'selo_psi',${seloPsiSql('p.id')})) FROM (${DA_LISTA} ORDER BY p.nome_normalizado,p.id LIMIT ${LIMITE_EXPORTACAO}) AS p)) AS dados WHERE ${MARCA}`]});
// PES-R10 (D-65): onde a pessoa trabalhou não se perde. Mudar o setor ou o
// cargo de servidor ou docente encerra o período e abre outro; o acesso lê só
// o vínculo ativo, então nada muda nele. Não é mudança: completar um campo
// vazio e corrigir no mesmo dia o que foi registrado no dia. As datas são as
// de São Paulo, e o dia da mudança já é do período novo.
const HOJE=`strftime('%Y-%m-%d',${INSTANTE},'-3 hours')`;
const FIM_DO_PERIODO=`max(${HOJE},coalesce(inicio,${HOJE}))`;
const DA_EQUIPE="pessoa_id=$entidade AND encerrado_em IS NULL AND tipo_codigo IN ('SERVIDOR','DOCENTE')";
const NA_FICHA=campo=>`(SELECT json_extract(value,'$.${campo}') FROM json_each($vinculos) WHERE json_extract(value,'$.tipo_codigo')=pes_vinculos.tipo_codigo)`;
const PERIODO_NOVO=`((unidade_id IS NOT NULL AND unidade_id IS NOT ${NA_FICHA('unidade_id')}) OR (cargo IS NOT NULL AND cargo IS NOT ${NA_FICHA('cargo')})) AND strftime('%Y-%m-%d',registrado_em,'-3 hours')<>${HOJE}`;
// O vínculo que esta mesma gravação encerrou por mudança está na trilha dela.
const INICIO_DO_NOVO=`(SELECT v.encerrado_em FROM aud_alteracoes AS a JOIN pes_vinculos AS v ON v.id=a.registro_id WHERE a.evento_seq=${SEQ_DO_EVENTO} AND a.tabela='pes_vinculos' AND a.campo='encerrado_em' AND v.tipo_codigo=json_extract(value,'$.tipo_codigo'))`;
const ID_DO_NOVO="CASE WHEN EXISTS(SELECT 1 FROM pes_vinculos WHERE id=json_extract(value,'$.id')) THEN json_extract(value,'$.novo_id') ELSE json_extract(value,'$.id') END";
const instrucoesDeMudanca=()=>[
 ...['unidade_id','cargo'].map(campo=>alteracao({tabela:'pes_vinculos',registro:'id',campo,anterior:campo,novo:NA_FICHA(campo),de:'pes_vinculos',condicao:`${DA_EQUIPE} AND ${campo} IS NOT ${NA_FICHA(campo)} AND NOT (${PERIODO_NOVO})`})),
 alteracao({tabela:'pes_vinculos',registro:'id',campo:'encerrado_em',de:'pes_vinculos',condicao:`${DA_EQUIPE} AND ${PERIODO_NOVO}`}),
 `UPDATE pes_vinculos SET encerrado_em=${FIM_DO_PERIODO},motivo_encerramento='Mudança de setor ou cargo na ficha.',versao=versao+1 WHERE ${DA_EQUIPE} AND ${PERIODO_NOVO} AND ${MARCA}`,
 alteracao({tabela:'pes_vinculos',registro:ID_DO_NOVO,campo:'unidade_id',operacao:'INCLUSAO',novo:"json_extract(value,'$.unidade_id')",de:'json_each($vinculos)',condicao:`${INICIO_DO_NOVO} IS NOT NULL`}),
];
const operacoesFicha=[
 {codigo:'PES.PORTAL.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'pes_pessoas',entidadeId:()=>null,titular:EQUIPE_SQL,
  montar:({env})=>({escritas:[],leituras:[`SELECT json_object('pessoa_id',i.pessoa_id,'unidade_id',i.unidade_id,'nome',coalesce(p.nome,u.nome),'email',i.email_login,'confirmada',i.vinculacao='MANUAL','mestre',${MESTRE_ATOR},'portal_acl',${env.PORTAL_REAL==='1'?1:0},'menus',${env.PORTAL_REAL==='1'?menusDaContaSql():"json('{}')"},'acessos',(SELECT json_group_array(json_object('modulo',modulo_codigo,'perfil',perfil_codigo,'setor_id',escopo_unidade_id)) FROM (${PERFIS_ATOR}))) AS dados FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id=i.pessoa_id LEFT JOIN ins_unidades AS u ON u.id=i.unidade_id WHERE i.id=$conta AND ${MARCA}`,...(env.PORTAL_REAL==='1'&&chamados1bLigada(env)?[listaDeMenusDoCargo()]:[])]}),resultado:(db,id,l)=>comMenusDoCargo(parse(db,id,l),JSON.parse(l?.[1]?.menus??'[]'))},
 {codigo:'PES.GERENCIADOR.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'pes_pessoas',entidadeId:()=>null,escopo:ESCOPO,
  montar:({env})=>({escritas:[],leituras:[`SELECT json_object('criar',${MESTRE_ATOR},'editar',${MESTRE_ATOR},'mestre',${MESTRE_ATOR},'portal_acl',${env.PORTAL_REAL==='1'?1:0},'setores',(SELECT json_group_array(json_object('id',id,'sigla',sigla,'nome',nome,'tipo',tipo_codigo,'versao',versao)) FROM (SELECT * FROM ins_unidades WHERE encerrada_em IS NULL ORDER BY sigla)),'tipos',(SELECT json_group_array(json_object('codigo',codigo,'nome',nome)) FROM pes_tipos_vinculo WHERE ativo=1 AND codigo IN ('ALUNO','SERVIDOR','DOCENTE'))) AS dados WHERE ${MARCA}`]}),resultado:parse},
 {codigo:'PES.PESSOAS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'pes_pessoas',entidadeId:()=>null,escopo:ESCOPO,conteudo:d=>({pagina:d.pagina??0,tipo:d.tipo??'',pendencia:d.pendencia??'',resumo:d.resumo??false,ingresso_ano:d.ingresso_ano??null,ingresso_semestre:d.ingresso_semestre??null,...(d.indice?{indice:true}:{})}),
  validar(d){if(d.indice!==undefined&&(d.indice!==true||Object.keys(d).some(k=>k!=='indice')))return{motivo:'CAMPO_INVALIDO'};if(typeof(d.termo??'')!=='string'||(d.termo?.length??0)>100||!Number.isInteger(d.pagina??0)||(d.pagina??0)<0||(d.pagina??0)>1000000||!['','ALUNO','SERVIDOR','DOCENTE'].includes(d.tipo??'')||!FILTROS_CONFERENCIA.includes(d.pendencia??'')||(d.resumo!==undefined&&typeof d.resumo!=='boolean'))return{motivo:'CAMPO_INVALIDO'};return validarIngresso(d);},
  montar:({dados:d})=>{if(d.indice)return indicePessoas(d);if(d.resumo||d.pendencia)return {params:{...parametrosLista(d),pendencia:d.pendencia??''},precondicao:d.pendencia==='CONTA_CONFIRMAR'?[['confirmacao_so_mestre','SOMENTE_MESTRE',MESTRE_ATOR]]:[],escritas:[],detalheSucesso:"json_object('pagina',$offset/50,'limite',50,'conferencia',1,'filtro',$pendencia,'ingresso',$ingano IS NOT NULL)",leituras:[consultaConferenciaPessoas()]};
   return{params:parametrosLista(d),escritas:[],detalheSucesso:"json_object('pagina',$offset/50,'limite',50,'ingresso',$ingano IS NOT NULL)",leituras:[`SELECT json_object('total',(SELECT count(*) FROM (${DA_LISTA})),'pessoas',(SELECT json_group_array(json_object('id',p.id,'nome',p.nome,'numero_usp',p.numero_usp,'email_usp',p.email_usp,'vinculos',(SELECT json_group_array(tipo_codigo) FROM pes_vinculos WHERE pessoa_id=p.id AND encerrado_em IS NULL),'ingresso',${INGRESSO('p.id')},'selo_psi',${seloPsiSql('p.id')})) FROM (${DA_LISTA} ORDER BY p.nome_normalizado,p.id LIMIT 50 OFFSET $offset) AS p)) AS dados WHERE ${MARCA}`]};},resultado:resultadoConferencia},
 // PES-R09: a lista inteira dos mesmos filtros, consultada de novo aqui com
 // o acesso atual (nunca a lista que o navegador mostra). Acima do limite,
 // recusa: o filtro deve ser reduzido. O termo não entra na trilha.
 {codigo:'PES.PESSOAS.EXPORTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'pes_pessoas',entidadeId:()=>null,escopo:ESCOPO,conteudo:d=>({tipo:d.tipo??'',ingresso_ano:d.ingresso_ano??null,ingresso_semestre:d.ingresso_semestre??null}),
  validar(d){if(Object.keys(d).some(k=>!['termo','tipo','ingresso_ano','ingresso_semestre'].includes(k))||typeof(d.termo??'')!=='string'||(d.termo?.length??0)>100||!['','ALUNO','SERVIDOR','DOCENTE'].includes(d.tipo??''))return{motivo:'CAMPO_INVALIDO'};return validarIngresso(d);},
  montar:({dados:d})=>({params:parametrosLista(d),precondicao:[['dentro_do_limite','EXPORTACAO_GRANDE_DEMAIS',`(SELECT count(*) FROM (${DA_LISTA}))<=${LIMITE_EXPORTACAO}`]],escritas:[],
   detalheSucesso:`json_object('total',(SELECT count(*) FROM (${DA_LISTA})),'tipo',$tipo,'ingresso_ano',$ingano,'ingresso_semestre',$ingsem,'busca',$termo<>'')`,
   leituras:[`SELECT json_object('total',(SELECT count(*) FROM (${DA_LISTA})),'gerado_em',${INSTANTE},'pessoas',(SELECT json_group_array(json_object('nome',p.nome,'numero_usp',p.numero_usp,'email_usp',p.email_usp,'vinculos',(SELECT group_concat(tipo_codigo,', ') FROM (SELECT tipo_codigo FROM pes_vinculos WHERE pessoa_id=p.id AND encerrado_em IS NULL ORDER BY tipo_codigo)),'ingresso',${INGRESSO('p.id')})) FROM (${DA_LISTA} ORDER BY p.nome_normalizado,p.id LIMIT ${LIMITE_EXPORTACAO}) AS p)) AS dados WHERE ${MARCA}`]}),
  resultado:(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null},
 {codigo:'PES.FICHA.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'pes_pessoas',uuids:['id'],entidadeId:d=>d.id,escopo:`${ESCOPO} AND ${noSetor('$entidade')}`,
  montar:()=>({precondicao:[['pessoa_ativa','PESSOA_INEXISTENTE',ATIVA('$entidade')+" AND NOT EXISTS(SELECT 1 FROM pes_pessoas WHERE id=$entidade AND arquivada_em IS NOT NULL)"]],escritas:[],leituras:[fichaSql('$entidade')]}),resultado:parse},
 {codigo:'PES.FICHA.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'pes_pessoas',uuids:['id','pasta_nova_id'],entidadeId:d=>d.id,escopo:`${ESCOPO} AND ${noSetor('$entidade')}`,
  validar(d){
   if(Object.keys(d).some(k=>!CAMPOS.has(k)))return{motivo:'CAMPO_INVALIDO'};
   if(d.genero_gramatical!==undefined&&d.genero_gramatical!==null&&!['','M','F'].includes(d.genero_gramatical))return{motivo:'CAMPO_INVALIDO',campo:'genero_gramatical'};
   if(typeof d.nome!=='string'||!d.nome.trim()||d.nome.length>500||/[\u0000-\u001f]/.test(d.nome))return{motivo:'CAMPO_INVALIDO',campo:'nome'};
   if(typeof d.numero_usp!=='string'||!/^[0-9]{1,15}$/.test(d.numero_usp))return{motivo:'CAMPO_INVALIDO',campo:'numero_usp'};
   if(d.email_usp&&(typeof d.email_usp!=='string'||!EMAIL_FICHA.test(d.email_usp)||d.email_usp.length>254||!d.email_usp.toLowerCase().endsWith('@usp.br')))return{motivo:'EMAIL_INSTITUCIONAL_INVALIDO',campo:'email_usp'};
   if(d.email_alternativo&&(typeof d.email_alternativo!=='string'||!EMAIL_FICHA.test(d.email_alternativo)||d.email_alternativo.length>254))return{motivo:'EMAIL_INVALIDO',campo:'email_alternativo'};
   if(d.email_alternativo&&d.email_alternativo.toLowerCase()===d.email_usp?.toLowerCase())return{motivo:'EMAIL_REPETIDO',campo:'email_alternativo'};
   for(const campo of ['telefone','telefone_secundario'])if(d[campo]!=null&&d[campo]!==''&&(typeof d[campo]!=='string'||d[campo].length>20||!/^[0-9+().\-\s]{8,20}$/.test(d[campo])||(d[campo].match(/\d/g)??[]).length<8))return{motivo:'TELEFONE_INVALIDO',campo};
   if(d.telefone&&d.telefone_secundario&&d.telefone.trim()===d.telefone_secundario.trim())return{motivo:'TELEFONE_REPETIDO',campo:'telefone_secundario'};
   if((d.telefone||d.telefone_secundario)&&!d.email_usp)return{motivo:'EMAIL_INSTITUCIONAL_INVALIDO',campo:'email_usp'};
   if(d.drive_pasta_id&&(typeof d.drive_pasta_id!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(d.drive_pasta_id)))return{motivo:'PASTA_ID_INVALIDO',campo:'drive_pasta_id'};
   if(!ehUuid(d.pasta_nova_id)||!Number.isInteger(d.versao)||d.versao<0||!Array.isArray(d.vinculos)||(!d.vinculos.length&&d.versao===0)||d.vinculos.length>3)return{motivo:'CAMPO_INVALIDO'};
   const tipos=new Set();for(const v of d.vinculos){if(!v||Object.keys(v).some(k=>!['id','tipo_codigo','unidade_id','cargo','ingresso_ano','ingresso_semestre'].includes(k))||!ehUuid(v.id)||!['ALUNO','SERVIDOR','DOCENTE'].includes(v.tipo_codigo)||tipos.has(v.tipo_codigo))return{motivo:'VINCULO_INVALIDO'};tipos.add(v.tipo_codigo);
    if(v.tipo_codigo==='ALUNO'){if(!Number.isInteger(v.ingresso_ano)||v.ingresso_ano<1900||v.ingresso_ano>2200||![null,undefined,1,2].includes(v.ingresso_semestre))return{motivo:'INGRESSO_INVALIDO'};}
    else if((v.unidade_id&&!ehUuid(v.unidade_id))||(v.cargo&&(typeof v.cargo!=='string'||v.cargo.length>200)))return{motivo:'CARGO_SETOR_OBRIGATORIO'};
   }return null;
  },
  montar:({dados:d})=>{
   const email=d.email_usp?.trim().toLowerCase()||null,alt=d.email_alternativo?.trim().toLowerCase()||null,telefone=d.telefone?.trim()||null,telefone2=d.telefone_secundario?.trim()||null;
   const vinculos=d.vinculos.map(v=>({...v,novo_id:crypto.randomUUID(),cargo:v.tipo_codigo==='ALUNO'?null:(v.cargo?.trim()||null),unidade_id:v.tipo_codigo==='ALUNO'?null:(v.unidade_id||null)}));
   const j="json_each($vinculos)";
   const params={genero:d.genero_gramatical||null,genero_informado:d.genero_gramatical!==undefined?1:0,nome:d.nome.trim(),normalizado:NOME(d.nome),nusp:d.numero_usp,email,alt,telefone,telefone2,drive:d.drive_pasta_id||null,pasta_nova:d.pasta_nova_id,versao:d.versao,vinculos:JSON.stringify(vinculos)};
   const precondicao=[portalEquipe,...precondicoesPastaInformada(),
    ['versao','VERSAO_SUPERADA',"(($versao=0 AND NOT EXISTS(SELECT 1 FROM pes_pessoas WHERE id=$entidade)) OR EXISTS(SELECT 1 FROM pes_pessoas WHERE id=$entidade AND versao=$versao AND incorporada_por_id IS NULL))"],
    ['escopo_mantido','FORA_DO_ESCOPO',`(${ESCOPO_UNIDADE} IS NULL OR EXISTS(SELECT 1 FROM ${j} WHERE json_extract(value,'$.unidade_id')=${ESCOPO_UNIDADE}))`],
    ['nusp_livre','NUMERO_USP_EM_USO','NOT EXISTS(SELECT 1 FROM pes_pessoas WHERE numero_usp=$nusp AND id<>$entidade)'],
    ['email_existente_preservado','EMAIL_INSTITUCIONAL_INVALIDO',"($email IS NOT NULL OR NOT EXISTS(SELECT 1 FROM pes_contatos WHERE pessoa_id=$entidade))"],
    ['emails_livres','EMAIL_DE_OUTRA_PESSOA','NOT EXISTS(SELECT 1 FROM pes_emails WHERE endereco IN ($email,$alt) AND pessoa_id<>$entidade)'],
    ['pasta_livre','PASTA_DE_OUTRA_PESSOA',"($drive IS NULL OR NOT EXISTS(SELECT 1 FROM doc_pastas WHERE drive_pasta_id=$drive AND pessoa_id IS NOT $entidade))"],
    ['ids_vinculos_livres','VINCULO_DE_OUTRA_PESSOA',`NOT EXISTS(SELECT 1 FROM ${j} AS x JOIN pes_vinculos AS v ON v.id=json_extract(x.value,'$.id') WHERE v.pessoa_id<>$entidade OR v.tipo_codigo<>json_extract(x.value,'$.tipo_codigo') OR v.encerrado_em IS NOT NULL)`],
    ['setores_validos','SETOR_INEXISTENTE',`NOT EXISTS(SELECT 1 FROM ${j} WHERE json_extract(value,'$.tipo_codigo')<>'ALUNO' AND json_extract(value,'$.unidade_id') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM ins_unidades WHERE id=json_extract(value,'$.unidade_id') AND encerrada_em IS NULL))`],
    ['mestre_preservado','MESTRE_PROTEGIDO',`(NOT ${mestre('$entidade')} OR ($email=(${emailUsp('$entidade')}) AND EXISTS(SELECT 1 FROM ${j} WHERE json_extract(value,'$.tipo_codigo') IN ('SERVIDOR','DOCENTE'))))`]
   ];
   const escritas=[
    `INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,genero_gramatical,origem,criada_em,atualizada_em) SELECT $entidade,$nome,$normalizado,$nusp,$genero,'EQUIPE',${INSTANTE},${INSTANTE} WHERE $versao=0 AND ${MARCA}`,
    alteracao({tabela:'pes_pessoas',registro:'$entidade',campo:'nome',condicao:'$versao>0'}),
    alteracao({tabela:'pes_pessoas',registro:'$entidade',campo:'numero_usp',condicao:'$versao>0'}),
    alteracao({tabela:'pes_pessoas',registro:'$entidade',campo:'genero_gramatical',novo:'$genero',condicao:'$versao>0 AND $genero_informado=1'}),
    `UPDATE pes_pessoas SET nome=$nome,nome_normalizado=$normalizado,numero_usp=$nusp,genero_gramatical=CASE WHEN $genero_informado=1 THEN $genero ELSE genero_gramatical END,atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND $versao>0 AND ${MARCA}`,
    ...acessosAposTrocaEmail(),
    `UPDATE pes_emails SET principal=0,versao=versao+1 WHERE pessoa_id=$entidade AND principal=1 AND endereco<>$email AND ${MARCA}`,
    `INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) SELECT $email,$entidade,'INSTITUCIONAL',1,'EQUIPE',${INSTANTE} WHERE $email IS NOT NULL AND ${MARCA} AND NOT EXISTS(SELECT 1 FROM pes_emails WHERE endereco=$email)`,
    `UPDATE pes_emails SET tipo='INSTITUCIONAL',principal=1 WHERE endereco=$email AND pessoa_id=$entidade AND ${MARCA}`,
    `INSERT INTO pes_emails(endereco,pessoa_id,tipo,principal,origem,registrado_em) SELECT $alt,$entidade,'OUTRO',0,'EQUIPE',${INSTANTE} WHERE $alt IS NOT NULL AND ${MARCA} AND NOT EXISTS(SELECT 1 FROM pes_emails WHERE endereco=$alt)`,
    `INSERT INTO pes_contatos(pessoa_id,email_usp,email_alternativo,telefone,telefone_secundario) SELECT $entidade,$email,$alt,$telefone,$telefone2 WHERE $email IS NOT NULL AND ${MARCA} ON CONFLICT(pessoa_id) DO UPDATE SET email_usp=excluded.email_usp,email_alternativo=excluded.email_alternativo,telefone=excluded.telefone,telefone_secundario=excluded.telefone_secundario`,
    `UPDATE pes_vinculos SET encerrado_em=${FIM_DO_PERIODO},motivo_encerramento='Atualização da ficha pela administração.',versao=versao+1 WHERE pessoa_id=$entidade AND encerrado_em IS NULL AND tipo_codigo IN ('ALUNO','SERVIDOR','DOCENTE') AND tipo_codigo NOT IN(SELECT json_extract(value,'$.tipo_codigo') FROM ${j}) AND ${MARCA}`,
    ...instrucoesDeMudanca(),
    `INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,inicio,origem,registrado_em) SELECT ${ID_DO_NOVO},$entidade,json_extract(value,'$.tipo_codigo'),json_extract(value,'$.unidade_id'),json_extract(value,'$.cargo'),${INICIO_DO_NOVO},'EQUIPE',${INSTANTE} FROM ${j} WHERE ${MARCA} AND NOT EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=$entidade AND tipo_codigo=json_extract(value,'$.tipo_codigo') AND encerrado_em IS NULL)`,
    `UPDATE pes_vinculos SET unidade_id=CASE WHEN tipo_codigo='ALUNO' THEN unidade_id ELSE (SELECT json_extract(value,'$.unidade_id') FROM ${j} WHERE json_extract(value,'$.tipo_codigo')=pes_vinculos.tipo_codigo) END,cargo=(SELECT json_extract(value,'$.cargo') FROM ${j} WHERE json_extract(value,'$.tipo_codigo')=pes_vinculos.tipo_codigo),versao=versao+1 WHERE pessoa_id=$entidade AND encerrado_em IS NULL AND tipo_codigo IN ('ALUNO','SERVIDOR','DOCENTE') AND ${MARCA}`,
    `INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano,ingresso_semestre) SELECT v.id,json_extract(x.value,'$.ingresso_ano'),json_extract(x.value,'$.ingresso_semestre') FROM pes_vinculos AS v JOIN ${j} AS x ON json_extract(x.value,'$.tipo_codigo')='ALUNO' WHERE v.pessoa_id=$entidade AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL AND ${MARCA} ON CONFLICT(vinculo_id) DO UPDATE SET ingresso_ano=excluded.ingresso_ano,ingresso_semestre=excluded.ingresso_semestre`,
    ...pastaDaPessoaInformada(),
    ...acessosAposRetirarVinculo(),
    alteracao({tabela:'pes_pessoas',registro:'$entidade',campo:'nome',operacao:'INCLUSAO',condicao:'$versao=0'}),
    alteracao({tabela:'pes_pessoas',registro:'$entidade',campo:'numero_usp',operacao:'INCLUSAO',condicao:'$versao=0'})
   ];return{params,precondicao,escritas,leituras:[fichaSql('$entidade')]};
  },resultado:(db,id,l)=>parse(db,id,l)??{id}}
];

operacoes.push(...operacoesFicha);
