// Adaptador Apps Script da GRADIP Plataforma (pacote P3, mandato 09), versão
// de teste para a homologação. Liga o Nucleo.js aos serviços do Google e ao
// Worker. Nada de valor real neste arquivo: as propriedades do script
// (Configurações do projeto > Propriedades do script) guardam, por ambiente:
//   WORKER_URL           endereço do Worker de homologação (https://...)
//   CLIENTE              código do cliente em int_clientes (ADAPTADOR_WORKSPACE)
//   AMBIENTE             homologacao ou producao (e-mail, anexos e Docs
//                        usam o manifesto de adaptador/producao-email)
//   PLANILHA_ANCORAS_ID  planilha restrita das âncoras (DP-09)
//   PASTA_RECEBIDOS_ID   pasta de teste do envio direto (DP-08 c), só
//                        sem a pasta dos alunos configurada no Worker
//   DESTINOS_PERMITIDOS  e-mails de teste que podem receber (lista fechada)
//   NOME_REMETENTE       nome de exibição dos e-mails (opcional)
//   ENVIO_DIRETO         ABERTO liga o envio direto pelo Web App (doPost);
//                        ausente ou outro valor, todo envio ouve
//                        ENVIO_DESLIGADO antes da trava e do Worker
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
  if (rota === 'marcas/conferir' && r.getResponseCode() !== 200) return null;
  var texto = r.getContentText();
  try { return JSON.parse(texto); } catch (e) { return { resposta: 'FALHA', motivo: 'HTTP_' + r.getResponseCode() }; }
}

// Marcador {{campo}} como expressão regular do replaceText/findText.
function marcador_(k) { return '\\{\\{' + String(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}\\}'; }

// Os trechos {{...}} de um texto: nomes válidos (letras, dígitos, "_") e,
// à parte, os de outra forma.
function marcadores_(texto) {
  var nomes = []; var invalidos = [];
  (String(texto).match(/\{\{[^{}]*\}\}/g) || []).forEach(function (m) {
    var x = /^\{\{([A-Za-z0-9_]{1,60})\}\}$/.exec(m);
    if (!x) { if (invalidos.indexOf(m) < 0) invalidos.push(m); } else if (nomes.indexOf(x[1]) < 0) nomes.push(x[1]);
  });
  return { nomes: nomes, invalidos: invalidos };
}

