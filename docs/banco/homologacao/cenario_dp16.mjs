// Ensaio do núcleo P2. As credenciais são fictícias e vivem no processo
// Node do ensaio. O binding D1 é fornecido pelo operador da medição.
import { readFileSync } from 'node:fs';
import { instrucoesParaPrepare } from '../ferramentas/migracoes.mjs';
import { preparar } from '../../../worker/banco/d1.mjs';
import { criarServico } from '../../../worker/banco/servico.mjs';
import { identidadeDeTeste } from '../../../worker/banco/identidade.mjs';
import { pessoa } from '../../../worker/banco/modulos/pes.mjs';
import { propriosDaConta } from '../../../worker/banco/modulos/sol.mjs';
import { eventosDe } from '../../../worker/banco/modulos/aud.mjs';

const uuid = n => 'a1000000-0000-4000-8000-' + String(n).padStart(12, '0');
const aluno = 'a0000000-0000-4000-8000-000000000011';
const equipe = 'a0000000-0000-4000-8000-000000000012';
const curso = 'a0000000-0000-4000-8000-000000000002';
const contaAluno = uuid(1), contaEquipe = uuid(2);
const sessaoAluno = uuid(3), sessaoEquipe = uuid(4);
const perfilPes = uuid(10), pedido = uuid(20), pendente = uuid(21);
const cadastro = uuid(30), vinculo = uuid(31);
const emailAluno = 'aluna.homologacao@exemplo.invalid';
const emailEquipe = 'servidor.homologacao@exemplo.invalid';
const agora = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const expira = "strftime('%Y-%m-%dT%H:%M:%fZ','now','+6 hours')";

const AMBIENTE = Object.freeze({
  AMBIENTE: 'teste-local',
  IDENTIDADE_DE_TESTE: 'permitida',
  IMPRESSAO_CHAVE: 'dp16-ficticia-para-o-ensaio-do-p2-sem-valor-real',
  MODULOS_HABILITADOS: 'sis,ins,pes,ace,int,aud,doc,sol',
});

