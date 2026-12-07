// Validação e planejamento deterministas do legado @ 01f944dd429880365e681a8cfb2c3746f5243930.
// Mantidas as funções; SHA-256 passa a Web Crypto no invólucro assíncrono.
var LIMITES_PACOTE = { curriculos: 30, disciplinas: 3000, vinculos: 30000, requisitos: 60000 };
var CAMPOS_COMPARTILHADOS = ['nome', 'creditosAula', 'creditosTrabalho', 'ch', 'ce', 'cp', 'atpa'];
var CAMPOS_NUMERICOS_COMPARTILHADOS = ['creditosAula', 'creditosTrabalho', 'ch', 'ce', 'cp', 'atpa'];
var CAMPOS_SO_PDF = ['versao', 'ext'];
var ROTULO_CAMPO = {
  nome: 'Nome', creditosAula: 'Créditos-aula', creditosTrabalho: 'Créditos-trabalho', ch: 'CH total (h)',
  ce: 'Estágio – CE (h)', cp: 'Práticas – CP (h)', atpa: 'ATPA (h)', versao: 'Versão', ext: 'Extensão – EXT (h)'
};
var SITUACAO = { NA: 'Na estrutura atual', FORA: 'Fora da estrutura atual' };
var MAX_ITENS_PREVIA = 400;
var CAMPOS_INFO_NUMERICOS = ['duracaoIdeal', 'duracaoMinima', 'duracaoMaxima', 'chAulaObrigatoria', 'chTrabalhoObrigatoria', 'chObrigatoria',
  'chAulaEletiva', 'chTrabalhoEletiva', 'chEletiva', 'chAulaLivre', 'chTrabalhoLivre', 'chLivre', 'chDisciplinas',
  'estagio', 'aac', 'aexApolo', 'extensaoOptativas', 'chDisciplinasMaisAac', 'extensaoTotal', 'extensaoPercentual', 'totalGeral'];
var CAMPOS_INFO_TEXTO = ['dataAtivacao', 'dataDesativacao', 'informacoesEspecificas'];
var DEPARTAMENTOS = {
  PSA: 'PSA',
  PSC: 'PSC',
  PSE: 'PSE',
  PST: 'PST',
  INTER: 'Interdepartamental',
  OUTRA: 'Outra unidade'
};
var ROTULO_TIPO = {
  OBRIGATORIA: 'Obrigatória',
  OPTATIVA_ELETIVA: 'Optativa eletiva',
  OPTATIVA_LIVRE: 'Optativa livre'
};
const MAX_ITENS_REVISAO=7000;
const hashTexto_=s=>s;
const formatarData_=d=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo'}).format(new Date(d));
const formatarDataHora_=d=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(d));
function aplicarInfoCurriculo_(plano, final, c, infoCur, linha, agora, p) {
  var grade = { aula: null, trab: null };
  var obrig = final.vinculos.filter(function (x) { return x.curriculo === c.codigo && x.tipo === 'OBRIGATORIA'; });
  if (obrig.length) {
    var completo = true, aula = 0, trab = 0;
    obrig.forEach(function (x) {
      var d = final.disciplinas[x.codigo];
      if (!d || d.creditosAula == null || d.creditosTrabalho == null) { completo = false; return; }
      aula += d.creditosAula; trab += d.creditosTrabalho;
    });
    if (completo) grade = { aula: aula * 15, trab: trab * 30 };
  }
  var aacAnterior = linha.aacHoras == null ? null : linha.aacHoras;
  var r = conferirInfoCurriculo_(c.info, grade, aacAnterior);
  var titulo = {};
  COLUNAS[ABAS.CURRICULOS].forEach(function (col) { titulo[col.chave] = col.titulo; });
  titulo.aac = titulo.aacHoras;
  var gravados = 0;
  var lista = Object.keys(r.campos).map(function (k) {
    var info = r.campos[k];
    var campoLinha = k === 'aac' ? 'aacHoras' : k;
    var antes = linha[campoLinha] == null ? null : linha[campoLinha];
    var gravado = false;
    if (Object.prototype.hasOwnProperty.call(r.aceitos, k) && !(k === 'aac' && antes !== null) && antes !== info.valor) {
      linha[campoLinha] = info.valor;
      gravado = true;
      gravados++;
      plano.revisao.itens.push({
        tipo: 'Informações do currículo', codigo: c.codigo, nome: infoCur.nome, campo: titulo[campoLinha] || k,
        valor: k === 'informacoesEspecificas' ? String(info.valor).slice(0, 120) + (String(info.valor).length > 120 ? '…' : '') : info.valor,
        anterior: antes, paginas: c.info.pagina ? [c.info.pagina] : [], situacao: info.situacao
      });
    }
    return { campo: k, rotulo: titulo[campoLinha] || k, valor: k === 'informacoesEspecificas' && info.valor ? '(texto, ' + String(info.valor).length + ' caracteres)' : info.valor, situacao: info.situacao, gravado: gravado, anterior: antes };
  });
  if (gravados) { linha.infoPdfEm = agora; plano.complementos.infoCurriculos++; }
  plano.infoConferencia.push({
    curriculo: c.codigo, habilitacao: infoCur.nome, pagina: c.info.pagina || null,
    relacoes: r.relacoes, campos: lista,
    inconsistentes: lista.filter(function (x) { return x.situacao === 'inconsistente'; }).length,
    gravados: gravados
  });
}

function chaveTitulo_(texto) {
  return semAcento_(normalizarEspacos_(texto)).toLowerCase();
}

