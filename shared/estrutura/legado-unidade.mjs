// Algoritmos da Preparacao.gs do legado fixado em PROVENIENCIA.json.
import {normalizarEspacos_,limparTexto_,erroAmigavel_,departamentoDe_,chaveTitulo_} from './legado-importacao.mjs';
const MAX_TEXTO_UNIDADE=2000000,RE_CODIGO_DISCIPLINA=/^(?:[A-Z]{3}\d{4}|\d{7})$/;
const COLUNAS_UNIDADE={'disciplina':'codigo','codigo':'codigo','nome':'nome','ativacao':'ativacao','desativacao':'desativacao','tipo':'tipo','creditos aula':'creditosAula','creditos trabalho':'creditosTrabalho'};
const hashTexto_=s=>s;
const codigosEfetivos_=ctx=>ctx.codigos;
function lerRegistroCsv_(linhas, i, sep) {
  var campos = [], atual = '', aspas = false, fechou = false, erro = null, j = i;
  for (;;) {
    var linha = linhas[j];
    for (var k = 0; k < linha.length; k++) {
      var ch = linha.charAt(k);
      if (aspas) {
        if (ch === '"') { if (linha.charAt(k + 1) === '"') { atual += '"'; k++; } else { aspas = false; fechou = true; } }
        else atual += ch;
      } else if (ch === sep) { campos.push(atual); atual = ''; fechou = false; }
      else if (ch === '"') {
        if (fechou) erro = erro || 'texto depois das aspas de fechamento de um campo';
        else if (atual.trim()) erro = erro || 'aspas no meio de um campo (o campo inteiro precisa estar entre aspas)';
        else atual = '';
        aspas = true; fechou = false;
      } else if (fechou) {
        if (!/\s/.test(ch)) { erro = erro || 'texto depois das aspas de fechamento de um campo'; atual += ch; fechou = false; }
      } else atual += ch;
    }
    if (!aspas) break;
    if (j + 1 >= linhas.length) return { campos: null, erro: erro, fim: j, multilinha: j > i, aberto: true };
    atual += '\n'; j++;
  }
  campos.push(atual);
  return { campos: erro ? null : campos, erro: erro, fim: j, multilinha: j > i, aberto: false };
}

function creditoDaUnidade_(texto) {
  var t = normalizarEspacos_(texto);
  if (!t) return { valor: null };
  var mostra = ' (' + limparTexto_(t, 30) + ')';
  // (1.8.3) Parte decimal só de zeros, com quantos zeros vierem ("3.000",
  // "0002.0000"). A decisão é pelo TEXTO (não por Number, que esconderia
  // uma fração muito pequena); "." e "," são separadores decimais, nunca
  // de milhar.
  if (/^\d+([.,]0+)?$/.test(t)) {
    var inteiro = t.replace(/[.,]0+$/, '').replace(/^0+(?=\d)/, '');
    return inteiro.length <= 4 && Number(inteiro) <= 9999 ? { valor: Number(inteiro) } : { erro: 'acima do máximo aceito, 9999' + mostra };
  }
  if (/^-\s*\d+([.,]\d+)?$/.test(t)) return { erro: 'valor negativo' + mostra };
  if (/^\d+[.,]\d+$/.test(t)) return { erro: 'valor fracionário' + mostra };
  return { erro: 'valor inválido' + mostra };
}

