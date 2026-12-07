// Adaptado de HistoricoConfig.gs, legado 01f944dd. Regras acadêmicas preservadas.
const HISTORICO_HABILITACOES = {
  psi: {
    chave: "psi",
    habilitacaoCodigo: "0",
    nome: "Formação de Psicólogo(a)",
    chaveConcluiu: "psiConcluiu",
    chaveRequisitos: "psiRequisitos",
    // String EXATA usada na aba INFOS da planilha Diplomas pra
    // localizar o arquivo do aluno (ver HistoricoArquivos.gs).
    //
    // RODADA A: trocado de "Histórico Escolar Final USP (...)" para
    // "Histórico Escolar Sujo USP (...)" — na época, entendeu-se
    // empiricamente que o documento "Final" não continha toda a
    // estrutura necessária pra análise automática. Valor puramente
    // histórico — nunca mais um valor de runtime a partir da RODADA
    // B/C, abaixo.
    //
    // RODADA B/C: revertido de "Sujo" para "Final" — essa premissa foi
    // considerada equivocada NAQUELE momento. Também um valor
    // puramente histórico agora: a RODADA B/C.1 (a mais recente,
    // abaixo) corrige de novo.
    //
    // RODADA B/C.1 (correção de conformidade — item 2 da especificação
    // desta rodada): "Final" também estava errado, por um motivo
    // DIFERENTE do que motivou a troca pra "Sujo" na RODADA A —
    // "Histórico Escolar Final USP" é OUTRO documento da Jupiter,
    // igualmente incompleto pra análise automática. O documento correto,
    // que de fato contém toda a estrutura necessária (disciplinas,
    // totais de crédito, estágio, AAC, EXT, tabela final por
    // obrigatoriedade e demais dados que o parser já extrai), é o
    // "HISTÓRICO ESCOLAR COMPLETO" — por isso o TIPO DE ARQUIVO
    // operacional (o rótulo usado na aba INFOS/upload pra localizar o
    // PDF dentro da pasta do aluno) passa a ser "Completo". "Final" e
    // "Sujo" NUNCA MAIS existem como valor de runtime em lugar nenhum
    // deste módulo a partir desta rodada — só nestes comentários,
    // como histórico. Isso continua sendo só o RÓTULO do arquivo: o
    // CONTEÚDO/extração/regras não mudam por causa dele. Continua SEM
    // fallback nenhum: se "Completo" não for encontrado na pasta, o
    // arquivo é tratado como indisponível (CONFERIR auditado) — em
    // nenhuma hipótese o sistema procura por "Final" ou "Sujo" no
    // lugar dele.
    tipoArquivoInfos: "Histórico Escolar Completo USP (Psicólogo)",
    implementado: true
  },
  bach: {
    chave: "bach",
    habilitacaoCodigo: "100",
    nome: "Bacharelado",
    chaveConcluiu: "bachConcluiu",
    chaveRequisitos: "bachRequisitos",
    tipoArquivoInfos: "Histórico Escolar Completo USP (Bacharelado)",
    implementado: true
  },
  lic: {
    chave: "lic",
    habilitacaoCodigo: "200",
    nome: "Licenciatura",
    chaveConcluiu: "licConcluiu",
    chaveRequisitos: "licRequisitos",
    tipoArquivoInfos: "Histórico Escolar Completo USP (Licenciatura)",
    // Licenciatura fica de fora da lógica automática nesta versão —
    // ver historicoMontarResultadoNaoImplementado_ em HistoricoMotor.gs.
    implementado: false
  }
};

function historicoTodasChaves_() {
  return ["psi", "bach", "lic"];
}

function historicoConfigHabilitacao_(chave) {
  const cfg = HISTORICO_HABILITACOES[chave];
  if (!cfg) throw new Error(`Habilitação desconhecida para análise de histórico: "${chave}".`);
  return cfg;
}