function compararOfertaERequisitos_(plano, base, habCompleta, habDe) {
  var final = plano.final;
  // Ofertas das habilitações regravadas, por "habilitação|código".
  function porChave(lista) {
    var m = {};
    lista.forEach(function (v) { if (habCompleta[habDe(v.curriculo)]) m[habDe(v.curriculo) + '|' + v.codigo] = v; });
    return m;
  }
  var antes = porChave(base.vinculos), depois = porChave(final.vinculos);
  var novas = {};
  plano.mudancas.novas.forEach(function (n) { novas[n.codigo] = true; });
  var chaves = {};
  Object.keys(antes).concat(Object.keys(depois)).forEach(function (k) { chaves[k] = true; });
  Object.keys(chaves).sort().forEach(function (k) {
    var a = antes[k], d = depois[k];
    var codigo = k.split('|')[1];
    if (novas[codigo]) return; // disciplina nova: já listada
    var hab = nomeHabPorCodigo_(plano, k.split('|')[0]);
    var nome = (final.disciplinas[codigo] && final.disciplinas[codigo].nome) || '';
    if (a && !d) plano.mudancas.ofertas.push({ codigo: codigo, nome: nome, habilitacao: hab, tipo: 'Removida da habilitação', antes: descreverOferta_(a), depois: '—' });
    else if (!a && d) plano.mudancas.ofertas.push({ codigo: codigo, nome: nome, habilitacao: hab, tipo: 'Incluída na habilitação', antes: '—', depois: descreverOferta_(d) });
    else if (a.tipo !== d.tipo || a.periodoIdeal !== d.periodoIdeal) plano.mudancas.ofertas.push({ codigo: codigo, nome: nome, habilitacao: hab, tipo: 'Oferta alterada', antes: descreverOferta_(a), depois: descreverOferta_(d) });
  });

  // Requisitos das habilitações regravadas: "habilitação|código" → "A, B, C" (ordenados).
  function reqPorChave(lista) {
    var m = {};
    lista.forEach(function (r) {
      if (!habCompleta[habDe(r.curriculo)]) return;
      var k = habDe(r.curriculo) + '|' + r.codigo;
      (m[k] = m[k] || []).push(r.requisito);
    });
    Object.keys(m).forEach(function (k) { m[k] = m[k].sort().join(', '); });
    return m;
  }
  var ra = reqPorChave(base.requisitos), rd = reqPorChave(final.requisitos);
  var todas = {};
  Object.keys(ra).concat(Object.keys(rd)).forEach(function (k) { todas[k] = true; });
  Object.keys(todas).sort().forEach(function (k) {
    var codigo = k.split('|')[1];
    if (novas[codigo] || (ra[k] || '') === (rd[k] || '')) return;
    if (!depois[k] && !antes[k]) return;
    if (!depois[k]) return; // saiu da habilitação: já está em "ofertas"
    plano.mudancas.requisitos.push({ codigo: codigo, nome: (final.disciplinas[codigo] && final.disciplinas[codigo].nome) || '', habilitacao: nomeHabPorCodigo_(plano, k.split('|')[0]), antes: ra[k] || 'nenhum', depois: rd[k] || 'nenhum' });
  });
}

function completarDerivados_(plano, nomeCurso) {
  var final = plano.final;
  var habPorCurriculo = {}, ordemHab = {};
  Object.keys(final.curriculos).forEach(function (k) {
    var c = final.curriculos[k];
    habPorCurriculo[k] = c.habilitacao || nomeCurtoHabilitacao_(null, nomeCurso, String(parseInt(k.slice(5, 9), 10)));
    ordemHab[k] = parseInt(k.slice(5, 9), 10);
  });

  var ofertasPorCodigo = {};
  final.vinculos.forEach(function (v) { (ofertasPorCodigo[v.codigo] = ofertasPorCodigo[v.codigo] || []).push(v); });

  Object.keys(final.disciplinas).forEach(function (k) {
    var d = final.disciplinas[k];
    d.departamento = departamentoDe_(k);
    d.prefixo = k.slice(0, 3);
    d.creditosTotal = d.creditosAula != null && d.creditosTrabalho != null ? d.creditosAula + d.creditosTrabalho : null;
    var ofertas = (ofertasPorCodigo[k] || []).slice().sort(function (a, b) { return ordemHab[a.curriculo] - ordemHab[b.curriculo]; });
    if (!ofertas.length) return; // fora da estrutura: mantém o último resumo
    d.habilitacoes = ofertas.map(function (v) { return habPorCurriculo[v.curriculo]; }).join(' · ');
    d.oferta = ofertas.map(function (v) { return habPorCurriculo[v.curriculo] + ': ' + descreverOferta_(v); }).join(' · ');
    var paridades = {};
    ofertas.forEach(function (v) { if (v.periodoIdeal) paridades[v.periodoIdeal % 2] = true; });
    d.semestreIdeal = paridades[1] && paridades[0] ? '1º e 2º semestres' : paridades[1] ? '1º semestre' : paridades[0] ? '2º semestre' : '';
  });

  // Contagens dos currículos em uso.
  Object.keys(final.curriculos).forEach(function (k) {
    var c = final.curriculos[k];
    if (!/^sim/i.test(String(c.vigente || ''))) return;
    var vs = final.vinculos.filter(function (v) { return v.curriculo === k; });
    c.disciplinas = vs.length;
    c.obrigatorias = vs.filter(function (v) { return v.tipo === 'OBRIGATORIA'; }).length;
    c.eletivas = vs.filter(function (v) { return v.tipo === 'OPTATIVA_ELETIVA'; }).length;
    c.livres = vs.filter(function (v) { return v.tipo === 'OPTATIVA_LIVRE'; }).length;
    c.requisitos = final.requisitos.filter(function (r) { return r.curriculo === k; }).length;
  });
}

