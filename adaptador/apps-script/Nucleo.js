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
  var NOME_MARCADOR = /^[A-Za-z0-9_]{1,60}$/;
  // Vírgula e ponto e vírgula separariam endereços na chamada do Gmail.
  var EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/;
  // Reply-To em produção: endereço da USP (usp.br ou um subdomínio dele).
  var RESPOSTA_USP = /^[^\s@]+@([a-z0-9-]+\.)*usp\.br$/;
  var LIMITE_DESTINATARIOS = 5;

  function sucesso(retorno) { return { resultado: 'SUCESSO', retorno: retorno, erro: null }; }
  function falha(resultado, codigo, mensagem) { return { resultado: resultado, retorno: null, erro: { codigo: codigo, mensagem: mensagem || codigo } }; }
  function lista(texto) { return String(texto || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(function (s) { return s; }); }

  // Erro do Google: cota e indisponibilidade voltam à fila; o resto também,
  // até o limite de tentativas do tipo (o Worker decide a falha definitiva).
  function deErro(e) {
    var m = String((e && e.message) || e || '');
    if (m === 'ID_DO_DRIVE_INVALIDO') return falha('FALHA_DEFINITIVA', 'ID_DO_DRIVE_INVALIDO', 'Identificador do Drive fora da forma.');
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
      var destino = p.drive_pasta_id;
      if(p.destino){var resolvida=pastaDoAluno(g,p.destino,true);if(resolvida.erro)return falha('FALHA_REPROCESSAVEL',resolvida.erro,'A pasta de destino precisa ser conferida.');destino=resolvida.pasta;}
      if(!destino)return falha('FALHA_REPROCESSAVEL','PASTA_DO_ALUNO_INDISPONIVEL','Pasta de destino não disponível.');
      if (estado.pai !== destino) g.drive.mover(p.drive_arquivo_id, destino);
      return sucesso({ drive_pasta_id: destino, ja_estava: estado.pai === destino });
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
      // Os papéis PARA, CC e CCO vão separados até a chamada do Gmail: o CCO
      // nunca entra num campo visível (P3-B-04). Papel desconhecido e
      // mensagem sem PARA são recusados antes de qualquer envio.
      var papeis = { PARA: [], CC: [], CCO: [] };
      var desconhecido = false;
      (m.destinatarios || []).forEach(function (d) {
        var e = String(d.endereco || '').trim().toLowerCase();
        if (!papeis[d.papel] || !e) desconhecido = true; else if (papeis[d.papel].indexOf(e) < 0) papeis[d.papel].push(e);
      });
      if (desconhecido) return falha('FALHA_DEFINITIVA', 'PAPEL_NAO_SUPORTADO', 'Destinatário com papel ou endereço inválido.');
      if (!papeis.PARA.length) return falha('FALHA_DEFINITIVA', 'SEM_DESTINATARIO_PARA', 'Mensagem sem destinatário PARA.');
      var todos = papeis.PARA.concat(papeis.CC, papeis.CCO);
      var responder = m.responder_para ? String(m.responder_para).trim().toLowerCase() : null;
      if (todos.some(function (d) { return !EMAIL.test(d); }) || (responder !== null && !EMAIL.test(responder))) return falha('FALHA_DEFINITIVA', 'DESTINO_INVALIDO', 'Endereço fora da forma de e-mail.');
      var permitidos = lista(g.propriedades.ler('DESTINOS_PERMITIDOS'));
      // Na homologação, só os destinos de teste (lista fechada nas
      // propriedades), conferida em PARA, CC, CCO e no Reply-To (S-15).
      if (g.ambiente !== 'producao') {
        var fora = todos.concat(responder ? [responder] : []).filter(function (d) { return permitidos.indexOf(d) < 0; });
        if (!permitidos.length || fora.length) return falha('FALHA_DEFINITIVA', 'DESTINO_NAO_PERMITIDO', 'Destino fora da lista de teste.');
      } else {
        // Produção (S-01 e S-15, defesa em profundidade): quem escolhe os
        // destinatários é o Worker, que só copia contato do cadastro da
        // própria pessoa. Aqui o adaptador limita o que uma tarefa forjada
        // conseguiria: poucos destinatários por mensagem e Reply-To só de
        // endereço da USP. Alunos com Gmail continuam recebendo.
        if (todos.length > LIMITE_DESTINATARIOS) return falha('FALHA_DEFINITIVA', 'DESTINATARIOS_DEMAIS', 'Mensagem com destinatários demais.');
        if (responder !== null && !RESPOSTA_USP.test(responder)) return falha('FALHA_DEFINITIVA', 'RESPONDER_PARA_NAO_PERMITIDO', 'Reply-To fora do domínio da USP.');
      }
      g.propriedades.gravar(chave, 'ENVIANDO');
      var id;
      try {
        id = g.gmail.enviar({ para: papeis.PARA, cc: papeis.CC, cco: papeis.CCO, assunto: m.assunto, texto: m.corpo_texto, html: m.corpo_html, responderPara: responder || undefined });
      } catch (e) {
        // Exceção depois de entregar ao Gmail: desfecho incerto.
        return falha('INCERTO', 'ENVIO_INCERTO', 'O Gmail não confirmou o envio.');
      }
      g.propriedades.gravar(chave, 'ENVIADA:' + id);
      return sucesso({ gmail_mensagem_id: id });
    },
    // Geração em duas fases (P3-B-01): a cópia nasce marcada com
    // gradipTarefa e gradipEstado = COPIA; só depois de preencher, salvar e
    // conferir que nenhum marcador {{campo}} sobrou ela passa a PRONTO. A
    // tentativa seguinte retoma a mesma cópia (a substituição é idempotente:
    // o campo já trocado não tem mais o marcador) e só devolve SUCESSO com
    // o documento PRONTO. Nenhuma cópia nova é feita na retomada.
    // Contrato do corpo (P3-B-01): todo trecho {{...}} do corpo do modelo é
    // marcador obrigatório, com nome de letras, dígitos e "_"; não há
    // literal, escape nem campo opcional. Falta de valor ou marcador de outra
    // forma é falha definitiva, com a cópia mantida como COPIA e sem troca;
    // só a cópia conferida sem nenhum {{...}} fica PRONTO.
    'DOCS.DOCUMENTO.GERAR': function (g, t) {
      var p = t.payload || {};
      var campos = p.campos || {};
      if(p.formato_saida==='PDF'){
        var existente=g.drive.acharPorPropriedade(p.pasta_drive_id,'gradipTarefaPdf',t.id,'ARQUIVO');
        if(existente){var existenteBytes=g.drive.bytes(existente);return sucesso({drive_arquivo_id:existente,sha256:g.sha256(existenteBytes),tamanho_bytes:existenteBytes.length,reaproveitado:true});}
      }
      if (typeof campos !== 'object' || Array.isArray(campos)) return falha('FALHA_DEFINITIVA', 'CAMPO_INVALIDO', 'Campos do documento fora do formato.');
      var invalidos = Object.keys(campos).filter(function (k) {
        var v = campos[k];
        return !NOME_MARCADOR.test(k) || (typeof v !== 'string' && typeof v !== 'number') || /[{}]/.test(String(v));
      });
      if (invalidos.length) return falha('FALHA_DEFINITIVA', 'CAMPO_INVALIDO', 'Campos com nome ou valor inválido: ' + invalidos.join(', ') + '.');
      var id = g.drive.acharPorPropriedade(p.pasta_drive_id, 'gradipTarefa', t.id, 'ARQUIVO');
      var retomado = !!id;
      if (id && (g.drive.propriedades(id) || {}).gradipEstado === 'PRONTO' && p.formato_saida!=='PDF') return sucesso({ drive_arquivo_id: id, reaproveitado: true });
      if (!id) id = g.docs.copiar(p.modelo, p.pasta_drive_id, p.nome || 'documento', { gradipTarefa: t.id, gradipEstado: 'COPIA' });
      if ((g.drive.propriedades(id) || {}).gradipEstado !== 'PRONTO') {
      var r = g.docs.preencher(id, campos, p.marcadores_obrigatorios || []);
      if (r.invalidos.length) return falha('FALHA_DEFINITIVA', 'MARCADOR_INVALIDO', 'Marcadores fora do formato no modelo: ' + r.invalidos.length + '.');
      if (r.ausentes.length) return falha('FALHA_DEFINITIVA', 'CAMPOS_AUSENTES', 'Campos sem valor: ' + r.ausentes.join(', ') + '.');
      if (r.pendentes.length) return falha('FALHA_REPROCESSAVEL', 'DOCUMENTO_INCOMPLETO', 'Marcadores que sobraram: ' + r.pendentes.length + '.');
      g.drive.marcar(id, { gradipEstado: 'PRONTO' });
      }
      if(p.formato_saida==='PDF'){
        var bytes=g.docs.pdf(id);
        if(!bytes||!bytes.length||formatoPeloConteudo(bytes)!=='PDF')return falha('FALHA_REPROCESSAVEL','PDF_INVALIDO','A exportação do documento não produziu um PDF.');
        var pdf=g.drive.criarArquivo(p.pasta_drive_id,p.nome,bytes,{gradipTarefaPdf:t.id,gradipEstado:'PRONTO'});
        var gravados=g.drive.bytes(pdf);
        return sucesso({drive_arquivo_id:pdf,sha256:g.sha256(gravados),tamanho_bytes:gravados.length});
      }
      return sucesso({ drive_arquivo_id: id, retomado: retomado });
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
  // Os bytes do Apps Script (Utilities.base64Decode) são Byte[] com sinal
  // (-128 a 127); os do Node são sem sinal. A conferência normaliza cada
  // byte (& 0xff) e exige a assinatura inteira (P3-NB-01).
  var ASSINATURAS = [['PDF', [0x25, 0x50, 0x44, 0x46, 0x2d]], ['PNG', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]], ['JPEG', [0xff, 0xd8, 0xff]]];
  function formatoPeloConteudo(b) {
    for (var i = 0; i < ASSINATURAS.length; i++) {
      var a = ASSINATURAS[i][1];
      if (b.length < a.length) continue;
      var ok = true;
      for (var j = 0; j < a.length && ok; j++) ok = (b[j] & 0xff) === a[j];
      if (ok) return ASSINATURAS[i][0];
    }
    return null;
  }
  // Retomada (P3-B-02): o Worker abre uma transferência curta e exclusiva a
  // cada apresentação do bilhete (DOC.BILHETE.USAR), dentro do prazo e até o
  // limite de tentativas; a conclusão só vale para a transferência ativa. O
  // arquivo é achado pela propriedade gradipDocumento antes de criar, e o
  // SHA-256 enviado ao Worker é o do que está no Drive, não o da memória.
  // Bilhete já concluído só confirma, sem gravar nada de novo.
  // DOC-R10: a pasta do aluno dentro da pasta dos alunos. Com a pasta já
  // registrada no banco, é ela. Senão: a que este adaptador já criou para a
  // pessoa (propriedade gradipPessoa, retomada sem duplicar); a do legado
  // com o Nº USP no nome (uma só; mais de uma espera a equipe escolher);
  // ou uma nova, "Nome completo Nº USP". Só cria com o conteúdo conferido.
  // Sem destino (ensaio do P3), a pasta de teste PASTA_RECEBIDOS_ID.
  function pastaDoAluno(g, destino, confere) {
    if (!destino) return { pasta: g.propriedades.ler('PASTA_RECEBIDOS_ID') };
    if (destino.pasta_drive_id) return { pasta: destino.pasta_drive_id, nova: false };
    var raiz = destino.pasta_superior_drive_id;
    if (!raiz) return { erro: 'PASTA_DOS_ALUNOS_INDISPONIVEL' };
    // Pedido ainda sem pessoa confirmada: nunca procurar pelo Nº USP
    // declarado. A pasta é exclusiva do protocolo, com marcador próprio.
    if (destino.pedido_id) {
      var provisoria = g.drive.acharPorPropriedade(raiz, 'gradipPedido', destino.pedido_id, 'PASTA');
      if (provisoria) return { pasta: provisoria, nova: true };
      if (!confere) return { pasta: null, nova: false };
      return { pasta: g.drive.criarPasta(raiz, destino.pasta_nome, { gradipPedido: destino.pedido_id }), nova: true };
    }
    var achada = destino.pessoa_id ? g.drive.acharPorPropriedade(raiz, 'gradipPessoa', destino.pessoa_id, 'PASTA') : null;
    if (achada) return { pasta: achada, nova: true };
    if (destino.numero_usp) {
      var numero = new RegExp('(^|[^0-9])' + destino.numero_usp + '([^0-9]|$)');
      var candidatas;
      try { candidatas = g.drive.pastasComTrecho(raiz, destino.numero_usp).filter(function (p) { return numero.test(p.nome); }); }
      catch (e) {
        if (e && e.message === 'BUSCA_DA_PASTA_INCOMPLETA') return { erro: 'BUSCA_DA_PASTA_INCOMPLETA' };
        throw e;
      }
      if (candidatas.length > 1) return { erro: 'PASTA_DO_ALUNO_AMBIGUA' };
      if (candidatas.length === 1) return { pasta: candidatas[0].id, nova: true };
    }
    if (!confere) return { pasta: null, nova: false };
    return { pasta: g.drive.criarPasta(raiz, destino.pasta_nome, { gradipPessoa: destino.pessoa_id }), nova: true };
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
      if (doc.concluido) return { ok: doc.estado === 'NO_DRIVE' && confere, erro: confere ? (doc.estado === 'NO_DRIVE' ? null : 'TRANSFERENCIA_FALHOU') : 'CONTEUDO_DIVERGENTE', documento_id: doc.documento_id, ja_concluido: true };
      var destino = pastaDoAluno(g, doc.destino, confere);
      if (destino.erro) return { ok: false, erro: destino.erro, documento_id: doc.documento_id };
      var pasta = destino.pasta;
      var id = pasta ? g.drive.acharPorPropriedade(pasta, 'gradipDocumento', doc.documento_id, 'ARQUIVO') : null;
      var gravado = null;
      if (id) gravado = g.sha256(g.drive.bytes(id));
      else if (confere && pasta) { id = g.drive.criarArquivo(pasta, doc.nome_arquivo, bytes, { gradipDocumento: doc.documento_id }); gravado = g.sha256(g.drive.bytes(id)); }
      var final = gravado || resumo;
      var conclusao = { execucao_id: novoId(), documento_id: doc.documento_id, transferencia_id: doc.transferencia_id, sha256: final, drive_arquivo_id: gravado === doc.sha256 ? id : null };
      if (doc.destino && gravado === doc.sha256) { conclusao.drive_pasta_id = pasta; if (destino.nova) conclusao.pasta_nova = novoId(); }
      return depois(chamar('bilhetes/concluir', conclusao), function (c) {
        // Com o arquivo certo já no Drive (criado por uma tentativa anterior),
        // a conclusão vale; quem mandou conteúdo diferente ouve CONTEUDO_DIVERGENTE.
        var concluiu = !!c && c.resposta === 'SUCESSO';
        var ok = concluiu && gravado === doc.sha256 && confere;
        return { ok: ok, erro: ok ? null : (!concluiu ? ((c && c.motivo) || 'CONCLUSAO_RECUSADA') : 'CONTEUDO_DIVERGENTE'), documento_id: doc.documento_id };
      });
    });
  }

  // Envio direto para contas Gmail (mandato 13, P3-M12-B-01). O Web App fica
  // aberto sem login do Google (ANYONE_ANONYMOUS, executando como a conta de
  // execução): quem chama pode ser qualquer um, e a autorização é só o
  // bilhete, conferido pelo Worker. Por isso, antes da trava, do Worker e do
  // Drive, esta conferência barata recusa o que não pode ser um envio: o
  // envio desligado (propriedade ENVIO_DIRETO diferente de ABERTO), corpo
  // ausente ou de outro tipo (só text/plain, que dispensa o preflight), corpo
  // maior que o base64 de 10 MiB com folga para as chaves (antes de ler o
  // JSON), JSON inválido, chaves que não sejam exatamente bilhete e
  // conteudo_base64, bilhete fora da forma e base64 malformado. O trabalho de
  // cada recusa é limitado pelo tamanho do corpo; nenhuma toca no Worker.
  var LIMITE_CORPO = Math.ceil(LIMITE_BYTES / 3) * 4 + 256;
  function conferirEnvio(postData, aberto) {
    if (!aberto) return { erro: 'ENVIO_DESLIGADO' };
    if (!postData || typeof postData.contents !== 'string') return { erro: 'PEDIDO_INVALIDO' };
    if (typeof postData.type !== 'string' || !/^text\/plain(\s*;|$)/i.test(postData.type)) return { erro: 'TIPO_DE_CONTEUDO' };
    if (postData.contents.length > LIMITE_CORPO) return { erro: 'ARQUIVO_GRANDE_DEMAIS' };
    var p;
    try { p = JSON.parse(postData.contents); } catch (e) { return { erro: 'PEDIDO_INVALIDO' }; }
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { erro: 'PEDIDO_INVALIDO' };
    var chaves = Object.keys(p).sort();
    if (chaves.length !== 2 || chaves[0] !== 'bilhete' || chaves[1] !== 'conteudo_base64') return { erro: 'PEDIDO_INVALIDO' };
    if (typeof p.bilhete !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(p.bilhete)) return { erro: 'BILHETE_INVALIDO' };
    if (typeof p.conteudo_base64 !== 'string' || !p.conteudo_base64.length) return { erro: 'ARQUIVO_VAZIO' };
    if (p.conteudo_base64.length % 4 !== 0 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(p.conteudo_base64)) return { erro: 'PEDIDO_INVALIDO' };
    return { pedido: { bilhete: p.bilhete, conteudo_base64: p.conteudo_base64 } };
  }

  return { TIPOS: TIPOS, executar: executar, ciclo: ciclo, receberArquivo: receberArquivo, formatoPeloConteudo: formatoPeloConteudo, conferirEnvio: conferirEnvio, LIMITE_CORPO: LIMITE_CORPO };
})();