// S-17: nada entra na consulta q do Drive sem a forma de um id (pasta) ou
// de um código/UUID (propriedade). Aspas nunca chegam à consulta.
var ID_DRIVE_ = /^[A-Za-z0-9_-]{10,200}$/;
var VALOR_PROPRIEDADE_ = /^[A-Za-z0-9_-]{1,200}$/;
function conferirId_(id, forma) { if (typeof id !== 'string' || !forma.test(id)) throw new Error('ID_DO_DRIVE_INVALIDO'); return id; }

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
    travaDePasta: function () { return LockService.getScriptLock(); },
    propriedades: {
      ler: function (k) { return props.getProperty(k); },
      gravar: function (k, v) { props.setProperty(k, v); },
      todas: function () { return props.getProperties(); },
      apagar: function (k) { props.deleteProperty(k); },
    },
    temporario: { ler: function (ref) { var f = arquivoOuPasta(ref); return f && f.getBlob ? f.getBlob().getBytes() : null; } },
    drive: {
      base64: function (id, formato) { var f=DriveApp.getFileById(id); var b=formato==='GDOC'?f.getAs('application/pdf'):f.getBlob(); var bytes=b.getBytes(); if(bytes.length>10*1024*1024)throw new Error('ARQUIVO_GRANDE_DEMAIS'); return {conteudo_base64:Utilities.base64Encode(bytes),sha256:hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes)),tamanho_bytes:bytes.length}; },
      // Propriedades de app do Drive (serviço avançado Drive v3).
      acharPorPropriedade: function (pasta, chave, valor, tipo) {
        var q = "'" + conferirId_(pasta, ID_DRIVE_) + "' in parents and trashed = false and appProperties has { key='" + conferirId_(chave, /^[A-Za-z]{1,40}$/) + "' and value='" + conferirId_(String(valor), VALOR_PROPRIEDADE_) + "' }" + (tipo === 'PASTA' ? " and mimeType = 'application/vnd.google-apps.folder'" : '');
        var r = Drive.Files.list({ q: q, fields: 'files(id)', pageSize: 2, supportsAllDrives: true, includeItemsFromAllDrives: true });
        return r.files && r.files.length ? r.files[0].id : null;
      },
      // Pastas cujo nome contém o trecho (o Nº USP), para achar a pasta do
      // aluno criada no legado. Só decide ausência/unicidade com a busca
      // completa; página vazia ainda pode ter nextPageToken (Drive v3).
      pastasComTrecho: function (pai, trecho) {
        var q = "'" + conferirId_(pai, ID_DRIVE_) + "' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder' and name contains '" + String(trecho).replace(/[^0-9]/g, '') + "'";
        var pastas = [], ids = Object.create(null), tokens = [], token = null;
        for (var pagina = 0; pagina < 100; pagina++) {
          var opcoes = { q: q, fields: 'nextPageToken,incompleteSearch,files(id,name)', pageSize: 100, supportsAllDrives: true, includeItemsFromAllDrives: true };
          if (token) opcoes.pageToken = token;
          var r = Drive.Files.list(opcoes);
          if (r.incompleteSearch) throw new Error('BUSCA_DA_PASTA_INCOMPLETA');
          (r.files || []).forEach(function (f) {
            if (!ids[f.id]) { ids[f.id] = true; pastas.push({ id: f.id, nome: f.name }); }
          });
          token = r.nextPageToken;
          if (!token) return pastas;
          if (tokens.indexOf(token) >= 0) throw new Error('BUSCA_DA_PASTA_INCOMPLETA');
          tokens.push(token);
        }
        // Limite operacional não significa que não existe pasta. Nenhuma
        // escrita deve ocorrer quando a busca não pôde ser concluída.
        throw new Error('BUSCA_DA_PASTA_INCOMPLETA');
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
        } catch (e) {
          // Só "não encontrado" quer dizer ausente; cota, rede ou outra falha
          // passageira sobe, para não marcar como ausente o que existe.
          if (/not found|404/i.test(String(e && e.message))) return null;
          throw e;
        }
      },
      mover: function (id, destino) { DriveApp.getFileById(id).moveTo(DriveApp.getFolderById(destino)); },
      propriedades: function (id) { return Drive.Files.get(id, { fields: 'appProperties', supportsAllDrives: true }).appProperties || {}; },
      // Acrescenta ou troca as chaves dadas; as outras propriedades ficam.
      marcar: function (id, props_) { Drive.Files.update({ appProperties: props_ }, id, null, { supportsAllDrives: true, fields: 'id' }); },
    },
    docs: {
      pdf: function(id){return DriveApp.getFileById(id).getAs('application/pdf').getBytes();},
      // Cópia do modelo, já marcada (gradipTarefa, gradipEstado = COPIA).
      copiar: function (modelo, pasta, nome, props_) {
        return Drive.Files.copy({ name: nome, parents: [pasta], appProperties: props_ }, modelo, { supportsAllDrives: true, fields: 'id' }).id;
      },
      // Lê os marcadores {{...}} do corpo antes de trocar (P3-B-01): com
      // algum fora do formato ou sem valor em campos, devolve a lista e não
      // troca nada (a cópia fica COPIA). Senão troca, salva, reabre e devolve
      // os marcadores que sobraram no corpo, qualquer que seja o nome.
      preencher: function (id, campos, obrigatorios) {
        var doc = DocumentApp.openById(id);
        var corpo = doc.getBody();
        var lidos = marcadores_(corpo.getText());
        var faltantes=(obrigatorios||[]).filter(function(k){return lidos.nomes.indexOf(k)<0;});
        if(faltantes.length)return {invalidos:[],ausentes:faltantes,pendentes:[]};
        if (lidos.invalidos.length || lidos.nomes.some(function (k) { return !Object.prototype.hasOwnProperty.call(campos, k); })) {
          return { invalidos: lidos.invalidos, ausentes: lidos.nomes.filter(function (k) { return !Object.prototype.hasOwnProperty.call(campos, k); }), pendentes: [] };
        }
        Object.keys(campos).forEach(function (k) { corpo.replaceText(marcador_(k), String(campos[k]).replace(/[\\$]/g, '\\$&')); });
        doc.saveAndClose();
        var depois = marcadores_(DocumentApp.openById(id).getBody().getText());
        return { invalidos: [], ausentes: [], pendentes: depois.nomes.concat(depois.invalidos) };
      },
    },
    gmail: {
      enviar: function (m) {
        // Rascunho + envio devolve o id da mensagem (sendEmail não devolve).
        // A opção noReply só existe em sendEmail: qual dos dois caminhos fica
        // no recibo "não responder" (INT-R02) é medido na homologação.
        // PARA no primeiro argumento; CC e CCO nas opções próprias (P3-B-04).
        var opcoes = { htmlBody: m.html || undefined, replyTo: m.responderPara || undefined };
        // Nome de exibição do remetente (ex.: "Serviço de Graduação - IPUSP"),
        // opcional; sem a propriedade, vale o nome da conta.
        var nome = props.getProperty('NOME_REMETENTE');
        if (nome) opcoes.name = nome;
        if (m.cc && m.cc.length) opcoes.cc = m.cc.join(',');
        if (m.cco && m.cco.length) opcoes.bcc = m.cco.join(',');
        var rascunho = GmailApp.createDraft(m.para.join(','), m.assunto, m.texto || '', opcoes);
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
// Uma recusa do Worker (token, conta, rota) aparece no registro; sem isto o
// ciclo só mostraria uma fila vazia. Só a rota e o código: nada de pessoa.
function chamarComRegistro_(rota, corpo) {
  var r;
  try { r = chamarWorker_(rota, corpo); }
  catch (e) { r = { resposta: 'FALHA', motivo: 'WORKER_INDISPONIVEL' }; }
  if (rota === 'marcas/conferir') {
    if (!r || r.resposta !== 'SUCESSO') console.warn('CONFERENCIA_INDISPONIVEL');
    return r;
  }
  if (!r || r.resposta !== 'SUCESSO') console.warn(JSON.stringify({ rota: rota, resposta: (r && r.resposta) || null, motivo: (r && r.motivo) || null }));
  return r;
}

// Gatilho de tempo (criado pelo responsável na homologação, com o intervalo
// a medir: INTEGRACOES_GOOGLE.md, seção 9). Um ciclo por vez (LockService).
function cicloDoAdaptador() { rodarCiclo_(false); }

function rodarCiclo_(ensaio) {
  if (ensaio && propriedade_('AMBIENTE') !== 'homologacao') throw new Error('Ensaio só na homologação.');
  var trava = LockService.getUserLock();
  if (!trava.tryLock(1000)) return;
  try {
    var resumo = Nucleo.ciclo(fachada_(), chamarComRegistro_, Utilities.getUuid, ensaio);
    console.log(JSON.stringify(ensaio ? { ensaio: 'conclusao_perdida', tarefas: resumo } : { ciclo: new Date().toISOString(), tarefas: resumo }));
  } finally { trava.releaseLock(); }
}

// Só na homologação, executada à mão pelo editor (P3_HOMOLOGACAO.md, H-32):
// reserva e executa sem concluir, como se a resposta da conclusão se perdesse.
// O ciclo seguinte, depois do fim da reserva, deve achar o efeito pelo id da
// tarefa e não repeti-lo; o e-mail deve ficar ENVIO_INCERTO.
function ensaioConclusaoPerdida() { rodarCiclo_(true); }

// Envio direto (DP-08 c): a página manda o arquivo com o bilhete, em
// text/plain (sem preflight), para o Web App deste projeto.
// Mandato 13 (P3-M12-B-01): o Web App é implantado "Executar como: eu" (a
// conta de execução) e "Quem tem acesso: qualquer pessoa" (ANYONE_ANONYMOUS
// no appsscript.json), para que a página de um usuário só com Gmail chegue
// aqui sem sessão do Google e sem cookie (fetch com credentials: 'omit'). O
// acesso ao Google não autoriza nada: a única entrada é o doPost, que só
// recebe um arquivo com bilhete (não há doGet, nem tarefa, nem leitura), e
// a autorização é o bilhete, apresentado ao Worker com o token da conta de
// execução. A resposta é só {ok, erro, documento_id, ja_concluido}; nenhum
// token, bilhete ou ID do Drive volta à página, e nada vai ao log.
// Um envio por vez neste projeto (LockService), tomado só depois da
// conferência barata; a exclusão que vale é a transferência aberta pelo
// Worker (DOC.BILHETE.USAR), que recusa a segunda apresentação simultânea
// com TRANSFERENCIA_EM_CURSO.
function receberEnvio_(e, chamar) {
  var c = Nucleo.conferirEnvio(e && e.postData, PropertiesService.getScriptProperties().getProperty('ENVIO_DIRETO') === 'ABERTO');
  if (!c.pedido) return { ok: false, erro: c.erro };
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return { ok: false, erro: 'ADAPTADOR_OCUPADO' };
  try { return Nucleo.receberArquivo(fachada_(), chamar, Utilities.getUuid, c.pedido); }
  catch (x) { return { ok: false, erro: 'FALHA_TEMPORARIA' }; }
  finally { trava.releaseLock(); }
}

function doPost(e) {
  // Leitura da equipe: bilhete privado, de uso único, conferido pelo
  // Worker com a sessão e a autorização atuais. Não aceita ID do Drive.
  var leitura=null;
  try {
    if(e&&e.postData&&typeof e.postData.contents==='string'&&e.postData.contents.length<=512){
      var p=JSON.parse(e.postData.contents);
      if(p&&Object.keys(p).length===1&&typeof p.leitura==='string'&&/^[A-Za-z0-9_-]{43}$/.test(p.leitura))leitura=p.leitura;
    }
  } catch(ignorar) {}
  if(leitura){
    var r={ok:false,erro:'LEITURA_INDISPONIVEL'};
    try {
      var u=chamarWorker_('documentos/ler',{execucao_id:Utilities.getUuid(),leitura:leitura});
      if(u&&u.resposta==='SUCESSO'&&u.resultado){
        var d=u.resultado;
        if(typeof d.sha256==='string'&&/^[0-9a-f]{64}$/.test(d.sha256)&&typeof d.tamanho_bytes==='number'&&d.tamanho_bytes%1===0&&d.tamanho_bytes>0&&d.tamanho_bytes<=10*1024*1024){
          // Conferência na hora do uso (08/12/2026): arquivo que não está no
          // Drive, ou está na lixeira, é avisado ao Worker, que o marca como
          // indisponível; a página recebe ARQUIVO_AUSENTE.
          var g=fachada_(),estado=g.drive.estado(d.drive_arquivo_id);
          if(!estado||estado.lixeira){
            try{chamarWorker_('documentos/ausente',{execucao_id:Utilities.getUuid(),leitura:leitura,codigo:estado?'ARQUIVO_NA_LIXEIRA':'ARQUIVO_AUSENTE'});}catch(ignorarAviso){}
            r={ok:false,erro:'ARQUIVO_AUSENTE'};
          } else {
          var arquivo=g.drive.base64(d.drive_arquivo_id,d.formato);
          if(arquivo.sha256!==d.sha256||arquivo.tamanho_bytes!==d.tamanho_bytes)r={ok:false,erro:'CONTEUDO_DIVERGENTE'};
          else r={ok:true,documento_id:d.documento_id,sha256:arquivo.sha256,tamanho_bytes:arquivo.tamanho_bytes,conteudo_base64:arquivo.conteudo_base64};
          }
        }
      }
    } catch(ignorarLeitura) {}
    return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify(receberEnvio_(e, chamarWorker_))).setMimeType(ContentService.MimeType.JSON);
}

// Executada à mão pelo editor, na homologação (P3_HOMOLOGACAO.md, seção
// 1.2) e na instalação da produção (adaptador/producao-email/LEIA-ME.md):
// mostra no log o público (aud), o emissor, a validade e se o e-mail é
// verificado, para preencher ADAPTADOR_AUDIENCIAS. Nunca registra o token
// nem o e-mail.
function diagnosticoIdentidade() {
  if (['homologacao', 'producao'].indexOf(propriedade_('AMBIENTE')) < 0) throw new Error('AMBIENTE deve ser homologacao ou producao.');
  var partes = ScriptApp.getIdentityToken().split('.');
  var dados = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[1])).getDataAsString());
  console.log(JSON.stringify({ aud: dados.aud, iss: dados.iss, exp: dados.exp, email_verified: dados.email_verified, tem_hd: !!dados.hd }));
}