function conferirInfoCurriculo_(info, grade, aacAnterior) {
  var v = info;
  var rel = [
    { rotulo: 'Obrigatórias: aula + trabalho = subtotal', campos: ['chAulaObrigatoria', 'chTrabalhoObrigatoria', 'chObrigatoria'], ok: function () { return v.chAulaObrigatoria + v.chTrabalhoObrigatoria === v.chObrigatoria; }, conta: function () { return v.chAulaObrigatoria + ' + ' + v.chTrabalhoObrigatoria + ' = ' + v.chObrigatoria; } },
    { rotulo: 'Eletivas: aula + trabalho = subtotal', campos: ['chAulaEletiva', 'chTrabalhoEletiva', 'chEletiva'], ok: function () { return v.chAulaEletiva + v.chTrabalhoEletiva === v.chEletiva; }, conta: function () { return v.chAulaEletiva + ' + ' + v.chTrabalhoEletiva + ' = ' + v.chEletiva; } },
    { rotulo: 'Livres: aula + trabalho = subtotal', campos: ['chAulaLivre', 'chTrabalhoLivre', 'chLivre'], ok: function () { return v.chAulaLivre + v.chTrabalhoLivre === v.chLivre; }, conta: function () { return v.chAulaLivre + ' + ' + v.chTrabalhoLivre + ' = ' + v.chLivre; } },
    { rotulo: 'Subtotais = total em disciplinas', campos: ['chObrigatoria', 'chEletiva', 'chLivre', 'chDisciplinas'], ok: function () { return v.chObrigatoria + v.chEletiva + v.chLivre === v.chDisciplinas; }, conta: function () { return v.chObrigatoria + ' + ' + v.chEletiva + ' + ' + v.chLivre + ' = ' + v.chDisciplinas; } },
    { rotulo: 'Total em disciplinas + AAC = subtotal com AAC', campos: ['chDisciplinas', 'aac', 'chDisciplinasMaisAac'], ok: function () { return v.chDisciplinas + v.aac === v.chDisciplinasMaisAac; }, conta: function () { return v.chDisciplinas + ' + ' + v.aac + ' = ' + v.chDisciplinasMaisAac; } },
    { rotulo: 'Subtotal com AAC + AEX Apolo + extensão em optativas = total geral', campos: ['chDisciplinasMaisAac', 'aexApolo', 'extensaoOptativas', 'totalGeral'], ok: function () { return v.chDisciplinasMaisAac + v.aexApolo + v.extensaoOptativas === v.totalGeral; }, conta: function () { return v.chDisciplinasMaisAac + ' + ' + v.aexApolo + ' + ' + v.extensaoOptativas + ' = ' + v.totalGeral; } },
    { rotulo: 'Percentual de extensão = extensão exigida ÷ subtotal com AAC', campos: ['extensaoTotal', 'chDisciplinasMaisAac', 'extensaoPercentual'], ok: function () { return v.chDisciplinasMaisAac > 0 && Math.abs(Math.round(v.extensaoTotal / v.chDisciplinasMaisAac * 10000) / 100 - v.extensaoPercentual) <= 0.011; }, conta: function () { return v.extensaoTotal + ' ÷ ' + v.chDisciplinasMaisAac + ' = ' + (v.chDisciplinasMaisAac ? (Math.round(v.extensaoTotal / v.chDisciplinasMaisAac * 10000) / 100) : '—') + '% (lido ' + v.extensaoPercentual + '%)'; } },
    { rotulo: 'Duração mínima ≤ ideal ≤ máxima', campos: ['duracaoMinima', 'duracaoIdeal', 'duracaoMaxima'], ok: function () { return v.duracaoMinima <= v.duracaoIdeal && v.duracaoIdeal <= v.duracaoMaxima && v.duracaoMinima > 0; }, conta: function () { return v.duracaoMinima + ' ≤ ' + v.duracaoIdeal + ' ≤ ' + v.duracaoMaxima; } },
    { rotulo: 'Aula obrigatória = 15 h × créditos-aula das obrigatórias da grade', campos: ['chAulaObrigatoria'], externo: grade.aula, ok: function () { return v.chAulaObrigatoria === grade.aula; }, conta: function () { return v.chAulaObrigatoria + ' = ' + grade.aula + ' (grade)'; } },
    { rotulo: 'Trabalho obrigatório = 30 h × créditos-trabalho das obrigatórias da grade', campos: ['chTrabalhoObrigatoria'], externo: grade.trab, ok: function () { return v.chTrabalhoObrigatoria === grade.trab; }, conta: function () { return v.chTrabalhoObrigatoria + ' = ' + grade.trab + ' (grade)'; } },
    { rotulo: 'AAC igual à já gravada (CSV)', campos: ['aac'], externo: aacAnterior, ok: function () { return v.aac === aacAnterior; }, conta: function () { return v.aac + ' = ' + aacAnterior + ' (base)'; } }
  ];
  var campos = {};
  CAMPOS_INFO_NUMERICOS.concat(CAMPOS_INFO_TEXTO).forEach(function (k) {
    var valor = v[k] === undefined ? null : v[k];
    campos[k] = { valor: valor, situacao: valor === null || valor === '' ? 'ausente' : 'sem_conferencia', relacoes: [] };
  });
  var relacoes = rel.map(function (r) {
    var faltam = r.campos.some(function (k) { return v[k] === null || v[k] === undefined; }) || ('externo' in r && (r.externo === null || r.externo === undefined));
    if (faltam) return { rotulo: r.rotulo, situacao: 'nao_verificavel', conta: '' };
    var ok = r.ok();
    r.campos.forEach(function (k) {
      campos[k].relacoes.push(r.rotulo);
      if (!ok) campos[k].situacao = 'inconsistente';
      else if (campos[k].situacao !== 'inconsistente') campos[k].situacao = 'coerente';
    });
    return { rotulo: r.rotulo, situacao: ok ? 'ok' : 'falha', conta: r.conta() };
  });
  var aceitos = {};
  Object.keys(campos).forEach(function (k) {
    if (campos[k].situacao === 'coerente' || campos[k].situacao === 'sem_conferencia') aceitos[k] = campos[k].valor;
  });
  return { campos: campos, relacoes: relacoes, aceitos: aceitos };
}

function copiar_(obj) {
  var c = {};
  Object.keys(obj).forEach(function (k) { c[k] = obj[k]; });
  if (obj._extras) {
    c._extras = {};
    Object.keys(obj._extras).forEach(function (k) { c._extras[k] = obj._extras[k]; });
  }
  return c;
}

function departamentoDe_(codigo) {
  var c = String(codigo || '').toUpperCase();
  var p = c.slice(0, 3);
  if (p === 'PSA' || p === 'PSC' || p === 'PSE' || p === 'PST') return DEPARTAMENTOS[p];
  if (/^470\d{4}$/.test(c)) return DEPARTAMENTOS.INTER;
  return DEPARTAMENTOS.OUTRA;
}

function descreverOferta_(v) {
  return ROTULO_TIPO[v.tipo] + (v.periodoIdeal ? ', ' + v.periodoIdeal + 'º período' : '');
}

function ehExtZero_(i) {
  return i.tipo === 'EXT' && i.valor === 0 && (i.anterior == null || i.anterior === 0 || i.anterior === '');
}

function ehPrefixoDe_(curto, longo) {
  var a = chaveTitulo_(curto), b = chaveTitulo_(longo);
  return a === b || (a.length >= 8 && b.indexOf(a) === 0);
}

function erroAmigavel_(codigo, mensagem) {
  var e = new Error(mensagem);
  e.amigavel = true;
  e.codigo = codigo;
  return e;
}

function limparTextoLongo_(valor, maximo) {
  if (valor == null) return null;
  var t = String(valor).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  t = t.split('\n').map(function (l) { return l.replace(/[ \t ]+/g, ' ').trim(); }).filter(Boolean).join('\n');
  if (maximo && t.length > maximo) t = t.slice(0, maximo);
  return t;
}

function limparTexto_(valor, maximo) {
  if (valor == null) return null;
  var t = normalizarEspacos_(String(valor).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ''));
  if (maximo && t.length > maximo) t = t.slice(0, maximo);
  return t;
}