export async function prepararCenarioDP16(db) {
  const seed = readFileSync(new URL('dados_ficticios.sql', import.meta.url), 'utf8');
  const ddlTrt = readFileSync(new URL('../ddl/proposta/22_trt.sql', import.meta.url), 'utf8');
  // Usa duas instruções de catálogo do tipo já definido no DDL do TRT.
  // O subtipo e as operações do TRT são do futuro piloto funcional.
  const catalogo = instrucoesParaPrepare(ddlTrt).filter(s => /^INSERT INTO sol_(tipos|estados) \(/.test(s));
  if (catalogo.length !== 2) throw new Error('O catálogo de referência do TRT divergiu.');
  const dados = [
    ...instrucoesParaPrepare(seed).map(sql => [sql]),
    ...catalogo.map(sql => [sql]),
    ["INSERT INTO ace_identidades (id, provedor, sujeito, email_login, pessoa_id, vinculacao, primeiro_acesso_em, ultimo_acesso_em) VALUES " +
      "($ca, 'GOOGLE', 'dp16-aluna-ficticia', $ea, $aluno, 'MANUAL', " + agora + ", " + agora + "), " +
      "($ce, 'GOOGLE', 'dp16-equipe-ficticia', $ee, $equipe, 'MANUAL', " + agora + ", " + agora + ")",
    { ca: contaAluno, ea: emailAluno, aluno, ce: contaEquipe, ee: emailEquipe, equipe }],
    ["INSERT INTO ace_sessoes (id, identidade_id, token_hash, criada_em, expira_em, ultimo_uso_em) VALUES " +
      "($a, $ca, $ha, " + agora + ", " + expira + ", " + agora + "), " +
      "($b, $ce, $hb, " + agora + ", " + expira + ", " + agora + ")",
    { a: sessaoAluno, ca: contaAluno, ha: '1'.repeat(64), b: sessaoEquipe, ce: contaEquipe, hb: '2'.repeat(64) }],
    ...['pes', 'ace', 'ins'].map((modulo, i) => [
      "INSERT INTO ace_atribuicoes (id, pessoa_id, modulo_codigo, perfil_codigo, inicio_em, concedida_em, concedida_por_pessoa_id) " +
      "VALUES ($id, $equipe, $modulo, 'ADMINISTRADOR', " + agora + ", " + agora + ", $equipe)",
      { id: uuid(10 + i), equipe, modulo },
    ]),
    ["INSERT INTO sol_solicitacoes (id, tipo_codigo, chave_envio, origem, identidade_id, email_envio, solicitante_pessoa_id, identificacao_estado, identificacao_motivo_codigo, nome_informado, periodo_letivo_id, recebido_em, estado_codigo, estado_alterado_em) VALUES " +
      "($p, 'TRT', 'dp16-pedido-confirmado', 'PORTAL', $ca, $ea, $aluno, 'CONFIRMADA', NULL, NULL, '20271', " + agora + ", 'PENDENTE', " + agora + "), " +
      "($q, 'TRT', 'dp16-pedido-pendente', 'PORTAL', $ca, $ea, NULL, 'PENDENTE', 'SEM_CADASTRO', 'Pessoa fictícia', '20271', " + agora + ", 'PENDENTE', " + agora + ")",
    { p: pedido, q: pendente, ca: contaAluno, ea: emailAluno, aluno }],
  ];
  const resultados = await db.batch(dados.map(([sql, params]) => preparar(db, sql, params)));
  if (resultados.length !== dados.length || resultados.some(r => r.success !== true)) {
    throw new Error('A preparação do cenário fictício ficou incompleta.');
  }
}

// Acompanha inclusive as leituras que o serviço não devolve em r.custo.
// A métrica vem de cada resposta, sem transformar falta de contador em zero.
const zerar = () => ({ instrucoes: 0, lidas: 0, gravadas: 0 });
function somar(custo, r) {
  const lidas = r?.meta?.rows_read;
  const gravadas = r?.meta?.rows_written;
  if (r?.success !== true || !Number.isSafeInteger(lidas) || lidas < 0 ||
      !Number.isSafeInteger(gravadas) || gravadas < 0) {
    throw new Error('Uma instrução ficou sem contadores válidos do D1.');
  }
  custo.instrucoes++;
  custo.lidas += lidas;
  custo.gravadas += gravadas;
}

function medidor(db) {
  const lote = zerar(), foraDoLote = zerar();
  const mapa = new WeakMap();
  function instruir(interna) {
    const instrucao = {
      bind: (...valores) => instruir(interna.bind(...valores)),
      all: async () => {
        const r = await interna.all();
        somar(foraDoLote, r);
        return r;
      },
    };
    mapa.set(instrucao, interna);
    return instrucao;
  }
  return {
    lote, foraDoLote,
    db: {
      prepare: sql => instruir(db.prepare(sql)),
      batch: async instrucoes => {
        const resultados = await db.batch(instrucoes.map(i => mapa.get(i)));
        if (resultados.length !== instrucoes.length) throw new Error('O D1 devolveu um batch incompleto.');
        for (const r of resultados) somar(lote, r);
        return resultados;
      },
    },
  };
}

export async function medirNucleoDP16(db) {
  const identidade = {
    aluno: identidadeDeTeste(AMBIENTE, { conta: contaAluno, sessao: sessaoAluno }),
    equipe: identidadeDeTeste(AMBIENTE, { conta: contaEquipe, sessao: sessaoEquipe }),
  };
  const pdf = Buffer.from('%PDF-1.4\nficticio DP-16').toString('base64');
  const dadosPessoa = { id: cadastro, nome: 'Pessoa fictícia DP-16' };
  const dadosEmail = { pessoa_id: aluno, endereco: 'alternativo.dp16@exemplo.invalid', tipo: 'OUTRO' };
  const casos = [
    ['PES.PESSOA.SALVAR', 'criar', 'equipe', dadosPessoa, 'SUCESSO'],
    ['PES.PESSOA.SALVAR', 'repetir', 'equipe', dadosPessoa, 'REPETICAO', 0],
    ['PES.PESSOA.SALVAR', 'versão anterior', 'equipe', { ...dadosPessoa, versao: 0 }, 'CONFLITO'],
    ['PES.EMAIL.SALVAR', 'trocar principal', 'equipe', dadosEmail, 'SUCESSO'],
    ['PES.VINCULO.SALVAR', 'criar', 'equipe', { id: vinculo, pessoa_id: cadastro, tipo_codigo: 'SERVIDOR' }, 'SUCESSO'],
    ['PES.VINCULO.ENCERRAR', 'encerrar', 'equipe', { id: vinculo, versao: 1, encerrado_em: '2027-03-01', motivo: 'Ensaio DP-16' }, 'SUCESSO'],
    ['INS.HABILITACAO.SALVAR', 'criar', 'equipe', { id: uuid(32), curso_id: curso, codigo_jupiter: '0300', nome: 'Habilitação fictícia C', nome_curto: 'Fictícia C' }, 'SUCESSO'],
    ['DOC.ARQUIVO.RECEBER', 'receber PDF', 'aluno', { arquivos: [{ id: uuid(33), tipo_codigo: 'RG', nome_arquivo: 'dp16.pdf', conteudo_base64: pdf }] }, 'SUCESSO'],
    ['SOL.RECIBO.REENVIAR', 'reenviar', 'aluno', { solicitacao_id: pedido }, 'SUCESSO'],
    ['SOL.RECIBO.REENVIAR', 'recibo recente', 'aluno', { solicitacao_id: pedido }, 'CONFLITO'],
    ['SOL.IDENTIFICACAO.DECIDIR', 'vincular', 'equipe', { id: uuid(34), solicitacao_id: pendente, pessoa_id: aluno, decisao: 'VINCULADA', versao: 1 }, 'SUCESSO'],
    ['PES.PESSOA.INCORPORAR', 'incorporar com vínculos', 'equipe', { id: aluno, fica_id: cadastro, versao: 1, versao_fica: 1 }, 'SUCESSO'],
    ['ACE.ATRIBUICAO.CONCEDER', 'conceder', 'equipe', { id: uuid(35), pessoa_id: cadastro, modulo: 'ins', perfil: 'LEITOR' }, 'SUCESSO'],
    ['ACE.IDENTIDADE.BLOQUEAR', 'bloquear', 'equipe', { id: contaAluno, versao: 2, bloquear: true, motivo: 'Ensaio DP-16' }, 'SUCESSO'],
    ['ACE.ATRIBUICAO.REVOGAR', 'revogar e encerrar sessão', 'equipe', { id: perfilPes, versao: 1, motivo: 'Ensaio DP-16' }, 'SUCESSO'],
    ['PES.PESSOA.SALVAR', 'após revogação', 'equipe', { ...dadosPessoa, id: uuid(36) }, 'NEGADO'],
  ];
  const medicoes = [];
  for (const [i, [operacao, caso, ator, dados, esperado, repetir]] of casos.entries()) {
    const medicao = medidor(db);
    const servico = criarServico({ env: AMBIENTE, db: medicao.db });
    const r = await servico.alterar(operacao, {
      identidade: identidade[ator], dados, execucao_id: uuid(100 + (repetir ?? i)),
    });
    if (r.resposta !== esperado || !r.custo || medicao.lote.instrucoes !== r.custo.instrucoes) {
      throw new Error(operacao + ' (' + caso + '): esperava ' + esperado + ', recebeu ' + r.resposta + ' ' + (r.motivo ?? ''));
    }
    medicoes.push({ operacao, caso, resposta: r.resposta, ...custos(medicao) });
  }
  const consultas = [
    ['PES.PESSOA.ABRIR', db => pessoa(db, cadastro), r => r?.id === cadastro],
    ['SOL.PROPRIAS.CONSULTAR', db => propriosDaConta(db, contaAluno), r => r.length === 2],
    ['AUD.EVENTOS.CONSULTAR', db => eventosDe(db, 'pes_pessoas', aluno), r => r.length >= 1],
  ];
  for (const [operacao, consulta, confere] of consultas) {
    const medicao = medidor(db);
    if (!confere(await consulta(medicao.db)) || medicao.foraDoLote.gravadas !== 0 || medicao.foraDoLote.instrucoes < 1) {
      throw new Error(operacao + ': a consulta do cenário divergiu.');
    }
    medicoes.push({ operacao, caso: 'consulta do núcleo', resposta: 'OK', ...custos(medicao) });
  }
  return medicoes;
}

function custos({ lote, foraDoLote }) {
  return {
    lidas: lote.lidas + foraDoLote.lidas,
    gravadas: lote.gravadas + foraDoLote.gravadas,
    lote,
    fora_do_lote: foraDoLote,
  };
}
