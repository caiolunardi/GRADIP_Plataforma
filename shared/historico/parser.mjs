// Extração adaptada de HistoricoParser.html, legado 01f944dd; PDF.js injetado.
  // Mantém em sincronia manual com PARSER_VERSION em config.mjs — ao
  // mudar a lógica de extração abaixo, suba os dois valores juntos.
  // v1.1.0: disciplinas lidas pela posição das colunas da tabela.
  var HISTORICO_PARSER_VERSION_CLIENTE = "HistoricoParser-v1.1.0";


  // Mesma lista de HISTORICO_STATUS_DISCIPLINA_CONHECIDOS em
  // HistoricoConfig.gs — duplicada aqui só porque este arquivo
  // roda no navegador e não enxerga constantes do servidor. Usada
  // apenas para gerar avisos (nunca para rejeitar uma disciplina).
  var STATUS_CONHECIDOS = [
    "A", "T", "MA", "RN", "RA", "DI", "RF", "DS", "AE",
    "I", "IR", "IT", "IP", "P", "IL"
  ];

  function base64ParaBytes(base64) {
    var binario = atob(base64);
    var bytes = new Uint8Array(binario.length);
    for (var i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    return bytes;
  }

  // Separa os campos de uma linha de disciplina lida pelas colunas. Não
  // é espaço em branco, então sobrevive a montarLinha e nunca aparece
  // no texto do histórico.
  var SEPARADOR = "\u001F";
  var PADRAO_SIGLA = /^([A-Z]{2,5}\d{3,5}|\d{7})\b/;
  var COLUNAS_NUMERICAS = ["AU", "TR", "CH", "CE", "CP", "EXT", "ATPA", "FREQ"];

  // Acha o cabeçalho da tabela (Sigla, AU, TR...) e devolve onde cada
  // coluna fica. Sem ele, a página segue pela leitura só de texto.
  function localizarColunas(itens) {
    var sigla = itens.find(function (it) {
      return it.texto === "Sigla" && itens.some(function (o) { return o.texto === "AU" && Math.abs(o.y - it.y) <= 2; });
    });
    if (!sigla) return null;
    var achar = function (rotulo) {
      return itens.find(function (it) { return it.texto === rotulo && Math.abs(it.y - sigla.y) <= 2; });
    };
    var cabecalhos = COLUNAS_NUMERICAS.map(achar);
    var nota = achar("NOTA");
    if (!nota || !cabecalhos.every(Boolean)) return null;
    return {
      y: sigla.y,
      sigla: sigla.x,
      inicioNumeros: cabecalhos[0].x - 5,
      nota: nota.x - 5,
      direitas: cabecalhos.map(function (c) { return c.x + c.largura; })
    };
  }

  // Troca os pedaços de cada disciplina por uma linha única com todos os
  // campos. Os números são alinhados à direita na tabela, então a borda
  // direita diz a coluna, mesmo com colunas vazias no meio. O nome pode
  // ocupar mais de uma linha, acima e abaixo da linha da sigla. Se algum
  // pedaço não couber em coluna nenhuma, a linha fica como estava.
  function juntarDisciplinasPorColuna(itens) {

    var colunas = localizarColunas(itens);
    if (!colunas) return itens;

    var linhas = itens
      .filter(function (it) {
        return it.y < colunas.y && Math.abs(it.x - colunas.sigla) <= 5 && PADRAO_SIGLA.test(it.texto) && !/\s/.test(it.texto);
      })
      .map(function (it) { return { sigla: it, nome: [], numeros: {}, final: [], usados: [it], valida: true }; });

    itens.forEach(function (it) {
      if (it.y >= colunas.y || it.x <= colunas.sigla + 5) return;
      var linha = linhas.reduce(function (perto, l) {
        return !perto || Math.abs(l.sigla.y - it.y) < Math.abs(perto.sigla.y - it.y) ? l : perto;
      }, null);
      if (!linha) return;
      var distancia = Math.abs(linha.sigla.y - it.y);

      if (it.x < colunas.inicioNumeros) {
        if (distancia > 9) return;
        linha.nome.push(it);
      } else {
        if (distancia > 2) return;
        if (it.x >= colunas.nota) {
          linha.final.push(it);
        } else {
          var direita = it.x + it.largura;
          var indice = colunas.direitas.findIndex(function (d) { return Math.abs(d - direita) <= 9; });
          if (indice === -1 || !/^\d+([.,]\d+)?$/.test(it.texto) || linha.numeros[indice] !== undefined) {
            linha.valida = false;
            return;
          }
          linha.numeros[indice] = it.texto;
        }
      }
      linha.usados.push(it);
    });

    var usados = new Set();
    var juntas = linhas.filter(function (l) { return l.valida && l.nome.length > 0; }).map(function (l) {
      l.usados.forEach(function (it) { usados.add(it); });
      var porX = function (a, b) { return a.x - b.x; };
      var nome = l.nome.sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); }).map(function (it) { return it.texto; }).join(" ");
      var final = l.final.sort(porX).map(function (it) { return it.texto; }).join(" ");
      var campos = [l.sigla.texto, nome].concat(
        COLUNAS_NUMERICAS.map(function (_, i) { return l.numeros[i] || ""; }), final);
      return Object.assign({}, l.sigla, { texto: campos.join(SEPARADOR) });
    });

    return itens.filter(function (it) { return !usados.has(it); }).concat(juntas);

  }

  // Reconstrói o texto de uma página aproximando o efeito de
  // "pdftotext -layout": agrupa os itens de texto por posição Y
  // (mesma "linha" visual) e, dentro da linha, ordena por X.
  function agruparItensEmLinhas(items) {

    var comPosicao = items
      .filter(function (it) { return it && typeof it.str === "string"; })
      .map(function (it) {
        return { texto: it.str, x: it.transform[4], y: it.transform[5], altura: it.height || 10, largura: it.width || 0 };
      });

    comPosicao = juntarDisciplinasPorColuna(
      comPosicao.map(function (it) { return Object.assign(it, { texto: it.texto.trim() }); }).filter(function (it) { return it.texto; })
    );

    comPosicao.sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });

    var linhas = [];
    var linhaAtual = [];
    var yLinhaAtual = null;

    comPosicao.forEach(function (item) {
      var novaLinha = yLinhaAtual === null || Math.abs(item.y - yLinhaAtual) > Math.max(3, item.altura * 0.6);
      if (novaLinha) {
        if (linhaAtual.length > 0) linhas.push(montarLinha(linhaAtual));
        linhaAtual = [item];
        yLinhaAtual = item.y;
      } else {
        linhaAtual.push(item);
      }
    });
    if (linhaAtual.length > 0) linhas.push(montarLinha(linhaAtual));

    return linhas;

  }

  function montarLinha(itensDaLinha) {
    itensDaLinha.sort(function (a, b) { return a.x - b.x; });
    return itensDaLinha.map(function (it) { return it.texto; }).join(" ").replace(/\s+/g, " ").trim();
  }

  async function reconstruirTexto(bytes, pdfjsLib) {
    var pdf;
    try {
      pdf = await pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
      if (pdf.numPages > 200) throw new Error('HISTORICO_EXTENSO_DEMAIS');
      var textoCompleto = "";
      for (var p = 1; p <= pdf.numPages; p++) {
        var pagina = await pdf.getPage(p);
        var conteudo = await pagina.getTextContent();
        var linhas = agruparItensEmLinhas(conteudo.items);
        textoCompleto += linhas.join("\n") + "\n";
      }
      return textoCompleto;
    } finally { if (pdf && typeof pdf.destroy === 'function') await pdf.destroy(); }
  }

  /*=====================================================
    Extração por seções (todas defensivas: campo não
    encontrado = null, NUNCA 0 ou string vazia tratada
    como "cumprido").
  =====================================================*/

  function extrairCabecalho(texto) {

    var doc = { nusp: null, nome: null, cursoCodigoDocumento: null, habilitacaoCodigoDocumento: null, habilitacaoNomeDocumento: null };

    var mAluno = texto.match(/Aluno:\s*(\d+)\s*\/\s*\d+\s*-\s*([^\n]+)/);
    if (mAluno) {
      doc.nusp = mAluno[1].trim();
      doc.nome = mAluno[2].trim();
    }

    var mCurso = texto.match(/Curso:\s*(\d+)\s*\/\s*(\d+)\s*-\s*[^\n]*\n\s*([^\n]+)/);
    if (mCurso) {
      doc.cursoCodigoDocumento = mCurso[1].trim();
      doc.habilitacaoCodigoDocumento = mCurso[2].trim();
      doc.habilitacaoNomeDocumento = mCurso[3].trim();
    }

    return doc;

  }

  // Linha montada por juntarDisciplinasPorColuna. Coluna de crédito em
  // branco vale 0 quando a outra está preenchida. Atividade
  // extensionista (AEX) não tem crédito nem situação, só horas de EXT.
  function lerDisciplinaPorColunas(linha, avisos) {
    var c = linha.split(SEPARADOR);
    var n = {};
    COLUNAS_NUMERICAS.forEach(function (rotulo, i) { n[rotulo] = c[i + 2] ? numeroOuNulo(c[i + 2]) : null; });
    var temCredito = n.AU !== null || n.TR !== null;
    var mStatus = c[c.length - 1].match(/(?:^|\s)([A-Z]{1,2})$/);
    var status = mStatus ? mStatus[1] : null;
    if (status || !/^AEX/.test(c[0])) avisarSituacao(c[0], status, avisos);
    return {
      sigla: c[0],
      nome: c[1],
      au: temCredito ? (n.AU || 0) : null,
      tr: temCredito ? (n.TR || 0) : null,
      status: status,
      ch: n.CH,
      ce: n.CE,
      cp: n.CP,
      ext: n.EXT
    };
  }

  function avisarSituacao(sigla, status, avisos) {
    if (!status) {
      avisos.push("Disciplina " + sigla + ": não identifiquei a situação (status) nessa linha do histórico — confira manualmente.");
    } else if (STATUS_CONHECIDOS.indexOf(status) === -1) {
      avisos.push("Disciplina " + sigla + ": situação \"" + status + "\" não está na lista de códigos conhecidos — confira a legenda do histórico.");
    }
  }

  function extrairDisciplinasDoBloco(textoBloco, avisos) {

    var linhas = textoBloco.split("\n").map(function (l) { return l.trim(); });
    var padraoSigla = PADRAO_SIGLA;
    var disciplinas = [];

    linhas.forEach(function (linha, indice) {

      if (!linha) return;
      var m = linha.match(padraoSigla);
      if (!m) return;

      if (linha.indexOf(SEPARADOR) !== -1) {
        disciplinas.push(lerDisciplinaPorColunas(linha, avisos));
        return;
      }

      var sigla = m[1];
      var resto = linha.slice(m[0].length).trim();
      var tokens = resto.split(/\s+/).filter(function (t) { return t !== ""; });
      if (tokens.length === 0) return;

      var ultimo = tokens[tokens.length - 1];
      var status = null;
      var tokensSemStatus = tokens;
      if (/^[A-Z]{1,2}$/.test(ultimo)) {
        status = ultimo;
        tokensSemStatus = tokens.slice(0, -1);
      }

      var i = 0;
      var nomeTokens = [];
      while (i < tokensSemStatus.length && !/^[\d.,]+$/.test(tokensSemStatus[i])) {
        nomeTokens.push(tokensSemStatus[i]);
        i++;
      }

      var numericos = tokensSemStatus.slice(i)
        .map(function (t) { return Number(String(t).replace(",", ".")); })
        .filter(function (n) { return !isNaN(n); });

      var nome = nomeTokens.join(" ");
      if (!nome) {
        // Nome de disciplina longo que quebrou em 2 linhas na
        // diagramação original do PDF, com a linha de sigla+números
        // "encaixada" entre as duas metades do nome — confirmado ao
        // ler HP.pdf/HB.pdf reais (ex.: sigla 5940680). Sigla e
        // status (o que decide a análise) já foram lidos acima;
        // isto aqui é só cosmético pro relatório.
        var anterior = indice > 0 ? linhas[indice - 1] : "";
        var seguinte = indice < linhas.length - 1 ? linhas[indice + 1] : "";
        var partes = [anterior, seguinte].filter(function (l) { return l && !padraoSigla.test(l); });
        nome = partes.join(" ").trim() || null;
      }

      avisarSituacao(sigla, status, avisos);

      disciplinas.push({
        sigla: sigla,
        nome: nome,
        au: numericos.length > 0 ? numericos[0] : null,
        tr: numericos.length > 1 ? numericos[1] : null,
        status: status
      });

    });

    return disciplinas;

  }

  // Classifica um bloco de semestre em exatamente 3 situações — NUNCA
  // infere "Trancamento Total" pela ausência de disciplinas/créditos
  // (isso era um falso positivo da versão anterior desta função):
  //   1) texto "Trancamento Total" explícito no bloco → trancamentoTotal
  //      (o ÚNICO jeito de chegar em trancamentoTotal:true);
  //   2) bloco com disciplina(s) e/ou créditos > 0, sem o texto
  //      explícito → semestre acadêmico normal;
  //   3) bloco vazio (sem disciplina e sem crédito) e SEM o texto
  //      explícito → não dá pra decidir automaticamente entre
  //      "trancamento não rotulado no PDF" e "falha de extração" —
  //      marca estruturaInconsistente:true, que o motor server-side
  //      (historicoAvaliarEstruturaExtracao_ em HistoricoMotor.gs) usa
  //      pra forçar CONFERIR, em vez de silenciosamente tratar como
  //      trancamento (ou como semestre normal).
  function classificarBlocoSemestre_(temTextoTrancamentoExplicito, quantidadeDisciplinas, creditosNoSemestre) {

    if (temTextoTrancamentoExplicito) {
      return { trancamentoTotal: true, estruturaInconsistente: false };
    }

    var semDisciplinasECreditos = quantidadeDisciplinas === 0 &&
      (!creditosNoSemestre || (creditosNoSemestre.aula === 0 && creditosNoSemestre.trabalho === 0));

    if (semDisciplinasECreditos) {
      return { trancamentoTotal: false, estruturaInconsistente: true };
    }

    return { trancamentoTotal: false, estruturaInconsistente: false };

  }

  function extrairSemestres(texto, avisos) {

    var regexCabecalho = /(\d{4})\s*(1|2)º\.\s*Semestre/g;
    var marcadores = [];
    var m;
    while ((m = regexCabecalho.exec(texto)) !== null) {
      marcadores.push({ ano: Number(m[1]), semestre: Number(m[2]), inicio: m.index, fimCabecalho: m.index + m[0].length });
    }

    var idxCreditosObtidos = texto.search(/Cr[ée]ditos obtidos:/i);
    var fimGeral = idxCreditosObtidos === -1 ? texto.length : idxCreditosObtidos;

    var brutos = marcadores.map(function (marcador, i) {

      var inicioBloco = marcador.fimCabecalho;
      var fimBloco = (i + 1 < marcadores.length) ? marcadores[i + 1].inicio : fimGeral;
      var textoBloco = texto.slice(inicioBloco, fimBloco);

      var disciplinasDoBloco = extrairDisciplinasDoBloco(textoBloco, avisos);
      var matchCreditos = textoBloco.match(/Cr[ée]ditos acumulados no Semestre\s+(\d+)\s+(\d+)/i);
      var creditosNoSemestre = matchCreditos ? { aula: Number(matchCreditos[1]), trabalho: Number(matchCreditos[2]) } : null;

      var trancamentoPorTexto = /Trancamento\s*Total/i.test(textoBloco);
      var classificacao = classificarBlocoSemestre_(trancamentoPorTexto, disciplinasDoBloco.length, creditosNoSemestre);

      if (classificacao.estruturaInconsistente) {
        avisos.push(
          "Semestre " + marcador.ano + "/" + marcador.semestre + ": bloco sem disciplinas e sem créditos, e sem " +
          "o texto \"Trancamento Total\" explicitamente nesse trecho — não é possível confirmar automaticamente " +
          "se é um trancamento não rotulado ou uma falha de extração. A análise final deste histórico ficará " +
          "como CONFERIR por causa deste semestre. Confira manualmente."
        );
      }

      return {
        ano: marcador.ano,
        semestre: marcador.semestre,
        trancamentoTotal: classificacao.trancamentoTotal,
        estruturaInconsistente: classificacao.estruturaInconsistente,
        disciplinas: disciplinasDoBloco,
        creditosNoSemestre: creditosNoSemestre
      };

    });

    var vistos = {};
    var semestresUnicos = [];
    brutos.forEach(function (s) {
      var chave = s.ano + "-" + s.semestre;
      if (vistos[chave]) {
        avisos.push("Bloco de semestre " + s.ano + "/" + s.semestre + " apareceu mais de uma vez no PDF — mantive só a primeira ocorrência.");
        return;
      }
      vistos[chave] = true;
      semestresUnicos.push(s);
    });

    return semestresUnicos;

  }

  function numeroOuNulo(valorTexto) {
    if (valorTexto === undefined || valorTexto === null) return null;
    var n = Number(String(valorTexto).trim().replace(",", "."));
    return isNaN(n) ? null : n;
  }

  function extrairTotais(texto, avisos, camposNaoReconhecidos) {

    var totais = {
      creditosObtidos: { aula: null, trabalho: null, total: null },
      creditosPorTipo: {
        obrigatorias: { aula: null, trabalho: null },
        eletivas: { aula: null, trabalho: null },
        livres: { aula: null, trabalho: null }
      },
      cargaHorariaTotal: null,
      cargaHorariaEstagio: null,
      cargaHorariaAAC: null,
      cargaHorariaEXT: null,
      cargaHorariaCP: null,
      mediaPonderadaFinal: null
    };

    var mObtidos = texto.match(/Cr[ée]ditos obtidos:\s*aula\s*:\s*(\d+)\s*trabalho\s*:\s*(\d+)\s*total:\s*(\d+)/i);
    if (mObtidos) {
      totais.creditosObtidos = { aula: Number(mObtidos[1]), trabalho: Number(mObtidos[2]), total: Number(mObtidos[3]) };
    } else {
      camposNaoReconhecidos.push("creditosObtidos");
    }

    var mMedia = texto.match(/Cr[ée]ditos obtidos:.*?M[ée]dia ponderada:\s*([\d.,]+)/i);
    totais.mediaPonderadaFinal = mMedia ? numeroOuNulo(mMedia[1]) : null;
    if (totais.mediaPonderadaFinal === null) camposNaoReconhecidos.push("mediaPonderadaFinal");

    var mObrig = texto.match(/Obrigat[óo]rias\s+(\d+)\s+(\d+)/i);
    if (mObrig) {
      totais.creditosPorTipo.obrigatorias = { aula: Number(mObrig[1]), trabalho: Number(mObrig[2]) };
    } else {
      camposNaoReconhecidos.push("creditosPorTipo.obrigatorias");
    }

    var mEletivas = texto.match(/Opt\.?\s*Eletivas\s+(\d+)\s+(\d+)/i);
    if (mEletivas) {
      totais.creditosPorTipo.eletivas = { aula: Number(mEletivas[1]), trabalho: Number(mEletivas[2]) };
    } else {
      camposNaoReconhecidos.push("creditosPorTipo.eletivas");
    }

    var mLivres = texto.match(/Opt\.?\s*Livres\s+(\d+)\s+(\d+)/i);
    if (mLivres) {
      totais.creditosPorTipo.livres = { aula: Number(mLivres[1]), trabalho: Number(mLivres[2]) };
    } else {
      camposNaoReconhecidos.push("creditosPorTipo.livres");
    }

    var mCargaTotal = texto.match(/Carga Hor[áa]ria Total:\s*([\d.,]+)\s*h\s*\(Est[áa]gio:\s*([\d.,]+)\s*h\)/i);
    if (mCargaTotal) {
      totais.cargaHorariaTotal = numeroOuNulo(mCargaTotal[1]);
      totais.cargaHorariaEstagio = numeroOuNulo(mCargaTotal[2]);
    } else {
      camposNaoReconhecidos.push("cargaHorariaTotal");
      camposNaoReconhecidos.push("cargaHorariaEstagio");
    }

    var mExt = texto.match(/Carga hor[áa]ria total de EXT:\s*([\d.,]+)/i);
    totais.cargaHorariaEXT = mExt ? numeroOuNulo(mExt[1]) : null;
    if (totais.cargaHorariaEXT === null) camposNaoReconhecidos.push("cargaHorariaEXT");

    // Rótulo do campo de AAC não confirmado contra um histórico real
    // do currículo 47012 (HP.pdf/HB.pdf, usados como referência, são
    // do currículo antigo 47011 e não têm essa linha) — tenta as
    // variações mais prováveis; se nenhuma bater, fica null (NUNCA
    // vira 0) e camposNaoReconhecidos registra a ausência, o que faz
    // o motor de regras cair em CONFERIR quando AAC for exigido.
    var mAac = texto.match(/Carga\s*Hor[áa]ria\s*(?:total\s*)?(?:em|de)?\s*AAC\s*:?\s*([\d.,]+)/i);
    totais.cargaHorariaAAC = mAac ? numeroOuNulo(mAac[1]) : null;
    if (totais.cargaHorariaAAC === null) {
      camposNaoReconhecidos.push("cargaHorariaAAC");
      avisos.push("Não encontrei um campo de Carga Horária em AAC neste histórico — ficou como não reconhecido (não é tratado como 0h).");
    }

    return totais;

  }

  /*=====================================================
    Orquestrador público
  =====================================================*/

  function extrairHistoricoTexto(texto, nomeArquivo = "Histórico escolar.pdf") {

    var avisos = [];
    var camposNaoReconhecidos = [];

    try {


      var textoNormalizado = texto || "";
      var pareceHistorico = /HIST[ÓO]RICO ESCOLAR/i.test(textoNormalizado) && /Aluno:/i.test(textoNormalizado);

      if (textoNormalizado.trim().length < 200 || !pareceHistorico) {
        return {
          erro: "PDF_SEM_TEXTO",
          mensagem:
            "Não consegui ler texto reconhecível neste PDF (pode ser um arquivo digitalizado como imagem, ou não é " +
            "um Histórico Escolar da Jupiter). A análise automática não pode prosseguir — necessário conferência manual.",
          parserVersion: HISTORICO_PARSER_VERSION_CLIENTE,
          nomeArquivo: nomeArquivo
        };
      }

      var documento = extrairCabecalho(textoNormalizado);
      if (!documento.nusp) camposNaoReconhecidos.push("documento.nusp");
      if (!documento.nome) camposNaoReconhecidos.push("documento.nome");

      var semestres = extrairSemestres(textoNormalizado, avisos);
      var semestresValidos = semestres.filter(function (s) { return !s.trancamentoTotal; }).length;

      var totais = extrairTotais(textoNormalizado, avisos, camposNaoReconhecidos);

      return {
        documento: documento,
        semestres: semestres,
        semestresValidos: semestresValidos,
        totais: totais,
        camposNaoReconhecidos: camposNaoReconhecidos,
        avisos: avisos,
        parserVersion: HISTORICO_PARSER_VERSION_CLIENTE,
        nomeArquivo: nomeArquivo
      };

    } catch (erro) {
      return {
        erro: "ERRO_ESTRUTURAL",
        mensagem: "Erro ao processar o PDF (" + (erro && erro.message ? erro.message : erro) + ").",
        parserVersion: HISTORICO_PARSER_VERSION_CLIENTE,
        nomeArquivo: nomeArquivo
      };
    }

  }


export { extrairHistoricoTexto, agruparItensEmLinhas, classificarBlocoSemestre_ };
export const PARSER_VERSION = HISTORICO_PARSER_VERSION_CLIENTE;
export async function extrairHistoricoPDF(bytes, pdfjsLib, nomeArquivo = "Histórico escolar.pdf") {
  try {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength > 10 * 1024 * 1024) throw new Error("Arquivo inválido ou acima de 10 MiB.");
    const texto = await reconstruirTexto(bytes.slice(), pdfjsLib);
    return extrairHistoricoTexto(texto, nomeArquivo);
  } catch { return { erro: "ERRO_ESTRUTURAL", mensagem: "Não foi possível ler este PDF. Confira o arquivo manualmente.", parserVersion: PARSER_VERSION, nomeArquivo }; }
}