function montarPrevia_(plano, p) {
  var m = plano.mudancas;
  function corta(lista) { return lista.slice(0, MAX_ITENS_PREVIA); }
  return {
    assinatura: plano.assinatura,
    podeGravar: plano.bloqueios.length === 0,
    bloqueios: plano.bloqueios,
    avisos: plano.avisos,
    primeiraCarga: plano.primeiraCarga,
    arquivo: { nome: p.origem.arquivo, formato: p.origem.formato, leitura: p.origem.leitura, geradoEm: p.origem.geradoEm },
    curriculos: plano.curriculos.map(function (c) {
      var f = plano.final.curriculos[c.codigo] || {};
      return {
        codigo: c.codigo, habilitacao: c.nome, cadastradoEm: c.cadastradoEm, modo: c.modo, substitui: c.substitui,
        disciplinas: f.disciplinas || 0, obrigatorias: f.obrigatorias || 0, eletivas: f.eletivas || 0, livres: f.livres || 0, requisitos: f.requisitos || 0
      };
    }),
    totais: {
      disciplinasNoArquivo: p.disciplinas.length,
      novas: m.novas.length, alteradas: m.alteradas.length, sairam: m.sairam.length, voltaram: m.voltaram.length,
      ofertas: m.ofertas.length, requisitos: m.requisitos.length, divergencias: m.divergencias.length
    },
    mudancas: {
      novas: corta(m.novas), alteradas: corta(m.alteradas), sairam: corta(m.sairam), voltaram: corta(m.voltaram),
      ofertas: corta(m.ofertas), requisitos: corta(m.requisitos), divergencias: corta(m.divergencias)
    },
    complementos: plano.complementos,
    // Conferência do PDF, separada por tipo de evidência (ver REGRAS.md):
    // leitura, coerência aritmética, concordância com a base (CSV),
    // valores sem segunda fonte e o que exige conferência humana.
    conferenciaPdf: p.origem.formato !== 'pdf' ? null : {
      leitura: p.origem.leitura,
      contas: p.conferencia || null,
      naoConfirmados: p.disciplinas.filter(function (d) { return d.naoConfirmados.length; }).map(function (d) { return { codigo: d.codigo, campos: d.naoConfirmados, paginas: d.paginas }; }).slice(0, MAX_ITENS_PREVIA),
      concordancia: plano.concordancia
    },
    infoConferencia: plano.infoConferencia,
    // A lista COMPLETA de revisão não vai aqui: é paginada e servida por
    // obterPaginaRevisao, com vínculo à operação (ver prepararRevisaoPaginada_).
    revisao: { necessaria: plano.revisao.necessaria, total: plano.revisao.itens.length }
  };
}

function nomeCurtoHabilitacao_(nome, nomeCurso, codigo) {
  var n = normalizarEspacos_(nome);
  var c = normalizarEspacos_(nomeCurso);
  if (n && c && chaveTitulo_(n).indexOf(chaveTitulo_(c) + ' - ') === 0) n = n.slice(c.length + 3).trim();
  return n || ('Habilitação ' + codigo);
}

function nomeDe_(final, discPacote, codigo) {
  return (final.disciplinas[codigo] && final.disciplinas[codigo].nome) || (discPacote[codigo] && discPacote[codigo].nome) || '';
}

function nomeHabPorCodigo_(plano, hab) {
  var c = plano.curriculos.filter(function (x) { return x.habilitacao === hab; })[0];
  return c ? c.nome : 'Habilitação ' + hab;
}

function nomeHab_(plano, curriculo) {
  var c = plano.curriculos.filter(function (x) { return x.codigo === curriculo; })[0];
  return c ? c.nome : curriculo;
}

function normalizarEspacos_(texto) {
  return String(texto == null ? '' : texto).replace(/[\s ]+/g, ' ').trim();
}

function ordenarRevisao_(itens) {
  return itens.filter(function (i) { return !ehExtZero_(i); }).concat(itens.filter(ehExtZero_));
}

