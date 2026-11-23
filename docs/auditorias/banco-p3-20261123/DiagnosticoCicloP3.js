// Adicionar como arquivo separado no Apps Script de HOMOLOGACAO.
// Ensaio manual: usa Nucleo/fachada originais e processa no maximo uma tarefa.
// Nao configurar gatilho para esta funcao. Nao imprime token, IDs ou email.
function diagnosticarCicloP3() {
  var resumo = { diagnostico_ciclo_p3: 'INTERROMPIDO', limite_tarefas: 1, provas: [], tarefas: [] };
  var trava = null;
  var tomada = false;
  function codigo(v) { return typeof v === 'string' && /^[A-Z0-9_.:-]{1,100}$/.test(v) ? v : null; }
  try {
    var props = PropertiesService.getScriptProperties();
    var base = String(props.getProperty('WORKER_URL') || '').replace(/\/+$/, '');
    if (props.getProperty('AMBIENTE') !== 'homologacao' || props.getProperty('CLIENTE') !== 'ADAPTADOR_WORKSPACE' || base !== 'https://gradip-banco-homologacao.gradip-usp.workers.dev') throw new Error('CONFIGURACAO_LOCAL_DIVERGENTE');
    trava = LockService.getScriptLock();
    tomada = trava.tryLock(1000);
    if (!tomada) throw new Error('ADAPTADOR_OCUPADO');
    function transportar(rota, corpo) {
      if (rota !== 'reservar' && rota !== 'concluir') throw new Error('ROTA_NAO_ESPERADA');
      if (rota === 'reservar') corpo.limite = 1;
      var resposta = UrlFetchApp.fetch(base + '/api/adaptador/' + rota, {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, followRedirects: false,
        headers: { Authorization: 'Bearer ' + ScriptApp.getIdentityToken(), 'X-Gradip-Cliente': 'ADAPTADOR_WORKSPACE' },
        payload: JSON.stringify(corpo)
      });
      var status = resposta.getResponseCode();
      var json = null;
      try { json = JSON.parse(resposta.getContentText()); } catch (ignorar) {}
      var prova = { etapa: rota, http: status, resposta: codigo(json && json.resposta), erro: codigo(json && (json.erro || json.motivo)), resposta_json: !!json };
      if (rota === 'reservar') prova.tarefas = json && Array.isArray(json.tarefas) ? json.tarefas.length : null;
      resumo.provas.push(prova);
      if (status !== 200 || !json || json.resposta !== 'SUCESSO') throw new Error(rota === 'reservar' ? 'RESERVA_NAO_CONFIRMADA' : 'CONCLUSAO_NAO_CONFIRMADA');
      if (rota === 'reservar' && (!Array.isArray(json.tarefas) || json.tarefas.length > 1)) throw new Error('LISTA_DE_TAREFAS_INVALIDA');
      return json;
    }
    var tarefas = Nucleo.ciclo(fachada_(), transportar, Utilities.getUuid);
    if (!Array.isArray(tarefas) || tarefas.length > 1) throw new Error('RESUMO_DO_CICLO_INVALIDO');
    resumo.tarefas = tarefas.map(function (t) { return { tipo: codigo(t.tipo), resultado: codigo(t.resultado), resposta: codigo(t.resposta), motivo: codigo(t.motivo) }; });
    if (!tarefas.length) {
      resumo.diagnostico_ciclo_p3 = 'CONEXAO_OK_FILA_VAZIA';
      resumo.alcance = 'TOKEN_E_TRANSPORTE_CONFERIDOS; GUARDA_DA_CONTA_NAO_EXERCITADA_SEM_TAREFA';
    } else {
      resumo.diagnostico_ciclo_p3 = tarefas.every(function (t) { return t.resultado === 'SUCESSO' && t.resposta === 'SUCESSO'; }) ? 'CICLO_OK_COM_TAREFA' : 'CICLO_COM_FALHA_DE_TAREFA';
      resumo.alcance = 'RESERVA_E_CONCLUSAO_PELA_CONTA_EXECUTORA';
    }
  } catch (e) {
    var conhecidos = ['CONFIGURACAO_LOCAL_DIVERGENTE','ADAPTADOR_OCUPADO','ROTA_NAO_ESPERADA','RESERVA_NAO_CONFIRMADA','CONCLUSAO_NAO_CONFIRMADA','LISTA_DE_TAREFAS_INVALIDA','RESUMO_DO_CICLO_INVALIDO'];
    resumo.motivo = e && conhecidos.indexOf(e.message) >= 0 ? e.message : 'FALHA_GOOGLE_OU_TRANSPORTE';
    resumo.efeito_pode_ter_ocorrido = resumo.provas.some(function (p) { return p.etapa === 'reservar' && p.http === 200 && p.tarefas > 0; });
  } finally {
    if (tomada) trava.releaseLock();
  }
  console.log(JSON.stringify(resumo));
  return resumo;
}
