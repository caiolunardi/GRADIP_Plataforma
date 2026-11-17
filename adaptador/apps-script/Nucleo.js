// Núcleo do adaptador Apps Script da GRADIP Plataforma (pacote P3, mandato 09;
// INTEGRACOES_GOOGLE.md, seções 2 a 8). Sem regra de negócio e sem acesso
// direto ao Google: cada função recebe uma "fachada" (g) com o Drive, o
// Gmail, a planilha das âncoras, as propriedades do script e o resumo
// SHA-256. Codigo.js liga a fachada aos serviços reais; o teste local
// (tests/banco/p3_adaptador.test.mjs) liga a fachadas fictícias.
// A chave de idempotência é sempre o id da tarefa (ou da mensagem, ou do
// documento), gravada no próprio objeto do Google quando ele permite.
// Nenhum token, e-mail ou conteúdo de arquivo vai para o log.
var Nucleo = (function () {
  var TIPOS = ['DRIVE.PASTA.CRIAR', 'DRIVE.ARQUIVO.ENVIAR', 'DRIVE.ARQUIVO.MOVER', 'GMAIL.MENSAGEM.ENVIAR', 'DOCS.DOCUMENTO.GERAR', 'AUD.ANCORA.EXPORTAR', 'DRIVE.CONFERENCIA.EXECUTAR'];
  var LIMITE_BYTES = 10 * 1024 * 1024;

  function sucesso(retorno) { return { resultado: 'SUCESSO', retorno: retorno, erro: null }; }
  function falha(resultado, codigo, mensagem) { return { resultado: resultado, retorno: null, erro: { codigo: codigo, mensagem: mensagem || codigo } }; }
  function lista(texto) { return String(texto || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return s; }); }

  // Erro do Google: cota e indisponibilidade voltam à fila; o resto também,
  // até o limite de tentativas do tipo (o Worker decide a falha definitiva).
  function deErro(e) {
    var m = String((e && e.message) || e || '');
    if (/limit|quota|cota|rate/i.test(m)) return falha('FALHA_REPROCESSAVEL', 'COTA_EXCEDIDA', 'Cota do Google excedida.');
    if (/not found|não encontrado|no item/i.test(m)) return falha('FALHA_DEFINITIVA', 'OBJETO_INEXISTENTE', 'Objeto do Google não encontrado.');
    return falha('FALHA_REPROCESSAVEL', 'ERRO_GOOGLE', 'Erro do serviço do Google.');
  }

  var executores = {
    'DRIVE.PASTA.CRIAR': function (g, t) {
      var p = t.payload || {};
      var existente = g.drive.acharPorPropriedade(p.pasta_superior_drive_id, 'gradipTarefa', t.id, 'PASTA');
      var id = existente || g.drive.criarPasta(p.pasta_superior_drive_id, p.nome, { gradipTarefa: t.id });
      return sucesso({ drive_pasta_id: id, reaproveitada: !!existente });
    },
    'DRIVE.ARQUIVO.ENVIAR': function (g, t) {
      var p = t.payload || {};
      var destino = p.pasta_drive_id || p.pasta_superior_drive_id;
      var existente = g.drive.acharPorPropriedade(destino, 'gradipTarefa', t.id, 'ARQUIVO');
      if (existente) return sucesso({ drive_arquivo_id: existente, sha256: g.sha256(g.drive.bytes(existente)), reaproveitado: true });
      var bytes = g.temporario.ler(p.temporario);
      if (!bytes) return falha('FALHA_DEFINITIVA', 'TEMPORARIO_AUSENTE', 'Arquivo temporário não encontrado.');
      var id = g.drive.criarArquivo(destino, p.nome_arquivo || 'arquivo', bytes, { gradipTarefa: t.id });
      // SHA-256 conferido depois de gravar: o do que o Drive guardou.
      return sucesso({ drive_arquivo_id: id, sha256: g.sha256(g.drive.bytes(id)) });
    },
    'DRIVE.ARQUIVO.MOVER': function (g, t) {
      var p = t.payload || {};
      var estado = g.drive.estado(p.drive_arquivo_id);
      if (!estado) return falha('FALHA_DEFINITIVA', 'OBJETO_INEXISTENTE', 'Arquivo não encontrado no Drive.');
      if (estado.pai !== p.drive_pasta_id) g.drive.mover(p.drive_arquivo_id, p.drive_pasta_id);
      return sucesso({ drive_pasta_id: p.drive_pasta_id, ja_estava: estado.pai === p.drive_pasta_id });
    },
    'GMAIL.MENSAGEM.ENVIAR': function (g, t) {
      var m = t.mensagem;
      if (!m) return falha('FALHA_DEFINITIVA', 'MENSAGEM_AUSENTE', 'Tarefa sem mensagem.');
      var chave = 'gradip_msg_' + m.id;
      var marca = g.propriedades.ler(chave);
      // Já enviada: devolve o id guardado, sem enviar de novo.
      if (marca && marca.indexOf('ENVIADA:') === 0) return sucesso({ gmail_mensagem_id: marca.slice(8), ja_enviada: true });
      // ENVIANDO sem ENVIADA: o envio anterior pode ter saído. Só a equipe
      // decide reenviar (INT-R05); a autorização vem no payload.
      if (marca === 'ENVIANDO' && !(t.payload && t.payload.reenvio_autorizado)) return falha('INCERTO', 'ENVIO_INCERTO', 'Envio anterior sem confirmação.');
      var destinos = (m.destinatarios || []).map(function (d) { return String(d.endereco).toLowerCase(); });
      var permitidos = lista(g.propriedades.ler('DESTINOS_PERMITIDOS'));
      // Na homologação, só os destinos de teste (lista fechada nas propriedades).
      if (g.ambiente !== 'producao') {
        var fora = destinos.filter(function (d) { return permitidos.indexOf(d) < 0; });
        if (!permitidos.length || fora.length) return falha('FALHA_DEFINITIVA', 'DESTINO_NAO_PERMITIDO', 'Destino fora da lista de teste.');
      }
      g.propriedades.gravar(chave, 'ENVIANDO');
      var id;
      try {
        id = g.gmail.enviar({ para: destinos, assunto: m.assunto, texto: m.corpo_texto, html: m.corpo_html, responderPara: m.responder_para });
      } catch (e) {
        // Exceção depois de entregar ao Gmail: desfecho incerto.
        return falha('INCERTO', 'ENVIO_INCERTO', 'O Gmail não confirmou o envio.');
      }
      g.propriedades.gravar(chave, 'ENVIADA:' + id);
      return sucesso({ gmail_mensagem_id: id });
    },
    'DOCS.DOCUMENTO.GERAR': function (g, t) {
      var p = t.payload || {};
      var existente = g.drive.acharPorPropriedade(p.pasta_drive_id, 'gradipTarefa', t.id, 'ARQUIVO');
      if (existente) return sucesso({ drive_arquivo_id: existente, reaproveitado: true });
      var id = g.docs.gerar(p.modelo, p.pasta_drive_id, p.nome || 'documento', p.campos || {}, { gradipTarefa: t.id });
      return sucesso({ drive_arquivo_id: id });
    },
    'AUD.ANCORA.EXPORTAR': function (g, t) {
      var p = t.payload || {};
      // Uma linha por seq. Repetir não acrescenta; seq com outro hash é
      // divergência da corrente, nunca sobrescrita.
      var linhas = g.planilha.linhas();
      for (var i = 0; i < linhas.length; i++) {
        if (Number(linhas[i][0]) === Number(p.evento_seq)) {
          if (String(linhas[i][1]) === String(p.hash)) return sucesso({ evento_seq: p.evento_seq, hash: p.hash, linha: i + 1, ja_existia: true });
          return falha('FALHA_DEFINITIVA', 'ANCORA_DIVERGENTE', 'A planilha tem outro hash para este seq.');
        }
      }
      var linha = g.planilha.acrescentar([p.evento_seq, p.hash, g.agora(), 'aud-selo/1']);
      return sucesso({ evento_seq: p.evento_seq, hash: p.hash, linha: linha });
    },
    'DRIVE.CONFERENCIA.EXECUTAR': function (g, t) {
      var itens = (t.payload && t.payload.itens) || [];
      var diferencas = [];
      itens.forEach(function (it) {
        var pasta = it.tabela === 'doc_pastas';
        var e = g.drive.estado(it.drive_id);
        var codigo = null;
        if (!e) codigo = pasta ? 'PASTA_AUSENTE' : 'ARQUIVO_AUSENTE';
        else if (e.lixeira) codigo = pasta ? 'PASTA_NA_LIXEIRA' : 'ARQUIVO_NA_LIXEIRA';
        else if (it.pasta_drive_id && e.pai !== it.pasta_drive_id) codigo = pasta ? 'PASTA_FORA_DO_LUGAR' : 'ARQUIVO_FORA_DO_LUGAR';
        if (codigo) diferencas.push({ codigo: codigo, tabela: it.tabela, id: it.id });
      });
      return sucesso({ diferencas: diferencas, conferidos: itens.length });
    },
  };

  function executar(g, t) {
    var f = executores[t.tipo_codigo];
    if (!f) return falha('FALHA_DEFINITIVA', 'TIPO_DESCONHECIDO', 'Tipo de tarefa desconhecido nesta versão do adaptador.');
    try { return f(g, t); } catch (e) { return deErro(e); }
  }

  // `chamar` é síncrono no Apps Script (UrlFetchApp) e devolve promessa no
  // teste local; depois() serve aos dois sem mudar a ordem das chamadas.
  function depois(v, f) { return v && typeof v.then === 'function' ? v.then(f) : f(v); }

  // Um ciclo do gatilho de tempo: reserva, executa e conclui, uma tarefa de
  // cada vez. `chamar` é o POST autenticado ao Worker (Codigo.js); a
  // conclusão perdida é retomada pela próxima tentativa, que acha o efeito
  // pelo id da tarefa.
  function ciclo(g, chamar, novoId) {
    return depois(chamar('reservar', { execucao_id: novoId() }), function (r) {
      var tarefas = (r && r.tarefas) || [];
      var resumo = [];
      function proxima(i) {
        if (i >= tarefas.length) return resumo;
        var t = tarefas[i];
        var x = executar(g, t);
        return depois(chamar('concluir', { execucao_id: novoId(), tarefa_id: t.id, reserva_id: t.reserva_id, resultado: x.resultado, retorno: x.retorno, erro: x.erro }), function (c) {
          resumo.push({ tipo: t.tipo_codigo, resultado: x.resultado, resposta: c && c.resposta, motivo: (c && c.motivo) || null });
          return proxima(i + 1);
        });
      }
      return proxima(0);
    });
  }

  // DP-08 (c): envio direto da página ao adaptador, com bilhete de uso
  // único. O adaptador confere o formato pelos primeiros bytes, o tamanho e
  // o SHA-256, grava no Drive (idempotente pelo id do documento) e devolve
  // ao Worker o resumo do que chegou.
  function formatoPeloConteudo(b) {
    if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return 'PDF';
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'PNG';
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'JPEG';
    return null;
  }
  function receberArquivo(g, chamar, novoId, pedido) {
    if (!pedido || typeof pedido.bilhete !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(pedido.bilhete)) return { ok: false, erro: 'BILHETE_INVALIDO' };
    var bytes = g.deBase64(pedido.conteudo_base64 || '');
    if (!bytes || !bytes.length) return { ok: false, erro: 'ARQUIVO_VAZIO' };
    if (bytes.length > LIMITE_BYTES) return { ok: false, erro: 'ARQUIVO_GRANDE_DEMAIS' };
    var formato = formatoPeloConteudo(bytes);
    if (!formato) return { ok: false, erro: 'FORMATO_NAO_ACEITO' };
    return depois(chamar('bilhetes/usar', { execucao_id: novoId(), bilhete: pedido.bilhete }), function (u) {
      if (!u || u.resposta !== 'SUCESSO' || !u.resultado) return { ok: false, erro: (u && u.motivo) || 'BILHETE_RECUSADO' };
      var doc = u.resultado;
      var resumo = g.sha256(bytes);
      var confere = doc.formato === formato && doc.tamanho_bytes === bytes.length && doc.sha256 === resumo;
      var pasta = g.propriedades.ler('PASTA_RECEBIDOS_ID');
      var id = null;
      if (confere) id = g.drive.acharPorPropriedade(pasta, 'gradipDocumento', doc.documento_id, 'ARQUIVO') || g.drive.criarArquivo(pasta, doc.nome_arquivo, bytes, { gradipDocumento: doc.documento_id });
      return depois(chamar('bilhetes/concluir', { execucao_id: novoId(), documento_id: doc.documento_id, sha256: resumo, drive_arquivo_id: id }), function (c) {
        return { ok: confere && !!c && c.resposta === 'SUCESSO', erro: confere ? null : 'CONTEUDO_DIVERGENTE', documento_id: doc.documento_id };
      });
    });
  }

  return { TIPOS: TIPOS, executar: executar, ciclo: ciclo, receberArquivo: receberArquivo, formatoPeloConteudo: formatoPeloConteudo };
})();