// RODADA B/C — sentido inverso de historicoConfigHabilitacao_: dado um
// "habilitacao_codigo" já persistido numa linha de ANALISE_HISTORICO
// (ex.: "0", "100", "200"), devolve a chave psi/bach/lic
// correspondente. Usado só na RECONSTRUÇÃO de sessões já persistidas
// (HistoricoConsultas.gs) — o fluxo de análise ao vivo nunca precisa
// disso, porque já sabe a chave de antemão. Devolve null (nunca lança
// erro) pra um código desconhecido — uma linha antiga/corrompida com
// um código que não bate com nenhuma habilitação atual não pode
// derrubar a reconstrução da sessão inteira; quem chama decide como
// mostrar isso (ver historicoReconstruirResultadoDeLinha_).
function historicoChavePorHabilitacaoCodigo_(habilitacaoCodigo) {
  const codigo = String(habilitacaoCodigo === null || habilitacaoCodigo === undefined ? "" : habilitacaoCodigo).trim();
  const encontrada = historicoTodasChaves_().find(chave => HISTORICO_HABILITACOES[chave].habilitacaoCodigo === codigo);
  return encontrada || null;
}

// RODADA B/C — validador genérico de formato UUID (v1-v5, o mesmo
// padrão 8-4-4-4-12 hexadecimal já usado por validarFormatoRegistroId_
// em DiplomasBackend.gs para Registro ID). Existe uma cópia própria
// aqui — em vez de reaproveitar validarFormatoRegistroId_ direto —
// porque aquela função lança sempre a mesma mensagem fixa ("Identificador
// de registro inválido"), específica de Registro ID; um erro de
// sessaoAnaliseId malformado precisa de uma mensagem que fale de
// SESSÃO, não de registro, pra não confundir quem for investigar um
// erro no futuro. A REGEX em si é a mesma (não é lógica de negócio
// nova, só uma forma), então não há duplicação de decisão, só de
// validação sintática pura.
function historicoValidarFormatoUuid_(valor, rotulo) {
  if (!valor || typeof valor !== "string" ||
      !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(valor)) {
    throw new Error(`${rotulo || "Identificador"} inválido (esperado um UUID).`);
  }
}

// Vocabulário de resultado — adota literalmente o mesmo vocabulário
// já definido na aba DICIONARIO da planilha de Regras Curriculares
// (domínio RESULTADO_ANALISE), em vez de inventar um segundo nome
// pro mesmo conceito. Mantém a auditoria e o motor sempre alinhados
// com o que a planilha já documenta como contrato.
const HISTORICO_RESULTADO = {
  APTO: "APTO",
  NAO_APTO: "NAO_APTO",
  CONFERIR: "CONFERIR"
};

// Domínio STATUS_RECONCILIACAO da mesma aba DICIONARIO — usado pra
// checagem de identidade (NUSP do registro x NUSP do PDF) e de
// completude da extração, ANTES de qualquer avaliação de regra.
const HISTORICO_STATUS_RECONCILIACAO = {
  OK: "OK",
  ERRO_ASSOCIACAO_DOCUMENTO: "ERRO_ASSOCIACAO_DOCUMENTO",
  HABILITACAO_FALTANDO: "HABILITACAO_FALTANDO",
  EXTRACAO_INCOMPLETA: "EXTRACAO_INCOMPLETA"
};

// Letras de situação de disciplina reconhecidas no histórico da
// Jupiter (aba "Legenda" do próprio histórico) — usado só pra gerar
// avisos quando aparece uma letra fora dessa lista (nunca pra
// rejeitar; o status é sempre preservado literalmente).
const HISTORICO_STATUS_DISCIPLINA_CONHECIDOS = [
  "A", "T", "MA", "RN", "RA", "DI", "RF", "DS", "AE",
  "I", "IR", "IT", "IP", "P", "IL"
];

export const PARSER_VERSION = "HistoricoParser-v1.0.0";
export const ENGINE_VERSION = "HistoricoEngine-v2.0.1-d1.1";
export { HISTORICO_HABILITACOES, historicoConfigHabilitacao_, HISTORICO_RESULTADO, HISTORICO_STATUS_RECONCILIACAO };
