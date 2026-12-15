// Editor institucional de HOMOLOGACAO. Nao implantar. Plano gerado e privado.
// Bilhetes desta fixture sao sinteticos, restritos a dois documentos e expiram
// em dez minutos desde a carga auditada. Nao sao tokens de identidade Google.
function diagnosticarRetomadaP3(){
 var p=__PLANO_JSON__;
 var png=__PNG_BASE64_JSON__;
 var chave='GRADIP_H42_H43_'+p.ids.evento;
 var props=PropertiesService.getScriptProperties(),trava=LockService.getScriptLock(),tomada=false;
 var resumo={retomada_p3:'INTERROMPIDA',H42:'PENDENTE',H43:'PENDENTE',envio_direto:'NAO_CONFERIDO',identificadores_privados:'OMITIDOS',provas:[]};
 function parar(c){var e=new Error(c);e.codigoSeguro=c;throw e;}
 function seguro(c){return typeof c==='string'&&/^[A-Z0-9_:-]{1,100}$/.test(c)?c:null;}
 function salvar(fase){props.setProperty(chave,JSON.stringify({fase:fase,resumo:resumo}));}
 function chamar(rota,corpo,caso){
  var r=UrlFetchApp.fetch('https://gradip-banco-homologacao.gradip-usp.workers.dev/api/adaptador/'+rota,{method:'post',contentType:'application/json',muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getIdentityToken(),'X-Gradip-Cliente':'ADAPTADOR_WORKSPACE'},payload:JSON.stringify(corpo)});
  var j;try{j=JSON.parse(r.getContentText());}catch(e){parar('WORKER_NAO_JSON');}
  resumo.provas.push({caso:caso,etapa:rota==='bilhetes/usar'?'usar':'concluir',http:r.getResponseCode(),resposta:seguro(j.resposta),motivo:seguro(j.motivo||j.erro)});
  if(r.getResponseCode()!==200&&r.getResponseCode()!==409)parar('HTTP_OU_AUTENTICACAO_DIVERGENTE');return j;
 }
 function executar(c,g,func){return Nucleo.receberArquivo(g,func||function(rota,body){return chamar(rota,body,c.codigo);},Utilities.getUuid,{bilhete:c.bilhete_teste,conteudo_base64:png});}
 try{
  if(props.getProperty('AMBIENTE')!=='homologacao'||props.getProperty('CLIENTE')!=='ADAPTADOR_WORKSPACE'||String(props.getProperty('WORKER_URL')||'').replace(/\/+$/,'')!=='https://gradip-banco-homologacao.gradip-usp.workers.dev')parar('PROJETO_NAO_CONFERE_COM_HOMOLOGACAO');
  if(props.getProperty('ENVIO_DIRETO')!==null)parar('REMOVA_ENVIO_DIRETO_E_SALVE');resumo.envio_direto='PROPRIEDADE_AUSENTE';
  tomada=trava.tryLock(1000);if(!tomada)parar('OUTRA_EXECUCAO_EM_CURSO');
  var anterior=props.getProperty(chave),estado=anterior?JSON.parse(anterior):null;
  if(estado){
   resumo=estado.resumo;
   if(estado.fase==='RECUSA_PRAZO_OK'){console.log(JSON.stringify(resumo));return resumo;}
   if(estado.fase!=='H42_OK_H43_AGUARDA')parar('ENSAIO_PARCIAL_PRESERVE_PLANO');
   if(Date.now()<Date.parse(resumo.verificar_prazo_apos)){console.log(JSON.stringify(resumo));return resumo;}
   salvar('EM_EXECUCAO_PRAZO');
   var h43=executar(p.casos[1],fachada_(),function(rota,body){var j=chamar(rota,body,'H43');if(j.resposta==='SUCESSO')parar('BILHETE_AINDA_VIGENTE_PRESERVE_ENSAIO');return j;});
   if(h43.ok!==false||h43.erro!=='BILHETE_VENCIDO'||h43.documento_id!=null)parar('RECUSA_PRAZO_DIVERGENTE');
   resumo.H43='RECUSA_PRAZO_OK_ROTINA_DIARIA_PENDENTE';resumo.retomada_p3='H42_OK_H43_RECUSA_OK';resumo.erro_h43='BILHETE_VENCIDO';salvar('RECUSA_PRAZO_OK');console.log(JSON.stringify(resumo));return resumo;
  }
  resumo.verificar_prazo_apos=new Date(Date.now()+11*60*1000).toISOString();salvar('EM_EXECUCAO_INICIAL');
  var a=p.casos[0],b=p.casos[1],g=fachada_(),idCriado=null,ate=null,criou=0;
  var criarOriginal=g.drive.criarArquivo;
  g.drive.criarArquivo=function(pai,nome,bytes,marca){idCriado=criarOriginal(pai,nome,bytes,marca);criou++;var e=new Error('FALHA_CONTROLADA_APOS_CRIACAO');e.falhaControlada=true;throw e;};
  var perdeu=false;
  try{executar(a,g,function(rota,body){var j=chamar(rota,body,'H42');if(rota==='bilhetes/usar'&&j.resposta==='SUCESSO'){ate=j.resultado&&j.resultado.transferencia_ate;if(Date.parse(ate)-Date.parse(j.instante)!==120000)parar('RESERVA_NAO_E_120_SEGUNDOS');resumo.reserva_segundos=120;}return j;});}catch(e){if(!e.falhaControlada)throw e;perdeu=true;}
  if(!perdeu||criou!==1||typeof idCriado!=='string'||!Number.isFinite(Date.parse(ate)))parar('FALHA_DE_CRIACAO_NAO_EXERCITADA');
  var segunda=executar(a,fachada_());
  if(segunda.ok!==false||segunda.erro!=='TRANSFERENCIA_EM_CURSO')parar('EXCLUSAO_DA_TRANSFERENCIA_NAO_CONFIRMADA');
  resumo.H42='RESPOSTA_CRIACAO_PERDIDA_EXCLUSAO_OK';resumo.criacao_com_resposta_perdida=true;resumo.recusa_transferencia_em_curso=true;
  var abriu=false,g43=fachada_();
  g43.drive.criarArquivo=function(){parar('H43_NAO_DEVE_CRIAR_ARQUIVO');};
  try{executar(b,g43,function(rota,body){var j=chamar(rota,body,'H43');if(rota==='bilhetes/usar'&&j.resposta==='SUCESSO'){abriu=true;var e=new Error('FALHA_CONTROLADA_APOS_USAR');e.falhaControlada=true;throw e;}return j;});}catch(e){if(!e.falhaControlada)throw e;}
  if(!abriu)parar('H43_TRANSFERENCIA_NAO_INICIADA');
  resumo.H43='TRANSFERENCIA_INICIADA_SEM_CONCLUSAO';resumo.H43_arquivo_criado=false;
  var restante=Math.max(0,Date.parse(ate)+3000-Date.now());
  if(restante>130000)parar('PRAZO_TRANSFERENCIA_DIVERGENTE');
  console.log(JSON.stringify({retomada_p3:'AGUARDANDO_RESERVA_REAL',espera_segundos:Math.ceil(restante/1000),identificadores_privados:'OMITIDOS'}));
  while(Date.now()<Date.parse(ate)+3000)Utilities.sleep(Math.min(30000,Date.parse(ate)+3000-Date.now()));
  var novo=fachada_(),novasCriacoes=0,criarNovo=novo.drive.criarArquivo;
  novo.drive.criarArquivo=function(){novasCriacoes++;return criarNovo.apply(null,arguments);};
  var retomada=executar(a,novo);
  if(retomada.ok!==true||retomada.documento_id!==a.documento||retomada.ja_concluido===true||novasCriacoes!==0)parar('RETOMADA_NAO_CONFIRMADA');
  var mesmo=novo.drive.acharPorPropriedade(novo.propriedades.ler('PASTA_RECEBIDOS_ID'),'gradipDocumento',a.documento,'ARQUIVO')===idCriado;
  if(!mesmo)parar('RETOMADA_ARQUIVO_DIVERGENTE');
  var repeticao=executar(a,novo);
  if(repeticao.ok!==true||repeticao.documento_id!==a.documento||repeticao.ja_concluido!==true||novasCriacoes!==0)parar('REPETICAO_NAO_CONFIRMADA');
  resumo.H42='OK';resumo.retomada_mesmo_arquivo=true;resumo.novas_criacoes_na_retomada=novasCriacoes;resumo.repeticao_ja_concluido=true;resumo.retomada_p3='H42_OK_H43_AGUARDANDO_PRAZO';salvar('H42_OK_H43_AGUARDA');
 }catch(e){resumo.retomada_p3='INTERROMPIDA';resumo.motivo=e&&e.codigoSeguro||'EXECUCAO_NAO_CONFIRMADA';if(tomada)salvar('INTERROMPIDA');}
 finally{if(tomada)trava.releaseLock();}
 console.log(JSON.stringify(resumo));return resumo;
}
