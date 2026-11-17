// Adaptador Apps Script da GRADIP Plataforma (pacote P3, mandato 09), versão
// de teste para a homologação. Liga o Nucleo.js aos serviços do Google e ao
// Worker. Nada de valor real neste arquivo: as propriedades do script
// (Configurações do projeto > Propriedades do script) guardam, por ambiente:
//   WORKER_URL           endereço do Worker de homologação (https://...)
//   CLIENTE              código do cliente em int_clientes (ADAPTADOR_WORKSPACE)
//   AMBIENTE             homologacao (produção só depois do aceite do P3)
//   PLANILHA_ANCORAS_ID  planilha restrita das âncoras (DP-09)
//   PASTA_RECEBIDOS_ID   pasta de teste do envio direto (DP-08 c)
//   DESTINOS_PERMITIDOS  e-mails de teste que podem receber (lista fechada)
// O Worker confere o token de identidade (ScriptApp.getIdentityToken): o
// público é o cliente OAuth do projeto do Google Cloud deste script, e o
// e-mail precisa ser o de int_clientes.conta_execucao. O adaptador não
// guarda credencial da Cloudflare.

function propriedade_(nome) {
  var v = PropertiesService.getScriptProperties().getProperty(nome);
  if (!v) throw new Error('Propriedade do script ausente: ' + nome);
  return v;
}

function chamarWorker_(rota, corpo) {
  var r = UrlFetchApp.fetch(propriedade_('WORKER_URL') + '/api/adaptador/' + rota, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getIdentityToken(), 'X-Gradip-Cliente': propriedade_('CLIENTE') },
    payload: JSON.stringify(corpo),
  });
  var texto = r.getContentText();
  try { return JSON.parse(texto); } catch (e) { return { resposta: 'FALHA', motivo: 'HTTP_' + r.getResponseCode() }; }
}

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function fachada_() {
  var props = PropertiesService.getScriptProperties();
  function arquivoOuPasta(id) { try { return DriveApp.getFileById(id); } catch (e) { try { return DriveApp.getFolderById(id); } catch (e2) { return null; } } }
  return {
    ambiente: props.getProperty('AMBIENTE') || 'homologacao',
    agora: function () { return new Date().toISOString(); },
    sha256: function (bytes) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)); },
    deBase64: function (s) { return Utilities.base64Decode(s); },
    propriedades: { ler: function (k) { return props.getProperty(k); }, gravar: function (k, v) { props.setProperty(k, v); } },
    temporario: { ler: function (ref) { var f = arquivoOuPasta(ref); return f && f.getBlob ? f.getBlob().getBytes() : null; } },
    drive: {
      // Propriedades de app do Drive (serviço avançado Drive v3).
      acharPorPropriedade: function (pasta, chave, valor, tipo) {
        var q = "'" + pasta + "' in parents and trashed = false and appProperties has { key='" + chave + "' and value='" + valor + "' }" + (tipo === 'PASTA' ? " and mimeType = 'application/vnd.google-apps.folder'" : '');
        var r = Drive.Files.list({ q: q, fields: 'files(id)', pageSize: 2, supportsAllDrives: true, includeItemsFromAllDrives: true });
        return r.files && r.files.length ? r.files[0].id : null;
      },
      criarPasta: function (pai, nome, props_) {
        return Drive.Files.create({ name: nome, mimeType: 'application/vnd.google-apps.folder', parents: [pai], appProperties: props_ }, null, { supportsAllDrives: true, fields: 'id' }).id;
      },
      criarArquivo: function (pai, nome, bytes, props_) {
        return Drive.Files.create({ name: nome, parents: [pai], appProperties: props_ }, Utilities.newBlob(bytes, null, nome), { supportsAllDrives: true, fields: 'id' }).id;
      },
      bytes: function (id) { return DriveApp.getFileById(id).getBlob().getBytes(); },
      estado: function (id) {
        try {
          var f = Drive.Files.get(id, { fields: 'id,trashed,parents', supportsAllDrives: true });
          return { pai: f.parents && f.parents[0], lixeira: !!f.trashed };
        } catch (e) { return null; }
      },
      mover: function (id, destino) { DriveApp.getFileById(id).moveTo(DriveApp.getFolderById(destino)); },
    },
    docs: {
      gerar: function (modelo, pasta, nome, campos, props_) {
        var copia = Drive.Files.copy({ name: nome, parents: [pasta], appProperties: props_ }, modelo, { supportsAllDrives: true, fields: 'id' });
        var corpo = DocumentApp.openById(copia.id).getBody();
        Object.keys(campos).forEach(function (k) { corpo.replaceText('\\{\\{' + k + '\\}\\}', String(campos[k])); });
        return copia.id;
      },
    },
    gmail: {
      enviar: function (m) {
        // Rascunho + envio devolve o id da mensagem (sendEmail não devolve).
        // A opção noReply só existe em sendEmail: qual dos dois caminhos fica
        // no recibo "não responder" (INT-R02) é medido na homologação.
        var rascunho = GmailApp.createDraft(m.para.join(','), m.assunto, m.texto || '', { htmlBody: m.html || undefined, replyTo: m.responderPara || undefined });
        var enviada = rascunho.send();
        return enviada.getId();
      },
    },
    planilha: {
      linhas: function () { var s = SpreadsheetApp.openById(propriedade_('PLANILHA_ANCORAS_ID')).getSheets()[0]; var n = s.getLastRow(); return n ? s.getRange(1, 1, n, 2).getValues() : []; },
      acrescentar: function (linha) { var s = SpreadsheetApp.openById(propriedade_('PLANILHA_ANCORAS_ID')).getSheets()[0]; s.appendRow(linha); return s.getLastRow(); },
    },
  };
}

// Gatilho de tempo (criado pelo responsável na homologação, com o intervalo
// a medir: INTEGRACOES_GOOGLE.md, seção 9). Um ciclo por vez (LockService).
function cicloDoAdaptador() {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;
  try {
    var resumo = Nucleo.ciclo(fachada_(), chamarWorker_, Utilities.getUuid);
    console.log(JSON.stringify({ ciclo: new Date().toISOString(), tarefas: resumo }));
  } finally { trava.releaseLock(); }
}

// Só na homologação, executada à mão pelo editor (P3_HOMOLOGACAO.md, H-32):
// reserva e executa sem concluir, como se a resposta da conclusão se perdesse.
// O ciclo seguinte, depois do fim da reserva, deve achar o efeito pelo id da
// tarefa e não repeti-lo; o e-mail deve ficar ENVIO_INCERTO.
function ensaioConclusaoPerdida() {
  if (propriedade_('AMBIENTE') !== 'homologacao') throw new Error('Ensaio só na homologação.');
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;
  try {
    var g = fachada_();
    var r = chamarWorker_('reservar', { execucao_id: Utilities.getUuid() });
    var feitas = ((r && r.tarefas) || []).map(function (t) { return { tipo: t.tipo_codigo, resultado: Nucleo.executar(g, t).resultado }; });
    console.log(JSON.stringify({ ensaio: 'conclusao_perdida', tarefas: feitas }));
  } finally { trava.releaseLock(); }
}

// Envio direto (DP-08 c): a página manda o arquivo com o bilhete, em
// text/plain (sem preflight), para o Web App deste projeto.
function doPost(e) {
  var pedido;
  try { pedido = JSON.parse(e.postData.contents); } catch (x) { pedido = null; }
  var r = Nucleo.receberArquivo(fachada_(), chamarWorker_, Utilities.getUuid, pedido);
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