function planejarImportacao_(p, base, agora) {
  var plano = {
    agora: agora,
    bloqueios: p.errosDoArquivo.slice(),
    avisos: [],
    curriculos: [],
    primeiraCarga: Object.keys(base.disciplinas).length === 0,
    mudancas: { novas: [], alteradas: [], sairam: [], voltaram: [], ofertas: [], requisitos: [], divergencias: [] },
    complementos: { versoes: 0, ext: 0, gruposOu: 0, infoCurriculos: 0 },
    // Informações Básicas do PDF conferidas no servidor (uma por currículo).
    infoConferencia: [],
    // Valores exclusivos do PDF que serão gravados (revisão humana).
    revisao: { necessaria: false, itens: [] },
    // Concordância do PDF com a base (CSV) nos campos que os dois têm.
    concordancia: { campos: 0, camposIguais: 0, ofertas: 0, ofertasIguais: 0 },
    final: { disciplinas: {}, vinculos: [], requisitos: [], curriculos: {} }
  };
  var final = plano.final;
  var nomeCurso = p.curso.nome;

  // 3.1 Um curso por base.
  var cursosBase = {};
  Object.keys(base.curriculos).forEach(function (k) { cursosBase[k.slice(0, 5)] = true; });
  var outros = Object.keys(cursosBase).filter(function (k) { return k !== p.curso.codigo; });
  if (outros.length) plano.bloqueios.push('A base guarda o curso ' + outros.join(', ') + ' e o arquivo é do curso ' + p.curso.codigo + '. Use uma planilha por curso.');

  // 3.2 Currículo atual de cada habilitação na base.
  var atualPorHab = {};
  Object.keys(base.curriculos).forEach(function (k) {
    var c = base.curriculos[k];
    if (/^sim/i.test(String(c.vigente || ''))) atualPorHab[String(parseInt(k.slice(5, 9), 10))] = k;
  });
  var curriculosComOferta = {};
  base.vinculos.forEach(function (v) { curriculosComOferta[v.curriculo] = true; });

  // 3.3 Modo de gravação de cada currículo do arquivo.
  var modo = {};
  p.curriculos.forEach(function (c) {
    var atual = atualPorHab[c.habilitacao] || null;
    var info = {
      codigo: c.codigo, habilitacao: c.habilitacao,
      nome: nomeCurtoHabilitacao_(c.habilitacaoNome || (base.curriculos[c.codigo] && base.curriculos[c.codigo].habilitacao) || (atual && base.curriculos[atual].habilitacao), nomeCurso, c.habilitacao),
      cadastradoEm: c.ano + '/' + c.semestre,
      modo: 'completo', substitui: null
    };
    if (atual && atual !== c.codigo) {
      if (parseInt(c.codigo.slice(9), 10) < parseInt(atual.slice(9), 10)) {
        plano.bloqueios.push('O arquivo traz a estrutura de ' + info.cadastradoEm + ' da habilitação ' + info.nome + ', mais antiga que a da base (' + (2000 + parseInt(atual.slice(9, 11), 10)) + '/' + atual.slice(11) + '). Importar uma estrutura mais antiga não é permitido.');
      } else {
        info.substitui = atual;
      }
    }
    if (p.origem.formato === 'pdf' && atual === c.codigo && curriculosComOferta[c.codigo]) info.modo = 'complemento';
    modo[c.codigo] = info.modo;
    plano.curriculos.push(info);
  });
  var habCompleta = {};
  plano.curriculos.forEach(function (c) { if (c.modo === 'completo') habCompleta[c.habilitacao] = c.codigo; });
  // Código da habilitação contido no currículo: dígitos 6–9 sem zeros à esquerda ("0100" → "100").
  function habDe(curriculo) { return String(parseInt(String(curriculo).slice(5, 9), 10)); }

  // 3.4 OCR em gravação completa: exige números confirmados.
  var discPacote = {};
  p.disciplinas.forEach(function (d) { discPacote[d.codigo] = d; });
  if (p.origem.leitura === 'ocr') {
    var faltas = {};
    p.vinculos.forEach(function (v) {
      if (modo[v.curriculo] !== 'completo') return;
      var d = discPacote[v.disciplina];
      var campos = d.naoConfirmados.filter(function (k) { return CAMPOS_NUMERICOS_COMPARTILHADOS.indexOf(k) >= 0; });
      if (!v.periodoConfirmado) campos.push('período ideal');
      if (campos.length) faltas[v.disciplina] = true;
    });
    var lista = Object.keys(faltas);
    if (lista.length) {
      plano.bloqueios.push('A leitura por OCR não confirmou todos os números de ' + lista.length + ' disciplina(s) que ainda não estão na base (' + lista.slice(0, 8).join(', ') + (lista.length > 8 ? '…' : '') + '). Importe primeiro o CSV da estrutura; depois o PDF completa a base.');
    }
  }

  // 3.5 Ponto de partida: cópia da base.
  Object.keys(base.disciplinas).forEach(function (k) { final.disciplinas[k] = copiar_(base.disciplinas[k]); });
  Object.keys(base.curriculos).forEach(function (k) { final.curriculos[k] = copiar_(base.curriculos[k]); });

  // 3.6 Oferta e requisitos: troca as habilitações gravadas por completo.
  // Colunas extras (criadas por alguém) acompanham a linha pela chave.
  var extrasOferta = {}, extrasReq = {};
  base.vinculos.forEach(function (v) { if (v._extras) extrasOferta[v.curriculo + '|' + v.codigo] = v._extras; });
  base.requisitos.forEach(function (r) { if (r._extras) extrasReq[r.curriculo + '|' + r.codigo + '|' + r.requisito] = r._extras; });
  final.vinculos = base.vinculos.filter(function (v) { return !habCompleta[habDe(v.curriculo)]; }).map(copiar_);
  p.vinculos.forEach(function (v) {
    if (modo[v.curriculo] === 'completo') final.vinculos.push({ curriculo: v.curriculo, codigo: v.disciplina, tipo: v.tipo, periodoIdeal: v.periodoIdeal, _extras: extrasOferta[v.curriculo + '|' + v.disciplina] || {} });
  });

  var grupoAnterior = {};
  base.requisitos.forEach(function (r) { if (r.grupo != null) grupoAnterior[r.curriculo + '|' + r.codigo + '|' + r.requisito] = r.grupo; });
  final.requisitos = base.requisitos.filter(function (r) { return !habCompleta[habDe(r.curriculo)]; }).map(copiar_);
  p.requisitos.forEach(function (r) {
    if (modo[r.curriculo] !== 'completo') return;
    var chave = r.curriculo + '|' + r.disciplina + '|' + r.requisito;
    // CSV depois do PDF: mantém o grupo ("ou") que o PDF informou.
    var grupo = r.grupo != null ? r.grupo : (grupoAnterior[chave] != null ? grupoAnterior[chave] : null);
    final.requisitos.push({
      curriculo: r.curriculo, codigo: r.disciplina, requisito: r.requisito, versaoRequisito: r.versaoRequisito,
      nomeRequisito: r.nomeRequisito, tipoRequisito: r.tipoRequisito, grupo: grupo, _extras: extrasReq[chave] || {}
    });
  });

  // Complemento: grupos "ou" e tipo do requisito nos requisitos já gravados.
  var reqFinalPorChave = {};
  final.requisitos.forEach(function (r) { reqFinalPorChave[r.curriculo + '|' + r.codigo + '|' + r.requisito] = r; });
  var gruposMarcados = {};
  p.requisitos.forEach(function (r) {
    if (modo[r.curriculo] !== 'complemento') return;
    var alvo = reqFinalPorChave[r.curriculo + '|' + r.disciplina + '|' + r.requisito];
    if (!alvo) {
      plano.mudancas.divergencias.push({ codigo: r.disciplina, nome: nomeDe_(final, discPacote, r.disciplina), campo: 'Requisito ' + r.requisito, base: 'não consta', arquivo: 'consta no PDF', habilitacao: nomeHab_(plano, r.curriculo) });
      return;
    }
    if (r.grupo != null && alvo.grupo !== r.grupo) { alvo.grupo = r.grupo; gruposMarcados[r.curriculo + '|' + r.disciplina] = true; }
    if (/fraco/i.test(r.tipoRequisito) && !/fraco/i.test(alvo.tipoRequisito || '')) alvo.tipoRequisito = r.tipoRequisito;
  });
  // requisitos da base que o PDF não mostra (complemento)
  var reqPacote = {};
  p.requisitos.forEach(function (r) { reqPacote[r.curriculo + '|' + r.disciplina + '|' + r.requisito] = true; });
  final.requisitos.forEach(function (r) {
    if (modo[r.curriculo] === 'complemento' && !reqPacote[r.curriculo + '|' + r.codigo + '|' + r.requisito]) {
      plano.mudancas.divergencias.push({ codigo: r.codigo, nome: nomeDe_(final, discPacote, r.codigo), campo: 'Requisito ' + r.requisito, base: 'consta', arquivo: 'não consta no PDF', habilitacao: nomeHab_(plano, r.curriculo) });
    }
  });
  plano.complementos.gruposOu = Object.keys(gruposMarcados).length;

  // Complemento: oferta (tipo/período) só é conferida.
  var ofertaFinal = {};
  final.vinculos.forEach(function (v) { ofertaFinal[v.curriculo + '|' + v.codigo] = v; });
  p.vinculos.forEach(function (v) {
    if (modo[v.curriculo] !== 'complemento') return;
    var b = ofertaFinal[v.curriculo + '|' + v.disciplina];
    if (!b) {
      plano.mudancas.divergencias.push({ codigo: v.disciplina, nome: nomeDe_(final, discPacote, v.disciplina), campo: 'Oferta', base: 'não consta', arquivo: ROTULO_TIPO[v.tipo] + (v.periodoIdeal ? ', ' + v.periodoIdeal + 'º período' : ''), habilitacao: nomeHab_(plano, v.curriculo) });
      return;
    }
    plano.concordancia.ofertas++;
    if (b.tipo === v.tipo && (!v.periodoConfirmado || b.periodoIdeal === v.periodoIdeal)) plano.concordancia.ofertasIguais++;
    if (b.tipo !== v.tipo || (v.periodoConfirmado && b.periodoIdeal !== v.periodoIdeal)) {
      plano.mudancas.divergencias.push({ codigo: v.disciplina, nome: nomeDe_(final, discPacote, v.disciplina), campo: 'Tipo e período', base: descreverOferta_(b), arquivo: descreverOferta_({ tipo: v.tipo, periodoIdeal: v.periodoIdeal }), habilitacao: nomeHab_(plano, v.curriculo) });
    }
  });

  // 3.7 Disciplinas.
  var emCompleto = {}, emComplemento = {};
  p.vinculos.forEach(function (v) { (modo[v.curriculo] === 'completo' ? emCompleto : emComplemento)[v.disciplina] = true; });
  var alteradasPorCodigo = {};

  p.disciplinas.forEach(function (d) {
    var atual = final.disciplinas[d.codigo];
    var nova = !atual;
    if (nova && !emCompleto[d.codigo]) {
      if (emComplemento[d.codigo]) plano.mudancas.divergencias.push({ codigo: d.codigo, nome: d.nome || '', campo: 'Disciplina', base: 'não consta', arquivo: 'consta no PDF' });
      return;
    }
    if (nova) {
      atual = final.disciplinas[d.codigo] = { codigo: d.codigo, _extras: {}, incluidaEm: agora, alteradaEm: agora };
      plano.mudancas.novas.push({ codigo: d.codigo, nome: d.nome || '' });
    }
    var mudou = [];
    CAMPOS_COMPARTILHADOS.forEach(function (campo) {
      var v = d[campo];
      if (v === null || v === undefined || d.naoConfirmados.indexOf(campo) >= 0) return;
      var antes = atual[campo] === undefined ? null : atual[campo];
      if (campo === 'nome' && p.origem.formato === 'pdf' && antes) {
        // Nome do PDF por OCR não é comparado: pequenos erros de leitura
        // (I/l, acentos) virariam "divergências" sem significado.
        if (p.origem.leitura !== 'ocr' && !ehPrefixoDe_(v, antes)) plano.mudancas.divergencias.push({ codigo: d.codigo, nome: antes, campo: 'Nome', base: antes, arquivo: v });
        return;
      }
      if (emCompleto[d.codigo] || nova) {
        if (!nova && antes !== null && antes !== v) mudou.push({ campo: campo, antes: antes, depois: v });
        atual[campo] = v;
      } else if (antes !== null && antes !== v) {
        plano.concordancia.campos++;
        plano.mudancas.divergencias.push({ codigo: d.codigo, nome: atual.nome || d.nome || '', campo: ROTULO_CAMPO[campo], base: antes, arquivo: v });
      } else if (antes === null) {
        atual[campo] = v;
      } else {
        // PDF (complemento) igual ao que o CSV gravou: concordância com a 2ª fonte.
        plano.concordancia.campos++;
        plano.concordancia.camposIguais++;
      }
    });
    // Versão e extensão (EXT): o que o PDF confirma conta como
    // "complemento", mesmo quando o valor já era o mesmo.
    CAMPOS_SO_PDF.forEach(function (campo) {
      var v = d[campo];
      if (v === null || v === undefined || d.naoConfirmados.indexOf(campo) >= 0) return;
      var antes = atual[campo] === undefined ? null : atual[campo];
      if (p.origem.formato === 'pdf') plano.complementos[campo === 'versao' ? 'versoes' : 'ext']++;
      if (campo === 'versao' && (d.versaoOrigem === 'pdf' || antes !== v)) {
        atual.versaoOrigem = d.versaoOrigem === 'pdf' ? 'PDF' : 'CSV (requisito)';
      }
      if (antes === v) return;
      if (!nova && antes !== null) mudou.push({ campo: campo, antes: antes, depois: v });
      atual[campo] = v;
      // Valor que só o PDF traz e vai ser gravado: entra na revisão humana.
      if (p.origem.formato === 'pdf') {
        plano.revisao.itens.push({ tipo: campo === 'ext' ? 'EXT' : 'Versão', codigo: d.codigo, nome: atual.nome || d.nome || '', campo: ROTULO_CAMPO[campo], valor: v, anterior: antes, paginas: d.paginas || [] });
      }
    });
    if (p.origem.formato === 'pdf' && (d.ext != null || d.versao != null)) atual.complementoPdfEm = agora;
    if (mudou.length) {
      atual.alteradaEm = agora;
      alteradasPorCodigo[d.codigo] = true;
      plano.mudancas.alteradas.push({ codigo: d.codigo, nome: atual.nome || '', campos: mudou.map(function (m) { return { campo: ROTULO_CAMPO[m.campo], antes: m.antes, depois: m.depois }; }) });
    }
  });

  // 3.8 Currículos.
  p.curriculos.forEach(function (c) {
    var info = plano.curriculos.filter(function (x) { return x.codigo === c.codigo; })[0];
    var linha = final.curriculos[c.codigo] || { curriculo: c.codigo, _extras: {} };
    final.curriculos[c.codigo] = linha;
    linha.curso = p.curso.codigo + ' - ' + nomeCurso;
    linha.habilitacaoCodigo = c.habilitacao;
    linha.habilitacao = info.nome;
    linha.cadastradoEm = info.cadastradoEm;
    if (c.situacao) linha.situacaoJupiter = c.situacao;
    linha.vigente = 'Sim';
    // AAC: o CSV traz a AAC na coluna H; o PDF só no quadro de
    // informações (validado abaixo, junto com o resto do quadro).
    if (p.origem.formato === 'csv') {
      if (c.aacHoras != null) linha.aacHoras = c.aacHoras;
      if (c.aacPercentual != null) linha.aacPercentual = c.aacPercentual;
    }
    if (c.info) aplicarInfoCurriculo_(plano, final, c, info, linha, agora, p);
    linha.atualizadoEm = agora;
    if (info.substitui && final.curriculos[info.substitui]) {
      final.curriculos[info.substitui].vigente = 'Não — substituído por ' + c.codigo + ' em ' + formatarData_(agora);
    }
  });

  // 3.9 Situação de cada disciplina (tem oferta em alguma habilitação?).
  var comOferta = {};
  final.vinculos.forEach(function (v) { comOferta[v.codigo] = true; });
  Object.keys(final.disciplinas).forEach(function (k) {
    var d = final.disciplinas[k];
    var nova = !base.disciplinas[k];
    var agoraSit = comOferta[k] ? SITUACAO.NA : SITUACAO.FORA;
    if (!nova && d.situacao && d.situacao !== agoraSit) {
      (agoraSit === SITUACAO.FORA ? plano.mudancas.sairam : plano.mudancas.voltaram).push({ codigo: k, nome: d.nome || '' });
      d.alteradaEm = agora;
    }
    d.situacao = agoraSit;
  });

  // 3.10 Mudanças de oferta e de requisitos nas habilitações regravadas.
  if (!plano.primeiraCarga) compararOfertaERequisitos_(plano, base, habCompleta, habDe);

  // 3.11 Campos derivados (departamento, resumo por habilitação...).
  completarDerivados_(plano, nomeCurso);

  // 3.12 Avisos do arquivo + assinatura da prévia.
  plano.avisos = p.avisosDoArquivo.slice();
  // Revisão humana obrigatória quando o PDF foi lido por OCR e há valores
  // sem segunda fonte a gravar (EXT, versão, informações dos currículos).
  plano.revisao.necessaria = p.origem.leitura === 'ocr' && plano.revisao.itens.length > 0;
  // Ordem fixa da lista (define as páginas): primeiro os valores que
  // pedem atenção, no fim os EXT = 0 que não mudam nada.
  plano.revisao.itens = ordenarRevisao_(plano.revisao.itens);
  if (plano.revisao.itens.length > MAX_ITENS_REVISAO) {
    plano.bloqueios.push('A lista de valores só do PDF a revisar tem ' + plano.revisao.itens.length + ' itens, acima da capacidade da revisão (' + MAX_ITENS_REVISAO + '). Nada foi gravado. Divida o relatório por habilitação no Júpiter e importe um PDF de cada vez.');
  }
  // A assinatura amarra a prévia ao pacote, à versão da base, às
  // células mantidas pelo sistema (edição manual invalida) e ao
  // resultado calculado (mudanças e decisões sobre o PDF).
  plano.assinatura = hashTexto_(JSON.stringify({
    p: p, versaoBase: base.versao, sistema: base.impressao ? base.impressao.sistema : null,
    mudancas: plano.mudancas, info: plano.infoConferencia, revisao: plano.revisao
  }));
  return plano;
}