function planoUnidade_(ctx, texto, arquivo) {
  texto = String(texto == null ? '' : texto);
  if (!texto.trim()) throw erroAmigavel_('PACOTE_INVALIDO', 'O arquivo está vazio.');
  if (texto.length > MAX_TEXTO_UNIDADE) throw erroAmigavel_('PACOTE_INVALIDO', 'Arquivo grande demais para a lista de disciplinas por unidade.');
  if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);
  var linhas = texto.replace(/\r\n?/g, '\n').split('\n');
  var cab = linhas[0] || '';
  var sep = [';', '\t', ','].reduce(function (m, s) { return cab.split(s).length > cab.split(m).length ? s : m; }, ';');
  var cabecalho = lerRegistroCsv_(linhas, 0, sep);
  if (cabecalho.erro || cabecalho.aberto || cabecalho.multilinha) {
    var defeito = cabecalho.erro || (cabecalho.aberto ? 'aspas não encerradas' : 'campo entre aspas com quebra de linha');
    throw erroAmigavel_('PACOTE_INVALIDO', 'O cabeçalho do arquivo (linha 1) está malformado: ' + defeito + '. Nada foi lido. Use o CSV exportado do Júpiter (Lista de disciplinas por unidade) sem edição.');
  }
  var brutos = cabecalho.campos.map(chaveTitulo_);
  var titulos = brutos.map(function (t) { return COLUNAS_UNIDADE[t] || null; });
  // A "Lista de disciplinas por unidade" tem Disciplina, Nome e Ativação e
  // NÃO tem Currículo (o CSV da "Grade curricular" tem Currículo).
  if (titulos.indexOf('codigo') < 0 || titulos.indexOf('nome') < 0 || titulos.indexOf('ativacao') < 0 || brutos.indexOf('curriculo') >= 0) {
    throw erroAmigavel_('PACOTE_INVALIDO', 'Este arquivo não parece ser a "Lista de disciplinas por unidade" do Júpiter: as colunas esperadas são Disciplina, Nome, Ativação, Desativação, Tipo, Créditos aula e Créditos trabalho. Confira o relatório escolhido (Júpiter › Estrutura Curricular › Relatórios › Lista de disciplinas por unidade).');
  }
  var efetivos = codigosEfetivos_(ctx);
  var novas = [], invalidas = [], vistos = {};
  var conhecidas = 0, repetidas = 0, total = 0, totalInvalidas = 0;
  // (1.8.3) "ate" = última linha de um registro descartado que ocupa várias linhas.
  function ignorar(linha, motivo, ate) {
    totalInvalidas++;
    if (invalidas.length < 50) invalidas.push(ate && ate !== linha ? { linha: linha, ate: ate, motivo: motivo } : { linha: linha, motivo: motivo });
  }
  var ultima = linhas.length;
  while (ultima > 1 && !linhas[ultima - 1].trim()) ultima--;   // última linha física com conteúdo (1 = cabeçalho)
  for (var i = 1; i < linhas.length; i++) {
    if (!linhas[i].trim()) continue;
    total++;
    if (total > 5000) throw erroAmigavel_('PACOTE_INVALIDO', 'O arquivo tem linhas demais (mais de 5.000).');
    // (1.8.2) Tudo é validado ANTES de classificar como repetida/conhecida:
    // uma linha malformada nunca é contada como "já está na lista".
    var reg = lerRegistroCsv_(linhas, i, sep);
    // (1.8.3) Campo entre aspas que não fecha na mesma linha:
    //  - fecha mais adiante e o registro termina bem → o registro INTEIRO
    //    (todas as suas linhas) é descartado e a leitura continua depois dele;
    //  - não fecha até o fim do arquivo, ou fecha de forma inválida (fim do
    //    registro ambíguo) → nada a partir desta linha é lido.
    // Nunca se procura "a próxima linha que parece disciplina".
    if (reg.aberto) {
      ignorar(i + 1, 'aspas não encerradas: o campo aberto nesta linha não fecha até o fim do arquivo' +
        (ultima > i + 1 ? '; as linhas ' + (i + 1) + ' a ' + ultima + ' ficam dentro dele e nenhuma foi lida' : ''), ultima);
      break;
    }
    if (reg.multilinha && reg.erro) {
      ignorar(i + 1, 'aspas não encerradas na mesma linha e aspas malformadas adiante (' + reg.erro + '): não dá para saber onde o registro termina; nada a partir da linha ' + (i + 1) + ' foi lido', ultima);
      break;
    }
    if (reg.multilinha) {
      ignorar(i + 1, 'aspas não encerradas na mesma linha: campo entre aspas com quebra de linha (linhas ' + (i + 1) + ' a ' + (reg.fim + 1) + ') não é aceito; o registro inteiro foi descartado', reg.fim + 1);
      i = reg.fim;
      continue;
    }
    if (reg.erro) { ignorar(i + 1, reg.erro); continue; }
    var partes = reg;
    var sobra = partes.campos.slice(brutos.length).filter(function (x) { return normalizarEspacos_(x) !== ''; });
    if (sobra.length) { ignorar(i + 1, 'mais colunas preenchidas que o cabeçalho (' + partes.campos.length + ' em vez de ' + brutos.length + '); confira separadores e aspas'); continue; }
    var o = {};
    titulos.forEach(function (campo, k) { if (campo) o[campo] = normalizarEspacos_(partes.campos[k] || ''); });
    var codigo = String(o.codigo || '').toUpperCase().replace(/\s+/g, '');
    if (!RE_CODIGO_DISCIPLINA.test(codigo)) { ignorar(i + 1, 'código "' + (o.codigo || '') + '" não reconhecido'); continue; }
    if (!o.nome) { ignorar(i + 1, codigo + ' sem nome'); continue; }
    var aula = creditoDaUnidade_(o.creditosAula), trab = creditoDaUnidade_(o.creditosTrabalho);
    var problemas = [];
    if (aula.erro) problemas.push('Créditos-aula: ' + aula.erro);
    if (trab.erro) problemas.push('Créditos-trabalho: ' + trab.erro);
    if (problemas.length) { ignorar(i + 1, codigo + ' — ' + problemas.join('; ')); continue; }
    if (vistos[codigo]) { repetidas++; continue; }
    vistos[codigo] = true;
    if (efetivos[codigo]) { conhecidas++; continue; }
    novas.push({
      codigo: codigo, nome: limparTexto_(o.nome, 300), departamento: departamentoDe_(codigo),
      creditosAula: aula.valor, creditosTrabalho: trab.valor, ch: chCalculada_(aula.valor, trab.valor),
      ativacao: /^\d{2}\/\d{2}\/\d{4}$/.test(o.ativacao || '') ? o.ativacao : null,
      desativacao: /^\d{2}\/\d{2}\/\d{4}$/.test(o.desativacao || '') ? o.desativacao : null,
      tipo: o.tipo || ''
    });
  }
  var assinatura = hashTexto_(JSON.stringify({ novas: novas, conhecidos: Object.keys(efetivos).sort() }));
  return {
    assinatura: assinatura, arquivo: limparTexto_(arquivo, 120) || '', total: total,
    novas: novas, conhecidas: conhecidas, repetidas: repetidas, invalidas: invalidas,
    totalInvalidas: totalInvalidas
  };
}

function chCalculada_(aula, trabalho) {
  if (aula == null && trabalho == null) return null;
  return 15 * (aula || 0) + 30 * (trabalho || 0);
}

export {planoUnidade_,creditoDaUnidade_};