function semAcento_(texto) {
  return String(texto == null ? '' : texto).normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function validarInfoCurriculo_(info, codigo, erro) {
  var numeros = ['duracaoIdeal', 'duracaoMinima', 'duracaoMaxima', 'chAulaObrigatoria', 'chTrabalhoObrigatoria', 'chObrigatoria',
    'chAulaEletiva', 'chTrabalhoEletiva', 'chEletiva', 'chAulaLivre', 'chTrabalhoLivre', 'chLivre', 'chDisciplinas',
    'estagio', 'aac', 'aexApolo', 'extensaoOptativas', 'chDisciplinasMaisAac', 'extensaoTotal', 'totalGeral'];
  var limpo = {};
  numeros.forEach(function (k) {
    var v = info[k];
    if (v === null || v === undefined) { limpo[k] = null; return; }
    if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100000 || Math.floor(v) !== v) { erro('Informações do currículo ' + codigo + ': "' + k + '" inválido.'); limpo[k] = null; return; }
    limpo[k] = v;
  });
  var pct = info.extensaoPercentual;
  limpo.extensaoPercentual = typeof pct === 'number' && isFinite(pct) && pct >= 0 && pct <= 100 ? Math.round(pct * 100) / 100 : null;
  ['dataAtivacao', 'dataDesativacao'].forEach(function (k) {
    var v = info[k];
    limpo[k] = typeof v === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(v) ? v : null;
  });
  limpo.informacoesEspecificas = limparTextoLongo_(info.informacoesEspecificas, 30000) || null;
  limpo.pagina = typeof info.pagina === 'number' && info.pagina >= 1 && info.pagina <= 5000 && Math.floor(info.pagina) === info.pagina ? info.pagina : null;
  // "conferido"/"avisosConferencia" do navegador são descartados: o
  // servidor refaz as contas (conferirInfoCurriculo_).
  return limpo;
}

function validarPacote_(bruto) {
  if (!bruto || typeof bruto !== 'object') {
    throw erroAmigavel_('PACOTE_INVALIDO', 'Os dados do arquivo não chegaram ao servidor. Tente importar de novo.');
  }
  if (bruto.versaoPacote !== 1) {
    throw erroAmigavel_('PACOTE_VERSAO', 'O painel aberto está desatualizado. Recarregue a página e importe o arquivo de novo.');
  }
  // Auxiliares locais: acumulam até 12 erros (as 5 primeiras mensagens
  // vão para a tela) em vez de parar no primeiro problema.
  var erros = [];
  function erro(msg) { if (erros.length < 12) erros.push(msg); }
  // Lista obrigatória e com tamanho máximo; inválida → [] (e erro).
  function lista(v, nome, limite) {
    if (!Array.isArray(v)) { erro('Lista "' + nome + '" ausente.'); return []; }
    if (v.length > limite) { erro('Lista "' + nome + '" grande demais.'); return []; }
    return v;
  }
  // Inteiro entre min e max; null/undefined só se aceitaNulo. Inválido → null (e erro).
  function inteiro(v, min, max, rotulo, aceitaNulo) {
    if (v === null || v === undefined) { if (!aceitaNulo) erro(rotulo + ': valor ausente.'); return null; }
    if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || v < min || v > max) { erro(rotulo + ': valor inválido.'); return null; }
    return v;
  }
  // Decimal ≥ 0 (percentuais), arredondado a 2 casas; ausente → null.
  function decimal(v, rotulo) {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100000) { erro(rotulo + ': valor inválido.'); return null; }
    return Math.round(v * 100) / 100;
  }
  // Código de disciplina do Júpiter: 3 letras + 4 dígitos (PSA1302) ou 7 dígitos (4702893).
  var RE_CODIGO = /^(?:[A-Z]{3}\d{4}|\d{7})$/;

  var o = bruto.origem || {};
  var formato = o.formato === 'csv' || o.formato === 'pdf' ? o.formato : null;
  if (!formato) throw erroAmigavel_('PACOTE_INVALIDO', 'Formato de arquivo não reconhecido.');
  var p = {
    origem: {
      formato: formato,
      leitura: formato === 'csv' ? 'csv' : (o.leitura === 'ocr' ? 'ocr' : 'texto'),
      arquivo: limparTexto_(o.arquivo, 200) || '(sem nome)',
      tamanhoBytes: typeof o.tamanhoBytes === 'number' ? o.tamanhoBytes : null,
      geradoEm: typeof o.geradoEm === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(o.geradoEm) ? o.geradoEm : null
    },
    curso: null,
    curriculos: [],
    disciplinas: [],
    vinculos: [],
    requisitos: [],
    errosDoArquivo: [],
    avisosDoArquivo: [],
    resumoLeitura: null,
    conferencia: null
  };

  // Curso
  var cu = bruto.curso || {};
  var codCurso = String(cu.codigo || '');
  if (!/^\d{5}$/.test(codCurso)) erro('Código do curso inválido.');
  p.curso = { codigo: codCurso, nome: limparTexto_(cu.nome, 120) || '' };

  // Currículos
  var curriculos = {};
  lista(bruto.curriculos, 'curriculos', LIMITES_PACOTE.curriculos).forEach(function (c, i) {
    c = c || {};
    var codigo = String(c.codigo || '');
    if (!/^\d{12}$/.test(codigo)) { erro('Currículo ' + (i + 1) + ': número inválido.'); return; }
    if (codigo.slice(0, 5) !== codCurso) erro('Currículo ' + codigo + ' não pertence ao curso ' + codCurso + '.');
    if (curriculos[codigo]) { erro('Currículo ' + codigo + ' repetido.'); return; }
    var hab = String(parseInt(codigo.slice(5, 9), 10));
    var limpo = {
      codigo: codigo,
      habilitacao: hab,
      habilitacaoNome: limparTexto_(c.habilitacaoNome, 120) || null,
      ano: 2000 + parseInt(codigo.slice(9, 11), 10),
      semestre: parseInt(codigo.slice(11, 12), 10),
      situacao: limparTexto_(c.situacao, 40) || null,
      aacHoras: c.aacHoras == null ? null : inteiro(c.aacHoras, 0, 100000, 'AAC do currículo ' + codigo, true),
      aacPercentual: decimal(c.aacPercentual, 'AAC (%) do currículo ' + codigo),
      info: null
    };
    if (c.info && typeof c.info === 'object') limpo.info = validarInfoCurriculo_(c.info, codigo, erro);
    curriculos[codigo] = limpo;
    p.curriculos.push(limpo);
  });
  if (!p.curriculos.length) erro('O arquivo não tem nenhum currículo.');

  // Disciplinas
  var disciplinas = {};
  var CHAVES_NAO_CONFIRMADAS = ['creditosAula', 'creditosTrabalho', 'ch', 'ce', 'cp', 'ext', 'atpa', 'versao', 'codigo'];
  lista(bruto.disciplinas, 'disciplinas', LIMITES_PACOTE.disciplinas).forEach(function (d, i) {
    d = d || {};
    var codigo = String(d.codigo || '').toUpperCase();
    if (!RE_CODIGO.test(codigo)) { erro('Disciplina ' + (i + 1) + ': código inválido.'); return; }
    if (disciplinas[codigo]) { erro('Disciplina ' + codigo + ' repetida.'); return; }
    var naoConf = Array.isArray(d.naoConfirmados) ? d.naoConfirmados.filter(function (k) { return CHAVES_NAO_CONFIRMADAS.indexOf(k) >= 0; }) : [];
    var nome = limparTexto_(d.nome, 300);
    var limpo = {
      codigo: codigo,
      nome: nome || null,
      nomePodeEstarCortado: d.nomePodeEstarCortado === true,
      versao: inteiro(d.versao, 1, 999, codigo + ' (versão)', true),
      versaoOrigem: d.versaoOrigem === 'pdf' || d.versaoOrigem === 'csv-requisito' ? d.versaoOrigem : null,
      creditosAula: inteiro(d.creditosAula, 0, 99, codigo + ' (créditos-aula)', true),
      creditosTrabalho: inteiro(d.creditosTrabalho, 0, 99, codigo + ' (créditos-trabalho)', true),
      ch: inteiro(d.ch, 0, 9999, codigo + ' (CH)', true),
      ce: inteiro(d.ce, 0, 9999, codigo + ' (CE)', true),
      cp: inteiro(d.cp, 0, 9999, codigo + ' (CP)', true),
      ext: inteiro(d.ext, 0, 9999, codigo + ' (EXT)', true),
      atpa: inteiro(d.atpa, 0, 9999, codigo + ' (ATPA)', true),
      naoConfirmados: naoConf,
      // Páginas do PDF em que a disciplina foi lida (referência para a revisão humana).
      paginas: Array.isArray(d.paginas) ? d.paginas.filter(function (n) { return typeof n === 'number' && n >= 1 && n <= 5000 && Math.floor(n) === n; }).slice(0, 20) : []
    };
    if (limpo.versao == null) limpo.versaoOrigem = null;
    disciplinas[codigo] = limpo;
    p.disciplinas.push(limpo);
  });

  // Vínculos (disciplina × currículo)
  var vinculos = {};
  lista(bruto.vinculos, 'vinculos', LIMITES_PACOTE.vinculos).forEach(function (v) {
    v = v || {};
    var cur = String(v.curriculo || ''), cod = String(v.disciplina || '').toUpperCase();
    if (!curriculos[cur]) { erro('Oferta com currículo desconhecido (' + cur + ').'); return; }
    if (!disciplinas[cod]) { erro('Oferta com disciplina desconhecida (' + cod + ').'); return; }
    if (!ROTULO_TIPO[v.tipo]) { erro(cod + ': tipo inválido.'); return; }
    var chave = cur + '|' + cod;
    if (vinculos[chave]) { erro(cod + ' repetida no currículo ' + cur + '.'); return; }
    var periodo = v.periodoIdeal == null ? null : inteiro(v.periodoIdeal, 1, 20, cod + ' (período ideal)', true);
    vinculos[chave] = true;
    p.vinculos.push({ curriculo: cur, disciplina: cod, tipo: v.tipo, periodoIdeal: periodo, periodoConfirmado: v.periodoConfirmado !== false && periodo != null });
  });

  // Requisitos
  var requisitos = {};
  lista(bruto.requisitos, 'requisitos', LIMITES_PACOTE.requisitos).forEach(function (r) {
    r = r || {};
    var cur = String(r.curriculo || ''), cod = String(r.disciplina || '').toUpperCase(), req = String(r.requisito || '').toUpperCase();
    if (!vinculos[cur + '|' + cod]) { erro('Requisito de uma disciplina que não está no currículo (' + cod + ').'); return; }
    if (!RE_CODIGO.test(req)) { erro(cod + ': código de requisito inválido.'); return; }
    var chave = cur + '|' + cod + '|' + req;
    if (requisitos[chave]) return; // repetido: ignora
    requisitos[chave] = true;
    p.requisitos.push({
      curriculo: cur, disciplina: cod, requisito: req,
      versaoRequisito: inteiro(r.versaoRequisito, 1, 999, cod + ' → ' + req + ' (versão)', true),
      nomeRequisito: limparTexto_(r.nomeRequisito, 300) || null,
      tipoRequisito: limparTexto_(r.tipoRequisito, 60) || 'Requisito',
      grupo: r.grupo == null ? null : inteiro(r.grupo, 1, 99, cod + ' (grupo de requisito)', true)
    });
  });

  // Avisos produzidos pelo leitor do arquivo (erros bloqueiam).
  (Array.isArray(bruto.avisos) ? bruto.avisos : []).slice(0, 100).forEach(function (a) {
    if (!a) return;
    var msg = limparTexto_(a.mensagem, 500);
    if (!msg) return;
    if (a.nivel === 'erro') p.errosDoArquivo.push(msg);
    else p.avisosDoArquivo.push({ nivel: a.nivel === 'info' ? 'info' : 'aviso', mensagem: msg, detalhe: limparTexto_(a.detalhe, 1500) || '' });
  });

  // Contagens da leitura (só números) — vão para o registro.
  var c = bruto.conferencia;
  if (c && typeof c === 'object') {
    p.conferencia = {};
    ['paginas', 'linhasDisciplina', 'numerosLidos', 'numerosCorrigidos', 'numerosAConferir', 'subtotais', 'subtotaisConferem', 'totaisSecao', 'totaisSecaoConferem'].forEach(function (k) {
      if (typeof c[k] === 'number' && isFinite(c[k])) p.conferencia[k] = c[k];
    });
  }

  if (erros.length) {
    throw erroAmigavel_('PACOTE_INVALIDO', 'O conteúdo lido do arquivo tem problemas e não pode ser importado: ' + erros.slice(0, 5).join(' '));
  }
  return p;
}
export {normalizarEspacos_,limparTexto_,erroAmigavel_,departamentoDe_,chaveTitulo_,validarPacote_,planejarImportacao_,montarPrevia_,conferirInfoCurriculo_};
